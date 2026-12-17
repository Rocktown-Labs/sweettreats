# Product Marketing Context — Sweet Treats LR

**Document version:** v1
**Last updated:** 2026-12-17

---

## Product Overview

**One-liner:** Thick, soft cake-style cookies baked in daily batches in Little Rock and ordered online for timed Downtown Little Rock pickup.

**What it does:** Sweet Treats LR (`https://sweettreatslr.com`) is a direct-to-consumer online storefront and order-management app for a Little Rock cookie bakery. Shoppers see what is actually on today's menu (8 cake-style cookies at $5.00 each on live prod today, out of 9 flavors in the full `/menu` catalog), add flavors to a bag against live inventory, and reserve a 30-minute pickup window at checkout between 11:00 AM and 11:00 PM Central.

**Product category:** Local bakery / specialty cake-style cookies (direct online pre-order and pickup).

**Product type:** B2C local food e-commerce storefront (TanStack Start + Cloudflare D1 + Stripe Checkout).

**Business model & pricing:** Direct retail cookie sales via Stripe Checkout. Live production pricing today is **$5.00 per cookie** across all 8 available flavors (Chocolate Chip, Strawberry Crunch, Strawberry Lemon Cheesecake, Red Velvet White Chip, Birthday Cake, Caramel Apple Crunch, Cookies & Cream, S'mores, plus Triple Chocolate Pecan in the full `/menu` catalog). Pack/box pricing and USPS shipping rates via Shippo are supported in the codebase/admin, not confirmed live on prod today.

---

## Target Audience

**Target segment (B2C):** Local dessert buyers in Little Rock and Central Arkansas who want thick, bakery-style cookies the same day or scheduled ahead for a gathering, without driving across town blindly or messaging back and forth on social media.

**Decision-makers:** Individual consumers buying for themselves, a partner/household, friends, or an office/team pickup.

**Primary use case:** Locking in specific daily cookie flavors online and picking them up at a chosen 30-minute time slot in Downtown Little Rock (River Market area).

**Jobs to be done:**

- Treat yourself to a substantial, rich cookie today without settling for grocery-aisle packaged cookies.
- Claim limited daily-batch flavors before they sell out, with a guaranteed pickup time.
- Pick up an easy multi-flavor box for a small celebration, date night, or office drop-off (up to 30 days ahead).

**Use cases:**

- Same-day afternoon or evening sweet craving (pickup slots run 11:00 AM to 11:00 PM Central with 30-minute minimum notice).
- Planned pickup for a birthday, weekend hangout, or office treat (schedulable up to 30 days out).
- Quick front-counter or curbside pickup in Downtown Little Rock without waiting in a walk-up line.

**Personas (B2B only):** N/A — Sweet Treats LR is a B2C local bakery. (If corporate catering/bulk office orders become a formal offering later, capture office managers and event planners here.)

---

## Problems & Pain Points

**Core problem:** Wanting thick, loaded, fresh-baked cookies in Little Rock today without guessing which flavors are actually available, driving to a counter only to find your flavor gone, or waiting in a walk-up line.

**Why alternatives fall short:**

- Grocery bakery and packaged cookies are convenient, but thin, shelf-stable, or light on mix-ins and toppings.
- Social-DM ordering from local bakers requires waiting on replies to learn today's flavors, price, stock, and pickup logistics.
- National cookie chains focus on standardized rotating menus rather than live Downtown Little Rock shelf counts and direct local pickup slots.

**What it costs them:** Wasted downtown parking/driving for sold-out flavors, delayed treats from DM back-and-forth, or settling for a forgettable packaged snack.

**Emotional tension:** Anticipation when seeing rich cookie flavors online versus annoyance when a flavor sells out mid-trip or pickup timing is vague.

---

## Competitive Landscape

> **Note:** Specific competitor names, prices, and positioning claims below reflect category dynamics in Little Rock and have not yet been benchmarked against named local shops (`[NEED: founder list of top 2-3 local competitors customers compare Sweet Treats LR against]`).

**Direct:** National gourmet cookie chains and local Little Rock cookie bakeries — fall short for buyers who want real-time per-location shelf stock, scheduled 30-minute pickup windows up to 11:00 PM, or Sweet Treats LR's specific cake-style flavor lineup.

**Secondary:** Local cupcake shops, donut shops, ice cream/shake counters, and coffee shop pastry cases — solve the "sweet treat today" craving, but miss buyers specifically wanting thick, loaded cookies that hold up in a box for later.

**Indirect:** Grocery store bakery cases and home baking — lower price or DIY control, but lack the thick cake-style texture, specialty toppings (strawberry crunch, cheesecake, caramel apple crunch), and zero-prep convenience.

---

## Differentiation

**Key differentiators:**

- **Thick, soft cake-style cookies with heavy mix-ins:** Real menu flavors center on rich cake-style textures and toppings (strawberry crunch, cheesecake, marshmallow and graham cracker, candy bar chunks, sprinkles, white chocolate chips).
- **Live daily menu with real per-location stock:** The storefront only advertises what is actually available for that pickup date and surfaces low-stock cues (`Only 6 left`) strictly from real inventory counts.
- **Same-day and advance 30-minute pickup slots (11:00 AM–11:00 PM Central):** Customers pick an exact half-hour window with 30 minutes minimum notice, or schedule up to 30 days ahead, at Downtown Little Rock (River Market area) with front-counter pickup and curbside available upon request.

**How we do it differently:** The storefront automatically rolls past closed dates or end-of-day cutoff windows to the next bookable pickup date, tracks shelf inventory per location, and reserves stock at checkout so online orders match what is physically on the shelf.

**Why that's better:** Buyers know before they leave home which flavors are in today's batch, how many are left when stock runs low, and exactly when their order will be ready.

**Why customers choose us:** `[NEED: verified customer reasons from reviews, DMs, or post-purchase survey — do not guess beyond product/fulfillment facts]`

### Codebase vs. Live Production Reality (Audit Note for Downstream Skills)

1. **Product scope mismatch:** `apps/web/src/routes/__root.tsx` (meta/OG/Twitter/JSON-LD) and email templates (`packages/email/emails/welcome-email.tsx`, `abandoned-cart-email.tsx`, `customer-order-confirmation.tsx`) currently say `"Artisanal fresh-baked cookies, custom cakes, signature shakes..."` with exclamation points, and the home footer says `"Cookies, jars, and pickup treats"`. Live production today sells **cookies only** (`Cookies` category: 8 active today on `/`, 9 total on `/menu`). Never promise cakes, shakes, or jars in `/` hero copy unless confirmed live.
2. **Location & shipping mismatch:** North Little Rock (Argenta / Main St District) and US shipping (Shippo) exist in codebase/admin/emails as configurable features, but only **Downtown Little Rock (River Market area)** is confirmed live on prod `/checkout` today. Do not promise North Little Rock pickup or shipping in `/` hero copy until confirmed live.

---

## Objections & Anti-Personas

| Objection                                            | Response (from verified product behavior)                                                                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Will my flavor sell out before I get there?"        | Live menu cards track real shelf stock and show `Only {n} left` when inventory drops to 6 or fewer; checking out reserves your cookies.                                                     |
| "How soon can I pick up today?"                      | Same-day pickup slots open every 30 minutes from 11:00 AM to 11:00 PM Central with 30 minutes minimum kitchen notice (`PICKUP_LEAD_MINUTES = 30`).                                          |
| "Can I order ahead for a weekend or event?"          | Yes. Pickup slots can be scheduled up to 30 days in advance at checkout (`PICKUP_WINDOW_DAYS = 30`).                                                                                        |
| "Do I have to come inside?"                          | Front-counter pickup is standard in Downtown Little Rock (River Market area), with curbside pickup available upon request.                                                                  |
| "Can I get pickup in North Little Rock or shipping?" | `[NEED: founder confirmation on launch dates]` Currently only Downtown Little Rock pickup is confirmed active on live checkout; do not advertise NLR or shipping yet.                       |
| "What about allergies?"                              | Each `/item/$id` page lists ingredients and an allergens field (with `"Ask before ordering"` fallback if not populated). `[NEED: founder confirmation on nut/cross-contact kitchen policy]` |

**Anti-persona:**

- Buyers seeking custom multi-tier wedding/birthday cakes, milkshakes, or guaranteed nationwide shipping right now (not active on live prod today).
- Bargain hunters looking for $1/cookie grocery multipacks.
- Last-second buyers needing pickup in under 30 minutes without waiting for the next slot.

---

## Switching Dynamics (JTBD Four Forces)

- **Push:** Grocery cookies feel generic and dry; DM-ordering from local bakers means guessing availability and waiting for replies; driving downtown without pre-ordering risks sold-out flavors.
- **Pull:** Knowing all 8 flavors baked today, seeing real stock before driving, picking an exact 30-minute Downtown Little Rock pickup slot (11:00 AM–11:00 PM), and getting thick, loaded cake-style cookies.
- **Habit:** Grabbing whatever is on the grocery bakery shelf or driving to a familiar national chain out of muscle memory.
- **Anxiety:** "Will the cookies still be soft/fresh if I pick up later?" / "Is curbside or parking easy in the River Market area?" / "Are there hidden fees or slow checkout?" `[NEED: customer-interview verification of top checkout hesitations]`

---

## Customer Language

**Verified verbatim brand & storefront phrases (from logo, UI, and codebase):**

- Brand motto (circular logo): `"DON'T CHEAT YA SELF, TREAT YA SELF"`
- Storefront labels: `"Today's Menu"`, `"Today's Batch"`, `"Available today"`, `"Only 6 left"`, `"choose your time at checkout"`
- Pickup copy: `"Downtown Little Rock (River Market area)"`, `"Pick up at the front counter. Curbside pickup available upon request."`
- Product texture/flavor phrasing (live menu + seed descriptions): `"thick, soft, cake-style"`, `"crisp golden edges, a soft chewy center, and generous chocolate chunks"`, `"bright strawberry flavor, creamy white chocolate, and a crisp strawberry crunch"`, `"soft cocoa-red velvet cookie loaded with white chocolate chips"`

**How customers describe the problem & us (verbatim):**

- `[NEED: customer review, Instagram DM, or order-note quotes — none exist in the repository yet]`

**Words to use:** cake-style, thick, soft, daily batch / today's batch, baked today, flavor, pickup slot / pickup time, Downtown Little Rock, River Market area, front counter, curbside upon request, treat yourself.

**Words to avoid:** artisanal, indulgence / indulgent, decadent, elevate, handcrafted (overused bakery cliché — especially without founder production details), custom cakes, signature shakes, seamless, curated.

**Glossary:**
| Term | Meaning |
|------|---------|
| Today's Batch | The flavors marked available for the active pickup day (`Main Cookies` maps to `Today's Batch` in card eyebrows). |
| Pickup slot | A 30-minute checkout window between 11:00 AM and 11:00 PM Central, requiring at least 30 minutes notice. |
| Per-location shelf stock | Independent cookie counts per pickup location so online orders only sell cookies physically on that shelf. |
| Pack / Cookie jar | Multi-cookie bundle or jar SKU supported in the codebase/admin; not confirmed active on live `/` today. |

---

## Brand Values

_Candidate values auto-drafted from enforced product and code decisions. Every `Costs us:` line is left blank until the founder confirms the real trade-off._

**1. Only sell what is actually on the shelf**
You see the flavors baked for your pickup day, and when a flavor drops to six cookies or fewer, we show the real count instead of letting you check out on an empty tray.
_Costs us:_ `[NEED: founder confirmation]`

**2. Give your trip a real pickup clock**
You choose a 30-minute window at checkout so you are not guessing when your batch is ready or standing around at the counter.
_Costs us:_ `[NEED: founder confirmation]`

**3. Keep the menu focused on big, loaded cookies**
Instead of padding the menu with filler items, every slot in today's batch is a $5 thick, cake-style cookie built around bold mix-ins and toppings.
_Costs us:_ `[NEED: founder confirmation]`

**4. Don't cheat yourself, treat yourself**
Borrowed straight from the logo motto: a cookie run should feel warm, generous, and unpretentious, not like a luxury lecture.
_Costs us:_ `[NEED: founder confirmation]`

**Where each one is enforced:**

1. Per-location inventory matrix (`menu_item_location_inventory`), conditional atomic stock reservation (`WHERE available AND quantity >= n`), and low-stock threshold (`<= 6`) in `apps/web/src/lib/api.ts`, `apps/web/src/lib/inventory.ts`, and `apps/web/src/components/cookie-card.tsx`.
2. Shop-timezone slot enforcement (`America/Chicago`), `PICKUP_LEAD_MINUTES = 30`, `PICKUP_STEP_MINUTES = 30`, `PICKUP_WINDOW_DAYS = 30`, and automatic rollover to the next open day when same-day slots close in `apps/web/src/lib/pickup.ts` and `apps/web/src/lib/api.ts`.
3. Single-category live storefront catalog (`Cookies`) and daily menu curation (`daily_menu_items` overrides) in `apps/web/src/routes/index.tsx` and `apps/web/src/lib/api.ts`.
4. Brand mark motto `"DON'T CHEAT YA SELF, TREAT YA SELF"` on `/sweet-treats-logo.png` and straightforward item cards with direct `+ Add` controls in `apps/web/src/components/cookie-card.tsx`.

---

## Brand Voice

| Attribute                                   | Means                                                                        | Doesn't mean                                                                   | Example line (from logo / repo)                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Warm and plain-spoken                       | Everyday words, clear food descriptions, zero bakery pretension              | Stiff, corporate, or "artisanal" gourmet jargon                                | `"Pick up at the front counter. Curbside pickup available upon request."`                            |
| Unapologetically indulgent (in plain terms) | Celebrates thick cookies, heavy mix-ins, and treating yourself without guilt | Flowery prose ("decadent symphony") or nutrition-shaming jokes                 | `"DON'T CHEAT YA SELF, TREAT YA SELF"`                                                               |
| Concrete and honest                         | States exact counts, real stock limits, prices, and pickup rules             | Fake urgency ("hurry before gone!"), exclamation spam, or unconfirmed promises | `"Only 6 left"` / `"A thick golden cookie with brown butter, chopped chocolate, and a soft middle."` |
| Little Rock local                           | Anchored in Downtown Little Rock and real pickup habits                      | Generic copy that could belong to any city or national chain                   | `"Downtown Little Rock (River Market area)"`                                                         |

**Tone by context:**

- **Support:** Calm, direct, neighborly; state what happened with the order/pickup slot and the exact fix in the first sentence. No jokes when someone's order is delayed.
- **Launch / New flavor drops:** Warm energy carried by concrete flavor details (crust, filling, mix-ins, pickup day), zero superlatives or exclamation spam.
- **Errors and in-product messages:** Clear, one-step instructions (e.g., exact stock limit remaining, next bookable pickup slot); zero blame or cuteness.
- **Promos / Email & Cart reminders:** Friendly nudge naming the exact cookies left in the bag and pickup convenience, without fake countdowns or guilt trips.
- **Social (`@sweettreatslr`):** Personality-forward, playful "treat ya self" energy paired with real batch photos and today's pickup reminder.

**Terms we own:** `Today's Batch`, `Today's Menu`, `Cake-style cookies`, `Downtown Little Rock pickup`, `Treat ya self`.

**Never use (and why):**

- `Artisanal` — generic bakery cliché that clashes with the approachable `"TREAT YA SELF"` voice.
- `Custom cakes` / `Signature shakes` (until actually on the menu) — creates immediate trust break when shoppers land on a cookies-only menu.
- `North Little Rock pickup` / `Nationwide shipping` (on `/` until confirmed live) — sets expectations checkout cannot currently fulfill.
- `Indulgence` / `Decadent` / `Elevate` / `Seamless` — abstract AI/marketing filler; describe the chocolate chunks, cheesecake filling, or 30-minute pickup slot instead.
- Exclamation points (`!`) in UI/hero/meta copy — reads breathless and promotional rather than confident.

---

## Proof Points

**Verified today:**

- Live daily menu of 8 cake-style cookies at $5.00 each (9 total flavors on `/menu`), backed by real per-location stock tracking (`Only {n} left` when `<= 6`) and daily 11:00 AM–11:00 PM Central pickup windows.

**Verified gaps (do NOT fabricate — unlock before using in copy):**

- **Metrics:** `[NEED: total orders fulfilled, repeat customer rate, average order value from Stripe/D1]`
- **Customer testimonials / reviews:** `[NEED: Google Business Profile rating/review count, or 3-5 named customer quotes from reviews/IG DMs]`
- **Notable local proof / press:** `[NEED: local Little Rock features, pop-ups, markets, or events]`
- **Founder story:** `[NEED: founder name, why they started baking cake-style cookies in Little Rock, and what makes their recipe different]`

**Value themes:**
| Theme | Proof status |
|-------|--------------|
| Rich cake-style flavors | Supported by live product descriptions and photos on `/` and `/menu`. |
| Real-time availability & scheduled pickup | Supported by `pickup.ts` and per-location inventory logic in `api.ts`. |
| Customer love / social proof | Missing — `[NEED: verified review export or named customer quotes]`. |

---

## Goals

**Business goal:** Turn local Little Rock visitors and Instagram followers (`@sweettreatslr`) into completed Downtown Little Rock pickup orders (and capture repeat orders via customer accounts).

**Key conversion action on `/`:** Scroll/jump from the hero into `#todays-menu`, add cookies directly via `+ Add`, and proceed to `/cart` → `/checkout`.

**Current metrics:** `[NEED: baseline `/` bounce rate, add-to-cart rate, and checkout completion rate from Traks analytics]`

---

## Paid Ads (optional)

N/A — No paid ad campaigns, target CPA/ROAS, or ad-account conventions exist in the repository.

---

## Learnings

_Decisions and tested lessons. Newest first. Keep it to about 20 active entries._

| Date | Learning | Evidence | Applies to | Status |
| ---- | -------- | -------- | ---------- | ------ |

---

## Changelog

_Newest first. One line per revision: what changed and why._

- v1 (2026-12-17) — Initial context auto-drafted from codebase and live storefront.
