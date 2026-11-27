"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Send,
  Megaphone,
  Monitor,
  Smartphone,
  Tablet,
  CheckCircle,
  AlertTriangle,
  Users,
  Bell,
  Clock,
  Trash2,
  Sparkles,
  RefreshCw,
  X,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { PlatformTenant } from "@/lib/types";
import { fetchServerDevices, type DeviceRecord } from "@/lib/device-registry";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface SentMessage {
  id: string;
  title: string;
  message: string;
  priority: "normal" | "urgent";
  sentAt: string;
  sentBy: string;
  deliveredTo: number;
  audience: string;
}

type BusinessTarget = { tenantSlug: string; ownersOnly: boolean };

type QuickTemplate = {
  key: string;
  labelEn: string;
  labelSi: string;
  title: string;
  message: string;
  priority: "normal" | "urgent";
};

/* ------------------------------------------------------------------ */
/*  Quick Message Templates                                            */
/* ------------------------------------------------------------------ */

const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    key: "maintenance",
    labelEn: "Scheduled Maintenance",
    labelSi: "නියමිත නඩත්තුව",
    title: "Scheduled Maintenance Notice",
    message:
      "The system will be undergoing scheduled maintenance tonight between 11:00 PM and 1:00 AM. Please save your work before this time.",
    priority: "normal",
  },
  {
    key: "update",
    labelEn: "Platform Update",
    labelSi: "වේදිකා යාවත්කාලීනය",
    title: "New Platform Update Available",
    message:
      "We have released exciting new features and improvements. Refresh your browser to access the latest version.",
    priority: "normal",
  },
  {
    key: "urgent",
    labelEn: "Urgent Notice",
    labelSi: "හදිසි නිවේදනය",
    title: "Urgent System Notice",
    message:
      "Important: Please review this urgent notice and take necessary action immediately.",
    priority: "urgent",
  },
  {
    key: "holiday",
    labelEn: "Holiday Notice",
    labelSi: "නිවාඩු දැනුම්දීම",
    title: "Holiday Closure Notice",
    message:
      "Please note: the platform support team will be unavailable during the upcoming public holiday. Normal service resumes the following business day.",
    priority: "normal",
  },
];

/* ------------------------------------------------------------------ */
/*  Storage Keys                                                       */
/* ------------------------------------------------------------------ */

