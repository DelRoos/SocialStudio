"use client";
import { useMemo, useState } from "react";
import { PageHeader, Card, Label, Input, Badge, Alert } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { ModelPicker } from "@/components/ui/ModelPicker";
import {
  PROVIDERS,
  CATEGORY_LABELS,
  BUILTIN_MODELS,
  useSettings,
  maskKey,
  testApiKey,
  type ProviderCategory,
  type ProviderDef,
  type ApiKeyEntry,
  type ModelProvider,
  type ModelDef,
} from "@/lib/store/settings";
import { toast } from "@/lib/store/toasts";

// providerId (chaine dans PROVIDERS) → ModelProvider (chaine dans BUILTIN_MODELS)
// Identiques sauf pour "whisper" qui est OpenAI côté clé mais pas côté modèles LLM
const LLM_PROVIDER_MAP: Record<string, ModelProvider> = {
  anthropic: "anthropic",
  openai: "openai",
  google: "google",
  groq: "groq",
  openrouter: "openrouter",
  xai: "xai",
};

export default function ApiKeysPage() {
  const apiKeys = useSettings((s) => s.apiKeys);

  const grouped = useMemo(() => {
    const g: Record<ProviderCategory, ProviderDef[]> = {
      llm: [], tts: [], transcription: [], asset: [],
    };
    for (const p of PROVIDERS) g[p.category].push(p);
    return g;
  }, []);

  const modelsByProvider = useMemo(() => {
    const g: Record<ModelProvider, ModelDef[]> = {
      anthropic: [], openai: [], google: [], groq: [], openrouter: [], xai: [], custom: [],
    };
    for (const m of BUILTIN_MODELS) g[m.provider].push(m);
    return g;
  }, []);

  const configuredCount = Object.keys(apiKeys).length;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ═════ Header fixe ═════ */}
      <div className="flex-none px-8 pt-8 pb-4 border-b border-border-subtle bg-bg-base">
        <PageHeader
          title="Clés API & modèle"
          subtitle="Colle tes clés fournisseur et choisis le modèle IA à utiliser pour chacun."
          actions={
            <Badge tone={configuredCount > 0 ? "success" : "neutral"}>
              {configuredCount} clé{configuredCount > 1 ? "s" : ""} configurée{configuredCount > 1 ? "s" : ""}
            </Badge>
          }
        />
      </div>

      {/* ═════ Contenu scrollable ═════ */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-[1400px] mx-auto space-y-6 pb-16">
          <Alert tone="info" title="Où sont stockées tes clés ?">
            <div className="text-[11px] leading-relaxed">
              Les clés sont enregistrées dans l&apos;IndexedDB de ton navigateur (base{" "}
              <span className="font-mono">socialstudio-store</span>). Elles ne quittent jamais ta machine,
              ne sont jamais synchronisées dans ton dossier local (pour éviter qu&apos;elles finissent sur Git
              ou OneDrive). Un utilisateur avec accès à ton navigateur peut les lire via les DevTools —
              traite ce PC comme tu traites tes fichiers <span className="font-mono">.env</span>.
            </div>
          </Alert>

          {(Object.keys(grouped) as ProviderCategory[]).map((cat) => (
            <section key={cat}>
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-muted mb-3">
                {CATEGORY_LABELS[cat]}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {grouped[cat].map((p) => {
                  const modelProvider = LLM_PROVIDER_MAP[p.id];
                  const models = modelProvider ? modelsByProvider[modelProvider] : [];
                  return (
                    <ProviderCard
                      key={p.id}
                      provider={p}
                      entry={apiKeys[p.id]}
                      llmProvider={modelProvider}
                      availableModels={models}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProviderCard({
  provider,
  entry,
  llmProvider,
  availableModels,
}: {
  provider: ProviderDef;
  entry: ApiKeyEntry | undefined;
  llmProvider: ModelProvider | undefined;
  availableModels: ModelDef[];
}) {
  const setApiKey = useSettings((s) => s.setApiKey);
  const removeApiKey = useSettings((s) => s.removeApiKey);
  const setApiKeyStatus = useSettings((s) => s.setApiKeyStatus);
  const providerModel = useSettings((s) =>
    llmProvider ? s.providerModel[llmProvider] : undefined
  );
  const defaultModelId = useSettings((s) => s.defaultModelId);
  const setProviderModel = useSettings((s) => s.setProviderModel);
  const setDefaultModel = useSettings((s) => s.setDefaultModel);
  const enableModel = useSettings((s) => s.enableModel);

  const [editing, setEditing] = useState(!entry);
  const [draft, setDraft] = useState(entry?.key ?? "");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);

  // Modèle actuellement choisi pour ce provider (ou le 1er dispo par défaut)
  const currentModelId = providerModel ?? availableModels[0]?.id;
  const isDefaultProvider =
    !!currentModelId && defaultModelId === currentModelId;

  async function save() {
    if (!draft.trim()) return;
    setBusy(true);
    setApiKey(provider.id, draft.trim());
    const result = await testApiKey(provider.id, draft.trim());
    if (result.valid) {
      setApiKeyStatus(provider.id, "valid");
      toast.success("Clé enregistrée", `${provider.name} — format validé`);
    } else {
      setApiKeyStatus(provider.id, "invalid", result.error);
      toast.warning("Clé enregistrée avec avertissement", result.error || "Format inattendu");
    }
    // Auto-init : si on vient d'ajouter la clé, initialise le modèle défaut du provider
    if (llmProvider && !providerModel && availableModels[0]) {
      setProviderModel(llmProvider, availableModels[0].id);
    }
    setBusy(false);
    setEditing(false);
  }

  async function retest() {
    if (!entry) return;
    setBusy(true);
    setApiKeyStatus(provider.id, "testing");
    const result = await testApiKey(provider.id, entry.key);
    if (result.valid) {
      setApiKeyStatus(provider.id, "valid");
      toast.success("Clé valide", provider.name);
    } else {
      setApiKeyStatus(provider.id, "invalid", result.error);
      toast.error("Clé invalide", result.error || "Format inattendu");
    }
    setBusy(false);
  }

  function del() {
    removeApiKey(provider.id);
    setDraft("");
    setEditing(true);
    toast.info("Clé supprimée", provider.name);
  }

  function pickModel(modelId: string) {
    if (!llmProvider) return;
    setProviderModel(llmProvider, modelId);
    // Si ce provider est le "défaut" actuel, on met à jour defaultModelId aussi
    if (isDefaultProvider) {
      setDefaultModel(modelId);
      if (!useSettings.getState().userModels.find((u) => u.modelId === modelId)) {
        enableModel(modelId);
      }
    }
  }

  function makeDefault() {
    if (!currentModelId) return;
    if (!useSettings.getState().userModels.find((u) => u.modelId === currentModelId)) {
      enableModel(currentModelId);
    }
    setDefaultModel(currentModelId);
    const m = availableModels.find((x) => x.id === currentModelId);
    toast.success("Modèle par défaut", m?.label ?? currentModelId);
  }

  const statusBadge = renderStatus(entry);
  const showModelDropdown = !!llmProvider && availableModels.length > 0 && !!entry;

  return (
    <Card className={isDefaultProvider ? "border-accent-cyan/60" : ""}>
      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ background: `${provider.color}15`, color: provider.color }}
        >
          <iconify-icon icon={provider.icon} width="20"></iconify-icon>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-[13px] m-0 truncate">{provider.name}</h3>
            <div className="flex items-center gap-1.5">
              {isDefaultProvider && <Badge tone="cyan">défaut</Badge>}
              {statusBadge}
            </div>
          </div>
          <div className="text-[10px] text-text-muted mt-0.5 font-mono truncate">{provider.keyFormat}</div>
          <div className="text-[10px] text-text-muted mt-1">
            {provider.costHint} ·{" "}
            <a
              href={provider.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-accent-cyan hover:underline"
            >
              obtenir une clé →
            </a>
          </div>
        </div>
      </div>

      {editing ? (
        <div className="space-y-2">
          <Label>Clé API</Label>
          <div className="flex gap-2">
            <Input
              type={showKey ? "text" : "password"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={provider.keyFormat}
              className="font-mono text-[12px]"
              autoComplete="off"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="px-3 rounded-md border border-border-subtle bg-bg-input hover:border-accent-cyan text-text-secondary"
              title={showKey ? "Masquer" : "Afficher"}
              type="button"
            >
              <iconify-icon icon={showKey ? "lucide:eye-off" : "lucide:eye"} width="14"></iconify-icon>
            </button>
          </div>
          <div className="flex gap-2 justify-end">
            {entry && (
              <Button variant="ghost" onClick={() => { setEditing(false); setDraft(entry.key); }}>
                Annuler
              </Button>
            )}
            <Button variant="primary" onClick={() => void save()} disabled={busy || !draft.trim()}>
              {busy ? "Test…" : "Enregistrer"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 bg-bg-input rounded-md border border-border-subtle">
            <span className="font-mono text-[11px] text-text-secondary flex-1 truncate">
              {entry ? maskKey(entry.key) : ""}
            </span>
          </div>
          {entry?.errorMessage && (
            <div className="text-[10px] text-danger">{entry.errorMessage}</div>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => void retest()} disabled={busy}>
              <iconify-icon icon="lucide:refresh-cw" width="12"></iconify-icon>
              {busy ? "Test…" : "Retester"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <iconify-icon icon="lucide:pencil" width="12"></iconify-icon>
              Modifier
            </Button>
            <Button variant="danger" onClick={del}>
              <iconify-icon icon="lucide:trash-2" width="12"></iconify-icon>
            </Button>
          </div>
        </div>
      )}

      {/* ═════ Dropdown modèle (LLM seulement, clé configurée) ═════ */}
      {showModelDropdown && (
        <div className="mt-4 pt-4 border-t border-border-subtle">
          <div className="flex items-center justify-between mb-2">
            <Label>Modèle à utiliser</Label>
            <button
              onClick={makeDefault}
              disabled={isDefaultProvider}
              className={`text-[10px] px-2 py-1 rounded-md border font-semibold flex items-center gap-1 transition-colors ${
                isDefaultProvider
                  ? "border-accent-cyan bg-accent-cyan/10 text-accent-cyan cursor-default"
                  : "border-border-subtle bg-bg-input text-text-muted hover:border-accent-cyan hover:text-accent-cyan"
              }`}
              title={
                isDefaultProvider
                  ? "Ce modèle est le défaut global"
                  : "Utiliser ce modèle comme défaut global"
              }
            >
              <iconify-icon icon={isDefaultProvider ? "lucide:star" : "lucide:star-off"} width="11"></iconify-icon>
              {isDefaultProvider ? "défaut" : "utiliser par défaut"}
            </button>
          </div>
          <ModelPicker
            value={currentModelId ?? null}
            onChange={(id) => id && pickModel(id)}
            models={availableModels}
          />
        </div>
      )}
    </Card>
  );
}

function renderStatus(entry: ApiKeyEntry | undefined) {
  if (!entry) return <Badge tone="neutral">Non configuré</Badge>;
  if (entry.status === "testing") return <Badge tone="info">Test…</Badge>;
  if (entry.status === "valid") return <Badge tone="success">Valide</Badge>;
  if (entry.status === "invalid") return <Badge tone="warning">Format douteux</Badge>;
  return <Badge tone="cyan">Enregistré</Badge>;
}
