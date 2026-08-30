"use client";
import { useEffect, useState } from "react";
import { useToastStore, Toast } from "@/lib/store/toasts";
import { clsx } from "clsx";

export function ToastContainer() {
  const [mounted, setMounted] = useState(false);
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none" style={{ maxWidth: 400 }}>
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const conf = {
    success: { icon: "lucide:check-circle-2", color: "var(--c-success)", bg: "bg-success/10", border: "border-success/40" },
    error: { icon: "lucide:x-circle", color: "var(--c-danger)", bg: "bg-danger/10", border: "border-danger/40" },
    info: { icon: "lucide:info", color: "var(--c-info)", bg: "bg-info/10", border: "border-info/40" },
    warning: { icon: "lucide:alert-triangle", color: "var(--c-warning)", bg: "bg-warning/10", border: "border-warning/40" },
    loading: { icon: "lucide:loader-2", color: "var(--c-accent-cyan)", bg: "bg-accent-cyan/10", border: "border-accent-cyan/40" },
  }[toast.kind];

  return (
    <div
      className={clsx(
        "pointer-events-auto flex items-start gap-3 rounded-lg border bg-bg-elevated shadow-xl backdrop-blur-md p-3 min-w-[300px] animate-in slide-in-from-right-4 fade-in",
        conf.bg, conf.border
      )}
      style={{ animation: "slideInRight 0.25s ease-out" }}
    >
      <iconify-icon
        icon={toast.icon || conf.icon}
        width="20"
        style={{ color: conf.color, marginTop: 1 }}
        class={toast.kind === "loading" ? "animate-spin" : ""}
      ></iconify-icon>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-semibold text-text-primary">{toast.title}</div>
        {toast.description && (
          <div className="text-[12px] text-text-secondary mt-0.5 leading-5">{toast.description}</div>
        )}
        {toast.actions && toast.actions.length > 0 && (
          <div className="flex gap-2 mt-2">
            {toast.actions.map((a, i) => (
              <button
                key={i}
                onClick={() => {
                  a.onClick();
                  onDismiss();
                }}
                className="text-[11px] px-2 py-1 rounded bg-bg-input hover:bg-bg-hover border border-border-strong text-text-primary font-semibold flex items-center gap-1"
              >
                {a.icon && <iconify-icon icon={a.icon} width="11"></iconify-icon>}
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="w-6 h-6 -m-1 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary flex-shrink-0"
      >
        <iconify-icon icon="lucide:x" width="14"></iconify-icon>
      </button>
      <style jsx>{`
        @keyframes slideInRight {
          from { transform: translateX(20px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
