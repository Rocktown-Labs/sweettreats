/**
 * PROTOTYPE ONLY (throwaway branch `prototype/hero-cleanup`).
 *
 * Question: what should the home hero look like once the duplicate logo is gone?
 * Three structurally different variants of the `/` hero, switchable via
 * `?variant=A|B|C` on the existing home route. All variants use the real
 * `getTodayMenu()` data, the real `CookieCard` grid and the real cart.
 * The nav header keeps the only logo; no variant renders it again.
 */
import { Link } from "@tanstack/react-router";
import { ArrowDown, Clock3, MapPin, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { CookieCard } from "../components/cookie-card";
import { useCart } from "../lib/cart";
import { formatMoney, imageUrl } from "../lib/format";
import type { getTodayMenu } from "../lib/api";

type Menu = Awaited<ReturnType<typeof getTodayMenu>>;
type MenuItem = Menu["items"][number];

export type HeroProps = {
  menu: Menu;
  availableItems: MenuItem[];
  todayLabel: string;
  weekday: string;
  showingToday: boolean;
};

export const HERO_VARIANTS = [
  { key: "A", name: "Slim ticket" },
  { key: "B", name: "Order rail" },
  { key: "C", name: "Featured pick" },
] as const;

export type HeroVariantKey = (typeof HERO_VARIANTS)[number]["key"];

function countLabel(count: number) {
  return `${count} treat${count === 1 ? "" : "s"}`;
}

function MenuGrid({ items }: { items: MenuItem[] }) {
  if (items.length === 0) {
    return (
      <p className="proto-empty">
        Today&apos;s batch is still being set. Check back soon or follow{" "}
        <a href="https://instagram.com/sweettreatslr" target="_blank" rel="noreferrer">
          @sweettreatslr
        </a>
        .
      </p>
    );
  }
  return (
    <div className="flyer-menu-grid">
      {items.map((item) => (
        <CookieCard key={item.id} item={item} />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * A: Slim ticket. One short horizontal band: headline + day/pickup facts on
 * the left, a single "Start your order" action on the right. The menu grid
 * starts right underneath, so the first cookie row sits above the fold.
 * ------------------------------------------------------------------------- */
export function VariantA({ availableItems, todayLabel, weekday, showingToday }: HeroProps) {
  return (
    <>
      <section className="proto-a" aria-labelledby="proto-a-title">
        <div className="proto-a-copy">
          <p className="proto-a-kicker">
            <span className={showingToday ? "proto-dot" : "proto-dot proto-dot-off"} />
            {showingToday
              ? `Open for pickup · ${todayLabel}`
              : `Closed today · next pickup ${todayLabel}`}
          </p>
          <h1 id="proto-a-title" className="proto-a-title">
            {showingToday ? "Fresh cookies, ready today." : `Order now for ${weekday}.`}
          </h1>
          <p className="proto-a-sub">
            {countLabel(availableItems.length)} on the menu. Pick your pickup time at checkout.
          </p>
        </div>
        <div className="proto-a-actions">
          <a href="#todays-menu" className="primary-button proto-a-cta">
            Start your order
            <ArrowDown size={16} aria-hidden="true" />
          </a>
          <Link to="/menu" className="text-button">
            Full menu
          </Link>
        </div>
      </section>

      <section id="todays-menu" className="proto-menu-section">
        <div className="proto-a-menu-head">
          <h2 className="proto-a-menu-title">
            {showingToday ? "Today's Menu" : `${weekday}'s Menu`}
          </h2>
          <span>{todayLabel}</span>
        </div>
        <MenuGrid items={availableItems} />
      </section>
    </>
  );
}

/* ---------------------------------------------------------------------------
 * B: Order rail. No hero banner at all: the menu IS the hero. A sticky left
 * rail carries the day, pickup facts, the 3 steps and a live cart total with
 * Checkout as the primary action. On mobile the rail collapses to a bar.
 * ------------------------------------------------------------------------- */
export function VariantB({ menu, availableItems, todayLabel, weekday, showingToday }: HeroProps) {
  const cart = useCart();
  return (
    <div className="proto-b">
      <aside className="proto-b-rail" aria-label="Pickup details">
        <p className="proto-b-day">{showingToday ? "Today" : `Next pickup`}</p>
        <p className="proto-b-date">{todayLabel}</p>
        <p className={showingToday ? "proto-b-status" : "proto-b-status proto-b-status-off"}>
          {showingToday ? "Taking pickup orders" : "Closed today"}
        </p>
        {menu.closedNote ? <p className="proto-b-note">{menu.closedNote}</p> : null}
        <ol className="proto-b-steps">
          <li>Add your treats</li>
          <li>Choose a pickup time at checkout</li>
          <li>Grab them in Little Rock</li>
        </ol>
        <div className="proto-b-cart">
          {cart.count > 0 ? (
            <>
              <span>
                {cart.count} item{cart.count === 1 ? "" : "s"} · {formatMoney(cart.subtotalCents)}
              </span>
              <Link to="/cart" className="primary-button">
                <ShoppingBag size={16} aria-hidden="true" />
                Checkout
              </Link>
            </>
          ) : (
            <span className="proto-b-cart-empty">Your bag is empty. Tap Add on any treat.</span>
          )}
        </div>
      </aside>

      <section className="proto-b-main" aria-labelledby="proto-b-title">
        <div className="proto-b-head">
          <h1 id="proto-b-title" className="proto-b-title">
            {showingToday ? "Today's Menu" : `${weekday}'s Menu`}
          </h1>
          <p>
            {countLabel(availableItems.length)} on the menu ·{" "}
            <Link to="/menu" className="proto-inline-link">
              see everything
            </Link>
          </p>
        </div>
        <MenuGrid items={availableItems} />
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * C: Featured pick. Photo-led split: one real menu item (featured flag, else
 * the first available) with a one-tap Add, so the hero itself converts.
 * A compact fact row sits under it and the full grid follows.
 * ------------------------------------------------------------------------- */
export function VariantC({ availableItems, todayLabel, weekday, showingToday }: HeroProps) {
  const cart = useCart();
  const pick = availableItems.find((item) => item.featured) ?? availableItems[0];
  const others = pick ? availableItems.filter((item) => item.id !== pick.id) : availableItems;
  const inCart = pick ? (cart.lines.find((line) => line.id === pick.id)?.quantity ?? 0) : 0;

  return (
    <>
      {pick ? (
        <section className="proto-c" aria-labelledby="proto-c-title">
          <Link to="/item/$id" params={{ id: pick.id }} className="proto-c-photo">
            <img src={imageUrl(pick.imageKey)} alt={pick.name} width={640} height={480} />
            <span className="proto-c-sticker">{showingToday ? "On today's menu" : weekday}</span>
          </Link>
          <div className="proto-c-copy">
            <p className="eyebrow">{showingToday ? "Today's pick" : `${weekday}'s pick`}</p>
            <h1 id="proto-c-title" className="proto-c-title">
              {pick.name}
            </h1>
            <p className="proto-c-desc">{pick.description}</p>
            <div className="proto-c-buy">
              <strong>{formatMoney(pick.priceCents)}</strong>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  cart.addItem(pick);
                  toast.success(`${pick.name} added`);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                {inCart > 0 ? `Add another (${inCart} in bag)` : "Add to order"}
              </button>
            </div>
            <ul className="proto-c-facts">
              <li>
                <Clock3 size={15} aria-hidden="true" />
                {showingToday ? `Pickup ${todayLabel}` : `Next pickup ${todayLabel}`}
              </li>
              <li>
                <MapPin size={15} aria-hidden="true" />
                Little Rock pickup, time chosen at checkout
              </li>
            </ul>
          </div>
        </section>
      ) : null}

      <section className="proto-menu-section" aria-labelledby="proto-c-more">
        <div className="section-head proto-c-head">
          <h2 id="proto-c-more" className="section-title">
            {pick ? `${countLabel(others.length)} more today` : "Today's Menu"}
          </h2>
          <Link to="/menu" className="text-button">
            See all
          </Link>
        </div>
        <MenuGrid items={others} />
      </section>
    </>
  );
}
