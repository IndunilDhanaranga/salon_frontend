"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Check, Copy, MessageCircle, Save } from "lucide-react";
import { useBranchApi } from "@/features/business/branches/branch-context";
import type { Tenant } from "@/lib/types";
import { message } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

type Settings = {
  configured: boolean;
  enabled: boolean;
  waba_id: string | null;
  phone_number_id: string | null;
  appointment_duration_minutes: number;
  opening_time: string;
  closing_time: string;
  webhook_url: string;
  webhook_ready: boolean;
};

export function WhatsAppBookingView({ tenant }: { tenant: Tenant }) {
  const api = useBranchApi();
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [wabaId, setWabaId] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [duration, setDuration] = useState(30);
  const [openingTime, setOpeningTime] = useState("09:00");
  const [closingTime, setClosingTime] = useState("18:00");
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const result = await api<{ data: Settings }>("whatsapp-booking/settings", {
      tenant: tenant.slug,
    });
    setSettings(result.data);
    setWabaId(result.data.waba_id ?? "");
    setPhoneNumberId(result.data.phone_number_id ?? "");
    setDuration(result.data.appointment_duration_minutes || 30);
    setOpeningTime(result.data.opening_time || "09:00");
    setClosingTime(result.data.closing_time || "18:00");
    setEnabled(result.data.enabled);
  }, [api, tenant.slug]);

  useEffect(() => {
    void load()
      .catch((err) => setError(message(err)))
      .finally(() => setLoading(false));
  }, [load]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api("whatsapp-booking/settings", {
        method: "PUT",
        tenant: tenant.slug,
        body: {
          waba_id: wabaId.trim(),
          phone_number_id: phoneNumberId.trim(),
          access_token: accessToken || undefined,
          appointment_duration_minutes: duration,
          opening_time: openingTime,
          closing_time: closingTime,
          enabled,
        },
      });
      setAccessToken("");
      setNotice(t.whatsappBooking.saved);
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function copyWebhookUrl() {
    if (!settings?.webhook_url) return;
    try {
      await navigator.clipboard.writeText(settings.webhook_url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(
        "Copy is unavailable in this browser. Select and copy the webhook URL instead.",
      );
    }
  }

  if (loading)
    return <section className="panel loading-line">{t.common.loading}</section>;

  return (
    <section className="panel whatsapp-booking-panel">
      <div className="whatsapp-booking-heading">
        <span className="whatsapp-booking-icon">
          <MessageCircle size={22} />
        </span>
        <div>
          <div className="whatsapp-booking-status">
            <span
              className={`status ${settings?.configured && settings.enabled ? "completed" : "cancelled"}`}
            >
              {settings?.configured && settings.enabled
                ? t.whatsappBooking.connected
                : t.whatsappBooking.disconnected}
            </span>
          </div>
          <h2>{t.whatsappBooking.title}</h2>
          <p>{t.whatsappBooking.connectInstructions}</p>
        </div>
      </div>

      {error && (
        <p className="error-box inset" role="alert">
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      {notice && (
        <p className="connection-notice" role="status">
          <Check size={16} />
          {notice}
        </p>
      )}

      <form
        className="whatsapp-booking-form"
        onSubmit={(event) => void save(event)}
      >
        <div className="form-grid">
          <label>
            {t.whatsappBooking.wabaId}
            <input
              value={wabaId}
              onChange={(event) => setWabaId(event.target.value)}
              maxLength={80}
              required
              autoComplete="off"
            />
          </label>
          <label>
            {t.whatsappBooking.phoneNumberId}
            <input
              value={phoneNumberId}
              onChange={(event) => setPhoneNumberId(event.target.value)}
              maxLength={80}
              required
              autoComplete="off"
            />
          </label>
          <label className="whatsapp-token-field">
            {t.whatsappBooking.accessToken}
            <input
              type="password"
              value={accessToken}
              onChange={(event) => setAccessToken(event.target.value)}
              minLength={20}
              maxLength={5000}
              required={!settings?.configured}
              autoComplete="new-password"
              placeholder={
                settings?.configured
                  ? "••••••••  (saved)"
                  : "Meta system-user token"
              }
            />
            <span className="field-hint">{t.whatsappBooking.tokenHint}</span>
          </label>
          <label>
            {t.whatsappBooking.duration}
            <input
              type="number"
              min={15}
              max={240}
              step={15}
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
              required
            />
          </label>
          <label>
            {t.whatsappBooking.openingTime}
            <input
              type="time"
              value={openingTime}
              onChange={(event) => setOpeningTime(event.target.value)}
              required
            />
          </label>
          <label>
            {t.whatsappBooking.closingTime}
            <input
              type="time"
              value={closingTime}
              onChange={(event) => setClosingTime(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="checkbox-label whatsapp-enabled-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          {t.whatsappBooking.enabled}
        </label>

        {settings && (
          <div className="whatsapp-webhook-card">
            <div>
              <strong>{t.whatsappBooking.webhookUrl}</strong>
              <p>{t.whatsappBooking.webhookHelp}</p>
              <code>{settings.webhook_url}</code>
            </div>
            <button
              type="button"
              className="button secondary small-button"
              onClick={() => void copyWebhookUrl()}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? t.whatsappBooking.copied : t.whatsappBooking.copy}
            </button>
            <p
              className={`webhook-readiness ${settings.webhook_ready ? "ready" : "needs-config"}`}
              role="status"
            >
              {settings.webhook_ready ? (
                <Check size={15} />
              ) : (
                <AlertCircle size={15} />
              )}
              {t.whatsappBooking.verifyStatus}:{" "}
              {settings.webhook_ready
                ? t.common.done
                : "WHATSAPP_WEBHOOK_VERIFY_TOKEN / WHATSAPP_APP_SECRET"}
            </p>
          </div>
        )}

        <div className="whatsapp-booking-actions">
          <button className="button primary" disabled={saving}>
            <Save size={16} />
            {saving ? t.common.loading : t.whatsappBooking.save}
          </button>
        </div>
      </form>
    </section>
  );
}
