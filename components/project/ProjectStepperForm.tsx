"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, Label, Input, Textarea, PageHeader, Badge, Stepper } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { AssetLightbox } from "@/components/project/AssetLightbox";
import { useAddProject, useUpdateProject, flushProjectSync } from "@/lib/store/projects";
import { useFolderMode } from "@/lib/store/folder-mode";
import { toast } from "@/lib/store/toasts";
import { analyzeDescriptionWithAI, analyzeDesignWithAI, type AiAnalysisStage } from "@/lib/ai-analyzer";
import { DESCRIPTION_PROMPT, DESIGN_SYSTEM_PROMPT } from "@/lib/prompts";
import type { ParsedDescription, ParsedDesign, ProjectAsset, AssetKind, ProjectSocialPlatform, SocialPlatformId, Project } from "@/lib/fixtures/projects";
import { clsx } from "clsx";

type UploadState = "empty" | "reading" | "parsing" | "parsed";
type InputMode = "upload" | "paste";

const STEPS = [
  { label: "Identité + logo" },
  { label: "Description app" },
  { label: "Design system" },
  { label: "Réseaux sociaux" },
  { label: "Assets (optionnel)" },
];

const MAX_LOGO_MB = 2;
const MAX_ASSET_MB = 5;
const ACCEPTED_ASSET_MIME = /^(image\/(png|svg\+xml|jpeg|webp|gif)|video\/(mp4|webm)|audio\/(mpeg|wav|ogg))$/;

import { SOCIAL_PLATFORMS as PLATFORMS } from "@/lib/fixtures/social-platforms";

