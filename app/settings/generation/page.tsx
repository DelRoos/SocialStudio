"use client";
import Link from "next/link";
import { PageHeader, Card, Badge, Alert, Input, Label } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { ModelPicker } from "@/components/ui/ModelPicker";
import {
  BUILTIN_MODELS,
  BRIEF_STEPS,
  useSettings,
  type BriefStepId,
  type ModelDef,
} from "@/lib/store/settings";
import { toast } from "@/lib/store/toasts";

export default function GenerationPage() {
  const defaultModelId = useSettings((s) => s.defaultModelId);
  const apiKeys = useSettings((s) => s.apiKeys);
  const generation = useSettings((s) => s.generation);
  const setStepModel = useSettings((s) => s.setStepModel);
  const updateGeneration = useSettings((s) => s.updateGeneration);
  const toggleComparisonModel = useSettings((s) => s.toggleComparisonModel);

  // Ne proposer que les modèles dont le provider a une clé configurée
  const availableModels = BUILTIN_MODELS.filter((m) => !!apiKeys[m.provider]?.key);

  const defaultModel = defaultModelId ? BUILTIN_MODELS.find((m) => m.id === defaultModelId) : null;

  if (!defaultModel) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        <div className="flex-none px-8 pt-8 pb-4 border-b border-border-subtle bg-bg-base">
          <PageHeader
            title="Génération"
            subtitle="Réglages avancés du pipeline (comparaison, override par étape, coût max)."
          />
        </div>
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="max-w-[1000px] mx-auto">
            <Alert tone="warning" title="Configure d'abord un modèle par défaut">
              <div className="text-[11px] space-y-3">
                <p>
                  Cette page contient les réglages <b>avancés</b>. Pour la génération basique, tu n&apos;as besoin
                  que d&apos;une clé API et d&apos;un modèle par défaut — les deux se règlent sur la page{" "}
                  <b>Clés API &amp; modèle</b>.
                </p>
                <div>
                  <Link href="/settings/api-keys">
                    <Button variant="primary">
                      <iconify-icon icon="lucide:key-round" width="13"></iconify-icon>
                      Aller à Clés API &amp; modèle
                    </Button>
                  </Link>
                </div>
                <p className="text-text-muted">
                  Sur cette page, chaque provider a un dropdown pour choisir le modèle. Clique l&apos;étoile
                  &laquo; utiliser par défaut &raquo; sur le provider de ton choix.
                </p>
              </div>
            </Alert>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-none px-8 pt-8 pb-4 border-b border-border-subtle bg-bg-base">
        <PageHeader
          title="Génération"
          subtitle="Réglages avancés du pipeline (comparaison, override par étape, coût max)."
          actions={
            <Badge tone="cyan">
              Modèle par défaut : {defaultModel.label}
            </Badge>
          }
        />
      </div>
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-[1400px] mx-auto space-y-8 pb-16">

          {/* ═══════════════════ 1. Assignation par étape (principal) ═══════════════════ */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-muted">
                Modèle par étape du pipeline
              </h2>
              <button
                onClick={() => {
                  for (const step of BRIEF_STEPS) setStepModel(step.id, null);
                  toast.info("Tout réinitialisé", "Toutes les étapes utilisent le modèle par défaut.");
                }}
                className="text-[11px] text-text-muted hover:text-accent-cyan"
              >
                Tout réinitialiser
              </button>
            </div>
            <Alert tone="info" title="Une seule étape configurée = un seul modèle partout">
              <div className="text-[11px]">
                Par défaut, toutes les étapes utilisent <b>{defaultModel.label}</b>. Tu peux forcer un modèle
                différent pour une étape spécifique (ex : Claude Opus pour la description, Gemini Flash pour le
                code parce que moins cher).
              </div>
            </Alert>
            <div className="space-y-2 mt-4">
              {BRIEF_STEPS.map((step) => (
                <StepAssignmentCard
                  key={step.id}
                  stepId={step.id}
                  label={step.label}
                  icon={step.icon}
                  description={step.description}
                  defaultModel={defaultModel}
                  availableModels={availableModels}
                  currentOverride={generation.perStepModel[step.id]}
                  onSetOverride={(modelId) => setStepModel(step.id, modelId)}
                />
              ))}
            </div>
          </section>

          {/* ═══════════════════ 2. Mode comparaison (avancé) ═══════════════════ */}
          <section>
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-muted mb-3">
              Mode comparaison multi-modèles
            </h2>
            <Card>
              <ToggleRow
                label="Activer par défaut la comparaison à chaque génération"
                hint="Génère plusieurs variantes avec différents modèles pour comparer. Tu peux aussi l'activer ponctuellement dans le brief."
                checked={generation.comparisonEnabled}
                onChange={(v) => updateGeneration({ comparisonEnabled: v })}
              />

              <div className="mt-5 pt-4 border-t border-border-subtle">
                <Label>Modèles à comparer (2-4 recommandé)</Label>
                <div className="text-[10px] text-text-muted mb-2">
                  Sélectionne les modèles à lancer en parallèle. Ne s&apos;affichent que les modèles des providers dont la clé est configurée.
                </div>
                {availableModels.length === 0 && (
                  <div className="mt-2 text-[11px] text-warning">
                    Configure au moins une clé API dans{" "}
                    <Link href="/settings/api-keys" className="text-accent-cyan hover:underline">
                      Clés API &amp; modèle
                    </Link>
                    {" "}pour voir les modèles disponibles.
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                  {availableModels.map((m) => {
                    const checked = generation.comparisonModelIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md border cursor-pointer transition-colors ${
                          checked
                            ? "border-accent-cyan bg-accent-cyan/10 text-accent-cyan"
                            : "border-border-strong bg-bg-input text-text-secondary hover:border-accent-cyan"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleComparisonModel(m.id)}
                          className="sr-only"
                        />
                        <span
                          className={`w-4 h-4 rounded flex-shrink-0 flex items-center justify-center border transition-colors ${
                            checked
                              ? "bg-accent-cyan border-accent-cyan text-bg-base"
                              : "bg-bg-base border-border-strong"
                          }`}
                        >
                          {checked && <iconify-icon icon="lucide:check" width="12"></iconify-icon>}
                        </span>
                        <span className="flex-1 text-[12px] font-semibold truncate">{m.label}</span>
                        {m.costInputPerM !== undefined && (
                          <span className="text-[9px] font-mono text-text-muted">${m.costInputPerM}/M</span>
                        )}
                      </label>
                    );
                  })}
                </div>
                {generation.comparisonEnabled && generation.comparisonModelIds.length < 2 && (
                  <div className="mt-2 text-[11px] text-warning">
                    ⚠ Sélectionne au moins 2 modèles pour la comparaison.
                  </div>
                )}
              </div>
            </Card>
          </section>

          {/* ═══════════════════ 3. Comportement pipeline (technique) ═══════════════════ */}
          <section>
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-muted mb-3">
              Comportement du pipeline
            </h2>
            <Card>
              <div className="space-y-4">
                <ToggleRow
                  label="Passage automatique entre les étapes"
                  hint="Si activé, l'app enchaîne les étapes sans attendre ta validation. Recommandé : désactivé (validation manuelle)."
                  checked={generation.autoAdvance}
                  onChange={(v) => updateGeneration({ autoAdvance: v })}
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Coût max par brief ($)</Label>
                    <Input
                      type="number"
                      min={0}
                      step={0.1}
                      value={generation.maxCostPerBrief ?? ""}
                      onChange={(e) =>
                        updateGeneration({
                          maxCostPerBrief: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      placeholder="Aucune limite"
                      className="text-[11px]"
                    />
                    <div className="text-[10px] text-text-muted mt-1">
                      Le pipeline stoppe si le coût cumulé dépasse ce montant.
                    </div>
                  </div>
                  <div>
                    <Label>Timeout par étape (secondes)</Label>
                    <Input
                      type="number"
                      min={10}
                      value={generation.stepTimeoutSec}
                      onChange={(e) => updateGeneration({ stepTimeoutSec: parseInt(e.target.value, 10) || 120 })}
                      className="text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </Card>
          </section>

        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <label className="flex-1 cursor-pointer">
        <div className="text-[12px] font-semibold">{label}</div>
        {hint && <div className="text-[10px] text-text-muted mt-0.5 leading-relaxed">{hint}</div>}
      </label>
      <button
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 mt-0.5 ${
          checked ? "bg-accent-cyan" : "bg-bg-input border border-border-subtle"
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function StepAssignmentCard({
  stepId,
  label,
  icon,
  description,
  defaultModel,
  availableModels,
  currentOverride,
  onSetOverride,
}: {
  stepId: BriefStepId;
  label: string;
  icon: string;
  description: string;
  defaultModel: ModelDef;
  availableModels: ModelDef[];
  currentOverride: string | undefined;
  onSetOverride: (id: string | null) => void;
}) {
  const activeModel = currentOverride
    ? availableModels.find((m) => m.id === currentOverride) ?? defaultModel
    : defaultModel;
  const isOverride = !!currentOverride;

  return (
    <Card className={isOverride ? "border-accent-cyan/40" : ""}>
      <div className="flex items-center gap-4">
        <iconify-icon icon={icon} width="18" class="text-accent-cyan flex-shrink-0"></iconify-icon>
        <div className="flex-1 min-w-0 max-w-[45%]">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-[13px] m-0 truncate">{label}</h3>
            {isOverride && <Badge tone="cyan">override</Badge>}
          </div>
          <div className="text-[10px] text-text-muted mt-0.5 leading-relaxed truncate">{description}</div>
        </div>
        <div className="flex-1 min-w-0">
          <ModelPicker
            value={currentOverride ?? null}
            onChange={onSetOverride}
            models={availableModels}
            defaultOption={{ label: `Défaut (${defaultModel.label})`, value: null }}
          />
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-border-subtle flex items-center gap-2 text-[10px] text-text-muted flex-wrap">
        <span>Utilisera :</span>
        <span className="font-mono text-text-secondary">{activeModel.label}</span>
        {activeModel.costInputPerM !== undefined && (
          <span className="ml-auto font-mono">
            ${activeModel.costInputPerM}/M in · ${activeModel.costOutputPerM}/M out
          </span>
        )}
      </div>
    </Card>
  );
}

