"use client";
import { useEffect } from "react";
import { useTaskStore, selectRunningCount } from "@/lib/store/tasks";

export function BeforeUnloadGuard() {
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      const running = selectRunningCount(useTaskStore.getState().tasks);
      if (running > 0) {
        e.preventDefault();
        e.returnValue = `${running} tâche(s) en cours. Elles seront reprises à ta prochaine visite.`;
        return e.returnValue;
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);
  return null;
}
