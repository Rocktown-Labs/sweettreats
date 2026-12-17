import { createDb } from "@sweettreats/db";
import { shopSettings } from "@sweettreats/db/schema/index";
import { eq, sql } from "drizzle-orm";

/**
 * Proof that a webhook works: the last delivery we accepted and the last one
 * we rejected, per provider. Shown on Admin → Integrations so the owner can
 * click "Send test event" in Stripe or Shippo and see it land.
 *
 * Stored in shop_settings as small JSON blobs. Never stores payloads or
 * secrets, only the event type, time and a short reason.
 */

export type WebhookProvider = "stripe" | "shippo";

export type WebhookHealth = {
  lastOkAt: string | null;
  lastOkType: string | null;
  lastFailAt: string | null;
  lastFailReason: string | null;
};

const EMPTY: WebhookHealth = {
  lastOkAt: null,
  lastOkType: null,
  lastFailAt: null,
  lastFailReason: null,
};

const settingsKey = (provider: WebhookProvider) => `webhook_health_${provider}`;

export async function getWebhookHealth(provider: WebhookProvider): Promise<WebhookHealth> {
  try {
    const row = await createDb().query.shopSettings.findFirst({
      where: eq(shopSettings.key, settingsKey(provider)),
    });
    if (!row) return { ...EMPTY };
    return { ...EMPTY, ...(JSON.parse(row.value) as Partial<WebhookHealth>) };
  } catch {
    return { ...EMPTY };
  }
}

/**
 * Record one webhook delivery. Best effort: a failure here must never change
 * the webhook's response, so every error is swallowed.
 */
export async function recordWebhookDelivery(
  provider: WebhookProvider,
  result: { ok: true; type: string } | { ok: false; reason: string },
): Promise<void> {
  try {
    const current = await getWebhookHealth(provider);
    const now = new Date().toISOString();
    const next: WebhookHealth = result.ok
      ? { ...current, lastOkAt: now, lastOkType: result.type.slice(0, 80) }
      : { ...current, lastFailAt: now, lastFailReason: result.reason.slice(0, 160) };
    const value = JSON.stringify(next);
    await createDb()
      .insert(shopSettings)
      .values({ key: settingsKey(provider), value })
      .onConflictDoUpdate({
        target: shopSettings.key,
        set: { value, updatedAt: sql`CURRENT_TIMESTAMP` },
      });
  } catch {
    // Health tracking is advisory only.
  }
}
