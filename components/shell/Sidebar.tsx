"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { useAllProjects } from "@/lib/store/projects";

const navGroups = [
  {
    title: "Espace",
    items: [
      { href: "/", label: "Dashboard", icon: "lucide:layout-dashboard" },
      { href: "/media", label: "Media library", icon: "lucide:image" },
      { href: "/scout", label: "Asset scout", icon: "lucide:sparkles" },
      { href: "/diagnostics/local", label: "Faisabilité locale", icon: "lucide:monitor-check" },
    ],
  },
];

const settingsItems = [
  { href: "/settings/api-keys", label: "Clés API & modèle", icon: "lucide:key" },
  { href: "/settings/generation", label: "Génération", icon: "lucide:sparkles" },
];

export function Sidebar() {
  const pathname = usePathname();
  const projects = useAllProjects();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className="sticky top-0 h-screen overflow-y-auto bg-[#08080A] border-r border-border-subtle py-5 px-4 flex flex-col gap-5">
      {/* Brand */}
      <Link href="/" className="flex items-center gap-2 pb-4 border-b border-border-subtle">
        <div className="w-7 h-7 rounded-md bg-gradient-to-br from-accent-cyan to-accent-orange flex items-center justify-center text-bg-base font-extrabold text-sm">
          S
        </div>
        <div className="font-bold text-[15px] tracking-tight">SocialStudio</div>
        <span className="ml-auto text-[10px] text-text-muted bg-bg-input px-1.5 py-0.5 rounded font-mono">v0.1</span>
      </Link>

      {navGroups.map((group) => (
        <div key={group.title}>
          <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-2 px-2">
            {group.title}
          </div>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <SidebarLink
                key={item.href}
                {...item}
                active={isActive(item.href)}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Projets */}
      <div>
        <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-2 px-2 flex items-center justify-between">
          <span>Projets</span>
          <Link href="/projects/new" className="text-text-muted hover:text-accent-cyan transition-colors" title="Nouveau projet">
            <iconify-icon icon="lucide:plus" width="12"></iconify-icon>
          </Link>
        </div>
        <div className="flex flex-col gap-0.5">
          {projects.map((p) => (
            <SidebarLink
              key={p.id}
              href={`/projects/${p.id}`}
              label={p.name}
              icon="lucide:folder"
              active={pathname.startsWith(`/projects/${p.id}`)}
              color={p.color}
            />
          ))}
        </div>
      </div>

      {/* Settings */}
      <div className="mt-auto">
        <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-2 px-2">
          Réglages
        </div>
        <div className="flex flex-col gap-0.5">
          {settingsItems.map((item) => (
            <SidebarLink key={item.href} {...item} active={isActive(item.href)} />
          ))}
        </div>
      </div>
    </aside>
  );
}

function SidebarLink({
  href,
  label,
  icon,
  active,
  color,
}: {
  href: string;
  label: string;
  icon: string;
  active?: boolean;
  color?: string;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] font-medium transition-colors",
        active
          ? "bg-[rgba(0,217,255,0.15)] text-accent-cyan"
          : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
      )}
    >
      {color ? (
        <span
          className="w-3 h-3 rounded"
          style={{ background: color }}
          aria-hidden
        />
      ) : (
        <iconify-icon icon={icon} width="15"></iconify-icon>
      )}
      <span className="truncate">{label}</span>
    </Link>
  );
}
