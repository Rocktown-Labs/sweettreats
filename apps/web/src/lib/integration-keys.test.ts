import { describe, expect, it } from "vitest";

import {
  checkIntegrationKeyFormats,
  describeKeyInput,
  generateWebhookToken,
  friendlyShippoKeyError,
  friendlyStripeKeyError,
  stripeSecretMode,
} from "./integration-keys";

describe("stripeSecretMode", () => {
  it("accepts secret and restricted keys", () => {
    expect(stripeSecretMode("sk_live_abc")).toBe("live");
    expect(stripeSecretMode("rk_live_abc")).toBe("live");
    expect(stripeSecretMode("rk_test_abc")).toBe("test");
    expect(stripeSecretMode("pk_live_abc")).toBeNull();
    expect(stripeSecretMode("")).toBeNull();
  });
});

describe("checkIntegrationKeyFormats", () => {
  it("passes a matching live set", () => {
    expect(
      checkIntegrationKeyFormats({
        stripeSecret: "rk_live_x",
        stripePublishable: "pk_live_x",
        stripeWebhook: "whsec_x",
        shippoApi: "shippo_live_x",
        shippoWebhookToken: "a-long-random-token",
      }),
    ).toBeNull();
  });

  it("spots a publishable key pasted into the secret field", () => {
    expect(checkIntegrationKeyFormats({ stripeSecret: "pk_live_x" })).toMatch(/publishable key/);
  });

  it("rejects mixed live and test Stripe keys in one save", () => {
    expect(
      checkIntegrationKeyFormats({ stripeSecret: "sk_live_x", stripePublishable: "pk_test_x" }),
    ).toMatch(/live key but the publishable key is a test key/);
  });

  it("checks a new key against the stored counterpart", () => {
    expect(
      checkIntegrationKeyFormats({ stripePublishable: "pk_live_x" }, { stripeSecret: "sk_test_x" }),
    ).toMatch(/test key but the publishable key is a live key/);
    expect(
      checkIntegrationKeyFormats({ stripePublishable: "pk_live_x" }, { stripeSecret: "sk_live_x" }),
    ).toBeNull();
  });

  it("flags bad webhook secrets and short tokens", () => {
    expect(checkIntegrationKeyFormats({ stripeWebhook: "we_123" })).toMatch(/whsec_/);
    expect(checkIntegrationKeyFormats({ shippoWebhookToken: "short" })).toMatch(/16/);
    expect(checkIntegrationKeyFormats({ shippoApi: "abc" })).toMatch(/shippo_live_/);
  });
});

describe("friendly errors", () => {
  it("rewrites common Stripe errors", () => {
    expect(friendlyStripeKeyError("Invalid API Key provided: sk_live_****")).toMatch(
      /did not recognize/,
    );
    expect(
      friendlyStripeKeyError("The provided key does not have the required permissions"),
    ).toMatch(/Products, Prices and Checkout Sessions/);
    expect(friendlyStripeKeyError("Something odd")).toMatch(/^Stripe rejected that key/);
  });

  it("rewrites a Shippo 401", () => {
    expect(friendlyShippoKeyError("API error 401: Token does not exist")).toMatch(
      /did not recognize/,
    );
  });
});

describe("describeKeyInput", () => {
  it("is quiet when empty", () => {
    expect(describeKeyInput("stripeSecret", "  ").ok).toBeNull();
  });

  it("explains the common mix-ups", () => {
    expect(describeKeyInput("stripeSecret", "pk_live_x").text).toMatch(/publishable key/);
    expect(describeKeyInput("stripeSecret", "whsec_x").text).toMatch(/step 2/);
    expect(describeKeyInput("stripePublishable", "sk_live_x").text).toMatch(/secret key/);
    expect(describeKeyInput("stripeSecret", "sk_live_ x").ok).toBe(false);
  });

  it("confirms good keys with their mode", () => {
    expect(describeKeyInput("stripeSecret", "rk_live_x")).toEqual({
      ok: true,
      text: "Looks like a live restricted key. Stripe checks it when you save.",
    });
    expect(describeKeyInput("shippoApi", "shippo_test_x").text).toMatch(/test Shippo token/);
  });

  it("flags a publishable key from the other mode", () => {
    expect(describeKeyInput("stripePublishable", "pk_test_x", "live").ok).toBe(false);
    expect(describeKeyInput("stripePublishable", "pk_live_x", "live").ok).toBe(true);
  });

  it("counts token length", () => {
    expect(describeKeyInput("shippoWebhookToken", "short").text).toMatch(/5 so far/);
    expect(generateWebhookToken()).toMatch(/^[0-9a-f]{48}$/);
  });
});
