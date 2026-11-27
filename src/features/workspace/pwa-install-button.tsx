"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useTranslation } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    salonPwaInstall?: {
      prompt: BeforeInstallPromptEvent | null;
      offered: boolean;
      installed: boolean;
      markInstalled(): void;
    };
  }
}

export function PwaInstallButton() {
  const { t } = useTranslation();
  const installing = useRef(false);
  const [visible, setVisible] = useState(false);
  const [appleMobile, setAppleMobile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const isAppleMobile =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setAppleMobile(isAppleMobile);

    const sync = () => {
      const state = window.salonPwaInstall;
      const standalone =
        displayMode.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const show =
        !standalone && !state?.installed && (isAppleMobile || !!state?.offered);
      setVisible(show);
      if (!show) setShowHelp(false);
    };

    window.addEventListener("salon:pwa-install-change", sync);
    displayMode.addEventListener("change", sync);
    sync();
    return () => {
      window.removeEventListener("salon:pwa-install-change", sync);
      displayMode.removeEventListener("change", sync);
    };
  }, []);

  function finishInstallation() {
    window.salonPwaInstall?.markInstalled();
    setShowHelp(false);
    setVisible(false);
  }

  async function install() {
    if (installing.current) return;
    const state = window.salonPwaInstall;
    const prompt = state?.prompt;
    if (!prompt) {
      setShowHelp(true);
      return;
    }

    state.prompt = null;
    installing.current = true;
    setBusy(true);
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") finishInstallation();
    } catch {
      if (!state.installed) setShowHelp(true);
    } finally {
      installing.current = false;
      setBusy(false);
    }
  }

  if (!visible) return null;

  return (
    <>
      <button
        type="button"
        className="button primary pwa-install-button"
        onClick={() => void install()}
        disabled={busy}
        aria-busy={busy}
      >
        <Download size={16} aria-hidden="true" />
        {busy ? t.pwaInstall.installing : t.pwaInstall.install}
      </button>
      <ModalDialog
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        title={t.pwaInstall.install}
        className="form-dialog pwa-install-dialog"
      >
        <p className="muted">
          {appleMobile
            ? t.pwaInstall.appleInstructions
            : t.pwaInstall.browserInstructions}
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => setShowHelp(false)}
          >
            {t.common.close}
          </button>
          <button
            type="button"
            className="button primary"
            onClick={finishInstallation}
          >
            {t.pwaInstall.alreadyInstalled}
          </button>
        </div>
      </ModalDialog>
    </>
  );
}
