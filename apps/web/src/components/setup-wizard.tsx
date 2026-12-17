import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Eye, X } from "lucide-react";

import { getSetupStatus } from "../lib/api";
import { authClient } from "../lib/auth-client";
import {
  buildSetupSteps,
  setupProgress,
  type SetupStatus,
  type StepId,
  type StepState,
} from "../lib/setup-steps";

/**
 * Setup wizard on the admin Overview: a dismissible checklist that guides
 * the shop owner through first-time configuration. Step logic lives in
 * lib/setup-steps.ts.
 *
 *   done    all good (detected, or confirmed by the owner)
 *   review  something is set but needs a human look, with a "Looks right" button
 *   pending nothing configured yet
 *
 * Shipping steps only appear when an item is shippable, and they are
 * optional: a pickup-only shop finishes with pickup spots and Stripe.
 * Dismissal and confirmations are stored per admin email in localStorage.
 */

const DISMISS_KEY = "sweet-treats-admin-setup-dismissed";
const CONFIRM_KEY = "sweet-treats-admin-setup-confirmed";

function stepStateLabel(state: StepState): string {
  switch (state) {
    case "done":
      return "done";
    case "review":
      return "needs a look";
    case "pending":
      return "not set";
  }
}

function stepStateColor(state: StepState): string {
  switch (state) {
    case "done":
      return "#2e7d32";
    case "review":
      return "#d4a017";
    case "pending":
      return "#b09878";
  }
}

