"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAllProjects, initFolderSync, formatRelativeTime } from "@/lib/store/projects";
import { briefs } from "@/lib/fixtures/briefs";
import { Card, Badge, StatusPill, PageHeader, Input } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import ImportProjectDialog from "@/components/project/ImportProjectDialog";
import FolderSetupDialog from "@/components/setup/FolderSetupDialog";
import { useFolderMode } from "@/lib/store/folder-mode";
import type { Project } from "@/lib/fixtures/projects";

type SortKey = "updated" | "name" | "created";
type Tab = "active" | "archived";

const ACTIVE_STATUSES = new Set(["draft", "step1", "step2", "step3", "step4", "motion", "assets", "code", "tests", "sfx"]);

export default function DashboardPage() {
  const projects = useAllProjects();
  const active = briefs.filter((b) => ACTIVE_STATUSES.has(b.status)).length;
  const done = briefs.filter((b) => b.status === "final").length;
  const recent = [...briefs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);

  const [importOpen, setImportOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("active");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("updated");

  const folderStatus = useFolderMode((s) => s.status);
  const folderName = useFolderMode((s) => s.folderName);
  const bootstrap = useFolderMode((s) => s.bootstrap);
  useEffect(() => {
    initFolderSync();
    void bootstrap();
  }, [bootstrap]);

  const activeProjects = useMemo(() => projects.filter((p) => !p.archivedAt), [projects]);
  const archivedProjects = useMemo(() => projects.filter((p) => !!p.archivedAt), [projects]);

  const displayed = useMemo(() => {
    const source = tab === "active" ? activeProjects : archivedProjects;
    const q = query.trim().toLowerCase();
    const filtered = q
      ? source.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.brandTone?.toLowerCase().includes(q)
        )
      : source;
    return sortProjects(filtered, sort);
  }, [activeProjects, archivedProjects, tab, query, sort]);

  return (
    <div className="max-w-[1200px] mx-auto p-8">
      <PageHeader
        title="Dashboard"
        subtitle="Vue d'ensemble de tes projets et briefs en cours."
        actions={
          <>
            <FolderChip status={folderStatus} name={folderName} onClick={() => setFolderOpen(true)} />
            <Button variant="ghost" onClick={() => setImportOpen(true)}>
              <iconify-icon icon="lucide:upload" width="14"></iconify-icon>
              Importer
            </Button>
            <Link href="/projects/new">
              <Button variant="primary">
                <iconify-icon icon="lucide:folder-plus" width="14"></iconify-icon>
                Nouveau projet
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-4 gap-4 mb-7">
        <Stat label="Projets" value={activeProjects.length} icon="lucide:folders" />
        <Stat label="Briefs actifs" value={active} icon="lucide:activity" />
        <Stat label="Terminés" value={done} icon="lucide:circle-check" />
        <Stat label="Briefs" value={briefs.length} icon="lucide:file-text" />
      </div>

      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-bg-input rounded-md p-0.5">
          <TabBtn active={tab === "active"} onClick={() => setTab("active")}>
            Actifs
            <span className="ml-1 opacity-70 font-mono text-[10px]">{activeProjects.length}</span>
          </TabBtn>
          <TabBtn active={tab === "archived"} onClick={() => setTab("archived")}>
            Archivés
            <span className="ml-1 opacity-70 font-mono text-[10px]">{archivedProjects.length}</span>
          </TabBtn>
        </div>
        <div className="flex items-center gap-2 flex-1 max-w-md ml-auto">
          <div className="relative flex-1">
            <iconify-icon
              icon="lucide:search"
              width="13"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            ></iconify-icon>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par nom, description, ton…"
              className="pl-8 text-[12px]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="bg-bg-input border border-border-subtle rounded-md px-2 py-1.5 text-[11px] text-text-primary"
            title="Trier"
          >
            <option value="updated">Récent</option>
            <option value="name">Nom</option>
            <option value="created">Création</option>
          </select>
        </div>
      </div>

      {displayed.length === 0 ? (
        <Card className="text-center py-14 text-text-muted mb-8">
          {query.trim() ? (
            <div className="text-[12px]">
              Aucun projet ne correspond à <b>« {query}»</b>.
            </div>
          ) : tab === "archived" ? (
            <div className="text-[12px]">Aucun projet archivé.</div>
          ) : (
            <div className="text-[12px]">
              Aucun projet.{" "}
              <Link href="/projects/new" className="text-accent-cyan">
                Créer le premier →
              </Link>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {displayed.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-extrabold text-[16px]">Briefs récents</h2>
        <Link href="/brief/new" className="text-[12px] text-accent-cyan">
          Nouveau brief →
        </Link>
      </div>
      <Card className="p-0 overflow-hidden">
        {recent.length === 0 ? (
          <div className="p-8 text-center text-text-muted text-[12px]">
            Aucun brief pour l&apos;instant.{" "}
            <Link href="/brief/new" className="text-accent-cyan">
              En créer un →
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {recent.map((brief) => {
              const projectName = projects.find((p) => p.id === brief.projectId)?.name ?? "Projet inconnu";
              const title = brief.step1?.title ?? brief.idea?.slice(0, 60) ?? "Brief sans titre";
              const outputsCount = brief.step1?.outputs?.length ?? brief.targetPlatforms?.length ?? 0;
              return (
                <Link
                  href={`/brief/${brief.id}`}
                  key={brief.id}
                  className="grid grid-cols-[1fr_150px_120px] gap-4 items-center px-5 py-4 hover:bg-bg-hover"
                >
                  <div>
                    <div className="font-bold text-[12px] truncate">{title}</div>
                    <div className="text-[10px] text-text-muted mt-1">
                      {projectName} • {outputsCount} {outputsCount > 1 ? "sorties" : "sortie"}
                    </div>
                  </div>
                  <Status status={brief.status} />
                  <span className="text-[11px] text-text-muted text-right">{formatRelativeTime(brief.updatedAt)}</span>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      <ImportProjectDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <FolderSetupDialog open={folderOpen} onClose={() => setFolderOpen(false)} />
    </div>
  );
}

function sortProjects(list: Project[], key: SortKey): Project[] {
  const arr = [...list];
  if (key === "name") return arr.sort((a, b) => a.name.localeCompare(b.name));
  if (key === "created") return arr.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  // updated (défaut)
  return arr.sort((a, b) => (b.updatedAt ?? b.createdAt ?? "").localeCompare(a.updatedAt ?? a.createdAt ?? ""));
}

function ProjectCard({ project }: { project: Project }) {
  const isArchived = !!project.archivedAt;
  return (
    <Link href={`/projects/${project.id}`}>
      <Card hoverable className={`h-full ${isArchived ? "opacity-60" : ""}`}>
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-lg overflow-hidden flex items-center justify-center text-bg-base font-extrabold"
            style={{ background: project.color }}
          >
            {project.logoUrl ? (
              <img src={project.logoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              project.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="font-bold text-[14px] truncate">{project.name}</div>
              {isArchived && <Badge tone="neutral">archivé</Badge>}
            </div>
            <div className="text-[11px] text-text-muted line-clamp-2 mt-1">{project.description}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-border-subtle text-center">
          <Small label="Briefs" value={project.briefsCount} />
          <Small label="Actifs" value={project.activeCount} />
          <Small
            label={isArchived ? "Archivé" : "Activité"}
            value={
              isArchived
                ? formatRelativeTime(project.archivedAt!)
                : project.updatedAt
                  ? formatRelativeTime(project.updatedAt)
                  : project.lastActivity
            }
          />
        </div>
      </Card>
    </Link>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded text-[11px] font-semibold transition-colors ${
        active ? "bg-accent-cyan text-bg-base" : "text-text-secondary hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function FolderChip({ status, name, onClick }: { status: string; name: string | null; onClick: () => void }) {
  const label =
    status === "connected"
      ? name || "Dossier"
      : status === "denied"
        ? "Permission requise"
        : status === "unsupported"
          ? "Non supporté"
          : status === "reconnecting"
            ? "Reconnexion…"
            : "Configurer un dossier";
  const icon =
    status === "connected"
      ? "lucide:folder-check"
      : status === "denied"
        ? "lucide:folder-lock"
        : status === "unsupported"
          ? "lucide:folder-x"
          : status === "reconnecting"
            ? "lucide:loader-2"
            : "lucide:folder-plus";
  const tone = status === "connected" ? "success" : status === "denied" || status === "unsupported" ? "warning" : "neutral";
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-[11px] font-semibold transition-colors ${
        tone === "success"
          ? "border-success/40 bg-success/5 text-success hover:bg-success/10"
          : tone === "warning"
            ? "border-warning/40 bg-warning/5 text-warning hover:bg-warning/10"
            : "border-border-subtle bg-bg-input text-text-secondary hover:border-accent-cyan"
      }`}
      title={status === "connected" ? `Sync active : ${name}` : "Configurer un dossier de sauvegarde local"}
    >
      <iconify-icon icon={icon} width="13" class={status === "reconnecting" ? "animate-spin" : ""}></iconify-icon>
      <span className="truncate max-w-[140px]">{label}</span>
    </button>
  );
}

function Stat({ label, value, icon }: { label: string; value: string | number; icon: string }) {
  return (
    <Card className="flex items-center gap-4">
      <div className="w-10 h-10 rounded-md bg-bg-input flex items-center justify-center text-accent-cyan">
        <iconify-icon icon={icon} width="18"></iconify-icon>
      </div>
      <div>
        <div className="text-[10px] uppercase text-text-muted">{label}</div>
        <div className="font-extrabold text-xl mt-1">{value}</div>
      </div>
    </Card>
  );
}

function Small({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="font-bold text-[11px]">{value}</div>
      <div className="text-[9px] text-text-muted mt-1">{label}</div>
    </div>
  );
}

function Status({ status }: { status: (typeof briefs)[number]["status"] }) {
  if (status === "final") return <StatusPill kind="success">Prêt à poster</StatusPill>;
  if (status === "archived") return <Badge>Archivé</Badge>;
  if (status === "draft") return <Badge>Brouillon</Badge>;
  const labels: Record<string, string> = {
    step1: "Étape 1 : description",
    step2: "Étape 2 : script",
    step3: "Étape 3 : oratoire",
    step4: "Étape 4 : voix off",
    motion: "Motion design",
    assets: "Assets",
    code: "Bundle code",
    tests: "Tests",
    sfx: "Musique / SFX",
  };
  return <StatusPill kind="running">{labels[status] ?? status}</StatusPill>;
}
