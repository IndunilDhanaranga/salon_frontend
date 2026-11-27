"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { registerServiceWorker } from "@/lib/device-registry";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    salonInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function PwaInstallBanner() {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const installingRef = useRef(false);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const syncDisplayMode = () => {
      setInstalled(
        displayMode.matches ||
          (navigator as Navigator & { standalone?: boolean }).standalone ===
            true,
      );
    };
    syncDisplayMode();
    promptRef.current = window.salonInstallPrompt ?? null;
    setReady(Boolean(promptRef.current));

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      promptRef.current = event as BeforeInstallPromptEvent;
      window.salonInstallPrompt = promptRef.current;
      setReady(true);
      setError("");
    };
    const handleInstalled = () => {
      promptRef.current = null;
      window.salonInstallPrompt = null;
      setReady(false);
      setInstalled(true);
      setError("");
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    displayMode.addEventListener("change", syncDisplayMode);
    void registerServiceWorker();
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      displayMode.removeEventListener("change", syncDisplayMode);
    };
  }, []);

  async function install() {
    if (installingRef.current) return;
    const prompt = promptRef.current ?? window.salonInstallPrompt;
    if (!prompt) {
      setReady(false);
      return;
    }

    // Browser install events are single-use, including after dismissal.
    promptRef.current = null;
    window.salonInstallPrompt = null;
    setReady(false);
    installingRef.current = true;
    setBusy(true);
    setError("");
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") setInstalled(true);
    } catch {
      setError("Installation couldn't start. Please try again later.");
    } finally {
      installingRef.current = false;
      setBusy(false);
    }
  }

  if (installed) return null;

  return (
    <div className="pwa-install-banner">
      <button
        type="button"
        className="button primary full"
        onClick={() => void install()}
        disabled={busy || !ready}
        aria-busy={busy}
        title={
          ready ? "Install App" : "Waiting for browser install availability"
        }
      >
        <Download size={16} aria-hidden="true" />
        {busy ? "Installing…" : "Install App"}
      </button>
      {error && <p role="status">{error}</p>}
    </div>
  );
}
