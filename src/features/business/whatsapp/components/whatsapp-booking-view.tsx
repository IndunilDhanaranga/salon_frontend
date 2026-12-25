"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  Check,
  Copy,
  MessageCircle,
  Save,
  Unplug,
} from "lucide-react";
import { useBranchApi } from "@/features/business/branches/branch-context";
import type { Tenant } from "@/lib/types";
import { message } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

type Settings = {
  configured: boolean;
  mode?: "shared" | "single" | "embedded_signup";
  connection_status: string;
  connection_type: string | null;
  phone_number: string | null;
  shop_code: string | null;
  shared_whatsapp_number: string | null;
  click_to_chat_url: string | null;
  customer_history: Array<{
    customer_wa_id: string;
    action: "selected" | "switched";
    shop_code: string;
    created_at: string;
    from_salon: string | null;
    to_salon: string | null;
  }>;
  enabled: boolean;
  appointment_duration_minutes: number;
  opening_time: string;
  closing_time: string;
  webhook_url: string;
  webhook_ready: boolean;
  webhook_subscribed: boolean;
  token_expires_at: string | null;
  last_webhook_received_at: string | null;
};

type SignupConfig = {
  mode: "shared" | "single" | "embedded_signup";
  app_id: string | null;
  config_id: string | null;
  graph_api_version: string;
  single_tenant_configured: boolean;
  single_tenant_assigned: boolean;
  ready: boolean;
};

type SignupAssets = { waba_id: string; phone_number_id: string };
type SignupAttempt = {
  session: string;
  code: string;
  assets: SignupAssets | null;
  expectedPhoneNumber: string;
  flowType: "FINISH" | "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING" | "";
  submitted: boolean;
};

type FacebookLoginResult = { authResponse?: { code?: string } };
type FacebookSdk = {
  init(options: {
    appId: string;
    autoLogAppEvents: boolean;
    xfbml: boolean;
    version: string;
  }): void;
  login(
    callback: (response: FacebookLoginResult) => void,
    options: {
      config_id: string;
      response_type: "code";
      override_default_response_type: boolean;
      extras: Record<string, unknown>;
    },
  ): void;
};

declare global {
  interface Window {
    FB?: FacebookSdk;
    fbAsyncInit?: () => void;
  }
}

