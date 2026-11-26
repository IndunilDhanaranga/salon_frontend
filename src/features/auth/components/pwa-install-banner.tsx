"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { registerServiceWorker } from "@/lib/device-registry";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallBanner() {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const installingRef = useRef(false);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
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

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      promptRef.current = event as BeforeInstallPromptEvent;
      setError("");
    };
    const handleInstalled = () => {
      promptRef.current = null;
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
    const prompt = promptRef.current;
    if (!prompt) {
      setError(
        window.isSecureContext
          ? "App installation is not available in this browser right now."
          : "App installation requires a secure HTTPS connection or localhost.",
      );
      return;
    }

    // Browser install events are single-use, including after dismissal.
    promptRef.current = null;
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
        disabled={busy}
        aria-busy={busy}
      >
        <Download size={16} aria-hidden="true" />
        {busy ? "Installing…" : "Install App"}
      </button>
      {error && <p role="status">{error}</p>}
    </div>
  );
}
