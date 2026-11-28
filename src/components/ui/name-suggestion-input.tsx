"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { useBranchApi } from "@/features/business/branches/branch-context";
import type { Tenant } from "@/lib/types";

type SuggestionType = "service" | "product" | "job_title";

export function NameSuggestionInput({
  tenant,
  type,
  name,
  label,
  initialValue = "",
  placeholder,
  suggestionHint,
  noSuggestions,
  required = true,
  maxLength = 120,
}: {
  tenant: Tenant;
  type: SuggestionType;
  name: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  suggestionHint: string;
  noSuggestions: string;
  required?: boolean;
  maxLength?: number;
}) {
  const api = useBranchApi();
  const listId = useId();
  const allowOpen = useRef(false);
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const query = value.trim();

  useEffect(() => {
    if (query.length < 2) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    setSuggestions([]);
    setOpen(false);
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      void api<{ data: string[] }>("catalog/suggestions", {
        tenant: tenant.slug,
        params: { type, q: query },
        signal: controller.signal,
      })
        .then((response) => {
          setSuggestions(response.data);
          setOpen(allowOpen.current);
          setActiveIndex(-1);
        })
        .catch(() => {
          if (!controller.signal.aborted) setSuggestions([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [api, query, tenant.slug, type]);

  function choose(suggestion: string) {
    allowOpen.current = false;
    setValue(suggestion);
    setOpen(false);
    setActiveIndex(-1);
  }

  return (
    <label className="name-suggestion-field">
      {label}
      <span className="name-suggestion-control">
        <input
          name={name}
          value={value}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          autoFocus
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          onChange={(event) => {
            allowOpen.current = true;
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            allowOpen.current = true;
            if (suggestions.length > 0) setOpen(true);
          }}
          onBlur={() => {
            allowOpen.current = false;
            window.setTimeout(() => setOpen(false), 120);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && suggestions.length) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => (index + 1) % suggestions.length);
            } else if (event.key === "ArrowUp" && suggestions.length) {
              event.preventDefault();
              setActiveIndex((index) =>
                index <= 0 ? suggestions.length - 1 : index - 1,
              );
            } else if (event.key === "Enter" && open && activeIndex >= 0) {
              event.preventDefault();
              choose(suggestions[activeIndex]);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {loading && (
          <span className="name-suggestion-spinner" aria-hidden="true" />
        )}
        {open && query.length >= 2 && (
          <div className="name-suggestion-menu" id={listId} role="listbox">
            {suggestions.length ? (
              suggestions.map((suggestion, index) => (
                <button
                  id={`${listId}-${index}`}
                  key={suggestion}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === index}
                  className={activeIndex === index ? "active" : ""}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(suggestion)}
                >
                  <Search size={15} aria-hidden="true" />
                  <span>{suggestion}</span>
                  {suggestion.toLowerCase() === query.toLowerCase() && (
                    <Check size={15} aria-hidden="true" />
                  )}
                </button>
              ))
            ) : !loading ? (
              <p role="status">{noSuggestions}</p>
            ) : null}
          </div>
        )}
      </span>
      <span className="field-hint">{suggestionHint}</span>
    </label>
  );
}
