"use client";
import { useState, useEffect, useMemo } from "react";
import { useTaskStore, startTaskSimulation, selectRunning, Task } from "@/lib/store/tasks";
import { clsx } from "clsx";
import Link from "next/link";

export function TaskBanner() {
  const [mounted, setMounted] = useState(false);
  const tasks = useTaskStore((s) => s.tasks);
  const clearDone = useTaskStore((s) => s.clearDone);
  const running = useMemo(() => selectRunning(tasks), [tasks]);
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);

  // Client-only hydration (avoid SSR mismatch with persisted store)
  useEffect(() => {
    useTaskStore.persist.rehydrate();
    setMounted(true);
    startTaskSimulation();
    const paused = useTaskStore.getState().tasks.filter((t) => t.status === "paused");
    if (paused.length > 0) {
      console.log(`SocialStudio: ${paused.length} task(s) reprises depuis la session précédente`);
    }
  }, []);

  if (!mounted) return null;
  if (running.length === 0) return null;
  // Hide floating banner on brief pages (tasks are now shown inline in chat)
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/brief/")) return null;
  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className="fixed bottom-4 right-4 z-[60] w-12 h-12 rounded-full bg-accent-cyan text-bg-base shadow-xl border-2 border-bg-elevated flex items-center justify-center hover:bg-accent-cyan-hover transition-all animate-pulse"
        title={`${running.length} tâche(s) en cours`}
      >
        <iconify-icon icon="lucide:loader" width="18"></iconify-icon>
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center px-1">
          {running.length}
        </span>
      </button>
    );
  }
  return (
    <div className="fixed bottom-4 right-4 z-[60] w-[380px] bg-bg-elevated border border-border-strong rounded-lg shadow-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border-subtle bg-bg-input">
        <iconify-icon icon="lucide:loader" width="14" style={{ color: "var(--c-accent-cyan)" }} class="animate-spin"></iconify-icon>
        <div className="flex-1 text-[12px] font-semibold">
          {running.length} tâche{running.length > 1 ? "s" : ""} en cours
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
          title={expanded ? "Réduire" : "Déplier"}
        >
          <iconify-icon icon={expanded ? "lucide:chevron-down" : "lucide:chevron-up"} width="12"></iconify-icon>
        </button>
        <button
          onClick={() => setMinimized(true)}
          className="w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
          title="Minimiser"
        >
          <iconify-icon icon="lucide:minimize-2" width="12"></iconify-icon>
        </button>
      </div>

      {/* Task list */}
      <div className={clsx("overflow-y-auto", expanded ? "max-h-[400px]" : "max-h-[240px]")}>
        {running.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border-subtle px-3 py-2 bg-bg-input/60 flex items-center justify-between">
        <span className="text-[10px] text-text-muted">
          <iconify-icon icon="lucide:shield" width="10"></iconify-icon> Sauvegardé localement · reprend si tu fermes
        </span>
        <button
          onClick={clearDone}
          className="text-[11px] text-text-muted hover:text-text-primary"
        >
          Nettoyer terminées
        </button>
      </div>
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  const { pauseTask, resumeTask, removeTask } = useTaskStore();
  return (
    <div className="p-3 border-b border-border-subtle last:border-none">
      <div className="flex items-start gap-2 mb-2">
        <iconify-icon icon={kindIcon(task.kind)} width="14" style={{ color: kindColor(task.kind) }} class="mt-0.5"></iconify-icon>
        <div className="flex-1 min-w-0">
          <Link href={`/brief/${task.briefId}`} className="text-[12px] font-semibold hover:text-accent-cyan transition-colors line-clamp-1">
            {task.label}
          </Link>
          <div className="text-[10px] text-text-muted font-mono">
            {task.briefTitle || task.briefId} · {task.agent}
          </div>
        </div>
        <div className="flex gap-0.5">
          {task.status === "running" && task.canPause && (
            <button
              onClick={() => pauseTask(task.id)}
              className="w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              title="Mettre en pause"
            >
              <iconify-icon icon="lucide:pause" width="11"></iconify-icon>
            </button>
          )}
          {task.status === "paused" && (
            <button
              onClick={() => resumeTask(task.id)}
              className="w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              title="Reprendre"
            >
              <iconify-icon icon="lucide:play" width="11"></iconify-icon>
            </button>
          )}
          <button
            onClick={() => removeTask(task.id)}
            className="w-6 h-6 rounded hover:bg-bg-hover flex items-center justify-center text-text-muted hover:text-danger transition-colors"
            title="Annuler"
          >
            <iconify-icon icon="lucide:x" width="11"></iconify-icon>
          </button>
        </div>
      </div>
      <div className="h-1 rounded-full bg-bg-input overflow-hidden">
        <div
          className={clsx(
            "h-full rounded-full transition-all duration-500",
            task.status === "paused" ? "bg-warning" : task.status === "failed" ? "bg-danger" : "bg-gradient-to-r from-accent-cyan to-accent-orange"
          )}
          style={{ width: `${task.progress}%` }}
        />
      </div>
      <div className="flex items-center justify-between mt-1.5 text-[10px] text-text-muted">
        <span>
          {task.status === "running" && <>en cours · {task.progress.toFixed(0)}%</>}
          {task.status === "paused" && <>⏸ en pause à {task.progress.toFixed(0)}%</>}
          {task.status === "queued" && <>en file d'attente</>}
          {task.status === "failed" && <>❌ échec</>}
        </span>
        {task.eta && <span className="font-mono">ETA {task.eta}</span>}
      </div>
    </div>
  );
}

function kindIcon(k: string) {
  return {
    script: "lucide:pen-tool",
    "voice-tts": "lucide:mic",
    whisper: "lucide:audio-lines",
    motion: "lucide:film",
    render: "lucide:play-circle",
    audit: "lucide:shield-check",
    package: "lucide:package",
    scout: "lucide:sparkles",
  }[k] || "lucide:cog";
}
function kindColor(k: string) {
  return {
    script: "var(--c-accent-cyan)",
    "voice-tts": "var(--c-accent-orange)",
    whisper: "var(--c-info)",
    motion: "#8B5CF6",
    render: "var(--c-warning)",
    audit: "var(--c-success)",
    package: "var(--c-info)",
    scout: "var(--c-accent-cyan)",
  }[k] || "var(--c-text-muted)";
}
