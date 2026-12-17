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
  /** Drives the status dot: true only when something can be ordered for the shown day. */
  open: boolean;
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

  if (showingToday && count > 0) {
    return {
      open: true,
      kicker: `Open for pickup · ${todayLabel}`,
      title: "Cake-style cookies in Little Rock.",
      sub: `${flavorCount} in today's batch. Choose your Downtown pickup time at checkout.`,
      menuTitle: "Today's Menu",
    };
  }

  // Nothing orderable anywhere in the lookahead window: the API falls back to today, but the
  // cause could be an unposted batch, a sell-out, or no slots left, so do not claim "open".
  if (showingToday) {
    return {
      open: false,
      kicker: `Menu · ${todayLabel}`,
      title: "Cake-style cookies in Little Rock.",
      sub: "Nothing is available to order right now. Browse the full menu or check back soon.",
      menuTitle: "Today's Menu",
    };
  }

  const note = cleanClosedNote(closedNote);
  const closedLead = note ? `${note}.` : "Same-day pickup is closed.";

  return {
    open: false,
    kicker: `Closed · next pickup ${todayLabel}`,
    title: `Reserve ${weekday}'s cookie batch.`,
    sub:
      count > 0
        ? `${closedLead} ${flavorCount} open for ${weekday} pickup in Downtown Little Rock.`
        : `${closedLead} Next Downtown Little Rock pickup opens ${weekday}.`,
    menuTitle: `${weekday}'s Menu`,
  };
}
