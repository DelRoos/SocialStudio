"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Alert, Badge, Card } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { applyImport, readImportFiles, type ImportPreview, type ImportResolution } from "@/lib/store/projects";
import { toast } from "@/lib/store/toasts";

type Row = ImportPreview & { resolution: ImportResolution };

export default function ImportProjectDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported?: (createdIds: string[]) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);

  async function accept(files: FileList | File[] | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    const previews = await readImportFiles(files);
    const withResolution: Row[] = previews.map((p) => ({
      ...p,
      resolution: p.conflict ? "replace" : "replace",
    }));
    setRows((prev) => [...prev, ...withResolution]);
    setBusy(false);
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function setResolution(index: number, resolution: ImportResolution) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, resolution } : r)));
  }

  function reset() {
    setRows([]);
    setDrag(false);
  }

  function closeAndReset() {
    reset();
    onClose();
  }

  function runImport() {
    const created: string[] = [];
    let skipped = 0;
    for (const row of rows) {
      if (row.error || !row.project) continue;
      const id = applyImport(row, row.resolution);
      if (id) created.push(id);
      else skipped++;
    }
    if (created.length > 0) {
      toast.success(
        `${created.length} projet(s) importé(s)`,
        skipped > 0 ? `${skipped} ignoré(s).` : undefined
      );
    } else {
      toast.warning("Aucun projet importé", "Vérifie les résolutions choisies.");
    }
    onImported?.(created);
    closeAndReset();
  }

  const importable = rows.filter((r) => r.project && !r.error);
  const canImport = importable.some((r) => r.resolution !== "skip");

  return (
    <Dialog open={open} onClose={closeAndReset} title="Importer des projets" size="lg">
      <div className="p-5 flex flex-col gap-4">
        <label
          onDragEnter={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void accept(e.dataTransfer.files);
          }}
          className={`h-32 rounded-lg border border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors ${
            drag ? "border-accent-cyan bg-accent-cyan/10" : "border-border-strong hover:border-accent-cyan"
          }`}
        >
          <iconify-icon icon="lucide:file-up" width="26" class="text-accent-cyan"></iconify-icon>
          <span className="font-bold text-[12px] mt-2">Dépose des fichiers .socialstudio.json</span>
          <span className="text-[10px] text-text-muted">ou clique pour les choisir</span>
          <input
            type="file"
            multiple
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => void accept(e.target.files)}
          />
        </label>

        {busy && (
          <Alert tone="info" title="Lecture en cours…">
            <span className="text-[11px]">Analyse des fichiers…</span>
          </Alert>
        )}

        {rows.length === 0 && !busy && (
          <div className="text-[11px] text-text-muted text-center py-2">
            Ajoute un ou plusieurs fichiers pour continuer.
          </div>
        )}

        {rows.length > 0 && (
          <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto">
            {rows.map((row, i) => (
              <Card key={`${row.filename}-${i}`} className="p-3">
                <div className="flex items-start gap-3">
                  <iconify-icon
                    icon={row.error ? "lucide:file-x" : row.conflict ? "lucide:file-warning" : "lucide:file-check"}
                    width="20"
                    class={row.error ? "text-danger" : row.conflict ? "text-warning" : "text-success"}
                  ></iconify-icon>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-bold text-[12px] truncate">{row.filename}</div>
                      {row.project && (
                        <Badge tone={row.conflict ? "warning" : "success"}>
                          {row.project.name}
                        </Badge>
                      )}
                    </div>
                    {row.error && (
                      <div className="text-[11px] text-danger mt-1">{row.error}</div>
                    )}
                    {row.project && !row.conflict && (
                      <div className="text-[11px] text-text-muted mt-1">
                        Nouveau projet — sera ajouté tel quel.
                      </div>
                    )}
                    {row.conflict && (
                      <>
                        <div className="text-[11px] text-warning mt-1">
                          Un projet avec l'id <span className="font-mono">{row.conflict.id}</span> existe déjà.
                        </div>
                        <div className="flex gap-1 mt-2">
                          <ResolutionBtn
                            active={row.resolution === "replace"}
                            label="Remplacer"
                            onClick={() => setResolution(i, "replace")}
                          />
                          <ResolutionBtn
                            active={row.resolution === "keep-both"}
                            label="Garder les deux"
                            onClick={() => setResolution(i, "keep-both")}
                          />
                          <ResolutionBtn
                            active={row.resolution === "skip"}
                            label="Ignorer"
                            onClick={() => setResolution(i, "skip")}
                          />
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => removeRow(i)}
                    className="text-text-muted hover:text-danger text-[11px]"
                    title="Retirer de la liste"
                  >
                    <iconify-icon icon="lucide:x" width="14"></iconify-icon>
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
          <span className="text-[10px] text-text-muted">
            <iconify-icon icon="lucide:shield-check" width="11"></iconify-icon> Les projets fixtures ne sont jamais touchés.
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={closeAndReset}>Annuler</Button>
            <Button variant="primary" disabled={!canImport || busy} onClick={runImport}>
              Importer
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function ResolutionBtn({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-[10px] px-2 py-1 rounded font-semibold border transition-colors ${
        active
          ? "bg-accent-cyan text-bg-base border-accent-cyan"
          : "bg-bg-input text-text-secondary border-border-subtle hover:border-accent-cyan"
      }`}
    >
      {label}
    </button>
  );
}