function classifyAsset(mimeType: string): AssetKind {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "other";
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}m${String(s).padStart(2, "0")}` : `${s}s`;
}

function computeAspectRatio(w: number, h: number): string {
  if (!w || !h) return "";
  const ratio = w / h;
  const common: Array<[string, number]> = [
    ["1:1", 1],
    ["16:9", 16 / 9],
    ["9:16", 9 / 16],
    ["4:3", 4 / 3],
    ["3:4", 3 / 4],
    ["4:5", 4 / 5],
    ["5:4", 5 / 4],
    ["21:9", 21 / 9],
    ["2:3", 2 / 3],
    ["3:2", 3 / 2],
  ];
  let best: [string, number] = common[0];
  let bestDiff = Math.abs(ratio - best[1]);
  for (const c of common) {
    const diff = Math.abs(ratio - c[1]);
    if (diff < bestDiff) { bestDiff = diff; best = c; }
  }
  if (bestDiff / best[1] < 0.05) return best[0];
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(w, h);
  return `${w / g}:${h / g}`;
}

async function extractAssetMeta(file: File): Promise<{ dimensions?: { width: number; height: number }; duration?: number; aspectRatio?: string }> {
  const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith("image/")) {
      // SVG : lecture width/height du markup si présents
      if (file.type === "image/svg+xml") {
        const text = await file.text();
        const wm = text.match(/\bwidth=["']?(\d+)/i);
        const hm = text.match(/\bheight=["']?(\d+)/i);
        if (wm && hm) {
          const w = parseInt(wm[1], 10);
          const h = parseInt(hm[1], 10);
          return { dimensions: { width: w, height: h }, aspectRatio: computeAspectRatio(w, h) };
        }
        return {};
      }
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("image load failed"));
        img.src = url;
      });
      return {
        dimensions: { width: img.naturalWidth, height: img.naturalHeight },
        aspectRatio: computeAspectRatio(img.naturalWidth, img.naturalHeight),
      };
    }
    if (file.type.startsWith("video/")) {
      const v = document.createElement("video");
      v.preload = "metadata";
      await new Promise<void>((resolve, reject) => {
        v.onloadedmetadata = () => resolve();
        v.onerror = () => reject(new Error("video load failed"));
        v.src = url;
      });
      return {
        dimensions: { width: v.videoWidth, height: v.videoHeight },
        duration: v.duration,
        aspectRatio: computeAspectRatio(v.videoWidth, v.videoHeight),
      };
    }
    if (file.type.startsWith("audio/")) {
      const a = document.createElement("audio");
      a.preload = "metadata";
      await new Promise<void>((resolve, reject) => {
        a.onloadedmetadata = () => resolve();
        a.onerror = () => reject(new Error("audio load failed"));
        a.src = url;
      });
      return { duration: a.duration };
    }
  } catch {
    // silent : on renvoie meta vide
  } finally {
    URL.revokeObjectURL(url);
  }
  return {};
}

export default function ProjectStepperForm({ editingProject }: { editingProject?: Project }) {
  const router = useRouter();
  const addProject = useAddProject();
  const updateProject = useUpdateProject();
  const folderStatus = useFolderMode((s) => s.status);
  const folderName = useFolderMode((s) => s.folderName);
  const isEdit = !!editingProject;

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1
  const [name, setName] = useState(editingProject?.name || "");
  const [nameError, setNameError] = useState<string | undefined>();
  const [logoUrl, setLogoUrl] = useState<string | undefined>(editingProject?.logoUrl);
  const [logoName, setLogoName] = useState<string | undefined>(editingProject?.logoUrl ? "logo actuel" : undefined);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Step 2
  const [descMode, setDescMode] = useState<InputMode>("upload");
  const [descState, setDescState] = useState<UploadState>(editingProject?.parsedDescription ? "parsed" : "empty");
  const [descFilename, setDescFilename] = useState(editingProject?.parsedDescription?.filename || "");
  const [descPaste, setDescPaste] = useState("");
  const [description, setDescription] = useState<ParsedDescription | null>(editingProject?.parsedDescription || null);
  const descInputRef = useRef<HTMLInputElement>(null);

  // Step 3
  const [designMode, setDesignMode] = useState<InputMode>("upload");
  const [designState, setDesignState] = useState<UploadState>(editingProject?.parsedDesign ? "parsed" : "empty");
  const [designFilename, setDesignFilename] = useState(editingProject?.parsedDesign?.filename || "");
  const [designPaste, setDesignPaste] = useState("");
  const [design, setDesign] = useState<ParsedDesign | null>(editingProject?.parsedDesign || null);
  const designInputRef = useRef<HTMLInputElement>(null);

  // Preview tabs — bascule automatiquement selon l'étape courante
  const [previewTab, setPreviewTab] = useState<"overview" | "brand" | "design" | "social" | "assets">("overview");

  useEffect(() => {
    const map: Record<number, typeof previewTab> = {
      1: "overview",
      2: "brand",
      3: "design",
      4: "social",
      5: "assets",
    };
    setPreviewTab(map[step]);
  }, [step]);

  // Stage courant de l'analyse IA (pour affichage du spinner détaillé)
  const [aiStage, setAiStage] = useState<AiAnalysisStage | null>(null);

  // Step 4 - Réseaux sociaux
  const [socialPlatforms, setSocialPlatforms] = useState<ProjectSocialPlatform[]>(editingProject?.socialPlatforms || []);

  const togglePlatform = (id: SocialPlatformId) => {
    setSocialPlatforms((prev) => {
      const exists = prev.find((p) => p.id === id);
      if (exists) return prev.filter((p) => p.id !== id);
      return [...prev, { id, handle: "", isPrimary: prev.length === 0 }];
    });
  };
  const updatePlatform = (id: SocialPlatformId, patch: Partial<ProjectSocialPlatform>) => {
    setSocialPlatforms((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };
  const setPrimaryPlatform = (id: SocialPlatformId) => {
    setSocialPlatforms((prev) => prev.map((p) => ({ ...p, isPrimary: p.id === id })));
  };

  // État de synchronisation avec le store (edit uniquement)
  const [autoSaveState, setAutoSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashSaved = () => {
    setAutoSaveState("saved");
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setAutoSaveState("idle"), 2000);
  };

  // Handlers d'édition inline dans les previews
  const patchDescription = (patch: Partial<ParsedDescription>) => {
    setDescription((prev) => {
      const next = { ...(prev ?? {}), ...patch } as ParsedDescription;
      // Auto-save en mode edit
      if (isEdit && editingProject) {
        setAutoSaveState("saving");
        updateProject(editingProject.id, { parsedDescription: next });
        setTimeout(flashSaved, 200);
      }
      return next;
    });
    if (descState !== "parsed") setDescState("parsed");
  };
  const patchDesign = (patch: Partial<ParsedDesign>) => {
    setDesign((prev) => {
      const next = { ...(prev ?? {}), ...patch } as ParsedDesign;
      if (isEdit && editingProject) {
        setAutoSaveState("saving");
        updateProject(editingProject.id, {
          parsedDesign: next,
          // Si la palette change, mettre à jour aussi la couleur brand
          color: pickBrandColor(next),
        });
        setTimeout(flashSaved, 200);
      }
      return next;
    });
    if (designState !== "parsed") setDesignState("parsed");
  };

  // Step 5 - Assets
  const [assets, setAssets] = useState<ProjectAsset[]>(editingProject?.assets || []);
  const assetsInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);

  const handleAssetsUpload = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    let rejectedCount = 0;

    for (const file of arr) {
      if (!ACCEPTED_ASSET_MIME.test(file.type)) {
        rejectedCount++;
        continue;
      }
      if (file.size > MAX_ASSET_MB * 1024 * 1024) {
        rejectedCount++;
        toast.error("Fichier trop lourd", `${file.name} · max ${MAX_ASSET_MB} MB`);
        continue;
      }

      const [dataUrl, meta] = await Promise.all([
        new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.onerror = () => reject(new Error("read failed"));
          r.readAsDataURL(file);
        }),
        extractAssetMeta(file),
      ]);

      const asset: ProjectAsset = {
        id: `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        displayName: file.name.replace(/\.[^.]+$/, ""),
        description: "",
        url: dataUrl,
        kind: classifyAsset(file.type),
        size: file.size,
        mimeType: file.type,
        dimensions: meta.dimensions,
        duration: meta.duration,
        aspectRatio: meta.aspectRatio,
      };
      setAssets((prev) => [asset, ...prev]);
    }

    if (rejectedCount > 0 && arr.length === rejectedCount) {
      toast.error("Format non supporté", "PNG, SVG, JPG, WebP, GIF, MP4, WebM, MP3, WAV, OGG acceptés.");
    }
  };

  const removeAsset = (id: string) => setAssets((prev) => prev.filter((a) => a.id !== id));
  const updateAsset = (id: string, patch: Partial<ProjectAsset>) =>
    setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const handleLogoUpload = async (file: File) => {
    if (!/^image\/(png|svg\+xml|jpeg|webp)$/.test(file.type)) {
      toast.error("Format non supporté", "PNG, SVG, JPG ou WebP attendu.");
      return;
    }
    if (file.size > MAX_LOGO_MB * 1024 * 1024) {
      toast.error("Fichier trop lourd", `Max ${MAX_LOGO_MB} MB pour le logo.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
      setLogoName(file.name);
      toast.success("Logo importé", file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleMdFile = async (kind: "desc" | "design", file: File) => {
    const name = file.name.toLowerCase();
    const ok = name.endsWith(".yaml") ||
      name.endsWith(".yml") ||
      file.type === "text/yaml" ||
      file.type === "application/x-yaml" ||
      file.type === "text/plain";
    if (!ok) {
      toast.error("Format non supporté", `Attendu : .yaml. Reçu : ${file.name}`);
      return;
    }
    if (kind === "desc") { setDescFilename(file.name); setDescState("reading"); }
    else { setDesignFilename(file.name); setDesignState("reading"); }
    const raw = await file.text();
    processRaw(kind, raw, file.name);
  };

  const processRaw = async (kind: "desc" | "design", raw: string, filename: string) => {
    if (kind === "desc") setDescState("parsing");
    else setDesignState("parsing");
    try {
      if (kind === "desc") {
        const parsed = await analyzeDescriptionWithAI(raw, filename, {
          onStage: setAiStage,
        });
        setDescription(parsed);
        setDescState("parsed");
        setAiStage(null);
        toast.success("YAML parsé", `Description extraite de ${filename}`);
      } else {
        const parsed = await analyzeDesignWithAI(raw, filename, {
          onStage: setAiStage,
        });
        setDesign(parsed);
        setDesignState("parsed");
        setAiStage(null);
        toast.success("YAML parsé", `Design system extrait de ${filename}`);
      }
    } catch (e) {
      setAiStage(null);
      if (kind === "desc") setDescState("empty");
      else setDesignState("empty");
      toast.error("YAML invalide", String(e));
    }
  };

  const analyzePaste = (kind: "desc" | "design") => {
    const raw = kind === "desc" ? descPaste : designPaste;
    if (!raw.trim() || raw.trim().length < 40) {
      toast.error("Texte trop court", "Colle au moins 40 caractères de YAML valide.");
      return;
    }
    const filename = kind === "desc" ? "description-collee.yaml" : "design-system-colle.yaml";
    if (kind === "desc") { setDescFilename(filename); setDescState("parsing"); }
    else { setDesignFilename(filename); setDesignState("parsing"); }
    processRaw(kind, raw, filename);
  };

  const goNext = () => {
    if (step === 1) {
      if (!name.trim() || name.trim().length < 2) {
        setNameError("Le nom du projet est obligatoire (2 caractères min).");
        return;
      }
      setNameError(undefined);
      setStep(2);
      return;
    }
    if (step === 2) {
      if (descState !== "parsed") {
        toast.error("Description requise", "Upload le .yaml généré par l'IA ou colle son contenu, puis Analyser.");
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (designState !== "parsed") {
        toast.error("Design system requis", "Upload le .yaml généré par l'IA ou colle son contenu, puis Analyser.");
        return;
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      if (socialPlatforms.length === 0) {
        toast.error("Réseaux requis", "Sélectionne au moins 1 plateforme où ta brand est présente.");
        return;
      }
      setStep(5);
      return;
    }
  };

  const goPrev = () => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : s));

  const brandColor = pickBrandColor(design);
  const brandTone = description?.toneOfVoice || "à définir";
  const brandPitch = description?.pitch;
  const brandDescription =
    description?.pitch?.slice(0, 220) ||
    description?.positioning?.slice(0, 220) ||
    description?.problem?.slice(0, 220) ||
    description?.mission?.slice(0, 220) ||
    description?.targetAudience?.slice(0, 220) ||
    "Description à préciser après upload du .md";

  const canCreate =
    name.trim().length >= 2 &&
    descState === "parsed" &&
    designState === "parsed" &&
    socialPlatforms.length > 0;

  const submit = async () => {
    if (!canCreate) {
      toast.error("Étapes incomplètes", "Nom + description + design system requis.");
      return;
    }
    setSubmitting(true);
    const payload = {
      name: name.trim(),
      description: brandDescription,
      color: brandColor,
      brandTone,
      logoUrl,
      assets: assets.length ? assets : undefined,
      socialPlatforms: socialPlatforms.length ? socialPlatforms : undefined,
      parsedDescription: description ?? undefined,
      parsedDesign: design ?? undefined,
    };
    const folderConnected = folderStatus === "connected" && folderName && folderName !== "(navigateur seul)";
    const folderSuffix = folderConnected ? ` — écrit dans ${folderName}` : "";

    if (isEdit && editingProject) {
      const loadingId = toast.loading("Enregistrement…", folderConnected ? `Écriture dans ${folderName}` : "Sauvegarde locale");
      updateProject(editingProject.id, payload);
      try {
        await flushProjectSync(editingProject.id, "project-updated");
        toast.dismiss(loadingId);
        toast.success("Projet mis à jour", `${name.trim()}${folderSuffix}`);
        router.push(`/projects/${editingProject.id}`);
      } catch (e) {
        toast.dismiss(loadingId);
        toast.error("Écriture échouée", e instanceof Error ? e.message : String(e));
        setSubmitting(false);
      }
    } else {
      const loadingId = toast.loading("Création du projet…", folderConnected ? `Écriture dans ${folderName}` : "Sauvegarde locale");
      const id = addProject(payload);
      try {
        await flushProjectSync(id, "project-created");
        toast.dismiss(loadingId);
        toast.success("Projet créé", `${name.trim()}${folderSuffix}`);
        router.push(`/projects/${id}`);
      } catch (e) {
        toast.dismiss(loadingId);
        toast.error("Écriture échouée", e instanceof Error ? e.message : String(e));
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="fixed top-[3.5rem] left-[15rem] right-0 bottom-0 flex overflow-hidden bg-bg-base">
      {/* ============ COLONNE FORM (gauche) : header + form + CTA scopés ici ============ */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Header scopé à la colonne form */}
        <div className="flex-none bg-bg-base border-b border-border-subtle px-8 pt-4 pb-3">
          <div className="flex items-center gap-2 mb-3 text-[12px] text-text-muted">
            <Link href="/" className="hover:text-accent-cyan transition-colors">Dashboard</Link>
            <iconify-icon icon="lucide:chevron-right" width="12"></iconify-icon>
            {isEdit && editingProject && (
              <>
                <Link href={`/projects/${editingProject.id}`} className="hover:text-accent-cyan transition-colors">{editingProject.name}</Link>
                <iconify-icon icon="lucide:chevron-right" width="12"></iconify-icon>
                <span>Modifier</span>
              </>
            )}
            {!isEdit && <span>Nouveau projet</span>}
          </div>
          <PageHeader
            title={isEdit ? `Modifier · ${editingProject?.name}` : "Nouveau projet"}
            subtitle={isEdit
              ? "Modifie n'importe quelle étape — chaque champ peut être écrasé, les fichiers .md re-uploadés."
              : "5 étapes : identité + logo, description, design system, réseaux, assets (optionnels). L'IA parse les MD et populate le projet automatiquement."}
            actions={
              <Button variant="ghost" onClick={() => router.back()}>
                <iconify-icon icon="lucide:arrow-left" width="14"></iconify-icon>
                Retour
              </Button>
            }
          />
          <div className="mt-3">
            <Stepper
              steps={STEPS}
              current={step}
              clickableAllSteps={isEdit}
              onStepClick={(num) => setStep(num as 1 | 2 | 3 | 4 | 5)}
            />
          </div>
        </div>

        {/* Contenu form scrollable */}
        <div className="flex-1 min-h-0 overflow-y-auto px-8 py-4">
          {step === 1 && (
            <div className="flex flex-col gap-4">
              <Card className={clsx(nameError && "border-danger/60")} data-error={!!nameError}>
                <Label>Nom du projet</Label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError && e.target.value.trim().length >= 2) setNameError(undefined);
                  }}
                  placeholder="Ex : Deutsch Exam, Alter Ego, Marque perso…"
                  className={clsx("text-[14px]", nameError && "border-danger focus:border-danger")}
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && goNext()}
                />
                {nameError && (
                  <div className="flex items-center gap-1.5 text-[12px] text-danger mt-2">
                    <iconify-icon icon="lucide:alert-circle" width="12"></iconify-icon>
                    {nameError}
                  </div>
                )}
                <p className="text-[11px] text-text-muted mt-3 m-0">
                  Ce nom apparaîtra dans la sidebar et sur chaque brief. Éditable plus tard.
                </p>
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="m-0 text-[14px] font-bold flex items-center gap-2">
                    <iconify-icon icon="lucide:image" width="16" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
                    Logo (optionnel)
                  </h4>
                  {logoUrl && (
                    <button
                      onClick={() => { setLogoUrl(undefined); setLogoName(undefined); }}
                      className="text-[11px] text-text-muted hover:text-danger flex items-center gap-1"
                    >
                      <iconify-icon icon="lucide:x" width="12"></iconify-icon>
                      Retirer
                    </button>
                  )}
                </div>
                <p className="text-[12px] text-text-secondary m-0 mb-3">
                  PNG, SVG, JPG ou WebP. Max {MAX_LOGO_MB} MB. Utilisé dans le header du projet et les previews.
                </p>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                  }}
                />

                {!logoUrl ? (
                  <LogoDropzone onFile={handleLogoUpload} onClick={() => logoInputRef.current?.click()} />
                ) : (
                  <div className="flex items-center gap-4 p-4 bg-bg-input border border-border-subtle rounded-lg">
                    <div className="w-20 h-20 rounded-md bg-white p-2 flex items-center justify-center border border-border-strong">
                      <img src={logoUrl} alt="logo" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold truncate">{logoName}</div>
                      <div className="text-[11px] text-text-muted">Logo importé — apparaîtra sur la page projet</div>
                      <button
                        onClick={() => logoInputRef.current?.click()}
                        className="text-[11px] text-accent-cyan hover:underline mt-1"
                      >
                        Remplacer
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <PromptBox
                title="Prompt pour générer description.yaml"
                hint="Copie ce prompt, colle-le dans Cursor / Claude / ChatGPT / Codex avec ton README ou landing en contexte. L'IA sort un YAML strict à coller ci-dessous — aucune analyse IA côté app, juste un parse déterministe."
                prompt={DESCRIPTION_PROMPT}
              />

              <InputCard
                title="Description app"
                icon="lucide:file-text"
                mode={descMode}
                onModeChange={setDescMode}
                state={descState}
                filename={descFilename}
                pasteValue={descPaste}
                onPasteChange={setDescPaste}
                onAnalyzePaste={() => analyzePaste("desc")}
                aiStage={aiStage}
                inputRef={descInputRef}
                onFile={(f) => handleMdFile("desc", f)}
                onReset={() => {
                  setDescState("empty");
                  setDescription(null);
                  setDescFilename("");
                  setDescPaste("");
                }}
              >
                {descState === "parsed" && description && <DescPreview data={description} />}
              </InputCard>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4">
              <PromptBox
                title="Prompt pour générer design-system.yaml"
                hint="Copie ce prompt, colle-le dans Cursor / Claude / ChatGPT / Codex avec ton tokens.css ou theme.ts en contexte. L'IA sort un YAML strict à coller — parse déterministe côté app, zéro heuristique."
                prompt={DESIGN_SYSTEM_PROMPT}
              />

              <InputCard
                title="Design system"
                icon="lucide:palette"
                mode={designMode}
                onModeChange={setDesignMode}
                state={designState}
                filename={designFilename}
                pasteValue={designPaste}
                onPasteChange={setDesignPaste}
                onAnalyzePaste={() => analyzePaste("design")}
                aiStage={aiStage}
                inputRef={designInputRef}
                onFile={(f) => handleMdFile("design", f)}
                onReset={() => {
                  setDesignState("empty");
                  setDesign(null);
                  setDesignFilename("");
                  setDesignPaste("");
                }}
              >
                {designState === "parsed" && design && <DesignPreview data={design} />}
              </InputCard>
            </div>
          )}

          {step === 4 && (
            <SocialPlatformsStep
              platforms={socialPlatforms}
              onToggle={togglePlatform}
              onUpdate={updatePlatform}
              onSetPrimary={setPrimaryPlatform}
            />
          )}

          {step === 5 && (
            <AssetsStep
              assets={assets}
              onAdd={handleAssetsUpload}
              onRemove={removeAsset}
              onUpdate={updateAsset}
              inputRef={assetsInputRef}
            />
          )}

        </div>

        {/* CTA scopée à la colonne form */}
        <div className="flex-none bg-bg-base border-t border-border-subtle px-8 py-3 flex items-center justify-between gap-4">
          <Button variant="ghost" onClick={goPrev} disabled={step === 1 || submitting}>
            <iconify-icon icon="lucide:arrow-left" width="14"></iconify-icon>
            Précédent
          </Button>
          <div className="text-[11px] text-text-muted font-mono">
            Étape {step} / 5
          </div>
          {step < 5 && (
            <Button variant="primary" onClick={goNext} disabled={submitting}>
              Suivant
              <iconify-icon icon="lucide:arrow-right" width="14"></iconify-icon>
            </Button>
          )}
          {step === 5 && (
            <Button variant="primary" onClick={submit} disabled={!canCreate || submitting}>
              {submitting ? (
                <>
                  <iconify-icon icon="lucide:loader-2" width="14" class="animate-spin"></iconify-icon>
                  {isEdit ? "Enregistrement…" : "Création…"}
                </>
              ) : (
                <>
                  <iconify-icon icon="lucide:check" width="14"></iconify-icon>
                  {isEdit ? "Enregistrer" : "Créer le projet"}
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* ============ COLONNE PREVIEW (droite) : indépendante, plein hauteur ============ */}
      <aside className={clsx(
        "flex-none flex flex-col border-l border-border-subtle overflow-hidden bg-bg-base transition-all",
        previewExpanded ? "w-[calc(100%-380px)]" : "w-[460px]"
      )}>
        {/* Header aside scopé */}
        <div className="flex-none bg-bg-base border-b border-border-subtle px-4 pt-3 pb-2 flex flex-col gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-2">
            <iconify-icon icon="lucide:eye" width="12" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
            Aperçu du projet
            {isEdit && autoSaveState === "saving" && (
              <Badge tone="info">
                <iconify-icon icon="lucide:loader-2" width="9" class="animate-spin"></iconify-icon>
                sauvegarde…
              </Badge>
            )}
            {isEdit && autoSaveState === "saved" && (
              <Badge tone="success">
                <iconify-icon icon="lucide:check" width="9"></iconify-icon>
                enregistré
              </Badge>
            )}
            {isEdit && autoSaveState === "idle" && (
              <span className="text-[9px] text-text-muted italic normal-case tracking-normal">
                auto-save actif
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 bg-bg-input rounded-md p-0.5 border border-border-subtle overflow-x-auto flex-1 min-w-0">
              <PreviewTabBtn id="overview" current={previewTab} onClick={setPreviewTab} icon="lucide:layout-dashboard">Aperçu</PreviewTabBtn>
              <PreviewTabBtn id="brand" current={previewTab} onClick={setPreviewTab} icon="lucide:message-square" done={descState === "parsed"}>Brand</PreviewTabBtn>
              <PreviewTabBtn id="design" current={previewTab} onClick={setPreviewTab} icon="lucide:palette" done={designState === "parsed"}>Design</PreviewTabBtn>
              <PreviewTabBtn id="social" current={previewTab} onClick={setPreviewTab} icon="lucide:share-2" count={socialPlatforms.length}>Réseaux</PreviewTabBtn>
              <PreviewTabBtn id="assets" current={previewTab} onClick={setPreviewTab} icon="lucide:folder" count={assets.length}>Assets</PreviewTabBtn>
            </div>
            <button
              onClick={() => setPreviewExpanded((v) => !v)}
              className="flex-shrink-0 w-8 h-8 rounded-md bg-bg-input border border-border-subtle text-text-secondary hover:text-accent-cyan hover:border-accent-cyan transition-colors flex items-center justify-center"
              title={previewExpanded ? "Réduire l'aperçu" : "Agrandir l'aperçu"}
            >
              <iconify-icon icon={previewExpanded ? "lucide:minimize-2" : "lucide:maximize-2"} width="14"></iconify-icon>
            </button>
          </div>
        </div>

        {/* Contenu tabs scrollable */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2">
          {previewTab === "overview" && (
            <OverviewTab
              name={name.trim()}
              pitch={brandPitch}
              fallback={brandDescription}
              logoUrl={logoUrl}
              brandColor={brandColor}
              description={description}
              design={design}
              hasName={name.trim().length >= 2}
              descParsed={descState === "parsed"}
              designParsed={designState === "parsed"}
              socialPlatforms={socialPlatforms}
              assets={assets}
            />
          )}
          {previewTab === "brand" && <BrandTab description={description} onChange={patchDescription} />}
          {previewTab === "design" && <DesignTab design={design} logoUrl={logoUrl} brandColor={brandColor} onChange={patchDesign} />}
          {previewTab === "social" && <SocialTab platforms={socialPlatforms} />}
          {previewTab === "assets" && <AssetsTab assets={assets} />}
        </div>
      </aside>
    </div>
  );
}

// ============ Tabs preview panel ============

function PreviewTabBtn({
  id,
  current,
  onClick,
  icon,
  count,
  done,
  children,
}: {
  id: "overview" | "brand" | "design" | "social" | "assets";
  current: string;
  onClick: (id: "overview" | "brand" | "design" | "social" | "assets") => void;
  icon: string;
  count?: number;
  done?: boolean;
  children: React.ReactNode;
}) {
  const active = id === current;
  return (
    <button
      onClick={() => onClick(id)}
      className={clsx(
        "text-[11px] px-2 py-1.5 rounded font-semibold transition-colors flex items-center gap-1 whitespace-nowrap",
        active ? "bg-accent-cyan text-bg-base" : "text-text-secondary hover:text-text-primary"
      )}
    >
      <iconify-icon icon={icon} width="11"></iconify-icon>
      {children}
      {typeof count === "number" && count > 0 && (
        <span className={clsx("ml-0.5 text-[9px] font-mono px-1 rounded", active ? "bg-bg-base/25" : "bg-bg-input")}>{count}</span>
      )}
      {done && (
        <iconify-icon icon="lucide:check" width="10" style={{ color: active ? "var(--c-bg-base)" : "var(--c-success)" }}></iconify-icon>
      )}
    </button>
  );
}

function OverviewTab({
  name,
  pitch,
  fallback,
  logoUrl,
  brandColor,
  description: descriptionProp,
  design: designProp,
  hasName,
  descParsed,
  designParsed,
  socialPlatforms: socialPlatformsProp,
  assets,
}: {
  name: string;
  pitch?: string;
  fallback: string;
  logoUrl?: string;
  brandColor: string;
  description: ParsedDescription | null;
  design: ParsedDesign | null;
  hasName: boolean;
  descParsed: boolean;
  designParsed: boolean;
  socialPlatforms: ProjectSocialPlatform[];
  assets: ProjectAsset[];
}) {
  // Pas de fallback démo : on n'affiche que les vraies données
  const description = descriptionProp;
  const design = designProp;
  const socialPlatforms = socialPlatformsProp;
  const effectiveLogoUrl = logoUrl;
  const effectiveBrandColor = brandColor;
  const displayName = name || "Nom du projet";
  const displayPitch = pitch;

  return (
    <Card className="overflow-hidden p-0">
      {/* Bandeau brand */}
      <div className="h-24 relative" style={{ background: effectiveBrandColor }}>
        {effectiveLogoUrl && (
          <div className="absolute bottom-3 left-4 w-14 h-14 rounded-md bg-white p-1.5 border-2 border-white shadow-md flex items-center justify-center">
            <img src={effectiveLogoUrl} alt="logo" className="max-w-full max-h-full object-contain" />
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="text-[20px] font-bold mb-1">{displayName}</div>
        {displayPitch && (
          <div className="text-[13px] text-text-primary font-semibold leading-snug mb-2">{displayPitch}</div>
        )}
        <div className={clsx(
          "text-[12px] leading-relaxed",
          pitch ? "text-text-muted line-clamp-3" : "text-text-secondary line-clamp-4 min-h-[50px]"
        )}>
          {pitch ? (description?.positioning || description?.problem || description?.mission || description?.targetAudience) : fallback}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <StatusBadge on={hasName} label="identité" />
          <StatusBadge on={!!logoUrl} label="logo" />
          <StatusBadge on={descParsed} label="description" />
          <StatusBadge on={designParsed} label="design" />
          <StatusBadge on={socialPlatforms.length > 0} label={`réseaux (${socialPlatforms.length})`} />
          <StatusBadge on={assets.length > 0} label={`assets (${assets.length})`} />
        </div>

        {/* Stats condensées — se remplissent au fur et à mesure */}
        {(description || design || socialPlatforms.length > 0 || assets.length > 0) && (
          <div className="mt-4 pt-3 border-t border-border-subtle grid grid-cols-4 gap-2">
            <StatChip icon="lucide:user-round" value={description?.personas?.length || 0} label="personas" />
            <StatChip icon="lucide:zap" value={description?.keyFeatures?.length || 0} label="features" />
            <StatChip icon="lucide:star" value={description?.uniqueSellingPoints?.length || 0} label="USP" />
            <StatChip icon="lucide:award" value={description?.socialProof?.length || 0} label="preuves" />
            <StatChip icon="lucide:paint-bucket" value={Object.keys(design?.colors || {}).length} label="couleurs" />
            <StatChip icon="lucide:type" value={design?.typographyScale?.length || 0} label="typo" />
            <StatChip icon="lucide:shapes" value={design?.components?.length || 0} label="composants" />
            <StatChip icon="lucide:folder" value={assets.length} label="assets" />
          </div>
        )}

        {description?.mission && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1 flex items-center gap-1">
              <iconify-icon icon="lucide:target" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Mission
            </div>
            <div className="text-[12px] text-text-secondary italic leading-relaxed">{description.mission}</div>
          </div>
        )}

        {description?.toneOfVoice && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1 flex items-center gap-1">
              <iconify-icon icon="lucide:mic" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Ton de voix
            </div>
            <div className="text-[12px] text-text-primary italic bg-bg-input px-2 py-1 rounded">« {description.toneOfVoice} »</div>
          </div>
        )}

        {description?.targetEmotions && description.targetEmotions.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:heart" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Émotions cibles
            </div>
            <div className="flex flex-wrap gap-1">
              {description.targetEmotions.map((e, i) => <Badge key={i} tone="cyan">{e}</Badge>)}
            </div>
          </div>
        )}

        {description?.personas && description.personas.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:users" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Personas ({description.personas.length})
            </div>
            <div className="flex flex-col gap-1.5">
              {description.personas.slice(0, 3).map((p, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px]">
                  <div className="w-6 h-6 rounded-full bg-accent-cyan/15 flex items-center justify-center text-[10px] font-bold text-accent-cyan flex-shrink-0 mt-0.5">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-text-primary">{p.name}</div>
                    <div className="text-text-secondary line-clamp-2 leading-snug">{p.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {description?.keyFeatures && description.keyFeatures.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:zap" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Top features
            </div>
            <ul className="m-0 p-0 list-none flex flex-col gap-1">
              {description.keyFeatures.slice(0, 3).map((f, i) => (
                <li key={i} className="text-[11px] text-text-secondary flex items-start gap-1.5">
                  <iconify-icon icon="lucide:check" width="10" style={{ color: "var(--c-success)" }} class="mt-1 flex-shrink-0"></iconify-icon>
                  <span className="line-clamp-2">{f}</span>
                </li>
              ))}
              {description.keyFeatures.length > 3 && (
                <li className="text-[10px] text-text-muted italic pl-4">+{description.keyFeatures.length - 3} autre(s)…</li>
              )}
            </ul>
          </div>
        )}

        {description?.preferredCTAs && description.preferredCTAs.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:mouse-pointer-click" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              CTA principal
            </div>
            <div className="text-[12px] font-semibold bg-accent-cyan/15 border border-accent-cyan text-accent-cyan text-center rounded px-3 py-2">
              {description.preferredCTAs[0]}
            </div>
          </div>
        )}

        {design?.colors && Object.keys(design.colors).length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:palette" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Palette ({Object.keys(design.colors).length})
            </div>
            <div className="grid grid-cols-6 gap-1">
              {Object.entries(design.colors).slice(0, 12).map(([k, v]) => (
                <div key={k} className="flex flex-col items-center gap-0.5">
                  <div
                    className="w-full aspect-square rounded border border-border-strong"
                    style={{ background: v }}
                    title={`${k} · ${v}`}
                  />
                  <div className="text-[8px] font-mono text-text-muted truncate w-full text-center">{k.slice(0, 7)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {design?.fonts && (design.fonts.heading || design.fonts.body) && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:type" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Typo
            </div>
            <div className="grid grid-cols-2 gap-2">
              {design.fonts.heading && (
                <div className="p-2 bg-bg-input rounded">
                  <div className="text-[9px] text-text-muted">heading</div>
                  <div className="text-[14px] font-bold leading-none mt-0.5" style={{ fontFamily: design.fonts.heading }}>{design.fonts.heading}</div>
                </div>
              )}
              {design.fonts.body && (
                <div className="p-2 bg-bg-input rounded">
                  <div className="text-[9px] text-text-muted">body</div>
                  <div className="text-[13px] leading-none mt-0.5" style={{ fontFamily: design.fonts.body }}>{design.fonts.body}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {socialPlatforms.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:share-2" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Réseaux ({socialPlatforms.length})
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              {socialPlatforms.map((p) => {
                const def = PLATFORMS.find((x) => x.id === p.id);
                if (!def) return null;
                return (
                  <div key={p.id} className="flex items-center gap-1 bg-bg-input px-1.5 py-1 rounded" title={p.handle || def.name}>
                    <iconify-icon icon={def.icon} width="14" style={{ color: def.color }}></iconify-icon>
                    {p.handle && <span className="text-[10px] font-mono text-text-secondary truncate max-w-[80px]">{p.handle}</span>}
                    {p.isPrimary && (
                      <iconify-icon icon="lucide:star" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {assets.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:folder" width="10" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
              Assets ({assets.length})
            </div>
            <div className="grid grid-cols-6 gap-1">
              {assets.slice(0, 12).map((a) => (
                <AssetThumb key={a.id} asset={a} small />
              ))}
              {assets.length > 12 && (
                <div className="aspect-square rounded bg-bg-input border border-border-subtle flex items-center justify-center text-[10px] text-text-muted font-mono">
                  +{assets.length - 12}
                </div>
              )}
            </div>
          </div>
        )}

        {description?.signaturePhrases && description.signaturePhrases.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border-subtle">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1">
              <iconify-icon icon="lucide:quote" width="10" style={{ color: "var(--c-warning)" }}></iconify-icon>
              Signature
            </div>
            <div className="text-[13px] font-semibold text-text-primary italic bg-warning/5 border border-warning/20 p-2 rounded">
              « {description.signaturePhrases[0]} »
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function StatChip({ icon, value, label }: { icon: string; value: number; label: string }) {
  const active = value > 0;
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center p-1.5 rounded border transition-all",
        active
          ? "bg-accent-cyan/10 border-accent-cyan/30 text-accent-cyan"
          : "bg-bg-input border-border-subtle text-text-muted"
      )}
      title={label}
    >
      <div className="flex items-center gap-1">
        <iconify-icon icon={icon} width="10"></iconify-icon>
        <span className="text-[13px] font-bold font-mono leading-none">{value}</span>
      </div>
      <div className="text-[8px] font-mono uppercase tracking-wider mt-0.5">{label}</div>
    </div>
  );
}

function StatusBadge({ on, label }: { on: boolean; label: string }) {
  return (
    <Badge tone={on ? "success" : "neutral"}>
      {on && <iconify-icon icon="lucide:check" width="10"></iconify-icon>}
      {label}
    </Badge>
  );
}

// Description a été analysée si le parser a tourné (description !== null).
// Le tab s'affiche avec ce qui a été extrait, même si peu. Si rien n'a été
// extrait, une bannière warning explique que le YAML ne suit pas le schéma.
function hasBeenParsedDescription(d: ParsedDescription | null): boolean {
  return d !== null;
}

function countDescriptionFields(d: ParsedDescription): number {
  const scalars = [d.pitch, d.mission, d.problem, d.positioning, d.targetAudience, d.toneOfVoice, d.toneReferences, d.originStory, d.businessModel, d.briefContext];
  const lists = [d.personas, d.targetEmotions, d.rationalBenefits, d.emotionalBenefits, d.keyFeatures, d.uniqueSellingPoints, d.socialProof, d.objections, d.preferredCTAs, d.competitors, d.wordsToUse, d.wordsToAvoid, d.signaturePhrases, d.languages, d.markets];
  return scalars.filter(Boolean).length + lists.filter((l) => l && l.length > 0).length;
}

function hasBeenParsedDesign(d: ParsedDesign | null): boolean {
  return d !== null;
}

function countDesignFields(d: ParsedDesign): number {
  let n = 0;
  if (Object.keys(d.colors || {}).length > 0) n++;
  if (d.fonts?.heading || d.fonts?.body || d.fonts?.mono) n++;
  if (Object.keys(d.spacing || {}).length > 0) n++;
  if (Object.keys(d.radius || {}).length > 0) n++;
  if (Object.keys(d.shadows || {}).length > 0) n++;
  if (Object.keys(d.borders || {}).length > 0) n++;
  if (Object.keys(d.breakpoints || {}).length > 0) n++;
  if (d.motion || (d.motionTokens && d.motionTokens.length > 0)) n++;
  if (d.typographyScale && d.typographyScale.length > 0) n++;
  if (d.iconLibrary) n++;
  if (d.components && d.components.length > 0) n++;
  return n;
}

// Aliases pour compat avec le code existant
const hasRealDescription = hasBeenParsedDescription;
const hasRealDesign = hasBeenParsedDesign;


function BrandTab({ description: descriptionProp, onChange }: { description: ParsedDescription | null; onChange?: (patch: Partial<ParsedDescription>) => void }) {
  if (!hasRealDescription(descriptionProp)) {
    return (
      <Card className="p-5 text-center">
        <iconify-icon icon="lucide:message-square-off" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        <div className="text-[13px] font-semibold mt-2">Aucune description parsée</div>
        <div className="text-[11px] text-text-muted mt-1">Upload un .md ou colle du contenu à l'étape 2 pour voir la brand se remplir ici.</div>
      </Card>
    );
  }
  const description = descriptionProp as ParsedDescription;
  const fieldCount = countDescriptionFields(description);
  const setField = <K extends keyof ParsedDescription>(k: K, v: ParsedDescription[K]) => onChange?.({ [k]: v } as Partial<ParsedDescription>);

  return (
    <div className="flex flex-col gap-3">
      {fieldCount === 0 && (
        <Card className="p-4 border-warning/40 bg-warning/5">
          <div className="flex items-start gap-2">
            <iconify-icon icon="lucide:alert-triangle" width="16" style={{ color: "var(--c-warning)" }} class="flex-shrink-0 mt-0.5"></iconify-icon>
            <div>
              <div className="text-[12px] font-bold text-warning">Le parser n'a extrait aucun champ</div>
              <div className="text-[11px] text-text-secondary mt-1 leading-relaxed">
                Ton YAML ne contient aucune clé du schéma. Vérifie que tu as bien les clés <span className="font-mono text-warning">pitch:</span>, <span className="font-mono text-warning">mission:</span>, <span className="font-mono text-warning">personas:</span>, etc.
                Copie le prompt ci-contre et régénère le YAML avec ton IA.
              </div>
            </div>
          </div>
        </Card>
      )}
      {fieldCount > 0 && fieldCount < 5 && (
        <Card className="p-3 border-info/40 bg-info/5">
          <div className="flex items-center gap-2 text-[11px] text-info">
            <iconify-icon icon="lucide:info" width="12"></iconify-icon>
            <span>Seulement <strong>{fieldCount}</strong> champ(s) présent(s) dans ton YAML. Ajoute les clés manquantes du template pour enrichir.</span>
          </div>
        </Card>
      )}

      {/* HERO PITCH */}
      {description.pitch && (
        <Card className="p-5 bg-gradient-to-br from-accent-cyan/10 to-transparent border-accent-cyan/30">
          <div className="text-[10px] font-bold uppercase tracking-widest text-accent-cyan mb-2">
            Pitch produit
          </div>
          <InlineEditableText
            value={description.pitch}
            onChange={(v) => setField("pitch", v)}
            multiline
            className="text-[18px] font-bold text-text-primary leading-tight px-1"
          />
        </Card>
      )}

      {/* MISSION + POSITIONING */}
      {(description.mission || description.positioning) && (
        <Card className="p-4 flex flex-col gap-4">
          {description.mission && (
            <div>
              <SectionTitle icon="lucide:target" label="Mission" />
              <InlineEditableText
                value={description.mission}
                onChange={(v) => setField("mission", v)}
                multiline
                className="text-[13px] text-text-primary italic leading-relaxed mt-2 px-1"
              />
            </div>
          )}
          {description.positioning && (
            <div className={clsx(description.mission && "border-t border-border-subtle pt-4")}>
              <SectionTitle icon="lucide:crosshair" label="Positionnement" />
              <InlineEditableText
                value={description.positioning}
                onChange={(v) => setField("positioning", v)}
                multiline
                className="text-[12px] text-text-primary font-medium bg-warning/5 border border-warning/30 p-3 rounded mt-2 leading-relaxed"
              />
            </div>
          )}
        </Card>
      )}

      {/* PROBLEM */}
      {description.problem && (
        <Card className="p-4 border-danger/30 bg-danger/5">
          <div className="flex items-center gap-2 mb-2">
            <iconify-icon icon="lucide:alert-triangle" width="14" style={{ color: "var(--c-danger)" }}></iconify-icon>
            <div className="text-[10px] font-bold uppercase tracking-widest text-danger">Problème résolu</div>
          </div>
          <InlineEditableText
            value={description.problem}
            onChange={(v) => setField("problem", v)}
            multiline
            className="text-[12px] text-text-primary leading-relaxed px-1"
          />
        </Card>
      )}

      {/* CIBLE + PERSONAS */}
      {(description.targetAudience || (description.personas && description.personas.length > 0)) && (
        <Card className="p-4 flex flex-col gap-3">
          {description.targetAudience && (
            <div>
              <SectionTitle icon="lucide:users" label="Cible principale" />
              <InlineEditableText
                value={description.targetAudience}
                onChange={(v) => setField("targetAudience", v)}
                multiline
                className="text-[12px] text-text-secondary mt-2 leading-relaxed px-1"
              />
            </div>
          )}
          {description.personas && description.personas.length > 0 && (
            <div className={clsx(description.targetAudience && "border-t border-border-subtle pt-3")}>
              <SectionTitle icon="lucide:user-round" label={`Personas (${description.personas.length})`} />
              <div className="grid grid-cols-1 gap-2 mt-2">
                {description.personas.map((p, i) => (
                  <div key={i} className="p-3 bg-bg-input rounded-lg border border-border-subtle hover:border-accent-cyan/40 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-cyan to-accent-cyan/50 flex items-center justify-center text-[16px] font-black text-bg-base flex-shrink-0">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-bold text-text-primary">{p.name}</div>
                        <div className="text-[11px] text-text-secondary leading-relaxed mt-0.5">{p.description}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TON + ÉMOTIONS */}
      {(description.toneOfVoice || (description.targetEmotions && description.targetEmotions.length > 0)) && (
        <Card className="p-4 flex flex-col gap-3">
          {description.toneOfVoice && (
            <div>
              <SectionTitle icon="lucide:mic" label="Ton de voix" />
              <InlineEditableText
                value={description.toneOfVoice}
                onChange={(v) => setField("toneOfVoice", v)}
                className="text-[14px] text-text-primary italic font-semibold bg-accent-cyan/10 border-l-4 border-accent-cyan pl-3 py-2 mt-2 rounded-r"
              />
              <InlineEditableText
                value={description.toneReferences}
                onChange={(v) => setField("toneReferences", v)}
                placeholder="Références de ton (optionnel)…"
                multiline
                className="text-[11px] text-text-muted italic mt-2 leading-relaxed px-1"
              />
            </div>
          )}
          {description.targetEmotions && description.targetEmotions.length > 0 && (
            <div className={clsx(description.toneOfVoice && "border-t border-border-subtle pt-3")}>
              <SectionTitle icon="lucide:heart" label={`Émotions à faire ressentir (${description.targetEmotions.length})`} />
              <div className="mt-2">
                <InlineEditableBullets
                  values={description.targetEmotions}
                  onChange={(v) => setField("targetEmotions", v)}
                  bulletIcon="lucide:heart"
                  bulletColor="var(--c-accent-cyan)"
                  itemClassName="text-[12px] text-accent-cyan"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* BÉNÉFICES : rationnels vs émotionnels côte à côte */}
      {((description.rationalBenefits && description.rationalBenefits.length > 0) || (description.emotionalBenefits && description.emotionalBenefits.length > 0)) && (
        <Card className="p-4">
          <SectionTitle icon="lucide:sparkles" label="Bénéfices" />
          <div className="grid grid-cols-1 gap-3 mt-3">
            {description.rationalBenefits && description.rationalBenefits.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-success mb-2 flex items-center gap-1.5">
                  <iconify-icon icon="lucide:trending-up" width="11"></iconify-icon>
                  Rationnels ({description.rationalBenefits.length})
                </div>
                <InlineEditableBullets
                  values={description.rationalBenefits}
                  onChange={(v) => setField("rationalBenefits", v)}
                  bulletIcon="lucide:check-circle-2"
                  bulletColor="var(--c-success)"
                  itemClassName="text-[11px] text-text-primary"
                />
              </div>
            )}
            {description.emotionalBenefits && description.emotionalBenefits.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-accent-cyan mb-2 flex items-center gap-1.5">
                  <iconify-icon icon="lucide:heart" width="11"></iconify-icon>
                  Émotionnels ({description.emotionalBenefits.length})
                </div>
                <InlineEditableBullets
                  values={description.emotionalBenefits}
                  onChange={(v) => setField("emotionalBenefits", v)}
                  bulletIcon="lucide:sparkle"
                  bulletColor="var(--c-accent-cyan)"
                  itemClassName="text-[11px] text-text-primary italic"
                />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* FEATURES */}
      {description.keyFeatures && description.keyFeatures.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:zap" label={`Features clés (${description.keyFeatures.length})`} />
          <div className="mt-3">
            <InlineEditableBullets
              values={description.keyFeatures}
              onChange={(v) => setField("keyFeatures", v)}
              bulletIcon="lucide:zap"
              bulletColor="var(--c-accent-cyan)"
              itemClassName="text-[12px] text-text-primary"
            />
          </div>
        </Card>
      )}

      {/* USP + PREUVES SOCIALES */}
      {((description.uniqueSellingPoints && description.uniqueSellingPoints.length > 0) || (description.socialProof && description.socialProof.length > 0)) && (
        <Card className="p-4 flex flex-col gap-3">
          {description.uniqueSellingPoints && description.uniqueSellingPoints.length > 0 && (
            <div>
              <SectionTitle icon="lucide:star" label={`USP · différenciation (${description.uniqueSellingPoints.length})`} />
              <div className="mt-2">
                <InlineEditableBullets
                  values={description.uniqueSellingPoints}
                  onChange={(v) => setField("uniqueSellingPoints", v)}
                  bulletIcon="lucide:star"
                  bulletColor="var(--c-warning)"
                  itemClassName="text-[12px] text-text-primary font-medium"
                />
              </div>
            </div>
          )}
          {description.socialProof && description.socialProof.length > 0 && (
            <div className={clsx(description.uniqueSellingPoints && "border-t border-border-subtle pt-3")}>
              <SectionTitle icon="lucide:award" label={`Preuves sociales (${description.socialProof.length})`} />
              <div className="mt-2">
                <InlineEditableBullets
                  values={description.socialProof}
                  onChange={(v) => setField("socialProof", v)}
                  bulletIcon="lucide:award"
                  bulletColor="var(--c-warning)"
                  itemClassName="text-[11px] text-text-primary font-medium"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* OBJECTIONS */}
      {description.objections && description.objections.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:message-circle-warning" label={`Objections + contre-arguments (${description.objections.length})`} />
          <div className="flex flex-col gap-2 mt-3">
            {description.objections.map((o, i) => (
              <div key={i} className="p-3 bg-bg-input rounded-lg border border-border-subtle overflow-hidden">
                <div className="flex items-start gap-2 mb-1.5">
                  <div className="w-5 h-5 rounded-full bg-danger/15 border border-danger/40 flex items-center justify-center text-[10px] font-bold text-danger flex-shrink-0">
                    !
                  </div>
                  <div className="text-[12px] text-danger font-semibold leading-snug">{o.objection}</div>
                </div>
                {o.counter && (
                  <div className="flex items-start gap-2 pl-7">
                    <iconify-icon icon="lucide:arrow-right" width="12" style={{ color: "var(--c-success)" }} class="mt-0.5 flex-shrink-0"></iconify-icon>
                    <div className="text-[11px] text-success leading-snug">{o.counter}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* CTAs */}
      {description.preferredCTAs && description.preferredCTAs.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:mouse-pointer-click" label={`Call-to-actions (${description.preferredCTAs.length})`} />
          <div className="mt-3">
            <InlineEditableBullets
              values={description.preferredCTAs}
              onChange={(v) => setField("preferredCTAs", v)}
              bulletIcon="lucide:mouse-pointer-click"
              bulletColor="var(--c-accent-cyan)"
              itemClassName="text-[12px] text-text-primary font-semibold"
            />
          </div>
        </Card>
      )}

      {/* STORYTELLING */}
      {description.originStory && (
        <Card className="p-4 bg-gradient-to-br from-warning/5 to-transparent">
          <SectionTitle icon="lucide:book-open" label="Storytelling · origine" />
          <div className="mt-3 relative pl-5">
            <div className="absolute left-0 top-0 text-[32px] leading-none text-warning font-serif">"</div>
            <InlineEditableText
              value={description.originStory}
              onChange={(v) => setField("originStory", v)}
              multiline
              className="text-[12px] text-text-primary italic leading-relaxed"
            />
          </div>
        </Card>
      )}

      {/* CONCURRENTS */}
      {description.competitors && description.competitors.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:swords" label={`Concurrents (${description.competitors.length})`} />
          <div className="mt-3">
            <InlineEditableBullets
              values={description.competitors}
              onChange={(v) => setField("competitors", v)}
              bulletIcon="lucide:swords"
              bulletColor="var(--c-warning)"
              itemClassName="text-[12px] text-text-primary"
            />
          </div>
        </Card>
      )}

      {/* VOCABULAIRE : green/red columns */}
      {(description.wordsToUse || description.wordsToAvoid) && (
        <Card className="p-4">
          <SectionTitle icon="lucide:type" label="Vocabulaire signature" />
          <div className="grid grid-cols-1 gap-3 mt-3">
            {description.wordsToUse && (
              <div className="p-3 bg-success/5 border border-success/30 rounded-lg">
                <div className="text-[10px] font-bold uppercase tracking-widest text-success mb-2 flex items-center gap-1.5">
                  <iconify-icon icon="lucide:thumbs-up" width="11"></iconify-icon>
                  À privilégier ({description.wordsToUse.length})
                </div>
                <InlineEditableBullets
                  values={description.wordsToUse}
                  onChange={(v) => setField("wordsToUse", v)}
                  bulletIcon="lucide:plus"
                  bulletColor="var(--c-success)"
                  itemClassName="text-[11px] text-success font-medium"
                />
              </div>
            )}
            {description.wordsToAvoid && (
              <div className="p-3 bg-danger/5 border border-danger/30 rounded-lg">
                <div className="text-[10px] font-bold uppercase tracking-widest text-danger mb-2 flex items-center gap-1.5">
                  <iconify-icon icon="lucide:thumbs-down" width="11"></iconify-icon>
                  À éviter ({description.wordsToAvoid.length})
                </div>
                <InlineEditableBullets
                  values={description.wordsToAvoid}
                  onChange={(v) => setField("wordsToAvoid", v)}
                  bulletIcon="lucide:x"
                  bulletColor="var(--c-danger)"
                  itemClassName="text-[11px] text-danger font-medium line-through decoration-danger/60"
                />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* PHRASES SIGNATURES */}
      {description.signaturePhrases && description.signaturePhrases.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:quote" label={`Phrases signatures (${description.signaturePhrases.length})`} />
          <div className="mt-3">
            <InlineEditableBullets
              values={description.signaturePhrases}
              onChange={(v) => setField("signaturePhrases", v)}
              bulletIcon="lucide:quote"
              bulletColor="var(--c-warning)"
              itemClassName="text-[13px] text-text-primary italic font-semibold"
            />
          </div>
        </Card>
      )}

      {/* BUSINESS + PORTÉE */}
      {(description.businessModel || description.languages || description.markets) && (
        <Card className="p-4 flex flex-col gap-3">
          {description.businessModel && (
            <div>
              <SectionTitle icon="lucide:dollar-sign" label="Modèle éco" />
              <InlineEditableText
                value={description.businessModel}
                onChange={(v) => setField("businessModel", v)}
                multiline
                className="text-[12px] text-text-primary bg-success/5 border border-success/30 p-3 rounded mt-2 leading-relaxed"
              />
            </div>
          )}
          {(description.languages || description.markets) && (
            <div className={clsx(description.businessModel && "border-t border-border-subtle pt-3")}>
              <SectionTitle icon="lucide:globe" label="Portée géographique" />
              <div className="grid grid-cols-2 gap-3 mt-2">
                {description.languages && (
                  <div>
                    <div className="text-[10px] font-semibold text-text-muted mb-1.5 uppercase tracking-wider">Langues</div>
                    <div className="flex flex-wrap gap-1">
                      {description.languages.map((l) => (
                        <span key={l} className="text-[11px] font-mono font-bold px-2 py-1 rounded bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/40">
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {description.markets && (
                  <div>
                    <div className="text-[10px] font-semibold text-text-muted mb-1.5 uppercase tracking-wider">Marchés</div>
                    <div className="flex flex-wrap gap-1">
                      {description.markets.map((m) => (
                        <span key={m} className="text-[11px] font-mono px-2 py-1 rounded bg-bg-input text-text-secondary border border-border-subtle">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* CONTEXTE BRIEF */}
      {description.briefContext && (
        <Card className="p-4 border-warning/30 bg-warning/5">
          <div className="flex items-center gap-2 mb-2">
            <iconify-icon icon="lucide:calendar-clock" width="14" style={{ color: "var(--c-warning)" }}></iconify-icon>
            <div className="text-[10px] font-bold uppercase tracking-widest text-warning">Contexte du brief</div>
          </div>
          <InlineEditableText
            value={description.briefContext}
            onChange={(v) => setField("briefContext", v)}
            multiline
            className="text-[12px] text-text-primary leading-relaxed px-1"
          />
        </Card>
      )}
    </div>
  );
}

function classifyColors(colors: Record<string, string>) {
  const primary: Array<[string, string]> = [];
  const semantic: Array<[string, string]> = [];
  const neutral: Array<[string, string]> = [];
  const other: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(colors)) {
    const low = k.toLowerCase();
    if (/^(primary|accent|brand)/.test(low)) primary.push([k, v]);
    else if (/(success|danger|error|info|warning|ok)/.test(low)) semantic.push([k, v]);
    else if (/(dark|white|black|body|app|surface|neutral|ink|bg|border)/.test(low)) neutral.push([k, v]);
    else other.push([k, v]);
  }
  return { primary, semantic, neutral, other };
}

function ColorSwatch({ name, hex, big }: { name: string; hex: string; big?: boolean }) {
  const isLight = hexIsLight(hex);
  return (
    <div className="rounded-lg overflow-hidden border border-border-subtle shadow-sm">
      <div
        className={clsx("w-full flex items-end p-2", big ? "h-24" : "h-14")}
        style={{ background: hex }}
      >
        <span
          className={clsx("text-[9px] font-mono font-bold uppercase tracking-wider", isLight ? "text-black/60" : "text-white/70")}
        >
          {hex}
        </span>
      </div>
      <div className="bg-bg-input px-2 py-1">
        <div className="text-[10px] font-mono font-semibold text-text-primary truncate" title={name}>{name}</div>
      </div>
    </div>
  );
}

function hexIsLight(hex: string): boolean {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return false;
  const v = parseInt(m[1], 16);
  const r = (v >> 16) & 0xff;
  const g = (v >> 8) & 0xff;
  const b = v & 0xff;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 180;
}

function DesignTab({ design: designProp, logoUrl, brandColor, onChange }: { design: ParsedDesign | null; logoUrl?: string; brandColor: string; onChange?: (patch: Partial<ParsedDesign>) => void }) {
  if (!hasRealDesign(designProp)) {
    return (
      <Card className="p-5 text-center">
        <iconify-icon icon="lucide:palette" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        <div className="text-[13px] font-semibold mt-2">Aucun design system parsé</div>
        <div className="text-[11px] text-text-muted mt-1">Upload un .md ou colle du contenu à l'étape 3 pour voir le brand kit se remplir ici.</div>
      </Card>
    );
  }
  const fieldCount = countDesignFields(designProp as ParsedDesign);
  const design = designProp as ParsedDesign;
  const effectiveBrandColor = brandColor;
  const colors = design.colors || {};
  const { primary: primaryColors, semantic: semanticColors, neutral: neutralColors, other: otherColors } = classifyColors(colors);
  const primary = colors.primary || colors.accent || primaryColors[0]?.[1] || Object.values(colors)[0];
  const primaryShadow = colors["primary-shadow"] || colors["primary-hover"];
  const dangerShadow = colors["danger-shadow"];
  const successShadow = colors["success-shadow"];
  const dark = colors.dark || "#231F0F";
  const white = colors.white || "#FFFFFF";
  const surface = colors["app-bg"] || colors["body-bg"] || colors["dark-surface"] || white;
  const border = colors["neutral-border"] || "#E5E5E5";
  const inkMuted = "#6B7280";
  const headingFont = design.fonts?.heading || "inherit";
  const bodyFont = design.fonts?.body || "inherit";

  return (
    <div className="flex flex-col gap-3">
      {fieldCount === 0 && (
        <Card className="p-4 border-warning/40 bg-warning/5">
          <div className="flex items-start gap-2">
            <iconify-icon icon="lucide:alert-triangle" width="16" style={{ color: "var(--c-warning)" }} class="flex-shrink-0 mt-0.5"></iconify-icon>
            <div>
              <div className="text-[12px] font-bold text-warning">Le parser n'a extrait aucun token</div>
              <div className="text-[11px] text-text-secondary mt-1 leading-relaxed">
                Ton YAML ne contient aucune clé du schéma design. Vérifie que tu as bien les clés <span className="font-mono text-warning">colors:</span>, <span className="font-mono text-warning">fonts:</span>, <span className="font-mono text-warning">spacing:</span>, etc.
              </div>
            </div>
          </div>
        </Card>
      )}
      {fieldCount > 0 && fieldCount < 4 && (
        <Card className="p-3 border-info/40 bg-info/5">
          <div className="flex items-center gap-2 text-[11px] text-info">
            <iconify-icon icon="lucide:info" width="12"></iconify-icon>
            <span>Seulement <strong>{fieldCount}</strong> catégorie(s) de tokens présentes dans ton YAML. Ajoute les clés manquantes pour enrichir.</span>
          </div>
        </Card>
      )}
      {/* Cover brand kit */}
      <Card className="p-0 overflow-hidden">
        <div className="p-6 relative" style={{ background: effectiveBrandColor }}>
          <div className="flex items-center gap-4">
            {logoUrl && (
              <div className="w-20 h-20 rounded-xl bg-white p-2 border-2 border-white shadow-md flex items-center justify-center flex-shrink-0">
                <img src={logoUrl} alt="logo" className="max-w-full max-h-full object-contain" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-black/50">Brand kit</div>
              <div className="text-[22px] font-black text-black mt-0.5 leading-none" style={{ fontFamily: headingFont }}>
                Design system
              </div>
              <div className="text-[11px] text-black/60 mt-1">
                {Object.keys(colors).length} couleurs · {design.fonts?.heading ? "2+ fonts" : "0 fonts"} ·{" "}
                {(design.components?.length || 0)} composants
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Palette groupée par rôle */}
      {(primaryColors.length + semanticColors.length + neutralColors.length + otherColors.length) > 0 && (
        <Card className="p-4 flex flex-col gap-3">
          <SectionTitle icon="lucide:palette" label={`Palette (${Object.keys(colors).length})`} />

          {primaryColors.length > 0 && (
            <div>
              <ColorGroupLabel label="Primary" hint="Signature de la brand — utilisée pour les CTAs et accents forts" />
              <div className="grid grid-cols-3 gap-2">
                {primaryColors.map(([k, v], i) => <ColorSwatch key={k} name={k} hex={v} big={i === 0} />)}
              </div>
            </div>
          )}

          {semanticColors.length > 0 && (
            <div>
              <ColorGroupLabel label="Sémantique" hint="État système : success, danger, warning, info" />
              <div className="grid grid-cols-4 gap-2">
                {semanticColors.map(([k, v]) => <ColorSwatch key={k} name={k} hex={v} />)}
              </div>
            </div>
          )}

          {neutralColors.length > 0 && (
            <div>
              <ColorGroupLabel label="Neutre" hint="Fonds, textes, bordures, surfaces neutres" />
              <div className="grid grid-cols-4 gap-2">
                {neutralColors.map(([k, v]) => <ColorSwatch key={k} name={k} hex={v} />)}
              </div>
            </div>
          )}

          {otherColors.length > 0 && (
            <div>
              <ColorGroupLabel label="Autres" hint="Modules, décorations, accents secondaires" />
              <div className="grid grid-cols-4 gap-2">
                {otherColors.map(([k, v]) => <ColorSwatch key={k} name={k} hex={v} />)}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Typographies (avec cascade) */}
      {design.fonts && (
        <Card className="p-4 flex flex-col gap-3" style={{ background: surface, color: dark }}>
          <SectionTitle icon="lucide:type" label="Typographies" invertLight={hexIsLight(surface)} />

          {design.fonts.heading && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-1" style={{ color: inkMuted }}>
                heading · {design.fonts.heading}
              </div>
              <div className="text-[54px] font-black leading-none" style={{ fontFamily: design.fonts.heading, color: dark, letterSpacing: "-0.02em" }}>
                Aa
              </div>
              <div className="text-[24px] font-bold leading-tight mt-1" style={{ fontFamily: design.fonts.heading, color: dark }}>
                Ton examen commence ici
              </div>
            </div>
          )}

          {design.fonts.body && (
            <div className="border-t pt-3" style={{ borderColor: border }}>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-1" style={{ color: inkMuted }}>
                body · {design.fonts.body}
              </div>
              <div className="text-[14px] leading-relaxed" style={{ fontFamily: design.fonts.body, color: dark }}>
                Le quick brown fox jumps over the lazy dog. Le contenu du body respecte le rythme et la lisibilité.
              </div>
            </div>
          )}

          {design.fonts.mono && (
            <div className="border-t pt-3" style={{ borderColor: border }}>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-1" style={{ color: inkMuted }}>
                mono · {design.fonts.mono}
              </div>
              <div className="text-[13px] leading-snug px-2 py-1 rounded" style={{ fontFamily: design.fonts.mono, color: dark, background: white }}>
                const brand = &#123; primary: &quot;{primary}&quot; &#125;;
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Échelle typographique */}
      {design.typographyScale && design.typographyScale.length > 0 && (
        <Card className="p-4 flex flex-col gap-2" style={{ background: surface }}>
          <SectionTitle icon="lucide:arrow-down-wide-narrow" label={`Échelle typographique (${design.typographyScale.length})`} invertLight={hexIsLight(surface)} />
          <div className="flex flex-col gap-2">
            {design.typographyScale.slice(0, 6).map((t) => {
              const sizePx = parseInt(t.size || "16", 10);
              const previewSize = Math.min(Math.max(sizePx / 3, 12), 48); // scale down for preview
              return (
                <div key={t.name} className="flex items-baseline justify-between gap-3 border-b pb-1.5" style={{ borderColor: border }}>
                  <div
                    className="truncate"
                    style={{
                      fontFamily: headingFont,
                      fontSize: `${previewSize}px`,
                      fontWeight: t.weight || 700,
                      lineHeight: 1.05,
                      color: dark,
                    }}
                  >
                    {t.name}
                  </div>
                  <div className="text-[9px] font-mono flex-shrink-0" style={{ color: inkMuted }}>
                    {[t.size, t.weight && `w${t.weight}`, t.lineHeight && `lh${t.lineHeight}`].filter(Boolean).join(" · ")}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Composants signature (rendu avec vrais tokens) */}
      {primary && (
        <Card className="p-4 flex flex-col gap-3">
          <SectionTitle icon="lucide:shapes" label="Composants signature" />
          <div className="p-4 rounded-lg flex flex-col gap-4" style={{ background: surface }}>
            {/* Boutons */}
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: inkMuted }}>Boutons</div>
              <div className="flex flex-wrap gap-3 items-end">
                <SampleButton label="Télécharger" bg={primary} shadow={primaryShadow} color={dark} font={headingFont} big />
                {colors.success && <SampleButton label="Valider" bg={colors.success} shadow={successShadow} color={white} font={headingFont} />}
                {colors.danger && <SampleButton label="Annuler" bg={colors.danger} shadow={dangerShadow} color={white} font={headingFont} />}
                {colors.info && <SampleButton label="Info" bg={colors.info} shadow={colors["info-shadow"]} color={white} font={headingFont} />}
                <div
                  className="px-4 py-2 rounded-md text-[12px] font-bold border-2 cursor-default"
                  style={{ borderColor: dark, color: dark, background: "transparent", fontFamily: headingFont }}
                >
                  Ghost
                </div>
              </div>
            </div>

            {/* Card */}
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: inkMuted }}>Card</div>
              <div
                className="p-4 rounded-xl border-2"
                style={{
                  background: white,
                  borderColor: border,
                  boxShadow: `0 6px 0 ${border}`,
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: inkMuted }}>Card standard</div>
                <div className="text-[16px] font-bold mt-1" style={{ color: dark, fontFamily: headingFont }}>Exemple de card bubbly</div>
                <div className="text-[12px] mt-1 leading-relaxed" style={{ color: inkMuted, fontFamily: bodyFont }}>
                  Composant réutilisable avec ombre solide bubbly, radius r-xl, bordure 6px.
                </div>
              </div>
            </div>

            {/* Badges */}
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: inkMuted }}>Badges</div>
              <div className="flex flex-wrap gap-1.5">
                {colors.success && <SampleBadge label="success" bg={colors.success} />}
                {colors.danger && <SampleBadge label="danger" bg={colors.danger} />}
                {colors.info && <SampleBadge label="info" bg={colors.info} />}
                {colors.warning && <SampleBadge label="warning" bg={colors.warning} />}
                <SampleBadge label="primary" bg={primary} color={dark} />
              </div>
            </div>

            {/* Input */}
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: inkMuted }}>Input</div>
              <div
                className="w-full px-4 py-2.5 rounded-md text-[13px] border-2 cursor-text"
                style={{
                  background: white,
                  borderColor: border,
                  color: dark,
                  fontFamily: bodyFont,
                }}
              >
                Placeholder de saisie…
              </div>
            </div>

            {/* Chip / Tag */}
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: inkMuted }}>Chips</div>
              <div className="flex flex-wrap gap-2">
                {["Lesen", "Hören", "Schreiben"].map((label) => (
                  <div
                    key={label}
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5"
                    style={{
                      background: `${primary}22`,
                      color: colors["primary-shadow"] || dark,
                      fontFamily: bodyFont,
                    }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ background: primary }}></span>
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Radius visuel */}
      {design.radius && Object.keys(design.radius).length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:square-rounded-corner" label={`Radius (${Object.keys(design.radius).length})`} />
          <div className="grid grid-cols-3 gap-3 mt-2">
            {Object.entries(design.radius).slice(0, 6).map(([k, v]) => (
              <div key={k} className="flex flex-col items-center gap-1">
                <div
                  className="w-full h-14 border-2"
                  style={{
                    background: `${primary}33`,
                    borderColor: primary,
                    borderRadius: v,
                  }}
                ></div>
                <div className="text-[10px] font-mono font-semibold text-text-primary">{k}</div>
                <div className="text-[9px] font-mono text-text-muted">{v}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Spacing visuel */}
      {design.spacing && Object.keys(design.spacing).length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:ruler" label={`Spacing (${Object.keys(design.spacing).length})`} />
          <div className="flex flex-col gap-1.5 mt-2">
            {Object.entries(design.spacing).slice(0, 8).map(([k, v]) => {
              const px = parseInt(v, 10);
              const w = Math.min(px, 200);
              return (
                <div key={k} className="flex items-center gap-3">
                  <div className="w-14 text-[10px] font-mono text-text-secondary">{k}</div>
                  <div className="flex-1 h-4 rounded" style={{ width: `${w}px`, background: primary }}></div>
                  <div className="text-[10px] font-mono text-text-muted w-12 text-right">{v}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Shadows visuel — chaque item a son propre padding-bottom pour laisser voir l'ombre sans clipping */}
      {design.shadows && Object.keys(design.shadows).length > 0 && (
        <Card className="p-4 overflow-visible">
          <SectionTitle icon="lucide:box" label={`Ombres (${Object.keys(design.shadows).length})`} />
          <div className="grid grid-cols-1 gap-3 mt-3">
            {Object.entries(design.shadows).slice(0, 6).map(([k, v]) => (
              <div key={k} className="flex items-center gap-3 pb-4">
                <div
                  className="w-24 h-12 rounded-lg flex-shrink-0"
                  style={{
                    background: white,
                    boxShadow: v,
                  }}
                ></div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-mono font-bold text-text-primary truncate">{k}</div>
                  <div className="text-[10px] font-mono text-text-muted truncate mt-0.5" title={v}>{v}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Bordures + breakpoints en compact */}
      {(design.borders || design.breakpoints) && (
        <div className="grid grid-cols-2 gap-3">
          {design.borders && Object.keys(design.borders).length > 0 && (
            <Card className="p-4">
              <SectionTitle icon="lucide:frame" label={`Bordures (${Object.keys(design.borders).length})`} />
              <div className="flex flex-col gap-1 mt-2">
                {Object.entries(design.borders).map(([k, v]) => (
                  <div key={k} className="text-[10px] font-mono bg-bg-input px-2 py-1 rounded flex justify-between">
                    <span className="text-text-secondary">{k}</span>
                    <span className="text-text-muted">{v}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {design.breakpoints && Object.keys(design.breakpoints).length > 0 && (
            <Card className="p-4">
              <SectionTitle icon="lucide:monitor-smartphone" label={`Breakpoints (${Object.keys(design.breakpoints).length})`} />
              <div className="flex flex-col gap-1 mt-2">
                {Object.entries(design.breakpoints).map(([k, v]) => (
                  <div key={k} className="text-[10px] font-mono bg-bg-input px-2 py-1 rounded flex justify-between">
                    <span className="text-text-secondary">{k}</span>
                    <span className="text-text-muted">{v}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Motion */}
      {design.motion && (
        <Card className="p-4">
          <SectionTitle icon="lucide:zap" label="Motion signature" />
          <InlineEditableText
            value={design.motion}
            onChange={(v) => onChange?.({ motion: v })}
            multiline
            className="text-[12px] text-text-primary italic bg-bg-input p-3 rounded mt-2 leading-relaxed"
          />
          {design.motionTokens && design.motionTokens.length > 0 && (
            <div className="flex flex-col gap-1 mt-3">
              {design.motionTokens.slice(0, 4).map((m) => (
                <div key={m.name} className="text-[10px] font-mono bg-bg-input px-2 py-1 rounded flex justify-between gap-2">
                  <span className="text-text-secondary font-semibold flex-shrink-0">{m.name}</span>
                  <span className="text-text-muted truncate">{m.value}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Icons library */}
      {design.iconLibrary && (
        <Card className="p-4">
          <SectionTitle icon="lucide:sparkles" label="Icon library" />
          <InlineEditableText
            value={design.iconLibrary}
            onChange={(v) => onChange?.({ iconLibrary: v })}
            multiline
            className="text-[12px] text-text-secondary bg-bg-input p-3 rounded mt-2 leading-relaxed"
          />
          <div className="flex gap-2 mt-3 flex-wrap">
            {["home", "search", "user", "settings", "star", "heart", "bell", "message-circle"].map((ic) => (
              <div key={ic} className="w-9 h-9 rounded bg-bg-input border border-border-subtle flex items-center justify-center" title={`lucide:${ic}`}>
                <iconify-icon icon={`lucide:${ic}`} width="18" style={{ color: "var(--c-text-secondary)" }}></iconify-icon>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Composants documentés */}
      {design.components && design.components.length > 0 && (
        <Card className="p-4">
          <SectionTitle icon="lucide:list" label={`Composants documentés (${design.components.length})`} />
          <ul className="m-0 p-0 list-none flex flex-col gap-1 mt-2">
            {design.components.map((c, i) => (
              <li key={i} className="text-[11px] text-text-secondary flex items-start gap-2 p-2 bg-bg-input rounded">
                <iconify-icon icon="lucide:package" width="12" style={{ color: "var(--c-accent-cyan)" }} class="mt-0.5 flex-shrink-0"></iconify-icon>
                <span className="flex-1">{c}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function SectionTitle({ icon, label, invertLight }: { icon: string; label: string; invertLight?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <iconify-icon icon={icon} width="12" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
      <div className={clsx("text-[10px] font-bold uppercase tracking-widest", invertLight ? "text-black/60" : "text-text-muted")}>
        {label}
      </div>
    </div>
  );
}

function ColorGroupLabel({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="mb-2">
      <div className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-widest">{label}</div>
      <div className="text-[9px] text-text-muted italic">{hint}</div>
    </div>
  );
}

function SampleButton({ label, bg, shadow, color, font, big }: { label: string; bg: string; shadow?: string; color: string; font: string; big?: boolean }) {
  return (
    <div
      className={clsx(
        "rounded-lg font-bold cursor-default whitespace-nowrap",
        big ? "px-6 py-3 text-[14px]" : "px-4 py-2 text-[12px]"
      )}
      style={{
        background: bg,
        color,
        boxShadow: shadow ? `0 ${big ? 8 : 4}px 0 ${shadow}` : "none",
        fontFamily: font,
      }}
    >
      {label}
    </div>
  );
}

function SampleBadge({ label, bg, color = "#fff" }: { label: string; bg: string; color?: string }) {
  return (
    <div
      className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
      style={{ background: bg, color }}
    >
      {label}
    </div>
  );
}

function SocialTab({ platforms }: { platforms: ProjectSocialPlatform[] }) {
  if (platforms.length === 0) {
    return (
      <Card className="p-5 text-center">
        <iconify-icon icon="lucide:share-2" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        <div className="text-[12px] text-text-muted mt-2">Aucune plateforme sélectionnée — passe à l'étape 4.</div>
      </Card>
    );
  }
  return (
    <Card className="p-4 flex flex-col gap-2">
      {platforms.map((p) => {
        const def = PLATFORMS.find((x) => x.id === p.id);
        if (!def) return null;
        return (
          <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-md bg-bg-input border border-border-subtle">
            <div
              className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0"
              style={{ background: `${def.color}22` }}
            >
              <iconify-icon icon={def.icon} width="20" style={{ color: def.color }}></iconify-icon>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <div className="text-[13px] font-bold text-text-primary">{def.name}</div>
                {p.isPrimary && (
                  <Badge tone="cyan">
                    <iconify-icon icon="lucide:star" width="10"></iconify-icon>
                    principal
                  </Badge>
                )}
              </div>
              <div className="text-[11px] font-mono text-text-secondary truncate">
                {p.handle || <span className="italic text-text-muted">Aucun handle</span>}
              </div>
            </div>
          </div>
        );
      })}
    </Card>
  );
}

function AssetsTab({ assets }: { assets: ProjectAsset[] }) {
  const [openAsset, setOpenAsset] = useState<ProjectAsset | null>(null);

  if (assets.length === 0) {
    return (
      <Card className="p-5 text-center">
        <iconify-icon icon="lucide:folder-open" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        <div className="text-[12px] text-text-muted mt-2">Aucun asset importé — étape 5 (optionnelle).</div>
      </Card>
    );
  }
  return (
    <>
      <Card className="p-4 flex flex-col gap-2">
        <div className="text-[11px] text-text-muted mb-1">
          {assets.length} asset{assets.length !== 1 ? "s" : ""} — clique pour agrandir
        </div>
        <div className="grid grid-cols-3 gap-2">
          {assets.map((a) => (
            <div key={a.id} className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setOpenAsset(a)}
                className="text-left cursor-zoom-in relative group"
                title="Cliquer pour ouvrir en détail"
              >
                <AssetThumb asset={a} />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <iconify-icon icon="lucide:maximize-2" width="20" class="text-white"></iconify-icon>
                </div>
              </button>
              <div className="text-[10px] font-semibold text-text-primary truncate">{a.displayName || a.name}</div>
              {a.description && (
                <div className="text-[9px] text-text-muted italic line-clamp-2">{a.description}</div>
              )}
              <div className="flex flex-wrap gap-0.5">
                {a.dimensions && (
                  <span className="text-[8px] font-mono bg-bg-input px-1 py-0.5 rounded text-text-muted">
                    {a.dimensions.width}×{a.dimensions.height}
                  </span>
                )}
                {a.aspectRatio && (
                  <span className="text-[8px] font-mono bg-bg-input px-1 py-0.5 rounded text-text-muted">
                    {a.aspectRatio}
                  </span>
                )}
                {a.duration && (
                  <span className="text-[8px] font-mono bg-bg-input px-1 py-0.5 rounded text-text-muted">
                    {formatDuration(a.duration)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <AssetLightbox asset={openAsset} onClose={() => setOpenAsset(null)} />
    </>
  );
}

// AssetLightbox est maintenant dans @/components/project/AssetLightbox.tsx

// --- OLD aside content archived below (unused after tabs refactor) ---

/* ==================================================================== */

function LogoDropzone({ onFile, onClick }: { onFile: (f: File) => void; onClick: () => void }) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <button
      onClick={onClick}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files[0];
        if (f) onFile(f);
      }}
      className={clsx(
        "w-full border-2 border-dashed rounded-lg p-8 text-center transition-colors bg-bg-input",
        dragOver ? "border-accent-cyan bg-accent-cyan/5" : "border-border-strong hover:border-accent-cyan"
      )}
    >
      <iconify-icon icon="lucide:image-plus" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
      <div className="text-[13px] font-semibold mt-2">Drop ton logo ou clique pour choisir</div>
      <div className="text-[11px] text-text-muted mt-1">PNG, SVG, JPG, WebP · max {MAX_LOGO_MB} MB</div>
    </button>
  );
}

function PromptBox({ title, hint, prompt }: { title: string; hint: string; prompt: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      toast.success("Prompt copié", "Colle-le dans Cursor / Claude / ChatGPT / Codex");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copie impossible", "Sélectionne le prompt et Ctrl+C manuellement.");
    }
  };
  return (
    <Card className="bg-bg-elevated/60 border-accent-cyan/30">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h4 className="m-0 text-[13px] font-bold flex items-center gap-2">
            <iconify-icon icon="lucide:sparkles" width="14" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
            {title}
          </h4>
          <p className="text-[11px] text-text-secondary m-0 mt-1">{hint}</p>
        </div>
        <Button variant={copied ? "secondary" : "primary"} onClick={copy}>
          <iconify-icon icon={copied ? "lucide:check" : "lucide:copy"} width="12"></iconify-icon>
          {copied ? "Copié" : "Copier"}
        </Button>
      </div>
      <details className="mt-2">
        <summary className="text-[11px] text-text-muted cursor-pointer hover:text-accent-cyan select-none">
          Voir le prompt complet
        </summary>
        <pre className="mt-2 p-3 bg-bg-base border border-border-subtle rounded-md text-[10px] text-text-secondary overflow-x-auto whitespace-pre-wrap max-h-[280px] overflow-y-auto">
{prompt}
        </pre>
      </details>
    </Card>
  );
}

function InputCard({
  title,
  icon,
  mode,
  onModeChange,
  state,
  filename,
  pasteValue,
  onPasteChange,
  onAnalyzePaste,
  inputRef,
  onFile,
  onReset,
  aiStage,
  children,
}: {
  title: string;
  icon: string;
  mode: InputMode;
  onModeChange: (m: InputMode) => void;
  state: UploadState;
  filename: string;
  pasteValue: string;
  onPasteChange: (v: string) => void;
  onAnalyzePaste: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFile: (f: File) => void;
  onReset: () => void;
  aiStage?: AiAnalysisStage | null;
  children?: React.ReactNode;
}) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h4 className="m-0 text-[14px] font-bold flex items-center gap-2">
          <iconify-icon icon={icon} width="16" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
          {title}
        </h4>
        {state === "parsed" && <Badge tone="success"><iconify-icon icon="lucide:check" width="10"></iconify-icon> Parsé</Badge>}
        {state === "parsing" && (
          <Badge tone="info">
            <iconify-icon icon="lucide:sparkles" width="10" class="animate-pulse"></iconify-icon>
            Parsing YAML…
          </Badge>
        )}
        {state === "reading" && <Badge tone="info">Lecture…</Badge>}
      </div>

      {state === "empty" && (
        <>
          <div className="flex items-center gap-1 bg-bg-input rounded-md p-0.5 border border-border-subtle w-fit mb-3">
            <button
              onClick={() => onModeChange("upload")}
              className={clsx(
                "text-[11px] px-3 py-1.5 rounded font-semibold transition-colors flex items-center gap-1.5",
                mode === "upload" ? "bg-accent-cyan text-bg-base" : "text-text-secondary hover:text-text-primary"
              )}
            >
              <iconify-icon icon="lucide:upload" width="11"></iconify-icon>
              Upload .yaml
            </button>
            <button
              onClick={() => onModeChange("paste")}
              className={clsx(
                "text-[11px] px-3 py-1.5 rounded font-semibold transition-colors flex items-center gap-1.5",
                mode === "paste" ? "bg-accent-cyan text-bg-base" : "text-text-secondary hover:text-text-primary"
              )}
            >
              <iconify-icon icon="lucide:clipboard-paste" width="11"></iconify-icon>
              Coller texte
            </button>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".yaml,.yml,text/yaml,application/x-yaml,text/plain"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
            }}
          />

          {mode === "upload" && (
            <button
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files[0];
                if (f) onFile(f);
              }}
              className={clsx(
                "w-full border-2 border-dashed rounded-lg p-8 text-center transition-colors bg-bg-input",
                dragOver ? "border-accent-cyan bg-accent-cyan/5" : "border-border-strong hover:border-accent-cyan"
              )}
            >
              <iconify-icon icon="lucide:file-plus" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
              <div className="text-[13px] font-semibold mt-2">Drop un .yaml ou clique pour choisir</div>
              <div className="text-[11px] text-text-muted mt-1">Généré à partir du prompt ci-dessus par ton IA (Cursor / Claude / GPT)</div>
            </button>
          )}

          {mode === "paste" && (
            <div className="flex flex-col gap-2">
              <Textarea
                rows={10}
                value={pasteValue}
                onChange={(e) => onPasteChange(e.target.value)}
                placeholder={"pitch: \"Ton pitch en 1 phrase\"\nmission: |\n  ...\n\n# Colle ici le YAML strict généré par ton IA à partir du prompt ci-dessus."}
                className="text-[12px] font-mono"
              />
              <div className="flex items-center justify-between">
                <div className="text-[10px] text-text-muted">{pasteValue.length} caractère(s)</div>
                <Button variant="primary" onClick={onAnalyzePaste} disabled={pasteValue.trim().length < 40}>
                  <iconify-icon icon="lucide:sparkles" width="12"></iconify-icon>
                  Analyser
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {(state === "reading" || state === "parsing") && (
        <div className="border-2 border-info/40 bg-info/5 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full border-2 border-info/30 border-t-info animate-spin flex-shrink-0"></div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold flex items-center gap-1.5">
                <iconify-icon icon="lucide:sparkles" width="12" style={{ color: "var(--c-info)" }} class="animate-pulse"></iconify-icon>
                Parsing YAML
              </div>
              <div className="text-[11px] font-mono text-text-muted truncate">{filename}</div>
            </div>
          </div>

          {aiStage && (
            <div className="flex items-center gap-2 pl-1 text-[11px] text-text-secondary">
              <div className="w-1.5 h-1.5 rounded-full bg-info animate-pulse flex-shrink-0"></div>
              <span className="flex-1">{aiStage.label}</span>
            </div>
          )}
        </div>
      )}

      {state === "parsed" && (
        <div>
          <div className="flex items-center gap-2 mb-3 p-2 rounded-md bg-bg-input border border-border-subtle">
            <iconify-icon icon="lucide:file-check" width="14" style={{ color: "var(--c-success)" }}></iconify-icon>
            <span className="text-[12px] font-mono flex-1 truncate">{filename}</span>
            <button onClick={onReset} className="text-text-muted hover:text-danger transition-colors" title="Retirer et re-uploader">
              <iconify-icon icon="lucide:x" width="14"></iconify-icon>
            </button>
          </div>
          {children}
        </div>
      )}
    </Card>
  );
}

function DescPreview({ data }: { data: ParsedDescription }) {
  return (
    <div className="flex flex-col gap-3">
      {data.pitch && (
        <Field label="Pitch">
          <div className="text-[13px] text-text-primary font-semibold bg-bg-input p-2 rounded">{data.pitch}</div>
        </Field>
      )}
      {data.mission && <Field label="Mission"><div className="text-[12px] text-text-secondary bg-bg-input p-2 rounded">{data.mission}</div></Field>}
      {data.problem && <Field label="Problème résolu"><div className="text-[12px] text-text-secondary bg-bg-input p-2 rounded">{data.problem}</div></Field>}
      {data.positioning && (
        <Field label="Positionnement">
          <div className="text-[12px] text-text-secondary bg-bg-input p-2 rounded italic">{data.positioning}</div>
        </Field>
      )}
      {data.targetAudience && <Field label="Cible"><div className="text-[12px] text-text-secondary">{data.targetAudience}</div></Field>}
      {data.personas && data.personas.length > 0 && (
        <Field label={`Personas (${data.personas.length})`}>
          <div className="flex flex-col gap-1.5">
            {data.personas.map((p, i) => (
              <div key={i} className="text-[11px] bg-bg-input p-2 rounded">
                <div className="font-bold text-text-primary">{p.name}</div>
                <div className="text-text-secondary mt-0.5">{p.description}</div>
              </div>
            ))}
          </div>
        </Field>
      )}
      {data.toneOfVoice && <Field label="Ton de voix"><div className="text-[12px] text-text-secondary italic">« {data.toneOfVoice} »</div></Field>}
      {data.toneReferences && (
        <Field label="Références de ton">
          <div className="text-[11px] text-text-secondary italic">{data.toneReferences}</div>
        </Field>
      )}
      {data.targetEmotions && (
        <Field label={`Émotions cibles (${data.targetEmotions.length})`}>
          <div className="flex flex-wrap gap-1">
            {data.targetEmotions.map((e, i) => <Badge key={i} tone="cyan">{e}</Badge>)}
          </div>
        </Field>
      )}
      {data.rationalBenefits && (
        <BulletsField label={`Bénéfices rationnels (${data.rationalBenefits.length})`} items={data.rationalBenefits} icon="lucide:trending-up" color="var(--c-success)" />
      )}
      {data.emotionalBenefits && (
        <BulletsField label={`Bénéfices émotionnels (${data.emotionalBenefits.length})`} items={data.emotionalBenefits} icon="lucide:heart" color="var(--c-accent-cyan)" />
      )}
      {data.keyFeatures && (
        <BulletsField label={`Features (${data.keyFeatures.length})`} items={data.keyFeatures} icon="lucide:check" color="var(--c-success)" />
      )}
      {data.uniqueSellingPoints && (
        <BulletsField label={`USP (${data.uniqueSellingPoints.length})`} items={data.uniqueSellingPoints} icon="lucide:star" color="var(--c-accent-cyan)" />
      )}
      {data.socialProof && (
        <BulletsField label={`Preuves sociales (${data.socialProof.length})`} items={data.socialProof} icon="lucide:award" color="var(--c-warning)" />
      )}
      {data.objections && data.objections.length > 0 && (
        <Field label={`Objections (${data.objections.length})`}>
          <div className="flex flex-col gap-1.5">
            {data.objections.map((o, i) => (
              <div key={i} className="text-[11px] bg-bg-input p-2 rounded">
                <div className="text-danger font-semibold">— {o.objection}</div>
                {o.counter && <div className="text-success mt-0.5">→ {o.counter}</div>}
              </div>
            ))}
          </div>
        </Field>
      )}
      {data.preferredCTAs && (
        <Field label={`CTAs (${data.preferredCTAs.length})`}>
          <div className="flex flex-wrap gap-1">
            {data.preferredCTAs.map((c, i) => <Badge key={i} tone="cyan">{c}</Badge>)}
          </div>
        </Field>
      )}
      {data.originStory && (
        <Field label="Storytelling / origine">
          <div className="text-[11px] text-text-secondary bg-bg-input p-2 rounded italic">{data.originStory}</div>
        </Field>
      )}
      {data.competitors && (
        <Field label="Concurrents">
          <div className="flex flex-wrap gap-1">
            {data.competitors.map((c) => <Badge key={c} tone="warning">{c}</Badge>)}
          </div>
        </Field>
      )}
      {data.wordsToUse && (
        <Field label={`Mots à privilégier (${data.wordsToUse.length})`}>
          <div className="flex flex-wrap gap-1">
            {data.wordsToUse.map((w, i) => <Badge key={i} tone="success">{w}</Badge>)}
          </div>
        </Field>
      )}
      {data.wordsToAvoid && (
        <Field label={`Mots à éviter (${data.wordsToAvoid.length})`}>
          <div className="flex flex-wrap gap-1">
            {data.wordsToAvoid.map((w, i) => <Badge key={i} tone="danger">{w}</Badge>)}
          </div>
        </Field>
      )}
      {data.businessModel && (
        <Field label="Modèle éco"><div className="text-[12px] text-text-secondary bg-bg-input p-2 rounded">{data.businessModel}</div></Field>
      )}
      {(data.languages || data.markets) && (
        <div className="grid grid-cols-2 gap-2">
          {data.languages && (
            <Field label="Langues">
              <div className="flex flex-wrap gap-1">
                {data.languages.map((l) => <Badge key={l} tone="neutral">{l}</Badge>)}
              </div>
            </Field>
          )}
          {data.markets && (
            <Field label="Marchés">
              <div className="flex flex-wrap gap-1">
                {data.markets.map((m) => <Badge key={m} tone="neutral">{m}</Badge>)}
              </div>
            </Field>
          )}
        </div>
      )}
      {data.signaturePhrases && (
        <Field label="Phrases signatures">
          <div className="flex flex-wrap gap-1">
            {data.signaturePhrases.map((p) => <Badge key={p} tone="cyan">{p}</Badge>)}
          </div>
        </Field>
      )}
      {data.briefContext && (
        <Field label="Contexte du brief">
          <div className="text-[11px] text-text-secondary bg-bg-input p-2 rounded">{data.briefContext}</div>
        </Field>
      )}
    </div>
  );
}

function BulletsField({ label, items, icon, color }: { label: string; items: string[]; icon: string; color: string }) {
  return (
    <Field label={label}>
      <ul className="m-0 p-0 list-none flex flex-col gap-1">
        {items.map((f, i) => (
          <li key={i} className="text-[11px] text-text-secondary flex items-start gap-1.5">
            <iconify-icon icon={icon} width="10" style={{ color }} class="mt-1 flex-shrink-0"></iconify-icon>
            {f}
          </li>
        ))}
      </ul>
    </Field>
  );
}

function DesignPreview({ data }: { data: ParsedDesign }) {
  return (
    <div className="flex flex-col gap-3">
      {data.colors && Object.keys(data.colors).length > 0 && (
        <Field label={`Couleurs (${Object.keys(data.colors).length})`}>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(data.colors).map(([name, hex]) => (
              <div key={name} className="flex items-center gap-1.5 bg-bg-input border border-border-subtle rounded-md px-2 py-1">
                <div className="w-4 h-4 rounded-sm border border-border-strong" style={{ background: hex }} />
                <span className="text-[10px] font-mono text-text-secondary">{name}</span>
                <span className="text-[10px] font-mono text-text-muted">{hex}</span>
              </div>
            ))}
          </div>
        </Field>
      )}
      {data.fonts && (
        <Field label="Typographies">
          <div className="grid grid-cols-3 gap-2">
            {data.fonts.heading && <MiniFont label="heading" name={data.fonts.heading} bold />}
            {data.fonts.body && <MiniFont label="body" name={data.fonts.body} />}
            {data.fonts.mono && <MiniFont label="mono" name={data.fonts.mono} mono />}
          </div>
        </Field>
      )}
      {data.typographyScale && (
        <Field label={`Échelle typographique (${data.typographyScale.length})`}>
          <div className="flex flex-col gap-1">
            {data.typographyScale.map((t) => (
              <div key={t.name} className="text-[11px] flex items-center justify-between bg-bg-input px-2 py-1 rounded font-mono">
                <span className="text-text-secondary">{t.name}</span>
                <span className="text-text-muted text-[10px]">{[t.size, t.weight && `w${t.weight}`, t.lineHeight && `lh${t.lineHeight}`].filter(Boolean).join(" · ")}</span>
              </div>
            ))}
          </div>
        </Field>
      )}
      {data.spacing && (
        <Field label={`Spacing (${Object.keys(data.spacing).length})`}>
          <TokenGrid tokens={data.spacing} />
        </Field>
      )}
      {data.radius && (
        <Field label={`Radius (${Object.keys(data.radius).length})`}>
          <TokenGrid tokens={data.radius} />
        </Field>
      )}
      {data.shadows && (
        <Field label={`Ombres (${Object.keys(data.shadows).length})`}>
          <TokenGrid tokens={data.shadows} />
        </Field>
      )}
      {data.borders && (
        <Field label={`Bordures (${Object.keys(data.borders).length})`}>
          <TokenGrid tokens={data.borders} />
        </Field>
      )}
      {data.motion && (
        <Field label="Motion signature">
          <div className="text-[11px] text-text-secondary italic bg-bg-input p-2 rounded">{data.motion}</div>
        </Field>
      )}
      {data.motionTokens && (
        <Field label={`Easings (${data.motionTokens.length})`}>
          <div className="flex flex-col gap-1">
            {data.motionTokens.map((m) => (
              <div key={m.name} className="text-[10px] font-mono bg-bg-input px-2 py-1 rounded text-text-secondary flex justify-between">
                <span>{m.name}</span>
                <span className="text-text-muted truncate ml-2 max-w-[60%]">{m.value}</span>
              </div>
            ))}
          </div>
        </Field>
      )}
      {data.breakpoints && (
        <Field label={`Breakpoints (${Object.keys(data.breakpoints).length})`}>
          <TokenGrid tokens={data.breakpoints} />
        </Field>
      )}
      {data.iconLibrary && (
        <Field label="Icon library">
          <div className="text-[11px] text-text-secondary bg-bg-input p-2 rounded">{data.iconLibrary}</div>
        </Field>
      )}
      {data.components && (
        <Field label={`Composants (${data.components.length})`}>
          <div className="flex flex-wrap gap-1">
            {data.components.map((c, i) => <Badge key={i} tone="cyan">{c.slice(0, 32)}</Badge>)}
          </div>
        </Field>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">{label}</div>
      {children}
    </div>
  );
}

function TokenGrid({ tokens }: { tokens: Record<string, string> }) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {Object.entries(tokens).map(([k, v]) => (
        <div key={k} className="text-[10px] font-mono bg-bg-input px-2 py-1 rounded flex justify-between">
          <span className="text-text-secondary">{k}</span>
          <span className="text-text-muted truncate ml-1 max-w-[55%]">{v}</span>
        </div>
      ))}
    </div>
  );
}

function MiniFont({ label, name, bold, mono }: { label: string; name: string; bold?: boolean; mono?: boolean }) {
  return (
    <div className="p-2 bg-bg-input rounded">
      <div className="text-[9px] text-text-muted">{label}</div>
      <div className={clsx("text-[13px]", bold && "font-bold", mono && "font-mono")} style={{ fontFamily: name }}>
        {name}
      </div>
    </div>
  );
}

function SocialPlatformsStep({
  platforms,
  onToggle,
  onUpdate,
  onSetPrimary,
}: {
  platforms: ProjectSocialPlatform[];
  onToggle: (id: SocialPlatformId) => void;
  onUpdate: (id: SocialPlatformId, patch: Partial<ProjectSocialPlatform>) => void;
  onSetPrimary: (id: SocialPlatformId) => void;
}) {
  const selectedIds = new Set(platforms.map((p) => p.id));
  return (
    <Card>
      <div className="flex items-center justify-between mb-2">
        <h4 className="m-0 text-[14px] font-bold flex items-center gap-2">
          <iconify-icon icon="lucide:share-2" width="16" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
          Réseaux sociaux du projet
        </h4>
        <Badge tone={platforms.length > 0 ? "success" : "neutral"}>
          {platforms.length} plateforme{platforms.length !== 1 ? "s" : ""}
        </Badge>
      </div>
      <p className="text-[12px] text-text-secondary m-0 mb-4">
        Où ta brand est <strong>déjà présente</strong> ou veut aller. Chaque brief héritera de
        cette liste — au niveau du brief, tu ne choisiras plus la plateforme, seulement le
        format de sortie (vidéo, image, carrousel…). Le handle est utilisé pour les previews
        et les liens dans les captions.
      </p>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {PLATFORMS.map((def) => {
          const selected = selectedIds.has(def.id);
          return (
            <button
              key={def.id}
              onClick={() => onToggle(def.id)}
              className={clsx(
                "text-[12px] px-3 py-1.5 rounded-md border transition-all inline-flex items-center gap-1.5",
                selected
                  ? "border-accent-cyan text-text-primary"
                  : "bg-bg-input border-border-subtle text-text-secondary hover:border-border-strong"
              )}
              style={selected ? { background: `${def.color}22`, borderColor: def.color } : undefined}
            >
              <iconify-icon icon={def.icon} width="14" style={{ color: def.color }}></iconify-icon>
              {def.name}
              {selected && <iconify-icon icon="lucide:check" width="11" style={{ color: def.color }}></iconify-icon>}
            </button>
          );
        })}
      </div>

      {platforms.length === 0 && (
        <div className="border-2 border-dashed border-border-strong rounded-lg p-6 text-center bg-bg-input">
          <iconify-icon icon="lucide:mouse-pointer-click" width="28" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
          <div className="text-[13px] font-semibold mt-2">Sélectionne au moins 1 plateforme ci-dessus</div>
          <div className="text-[11px] text-text-muted mt-1">Tu peux en ajouter/retirer plus tard dans les settings du projet</div>
        </div>
      )}

      {platforms.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
            Handle par plateforme
          </div>
          {platforms.map((p) => {
            const def = PLATFORMS.find((x) => x.id === p.id);
            if (!def) return null;
            return (
              <div
                key={p.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle bg-bg-input/50"
              >
                <div
                  className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0"
                  style={{ background: `${def.color}22` }}
                >
                  <iconify-icon icon={def.icon} width="20" style={{ color: def.color }}></iconify-icon>
                </div>
                <div className="w-24 text-[13px] font-semibold flex-shrink-0">{def.name}</div>
                <Input
                  value={p.handle || ""}
                  onChange={(e) => onUpdate(p.id, { handle: e.target.value })}
                  placeholder={def.placeholder}
                  className="text-[12px] font-mono flex-1"
                />
                <button
                  onClick={() => onSetPrimary(p.id)}
                  className={clsx(
                    "text-[11px] px-2 py-1 rounded transition-colors flex items-center gap-1",
                    p.isPrimary
                      ? "bg-accent-cyan/15 text-accent-cyan border border-accent-cyan"
                      : "text-text-muted hover:text-text-primary border border-border-subtle"
                  )}
                  title="Canal prioritaire — sera pré-sélectionné dans les briefs"
                >
                  <iconify-icon icon={p.isPrimary ? "lucide:star" : "lucide:star-off"} width="11"></iconify-icon>
                  {p.isPrimary ? "principal" : "définir"}
                </button>
                <button
                  onClick={() => onToggle(p.id)}
                  className="text-text-muted hover:text-danger transition-colors"
                  title="Retirer"
                >
                  <iconify-icon icon="lucide:x" width="14"></iconify-icon>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 text-[11px] text-text-muted italic bg-bg-input p-3 rounded">
        <iconify-icon icon="lucide:info" width="12" style={{ color: "var(--c-accent-cyan)" }} class="mt-0.5 flex-shrink-0"></iconify-icon>
        <span>
          La plateforme <strong>principale</strong> sera pré-cochée dans le brief creator.
          Chaque brief pourra sortir vers plusieurs plateformes en réutilisant le contenu de base.
        </span>
      </div>
    </Card>
  );
}

function AssetsStep({
  assets,
  onAdd,
  onRemove,
  onUpdate,
  inputRef,
}: {
  assets: ProjectAsset[];
  onAdd: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<ProjectAsset>) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [dragOver, setDragOver] = useState(false);
  const missingDescCount = assets.filter((a) => !a.description || a.description.trim().length < 10).length;

  return (
    <Card>
      <div className="flex items-center justify-between mb-2">
        <h4 className="m-0 text-[14px] font-bold flex items-center gap-2">
          <iconify-icon icon="lucide:folder-open" width="16" style={{ color: "var(--c-accent-cyan)" }}></iconify-icon>
          Assets du projet
        </h4>
        <div className="flex items-center gap-1.5">
          {missingDescCount > 0 && (
            <Badge tone="warning">{missingDescCount} sans description</Badge>
          )}
          <Badge tone={assets.length > 0 ? "success" : "neutral"}>
            {assets.length} fichier{assets.length !== 1 ? "s" : ""}
          </Badge>
        </div>
      </div>
      <p className="text-[12px] text-text-secondary m-0 mb-3">
        Screenshots, mockups, illustrations, photos équipe, vidéos démo, jingles audio… propres à ce projet.
        <strong> Ajoute une description à chaque asset</strong> : l'IA s'en sert pour choisir le bon
        visuel dans un brief. Dimensions et durée sont détectées automatiquement.
      </p>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/svg+xml,image/jpeg,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) onAdd(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length > 0) onAdd(e.dataTransfer.files);
        }}
        className={clsx(
          "w-full border-2 border-dashed rounded-lg p-6 text-center transition-colors bg-bg-input",
          dragOver ? "border-accent-cyan bg-accent-cyan/5" : "border-border-strong hover:border-accent-cyan"
        )}
      >
        <iconify-icon icon="lucide:upload-cloud" width="32" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        <div className="text-[13px] font-semibold mt-2">Drop tes fichiers ou clique pour choisir</div>
        <div className="text-[11px] text-text-muted mt-1">
          PNG · SVG · JPG · WebP · GIF · MP4 · WebM · MP3 · WAV · OGG · max {MAX_ASSET_MB} MB / fichier
        </div>
      </button>

      {assets.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
            {assets.length} asset{assets.length !== 1 ? "s" : ""} importé{assets.length !== 1 ? "s" : ""} — édite le nom et ajoute une description IA
          </div>
          {assets.map((a) => (
            <AssetRow key={a.id} asset={a} onRemove={() => onRemove(a.id)} onUpdate={(patch) => onUpdate(a.id, patch)} />
          ))}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 text-[11px] text-text-muted italic bg-bg-input p-3 rounded">
        <iconify-icon icon="lucide:info" width="12" style={{ color: "var(--c-accent-cyan)" }} class="mt-0.5 flex-shrink-0"></iconify-icon>
        <span>
          Nom et description sont injectés dans les prompts des agents (scout, motion, renders)
          pour qu'ils choisissent le bon asset selon le contexte du brief.
        </span>
      </div>
    </Card>
  );
}

function AssetRow({
  asset,
  onRemove,
  onUpdate,
}: {
  asset: ProjectAsset;
  onRemove: () => void;
  onUpdate: (patch: Partial<ProjectAsset>) => void;
}) {
  const iconByKind: Record<AssetKind, string> = {
    image: "lucide:image",
    video: "lucide:film",
    audio: "lucide:music",
    other: "lucide:file",
  };
  return (
    <div className="flex gap-3 p-3 rounded-lg border border-border-subtle bg-bg-input/50 items-stretch">
      {/* Thumbnail contain — image entière visible, pas de crop */}
      <div className="w-36 self-stretch flex-shrink-0 rounded-md border border-border-subtle bg-bg-input overflow-hidden relative min-h-[144px] flex items-center justify-center p-2">
        {asset.kind === "image" ? (
          <img src={asset.url} alt={asset.name} className="max-w-full max-h-full w-auto h-auto object-contain" />
        ) : asset.kind === "video" ? (
          <video src={asset.url} className="max-w-full max-h-full object-contain" muted />
        ) : (
          <iconify-icon icon={iconByKind[asset.kind]} width="40" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
        )}
      </div>

      {/* Champs éditables */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Input
            value={asset.displayName || ""}
            onChange={(e) => onUpdate({ displayName: e.target.value })}
            placeholder="Nom affiché (utilisé par l'IA)"
            className="text-[12px] font-semibold flex-1"
          />
          <button
            onClick={onRemove}
            className="text-text-muted hover:text-danger transition-colors flex-shrink-0"
            title="Retirer"
          >
            <iconify-icon icon="lucide:trash-2" width="14"></iconify-icon>
          </button>
        </div>
        <Textarea
          rows={2}
          value={asset.description || ""}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Décris cet asset : quand l'utiliser, qu'est-ce qu'il montre, quel bénéfice / émotion il illustre…"
          className={clsx(
            "text-[11px] resize-none",
            (!asset.description || asset.description.trim().length < 10) && "border-warning/60"
          )}
        />
        <div className="flex flex-wrap gap-1 items-center">
          <span className="text-[10px] font-mono text-text-muted">{asset.name}</span>
          <Badge tone={asset.kind === "image" ? "cyan" : asset.kind === "video" ? "warning" : "neutral"}>
            {asset.kind}
          </Badge>
          {asset.dimensions && (
            <Badge tone="neutral">
              {asset.dimensions.width}×{asset.dimensions.height}
            </Badge>
          )}
          {asset.aspectRatio && <Badge tone="neutral">{asset.aspectRatio}</Badge>}
          {asset.duration && <Badge tone="neutral">{formatDuration(asset.duration)}</Badge>}
          <Badge tone="neutral">{formatBytes(asset.size)}</Badge>
        </div>
      </div>
    </div>
  );
}

function AssetThumb({
  asset,
  onRemove,
  small,
}: {
  asset: ProjectAsset;
  onRemove?: () => void;
  small?: boolean;
}) {
  const iconByKind: Record<AssetKind, string> = {
    image: "lucide:image",
    video: "lucide:film",
    audio: "lucide:music",
    other: "lucide:file",
  };
  return (
    <div
      className={clsx(
        "relative group rounded-md border border-border-subtle bg-bg-input overflow-hidden",
        small ? "aspect-square" : "aspect-square"
      )}
      title={`${asset.name} · ${formatBytes(asset.size)}`}
    >
      {asset.kind === "image" ? (
        <div className="w-full h-full flex items-center justify-center p-1">
          <img src={asset.url} alt={asset.name} className="max-w-full max-h-full object-contain" />
        </div>
      ) : asset.kind === "video" ? (
        <div className="w-full h-full flex items-center justify-center bg-black/40">
          <video src={asset.url} className="max-w-full max-h-full object-contain" muted />
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-1">
          <iconify-icon icon={iconByKind[asset.kind]} width={small ? "18" : "28"} style={{ color: "var(--c-text-muted)" }}></iconify-icon>
          {!small && <div className="text-[9px] text-text-muted font-mono truncate w-full text-center">{asset.name.slice(0, 10)}</div>}
        </div>
      )}

      {!small && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5 pt-6">
          <div className="text-[9px] text-white font-mono truncate">{asset.name}</div>
          <div className="text-[8px] text-white/70 font-mono">{formatBytes(asset.size)}</div>
        </div>
      )}

      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-danger"
          title="Retirer"
        >
          <iconify-icon icon="lucide:x" width="12"></iconify-icon>
        </button>
      )}
    </div>
  );
}

// Édition inline : click sur un champ pour le modifier, blur/Enter pour sauvegarder.
function InlineEditableText({
  value,
  onChange,
  multiline = false,
  placeholder = "cliquer pour éditer…",
  className = "",
  inputClassName = "",
  editableClassName = "",
}: {
  value: string | undefined;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  editableClassName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  const save = () => {
    if ((draft ?? "").trim() !== (value ?? "").trim()) {
      onChange(draft.trim());
    }
    setEditing(false);
  };

  const cancel = () => {
    setDraft(value ?? "");
    setEditing(false);
  };

  if (editing) {
    return multiline ? (
      <textarea
        autoFocus
        rows={3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); cancel(); }
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
        }}
        className={clsx(
          "w-full bg-bg-input border border-accent-cyan rounded px-2 py-1 text-inherit resize-y focus:outline-none",
          inputClassName
        )}
      />
    ) : (
      <input
        autoFocus
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); cancel(); }
          if (e.key === "Enter") { e.preventDefault(); save(); }
        }}
        className={clsx(
          "w-full bg-bg-input border border-accent-cyan rounded px-2 py-1 text-inherit focus:outline-none",
          inputClassName
        )}
      />
    );
  }

  return (
    <div
      onClick={() => setEditing(true)}
      className={clsx(
        "cursor-text rounded hover:bg-accent-cyan/5 hover:ring-1 hover:ring-accent-cyan/30 transition-colors",
        !value && "text-text-muted italic",
        className,
        editableClassName
      )}
      title="Cliquer pour éditer"
    >
      {value || placeholder}
    </div>
  );
}

// Édition inline pour une liste de bullets
function InlineEditableBullets({
  values,
  onChange,
  bulletIcon = "lucide:dot",
  bulletColor = "var(--c-text-muted)",
  itemClassName = "",
}: {
  values: string[] | undefined;
  onChange: (v: string[]) => void;
  bulletIcon?: string;
  bulletColor?: string;
  itemClassName?: string;
}) {
  const list = values ?? [];

  const updateItem = (i: number, v: string) => {
    const next = [...list];
    next[i] = v;
    onChange(next.filter((x) => x.trim().length > 0));
  };

  const removeItem = (i: number) => {
    onChange(list.filter((_, idx) => idx !== i));
  };

  const addItem = () => {
    onChange([...list, ""]);
  };

  return (
    <div className="flex flex-col gap-1">
      {list.map((item, i) => (
        <div key={i} className="group flex items-start gap-1.5">
          <iconify-icon icon={bulletIcon} width="11" style={{ color: bulletColor }} class="mt-1 flex-shrink-0"></iconify-icon>
          <div className={clsx("flex-1", itemClassName)}>
            <InlineEditableText value={item} onChange={(v) => updateItem(i, v)} multiline placeholder="ajouter du texte…" />
          </div>
          <button
            onClick={() => removeItem(i)}
            className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-danger transition-all flex-shrink-0"
            title="Supprimer"
          >
            <iconify-icon icon="lucide:x" width="11"></iconify-icon>
          </button>
        </div>
      ))}
      <button
        onClick={addItem}
        className="text-[10px] text-accent-cyan hover:underline flex items-center gap-1 mt-1 opacity-70 hover:opacity-100"
      >
        <iconify-icon icon="lucide:plus" width="10"></iconify-icon>
        Ajouter
      </button>
    </div>
  );
}

// Fallback neutre tant que le design n'est pas parsé — évite de suggérer
// une brand qui n'existe pas encore.
const neutralBandeau = "linear-gradient(135deg, var(--c-bg-elevated, #1a1a1e), var(--c-bg-input, #101015))";

function pickBrandColor(design: ParsedDesign | null): string {
  if (!design?.colors) return neutralBandeau;
  const c = design.colors;
  const primary = c.primary || c.accent || c["primary-shadow"] || Object.values(c)[0];
  const secondary = c["primary-hover"] || c["primary-shadow"] || c.accent || primary;
  if (!primary) return neutralBandeau;
  return `linear-gradient(135deg, ${primary}, ${secondary})`;
}
