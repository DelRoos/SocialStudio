"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import {
  useBrief,
  useDeleteBrief,
  useArchiveBrief,
  useRestoreBrief,
  useUpdateBrief,
  isUserBrief,
} from "@/lib/store/briefs";
import { useProject, formatRelativeTime } from "@/lib/store/projects";
import { getPlatformDef, FORMAT_LABELS, FORMAT_ICONS } from "@/lib/fixtures/social-platforms";
import { Card, StatusPill, Alert, Input, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "@/lib/store/toasts";
import { BriefChat } from "@/components/brief/BriefChat";
import { PipelineStepsSidebar } from "@/components/brief/PipelineStepsSidebar";
import { Step2Panel } from "@/components/brief/Step2Panel";
import { Step3ArtPanel } from "@/components/brief/Step3ArtPanel";
import { Step4VoicePanel } from "@/components/brief/Step4VoicePanel";
import type { BriefStep1, BriefStep2, BriefStep3 } from "@/lib/fixtures/briefs";
import { generateStep4 } from "@/lib/brief-step4-generator";
import { findBrief } from "@/lib/store/briefs";
import { LLMError } from "@/lib/ai/llm-client";
import { clsx } from "clsx";

type ViewStep = "step1" | "step2" | "step3" | "step4";

export default function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const brief = useBrief(id);
  const remove = useDeleteBrief();
  const archive = useArchiveBrief();
  const restore = useRestoreBrief();
  const update = useUpdateBrief();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Vue courante dans la colonne résultats — sous-bloc du brief unifié OU étape voix off
  const [viewStep, setViewStep] = useState<ViewStep>("step1");
  const [generatingStep4, setGeneratingStep4] = useState(false);
  const [step4Error, setStep4Error] = useState<string | null>(null);
  const [step4Warnings, setStep4Warnings] = useState<string[] | undefined>(undefined);

  const project = useProject(brief?.projectId ?? "");

  // Auto-focus sur step2 quand tout arrive d'un coup (le script est le cœur créatif)
  useEffect(() => {
    if (brief?.step2 && viewStep === "step1" && !brief.step1?.validated) {
      setViewStep("step2");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brief?.step2]);

  if (!brief && !deleting) notFound();
  if (!brief) return null;

  const briefTitle = brief.step1?.title ?? "Brief sans titre";
  const isUser = isUserBrief(id);
  const isArchived = !!brief.archivedAt;

  // Validation "globale" du brief unifié = les 3 sous-blocs validés
  // (step3 optionnel : n'existe que pour kind = spoken)
  const briefFullyValidated =
    !!brief.step1?.validated &&
    !!brief.step2?.validated &&
    (!brief.step3 || !!brief.step3.validated);
  const canValidateBrief = !!brief.step1 && !!brief.step2 && !briefFullyValidated && !isArchived;

  function deleteNow() {
    setDeleting(true);
    setConfirmOpen(false);
    router.push(project ? `/projects/${project.id}` : "/");
    setTimeout(() => {
      remove(id);
      toast.success("Brief supprimé", briefTitle);
    }, 50);
  }

  function doArchive() { archive(id); toast.success("Brief archivé", briefTitle); }
  function doRestore() { restore(id); toast.success("Brief restauré", briefTitle); }

  // Valide TOUS les sous-blocs du brief unifié d'un coup
  function validateBrief() {
    if (!brief?.step1 || !brief?.step2) return;
    const now = new Date().toISOString();
    update(id, {
      step1: { ...brief.step1, validated: true, validatedAt: now },
      step2: { ...brief.step2, validated: true, validatedAt: now },
      step3: brief.step3 ? { ...brief.step3, validated: true, validatedAt: now } : undefined,
    });
    toast.success("Brief validé", "Prêt pour l'étape 2 (voix off).");
  }

  function patchStep1(patch: Partial<BriefStep1>) {
    if (!brief?.step1) return;
    update(id, {
      step1: { ...brief.step1, ...patch, validated: false, validatedAt: undefined },
    });
  }

  function patchStep2(patch: Partial<BriefStep2>) {
    if (!brief?.step2) return;
    update(id, {
      step2: { ...brief.step2, ...patch, validated: false, validatedAt: undefined },
    });
  }

  function patchStep3(patch: Partial<BriefStep3>) {
    if (!brief?.step3) return;
    update(id, {
      step3: { ...brief.step3, ...patch, validated: false, validatedAt: undefined },
    });
  }

  // ─── Étape 2 pipeline : Voix off (TTS) ───────────────────────────
  async function runGenerateStep4(voiceName: string, modelId: string) {
    const fresh = findBrief(id);
    if (!fresh?.step2 || fresh.step2.kind !== "spoken") {
      setStep4Error("La voix off n'est disponible que pour les formats parlés (video/reel/story)");
      return;
    }
    setStep4Error(null);
    setGeneratingStep4(true);
    try {
      const { step4, warnings } = await generateStep4({
        brief: fresh,
        voiceName,
        modelId,
      });
      update(id, { step4, status: "step4" });
      setStep4Warnings(warnings);
      toast.success(
        "Voix off générée",
        `${step4.estimatedDurationSec?.toFixed(1)}s · ${step4.voiceName}${step4.costUsd !== undefined ? ` · ~$${step4.costUsd.toFixed(4)}` : ""}`
      );
    } catch (e) {
      const msg =
        e instanceof LLMError
          ? e.kind === "no-key"
            ? "Clé API Google manquante (Gemini TTS utilise ta clé Gemini)"
            : e.kind === "cors"
              ? "Bloqué par CORS — vérifie les restrictions de ta clé Google"
              : e.message
          : e instanceof Error
            ? e.message
            : String(e);
      setStep4Error(msg);
      toast.error("Échec de la synthèse vocale", msg);
    } finally {
      setGeneratingStep4(false);
    }
  }

  function deleteStep4Audio() {
    update(id, { step4: undefined });
    setStep4Warnings(undefined);
    setStep4Error(null);
    toast.success("Audio effacé");
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] grid grid-cols-[280px_640px_1fr] overflow-hidden">
      {/* ═════════════════════════════ PIPELINE — gauche ═════════════════════════════ */}
      <PipelineStepsSidebar brief={brief} />

      {/* ═════════════════════════════ CHAT — centre ═════════════════════════════ */}
      {/* Le chat cible un sous-bloc du brief unifié. Sur step4 (audio), on retombe sur "script" */}
      <BriefChat
        brief={brief}
        project={project}
        activeSubBlock={viewStep === "step4" ? "step2" : viewStep}
      />

      {/* ═════════════════════════════ RÉSULTATS — droite ═════════════════════════════ */}
      <div className="flex flex-col overflow-hidden border-l border-border-subtle">
        {/* Header fixe compact avec titre + sortie inline + actions */}
        <div className="flex-none px-6 py-3 border-b border-border-subtle bg-bg-base">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <EditableTitle
                value={briefTitle}
                onSave={(v) => patchStep1({ title: v })}
                disabled={isArchived || !brief.step1}
              />
              <div className="flex items-center gap-2 mt-1 flex-wrap text-[10px]">
                {project && (
                  <Link href={`/projects/${project.id}`} className="text-text-muted hover:text-accent-cyan">
                    {project.name}
                  </Link>
                )}
                {brief.step1?.outputs?.[0] && (
                  <OutputMetaInline output={brief.step1.outputs[0]} language={brief.language} />
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {!isArchived && <StepBadge brief={brief} />}
              {!isArchived && viewStep !== "step4" && canValidateBrief && (
                <Button variant="primary" size="sm" onClick={validateBrief} title="Valider les 3 sous-blocs du brief unifié">
                  <iconify-icon icon="lucide:check" width="13"></iconify-icon>
                  Valider le brief
                </Button>
              )}
              {!isArchived && viewStep !== "step4" && briefFullyValidated && brief.step2?.kind === "spoken" && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setViewStep("step4")}
                  title="Passer à la synthèse vocale (étape 2 du pipeline)"
                >
                  <iconify-icon icon="lucide:audio-lines" width="13"></iconify-icon>
                  Voix off
                </Button>
              )}
              {!isArchived && viewStep === "step4" && brief.step4 && !brief.step4.validated && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (!brief.step4) return;
                    update(id, {
                      step4: { ...brief.step4, validated: true, validatedAt: new Date().toISOString() },
                    });
                    toast.success("Voix off validée", "Prête pour l'étape 3 (motion design).");
                  }}
                >
                  <iconify-icon icon="lucide:check" width="13"></iconify-icon>
                  Valider la voix off
                </Button>
              )}
              {!isArchived && viewStep === "step4" && brief.step4?.validated && (
                <Button variant="primary" size="sm" disabled title="Étape 3 (motion design) à venir">
                  <iconify-icon icon="lucide:arrow-right" width="13"></iconify-icon>
                  Motion
                </Button>
              )}
              {isArchived && (
                <Button variant="primary" size="sm" onClick={doRestore}>
                  <iconify-icon icon="lucide:archive-restore" width="13"></iconify-icon>
                  Restaurer
                </Button>
              )}
              {isUser && !isArchived && (
                <Button variant="ghost" size="sm" onClick={doArchive} title="Archiver">
                  <iconify-icon icon="lucide:archive" width="13"></iconify-icon>
                </Button>
              )}
              {isUser && (
                <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)} title="Supprimer">
                  <iconify-icon icon="lucide:trash-2" width="13"></iconify-icon>
                </Button>
              )}
            </div>
          </div>

          {/* Onglets Description / Script / Art oratoire (sous-blocs du brief unifié) + Voix off (étape suivante) */}
          {(brief.step1 || brief.step2 || brief.step3) && (
            <div className="flex items-center gap-1 mt-2 -mb-1">
              <StepTab
                active={viewStep === "step1"}
                onClick={() => setViewStep("step1")}
                icon="lucide:file-text"
                label="Description"
                status={brief.step1?.validated ? "done" : brief.step1 ? "current" : "pending"}
                disabled={!brief.step1}
              />
              <StepTab
                active={viewStep === "step2"}
                onClick={() => brief.step2 && setViewStep("step2")}
                icon="lucide:pen-line"
                label="Script"
                status={brief.step2?.validated ? "done" : brief.step2 ? "current" : "pending"}
                disabled={!brief.step2}
              />
              {brief.step3 && (
                <StepTab
                  active={viewStep === "step3"}
                  onClick={() => setViewStep("step3")}
                  icon="lucide:mic"
                  label="Art oratoire"
                  status={brief.step3.validated ? "done" : "current"}
                  disabled={false}
                />
              )}
              {/* Séparateur visuel : Voix off = étape suivante du pipeline */}
              {brief.step2?.kind === "spoken" && (
                <>
                  <div className="w-px h-6 bg-border-subtle mx-1" title="Étape 2 pipeline" />
                  <StepTab
                    active={viewStep === "step4"}
                    onClick={() => briefFullyValidated && setViewStep("step4")}
                    icon="lucide:audio-lines"
                    label="Voix off"
                    status={
                      brief.step4?.validated
                        ? "done"
                        : brief.step4
                          ? "current"
                          : briefFullyValidated
                            ? "current"
                            : "pending"
                    }
                    disabled={!briefFullyValidated}
                  />
                </>
              )}
            </div>
          )}
        </div>

        {/* Body scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="max-w-[900px] mx-auto space-y-3 pb-8">
            {isArchived && (
              <Alert tone="warning" title="Brief archivé">
                <div className="text-[11px]">Archivé depuis {formatRelativeTime(brief.archivedAt!)}.</div>
              </Alert>
            )}

            {viewStep === "step1" && (
              !brief.step1 ? (
                <EmptyStep1 idea={brief.idea ?? "(idée d'origine non disponible)"} />
              ) : (
                <>
                  <EditableTextareaCard
                    icon="lucide:file-text"
                    title="Description"
                    value={brief.step1.description}
                    onSave={(v) => patchStep1({ description: v })}
                    rows={6}
                  />
                  <EditableTextareaCard
                    icon="lucide:users"
                    title="Audience ciblée"
                    value={brief.step1.targetAudience}
                    onSave={(v) => patchStep1({ targetAudience: v })}
                    rows={4}
                  />
                  <EditableMessagesCard
                    messages={brief.step1.keyMessages}
                    onSave={(v) => patchStep1({ keyMessages: v })}
                  />
                  <EditableCtaCard
                    value={brief.step1.callToAction}
                    onSave={(v) => patchStep1({ callToAction: v })}
                  />
                  <EditableHashtagsCard
                    platform={brief.targetPlatforms?.[0]}
                    hashtags={brief.step1.hashtags}
                    onSave={(v) => patchStep1({ hashtags: v })}
                  />
                  {brief.step1.researchNotes !== undefined && (
                    <EditableTextareaCard
                      icon="lucide:search"
                      title="Notes de recherche"
                      value={brief.step1.researchNotes ?? ""}
                      onSave={(v) => patchStep1({ researchNotes: v || undefined })}
                      rows={3}
                      placeholder="(vide)"
                    />
                  )}
                </>
              )
            )}

            {viewStep === "step2" && (
              brief.step2 ? (
                <Step2Panel
                  step2={brief.step2}
                  onChange={patchStep2}
                  disabled={isArchived}
                />
              ) : (
                <Step2Missing />
              )
            )}

            {viewStep === "step3" && (
              brief.step3 ? (
                <Step3ArtPanel
                  step3={brief.step3}
                  onChange={patchStep3}
                  disabled={isArchived}
                />
              ) : (
                <Card className="p-6 text-center text-text-secondary">
                  <iconify-icon icon="lucide:mic-off" width="28" class="text-text-muted"></iconify-icon>
                  <div className="text-[13px] font-bold mt-3">Art oratoire non applicable</div>
                  <div className="text-[11px] text-text-muted mt-2 max-w-md mx-auto">
                    L&apos;art oratoire n&apos;est généré que pour les formats parlés (video, reel, story).
                  </div>
                </Card>
              )
            )}

            {viewStep === "step4" && (
              brief.step2?.kind !== "spoken" ? (
                <Card className="p-6 text-center text-text-secondary">
                  <iconify-icon icon="lucide:volume-x" width="28" class="text-text-muted"></iconify-icon>
                  <div className="text-[13px] font-bold mt-3">Voix off non applicable</div>
                  <div className="text-[11px] text-text-muted mt-2 max-w-md mx-auto">
                    La voix off n&apos;est générée que pour les formats parlés (video, reel, story).
                  </div>
                </Card>
              ) : !briefFullyValidated ? (
                <Card className="p-6 text-center text-text-secondary">
                  <iconify-icon icon="lucide:lock" width="28" class="text-text-muted"></iconify-icon>
                  <div className="text-[13px] font-bold mt-3">Voix off verrouillée</div>
                  <div className="text-[11px] text-text-muted mt-2 max-w-md mx-auto">
                    Valide d&apos;abord le brief (Description + Script + Art oratoire) pour débloquer la synthèse vocale.
                  </div>
                </Card>
              ) : (
                <Step4VoicePanel
                  step4={brief.step4}
                  onGenerate={runGenerateStep4}
                  onSpeedChange={(speed) => {
                    if (!brief.step4) return;
                    update(id, { step4: { ...brief.step4, playbackSpeed: speed } });
                  }}
                  onPresetChange={(audioPreset) => {
                    if (!brief.step4) return;
                    update(id, { step4: { ...brief.step4, audioPreset } });
                  }}
                  onDelete={brief.step4 ? deleteStep4Audio : undefined}
                  disabled={isArchived}
                  generating={generatingStep4}
                  error={step4Error}
                  warnings={step4Warnings}
                />
              )
            )}
          </div>
        </div>
      </div>

      {/* Dialog suppression */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Supprimer le brief" size="sm">
        <div className="p-5">
          <p className="text-[12px] text-text-secondary">
            Supprimer définitivement <b>{briefTitle}</b> ?
          </p>
          <p className="text-[11px] text-text-muted mt-2">
            Pour un retrait réversible, utilise plutôt <b>Archiver</b>.
          </p>
          <div className="flex justify-end gap-2 mt-5">
            <Button onClick={() => setConfirmOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={deleteNow}>Supprimer définitivement</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Sortie inline dans le header (chips compacts au lieu d'une carte pleine)
// ═════════════════════════════════════════════════════════════════════════════

function OutputMetaInline({
  output,
  language,
}: {
  output: NonNullable<BriefStep1["outputs"]>[number];
  language: string;
}) {
  const def = getPlatformDef(output.platform as never);
  return (
    <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-text-muted font-mono">
      {def && (
        <span className="flex items-center gap-1">
          <iconify-icon icon={def.icon} width="11" style={{ color: def.color }}></iconify-icon>
          <span className="text-text-secondary font-sans font-semibold">{def.name}</span>
        </span>
      )}
      <span>·</span>
      <span className="flex items-center gap-1">
        <iconify-icon icon={FORMAT_ICONS[output.format]} width="10"></iconify-icon>
        {FORMAT_LABELS[output.format]}
      </span>
      {output.dimensions && (
        <>
          <span>·</span>
          <span>{output.dimensions.width}×{output.dimensions.height}</span>
        </>
      )}
      {output.orientation && (
        <>
          <span>·</span>
          <span>{output.orientation}</span>
        </>
      )}
      {output.duration && (
        <>
          <span>·</span>
          <span>{output.duration}s</span>
        </>
      )}
      {output.slides && (
        <>
          <span>·</span>
          <span>{output.slides} slides</span>
        </>
      )}
      <span>·</span>
      <span className="uppercase">{language}</span>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Éditeurs inline
// ═════════════════════════════════════════════════════════════════════════════

function EditableTitle({
  value,
  onSave,
  disabled,
}: {
  value: string;
  onSave: (v: string) => void;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function save() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    setEditing(false);
  }

  if (editing) {
    return (
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        autoFocus
        className="text-[16px] font-extrabold"
      />
    );
  }
  return (
    <h1
      className={clsx(
        "text-[16px] font-extrabold m-0 truncate flex items-center gap-2 group",
        !disabled && "cursor-text hover:text-accent-cyan"
      )}
      onClick={() => !disabled && (setDraft(value), setEditing(true))}
      title={disabled ? undefined : "Cliquer pour éditer"}
    >
      {value}
      {!disabled && (
        <iconify-icon
          icon="lucide:pencil"
          width="11"
          class="opacity-0 group-hover:opacity-60 text-text-muted"
        ></iconify-icon>
      )}
    </h1>
  );
}

function EditableTextareaCard({
  icon,
  title,
  value,
  onSave,
  rows = 4,
  placeholder,
}: {
  icon: string;
  title: string;
  value: string;
  onSave: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function save() {
    if (draft !== value) onSave(draft);
    setEditing(false);
  }

  return (
    <SectionCard icon={icon} title={title} onEdit={() => (setDraft(value), setEditing(true))} editing={editing}>
      {editing ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={rows}
            autoFocus
            className="text-[12px]"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
            <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
          </div>
        </div>
      ) : (
        <p className="text-[12px] text-text-secondary leading-relaxed m-0 whitespace-pre-wrap">
          {value || <span className="italic text-text-muted">{placeholder ?? "(vide)"}</span>}
        </p>
      )}
    </SectionCard>
  );
}

function EditableCtaCard({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function save() {
    if (draft.trim() && draft !== value) onSave(draft.trim());
    setEditing(false);
  }

  return (
    <SectionCard
      icon="lucide:mouse-pointer-click"
      title="Call to action"
      onEdit={() => (setDraft(value), setEditing(true))}
      editing={editing}
    >
      {editing ? (
        <div className="space-y-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus className="text-[13px]" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
            <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
          </div>
        </div>
      ) : (
        <div className="text-[13px] font-semibold text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/30 rounded px-3 py-2 text-center">
          {value}
        </div>
      )}
    </SectionCard>
  );
}

function EditableMessagesCard({
  messages,
  onSave,
}: {
  messages: string[];
  onSave: (v: string[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(messages.join("\n"));

  function save() {
    const list = draft
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (JSON.stringify(list) !== JSON.stringify(messages)) onSave(list);
    setEditing(false);
  }

  return (
    <SectionCard
      icon="lucide:message-square-quote"
      title="Messages clés"
      onEdit={() => (setDraft(messages.join("\n")), setEditing(true))}
      editing={editing}
    >
      {editing ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={5}
            autoFocus
            className="text-[12px] font-mono"
            placeholder="Un message par ligne"
          />
          <div className="flex items-center justify-between text-[10px] text-text-muted">
            <span>Un message par ligne</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
              <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
            </div>
          </div>
        </div>
      ) : messages.length === 0 ? (
        <div className="text-[11px] text-text-muted italic">(aucun)</div>
      ) : (
        <ul className="m-0 pl-0 list-none space-y-2">
          {messages.map((m, i) => (
            <li key={i} className="flex items-start gap-2 text-[12px] text-text-primary">
              <span className="w-5 h-5 rounded-full bg-accent-cyan/15 text-accent-cyan text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="leading-relaxed">{m}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function EditableHashtagsCard({
  platform,
  hashtags,
  onSave,
}: {
  platform: string | undefined;
  hashtags: Record<string, string[]>;
  onSave: (v: Record<string, string[]>) => void;
}) {
  // On travaille sur la clé de la plateforme unique du brief
  const key = platform ?? Object.keys(hashtags)[0] ?? "tags";
  const tags = hashtags[key] ?? [];
  const [addingInput, setAddingInput] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");

  function updateTags(next: string[]) {
    onSave({ ...hashtags, [key]: next });
  }

  function normalize(t: string): string {
    const clean = t.trim().replace(/^#+/, "").replace(/\s+/g, "");
    if (!clean) return "";
    return `#${clean}`;
  }

  function addTag() {
    const n = normalize(addingInput);
    if (!n) return;
    if (tags.includes(n)) {
      setAddingInput("");
      return;
    }
    updateTags([...tags, n]);
    setAddingInput("");
  }

  function removeTag(i: number) {
    updateTags(tags.filter((_, j) => j !== i));
  }

  function startEdit(i: number) {
    setEditingIndex(i);
    setEditingValue(tags[i]);
  }

  function saveEdit() {
    if (editingIndex === null) return;
    const n = normalize(editingValue);
    if (!n) {
      removeTag(editingIndex);
    } else {
      updateTags(tags.map((t, j) => (j === editingIndex ? n : t)));
    }
    setEditingIndex(null);
    setEditingValue("");
  }

  return (
    <SectionCard icon="lucide:hash" title={`Hashtags (${tags.length})`}>
      <div className="flex flex-wrap gap-1.5 items-center">
        {tags.map((tag, i) =>
          editingIndex === i ? (
            <Input
              key={i}
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onBlur={saveEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveEdit();
                if (e.key === "Escape") {
                  setEditingIndex(null);
                  setEditingValue("");
                }
              }}
              autoFocus
              className="text-[11px] font-mono w-32 h-7 py-0"
            />
          ) : (
            <span
              key={i}
              className="group inline-flex items-center gap-1 text-[11px] font-mono bg-bg-input px-2 py-1 rounded border border-border-subtle text-text-secondary hover:border-accent-cyan transition-colors"
            >
              <button
                onClick={() => startEdit(i)}
                className="hover:text-accent-cyan"
                title="Cliquer pour éditer"
              >
                {tag}
              </button>
              <button
                onClick={() => removeTag(i)}
                className="text-text-muted hover:text-danger opacity-0 group-hover:opacity-100 transition-opacity"
                title="Retirer"
              >
                <iconify-icon icon="lucide:x" width="10"></iconify-icon>
              </button>
            </span>
          )
        )}

        {/* Input inline pour ajouter */}
        <div className="inline-flex items-center gap-1 text-[11px]">
          <Input
            value={addingInput}
            onChange={(e) => setAddingInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag();
              }
            }}
            placeholder="+ ajouter"
            className="text-[11px] font-mono w-28 h-7 py-0"
          />
          {addingInput.trim() && (
            <button
              onClick={addTag}
              className="text-accent-cyan hover:text-accent-cyan-hover"
              title="Ajouter"
            >
              <iconify-icon icon="lucide:check" width="12"></iconify-icon>
            </button>
          )}
        </div>
      </div>
      {tags.length === 0 && !addingInput && (
        <div className="text-[11px] text-text-muted italic mt-1">
          Aucun hashtag. Tape pour ajouter.
        </div>
      )}
    </SectionCard>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Utilities
// ═════════════════════════════════════════════════════════════════════════════

function SectionCard({
  icon,
  title,
  children,
  onEdit,
  editing,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
  editing?: boolean;
}) {
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-[13px] m-0 flex items-center gap-2">
          <iconify-icon icon={icon} width="14" class="text-accent-cyan"></iconify-icon>
          {title}
        </h3>
        {onEdit && !editing && (
          <button
            onClick={onEdit}
            className="text-text-muted hover:text-accent-cyan text-[11px] flex items-center gap-1"
            title="Éditer"
          >
            <iconify-icon icon="lucide:pencil" width="12"></iconify-icon>
            Éditer
          </button>
        )}
      </div>
      <div>{children}</div>
    </Card>
  );
}

function EmptyStep1({ idea }: { idea: string }) {
  return (
    <Card className="p-8 text-center text-text-secondary">
      <iconify-icon icon="lucide:file-question" width="32" class="text-text-muted"></iconify-icon>
      <div className="text-[13px] font-bold mt-3">Étape 1 non générée</div>
      <div className="text-[11px] text-text-muted mt-2 max-w-lg mx-auto">
        Ce brief n&apos;a pas encore de description. L&apos;idée saisie était :
      </div>
      <div className="text-[12px] italic bg-bg-input p-3 rounded mt-3 max-w-lg mx-auto text-left">
        « {idea} »
      </div>
    </Card>
  );
}

function StepBadge({ brief }: { brief: NonNullable<ReturnType<typeof useBrief>> }) {
  if (brief.step4?.validated) {
    return <StatusPill kind={"success" as never}>Voix off validée</StatusPill>;
  }
  if (brief.step4) {
    return <StatusPill kind={"warning" as never}>Voix off : à valider</StatusPill>;
  }
  const fullyValidated =
    !!brief.step1?.validated &&
    !!brief.step2?.validated &&
    (!brief.step3 || !!brief.step3.validated);
  const started = !!brief.step1 || !!brief.step2;
  if (fullyValidated) {
    return <StatusPill kind={"success" as never}>Brief validé</StatusPill>;
  }
  if (started) {
    return <StatusPill kind={"warning" as never}>Brief : à valider</StatusPill>;
  }
  return <StatusPill kind={"warning" as never}>Brouillon</StatusPill>;
}

// ═════════════════════════════════════════════════════════════════════════════
// Tabs Étape 1 / Étape 2
// ═════════════════════════════════════════════════════════════════════════════

function StepTab({
  active,
  onClick,
  icon,
  label,
  status,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
  status: "done" | "current" | "pending";
  disabled?: boolean;
}) {
  const statusIcon =
    status === "done" ? "lucide:check-circle-2"
    : status === "current" ? "lucide:play-circle"
    : "lucide:circle-dashed";
  const statusColor =
    status === "done" ? "text-success"
    : status === "current" ? "text-accent-cyan"
    : "text-text-muted";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-[11px] font-semibold border border-b-0 transition-colors",
        active
          ? "bg-bg-elevated border-border-subtle text-text-primary"
          : "bg-transparent border-transparent text-text-muted hover:text-text-secondary",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      <iconify-icon icon={icon} width="11"></iconify-icon>
      <span>{label}</span>
      <iconify-icon icon={statusIcon} width="11" class={statusColor}></iconify-icon>
    </button>
  );
}

function Step2Missing() {
  return (
    <Card className="p-6 text-center text-text-secondary">
      <iconify-icon icon="lucide:file-question" width="28" class="text-text-muted"></iconify-icon>
      <div className="text-[13px] font-bold mt-3">Script non disponible</div>
      <div className="text-[11px] text-text-muted mt-2 max-w-md mx-auto">
        Ce brief a été créé avant la fusion étape 1+2+3. Recrée-le pour obtenir le script.
      </div>
    </Card>
  );
}
