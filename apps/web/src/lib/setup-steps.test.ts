import { describe, expect, it } from "vitest";

import {
  buildSetupSteps,
  looksLikeStreetAddress,
  setupProgress,
  type SetupStatus,
} from "./setup-steps";

const base: SetupStatus = {
  shipFromAddress: null,
  shippableCount: 0,
  unweightedCount: 0,
  allWeightsSeeded: false,
  locationCount: 1,
  locationExample: "Downtown Little Rock (River Market area), Little Rock, AR",
  locationsLookReal: false,
  stripeMode: null,
  shippoMode: null,
};

describe("looksLikeStreetAddress", () => {
  it("tells street addresses from area descriptions", () => {
    expect(looksLikeStreetAddress("400 President Clinton Ave, Little Rock, AR 72201")).toBe(true);
    expect(
      looksLikeStreetAddress("Downtown Little Rock (River Market area), Little Rock, AR"),
    ).toBe(false);
  });
});

describe("buildSetupSteps", () => {
  it("hides shipping steps for a pickup-only shop", () => {
    const ids = buildSetupSteps(base).map((step) => step.id);
    expect(ids).toEqual(["locations", "stripe"]);
  });

  it("lets a pickup-only shop finish with a confirmed area and live Stripe", () => {
    const steps = buildSetupSteps({ ...base, stripeMode: "live" }, new Set(["locations"]));
    const progress = setupProgress(steps);
    expect(progress.readyToSell).toBe(true);
    expect(progress.allDone).toBe(true);
  });

  it("keeps Stripe test mode as needing a look", () => {
    const stripe = buildSetupSteps({ ...base, stripeMode: "test" }).find((s) => s.id === "stripe");
    expect(stripe?.state).toBe("review");
    expect(stripe?.confirmable).toBe(false);
  });

  it("shows optional shipping steps when items ship, without blocking ready-to-sell", () => {
    const steps = buildSetupSteps(
      {
        ...base,
        shippableCount: 9,
        allWeightsSeeded: true,
        shipFromAddress: { street1: "1 Main St", city: "Little Rock", state: "AR" },
        stripeMode: "live",
        locationsLookReal: true,
      },
      new Set(),
    );
    expect(steps.map((s) => s.id)).toEqual(["locations", "stripe", "address", "weights", "shippo"]);
    expect(steps.filter((s) => s.optional).map((s) => s.id)).toEqual([
      "address",
      "weights",
      "shippo",
    ]);
    const progress = setupProgress(steps);
    expect(progress.readyToSell).toBe(true);
    expect(progress.allDone).toBe(false);
    expect(steps.find((s) => s.id === "weights")?.statusText).toMatch(/2 oz placeholder/);
  });

  it("marks confirmed review steps done", () => {
    const steps = buildSetupSteps(
      {
        ...base,
        shippableCount: 2,
        allWeightsSeeded: true,
        shipFromAddress: { street1: "1 Main St", city: "Little Rock", state: "AR" },
      },
      new Set(["address", "weights"]),
    );
    expect(steps.find((s) => s.id === "address")?.state).toBe("done");
    expect(steps.find((s) => s.id === "weights")?.state).toBe("done");
  });
});
