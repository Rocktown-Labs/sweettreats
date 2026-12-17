import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Save,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  checkIntegrations,
  getIntegrationSettings,
  getNotificationSettings,
  saveIntegrationKeys,
  saveNotificationEmails,
  syncAllItemsToStripe,
} from "../lib/api";
import {
  STRIPE_WEBHOOK_EVENTS,
  describeKeyInput,
  generateWebhookToken,
  stripeSecretMode,
  type KeyField,
} from "../lib/integration-keys";

export const Route = createFileRoute("/admin/settings")({
  loader: () => getIntegrationSettings(),
  component: AdminSettingsPage,
});

type KeyStatus = { configured: boolean; source: "sheet" | "env" | "none"; last4: string };
type IntegrationSettings = Awaited<ReturnType<typeof getIntegrationSettings>>;
type Health = Awaited<ReturnType<typeof checkIntegrations>>;
type WebhookHealth = Health["stripeWebhook"];
type Check = Health["stripe"];

const GREEN = "#1b5e20";
const AMBER = "#8a6d1a";
const RED = "#b3261e";
const GREY = "#7a6a55";

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function Pill({
  tone,
  children,
}: {
  tone: "ok" | "warn" | "bad" | "idle";
  children: React.ReactNode;
}) {
  const color = { ok: GREEN, warn: AMBER, bad: RED, idle: GREY }[tone];
  const background = { ok: "#e8f5e9", warn: "#fdf3d7", bad: "#fdecea", idle: "#f3ead9" }[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        fontSize: "0.78rem",
        fontWeight: 700,
        color,
        background,
        border: `1px solid ${color}33`,
        borderRadius: "999px",
        padding: "3px 10px",
        whiteSpace: "nowrap",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          display: "inline-block",
        }}
      />
      {children}
    </span>
  );
}

function StepMark({ done, label }: { done: boolean; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
      {done ? (
        <CheckCircle2 size={18} color={GREEN} aria-label="Done" style={{ flexShrink: 0 }} />
      ) : (
        <Circle size={18} color="#c9b49a" aria-label="Not done" style={{ flexShrink: 0 }} />
      )}
      {label}
    </span>
  );
}

function Feedback({ ok, text }: { ok: boolean | null; text: string }) {
  if (ok === null || !text) return null;
  return (
    <small
      role="status"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "5px",
        color: ok ? GREEN : RED,
        fontSize: "0.8rem",
      }}
    >
      {ok ? (
        <CheckCircle2 size={14} aria-hidden="true" />
      ) : (
        <XCircle size={14} aria-hidden="true" />
      )}
      {text}
    </small>
  );
}

function Banner({ tone, children }: { tone: "ok" | "bad" | "warn"; children: React.ReactNode }) {
  const color = tone === "ok" ? GREEN : tone === "bad" ? RED : AMBER;
  const background = tone === "ok" ? "#e8f5e9" : tone === "bad" ? "#fdecea" : "#fdf3d7";
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      style={{
        display: "flex",
        gap: "8px",
        alignItems: "flex-start",
        color,
        background,
        border: `1px solid ${color}40`,
        borderRadius: "10px",
        padding: "10px 12px",
        fontSize: "0.86rem",
        lineHeight: 1.4,
      }}
    >
      {tone === "ok" ? (
        <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      ) : tone === "bad" ? (
        <XCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      ) : (
        <Circle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      )}
      <span>{children}</span>
    </div>
  );
}

function CopyField({ label, value, display }: { label: string; value: string; display?: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Could not copy. Select the text and copy it by hand.");
    }
  };
  return (
    <div style={{ display: "grid", gap: "4px" }}>
      <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "6px" }}>
        <code
          style={{
            flex: "1 1 220px",
            minWidth: 0,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            background: "#fff",
            border: "1px solid #e6d3b5",
            borderRadius: "8px",
            padding: "8px 10px",
            fontSize: "0.82rem",
          }}
        >
          {display ?? value}
        </code>
        <button
          type="button"
          className="secondary-button"
          onClick={copy}
          aria-label={`Copy ${label}`}
        >
          <Copy size={14} aria-hidden="true" style={{ marginRight: "4px" }} />
          Copy
        </button>
      </div>
    </div>
  );
}

function KeyInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  saved,
  feedback,
  secret = true,
}: {
  id: KeyField;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  saved: KeyStatus;
  feedback: { ok: boolean | null; text: string };
  secret?: boolean;
}) {
  const [visible, setVisible] = useState(!secret);
  const border = feedback.ok === false ? RED : feedback.ok ? GREEN : "#d9c4a3";
  return (
    <div style={{ display: "grid", gap: "4px" }}>
      <div
        style={{ display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}
      >
        <label htmlFor={`settings-${id}`} style={{ fontSize: "0.86rem", fontWeight: 600 }}>
          {label}
        </label>
        <span style={{ fontSize: "0.76rem", color: saved.configured ? GREEN : GREY }}>
          {saved.configured
            ? `Saved: ending in ${saved.last4 || "…"}${saved.source === "env" ? " (from server setup)" : ""}`
            : "Nothing saved yet"}
        </span>
      </div>
      <div style={{ display: "flex", gap: "6px" }}>
        <input
          id={`settings-${id}`}
          type={visible ? "text" : "password"}
          autoComplete="off"
          spellCheck={false}
          placeholder={saved.configured ? "Paste a new key to replace it" : placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={feedback.ok === false}
          className="key-input"
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: "44px",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            background: "#fff",
            border: `${feedback.ok === null ? 1 : 2}px solid ${border}`,
            borderRadius: "8px",
            padding: "10px 12px",
          }}
        />
        {secret ? (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            style={{
              background: "#fff",
              border: "1px solid #d9c4a3",
              borderRadius: "8px",
              padding: "0 12px",
              cursor: "pointer",
              color: "#6e5c47",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "0.8rem",
            }}
            aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          >
            {visible ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
            {visible ? "Hide" : "Show"}
          </button>
        ) : null}
      </div>
      <Feedback {...feedback} />
    </div>
  );
}

function WebhookStatus({
  health,
  configured,
  onRecheck,
  checking,
}: {
  health: WebhookHealth | undefined;
  configured: boolean;
  onRecheck: () => void;
  checking: boolean;
}) {
  const lastOk = health?.lastOkAt ? new Date(health.lastOkAt).getTime() : 0;
  const lastFail = health?.lastFailAt ? new Date(health.lastFailAt).getTime() : 0;
  return (
    <div style={{ display: "grid", gap: "8px" }}>
      {lastFail > lastOk && health?.lastFailReason ? (
        <Banner tone="bad">
          Last delivery failed {timeAgo(health.lastFailAt)}: {health.lastFailReason}
        </Banner>
      ) : lastOk ? (
        <Banner tone="ok">
          Working. Last event received {timeAgo(health?.lastOkAt ?? null)}
          {health?.lastOkType ? ` (${health.lastOkType})` : ""}.
        </Banner>
      ) : (
        <Banner tone="warn">
          {configured
            ? "Waiting for the first event. Send a test event, then press Check again."
            : "Not set up yet. Follow the steps above."}
        </Banner>
      )}
      {configured ? (
        <div>
          <button
            type="button"
            className="secondary-button"
            onClick={onRecheck}
            disabled={checking}
          >
            <RefreshCw size={14} aria-hidden="true" style={{ marginRight: "6px" }} />
            {checking ? "Checking…" : "Check again"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ConnectionHeader({
  icon,
  title,
  subtitle,
  check,
  configured,
  checking,
  optional,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  check: Check | undefined;
  configured: boolean;
  checking: boolean;
  optional?: boolean;
}) {
  let pill: React.ReactNode;
  if (checking && !check) {
    pill = (
      <Pill tone="idle">
        <Loader2 size={12} aria-hidden="true" className="spin" /> Checking…
      </Pill>
    );
  } else if (!configured) {
    pill = <Pill tone="idle">Not connected</Pill>;
  } else if (check?.error) {
    pill = <Pill tone="bad">Key not working</Pill>;
  } else if (check?.connected && check.mode === "live") {
    pill = <Pill tone="ok">Connected · Live</Pill>;
  } else if (check?.connected) {
    pill = <Pill tone="warn">Connected · Test mode</Pill>;
  } else {
    pill = <Pill tone="idle">Not checked</Pill>;
  }
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
      <span style={{ color: "#b9823b", marginTop: "2px" }}>{icon}</span>
      <div style={{ flex: 1, minWidth: "200px" }}>
        <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
          {title}
          {optional ? (
            <span style={{ fontSize: "0.78rem", fontWeight: 500, color: GREY, marginLeft: "8px" }}>
              only if you ship
            </span>
          ) : null}
        </h2>
        <p className="muted" style={{ margin: "2px 0 0", fontSize: "0.86rem" }}>
          {subtitle}
        </p>
      </div>
      {pill}
    </div>
  );
}

const stepBox: React.CSSProperties = {
  display: "grid",
  gap: "10px",
  padding: "14px 0",
  borderTop: "1px solid #f1e2cc",
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function AdminSettingsPage() {
  const initial = Route.useLoaderData();
  const saveKeys = useServerFn(saveIntegrationKeys);
  const runCheck = useServerFn(checkIntegrations);
  const syncNow = useServerFn(syncAllItemsToStripe);
  const saveNotifications = useServerFn(saveNotificationEmails);

  const [settings, setSettings] = useState<IntegrationSettings>(initial);
  const [health, setHealth] = useState<Health | null>(null);
  const [checking, setChecking] = useState(false);
  const [origin, setOrigin] = useState("https://sweettreatslr.com");

  const [values, setValues] = useState<Record<KeyField, string>>({
    stripeSecret: "",
    stripePublishable: "",
    stripeWebhook: "",
    shippoApi: "",
    shippoWebhookToken: "",
  });
  const [saving, setSaving] = useState<string | null>(null);
  const [stripeResult, setStripeResult] = useState<{
    tone: "ok" | "bad" | "warn";
    text: string;
  } | null>(null);
  const [stripeHookResult, setStripeHookResult] = useState<{
    tone: "ok" | "bad";
    text: string;
  } | null>(null);
  const [shippoResult, setShippoResult] = useState<{ tone: "ok" | "bad"; text: string } | null>(
    null,
  );
  const [newShippoToken, setNewShippoToken] = useState<string | null>(null);
  const [isSyncing, setSyncing] = useState(false);

  const [notificationEmails, setNotificationEmails] = useState("");
  const [isSavingNotifications, setSavingNotifications] = useState(false);

  const recheck = useCallback(async () => {
    setChecking(true);
    try {
      const [fresh, result] = await Promise.all([getIntegrationSettings(), runCheck()]);
      setSettings(fresh);
      setHealth(result);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not check connections.");
    } finally {
      setChecking(false);
    }
  }, [runCheck]);

  useEffect(() => {
    setOrigin(window.location.origin);
    void recheck();
    getNotificationSettings()
      .then((result) => setNotificationEmails(result.emails.join(", ")))
      .catch(() => {});
  }, [recheck]);

  const set = (field: KeyField) => (value: string) => setValues((v) => ({ ...v, [field]: value }));

  const feedback = (field: KeyField) =>
    describeKeyInput(
      field,
      values[field],
      field === "stripePublishable"
        ? (stripeSecretMode(values.stripeSecret) ?? settings.stripe.mode)
        : null,
    );

  /** Save a group of fields. Returns the server result, or null on error. */
  const saveGroup = async (group: string, fields: KeyField[]) => {
    const payload: Partial<Record<KeyField, string>> = {};
    for (const field of fields) {
      if (values[field].trim()) payload[field] = values[field].trim();
    }
    if (Object.keys(payload).length === 0) {
      return { error: "Paste a key first." } as const;
    }
    setSaving(group);
    try {
      const result = await saveKeys({ data: payload });
      setValues((v) => {
        const next = { ...v };
        for (const field of fields) next[field] = "";
        return next;
      });
      await recheck();
      return { result } as const;
    } catch (caught) {
      return { error: caught instanceof Error ? caught.message : "Could not save." } as const;
    } finally {
      setSaving(null);
    }
  };

  const saveStripeKeys = async () => {
    const outcome = await saveGroup("stripe", ["stripeSecret", "stripePublishable"]);
    if ("error" in outcome) {
      setStripeResult({ tone: "bad", text: outcome.error ?? "Could not save." });
      return;
    }
    const { result } = outcome;
    const who = result.stripeAccountName ? ` Connected to ${result.stripeAccountName}.` : "";
    if (result.stripeSyncError) {
      setStripeResult({
        tone: "warn",
        text: `Stripe accepted the key.${who} The menu did not sync yet (${result.stripeSyncError}). Press "Sync menu to Stripe" to retry.`,
      });
    } else if (result.stripeSynced) {
      setStripeResult({
        tone: "ok",
        text: `Stripe accepted the key.${who} ${result.stripeSynced.synced} of ${result.stripeSynced.total} menu items synced.`,
      });
    } else {
      setStripeResult({ tone: "ok", text: "Saved." });
    }
  };

  const saveStripeWebhook = async () => {
    const outcome = await saveGroup("stripeHook", ["stripeWebhook"]);
    setStripeHookResult(
      "error" in outcome
        ? { tone: "bad", text: outcome.error ?? "Could not save." }
        : { tone: "ok", text: "Signing secret saved. Now send a test event from Stripe." },
    );
  };

  const saveShippoKey = async () => {
    const outcome = await saveGroup("shippo", ["shippoApi"]);
    setShippoResult(
      "error" in outcome
        ? { tone: "bad", text: outcome.error ?? "Could not save." }
        : { tone: "ok", text: "Shippo accepted the token." },
    );
  };

  const createShippoToken = async () => {
    const token = generateWebhookToken();
    setSaving("shippoHook");
    try {
      await saveKeys({ data: { shippoWebhookToken: token } });
      setNewShippoToken(token);
      await recheck();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not create the token.");
    } finally {
      setSaving(null);
    }
  };

  const disconnect = async (provider: "stripe" | "shippo") => {
    const label = provider === "stripe" ? "Stripe" : "Shippo";
    if (
      !window.confirm(
        `Remove the saved ${label} keys? Checkout falls back to any keys from the server setup.`,
      )
    ) {
      return;
    }
    const data =
      provider === "stripe"
        ? { stripeSecret: "", stripePublishable: "", stripeWebhook: "" }
        : { shippoApi: "", shippoWebhookToken: "" };
    try {
      await saveKeys({ data });
      toast.success(`${label} keys removed.`);
      setStripeResult(null);
      setShippoResult(null);
      setNewShippoToken(null);
      await recheck();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not remove keys.");
    }
  };

  const runSync = async () => {
    setSyncing(true);
    try {
      const result = await syncNow();
      if (result.success) {
        setStripeResult({
          tone: "ok",
          text: `Synced ${result.synced} of ${result.total} menu items to Stripe.`,
        });
      } else {
        setStripeResult({ tone: "bad", text: result.message ?? "Stripe is not connected yet." });
      }
    } catch (caught) {
      setStripeResult({
        tone: "bad",
        text: caught instanceof Error ? caught.message : "Sync failed.",
      });
    } finally {
      setSyncing(false);
    }
  };

  const saveNotificationsList = async () => {
    setSavingNotifications(true);
    try {
      const emails = notificationEmails
        .split(/[\n,]+/)
        .map((email) => email.trim())
        .filter(Boolean);
      if (emails.length === 0) {
        toast.error("Enter at least one email address.");
        return;
      }
      const result = await saveNotifications({ data: { emails } });
      setNotificationEmails(result.emails.join(", "));
      toast.success("Order notifications will go to those addresses.");
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save recipients.");
    } finally {
      setSavingNotifications(false);
    }
  };

  const stripeConfigured = settings.stripe.secret.configured;
  const stripeKeysWork = Boolean(health?.stripe.connected);
  const stripeHookWorks = Boolean(health?.stripeWebhook.lastOkAt);
  const shippoConfigured = settings.shippo.api.configured;
  const shippoHookWorks = Boolean(health?.shippoWebhook.lastOkAt);
  const stripeInvalid = [feedback("stripeSecret"), feedback("stripePublishable")].some(
    (f) => f.ok === false,
  );

  return (
    <div className="admin-main">
      <div className="section-head admin-heading">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Integrations</h1>
          <p className="muted" style={{ marginTop: "4px" }}>
            Connect card payments and shipping. Each card checks itself with Stripe or Shippo, so
            you can see it works.
          </p>
        </div>
        <button type="button" className="secondary-button" onClick={recheck} disabled={checking}>
          <RefreshCw size={16} aria-hidden="true" style={{ marginRight: "6px" }} />
          {checking ? "Checking…" : "Check all again"}
        </button>
      </div>

      {/* ---------------- Stripe ---------------- */}
      <section
        className="panel"
        style={{ padding: "18px", maxWidth: "760px", marginBottom: "18px" }}
      >
        <ConnectionHeader
          icon={<CreditCard size={22} aria-hidden="true" />}
          title="Stripe"
          subtitle="Card payments at checkout."
          check={health?.stripe}
          configured={stripeConfigured}
          checking={checking}
        />
        {health?.stripe.connected ? (
          <p style={{ margin: "10px 0 0", fontSize: "0.86rem" }}>
            {health.stripe.accountName ? (
              <>
                Connected to <strong>{health.stripe.accountName}</strong>.{" "}
              </>
            ) : null}
            {health.stripe.mode === "test"
              ? "Test mode: cards are not charged. Paste live keys to take real payments."
              : "Real cards are charged."}{" "}
            <span className="muted">Checked {timeAgo(health.stripe.checkedAt)}.</span>
          </p>
        ) : health?.stripe.error ? (
          <div style={{ marginTop: "10px" }}>
            <Banner tone="bad">{health.stripe.error}</Banner>
          </div>
        ) : null}

        <div style={{ ...stepBox, marginTop: "14px" }}>
          <StepMark done={stripeKeysWork && health?.stripe.mode === "live"} label="1. API keys" />
          <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>
            In Stripe, open Developers → API keys. Copy the secret key (or a restricted key with
            Write access to Products, Prices and Checkout Sessions) and the publishable key.
          </p>
          <KeyInput
            id="stripeSecret"
            label="Secret key"
            placeholder="sk_live_… or rk_live_…"
            value={values.stripeSecret}
            onChange={set("stripeSecret")}
            saved={settings.stripe.secret}
            feedback={feedback("stripeSecret")}
          />
          <KeyInput
            id="stripePublishable"
            label="Publishable key"
            placeholder="pk_live_…"
            value={values.stripePublishable}
            onChange={set("stripePublishable")}
            saved={settings.stripe.publishable}
            feedback={feedback("stripePublishable")}
            secret={false}
          />
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="primary-button"
              onClick={saveStripeKeys}
              disabled={saving !== null || stripeInvalid}
            >
              <Save size={16} aria-hidden="true" style={{ marginRight: "6px" }} />
              {saving === "stripe" ? "Checking with Stripe…" : "Check and save keys"}
            </button>
            {stripeKeysWork ? (
              <button
                type="button"
                className="secondary-button"
                onClick={runSync}
                disabled={isSyncing}
              >
                <RefreshCw size={14} aria-hidden="true" style={{ marginRight: "6px" }} />
                {isSyncing ? "Syncing…" : "Sync menu to Stripe"}
              </button>
            ) : null}
          </div>
          {stripeResult ? <Banner tone={stripeResult.tone}>{stripeResult.text}</Banner> : null}
        </div>

        <div style={stepBox}>
          <StepMark done={stripeHookWorks} label="2. Webhook (marks orders as paid)" />
          <ol
            className="muted"
            style={{
              margin: 0,
              paddingLeft: "20px",
              listStyle: "decimal",
              fontSize: "0.84rem",
              lineHeight: 1.6,
            }}
          >
            <li>In Stripe, open Developers → Webhooks and add an endpoint.</li>
            <li>Paste the URL and pick the events below.</li>
            <li>Copy the endpoint's signing secret into the box here and save.</li>
            <li>
              On the endpoint page in Stripe, send a test event. The status below turns green.
            </li>
          </ol>
          <CopyField label="Endpoint URL" value={`${origin}/api/stripe/webhook`} />
          <CopyField
            label="Events"
            value={STRIPE_WEBHOOK_EVENTS.join(", ")}
            display={STRIPE_WEBHOOK_EVENTS.join("\n")}
          />
          <KeyInput
            id="stripeWebhook"
            label="Signing secret"
            placeholder="whsec_…"
            value={values.stripeWebhook}
            onChange={set("stripeWebhook")}
            saved={settings.stripe.webhook}
            feedback={feedback("stripeWebhook")}
          />
          <div>
            <button
              type="button"
              className="primary-button"
              onClick={saveStripeWebhook}
              disabled={saving !== null || feedback("stripeWebhook").ok === false}
            >
              <Save size={16} aria-hidden="true" style={{ marginRight: "6px" }} />
              {saving === "stripeHook" ? "Saving…" : "Save signing secret"}
            </button>
          </div>
          {stripeHookResult ? (
            <Banner tone={stripeHookResult.tone}>{stripeHookResult.text}</Banner>
          ) : null}
          <WebhookStatus
            health={health?.stripeWebhook}
            configured={settings.stripe.webhook.configured}
            onRecheck={recheck}
            checking={checking}
          />
        </div>

        {stripeConfigured && settings.stripe.secret.source === "sheet" ? (
          <button
            type="button"
            onClick={() => disconnect("stripe")}
            style={{
              background: "none",
              border: "none",
              color: RED,
              fontSize: "0.8rem",
              padding: 0,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Remove saved Stripe keys
          </button>
        ) : null}
      </section>

      {/* ---------------- Shippo ---------------- */}
      <section
        className="panel"
        style={{ padding: "18px", maxWidth: "760px", marginBottom: "18px" }}
      >
        <ConnectionHeader
          icon={<Truck size={22} aria-hidden="true" />}
          title="Shippo"
          subtitle="Shipping rates at checkout and printable labels."
          check={health?.shippo}
          configured={shippoConfigured}
          checking={checking}
          optional
        />
        {health?.shippo.error ? (
          <div style={{ marginTop: "10px" }}>
            <Banner tone="bad">{health.shippo.error}</Banner>
          </div>
        ) : null}

        <div style={{ ...stepBox, marginTop: "14px" }}>
          <StepMark
            done={Boolean(health?.shippo.connected && health.shippo.mode === "live")}
            label="1. API token"
          />
          <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>
            In Shippo, open Settings → API and copy the live token.
          </p>
          <KeyInput
            id="shippoApi"
            label="API token"
            placeholder="shippo_live_…"
            value={values.shippoApi}
            onChange={set("shippoApi")}
            saved={settings.shippo.api}
            feedback={feedback("shippoApi")}
          />
          <div>
            <button
              type="button"
              className="primary-button"
              onClick={saveShippoKey}
              disabled={saving !== null || feedback("shippoApi").ok === false}
            >
              <Save size={16} aria-hidden="true" style={{ marginRight: "6px" }} />
              {saving === "shippo" ? "Checking with Shippo…" : "Check and save token"}
            </button>
          </div>
          {shippoResult ? <Banner tone={shippoResult.tone}>{shippoResult.text}</Banner> : null}
        </div>

        <div style={stepBox}>
          <StepMark done={shippoHookWorks} label="2. Tracking webhook (updates shipped orders)" />
          {settings.shippo.webhookToken.configured && !newShippoToken ? (
            <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>
              A token is saved (ending in {settings.shippo.webhookToken.last4}). For safety it is
              not shown again. If you lost the URL, make a new one and update it in Shippo.
            </p>
          ) : (
            <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>
              Make a webhook URL, then add it in Shippo under Settings → Webhooks for the
              track_updated event.
            </p>
          )}
          {newShippoToken ? (
            <>
              <CopyField
                label="Webhook URL (copy it now, it is shown once)"
                value={`${origin}/api/shippo/webhook?token=${newShippoToken}`}
              />
              <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>
                In Shippo, add a webhook with this URL for track_updated, then press its Test
                button.
              </p>
            </>
          ) : null}
          <div>
            <button
              type="button"
              className="secondary-button"
              onClick={createShippoToken}
              disabled={saving !== null}
            >
              {saving === "shippoHook"
                ? "Making…"
                : settings.shippo.webhookToken.configured
                  ? "Make a new webhook URL"
                  : "Make webhook URL"}
            </button>
          </div>
          <WebhookStatus
            health={health?.shippoWebhook}
            configured={settings.shippo.webhookToken.configured}
            onRecheck={recheck}
            checking={checking}
          />
        </div>

        {shippoConfigured && settings.shippo.api.source === "sheet" ? (
          <button
            type="button"
            onClick={() => disconnect("shippo")}
            style={{
              background: "none",
              border: "none",
              color: RED,
              fontSize: "0.8rem",
              padding: 0,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Remove saved Shippo keys
          </button>
        ) : null}
      </section>

      {/* ---------------- Notifications ---------------- */}
      <section
        className="panel"
        style={{ padding: "18px", maxWidth: "760px", marginBottom: "18px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
          <Bell size={18} aria-hidden="true" style={{ color: "#b9823b" }} />
          <strong>Order notifications</strong>
        </div>
        <p className="muted" style={{ fontSize: "0.86rem", margin: "0 0 10px" }}>
          Every confirmed order emails these addresses. A pickup spot with its own notification
          email still gets its own orders.
        </p>
        <textarea
          rows={2}
          value={notificationEmails}
          placeholder="admin@sweettreatslr.com"
          onChange={(event) => setNotificationEmails(event.target.value)}
          style={{ width: "100%" }}
          aria-label="Order notification email addresses, comma separated"
        />
        <div style={{ marginTop: "10px" }}>
          <button
            type="button"
            className="primary-button"
            onClick={saveNotificationsList}
            disabled={isSavingNotifications}
          >
            <Save size={16} aria-hidden="true" style={{ marginRight: "6px" }} />
            {isSavingNotifications ? "Saving…" : "Save recipients"}
          </button>
        </div>
      </section>

      <p className="muted" style={{ fontSize: "0.8rem", maxWidth: "760px" }}>
        Keys are encrypted before they are stored and are never shown again, only their last four
        characters.
      </p>
    </div>
  );
}