export function SetupWizard() {
  const fetchStatus = useServerFn(getSetupStatus);
  const { data: session } = authClient.useSession();
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const [confirmed, setConfirmed] = useState<Set<StepId>>(new Set());

  useEffect(() => {
    let cancelled = false;
    fetchStatus()
      .then((result) => {
        if (!cancelled) setStatus(result);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchStatus]);

  useEffect(() => {
    if (!session?.user?.email) return;
    const key = `${DISMISS_KEY}:${session.user.email}`;
    setDismissed(window.localStorage.getItem(key) === "1");
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(`${CONFIRM_KEY}:${session.user.email}`) ?? "[]",
      ) as StepId[];
      setConfirmed(new Set(saved));
    } catch {
      setConfirmed(new Set());
    }
  }, [session?.user?.email]);

  const confirmStep = (id: StepId) => {
    const next = new Set(confirmed);
    next.add(id);
    setConfirmed(next);
    if (session?.user?.email) {
      window.localStorage.setItem(
        `${CONFIRM_KEY}:${session.user.email}`,
        JSON.stringify([...next]),
      );
    }
  };

  const dismiss = () => {
    if (session?.user?.email) {
      window.localStorage.setItem(`${DISMISS_KEY}:${session.user.email}`, "1");
    }
    setDismissed(true);
  };

  if (dismissed !== false || !status) {
    return null;
  }

  const steps = buildSetupSteps(status, confirmed);
  const progress = setupProgress(steps);
  const doneCount = progress.done;
  const reviewCount = progress.review;

  if (progress.allDone) {
    return null;
  }

  return (
    <section
      className="panel"
      style={{
        padding: "0",
        marginBottom: "18px",
        border: "1.5px solid #d8ae6a",
        overflow: "hidden",
      }}
      aria-label="Shop setup guide"
    >
      {/* Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #241408 0%, #3d2a18 100%)",
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: "0.75rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "#d8ae6a",
              fontWeight: 600,
            }}
          >
            Get your shop ready
          </p>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: "0.88rem",
              color: "#fff8e7",
              opacity: 0.85,
            }}
          >
            {progress.readyToSell
              ? "Ready to take orders. The rest is only needed for shipping."
              : `${progress.requiredDone} of ${progress.requiredTotal} must-do steps done${reviewCount > 0 ? ` · ${reviewCount} need${reviewCount === 1 ? "s" : ""} a look` : ""}`}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss setup guide"
          title="Skip setup for now"
          style={{
            background: "none",
            border: "none",
            color: "#fff8e7",
            opacity: 0.6,
            cursor: "pointer",
            padding: "4px",
            lineHeight: 1,
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Progress bar: green for done, amber for review */}
      <div style={{ height: "3px", background: "#f1e2cc", display: "flex" }}>
        <div
          style={{
            height: "100%",
            width: `${(doneCount / steps.length) * 100}%`,
            background: "#2e7d32",
            transition: "width 0.3s ease",
          }}
        />
        <div
          style={{
            height: "100%",
            width: `${(reviewCount / steps.length) * 100}%`,
            background: "#d4a017",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      {/* Steps */}
      <div style={{ padding: "6px 0" }}>
        {steps.map((step, index) => (
          <div
            key={step.id}
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-start",
              borderBottom: index < steps.length - 1 ? "1px solid #f1e2cc" : "none",
            }}
          >
            <Link
              to={step.to}
              className="setup-step-link"
              style={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "12px 18px",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              {/* Icon + state */}
              <span
                style={{
                  flexShrink: 0,
                  marginTop: "1px",
                  color: stepStateColor(step.state),
                }}
              >
                {step.state === "done" ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : step.state === "review" ? (
                  <Eye size={18} aria-hidden="true" />
                ) : (
                  <Circle size={18} aria-hidden="true" style={{ opacity: 0.35 }} />
                )}
              </span>

              {/* Content */}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "4px 8px",
                  }}
                >
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: "0.9rem",
                      color: "#241408",
                    }}
                  >
                    {step.title}
                  </span>
                  {step.state !== "done" && (
                    <span
                      style={{
                        fontSize: "0.68rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        fontWeight: 600,
                        color: stepStateColor(step.state),
                        background: `${stepStateColor(step.state)}18`,
                        padding: "1px 8px",
                        whiteSpace: "nowrap",
                        borderRadius: "999px",
                        border: `1px solid ${stepStateColor(step.state)}33`,
                      }}
                    >
                      {stepStateLabel(step.state)}
                    </span>
                  )}
                  {step.optional && (
                    <span style={{ fontSize: "0.7rem", color: "#8c6f4a", whiteSpace: "nowrap" }}>
                      only if you ship
                    </span>
                  )}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "#6e5c47",
                    lineHeight: 1.4,
                    marginTop: "2px",
                  }}
                >
                  {step.description}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: "0.76rem",
                    color: stepStateColor(step.state),
                    marginTop: "4px",
                    fontWeight: 500,
                  }}
                >
                  {step.state === "done" ? "✓ " : ""}
                  {step.statusText}
                </span>
              </span>

              {step.state !== "done" && (
                <span
                  style={{
                    flexShrink: 0,
                    fontSize: "0.78rem",
                    color: "#b9823b",
                    fontWeight: 600,
                    marginTop: "4px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {step.state === "review" ? "Check →" : "Set up →"}
                </span>
              )}
            </Link>
            {step.confirmable && step.state === "review" && (
              <button
                type="button"
                onClick={() => confirmStep(step.id)}
                className="setup-step-confirm"
                style={{
                  flexShrink: 0,
                  minHeight: "32px",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "#2e7d32",
                  background: "#2e7d3212",
                  border: "1px solid #2e7d3240",
                  borderRadius: "999px",
                  padding: "3px 10px",
                  cursor: "pointer",
                }}
              >
                Looks right
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: "8px 18px 12px",
          borderTop: "1px solid #f1e2cc",
        }}
      >
        <button
          type="button"
          onClick={dismiss}
          style={{
            background: "none",
            border: "none",
            color: "#8c6f4a",
            fontSize: "0.78rem",
            cursor: "pointer",
            padding: 0,
            textDecoration: "underline",
          }}
        >
          Skip for now
        </button>
      </div>
    </section>
  );
}