export function WhatsAppBookingView({ tenant }: { tenant: Tenant }) {
  const api = useBranchApi();
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [signupConfig, setSignupConfig] = useState<SignupConfig | null>(null);
  const [duration, setDuration] = useState(30);
  const [openingTime, setOpeningTime] = useState("09:00");
  const [closingTime, setClosingTime] = useState("18:00");
  const [enabled, setEnabled] = useState(true);
  const [accountType, setAccountType] = useState<
    "cloud_api" | "business_app_coexistence"
  >("cloud_api");
  const [businessPhoneNumber, setBusinessPhoneNumber] = useState("");
  const [registrationPin, setRegistrationPin] = useState("");
  const [sdkReady, setSdkReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const attempt = useRef<SignupAttempt>({
    session: "",
    code: "",
    assets: null,
    expectedPhoneNumber: "",
    flowType: "",
    submitted: false,
  });

  const load = useCallback(async () => {
    const [settingsResult, configResult] = await Promise.all([
      api<{ data: Settings }>("whatsapp-booking/settings", {
        tenant: tenant.slug,
      }),
      api<{ data: SignupConfig }>("whatsapp-booking/config", {
        tenant: tenant.slug,
      }),
    ]);
    setSettings(settingsResult.data);
    setDuration(settingsResult.data.appointment_duration_minutes || 30);
    setOpeningTime(settingsResult.data.opening_time || "09:00");
    setClosingTime(settingsResult.data.closing_time || "18:00");
    setEnabled(
      settingsResult.data.enabled &&
        settingsResult.data.webhook_ready &&
        settingsResult.data.webhook_subscribed,
    );
    setSignupConfig(configResult.data);
  }, [api, tenant.slug]);

  useEffect(() => {
    void load()
      .catch((err) => setError(message(err)))
      .finally(() => setLoading(false));
  }, [load]);

  const finishSignup = useCallback(async () => {
    const current = attempt.current;
    if (
      !current.session ||
      !current.code ||
      !current.assets ||
      current.submitted
    )
      return;
    current.submitted = true;
    setError("");
    try {
      await api("whatsapp-booking/connect", {
        method: "POST",
        tenant: tenant.slug,
        body: {
          signup_session: current.session,
          code: current.code,
          waba_id: current.assets.waba_id,
          phone_number_id: current.assets.phone_number_id,
          expected_phone_number: current.expectedPhoneNumber,
          flow_type: current.flowType,
          registration_pin: registrationPin || undefined,
        },
      });
      setNotice(
        "WhatsApp was connected through Meta. Review booking hours, then enable bookings.",
      );
      await load();
    } catch (err) {
      current.submitted = false;
      setError(message(err));
    } finally {
      setConnecting(false);
    }
  }, [api, load, registrationPin, tenant.slug]);

  useEffect(() => {
    if (
      !signupConfig?.ready ||
      signupConfig.mode !== "embedded_signup" ||
      !signupConfig.app_id
    )
      return;
    let disposed = false;
    let sdkScript: HTMLElement | null = null;
    const initialize = () => {
      if (disposed || !window.FB) return;
      window.FB.init({
        appId: signupConfig.app_id!,
        autoLogAppEvents: true,
        xfbml: false,
        version: signupConfig.graph_api_version,
      });
      setSdkReady(true);
    };
    const scriptError = () =>
      setError(
        "Meta sign-in could not load. Check your connection and try again.",
      );
    window.fbAsyncInit = initialize;
    if (window.FB) initialize();
    else {
      const existingScript = document.getElementById("facebook-jssdk");
      if (existingScript) {
        sdkScript = existingScript;
        existingScript.addEventListener("load", initialize, { once: true });
        existingScript.addEventListener("error", scriptError, { once: true });
      } else {
        const script = document.createElement("script");
        sdkScript = script;
        script.id = "facebook-jssdk";
        script.async = true;
        script.defer = true;
        script.crossOrigin = "anonymous";
        script.src = "https://connect.facebook.net/en_US/sdk.js";
        script.onerror = scriptError;
        document.head.appendChild(script);
      }
    }

    const onMessage = (event: MessageEvent) => {
      let origin: URL;
      try {
        origin = new URL(event.origin);
      } catch {
        return;
      }
      if (
        origin.protocol !== "https:" ||
        !/(^|\.)facebook\.com$/i.test(origin.hostname)
      )
        return;
      let payload: Record<string, unknown>;
      try {
        payload =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (payload?.type !== "WA_EMBEDDED_SIGNUP") return;
      const data = payload.data as Record<string, unknown> | undefined;
      if (payload.event === "CANCEL") {
        attempt.current = {
          session: "",
          code: "",
          assets: null,
          expectedPhoneNumber: "",
          flowType: "",
          submitted: false,
        };
        setConnecting(false);
        setError("Meta signup was cancelled. You can start again when ready.");
        return;
      }
      if (payload.event === "ERROR") {
        attempt.current = {
          session: "",
          code: "",
          assets: null,
          expectedPhoneNumber: "",
          flowType: "",
          submitted: false,
        };
        setConnecting(false);
        setError(
          typeof data?.error_message === "string"
            ? data.error_message
            : "Meta could not complete signup.",
        );
        return;
      }
      if (payload.event === "FINISH_ONLY_WABA") {
        setConnecting(false);
        setError(
          "Select and verify a WhatsApp phone number in Meta to finish connecting.",
        );
        return;
      }
      if (
        [
          "FINISH",
          "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
          "FINISH_GRANT_ONLY_API_ACCESS",
        ].includes(String(payload.event))
      ) {
        const phone = data?.phone_number_id;
        const waba =
          data?.waba_id ??
          (Array.isArray(data?.waba_ids) ? data.waba_ids[0] : undefined);
        if (typeof phone !== "string" || typeof waba !== "string") {
          setConnecting(false);
          setError(
            "Meta finished signup without returning the phone and WhatsApp account IDs. Check the Embedded Signup configuration.",
          );
          return;
        }
        attempt.current.assets = { phone_number_id: phone, waba_id: waba };
        attempt.current.flowType =
          payload.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING"
            ? "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING"
            : "FINISH";
        void finishSignup();
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      disposed = true;
      sdkScript?.removeEventListener("load", initialize);
      sdkScript?.removeEventListener("error", scriptError);
      window.removeEventListener("message", onMessage);
    };
  }, [finishSignup, signupConfig]);

  async function connectWhatsApp() {
    if (!signupConfig?.ready) {
      setError(
        signupConfig?.mode === "single"
          ? "The business-owned WhatsApp Cloud API settings are missing from the backend."
          : "Meta Embedded Signup is not configured yet. Set WHATSAPP_CONFIG_ID, WHATSAPP_APP_SECRET and WHATSAPP_WEBHOOK_VERIFY_TOKEN in the backend.",
      );
      return;
    }
    if (
      signupConfig.mode === "embedded_signup" &&
      !/^\+[1-9]\d{7,14}$/.test(businessPhoneNumber.trim())
    ) {
      setError(
        "Enter the WhatsApp number with its country code, for example +94771234567.",
      );
      return;
    }
    setConnecting(true);
    setError("");
    setNotice("");

    if (signupConfig.mode === "single") {
      try {
        await api("whatsapp-booking/connect", {
          method: "POST",
          tenant: tenant.slug,
          body: {},
        });
        setNotice(
          "Your business-owned WhatsApp Cloud API number is connected. Review booking hours, then enable bookings.",
        );
        await load();
      } catch (err) {
        setError(message(err));
      } finally {
        setConnecting(false);
      }
      return;
    }

    if (!signupConfig.config_id || !window.FB) {
      setConnecting(false);
      setError("Meta sign-in is not ready. Refresh the page and try again.");
      return;
    }

    try {
      const response = await api<{ data: { signup_session: string } }>(
        "whatsapp-booking/signup-session",
        {
          method: "POST",
          tenant: tenant.slug,
        },
      );
      attempt.current = {
        session: response.data.signup_session,
        code: "",
        assets: null,
        expectedPhoneNumber: businessPhoneNumber.trim(),
        flowType: "",
        submitted: false,
      };
      window.FB.login(
        (result) => {
          const code = result.authResponse?.code;
          if (!code) {
            setConnecting(false);
            return;
          }
          attempt.current.code = code;
          void finishSignup();
        },
        {
          config_id: signupConfig.config_id,
          response_type: "code",
          override_default_response_type: true,
          extras: {
            setup: {},
            sessionInfoVersion: "3",
            ...(accountType === "business_app_coexistence"
              ? { featureType: "whatsapp_business_app_onboarding" }
              : {}),
          },
        },
      );
    } catch (err) {
      setConnecting(false);
      setError(message(err));
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api("whatsapp-booking/settings", {
        method: "PUT",
        tenant: tenant.slug,
        body: {
          appointment_duration_minutes: duration,
          opening_time: openingTime,
          closing_time: closingTime,
          enabled,
        },
      });
      setNotice(t.whatsappBooking.saved);
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function disconnect() {
    setDisconnecting(true);
    setError("");
    try {
      await api("whatsapp-booking/disconnect", {
        method: "POST",
        tenant: tenant.slug,
      });
      setNotice(
        signupConfig?.mode === "shared"
          ? "WhatsApp bookings are paused for this salon. Your Shop Code and link are unchanged."
          : "WhatsApp was disconnected from this salon. Meta account access may need to be removed separately in Meta Business settings.",
      );
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setDisconnecting(false);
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

  async function copyShareValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setError(
        `Copy is unavailable in this browser. Select and copy the ${label.toLowerCase()} instead.`,
      );
    }
  }

  const qrImageUrl = (format: "svg" | "png") =>
    settings?.click_to_chat_url
      ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&format=${format}&data=${encodeURIComponent(settings.click_to_chat_url)}`
      : "";

  if (loading)
    return <section className="panel loading-line">{t.common.loading}</section>;
  const connected =
    settings?.connection_status === "connected" && settings.configured;

  return (
    <section className="panel whatsapp-booking-panel">
      <div className="whatsapp-booking-heading">
        <span className="whatsapp-booking-icon">
          <MessageCircle size={22} />
        </span>
        <div>
          <div className="whatsapp-booking-status">
            <span className={`status ${connected ? "completed" : "cancelled"}`}>
              {connected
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

      {!connected && signupConfig?.mode === "shared" && (
        <div className="whatsapp-connect-card">
          <p className="field-hint">
            Shared WhatsApp bookings are not configured yet. Ask the platform
            administrator to configure the shared number, Cloud API token, and
            webhook in the Laravel server environment.
          </p>
        </div>
      )}

      {!connected && signupConfig?.mode !== "shared" && (
        <div className="whatsapp-connect-card">
          {signupConfig?.mode === "single" ? (
            <p className="field-hint">
              This workspace uses one WhatsApp Cloud API number owned by your
              business. The access token stays on the Laravel server.
              {!signupConfig.ready && (
                <>
                  {signupConfig.single_tenant_configured &&
                  !signupConfig.single_tenant_assigned
                    ? " This number is assigned to a different salon workspace. Select that workspace to connect it."
                    : " Configure WHATSAPP_APP_SECRET, WHATSAPP_WEBHOOK_VERIFY_TOKEN, WHATSAPP_WABA_ID, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN, and WHATSAPP_SINGLE_TENANT_SLUG on the backend."}
                </>
              )}
            </p>
          ) : (
            <>
              <p className="field-hint">
                Connect your salon's WhatsApp Business account with Meta. In the
                secure Meta flow, select or register the number and verify that
                you own it.
              </p>
              <label>
                Your new WhatsApp Business number (include country code)
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={businessPhoneNumber}
                  onChange={(event) =>
                    setBusinessPhoneNumber(event.target.value)
                  }
                  placeholder="+94771234567"
                  aria-describedby="whatsapp-number-help"
                  required
                />
                <span id="whatsapp-number-help" className="field-hint">
                  Enter or select this same number during Meta signup.
                </span>
              </label>
              <label>
                WhatsApp account type
                <select
                  value={accountType}
                  onChange={(event) =>
                    setAccountType(event.target.value as typeof accountType)
                  }
                >
                  <option value="cloud_api">
                    New or existing Cloud API number
                  </option>
                  <option value="business_app_coexistence">
                    Existing WhatsApp Business app (Coexistence)
                  </option>
                </select>
              </label>
              {accountType === "business_app_coexistence" && (
                <p className="field-hint">
                  This keeps the number in the WhatsApp Business app when Meta
                  approves it. Personal WhatsApp numbers must first move to a
                  supported Business Platform setup.
                </p>
              )}
              {accountType === "cloud_api" && (
                <label>
                  Optional new-number security PIN (6 digits)
                  <input
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={registrationPin}
                    onChange={(event) =>
                      setRegistrationPin(
                        event.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="Used only if Meta requires number registration"
                  />
                </label>
              )}
            </>
          )}
          {!signupConfig?.ready && signupConfig?.mode !== "single" && (
            <p className="error-box inset" role="status">
              <AlertCircle size={16} />
              Meta onboarding needs the backend WHATSAPP_CONFIG_ID,
              WHATSAPP_APP_SECRET and WHATSAPP_WEBHOOK_VERIFY_TOKEN settings.
            </p>
          )}
          <button
            className="button primary"
            type="button"
            onClick={() => void connectWhatsApp()}
            disabled={
              !signupConfig?.ready ||
              (signupConfig.mode !== "single" && !sdkReady) ||
              connecting
            }
          >
            <MessageCircle size={16} />
            {connecting
              ? signupConfig?.mode === "single"
                ? "Connecting…"
                : "Waiting for Meta…"
              : signupConfig?.mode === "single"
                ? "Connect configured number"
                : "Connect with Meta"}
          </button>
          {signupConfig?.ready &&
            signupConfig.mode === "embedded_signup" &&
            !sdkReady && (
              <span className="field-hint">Loading secure Meta sign-in…</span>
            )}
        </div>
      )}

      {connected && settings && (
        <>
          <div className="whatsapp-connection-details">
            <div>
              <span>WhatsApp number</span>
              <strong>{settings.phone_number || "Connected number"}</strong>
            </div>
            <div>
              <span>Connection type</span>
              <strong>
                {settings.connection_type === "business_app_coexistence"
                  ? "Business app + Cloud API"
                  : "WhatsApp Cloud API"}
              </strong>
            </div>
            <div>
              <span>Webhook subscription</span>
              <strong>
                {settings.webhook_subscribed ? "Subscribed" : "Not confirmed"}
              </strong>
            </div>
            <div>
              <span>Last webhook received</span>
              <strong>
                {settings.last_webhook_received_at
                  ? new Date(settings.last_webhook_received_at).toLocaleString()
                  : "No message received yet"}
              </strong>
            </div>
            <div>
              <span>Access token expiry</span>
              <strong>
                {settings.token_expires_at
                  ? new Date(settings.token_expires_at).toLocaleString()
                  : "No expiry returned by Meta"}
              </strong>
            </div>
          </div>
          {signupConfig?.mode === "shared" && settings.shop_code && (
            <div className="whatsapp-shared-booking-card">
              <div>
                <h3>Your WhatsApp Shop Code</h3>
                <p>
                  Customers send this code to start booking with your salon.
                </p>
                <strong className="whatsapp-shop-code">
                  {settings.shop_code}
                </strong>
                {settings.click_to_chat_url && (
                  <>
                    <label>
                      Click-to-chat link
                      <input readOnly value={settings.click_to_chat_url} />
                    </label>
                    <div className="whatsapp-booking-actions">
                      <button
                        type="button"
                        className="button secondary small-button"
                        onClick={() =>
                          void copyShareValue(settings.shop_code!, "Shop Code")
                        }
                      >
                        <Copy size={15} /> Copy Shop Code
                      </button>
                      <button
                        type="button"
                        className="button secondary small-button"
                        onClick={() =>
                          void copyShareValue(
                            settings.click_to_chat_url!,
                            "booking link",
                          )
                        }
                      >
                        <Copy size={15} /> Copy Link
                      </button>
                    </div>
                    <div className="whatsapp-qr-downloads">
                      <img
                        src={qrImageUrl("svg")}
                        alt={`QR code for ${settings.shop_code} WhatsApp bookings`}
                        width={180}
                        height={180}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <a
                          className="button secondary small-button"
                          href={qrImageUrl("svg")}
                          download={`${settings.shop_code}-whatsapp.svg`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download SVG QR
                        </a>
                        <a
                          className="button secondary small-button"
                          href={qrImageUrl("png")}
                          download={`${settings.shop_code}-whatsapp.png`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download PNG QR
                        </a>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <form
            className="whatsapp-booking-form"
            onSubmit={(event) => void saveSettings(event)}
          >
            <div className="form-grid">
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
                disabled={
                  !settings.webhook_ready ||
                  (signupConfig?.mode !== "shared" &&
                    !settings.webhook_subscribed)
                }
                onChange={(event) => setEnabled(event.target.checked)}
              />
              {t.whatsappBooking.enabled}
            </label>
            {/* <div className="whatsapp-webhook-card">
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
                className={`webhook-readiness ${settings.webhook_ready && settings.webhook_subscribed ? "ready" : "needs-config"}`}
                role="status"
              >
                {settings.webhook_ready && settings.webhook_subscribed ? (
                  <Check size={15} />
                ) : (
                  <AlertCircle size={15} />
                )}
                {settings.webhook_ready && settings.webhook_subscribed
                  ? "Webhook signature and account subscription are configured."
                  : settings.webhook_ready && signupConfig?.mode === "shared"
                    ? "Ready. Saving the enabled setting will subscribe the shared WhatsApp account."
                    : "Backend webhook settings still need configuration."}
              </p>
            </div> */}
            <div className="whatsapp-booking-actions">
              <button className="button primary" disabled={saving}>
                <Save size={16} />
                {saving ? t.common.loading : t.whatsappBooking.save}
              </button>
              <button
                className="button secondary"
                type="button"
                onClick={() => void disconnect()}
                disabled={disconnecting}
              >
                <Unplug size={16} />
                {disconnecting
                  ? t.common.loading
                  : signupConfig?.mode === "shared"
                    ? "Pause bookings"
                    : "Disconnect"}
              </button>
            </div>
          </form>
          {/* {signupConfig?.mode === "shared" && (
            <div className="whatsapp-customer-history">
              <h3>Recent customer salon selections</h3>
              {settings.customer_history.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Customer WhatsApp ID</th>
                        <th>Action</th>
                        <th>From</th>
                        <th>To</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {settings.customer_history.map((item, index) => (
                        <tr
                          key={`${item.customer_wa_id}-${item.created_at}-${index}`}
                        >
                          <td>{item.customer_wa_id}</td>
                          <td>{item.action}</td>
                          <td>{item.from_salon || "—"}</td>
                          <td>{item.to_salon || item.shop_code}</td>
                          <td>{new Date(item.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="field-hint">
                  No customer Shop Code selections yet.
                </p>
              )}
            </div>
          )} */}
        </>
      )}
    </section>
  );
}
