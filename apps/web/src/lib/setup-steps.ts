/**
 * Pure step logic for the admin setup wizard.
 *
 * Steps are either required (the shop cannot take real orders without them)
 * or optional (only needed for shipping). The wizard counts as finished when
 * every required step is done, so a pickup-only shop can finish it.
 *
 * Some data can't be judged automatically (is this the real bakery address?
 * are these real weights?). Those steps show "needs your review" with the
 * current values, and the owner can confirm them with one click.
 */

export type SetupStatus = {
  shipFromAddress: { street1: string; city: string; state: string } | null;
  shippableCount: number;
  unweightedCount: number;
  allWeightsSeeded: boolean;
  locationCount: number;
  locationExample: string;
  locationsLookReal: boolean;
  stripeMode: "test" | "live" | null;
  shippoMode: "test" | "live" | null;
};

export type StepId = "locations" | "stripe" | "address" | "weights" | "shippo";
export type StepState = "done" | "review" | "pending";

export type SetupStep = {
  id: StepId;
  title: string;
  description: string;
  state: StepState;
  statusText: string;
  to: string;
  optional: boolean;
  /** The owner can mark a "review" step as checked. */
  confirmable: boolean;
};

/**
 * A street address has a house number followed by a street name, such as
 * "400 President Clinton Ave". Area descriptions ("Downtown Little Rock")
 * do not.
 */
export function looksLikeStreetAddress(address: string): boolean {
  return /\b\d{1,6}\s+[A-Za-z]/.test(address) && address.includes(",");
}

function reviewOrDone(needsReview: boolean, confirmed: boolean): StepState {
  if (!needsReview || confirmed) return "done";
  return "review";
}

export function buildSetupSteps(
  status: SetupStatus,
  confirmed: ReadonlySet<StepId> = new Set(),
): SetupStep[] {
  const steps: SetupStep[] = [];

  steps.push({
    id: "locations",
    title: "Check your pickup spots",
    description: "Customers see this when they pick where to collect their order.",
    state:
      status.locationCount === 0
        ? "pending"
        : reviewOrDone(!status.locationsLookReal, confirmed.has("locations")),
    statusText:
      status.locationCount === 0
        ? "No pickup spots yet"
        : status.locationsLookReal || confirmed.has("locations")
          ? `${status.locationCount} pickup spot${status.locationCount === 1 ? "" : "s"} ready`
          : `"${status.locationExample}" has no street address. Fine if that is how you share it, otherwise add one.`,
    to: "/admin/locations",
    optional: false,
    confirmable: status.locationCount > 0 && !status.locationsLookReal,
  });

  steps.push({
    id: "stripe",
    title: "Connect Stripe for card payments",
    description: "Paste your live Stripe keys so customers can pay by card.",
    state: status.stripeMode === "live" ? "done" : status.stripeMode ? "review" : "pending",
    statusText:
      status.stripeMode === "live"
        ? "Live payments on"
        : status.stripeMode === "test"
          ? "Test mode: cards are not charged. Paste your live keys to take real payments."
          : "Not connected",
    to: "/admin/settings",
    optional: false,
    confirmable: false,
  });

  const ships = status.shippableCount > 0;
  if (ships) {
    steps.push({
      id: "address",
      title: "Set your ship-from address",
      description: "Where shipped orders leave from. Used for shipping quotes.",
      state: status.shipFromAddress ? reviewOrDone(true, confirmed.has("address")) : "pending",
      statusText: status.shipFromAddress
        ? `${status.shipFromAddress.street1}, ${status.shipFromAddress.city}, ${status.shipFromAddress.state}`
        : "Not set. Shipping quotes will fail.",
      to: "/admin/shipping",
      optional: true,
      confirmable: Boolean(status.shipFromAddress),
    });

    const weightsNeedReview = status.unweightedCount === 0 && status.allWeightsSeeded;
    steps.push({
      id: "weights",
      title: "Weigh your cookies",
      description:
        "Weigh 3 cookies together, divide by 3, and enter that as the item's weight. Used for shipping quotes.",
      state:
        status.unweightedCount > 0
          ? "pending"
          : reviewOrDone(weightsNeedReview, confirmed.has("weights")),
      statusText:
        status.unweightedCount > 0
          ? `${status.unweightedCount} item${status.unweightedCount === 1 ? "" : "s"} still need${status.unweightedCount === 1 ? "s" : ""} a weight`
          : weightsNeedReview && !confirmed.has("weights")
            ? "Every item is at the 2 oz placeholder"
            : "All items have weights",
      to: "/admin/items",
      optional: true,
      confirmable: weightsNeedReview,
    });

    steps.push({
      id: "shippo",
      title: "Connect Shippo for shipping labels",
      description: "Live shipping rates at checkout and printable labels.",
      state: status.shippoMode === "live" ? "done" : status.shippoMode ? "review" : "pending",
      statusText:
        status.shippoMode === "live"
          ? "Live"
          : status.shippoMode === "test"
            ? "Test mode: labels are not real"
            : "Not connected",
      to: "/admin/settings",
      optional: true,
      confirmable: false,
    });
  }

  return steps;
}

export function setupProgress(steps: SetupStep[]) {
  const required = steps.filter((step) => !step.optional);
  return {
    done: steps.filter((step) => step.state === "done").length,
    review: steps.filter((step) => step.state === "review").length,
    total: steps.length,
    requiredDone: required.filter((step) => step.state === "done").length,
    requiredTotal: required.length,
    allDone: steps.every((step) => step.state === "done"),
    readyToSell: required.every((step) => step.state === "done"),
  };
}
