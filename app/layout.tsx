import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { PwaRegistration } from "@/components/pwa/PwaRegistration";
import FolderGate from "@/components/setup/FolderGate";

export const metadata: Metadata = {
  title: "SocialStudio",
  description: "Studio de contenu social piloté par agents IA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-theme="dark" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <PwaRegistration />
        <FolderGate>
          <AppShell>{children}</AppShell>
        </FolderGate>
      </body>
    </html>
  );
}
