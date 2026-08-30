"use client";
import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, Textarea, Label, Select, Alert, Badge } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useAllProjects } from "@/lib/store/projects";
import { useAddBrief, useUpdateBrief } from "@/lib/store/briefs";
import { SOCIAL_PLATFORMS, FORMAT_LABELS, FORMAT_ICONS } from "@/lib/fixtures/social-platforms";
import { toast } from "@/lib/store/toasts";
import { BriefYamlError } from "@/lib/brief-parser";
import { generateBriefUnified } from "@/lib/brief-unified-generator";
import { LLMError } from "@/lib/ai/llm-client";
import { useSettings, useEffectiveModel } from "@/lib/store/settings";
import type { Platform, OutputFormat } from "@/lib/fixtures/briefs";
import type { Project } from "@/lib/fixtures/projects";
import { clsx } from "clsx";

export default function NewBriefPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project: initialProjectId } = use(searchParams);
  const router = useRouter();
  const allProjects = useAllProjects();
  const addBrief = useAddBrief();
  const updateBrief = useUpdateBrief();

  const activeProjects = useMemo(() => allProjects.filter((p) => !p.archivedAt), [allProjects]);
  const [projectId, setProjectId] = useState<string>(initialProjectId || activeProjects[0]?.id || "");
  const project = activeProjects.find((p) => p.id === projectId);

  const [idea, setIdea] = useState("");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [format, setFormat] = useState<OutputFormat | null>(null);
  const [language, setLanguage] = useState<string>(project?.parsedDescription?.languages?.[0] || "fr");
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string>();

  const apiKeys = useSettings((s) => s.apiKeys);
  const activeModel = useEffectiveModel("brief");
  const activeModelHasKey = !!(activeModel && apiKeys[activeModel.provider]?.key);

  const availableFormats = useMemo<OutputFormat[]>(() => {
    if (!platform) return [];
    const def = SOCIAL_PLATFORMS.find((s) => s.id === platform);
    return def?.formats ?? [];
  }, [platform]);

  function selectPlatform(id: Platform) {
    setPlatform(id);
    const def = SOCIAL_PLATFORMS.find((s) => s.id === id);
    if (format && !def?.formats.includes(format)) setFormat(null);
  }

  const canGenerate =
    !!project &&
    idea.trim().length >= 20 &&
    !!platform &&
    !!format &&
    !!activeModel &&
    activeModelHasKey &&
    !generating;

  async function generate() {
    if (!project || !platform || !format || !activeModel) return;
    setGenerating(true);
    setGenerateError(undefined);
    try {
      const { step1, step2, step3, costUsd, durationMs } = await generateBriefUnified({
        idea,
        platform,
        format,
        language,
        project,
        model: activeModel,
      });

      const now = new Date().toISOString();
      const id = addBrief({
        projectId: project.id,
        idea,
        targetPlatforms: [platform],
        targetFormats: [format],
        language,
        createdAt: now,
        updatedAt: now,
      });
      // Fusion : step1 + step2 (+ step3 si spoken) sauvés d'un coup
      updateBrief(id, {
        step1,
        step2,
        step3,
        status: step3 ? "step3" : "step2",
      });

      const costLabel = costUsd !== undefined ? ` (~$${costUsd.toFixed(4)})` : "";
      const durLabel = durationMs !== undefined ? `${(durationMs / 1000).toFixed(1)}s` : "";
      toast.success(
        `Brief unifié généré via ${activeModel.label}${costLabel}`,
        durLabel
      );
      router.push(`/brief/${id}`);
    } catch (e) {
      const msg =
        e instanceof LLMError
          ? e.kind === "no-key"
            ? "Clé API manquante — configure-la dans /settings/api-keys"
            : e.kind === "cors"
              ? "Requête bloquée par CORS. Essaie un autre provider (Gemini/Groq sont plus permissifs)."
              : e.message
          : e instanceof BriefYamlError
            ? `L'IA a répondu mais le YAML est invalide : ${e.message}. Réessaie ou change de modèle.`
            : e instanceof Error
              ? e.message
              : String(e);
      setGenerateError(msg);
      setGenerating(false);
    }
  }

  // ═════ Empty state : aucun projet ═════
  if (activeProjects.length === 0) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center p-8">
        <Card className="p-8 text-center max-w-md">
          <iconify-icon icon="lucide:folder-plus" width="32" class="text-accent-cyan"></iconify-icon>
          <div className="text-[13px] font-bold mt-3">Aucun projet actif</div>
          <div className="text-[11px] text-text-muted mt-2">
            Un brief nécessite un projet parent.
          </div>
          <div className="mt-4">
            <Link href="/projects/new">
              <Button variant="primary">Créer un projet</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      {/* ═════ HEADER FIXE ═════ */}
      <div className="flex-none border-b border-border-subtle bg-bg-base px-8 py-4 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] text-text-muted mb-0.5">
            <Link href="/" className="hover:text-accent-cyan">Dashboard</Link>
            <iconify-icon icon="lucide:chevron-right" width="10"></iconify-icon>
            {project && (
              <>
                <Link href={`/projects/${project.id}`} className="hover:text-accent-cyan truncate">
                  {project.name}
                </Link>
                <iconify-icon icon="lucide:chevron-right" width="10"></iconify-icon>
              </>
            )}
            <span>Nouveau brief</span>
          </div>
          <h1 className="text-[20px] font-extrabold m-0">
            Nouveau brief{project && <span className="text-text-muted font-semibold text-[16px]"> · {project.name}</span>}
          </h1>
        </div>
        {activeProjects.length > 1 && (
          <Select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="text-[12px] w-56"
          >
            {activeProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
        <Button variant="ghost" onClick={() => router.back()}>
          <iconify-icon icon="lucide:arrow-left" width="14"></iconify-icon>
          Retour
        </Button>
      </div>

      {/* ═════ BODY SCROLLABLE ═════ */}
      <div className="flex-1 overflow-y-auto px-8 py-5">
        <div className="max-w-[1200px] mx-auto space-y-4">
          {/* Idée — grande zone pour taper confortablement */}
          <Card>
            <Label>Ton idée</Label>
            <Textarea
              rows={10}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Décris ton idée en 1-4 phrases. Ex : « Le jour de l'examen, le temps ne t'attendra pas. »"
              className="text-[13px]"
              autoFocus
            />
            <div className="text-[10px] text-text-muted mt-1.5">
              {idea.length} caractères
              {idea.trim().length < 20 && (
                <span className="text-warning ml-2">— minimum 20 pour générer</span>
              )}
            </div>
          </Card>

          {/* Plateforme (au-dessus) */}
          <Card>
            <div className="flex items-center justify-between mb-2">
              <Label>Plateforme</Label>
              {project && (
                <Link
                  href={`/projects/${project.id}/edit`}
                  className="text-[10px] text-text-muted hover:text-accent-cyan flex items-center gap-1"
                  title="Ajouter d'autres plateformes à ce projet"
                >
                  <iconify-icon icon="lucide:plus" width="10"></iconify-icon>
                  Ajouter au projet
                </Link>
              )}
            </div>
            {project && (
              <ProjectPlatformsGrid
                project={project}
                selected={platform}
                onSelect={selectPlatform}
              />
            )}
          </Card>

          {/* Format — apparaît en dessous dès qu'une plateforme est choisie */}
          {platform && (
            <Card>
              <Label>Format</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {availableFormats.map((f) => {
                  const selected = format === f;
                  return (
                    <button
                      key={f}
                      onClick={() => setFormat(f)}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-2 rounded-md border text-[12px] font-semibold transition-colors",
                        selected
                          ? "border-accent-cyan bg-accent-cyan/10 text-accent-cyan"
                          : "border-border-subtle bg-bg-input text-text-secondary hover:border-accent-cyan"
                      )}
                    >
                      <iconify-icon icon={FORMAT_ICONS[f]} width="13"></iconify-icon>
                      {FORMAT_LABELS[f]}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {generateError && (
            <Alert tone="danger" title="Génération échouée">
              <div className="text-[11px]">{generateError}</div>
            </Alert>
          )}

          {!activeModel && (
            <Alert tone="warning" title="Aucun modèle configuré">
              <div className="text-[11px] flex items-center gap-2">
                Configure une clé API pour activer la génération.
                <Link href="/settings/api-keys">
                  <Button variant="primary" size="sm">
                    <iconify-icon icon="lucide:key-round" width="12"></iconify-icon>
                    Ouvrir /settings/api-keys
                  </Button>
                </Link>
              </div>
            </Alert>
          )}

          {activeModel && !activeModelHasKey && (
            <Alert tone="warning" title={`Clé API manquante pour ${activeModel.label}`}>
              <div className="text-[11px]">
                Ton modèle par défaut requiert une clé <b>{activeModel.provider}</b>. Renseigne-la ou
                choisis un autre modèle.
              </div>
            </Alert>
          )}
        </div>
      </div>

      {/* ═════ FOOTER FIXE — modèle + langue + génération ═════ */}
      <div className="flex-none border-t border-border-subtle bg-bg-elevated px-8 py-4">
        <div className="max-w-[1200px] mx-auto flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            <iconify-icon icon="lucide:globe" width="13"></iconify-icon>
            <span>Langue :</span>
            <Select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-[11px] w-32 py-1"
            >
              <option value="fr">Français</option>
              <option value="en">Anglais</option>
              <option value="de">Allemand</option>
              <option value="es">Espagnol</option>
              <option value="it">Italien</option>
              <option value="pt">Portugais</option>
            </Select>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            <iconify-icon icon="lucide:sparkles" width="13" class="text-accent-cyan"></iconify-icon>
            <span>Modèle :</span>
            {activeModel ? (
              <Badge tone={activeModelHasKey ? "cyan" : "warning"}>{activeModel.label}</Badge>
            ) : (
              <span className="text-warning">non configuré</span>
            )}
            <Link
              href="/settings/api-keys"
              className="text-[10px] text-text-muted hover:text-accent-cyan"
              title="Changer de modèle"
            >
              (changer)
            </Link>
          </div>

          <div className="flex-1" />

          <Button variant="primary" onClick={() => void generate()} disabled={!canGenerate}>
            {generating ? (
              <>
                <iconify-icon icon="lucide:loader-2" width="14" class="animate-spin"></iconify-icon>
                Génération…
              </>
            ) : (
              <>
                <iconify-icon icon="lucide:zap" width="14"></iconify-icon>
                Générer le brief
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Plateformes du projet (seulement celles enregistrées, pas les autres)
// ═══════════════════════════════════════════════════════════════════════

function ProjectPlatformsGrid({
  project,
  selected,
  onSelect,
}: {
  project: Project;
  selected: Platform | null;
  onSelect: (id: Platform) => void;
}) {
  const projectPlatformIds = new Set(project.socialPlatforms?.map((p) => p.id) ?? []);
  const projectPlatforms = SOCIAL_PLATFORMS.filter((p) => projectPlatformIds.has(p.id));

  if (projectPlatforms.length === 0) {
    return (
      <div className="mt-2 text-[11px] text-text-muted italic">
        Ce projet n&apos;a aucune plateforme configurée.{" "}
        <Link href={`/projects/${project.id}/edit`} className="text-accent-cyan hover:underline">
          Ajouter →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
      {projectPlatforms.map((p) => {
        const isSelected = selected === p.id;
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={clsx(
              "flex items-center gap-2 px-3 py-2 rounded-md border text-[12px] font-semibold transition-colors",
              isSelected
                ? "border-accent-cyan bg-accent-cyan/10 text-accent-cyan"
                : "border-border-subtle bg-bg-input text-text-secondary hover:border-accent-cyan"
            )}
          >
            <iconify-icon icon={p.icon} width="15" style={{ color: p.color }}></iconify-icon>
            <span className="flex-1 text-left truncate">{p.name}</span>
            {isSelected && <iconify-icon icon="lucide:check" width="12"></iconify-icon>}
          </button>
        );
      })}
    </div>
  );
}
