/**
 * Pure checks for the admin Integrations sheet. Everything here runs before
 * any key is stored, so a bad paste never leaves a half-saved set behind.
 */

export type KeyMode = "test" | "live";

export type IntegrationKeyInput = {
  stripeSecret?: string;
  stripePublishable?: string;
  stripeWebhook?: string;
  shippoApi?: string;
  shippoWebhookToken?: string;
};

/** Stripe events the webhook route handles. Shown to the owner in the setup hint. */
export const STRIPE_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
] as const;

/**
 * Stripe secret (sk_) or restricted (rk_) key mode. Stripe now nudges new
 * accounts toward restricted keys, so both are accepted.
 */
export function stripeSecretMode(key: string | null | undefined): KeyMode | null {
  if (!key) return null;
  const match = /^(?:sk|rk)_(test|live)_/.exec(key);
  return match ? (match[1] as KeyMode) : null;
}

export function stripePublishableMode(key: string | null | undefined): KeyMode | null {
  if (!key) return null;
  const match = /^pk_(test|live)_/.exec(key);
  return match ? (match[1] as KeyMode) : null;
}

export function shippoMode(key: string | null | undefined): KeyMode | null {
  if (!key) return null;
  const match = /^shippo_(test|live)_/.exec(key);
  return match ? (match[1] as KeyMode) : null;
}

/**
 * Format and consistency checks for every non-empty value in one save.
 * `stored` holds the keys already saved, so a new publishable key is checked
 * against the stored secret (and the other way round).
 * Returns the first problem as a plain sentence, or null when all is fine.
 */
export function checkIntegrationKeyFormats(
  input: IntegrationKeyInput,
  stored: { stripeSecret?: string | null; stripePublishable?: string | null } = {},
): string | null {
  if (input.stripeSecret && !stripeSecretMode(input.stripeSecret)) {
    if (input.stripeSecret.startsWith("pk_")) {
      return "That is the publishable key. The secret key starts with sk_ or rk_.";
    }
    return "Stripe secret keys start with sk_live_ or rk_live_ (or sk_test_ / rk_test_ for testing).";
  }
  if (input.stripePublishable && !stripePublishableMode(input.stripePublishable)) {
    return "Stripe publishable keys start with pk_live_ or pk_test_.";
  }
  if (input.stripeWebhook && !input.stripeWebhook.startsWith("whsec_")) {
    return "The Stripe webhook signing secret starts with whsec_. Find it on the webhook endpoint page in Stripe.";
  }
  if (input.shippoApi && !shippoMode(input.shippoApi)) {
    return "Shippo API tokens start with shippo_live_ or shippo_test_.";
  }
  if (input.shippoWebhookToken && input.shippoWebhookToken.length < 16) {
    return "Make the Shippo webhook token at least 16 characters.";
  }

  // A live secret with a test publishable key (or the reverse) breaks
  // checkout in a confusing way, so catch it here.
  const secretMode = stripeSecretMode(input.stripeSecret || stored.stripeSecret);
  const publishableMode = stripePublishableMode(
    input.stripePublishable || stored.stripePublishable,
  );
  if (secretMode && publishableMode && secretMode !== publishableMode) {
    return `The Stripe secret key is a ${secretMode} key but the publishable key is a ${publishableMode} key. Use both keys from the same mode.`;
  }
  return null;
}

/** Turn a raw Stripe SDK error into a sentence the shop owner can act on. */
export function friendlyStripeKeyError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid api key") || lower.includes("no such api key")) {
    return "Stripe did not recognize that key. Copy it again from Stripe Dashboard → Developers → API keys.";
  }
  if (lower.includes("expired")) {
    return "That Stripe key has expired. Create a new one in Stripe Dashboard → Developers → API keys.";
  }
  if (lower.includes("permission") || lower.includes("does not have the required")) {
    return "That restricted key is missing permissions. Give it Write access to Products, Prices and Checkout Sessions, then try again.";
  }
  return `Stripe rejected that key: ${message.slice(0, 200)}`;
}

/** Turn a raw Shippo SDK error into a sentence the shop owner can act on. */
export function friendlyShippoKeyError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes("401") ||
    lower.includes("token does not exist") ||
    lower.includes("invalid")
  ) {
    return "Shippo did not recognize that token. Copy it again from Shippo → Settings → API.";
  }
  return `Shippo rejected that token: ${message.slice(0, 200)}`;
}

export type KeyField =
  | "stripeSecret"
  | "stripePublishable"
  | "stripeWebhook"
  | "shippoApi"
  | "shippoWebhookToken";

/**
 * Instant feedback under a key field while the owner types, before anything
 * is sent. `ok: null` means nothing typed yet.
 */
export function describeKeyInput(
  field: KeyField,
  value: string,
  pairedSecretMode: KeyMode | null = null,
): { ok: boolean | null; text: string } {
  const v = value.trim();
  if (!v) return { ok: null, text: "" };
  if (/\s/.test(v)) return { ok: false, text: "Has a space in it. Copy the key again." };
  switch (field) {
    case "stripeSecret": {
      const mode = stripeSecretMode(v);
      if (mode) {
        const kind = v.startsWith("rk_") ? "restricted key" : "secret key";
        return { ok: true, text: `Looks like a ${mode} ${kind}. Stripe checks it when you save.` };
      }
      if (v.startsWith("pk_"))
        return {
          ok: false,
          text: "That is the publishable key. This box needs the secret key (sk_ or rk_).",
        };
      if (v.startsWith("whsec_"))
        return { ok: false, text: "That is the webhook signing secret. It goes in step 2." };
      return { ok: false, text: "Stripe secret keys start with sk_live_ or rk_live_." };
    }
    case "stripePublishable": {
      const mode = stripePublishableMode(v);
      if (!mode) {
        if (stripeSecretMode(v))
          return {
            ok: false,
            text: "That is a secret key. This box needs the publishable key (pk_).",
          };
        return { ok: false, text: "Publishable keys start with pk_live_ or pk_test_." };
      }
      if (pairedSecretMode && pairedSecretMode !== mode) {
        return {
          ok: false,
          text: `This is a ${mode} key but the secret key is ${pairedSecretMode}. Use both from the same mode.`,
        };
      }
      return { ok: true, text: `Looks like a ${mode} publishable key.` };
    }
    case "stripeWebhook":
      return v.startsWith("whsec_")
        ? { ok: true, text: "Looks like a webhook signing secret." }
        : {
            ok: false,
            text: "Signing secrets start with whsec_. Find it on the endpoint page in Stripe.",
          };
    case "shippoApi": {
      const mode = shippoMode(v);
      return mode
        ? { ok: true, text: `Looks like a ${mode} Shippo token. Shippo checks it when you save.` }
        : { ok: false, text: "Shippo tokens start with shippo_live_ or shippo_test_." };
    }
    case "shippoWebhookToken":
      return v.length >= 16
        ? { ok: true, text: "Long enough." }
        : { ok: false, text: `Needs at least 16 characters (${v.length} so far).` };
  }
}

/** Random URL-safe token for the Shippo webhook, made in the browser. */
export function generateWebhookToken(bytes = 24): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, "0")).join("");
}
