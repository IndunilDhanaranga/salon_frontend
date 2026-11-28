"use client";

import { Globe } from "lucide-react";
import { languageNames, useTranslation, type Language } from "../index";

export function SidebarLanguageSelect() {
  const { language, setLanguage, t } = useTranslation();

  return (
    <label className="sidebar-language">
      <span>
        <Globe size={16} aria-hidden="true" />
        {t.languageModal.label}
      </span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.currentTarget.value as Language)}
      >
        {Object.entries(languageNames).map(([key, item]) => (
          <option key={key} value={key} lang={key}>
            {item.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
