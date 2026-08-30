"use client";

import { useEffect } from "react";
import { Alert, Card } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useFolderMode } from "@/lib/store/folder-mode";
import { initFolderSync } from "@/lib/store/projects";

// Gate obligatoire : au premier lancement, aucun accès à l'app tant que le
// user n'a pas choisi un dossier de sauvegarde. Le seul contournement est
// pour les navigateurs qui ne supportent pas la File System Access API
// (Firefox, Safari) — ils voient un écran explicatif + bouton "Continuer".

export default function FolderGate({ children }: { children: React.ReactNode }) {
  const status = useFolderMode((s) => s.status);
  const bootstrapped = useFolderMode((s) => s.bootstrapped);
  const folderName = useFolderMode((s) => s.folderName);
  const error = useFolderMode((s) => s.error);
  const bootstrap = useFolderMode((s) => s.bootstrap);
  const pick = useFolderMode((s) => s.pick);
  const reconnect = useFolderMode((s) => s.reconnect);
  const setBrowserFallback = useFolderMode.setState;

  useEffect(() => {
    // On enregistre la sync AVANT le bootstrap pour capturer le callback.
    initFolderSync();
    void bootstrap();
  }, [bootstrap]);

  // Tant que le bootstrap n'a pas tourné, on ne rend rien (évite un flash).
  if (!bootstrapped) {
    return <BootLoader />;
  }

  // Navigateur compatible et dossier connecté → app normale.
  if (status === "connected") {
    return <>{children}</>;
  }

  // Navigateur non compatible → écran explicatif + bypass.
  if (status === "unsupported") {
    return (
      <FullScreen>
        <Card className="p-6 max-w-lg">
          <div className="flex items-center gap-3 mb-4">
            <iconify-icon icon="lucide:folder-x" width="32" class="text-warning"></iconify-icon>
            <h1 className="font-extrabold text-[18px] m-0">Navigateur non compatible</h1>
          </div>
          <p className="text-[12px] text-text-secondary leading-relaxed m-0 mb-4">
            SocialStudio utilise la <b>File System Access API</b> pour sauvegarder tes projets dans un dossier
            local que tu contrôles. Cette API n&apos;est pas disponible sur ton navigateur actuel.
          </p>
          <div className="p-3 rounded bg-bg-input mb-4">
            <div className="text-[11px] font-bold uppercase text-text-muted mb-1">Navigateurs supportés</div>
            <div className="text-[12px]">Chrome · Edge · Brave · Opera · Arc (desktop)</div>
          </div>
          <p className="text-[11px] text-text-muted leading-relaxed m-0 mb-5">
            Tu peux continuer sans sauvegarde en dossier : tes projets seront stockés uniquement dans le
            navigateur (invisible sur ton disque). Utilise Export/Import pour les déplacer manuellement.
          </p>
          <Button
            variant="ghost"
            onClick={() =>
              setBrowserFallback({
                status: "connected", // on force pour débloquer
                folderName: "(navigateur seul)",
              })
            }
          >
            <iconify-icon icon="lucide:arrow-right" width="14"></iconify-icon>
            Continuer sans dossier local
          </Button>
        </Card>
      </FullScreen>
    );
  }

  // Cas denied : handle existant mais permission révoquée.
  if (status === "denied") {
    return (
      <FullScreen>
        <Card className="p-6 max-w-lg">
          <div className="flex items-center gap-3 mb-4">
            <iconify-icon icon="lucide:folder-lock" width="32" class="text-warning"></iconify-icon>
            <h1 className="font-extrabold text-[18px] m-0">Permission requise</h1>
          </div>
          <p className="text-[12px] text-text-secondary leading-relaxed m-0 mb-3">
            Le dossier <span className="font-mono text-text-primary">{folderName}</span> est mémorisé mais
            ton navigateur a révoqué l&apos;accès. Redemande la permission pour reprendre.
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => void reconnect()}>
              <iconify-icon icon="lucide:shield-check" width="14"></iconify-icon>
              Redemander la permission
            </Button>
            <Button variant="ghost" onClick={() => void pick()}>
              <iconify-icon icon="lucide:folder-cog" width="14"></iconify-icon>
              Choisir un autre dossier
            </Button>
          </div>
        </Card>
      </FullScreen>
    );
  }

  // Cas reconnecting : loader court.
  if (status === "reconnecting") {
    return (
      <FullScreen>
        <Card className="p-6 max-w-md flex items-center gap-3">
          <iconify-icon icon="lucide:loader-2" width="20" class="animate-spin text-accent-cyan"></iconify-icon>
          <div>
            <div className="font-bold text-[13px]">Reconnexion au dossier…</div>
            <div className="text-[11px] text-text-muted font-mono">{folderName}</div>
          </div>
        </Card>
      </FullScreen>
    );
  }

  // Cas unset ou error : setup obligatoire.
  return (
    <FullScreen>
      <Card className="p-6 max-w-lg">
        <div className="flex items-center gap-3 mb-4">
          <iconify-icon icon="lucide:folder-plus" width="32" class="text-accent-cyan"></iconify-icon>
          <h1 className="font-extrabold text-[18px] m-0">Bienvenue dans SocialStudio</h1>
        </div>
        <p className="text-[12px] text-text-secondary leading-relaxed m-0 mb-4">
          Avant de commencer, choisis un dossier sur ton disque où l&apos;app sauvegardera tes projets.
        </p>

        <div className="p-4 rounded-lg bg-bg-input border border-border-subtle mb-5">
          <h3 className="font-bold text-[12px] mb-2 flex items-center gap-2">
            <iconify-icon icon="lucide:info" width="13" class="text-accent-cyan"></iconify-icon>
            Pourquoi un dossier ?
          </h3>
          <ul className="text-[11px] text-text-secondary space-y-1.5 leading-relaxed m-0 pl-4">
            <li>Tes projets sont visibles comme de vrais fichiers sur ton disque</li>
            <li>Tu peux les copier, les archiver, les versionner (Git)</li>
            <li>Sync multi-PC automatique si le dossier est dans OneDrive / Google Drive / Dropbox</li>
            <li>Aucune donnée n&apos;est envoyée à un serveur</li>
          </ul>
        </div>

        <div className="p-3 rounded bg-warning/5 border border-warning/30 mb-5">
          <div className="flex items-start gap-2 text-[11px] text-warning">
            <iconify-icon icon="lucide:alert-triangle" width="13" class="flex-shrink-0 mt-0.5"></iconify-icon>
            <div className="leading-relaxed">
              <b>Astuce</b> : crée un dossier vide dédié (ex : <span className="font-mono">C:\SocialStudio\</span>),
              idéalement dans OneDrive / Drive si tu veux la sync entre PC.
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4">
            <Alert tone="danger" title="Erreur">
              <div className="text-[11px]">{error}</div>
            </Alert>
          </div>
        )}

        <Button variant="primary" onClick={() => void pick()}>
          <iconify-icon icon="lucide:folder-open" width="14"></iconify-icon>
          Choisir mon dossier de sauvegarde
        </Button>
      </Card>
    </FullScreen>
  );
}

function FullScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-bg-base p-6">
      {children}
    </div>
  );
}

function BootLoader() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-bg-base">
      <iconify-icon icon="lucide:loader-2" width="24" class="animate-spin text-accent-cyan"></iconify-icon>
    </div>
  );
}
