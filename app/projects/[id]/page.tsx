"use client";
import { use, useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import {
  useDeleteProject,
  useProject,
  isUserProject,
  exportProject,
  flushProjectDeletion,
  flushProjectSync,
  formatRelativeTime,
  useDuplicateProject,
  useArchiveProject,
  useRestoreProject,
} from "@/lib/store/projects";
import { useFolderMode } from "@/lib/store/folder-mode";
import { useBriefsByProject, useDeleteBrief, isUserBrief } from "@/lib/store/briefs";
import type { Brief } from "@/lib/fixtures/briefs";
import { getPlatformDef } from "@/lib/fixtures/social-platforms";
import { PageHeader, Card, Badge, StatusPill, Alert } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "@/lib/store/toasts";

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const project = useProject(id);
  const remove = useDeleteProject();
  const duplicate = useDuplicateProject();
  const archive = useArchiveProject();
  const restore = useRestoreProject();
  const folderStatus = useFolderMode((s) => s.status);
  const folderName = useFolderMode((s) => s.folderName);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!project && !deleting) notFound();
  if (!project) return null;

  const projectName = project.name;
  const isUser = isUserProject(id);
  const isArchived = !!project.archivedAt;
  const projectBriefs = useBriefsByProject(id);
  const folderConnected = folderStatus === "connected" && folderName !== null && folderName !== "(navigateur seul)";

  async function deleteNow() {
    setDeleting(true);
    setConfirmOpen(false);
    const loadingId = toast.loading(
      "Suppression…",
      folderConnected ? `Retrait des fichiers de ${folderName}` : "Retrait du stockage local"
    );
    try {
      await flushProjectDeletion(id, projectName);
      router.push("/");
      remove(id);
      toast.dismiss(loadingId);
      toast.success("Projet supprimé", `${projectName}${folderConnected ? ` — retiré de ${folderName}` : ""}`);
    } catch (e) {
      toast.dismiss(loadingId);
      toast.error("Suppression échouée", e instanceof Error ? e.message : String(e));
      setDeleting(false);
    }
  }

  async function doDuplicate() {
    const newId = duplicate(id);
    if (!newId) return toast.error("Duplication impossible", "Projet introuvable.");
    try {
      await flushProjectSync(newId, "project-created");
      toast.success("Projet dupliqué", `${projectName} (copie) — créé`);
      router.push(`/projects/${newId}`);
    } catch (e) {
      toast.error("Écriture échouée", e instanceof Error ? e.message : String(e));
    }
  }

  async function doArchive() {
    archive(id);
    try {
      await flushProjectSync(id, "project-archived");
      toast.success("Projet archivé", `${projectName} — retiré des projets actifs`);
    } catch (e) {
      toast.error("Écriture échouée", e instanceof Error ? e.message : String(e));
    }
  }

  async function doRestore() {
    restore(id);
    try {
      await flushProjectSync(id, "project-restored");
      toast.success("Projet restauré", `${projectName} — de nouveau actif`);
    } catch (e) {
      toast.error("Écriture échouée", e instanceof Error ? e.message : String(e));
    }
  }

  function doExport() {
    try {
      exportProject(id);
      toast.success("Projet exporté", `${id}.socialstudio.json téléchargé.`);
    } catch (e) {
      toast.error("Export impossible", e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto p-8">
      <PageHeader
        title={project.name}
        subtitle={project.description}
        actions={
          <>
            <Button variant="ghost" onClick={doExport}>
              <iconify-icon icon="lucide:download" width="14"></iconify-icon>
              Exporter
            </Button>
            {isUser && !isArchived && (
              <Button variant="ghost" onClick={() => void doDuplicate()}>
                <iconify-icon icon="lucide:copy" width="14"></iconify-icon>
                Dupliquer
              </Button>
            )}
            {!isArchived && (
              <>
                <Link href={`/projects/${id}/edit`}>
                  <Button>
                    <iconify-icon icon="lucide:pencil" width="14"></iconify-icon>
                    Modifier
                  </Button>
                </Link>
                <Link href={`/brief/new?project=${id}`}>
                  <Button variant="primary">
                    <iconify-icon icon="lucide:plus" width="14"></iconify-icon>
                    Nouveau brief
                  </Button>
                </Link>
              </>
            )}
            {isArchived && (
              <Button variant="primary" onClick={() => void doRestore()}>
                <iconify-icon icon="lucide:archive-restore" width="14"></iconify-icon>
                Restaurer
              </Button>
            )}
            {isUser && !isArchived && (
              <Button variant="ghost" onClick={() => void doArchive()} title="Archiver le projet">
                <iconify-icon icon="lucide:archive" width="14"></iconify-icon>
              </Button>
            )}
            {isUser && (
              <Button variant="danger" onClick={() => setConfirmOpen(true)} title="Supprimer définitivement">
                <iconify-icon icon="lucide:trash-2" width="14"></iconify-icon>
              </Button>
            )}
          </>
        }
      />

      {isArchived && (
        <div className="mb-5">
          <Alert tone="warning" title="Projet archivé">
            <div className="text-[11px]">
              Ce projet est archivé depuis {formatRelativeTime(project.archivedAt!)}. Il n&apos;apparaît plus
              dans la liste des projets actifs.
            </div>
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-[1fr_320px] gap-5">
        <div className="space-y-5 min-w-0">
          <ProfileCard project={project} />
          <BriefsSection projectId={id} briefs={projectBriefs} />
        </div>
        <aside className="space-y-4">
          <MetaCard project={project} />
          <NetworksCard socials={project.socialPlatforms ?? []} />
        </aside>
      </div>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Supprimer le projet" size="sm">
        <div className="p-5">
          <p className="text-[12px] text-text-secondary">
            Supprimer définitivement <b>{project.name}</b> de cette bibliothèque ?{" "}
            {folderConnected && <>Les fichiers dans <span className="font-mono">{folderName}</span> seront aussi effacés.</>}
          </p>
          <p className="text-[11px] text-text-muted mt-2">
            Pour un retrait réversible, utilise plutôt <b>Archiver</b>.
          </p>
          <div className="flex justify-end gap-2 mt-5">
            <Button onClick={() => setConfirmOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={() => void deleteNow()}>
              Supprimer définitivement
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

// ═══════════════════════════════════════════ Sections

function ProfileCard({ project }: { project: NonNullable<ReturnType<typeof useProject>> }) {
  return (
    <Card>
      <div className="flex items-center gap-4">
        <div
          className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center font-extrabold text-xl text-bg-base"
          style={{ background: project.color }}
        >
          {project.logoUrl ? (
            <img src={project.logoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            project.name.slice(0, 2)
          )}
        </div>
        <div>
          <div className="text-[10px] uppercase text-text-muted">Profil de marque</div>
          <h2 className="font-extrabold mt-1">{project.name}</h2>
          <p className="text-[11px] text-text-secondary mt-1">{project.brandTone || "Ton non défini"}</p>
        </div>
      </div>
      {project.parsedDescription?.pitch && (
        <p className="text-[12px] leading-6 text-text-secondary mt-5 pt-4 border-t border-border-subtle">
          {project.parsedDescription.pitch}
        </p>
      )}
    </Card>
  );
}

function BriefsSection({
  projectId,
  briefs,
}: {
  projectId: string;
  briefs: Brief[];
}) {
  const deleteBrief = useDeleteBrief();

  function handleDelete(e: React.MouseEvent, brief: Brief) {
    e.preventDefault();
    e.stopPropagation();
    const title = brief.step1?.title ?? brief.idea?.slice(0, 60) ?? "Brief sans titre";
    if (!confirm(`Supprimer définitivement « ${title} » ?`)) return;
    deleteBrief(brief.id);
    toast.success("Brief supprimé", title);
  }

  return (
    <div>
      <h2 className="font-extrabold text-[15px] mb-3">Créations du projet</h2>
      {briefs.length ? (
        <div className="space-y-2">
          {briefs.map((brief) => {
            const title = brief.step1?.title ?? brief.idea?.slice(0, 60) ?? "Brief sans titre";
            const outputsCount = brief.step1?.outputs?.length ?? brief.targetPlatforms?.length ?? 0;
            const canDelete = isUserBrief(brief.id);
            return (
              <Link href={`/brief/${brief.id}`} key={brief.id}>
                <Card hoverable className="flex items-center gap-4 p-4">
                  <div className="w-9 h-9 rounded bg-bg-input flex items-center justify-center">
                    <iconify-icon icon="lucide:file-text" width="15"></iconify-icon>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[12px] truncate">{title}</div>
                    <div className="text-[10px] text-text-muted mt-1">
                      {outputsCount} {outputsCount > 1 ? "sorties" : "sortie"}
                      {brief.targetPlatforms?.length ? ` · ${brief.targetPlatforms.join(", ")}` : ""}
                    </div>
                  </div>
                  {brief.status === "final" ? (
                    <StatusPill kind="success">Prêt</StatusPill>
                  ) : brief.status === "draft" ? (
                    <Badge>Brouillon</Badge>
                  ) : brief.status === "archived" ? (
                    <Badge>Archivé</Badge>
                  ) : (
                    <StatusPill kind="warning">{stepLabel(brief.status)}</StatusPill>
                  )}
                  {canDelete && (
                    <button
                      onClick={(e) => handleDelete(e, brief)}
                      className="w-8 h-8 rounded flex items-center justify-center text-text-muted hover:text-danger hover:bg-danger/10 transition-colors flex-shrink-0"
                      title="Supprimer ce brief"
                    >
                      <iconify-icon icon="lucide:trash-2" width="14"></iconify-icon>
                    </button>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card className="text-center py-10 text-text-muted text-[12px]">
          Aucune création pour l&apos;instant.{" "}
          <Link href={`/brief/new?project=${projectId}`} className="text-accent-cyan">
            Créer un brief →
          </Link>
        </Card>
      )}
    </div>
  );
}

function MetaCard({ project }: { project: NonNullable<ReturnType<typeof useProject>> }) {
  const isArchived = !!project.archivedAt;
  return (
    <Card>
      <h3 className="font-bold text-[12px] mb-3">Activité</h3>
      <div className="space-y-3">
        <Row label="Briefs" value={project.briefsCount} />
        <Row label="Actifs" value={project.activeCount} />
        <Row
          label="Dernière activité"
          value={project.updatedAt ? formatRelativeTime(project.updatedAt) : project.lastActivity}
        />
        {project.createdAt && <Row label="Créé" value={formatRelativeTime(project.createdAt)} />}
        <Row label="Assets" value={project.assets?.length || 0} />
        {isArchived && <Row label="Archivé" value={formatRelativeTime(project.archivedAt!)} />}
      </div>
    </Card>
  );
}

function NetworksCard({ socials }: { socials: NonNullable<ReturnType<typeof useProject>>["socialPlatforms"] }) {
  const list = socials ?? [];
  return (
    <Card>
      <h3 className="font-bold text-[12px] mb-3">Réseaux</h3>
      {list.length ? (
        <div className="flex flex-col gap-1.5">
          {list.map((p) => {
            const def = getPlatformDef(p.id);
            return (
              <div
                key={p.id}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-bg-input border border-border-subtle"
              >
                {def && (
                  <iconify-icon
                    icon={def.icon}
                    width="16"
                    style={{ color: def.color }}
                    class="flex-shrink-0"
                  ></iconify-icon>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-semibold truncate">{def?.name ?? p.id}</div>
                  {p.handle && (
                    <div className="text-[10px] font-mono text-text-muted truncate">{p.handle}</div>
                  )}
                </div>
                {p.isPrimary && (
                  <iconify-icon
                    icon="lucide:star"
                    width="12"
                    class="text-accent-cyan flex-shrink-0"
                    title="Canal prioritaire"
                  ></iconify-icon>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <span className="text-[10px] text-text-muted">Aucun réseau configuré</span>
      )}
    </Card>
  );
}

function stepLabel(status: string): string {
  const labels: Record<string, string> = {
    step1: "Étape 1", step2: "Étape 2", step3: "Étape 3", step4: "Étape 4",
    motion: "Motion", assets: "Assets", code: "Code", tests: "Tests", sfx: "SFX",
  };
  return labels[status] ?? status;
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between text-[11px]">
      <span className="text-text-muted">{label}</span>
      <b>{value}</b>
    </div>
  );
}
