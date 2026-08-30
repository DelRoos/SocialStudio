"use client";
import { ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";

export function Dialog({
  open,
  onClose,
  children,
  title,
  size = "md",
  fullscreen = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  size?: "sm" | "md" | "lg" | "xl";
  fullscreen?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const sizeCls = fullscreen
    ? "w-[96vw] h-[95vh]"
    : {
        sm: "w-[420px]",
        md: "w-[560px]",
        lg: "w-[800px]",
        xl: "w-[1100px]",
      }[size];

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" onMouseDown={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      {/* Dialog card */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className={`relative bg-bg-elevated border border-border-strong rounded-2xl shadow-2xl overflow-hidden max-h-[95vh] flex flex-col ${sizeCls}`}
      >
        {title && (
          <div className="px-5 py-3 border-b border-border-subtle flex items-center gap-2 flex-shrink-0">
            <h3 className="m-0 text-[14px] font-bold flex-1">{title}</h3>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-md hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            >
              <iconify-icon icon="lucide:x" width="14"></iconify-icon>
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
}