const SENT_HISTORY_KEY = "salon_platform_push_history";

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function PlatformPushNotifications({
  senderId,
  businesses,
  busy,
}: {
  senderId: string;
  businesses: PlatformTenant[];
  busy: boolean;
}) {
  const { language } = useTranslation();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [platformWide, setPlatformWide] = useState(false);
  const [targets, setTargets] = useState<BusinessTarget[]>([]);
  const [priority, setPriority] = useState<"normal" | "urgent">("normal");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [sendError, setSendError] = useState("");
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [sentHistory, setSentHistory] = useState<SentMessage[]>([]);

  const isSi = language === "si";
  const historyKey = `${SENT_HISTORY_KEY}:${senderId}`;
  const businessNames = new Map(
    businesses.map((business) => [business.slug, business.name]),
  );
  const availableBusinesses = businesses.filter(
    (business) =>
      !targets.some((target) => target.tenantSlug === business.slug),
  );
  const canSend =
    !busy &&
    !sending &&
    !!title.trim() &&
    !!message.trim() &&
    (platformWide ||
      (targets.length > 0 &&
        targets.every((target) => businessNames.has(target.tenantSlug))));

  // Labels
  const L = useMemo(
    () =>
      isSi
        ? {
            pageTitle: "පුෂ් දැනුම්දීම් කේන්ද්‍රය",
            pageDesc:
              "ව්‍යාපාර කිහිපයකට දැනුම්දීම් යවා එක් එක් ව්‍යාපාරයේ ලබන්නන් තෝරන්න.",
            composeTitle: "නව පණිවිඩයක් සකසන්න",
            composeDesc: "එක් එක් ව්‍යාපාරය එක් කර එහි ලබන්නන් තෝරන්න.",
            sendTo: "යවන්නේ",
            selectedBusinesses: "තෝරාගත් ව්‍යාපාර",
            addBusiness: "ව්‍යාපාරයක් එක් කරන්න",
            selectBusiness: "එක් කිරීමට ව්‍යාපාරයක් තෝරන්න",
            noMoreBusinesses: "එක් කිරීමට තවත් ව්‍යාපාර නැත",
            removeBusiness: (name: string) => `${name} ඉවත් කරන්න`,
            allDevices: "පද්ධතියේ සියලුම උපාංග",
            recipients: "ලබන්නන්",
            allUsers: "ව්‍යාපාරයේ සියලුම පරිශීලකයින්",
            ownerOnly: "ව්‍යාපාර හිමිකරු පමණි",
            titleLabel: "මාතෘකාව",
            titlePlaceholder: "උදා: පද්ධති යාවත්කාලීනය, නිවාඩු දැනුම්දීම...",
            messageLabel: "පණිවිඩය",
            messagePlaceholder: "දැනුම්දීමේ පණිවිඩය ඇතුළත් කරන්න...",
            priorityLabel: "ප්‍රමුඛතාවය",
            normal: "සාමාන්‍ය",
            urgent: "හදිසි (Urgent)",
            templates: "ක්ෂණික ආකෘති",
            sendButton: "දැනුම්දීම යවන්න",
            sendingButton: "යවමින් පවතී...",
            registeredDevices: "ලියාපදිංචි උපාංග නාමාවලිය",
            totalDevices: "මුළු උපාංග",
            mobileDevices: "iPhone / Mobile",
            desktopDevices: "MacBook / Desktop",
            pushEnabled: "Push සක්‍රියයි",
            sentHistory: "යැවූ පණිවිඩ ඉතිහාසය",
            noHistory: "තවම පණිවිඩ යවා නැත.",
            deliveredTo: "පුෂ් සේවාව පිළිගත්",
            devices_suffix: "උපාංග",
            sentBy: "යවූයේ",
            clearHistory: "ඉතිහාසය මකන්න",
            noDevices:
              "සුදුසු ලියාපදිංචි උපාංග හමු නොවීය. දැනුම්දීම යෙදුම තුළ ඇත.",
            accepted: (sent: number, failed: number) =>
              `පුෂ් සේවාව උපාංග ${sent}ක් පිළිගත් අතර ${failed}ක් අසාර්ථක විය.`,
            sendFailed: "දැනුම්දීම යැවීමට නොහැකි විය.",
            deviceName: "උපාංගය සහ ආකෘතිය",
            user: "පරිශීලක",
            lastSeen: "අවසන් ක්‍රියාකාරීත්වය",
            status: "තල්ලු තත්ත්වය",
            enabled: "සක්‍රියයි",
            disabled: "නොවිමසූ / සීමිත",
            refresh: "යාවත්කාලීන කරන්න",
          }
        : {
            pageTitle: "Push Notification Center",
            pageDesc:
              "Send one push notification to multiple businesses, with a recipient group for each.",
            composeTitle: "Compose New Message",
            composeDesc:
              "Add each business and choose who receives the message.",
            sendTo: "Send to",
            selectedBusinesses: "Selected businesses",
            addBusiness: "Add a business",
            selectBusiness: "Select a business to add",
            noMoreBusinesses: "No more businesses to add",
            removeBusiness: (name: string) => `Remove ${name}`,
            allDevices: "All platform devices",
            recipients: "Recipients",
            allUsers: "All business users",
            ownerOnly: "Business owner only",
            titleLabel: "Notification Title",
            titlePlaceholder:
              "e.g. System Update, Holiday Notice, Urgent Alert...",
            messageLabel: "Message Body",
            messagePlaceholder: "Enter the notification message...",
            priorityLabel: "Priority",
            normal: "Normal",
            urgent: "Urgent",
            templates: "Quick Templates",
            sendButton: "Send notification",
            sendingButton: "Broadcasting...",
            registeredDevices: "Registered Devices Registry",
            totalDevices: "Total Devices",
            mobileDevices: "iPhone / Mobile",
            desktopDevices: "MacBook / Desktop",
            pushEnabled: "Push Enabled",
            sentHistory: "Sent Message History",
            noHistory: "No messages have been sent yet.",
            deliveredTo: "Push accepted for",
            devices_suffix: "devices",
            sentBy: "Sent by",
            clearHistory: "Clear History",
            noDevices:
              "No eligible subscribed devices were found. The notification is available in the app.",
            accepted: (sent: number, failed: number) =>
              `Push accepted for ${sent} ${sent === 1 ? "device" : "devices"}. ${failed} failed.`,
            sendFailed: "The notification could not be sent.",
            deviceName: "Device & Model",
            user: "User",
            lastSeen: "Last Active",
            status: "Push Status",
            enabled: "Enabled",
            disabled: "Pending / Inactive",
            refresh: "Refresh Devices",
          },
    [isSi],
  );

  const loadDevices = useCallback(async () => {
    setRefreshing(true);
    try {
      const devList = await fetchServerDevices();
      setDevices(devList);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const loadHistory = useCallback(() => {
    setSentHistory([]);
    try {
      const raw = localStorage.getItem(historyKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSentHistory(parsed);
      }
    } catch {
      /* empty */
    }
  }, [historyKey]);

  // Load devices and history on mount + sync every 10s
  useEffect(() => {
    void loadDevices();
    loadHistory();

    const interval = setInterval(() => {
      void loadDevices();
    }, 10000);

    const onFocus = () => void loadDevices();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadDevices, loadHistory]);

  const deviceStats = useMemo(() => {
    const total = devices.length;
    return {
      total,
      mobile: devices.filter(
        (d) =>
          d.deviceType === "Mobile" ||
          d.model.includes("iPhone") ||
          d.model.includes("Android"),
      ).length,
      desktop: devices.filter(
        (d) =>
          d.deviceType === "Desktop" ||
          d.deviceType === "Tablet" ||
          d.model.includes("MacBook") ||
          d.model.includes("Mac"),
      ).length,
      pushEnabled: devices.filter((d) => d.pushPermission === "granted").length,
    };
  }, [devices]);

  const applyTemplate = (tpl: QuickTemplate) => {
    setTitle(tpl.title);
    setMessage(tpl.message);
    setPriority(tpl.priority);
  };

  async function handleSend() {
    if (!canSend) return;
    setSending(true);
    setSuccessMsg("");
    setSendError("");

    try {
      const response = await fetch("/api/notifications/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          priority,
          platformPush: true,
          targets: platformWide ? undefined : targets,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || L.sendFailed);
      }

      const historyEntry: SentMessage = {
        ...result.broadcast,
        deliveredTo: result.webPushSent,
        audience: platformWide
          ? L.allDevices
          : targets
              .map(
                ({ tenantSlug, ownersOnly }) =>
                  `${businessNames.get(tenantSlug)} · ${ownersOnly ? L.ownerOnly : L.allUsers}`,
              )
              .join(", "),
      };
      const updated = [historyEntry, ...sentHistory].slice(0, 50);
      setSentHistory(updated);
      try {
        localStorage.setItem(historyKey, JSON.stringify(updated));
      } catch {
        // The current history remains available when storage is unavailable.
      }

      const { webPushSent, webPushFailed } = result;
      setSuccessMsg(
        webPushSent || webPushFailed
          ? L.accepted(webPushSent, webPushFailed)
          : L.noDevices,
      );
      setTitle("");
      setMessage("");
      setPriority("normal");
    } catch (error) {
      setSendError(error instanceof Error ? error.message : L.sendFailed);
    } finally {
      setSending(false);
    }
  }

  const clearHistory = () => {
    setSentHistory([]);
    try {
      localStorage.removeItem(historyKey);
    } catch {
      /* empty */
    }
  };

  const formatTimestamp = (ts: string) => {
    try {
      return new Intl.DateTimeFormat(isSi ? "si-LK" : "en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(new Date(ts));
    } catch {
      return ts;
    }
  };

  const getDeviceIcon = (d: DeviceRecord) => {
    if (d.model.includes("iPad") || d.deviceType === "Tablet") {
      return <Tablet size={16} />;
    }
    if (
      d.deviceType === "Mobile" ||
      d.model.includes("iPhone") ||
      d.model.includes("Android")
    ) {
      return <Smartphone size={16} />;
    }
    return <Monitor size={16} />;
  };

  return (
    <div className="platform-push-page">
      {/* -------- Page Header -------- */}
      <div className="push-page-header">
        <div className="push-page-icon-wrap">
          <Megaphone size={22} />
        </div>
        <div>
          <h2>{L.pageTitle}</h2>
          <p>{L.pageDesc}</p>
        </div>
      </div>

      {/* -------- Device Stats Cards -------- */}
      <div className="push-stats-grid">
        <div className="push-stat-card">
          <div className="push-stat-icon">
            <Users size={18} />
          </div>
          <div className="push-stat-body">
            <span className="push-stat-value">{deviceStats.total}</span>
            <span className="push-stat-label">{L.totalDevices}</span>
          </div>
        </div>
        <div className="push-stat-card">
          <div className="push-stat-icon mobile">
            <Smartphone size={18} />
          </div>
          <div className="push-stat-body">
            <span className="push-stat-value">{deviceStats.mobile}</span>
            <span className="push-stat-label">{L.mobileDevices}</span>
          </div>
        </div>
        <div className="push-stat-card">
          <div className="push-stat-icon desktop">
            <Monitor size={18} />
          </div>
          <div className="push-stat-body">
            <span className="push-stat-value">{deviceStats.desktop}</span>
            <span className="push-stat-label">{L.desktopDevices}</span>
          </div>
        </div>
        <div className="push-stat-card">
          <div className="push-stat-icon push">
            <Bell size={18} />
          </div>
          <div className="push-stat-body">
            <span className="push-stat-value">{deviceStats.pushEnabled}</span>
            <span className="push-stat-label">{L.pushEnabled}</span>
          </div>
        </div>
      </div>

      {/* -------- Compose Panel -------- */}
      <section className="push-compose-section">
        <div className="push-compose-header">
          <Send size={16} />
          <div>
            <h3>{L.composeTitle}</h3>
            <p>{L.composeDesc}</p>
          </div>
        </div>

        {/* Quick Templates */}
        <div className="push-templates-bar">
          <span className="push-templates-label">
            <Sparkles size={13} />
            <span>{L.templates}:</span>
          </span>
          <div className="push-template-chips">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                className={`push-template-chip ${tpl.priority === "urgent" ? "urgent-chip" : ""}`}
                onClick={() => applyTemplate(tpl)}
                disabled={sending}
              >
                {tpl.priority === "urgent" && <AlertTriangle size={12} />}
                {isSi ? tpl.labelSi : tpl.labelEn}
              </button>
            ))}
          </div>
        </div>

        <form
          className="push-compose-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <div className="push-form-field">
            <label htmlFor="push-scope">{L.sendTo}</label>
            <select
              id="push-scope"
              className="push-input"
              value={platformWide ? "platform" : "businesses"}
              onChange={(event) =>
                setPlatformWide(event.target.value === "platform")
              }
              disabled={sending || busy}
            >
              <option value="businesses">{L.selectedBusinesses}</option>
              <option value="platform">{L.allDevices}</option>
            </select>
          </div>

          {!platformWide && (
            <>
              <div className="push-form-field">
                <label htmlFor="push-business">{L.addBusiness}</label>
                <select
                  id="push-business"
                  className="push-input"
                  value=""
                  onChange={(event) => {
                    const tenantSlug = event.target.value;
                    setTargets((previous) => [
                      ...previous,
                      { tenantSlug, ownersOnly: false },
                    ]);
                  }}
                  disabled={sending || busy || !availableBusinesses.length}
                >
                  <option value="" disabled>
                    {availableBusinesses.length
                      ? L.selectBusiness
                      : L.noMoreBusinesses}
                  </option>
                  {availableBusinesses.map((business) => (
                    <option key={business.id} value={business.slug}>
                      {business.name}
                    </option>
                  ))}
                </select>
              </div>

              {targets.length > 0 && (
                <ul
                  className="push-business-targets"
                  aria-label={L.selectedBusinesses}
                >
                  {targets.map(({ tenantSlug, ownersOnly }) => {
                    const name = businessNames.get(tenantSlug) ?? tenantSlug;
                    return (
                      <li className="push-business-target" key={tenantSlug}>
                        <label htmlFor={`push-recipients-${tenantSlug}`}>
                          <span className="sr-only">{L.recipients} · </span>
                          {name}
                        </label>
                        <select
                          id={`push-recipients-${tenantSlug}`}
                          className="push-input"
                          value={ownersOnly ? "owner" : "all"}
                          onChange={(event) => {
                            const ownersOnly = event.target.value === "owner";
                            setTargets((previous) =>
                              previous.map((target) =>
                                target.tenantSlug === tenantSlug
                                  ? { ...target, ownersOnly }
                                  : target,
                              ),
                            );
                          }}
                          disabled={sending || busy}
                        >
                          <option value="all">{L.allUsers}</option>
                          <option value="owner">{L.ownerOnly}</option>
                        </select>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={L.removeBusiness(name)}
                          disabled={sending || busy}
                          onClick={() =>
                            setTargets((previous) =>
                              previous.filter(
                                (target) => target.tenantSlug !== tenantSlug,
                              ),
                            )
                          }
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          <div className="push-form-field">
            <label htmlFor="push-title">{L.titleLabel} *</label>
            <input
              id="push-title"
              type="text"
              className="push-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={L.titlePlaceholder}
              required
              disabled={sending}
            />
          </div>

          <div className="push-form-field">
            <label htmlFor="push-message">{L.messageLabel} *</label>
            <textarea
              id="push-message"
              className="push-textarea"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={L.messagePlaceholder}
              required
              disabled={sending}
            />
          </div>

          <div className="push-form-row">
            <div className="push-form-field half">
              <label>{L.priorityLabel}</label>
              <div className="push-priority-toggle">
                <button
                  type="button"
                  className={`priority-toggle-btn ${priority === "normal" ? "active" : ""}`}
                  onClick={() => setPriority("normal")}
                  disabled={sending}
                >
                  {L.normal}
                </button>
                <button
                  type="button"
                  className={`priority-toggle-btn urgent ${priority === "urgent" ? "active" : ""}`}
                  onClick={() => setPriority("urgent")}
                  disabled={sending}
                >
                  <span className="urgent-dot" />
                  {L.urgent}
                </button>
              </div>
            </div>
            <div className="push-form-field half push-send-field">
              <button
                type="submit"
                disabled={!canSend}
                className="button primary push-send-btn"
              >
                <Send size={15} />
                <span>{sending ? L.sendingButton : L.sendButton}</span>
              </button>
            </div>
          </div>
        </form>

        {sendError && (
          <div className="error-box" role="alert">
            {sendError}
          </div>
        )}

        {/* Success Alert */}
        {successMsg && (
          <div className="push-success-alert" role="status">
            <CheckCircle size={16} />
            <span>{successMsg}</span>
          </div>
        )}
      </section>

      {/* -------- Device Registry Table -------- */}
      <section className="push-devices-section">
        <div className="push-section-header">
          <div className="push-header-left">
            <Monitor size={16} />
            <h3>{L.registeredDevices}</h3>
          </div>
          <button
            type="button"
            className="text-button small-text-btn"
            onClick={() => void loadDevices()}
            disabled={refreshing}
          >
            <RefreshCw size={13} className={refreshing ? "spin" : ""} />
            <span>{L.refresh}</span>
          </button>
        </div>
        <div className="table-scroll-wrapper">
          <table className="data-table push-device-table">
            <thead>
              <tr>
                <th>{L.deviceName}</th>
                <th>{L.user}</th>
                <th>{L.lastSeen}</th>
                <th>{L.status}</th>
              </tr>
            </thead>
            <tbody>
              {devices.length === 0 ? (
                <tr>
                  <td colSpan={4} className="empty-cell">
                    {isSi
                      ? "ලියාපදිංචි උපාංග නොමැත — පරිශීලකයින් iPhone, MacBook හෝ Android මඟින් ප්‍රවේශ වූ විට මෙහි පෙන්වනු ඇත."
                      : "No registered devices yet — they appear here when users log in from iPhone, MacBook, or Android."}
                  </td>
                </tr>
              ) : (
                devices.map((d) => {
                  const isApple =
                    d.os === "iOS" ||
                    d.os === "macOS" ||
                    d.os === "iPadOS" ||
                    d.model.includes("Apple");
                  return (
                    <tr key={d.id}>
                      <td>
                        <div className="device-cell">
                          <div
                            className={`device-avatar-icon ${isApple ? "apple" : d.deviceType.toLowerCase()}`}
                          >
                            {getDeviceIcon(d)}
                          </div>
                          <div>
                            <div className="device-model-row">
                              <strong>{d.model}</strong>
                              {isApple && (
                                <span className="apple-tag">Apple</span>
                              )}
                            </div>
                            <span className="cell-sub">
                              {d.browser} · {d.os}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <span>{d.userName || "—"}</span>
                          {d.userEmail && (
                            <span className="cell-sub">{d.userEmail}</span>
                          )}
                        </div>
                      </td>
                      <td>{formatTimestamp(d.lastActive)}</td>
                      <td>
                        <span
                          className={`push-status-tag ${d.pushPermission === "granted" ? "enabled" : "disabled"}`}
                        >
                          {d.pushPermission === "granted"
                            ? L.enabled
                            : L.disabled}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* -------- Sent History -------- */}
      <section className="push-history-section">
        <div className="push-section-header">
          <div className="push-header-left">
            <Clock size={16} />
            <h3>{L.sentHistory}</h3>
          </div>
          {sentHistory.length > 0 && (
            <button
              type="button"
              className="text-button small-text-btn"
              onClick={clearHistory}
              disabled={sending}
            >
              <Trash2 size={13} />
              <span>{L.clearHistory}</span>
            </button>
          )}
        </div>

        {sentHistory.length === 0 ? (
          <div className="push-empty-history">
            <Megaphone size={24} />
            <p>{L.noHistory}</p>
          </div>
        ) : (
          <div className="push-history-list">
            {sentHistory.map((entry) => (
              <article
                key={entry.id}
                className={`push-history-item ${entry.priority === "urgent" ? "is-urgent" : ""}`}
              >
                <div className="push-history-icon-col">
                  {entry.priority === "urgent" ? (
                    <AlertTriangle size={16} />
                  ) : (
                    <Megaphone size={16} />
                  )}
                </div>
                <div className="push-history-content">
                  <div className="push-history-top">
                    <strong>{entry.title}</strong>
                    <span className="push-history-time">
                      {formatTimestamp(entry.sentAt)}
                    </span>
                  </div>
                  <p>{entry.message}</p>
                  <div className="push-history-meta">
                    <span className="push-history-audience">
                      {entry.audience}
                    </span>
                    <span>
                      {L.deliveredTo} {entry.deliveredTo} {L.devices_suffix}
                    </span>
                    <span>
                      {L.sentBy}: {entry.sentBy}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
