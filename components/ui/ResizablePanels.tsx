"use client";
import { useState, useRef, useEffect, ReactNode } from "react";
import { clsx } from "clsx";

interface PanelDef {
  id: string;
  defaultSize: number; // percentage
  minSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
}

interface ResizablePanelsProps {
  direction?: "horizontal" | "vertical";
  panels: PanelDef[];
  children: ReactNode[];
  className?: string;
  storageKey?: string; // save sizes to localStorage
}

export function ResizablePanels({ direction = "horizontal", panels, children, className, storageKey }: ResizablePanelsProps) {
  const [sizes, setSizes] = useState<number[]>(() => {
    if (typeof window !== "undefined" && storageKey) {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return panels.map((p) => p.defaultSize);
  });
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ index: number; startPos: number; startSizes: number[] } | null>(null);

  useEffect(() => {
    if (storageKey && typeof window !== "undefined") {
      localStorage.setItem(storageKey, JSON.stringify(sizes));
    }
  }, [sizes, storageKey]);

  const startDrag = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    const isH = direction === "horizontal";
    draggingRef.current = { index, startPos: isH ? e.clientX : e.clientY, startSizes: [...sizes] };
    document.body.style.cursor = isH ? "col-resize" : "row-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const { index, startPos, startSizes } = draggingRef.current;
      const isH = direction === "horizontal";
      const rect = containerRef.current.getBoundingClientRect();
      const total = isH ? rect.width : rect.height;
      const cur = isH ? e.clientX : e.clientY;
      const deltaPct = ((cur - startPos) / total) * 100;
      const next = [...startSizes];
      const minA = panels[index].minSize || 8;
      const minB = panels[index + 1].minSize || 8;
      next[index] = Math.max(minA, startSizes[index] + deltaPct);
      next[index + 1] = Math.max(minB, startSizes[index + 1] - deltaPct);
      // Ensure sum equals 100
      const sum = next.reduce((a, b) => a + b, 0);
      if (sum > 100) {
        const ratio = 100 / sum;
        for (let i = 0; i < next.length; i++) next[i] *= ratio;
      }
      setSizes(next);
    };
    const up = () => {
      draggingRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [direction, panels]);

  const toggleCollapse = (index: number) => {
    const next = new Set(collapsed);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setCollapsed(next);
  };

  const gridTemplate = sizes
    .map((s, i) => (collapsed.has(i) ? "40px" : `${s}fr`))
    .join(" 4px ");

  return (
    <div
      ref={containerRef}
      className={clsx(direction === "horizontal" ? "grid overflow-hidden" : "flex flex-col", className)}
      style={{ gridTemplateColumns: direction === "horizontal" ? gridTemplate : undefined }}
    >
      {children.map((child, i) => (
        <div key={panels[i].id} className="contents">
          <div className={clsx("overflow-hidden relative min-h-0 h-full", collapsed.has(i) && "flex items-start justify-center bg-bg-elevated border-l border-border-subtle")}>
            {collapsed.has(i) ? (
              <button
                onClick={() => toggleCollapse(i)}
                className="w-full py-3 text-text-muted hover:text-accent-cyan hover:bg-bg-hover transition-colors flex flex-col items-center gap-1"
                title="Déplier"
              >
                <iconify-icon icon={i === 0 ? "lucide:panel-left-open" : i === panels.length - 1 ? "lucide:panel-right-open" : "lucide:chevron-right"} width="16"></iconify-icon>
                <span className="text-[9px] font-mono rotate-90 mt-2 origin-center whitespace-nowrap block">{panels[i].id}</span>
              </button>
            ) : (
              <>
                {panels[i].collapsible && (
                  <button
                    onClick={() => toggleCollapse(i)}
                    className="absolute top-2 right-2 z-30 w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
                    title="Réduire ce panneau"
                  >
                    <iconify-icon icon={i === 0 ? "lucide:panel-left-close" : "lucide:panel-right-close"} width="12"></iconify-icon>
                  </button>
                )}
                {child}
              </>
            )}
          </div>
          {i < children.length - 1 && (
            <div
              onMouseDown={(e) => startDrag(i, e)}
              className="cursor-col-resize bg-border-subtle hover:bg-accent-cyan/50 active:bg-accent-cyan transition-colors relative group"
              title="Glisser pour redimensionner"
            >
              <div className="absolute inset-y-0 -left-1 -right-1 z-20" />
              <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-1 h-8 rounded-full bg-border-strong group-hover:bg-accent-cyan opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
