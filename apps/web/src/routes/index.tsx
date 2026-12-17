import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";

import { CookieCard } from "../components/cookie-card";
import { useCart } from "../lib/cart";
import { formatMoney } from "../lib/format";
import { getTodayMenu } from "../lib/api";
import { getHomeHeroCopy } from "../lib/home-hero";
import { parseIsoDate } from "../lib/pickup";
import { SITE_DESCRIPTION, SITE_TITLE } from "../lib/site-meta";

const INSTAGRAM_URL = "https://instagram.com/sweettreatslr";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: SITE_TITLE },
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SITE_DESCRIPTION },
    ],
  }),
  loader: () => getTodayMenu(),
  component: HomeComponent,
});

function HomeComponent() {
  const menu = Route.useLoaderData();
  const availableItems = menu.items.filter((item) => item.available);
  const cart = useCart();
  // Date-only value: parse as a calendar day so the label never shifts with the viewer's time zone.
  const menuDay = parseIsoDate(menu.menuDate);
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(menuDay);
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(menuDay);
  const showingToday = menu.menuDate === menu.requestedDate;
  const copy = getHomeHeroCopy({
    showingToday,
    count: availableItems.length,
    weekday,
    todayLabel,
    closedNote: menu.closedNote,
  });

  return (
    <main className="page home-page">
      <section className="hero-ticket" aria-labelledby="home-hero-title">
        <div className="hero-ticket-copy">
          <p className="hero-ticket-kicker">
            <span
              className={showingToday ? "hero-ticket-dot" : "hero-ticket-dot hero-ticket-dot-off"}
              aria-hidden="true"
            />
            {copy.kicker}
          </p>
          <h1 id="home-hero-title" className="hero-ticket-title">
            {copy.title}
          </h1>
          <p className="hero-ticket-sub">{copy.sub}</p>
        </div>
        <div className="hero-ticket-actions">
          <a href="#todays-menu" className="primary-button hero-ticket-cta">
            Pick your cookies <ArrowDown size={16} aria-hidden="true" />
          </a>
          <Link to="/menu" className="text-button">
            Full menu
          </Link>
        </div>
      </section>

      <section id="todays-menu" className="home-menu-section" aria-labelledby="home-menu-title">
        <div className="home-menu-head">
          <h2 id="home-menu-title" className="home-menu-title">
            {copy.menuTitle}
          </h2>
          <span>{todayLabel}</span>
        </div>
        {availableItems.length > 0 ? (
          <div className="flyer-menu-grid">
            {availableItems.map((item) => (
              <CookieCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="home-empty">
            Nothing is listed for {showingToday ? "today" : weekday} yet. Check back soon or follow{" "}
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
              @sweettreatslr
            </a>
            .
          </p>
        )}
      </section>

      <HomeFooter />

      {cart.count > 0 ? (
        <Link to="/cart" className="primary-button sticky-cart">
          Checkout {cart.count} item{cart.count === 1 ? "" : "s"} ·{" "}
          {formatMoney(cart.subtotalCents)}
        </Link>
      ) : null}
    </main>
  );
}

function HomeFooter() {
  return (
    <footer className="footer" aria-label="Sweet Treats LR contact">
      <div className="footer-brand">
        <img src="/sweet-treats-logo.png" alt="" className="footer-logo" />
        <div>
          <strong>Sweet Treats LR</strong>
          <span>Thick cake-style cookies, baked daily</span>
        </div>
      </div>
      <div className="footer-links">
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
          @sweettreatslr
        </a>
        <span>Downtown Little Rock pickup</span>
      </div>
    </footer>
  );
}
