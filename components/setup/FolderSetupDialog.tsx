"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Alert, Badge, Card } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useFolderMode } from "@/lib/store/folder-mode";
import { loadFromFolder, syncAllToFolder } from "@/lib/store/projects";
import { toast } from "@/lib/store/toasts";

export default function FolderSetupDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { status, folderName, error, pick, reconnect, disconnect, bootstrap } = useFolderMode();
  const [busy, setBusy] = useState<null | "picking" | "sync-out" | "sync-in">(null);

  useEffect(() => {
    if (open) void bootstrap();
  }, [open, bootstrap]);

  async function handlePick() {
    setBusy("picking");
    await pick();
    setBusy(null);
  }

  async function handleReconnect() {
    setBusy("picking");
    await reconnect();
    setBusy(null);
  }

  async function handleSyncOut() {
    setBusy("sync-out");
    try {
      const { written } = await syncAllToFolder();
      toast.success("Migration terminée", `${written} projet(s) écrit(s) dans le dossier.`);
    } catch (e) {
      toast.error("Migration impossible", e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  }

  async function handleSyncIn() {
    setBusy("sync-in");
    try {
      const { loaded } = await loadFromFolder();
      toast.success("Chargement terminé", `${loaded} projet(s) récupéré(s) depuis le dossier.`);
    } catch (e) {
      toast.error("Chargement impossible", e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  }

  async function handleDisconnect() {
    await disconnect();
    toast.info("Dossier déconnecté", "Les projets restent dans le stockage navigateur.");
  }

  return (
    <Dialog open={open} onClose={onClose} title="Dossier de sauvegarde local" size="lg">
      <div className="p-5 flex flex-col gap-4">
        <StatusBanner status={status} folderName={folderName} error={error} />

        {status === "unsupported" && (
          <Alert tone="warning" title="Navigateur non compatible">
            <div className="text-[11px] leading-relaxed">
              La File System Access API n&apos;est disponible que sur <b>Chrome, Edge, Brave, Opera, Arc</b> (desktop).
              Firefox et Safari ne la supportent pas encore. Sur ces navigateurs, tes projets restent dans le stockage
              interne du navigateur — utilise Export/Import pour les déplacer.
            </div>
          </Alert>
        )}

        {status !== "unsupported" && (
          <Card className="p-4">
            <h3 className="font-bold text-[13px] mb-2">Comment ça marche</h3>
            <ul className="text-[11px] text-text-secondary space-y-1.5 leading-relaxed m-0 pl-4">
              <li>Tu choisis un dossier sur ton disque une seule fois</li>
              <li>L&apos;app écrit tes projets dedans (JSON + fichiers séparés)</li>
              <li>Tu peux copier ce dossier, le mettre sur OneDrive/Drive, ou le push sur Git</li>
              <li>Sur un autre PC : tu récupères le dossier, tu le reconnectes à l&apos;app, tout revient</li>
            </ul>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          {(status === "unset" || status === "error") && (
            <Button variant="primary" onClick={handlePick} disabled={busy !== null}>
              <iconify-icon icon="lucide:folder-plus" width="14"></iconify-icon>
              {busy === "picking" ? "Sélection…" : "Choisir un dossier"}
            </Button>
          )}

          {status === "denied" && (
            <Button variant="primary" onClick={handleReconnect} disabled={busy !== null}>
              <iconify-icon icon="lucide:shield-check" width="14"></iconify-icon>
              Redemander la permission
            </Button>
          )}

          {status === "reconnecting" && (
            <div className="text-[11px] text-text-muted">Vérification de la permission…</div>
          )}

          {status === "connected" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="primary" onClick={handleSyncOut} disabled={busy !== null}>
                  <iconify-icon icon="lucide:upload-cloud" width="14"></iconify-icon>
                  {busy === "sync-out" ? "Écriture…" : "Écrire tous les projets dans le dossier"}
                </Button>
                <Button onClick={handleSyncIn} disabled={busy !== null}>
                  <iconify-icon icon="lucide:download-cloud" width="14"></iconify-icon>
                  {busy === "sync-in" ? "Lecture…" : "Recharger depuis le dossier"}
                </Button>
              </div>
              <Alert tone="info" title="Synchronisation automatique active">
                <div className="text-[11px]">
                  Chaque modification d&apos;un projet est écrite dans le dossier après ~500 ms.
                </div>
              </Alert>
              <Button variant="ghost" onClick={handlePick} disabled={busy !== null}>
                <iconify-icon icon="lucide:folder-cog" width="14"></iconify-icon>
                Changer de dossier
              </Button>
              <Button variant="danger" onClick={handleDisconnect} disabled={busy !== null}>
                <iconify-icon icon="lucide:unlink" width="14"></iconify-icon>
                Déconnecter (les projets restent dans le navigateur)
              </Button>
            </>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-border-subtle">
          <Button variant="ghost" onClick={onClose}>Fermer</Button>
        </div>
      </div>
    </Dialog>
  );
}

function StatusBanner({
  status,
  folderName,
  error,
}: {
  status: ReturnType<typeof useFolderMode.getState>["status"];
  folderName: string | null;
  error: string | null;
}) {
  if (status === "connected") {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-success/40 bg-success/5">
        <iconify-icon icon="lucide:folder-check" width="20" class="text-success"></iconify-icon>
        <div className="flex-1">
          <div className="font-bold text-[12px] text-success">Connecté</div>
          <div className="text-[11px] text-text-secondary font-mono">{folderName}</div>
        </div>
        <Badge tone="success">actif</Badge>
      </div>
    );
  }
  if (status === "denied") {
    return (
      <Alert tone="warning" title="Permission refusée">
        <div className="text-[11px]">
          Le dossier <span className="font-mono">{folderName}</span> est mémorisé mais le navigateur a révoqué
          la permission. Redemande-la ci-dessous pour reprendre la sync.
        </div>
      </Alert>
    );
  }
  if (status === "error") {
    return (
      <Alert tone="danger" title="Erreur">
        <div className="text-[11px]">{error || "Erreur inconnue."}</div>
      </Alert>
    );
  }
  if (status === "reconnecting") {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle bg-bg-input">
        <iconify-icon icon="lucide:loader-2" width="16" class="animate-spin text-accent-cyan"></iconify-icon>
        <div className="text-[11px]">Vérification du dossier {folderName}…</div>
      </div>
    );
  }
  return null;
}
