import { describe, expect, it } from "vitest";

import { cleanClosedNote, flavorCountLabel, getHomeHeroCopy } from "./home-hero";
import { SITE_DESCRIPTION, SITE_TITLE } from "./site-meta";

const open = { showingToday: true, weekday: "Thursday", todayLabel: "Thursday, Dec 17" };
const closed = { showingToday: false, weekday: "Wednesday", todayLabel: "Wednesday, Dec 23" };

describe("getHomeHeroCopy", () => {
  it("uses singular flavor copy when one item is open today", () => {
    expect(getHomeHeroCopy({ ...open, count: 1 })).toEqual({
      open: true,
      kicker: "Open for pickup · Thursday, Dec 17",
      title: "Cake-style cookies in Little Rock.",
      sub: "1 flavor in today's batch. Choose your Downtown pickup time at checkout.",
      menuTitle: "Today's Menu",
    });
  });

  it("uses plural flavor copy when several items are open today", () => {
    expect(getHomeHeroCopy({ ...open, count: 8 }).sub).toBe(
      "8 flavors in today's batch. Choose your Downtown pickup time at checkout.",
    );
  });

  it("does not claim open when nothing can be ordered, without inventing a reason", () => {
    expect(getHomeHeroCopy({ ...open, count: 0 })).toEqual({
      open: false,
      kicker: "Menu · Thursday, Dec 17",
      title: "Cake-style cookies in Little Rock.",
      sub: "Nothing is available to order right now. Browse the full menu or check back soon.",
      menuTitle: "Today's Menu",
    });
  });

  it("falls back to default closed copy when there is no note", () => {
    expect(getHomeHeroCopy({ ...closed, count: 8, closedNote: "  " })).toEqual({
      open: false,
      kicker: "Closed · next pickup Wednesday, Dec 23",
      title: "Reserve Wednesday's cookie batch.",
      sub: "Same-day pickup is closed. 8 flavors open for Wednesday pickup in Downtown Little Rock.",
      menuTitle: "Wednesday's Menu",
    });
  });

  it("uses the admin closed note and strips its trailing punctuation", () => {
    expect(
      getHomeHeroCopy({ ...closed, count: 1, closedNote: " Closed for the holiday!! " }).sub,
    ).toBe("Closed for the holiday. 1 flavor open for Wednesday pickup in Downtown Little Rock.");
    expect(getHomeHeroCopy({ ...closed, count: 3, closedNote: "Back soon." }).sub).toBe(
      "Back soon. 3 flavors open for Wednesday pickup in Downtown Little Rock.",
    );
  });

  it("points to the next pickup day when closed with nothing listed", () => {
    expect(getHomeHeroCopy({ ...closed, count: 0, closedNote: null }).sub).toBe(
      "Same-day pickup is closed. Next Downtown Little Rock pickup opens Wednesday.",
    );
  });
});

describe("helpers", () => {
  it("formats flavor counts", () => {
    expect(flavorCountLabel(0)).toBe("0 flavors");
    expect(flavorCountLabel(1)).toBe("1 flavor");
  });

  it("cleans closed notes", () => {
    expect(cleanClosedNote(undefined)).toBe("");
    expect(cleanClosedNote("Snow day?!")).toBe("Snow day");
  });

  it("keeps SEO strings within search snippet lengths", () => {
    expect(SITE_TITLE).toHaveLength(57);
    expect(SITE_DESCRIPTION).toHaveLength(150);
  });
});
