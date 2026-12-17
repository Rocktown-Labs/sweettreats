/**
 * Copy for the home `/` hero ("slim ticket"). Kept pure so every open/closed
 * and empty-menu combination is unit tested. Wording is locked in the shared
 * Variant A copy spec; keep it free of invented claims, urgency or reviews.
 */

export type HomeHeroInput = {
  /** True when the menu shown is for today (not the next open pickup day). */
  showingToday: boolean;
  /** Number of items available on the menu being shown. */
  count: number;
  /** Long weekday of the menu date, e.g. "Wednesday". */
  weekday: string;
  /** Formatted menu date, e.g. "Thursday, Dec 17". */
  todayLabel: string;
  /** Optional admin note explaining why today is closed. */
  closedNote?: string | null;
};

export type HomeHeroCopy = {
  kicker: string;
  title: string;
  sub: string;
  menuTitle: string;
};

export function flavorCountLabel(count: number) {
  return `${count} ${count === 1 ? "flavor" : "flavors"}`;
}

/** Trim an admin note and drop trailing sentence punctuation so we can add our own period. */
export function cleanClosedNote(note?: string | null) {
  return note?.trim().replace(/[.!?]+$/, "") ?? "";
}

export function getHomeHeroCopy({
  showingToday,
  count,
  weekday,
  todayLabel,
  closedNote,
}: HomeHeroInput): HomeHeroCopy {
  const flavorCount = flavorCountLabel(count);

  if (showingToday) {
    return {
      kicker: `Open for pickup · ${todayLabel}`,
      title: "Cake-style cookies in Little Rock.",
      sub:
        count > 0
          ? `${flavorCount} in today's batch. Choose your Downtown pickup time at checkout.`
          : "Today's batch is not posted yet. Browse the full menu or check back soon.",
      menuTitle: "Today's Menu",
    };
  }

  const note = cleanClosedNote(closedNote);
  const closedLead = note ? `${note}.` : "Same-day pickup is closed.";

  return {
    kicker: `Closed · next pickup ${todayLabel}`,
    title: `Reserve ${weekday}'s cookie batch.`,
    sub:
      count > 0
        ? `${closedLead} ${flavorCount} open for ${weekday} pickup in Downtown Little Rock.`
        : `${closedLead} Next Downtown Little Rock pickup opens ${weekday}.`,
    menuTitle: `${weekday}'s Menu`,
  };
}
