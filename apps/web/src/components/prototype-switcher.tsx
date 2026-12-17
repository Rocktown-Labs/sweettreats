/**
 * PROTOTYPE ONLY: floating bottom-centre bar for flipping between UI variants.
 * Lives on the throwaway `prototype/hero-cleanup` branch. Never render this
 * unless `isPrototypeHost()` is true (local dev + pr-*.sweettreatslr.com).
 */
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";

// Allowlist, not denylist: anything that is not explicitly a local or PR
// preview host (including sweettreatslr.com and www.) gets the switcher OFF.
const PROTOTYPE_HOST = /^(localhost|127\.0\.0\.1|pr-\d+\.sweettreatslr\.com)$/i;

export function isPrototypeHostname(hostname: string) {
  return PROTOTYPE_HOST.test(hostname);
}

/** Same answer on the server (request URL) and the client (window.location). */
export const isPrototypeHost = createIsomorphicFn()
  .server(() => {
    try {
      return isPrototypeHostname(getRequestUrl().hostname);
    } catch {
      return false;
    }
  })
  .client(() => isPrototypeHostname(window.location.hostname));

export type PrototypeVariant<K extends string> = { key: K; name: string };

export function PrototypeSwitcher<K extends string>({
  variants,
  current,
  onChange,
}: {
  variants: ReadonlyArray<PrototypeVariant<K>>;
  current: K;
  onChange: (key: K) => void;
}) {
  const index = Math.max(
    0,
    variants.findIndex((variant) => variant.key === current),
  );
  const step = (delta: number) =>
    onChange(variants[(index + delta + variants.length) % variants.length].key);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.closest("input, textarea, select, [contenteditable]") || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const active = variants[index];

  return (
    <div className="prototype-switcher" role="toolbar" aria-label="Prototype variant switcher">
      <button type="button" aria-label="Previous variant" onClick={() => step(-1)}>
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
      <span aria-live="polite">
        <strong>{active.key}</strong> ({active.name})
      </span>
      <button type="button" aria-label="Next variant" onClick={() => step(1)}>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
