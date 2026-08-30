"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const tabs = [
  { href: "/settings/api-keys", label: "Clés API & modèle", icon: "lucide:key-round" },
  { href: "/settings/generation", label: "Génération", icon: "lucide:sparkles" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="grid grid-cols-[220px_1fr] h-[calc(100vh-3.5rem)] overflow-hidden">
      <aside className="border-r border-border-subtle bg-[#08080A] p-4 flex flex-col gap-3 overflow-y-auto">
        <div>
          <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-2 px-2">
            Réglages
          </div>
          <div className="flex flex-col gap-0.5">
            {tabs.map((tab) => {
              const active = pathname === tab.href || pathname.startsWith(tab.href + "/");
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={clsx(
                    "flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] font-medium transition-colors",
                    active
                      ? "bg-[rgba(0,217,255,0.15)] text-accent-cyan"
                      : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                  )}
                >
                  <iconify-icon icon={tab.icon} width="15"></iconify-icon>
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      </aside>
      <div className="h-full overflow-hidden">{children}</div>
    </div>
  );
}
