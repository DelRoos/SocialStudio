"use client";
// Enregistre le web component <iconify-icon> côté client (npm bundle,
// pas de dépendance CDN). Une seule fois pour toute l'app.
import "iconify-icon";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { CmdKProvider } from "./CmdK";
import { TaskBanner } from "@/components/tasks/TaskBanner";
import { BeforeUnloadGuard } from "@/components/tasks/BeforeUnloadGuard";
import { ToastContainer } from "@/components/ui/ToastContainer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <CmdKProvider>
      <div className="grid grid-cols-[240px_1fr] min-h-screen">
        <Sidebar />
        <div className="flex flex-col min-h-screen overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
      <TaskBanner />
      <BeforeUnloadGuard />
      <ToastContainer />
    </CmdKProvider>
  );
}
