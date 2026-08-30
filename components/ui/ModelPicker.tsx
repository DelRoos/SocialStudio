"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import type { ModelDef, ModelProvider } from "@/lib/store/settings";

const PROVIDER_LABELS: Record<ModelProvider, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  groq: "Groq",
  openrouter: "OpenRouter",
  xai: "xAI (Grok)",
  custom: "Custom",
};

const PROVIDER_ICONS: Record<ModelProvider, string> = {
  anthropic: "simple-icons:anthropic",
  openai: "simple-icons:openai",
  google: "logos:google-icon",
  groq: "lucide:zap",
  openrouter: "lucide:router",
  xai: "lucide:x",
  custom: "lucide:settings",
};

const PROVIDER_COLORS: Record<ModelProvider, string> = {
  anthropic: "#D97757",
  openai: "#10A37F",
  google: "#4285F4",
  groq: "#F55036",
  openrouter: "#6366F1",
  xai: "#000000",
  custom: "#71717A",
};

export interface ModelPickerProps {
  value: string | null;                    // null = utilise defaultOption
  onChange: (modelId: string | null) => void;
  models: ModelDef[];
  defaultOption?: { label: string; value: null };   // ex: "Défaut (Gemini 3.7 Flash)"
  placeholder?: string;
  className?: string;
}

export function ModelPicker({
  value,
  onChange,
  models,
  defaultOption,
  placeholder = "Choisir un modèle",
  className,
}: ModelPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentModel = value ? models.find((m) => m.id === value) : null;
  const currentLabel = currentModel?.label ?? defaultOption?.label ?? placeholder;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        PROVIDER_LABELS[m.provider].toLowerCase().includes(q) ||
        m.strengths?.some((s) => s.toLowerCase().includes(q))
    );
  }, [query, models]);

  const grouped = useMemo(() => {
    const g = new Map<ModelProvider, ModelDef[]>();
    for (const m of filtered) {
      const list = g.get(m.provider) ?? [];
      list.push(m);
      g.set(m.provider, list);
    }
    return Array.from(g.entries());
  }, [filtered]);

  useEffect(() => {
    if (!open) return;
    // Focus search input à l'ouverture
    setTimeout(() => inputRef.current?.focus(), 20);
    // Ferme sur clic extérieur
    const onOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(modelId: string | null) {
    onChange(modelId);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={containerRef} className={clsx("relative", className)}>
      {/* ═════ Trigger button ═════ */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={clsx(
          "w-full flex items-center gap-2 px-3 py-2 rounded-md border text-[12px] transition-colors",
          "bg-bg-input border-border-strong hover:border-accent-cyan",
          open && "border-accent-cyan"
        )}
      >
        {currentModel && (
          <iconify-icon
            icon={PROVIDER_ICONS[currentModel.provider]}
            width="14"
            style={{ color: PROVIDER_COLORS[currentModel.provider] }}
          ></iconify-icon>
        )}
        <span className="flex-1 text-left font-semibold truncate">{currentLabel}</span>
        {currentModel?.costInputPerM !== undefined && (
          <span className="text-[10px] font-mono text-text-muted flex-shrink-0">
            ${currentModel.costInputPerM}/${currentModel.costOutputPerM}/M
          </span>
        )}
        <iconify-icon
          icon={open ? "lucide:chevron-up" : "lucide:chevron-down"}
          width="14"
          class="text-text-muted flex-shrink-0"
        ></iconify-icon>
      </button>

      {/* ═════ Dropdown panel ═════ */}
      {open && (
        <div className="absolute z-50 mt-1 left-0 right-0 rounded-md border border-border-strong bg-bg-elevated shadow-lg max-h-[400px] overflow-hidden flex flex-col">
          <div className="p-2 border-b border-border-subtle bg-bg-elevated flex-shrink-0">
            <div className="relative">
              <iconify-icon
                icon="lucide:search"
                width="13"
                class="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              ></iconify-icon>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher (nom, provider, force…)"
                className="w-full pl-7 pr-8 py-1.5 rounded bg-bg-input border border-border-subtle text-[12px] text-text-primary focus:outline-none focus:border-accent-cyan"
              />
              {query && (
                <button
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                  type="button"
                >
                  <iconify-icon icon="lucide:x" width="12"></iconify-icon>
                </button>
              )}
            </div>
            <div className="text-[9px] text-text-muted mt-1.5 font-mono">
              {filtered.length} modèle{filtered.length > 1 ? "s" : ""} · Esc pour fermer
            </div>
          </div>

          <div className="overflow-y-auto flex-1">
            {defaultOption && !query && (
              <button
                type="button"
                onClick={() => pick(null)}
                className={clsx(
                  "w-full flex items-center gap-2 px-3 py-2 text-[12px] hover:bg-accent-cyan/10 transition-colors border-b border-border-subtle",
                  value === null && "bg-accent-cyan/15 text-accent-cyan"
                )}
              >
                <iconify-icon icon="lucide:star" width="13"></iconify-icon>
                <span className="flex-1 text-left font-semibold">{defaultOption.label}</span>
                {value === null && <iconify-icon icon="lucide:check" width="13"></iconify-icon>}
              </button>
            )}

            {grouped.length === 0 && (
              <div className="p-8 text-center text-[11px] text-text-muted">
                Aucun modèle ne correspond à &laquo; {query} &raquo;
              </div>
            )}

            {grouped.map(([provider, list]) => (
              <div key={provider}>
                <div className="px-3 py-1.5 sticky top-0 bg-bg-elevated border-b border-border-subtle flex items-center gap-2">
                  <iconify-icon
                    icon={PROVIDER_ICONS[provider]}
                    width="12"
                    style={{ color: PROVIDER_COLORS[provider] }}
                  ></iconify-icon>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    {PROVIDER_LABELS[provider]}
                  </span>
                </div>
                {list.map((m) => {
                  const selected = value === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => pick(m.id)}
                      className={clsx(
                        "w-full flex items-center gap-2 px-3 py-2 text-[12px] hover:bg-accent-cyan/10 transition-colors text-left",
                        selected && "bg-accent-cyan/15 text-accent-cyan"
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold truncate">{m.label}</span>
                          {selected && <iconify-icon icon="lucide:check" width="12"></iconify-icon>}
                        </div>
                        {m.strengths && m.strengths.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {m.strengths.slice(0, 4).map((s) => (
                              <span
                                key={s}
                                className="text-[8px] font-mono bg-bg-input border border-border-subtle rounded px-1 py-0.5 text-text-muted"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right">
                        {m.costInputPerM !== undefined ? (
                          <>
                            <div className="text-[10px] font-mono text-text-secondary">
                              ${m.costInputPerM}/M in
                            </div>
                            <div className="text-[10px] font-mono text-text-muted">
                              ${m.costOutputPerM}/M out
                            </div>
                          </>
                        ) : (
                          <div className="text-[9px] text-text-muted">gratuit / variable</div>
                        )}
                        {m.contextWindow && (
                          <div className="text-[9px] font-mono text-text-muted mt-0.5">
                            ctx {(m.contextWindow / 1000).toFixed(0)}K
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
