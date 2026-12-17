import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";
import { createDb } from "@sweettreats/db";
import { orders } from "@sweettreats/db/schema/index";
import { eq, and, ne, sql } from "drizzle-orm";
import { releaseInventoryForOrder } from "@/lib/inventory";
import { enqueueEmail } from "@/lib/outbox";
import { INTEGRATION_KEY_IDS, resolveIntegrationKey } from "@/lib/secure-settings";
import { logger } from "@/lib/logger";
import { recordWebhookDelivery } from "@/lib/integration-health";
import { publishAdminEvent } from "@/realtime/publish";

export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("stripe-signature");
        const stripeSecretKey = await resolveIntegrationKey(INTEGRATION_KEY_IDS.stripeSecret);
        const webhookSecret = await resolveIntegrationKey(INTEGRATION_KEY_IDS.stripeWebhook);

        // Fail closed: if Stripe isn't configured, or the signing secret or
        // signature is missing, never accept the event. There is no
        // unsigned-parsing fallback — that would let anyone forge payments.
        if (!stripeSecretKey || !webhookSecret || !signature) {
          logger.error("stripe.webhook_rejected_unverified", {
            hasSecretKey: Boolean(stripeSecretKey),
            hasWebhookSecret: Boolean(webhookSecret),
            hasSignature: Boolean(signature),
          });
          await recordWebhookDelivery("stripe", {
            ok: false,
            reason: !stripeSecretKey
              ? "Stripe secret key is not set"
              : !webhookSecret
                ? "Webhook signing secret is not set"
                : "Request had no Stripe signature",
          });
          return new Response("Webhook not verified", { status: 400 });
        }

        const stripe = new Stripe(stripeSecretKey);
        const body = await request.text();

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
        } catch (err) {
          logger.error("stripe.webhook_signature_failed", {
            error: err instanceof Error ? err.message : String(err),
          });
          await recordWebhookDelivery("stripe", {
            ok: false,
            reason:
              "Signature did not match. The signing secret is probably from a different endpoint.",
          });
          return new Response("Invalid signature", { status: 400 });
        }

        await recordWebhookDelivery("stripe", { ok: true, type: event.type });

        if (
          event.type === "checkout.session.completed" ||
          event.type === "checkout.session.async_payment_succeeded"
        ) {
          // Delayed-notification methods fire completed while still unpaid;
          // async_payment_succeeded is the reliable success signal. Fulfill
          // on both, gated on payment_status below.
          const session = event.data.object as Stripe.Checkout.Session;
          const orderId = session.metadata?.orderId;
          if (!orderId) {
            logger.warn("stripe.webhook_missing_order_id", { sessionId: session.id });
            return new Response("OK", { status: 200 });
          }

          const db = createDb();
          const order = await db.query.orders.findFirst({
            where: eq(orders.id, orderId),
          });

          if (!order) {
            logger.warn("stripe.webhook_order_not_found", { orderId });
            return new Response("OK", { status: 200 });
          }

          // Idempotency: duplicate deliveries of the same event must be a
          // no-op, not a second confirmation + second round of emails.
          if (order.paymentStatus === "paid" && order.status !== "pending") {
            logger.info("stripe.webhook_already_paid", { orderId });
            return new Response("OK", { status: 200 });
          }

          // Trust Stripe's payment state, and confirm the amount actually
          // charged matches the order (items + shipping + handling) before
          // releasing goods.
          if (session.payment_status !== "paid") {
            logger.warn("stripe.webhook_unpaid_session", {
              orderId,
              paymentStatus: session.payment_status,
            });
            return new Response("OK", { status: 200 });
          }
          const amountTotal = session.amount_total ?? 0;
          const expectedTotal =
            order.totalCents > 0
              ? order.totalCents
              : order.subtotalCents + order.shippingCents + order.handlingCents;
          if (amountTotal !== expectedTotal) {
            logger.error("stripe.webhook_amount_mismatch", {
              orderId,
              expected: expectedTotal,
              charged: amountTotal,
            });
            return new Response("Amount mismatch", { status: 400 });
          }

          const updated = await db
            .update(orders)
            .set({
              status: "confirmed",
              paymentStatus: "paid",
              checkoutProvider: "stripe",
              updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(
              and(
                eq(orders.id, orderId),
                // Only pending orders confirm: cancelled (abandoned/expired)
                // orders must never be resurrected by a late event.
                eq(orders.status, "pending"),
                ne(orders.paymentStatus, "paid"),
              ),
            )
            .returning({ id: orders.id });

          if (updated.length > 0) {
            // Confirmation email goes through the outbox — the webhook
            // returns fast and the queue owns delivery + retries.
            await enqueueEmail(createDb(), "order.confirmed", { orderId }).catch(() => {});
            logger.info("stripe.webhook_order_confirmed", {
              orderId,
              sessionId: session.id,
            });
            // Instant admin badge update: payment landed.
            publishAdminEvent({
              type: "order.updated",
              orderId,
              orderNumber: order.orderNumber,
              status: "confirmed",
              paymentStatus: "paid",
            });
          } else {
            logger.info("stripe.webhook_idempotent_skip", { orderId });
          }
        }

        if (
          event.type === "checkout.session.expired" ||
          event.type === "checkout.session.async_payment_failed"
        ) {
          const session = event.data.object as Stripe.Checkout.Session;
          const orderId = session.metadata?.orderId;
          if (!orderId) {
            return new Response("OK", { status: 200 });
          }

          const db = createDb();
          // Only cancel orders still awaiting payment; a completed session
          // event wins the race and must not be undone by a late expiry.
          const cancelled = await db
            .update(orders)
            .set({
              status: "cancelled",
              paymentStatus: "abandoned",
              updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
            .returning({ id: orders.id, orderNumber: orders.orderNumber });

          if (cancelled.length > 0) {
            // Give the reserved stock back so abandoned checkouts can't
            // silently sell the shop out.
            await releaseInventoryForOrder(orderId);
            logger.info("stripe.webhook_order_expired", { orderId });
            publishAdminEvent({
              type: "order.updated",
              orderId,
              orderNumber: cancelled[0].orderNumber,
              status: "cancelled",
              paymentStatus: "abandoned",
            });
          }
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});
