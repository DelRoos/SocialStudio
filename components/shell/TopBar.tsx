"use client";
import { useCmdK } from "./CmdK";

export function TopBar() {
  const { open } = useCmdK();
  const toggleTheme = () => {
    const cur = document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border-subtle bg-bg-base/80 backdrop-blur-md flex items-center px-6 gap-3">
      <button
        onClick={open}
        className="flex-1 max-w-md flex items-center gap-2 h-9 px-3 rounded-md bg-bg-input border border-border-subtle text-text-muted hover:border-border-strong transition-colors"
      >
        <iconify-icon icon="lucide:search" width="15"></iconify-icon>
        <span className="text-[13px] flex-1 text-left">Rechercher un projet, brief, asset…</span>
        <kbd className="bg-bg-elevated border border-border-subtle rounded-sm px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </button>

      <div className="flex items-center gap-1 ml-auto">
        <button
          className="w-8 h-8 rounded-md flex items-center justify-center text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
          title="Notifications"
        >
          <iconify-icon icon="lucide:bell" width="16"></iconify-icon>
        </button>
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-md flex items-center justify-center text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
          title="Thème"
        >
          <iconify-icon icon="lucide:sun-moon" width="16"></iconify-icon>
        </button>
        <div className="w-8 h-8 ml-2 rounded-full bg-gradient-to-br from-accent-cyan to-accent-orange border-2 border-bg-elevated flex items-center justify-center text-bg-base font-bold text-[12px]">
          RD
        </div>
      </div>
    </header>
  );
}
