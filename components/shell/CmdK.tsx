"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface CmdKContext {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const Ctx = createContext<CmdKContext>({ isOpen: false, open: () => {}, close: () => {} });

export const useCmdK = () => useContext(Ctx);

const commands = [
  { group: "Actions", label: "Nouveau projet", icon: "lucide:folder-plus", href: "/projects/new", shortcut: "⌘N" },
  { group: "Actions", label: "Nouveau brief", icon: "lucide:file-plus", href: "/brief/new" },
  { group: "Navigation", label: "Dashboard", icon: "lucide:layout-dashboard", href: "/" },
  { group: "Réglages", label: "Clés API & modèle", icon: "lucide:key-round", href: "/settings/api-keys" },
  { group: "Réglages", label: "Génération", icon: "lucide:sparkles", href: "/settings/generation" },
];

export function CmdKProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((v) => !v);
      } else if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );
  const grouped = filtered.reduce((acc, c) => {
    (acc[c.group] ||= []).push(c);
    return acc;
  }, {} as Record<string, typeof filtered>);

  const runCommand = (idx: number) => {
    const cmd = filtered[idx];
    if (!cmd) return;
    setIsOpen(false);
    setQuery("");
    router.push(cmd.href);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); runCommand(active); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, active, filtered]);

  return (
    <Ctx.Provider value={{ isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }}>
      {children}
      {isOpen && (
        <div
          className="fixed inset-0 z-[500] bg-black/40 backdrop-blur-sm flex items-start justify-center pt-24"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-bg-elevated border border-border-strong rounded-xl shadow-xl overflow-hidden"
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border-subtle">
              <iconify-icon icon="lucide:search" width="16" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                placeholder="Tape une commande ou cherche…"
                className="flex-1 bg-transparent border-none outline-none text-[14px] text-text-primary"
              />
              <kbd className="bg-bg-input border border-border-subtle rounded-sm px-1.5 py-0.5 font-mono text-[10px] text-text-muted">ESC</kbd>
            </div>
            <div className="p-2 max-h-[300px] overflow-y-auto">
              {Object.entries(grouped).map(([group, items]) => (
                <div key={group}>
                  <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-text-muted font-bold">
                    {group}
                  </div>
                  {items.map((cmd) => {
                    const idx = filtered.indexOf(cmd);
                    return (
                      <button
                        key={cmd.label}
                        onMouseEnter={() => setActive(idx)}
                        onClick={() => runCommand(idx)}
                        className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-[13px] text-left transition-colors ${
                          active === idx
                            ? "bg-bg-hover text-text-primary"
                            : "text-text-secondary"
                        }`}
                      >
                        <iconify-icon icon={cmd.icon} width="15" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
                        <span className="flex-1">{cmd.label}</span>
                        {cmd.shortcut && (
                          <span className="text-[10px] text-text-muted font-mono">{cmd.shortcut}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="text-center text-text-muted py-8 text-[13px]">Aucun résultat</div>
              )}
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
