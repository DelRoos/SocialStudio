"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { Textarea, Badge, Alert } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { MarkdownText } from "@/components/ui/MarkdownText";
import { useUpdateBrief, findBrief } from "@/lib/store/briefs";
import { useSettings, useEffectiveModel } from "@/lib/store/settings";
import { callLLM, extractYamlFromResponse, LLMError } from "@/lib/ai/llm-client";
import { parseUnifiedSubBlockYaml, BriefYamlError } from "@/lib/brief-parser";
import { buildUnifiedModifyPrompt, type UnifiedTarget } from "@/lib/brief-unified-prompt-builder";
import type { Brief, BriefStep1, BriefStep2, BriefStep3, BriefChatMessage } from "@/lib/fixtures/briefs";
import type { Project } from "@/lib/fixtures/projects";
import { toast } from "@/lib/store/toasts";

// ─── Diff step1 → liste changements humains ───────────────────────────
function diffStep1(oldStep: BriefStep1, newStep: BriefStep1): string[] {
  const changes: string[] = [];
  if (oldStep.title !== newStep.title) {
    changes.push(`Titre : « ${oldStep.title} » → « ${newStep.title} »`);
  }
  if (oldStep.description !== newStep.description) {
    const trend =
      newStep.description.length < oldStep.description.length * 0.8
        ? "raccourcie"
        : newStep.description.length > oldStep.description.length * 1.2
          ? "étoffée"
          : "reformulée";
    changes.push(`Description ${trend} (${oldStep.description.length} → ${newStep.description.length} caractères)`);
  }
  if (oldStep.targetAudience !== newStep.targetAudience) {
    changes.push(`Audience ciblée reformulée`);
  }
  if (!arraysEqual(oldStep.keyMessages, newStep.keyMessages)) {
    const oldN = oldStep.keyMessages.length;
    const newN = newStep.keyMessages.length;
    changes.push(oldN !== newN ? `Messages clés : ${oldN} → ${newN}` : `Messages clés reformulés`);
  }
  if (oldStep.callToAction !== newStep.callToAction) {
    changes.push(`CTA : « ${oldStep.callToAction} » → « ${newStep.callToAction} »`);
  }
  const oldH = oldStep.hashtags ?? {};
  const newH = newStep.hashtags ?? {};
  const platforms = new Set([...Object.keys(oldH), ...Object.keys(newH)]);
  for (const p of platforms) {
    if (!arraysEqual(oldH[p] ?? [], newH[p] ?? [])) {
      changes.push(`Hashtags : ${(oldH[p] ?? []).length} → ${(newH[p] ?? []).length}`);
    }
  }
  if (JSON.stringify(oldStep.outputs) !== JSON.stringify(newStep.outputs)) {
    changes.push(`Specs de sortie ajustées`);
  }
  if ((oldStep.researchNotes ?? "") !== (newStep.researchNotes ?? "")) {
    changes.push(
      !oldStep.researchNotes
        ? `Notes de recherche ajoutées`
        : !newStep.researchNotes
          ? `Notes de recherche supprimées`
          : `Notes de recherche mises à jour`
    );
  }
  return changes;
}

function arraysEqual<T>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((v, i) => JSON.stringify(v) === JSON.stringify(b[i]));
}

// ─── Diff step3 (art oratoire) ───────────────────────────────────────
function diffStep3(oldStep: BriefStep3, newStep: BriefStep3): string[] {
  const changes: string[] = [];
  if ((oldStep.annotatedText ?? "") !== (newStep.annotatedText ?? "")) {
    const oldLen = (oldStep.annotatedText ?? "").length;
    const newLen = (newStep.annotatedText ?? "").length;
    changes.push(`Script annoté mis à jour (${oldLen} → ${newLen} car.)`);
  }
  const oldPron = oldStep.pronunciationNotes?.length ?? 0;
  const newPron = newStep.pronunciationNotes?.length ?? 0;
  if (oldPron !== newPron) changes.push(`Prononciation : ${oldPron} → ${newPron} mot(s)`);
  else if (JSON.stringify(oldStep.pronunciationNotes ?? []) !== JSON.stringify(newStep.pronunciationNotes ?? [])) {
    changes.push(`Prononciation reformulée`);
  }
  if (!arraysEqual(oldStep.deliveryTips ?? [], newStep.deliveryTips ?? [])) {
    changes.push(`Conseils de délivrance mis à jour`);
  }
  if (!arraysEqual(oldStep.memorabilityDevices ?? [], newStep.memorabilityDevices ?? [])) {
    changes.push(`Techniques de mémorabilité mises à jour`);
  }
  if (oldStep.targetWpm !== newStep.targetWpm) {
    changes.push(`Débit cible : ${oldStep.targetWpm ?? "—"} → ${newStep.targetWpm ?? "—"} m/min`);
  }
  if (changes.length === 0) changes.push(`Art oratoire mis à jour`);
  return changes;
}

// ─── Diff step2 (adapté au kind) → liste changements humains ──────────
function diffStep2(oldStep: BriefStep2, newStep: BriefStep2): string[] {
  const changes: string[] = [];
  if (oldStep.tone !== newStep.tone && (oldStep.tone || newStep.tone)) {
    changes.push(`Ton : « ${oldStep.tone ?? "—"} » → « ${newStep.tone ?? "—"} »`);
  }

  if (newStep.kind === "spoken" && oldStep.kind === "spoken") {
    if ((oldStep.hook ?? "") !== (newStep.hook ?? "")) changes.push(`Hook reformulé`);
    if (!arraysEqual(oldStep.body ?? [], newStep.body ?? [])) {
      const oN = (oldStep.body ?? []).length;
      const nN = (newStep.body ?? []).length;
      changes.push(oN !== nN ? `Beats du corps : ${oN} → ${nN}` : `Beats du corps reformulés`);
    }
    if ((oldStep.spokenCta ?? "") !== (newStep.spokenCta ?? "")) {
      changes.push(`CTA parlé : « ${oldStep.spokenCta ?? "—"} » → « ${newStep.spokenCta ?? "—"} »`);
    }
    if ((oldStep.fullText ?? "") !== (newStep.fullText ?? "")) {
      const oldLen = (oldStep.fullText ?? "").length;
      const newLen = (newStep.fullText ?? "").length;
      const trend = newLen < oldLen * 0.85 ? "raccourci" : newLen > oldLen * 1.15 ? "étoffé" : "reformulé";
      changes.push(`Script complet ${trend} (${oldLen} → ${newLen} car.)`);
    }
    if (!arraysEqual(oldStep.deliveryNotes ?? [], newStep.deliveryNotes ?? [])) {
      changes.push(`Notes de délivrance mises à jour`);
    }
    if (oldStep.estimatedDurationSec !== newStep.estimatedDurationSec) {
      changes.push(`Durée estimée : ${oldStep.estimatedDurationSec ?? "—"}s → ${newStep.estimatedDurationSec ?? "—"}s`);
    }
    if (oldStep.wordCount !== newStep.wordCount) {
      changes.push(`Nombre de mots : ${oldStep.wordCount ?? "—"} → ${newStep.wordCount ?? "—"}`);
    }
  } else if (newStep.kind === "slides" && oldStep.kind === "slides") {
    if ((oldStep.coverHeadline ?? "") !== (newStep.coverHeadline ?? "")) changes.push(`Cover reformulée`);
    const oldN = (oldStep.slides ?? []).length;
    const newN = (newStep.slides ?? []).length;
    if (oldN !== newN) {
      changes.push(`Slides : ${oldN} → ${newN}`);
    } else if (JSON.stringify(oldStep.slides ?? []) !== JSON.stringify(newStep.slides ?? [])) {
      changes.push(`Contenu des slides mis à jour`);
    }
  } else if (newStep.kind === "caption" && oldStep.kind === "caption") {
    if ((oldStep.overlayText ?? "") !== (newStep.overlayText ?? "")) changes.push(`Overlay reformulé`);
    if ((oldStep.caption ?? "") !== (newStep.caption ?? "")) {
      const oldLen = (oldStep.caption ?? "").length;
      const newLen = (newStep.caption ?? "").length;
      const trend = newLen < oldLen * 0.85 ? "raccourcie" : newLen > oldLen * 1.15 ? "étoffée" : "reformulée";
      changes.push(`Caption ${trend} (${oldLen} → ${newLen} car.)`);
    }
  } else if (newStep.kind === "written" && oldStep.kind === "written") {
    if ((oldStep.introduction ?? "") !== (newStep.introduction ?? "")) changes.push(`Introduction reformulée`);
    const oldN = (oldStep.sections ?? []).length;
    const newN = (newStep.sections ?? []).length;
    if (oldN !== newN) changes.push(`Sections : ${oldN} → ${newN}`);
    else if (JSON.stringify(oldStep.sections ?? []) !== JSON.stringify(newStep.sections ?? [])) {
      changes.push(`Contenu des sections mis à jour`);
    }
    if ((oldStep.conclusion ?? "") !== (newStep.conclusion ?? "")) changes.push(`Conclusion reformulée`);
  }

  if (changes.length === 0) changes.push(`Script mis à jour`);
  return changes;
}

// ─── Détecte si la réponse LLM est du YAML sub-block (modif) ou du texte (explication) ─
// Chaque sous-bloc commence par sa clé racine : "brief:", "script:" ou "art:"
function looksLikeSubBlockYaml(text: string): boolean {
  const trimmed = text.trim().replace(/^```(?:yaml|yml)?\s*\n?/i, "");
  return /^(brief|script|art)\s*:/i.test(trimmed);
}

// ═══════════════════════════════════════════════════════════════════════

export function BriefChat({
  brief,
  project,
  activeSubBlock = "step2",
}: {
  brief: Brief;
  project: Project | undefined;
  activeSubBlock?: "step1" | "step2" | "step3";
}) {
  const update = useUpdateBrief();
  const apiKeys = useSettings((s) => s.apiKeys);
  const activeModel = useEffectiveModel("brief");
  const activeModelHasKey = !!(activeModel && apiKeys[activeModel.provider]?.key);

  // Cible unifiée pour le prompt de modification
  const target: UnifiedTarget =
    activeSubBlock === "step1" ? "brief" : activeSubBlock === "step3" ? "art" : "script";
  const targetLabel =
    target === "brief" ? "brief (description)" : target === "script" ? "script" : "art oratoire";

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = useMemo<BriefChatMessage[]>(() => brief.chatHistory ?? [], [brief.chatHistory]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const platform = brief.targetPlatforms?.[0];
  const format = brief.targetFormats?.[0];
  const canSend =
    !!activeModel &&
    activeModelHasKey &&
    !!brief.step1 &&
    !!brief.step2 &&
    !!project &&
    !!platform &&
    !!format &&
    input.trim().length >= 3 &&
    !sending;

  // Toujours lire l'état FRAIS du store (évite les race conditions avec les awaits)
  function currentHistory(): BriefChatMessage[] {
    return findBrief(brief.id)?.chatHistory ?? [];
  }
  function appendMessages(msgs: BriefChatMessage[]) {
    update(brief.id, { chatHistory: [...currentHistory(), ...msgs] });
  }
  function replaceMessageById(msgId: string, replacement: BriefChatMessage) {
    const history = currentHistory();
    update(brief.id, {
      chatHistory: history.map((m) => (m.id === msgId ? replacement : m)),
    });
  }

  async function send() {
    if (!canSend || !activeModel || !brief.step1 || !brief.step2 || !project || !platform || !format) return;
    const now = new Date().toISOString();
    const userMsg: BriefChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      kind: "text",
      content: input.trim(),
      targetStep: activeSubBlock,
      at: now,
    };
    const pendingMsg: BriefChatMessage = {
      id: `msg_${Date.now()}_a`,
      role: "assistant",
      kind: "pending",
      content: "",
      targetStep: activeSubBlock,
      at: now,
      modelId: activeModel.id,
    };
    appendMessages([userMsg, pendingMsg]);
    setInput("");
    setSending(true);

    try {
      // Historique filtré sur le sous-bloc actif (évite le mix)
      const history = messages
        .filter((m) => m.kind !== "pending" && m.kind !== "error")
        .filter((m) => !m.targetStep || m.targetStep === activeSubBlock)
        .map((m) => ({
          role: m.role,
          content: m.content,
          summary:
            m.kind === "modification" && m.changes
              ? `Bloc ${m.targetStep ?? activeSubBlock} mis à jour : ${m.changes.join(" ; ")}`
              : m.content,
        }));

      const { systemPrompt, userMessage } = buildUnifiedModifyPrompt({
        platform,
        format,
        language: brief.language,
        idea: brief.idea,
        project,
        step1: brief.step1,
        step2: brief.step2,
        step3: brief.step3,
        target,
        userRequest: userMsg.content,
        chatHistory: history,
      });
      const response = await callLLM({
        modelId: activeModel.id,
        systemPrompt,
        userMessage,
        temperature: 0.7,
        maxTokens: 4096,
      });

      // Décide : YAML (modification) OU texte (explication)
      if (looksLikeSubBlockYaml(response.text)) {
        const yaml = extractYamlFromResponse(response.text);
        const parsed = parseUnifiedSubBlockYaml(yaml, brief.language, brief.step2.kind);

        if (parsed.key === "brief") {
          const changes = diffStep1(brief.step1, parsed.step1);
          const finalMsg: BriefChatMessage = {
            id: pendingMsg.id,
            role: "assistant",
            kind: "modification",
            content: `Description mise à jour`,
            changes,
            targetStep: "step1",
            costUsd: response.costUsd,
            durationMs: response.durationMs,
            modelId: activeModel.id,
            at: new Date().toISOString(),
          };
          update(brief.id, {
            step1: { ...parsed.step1, validated: false, validatedAt: undefined },
            chatHistory: currentHistory().map((m) => (m.id === pendingMsg.id ? finalMsg : m)),
          });
          toast.success("Description modifiée", `${changes.length} section${changes.length > 1 ? "s" : ""}`);
        } else if (parsed.key === "script") {
          const changes = diffStep2(brief.step2, parsed.step2);
          const finalMsg: BriefChatMessage = {
            id: pendingMsg.id,
            role: "assistant",
            kind: "modification",
            content: `Script mis à jour`,
            changes,
            targetStep: "step2",
            costUsd: response.costUsd,
            durationMs: response.durationMs,
            modelId: activeModel.id,
            at: new Date().toISOString(),
          };
          update(brief.id, {
            step2: { ...parsed.step2, validated: false, validatedAt: undefined },
            chatHistory: currentHistory().map((m) => (m.id === pendingMsg.id ? finalMsg : m)),
          });
          toast.success("Script modifié", `${changes.length} élément${changes.length > 1 ? "s" : ""}`);
        } else if (parsed.key === "art") {
          const oldStep3 = brief.step3;
          const changes = oldStep3 ? diffStep3(oldStep3, parsed.step3) : ["Art oratoire ajouté"];
          const finalMsg: BriefChatMessage = {
            id: pendingMsg.id,
            role: "assistant",
            kind: "modification",
            content: `Art oratoire mis à jour`,
            changes,
            targetStep: "step3",
            costUsd: response.costUsd,
            durationMs: response.durationMs,
            modelId: activeModel.id,
            at: new Date().toISOString(),
          };
          update(brief.id, {
            step3: { ...parsed.step3, validated: false, validatedAt: undefined },
            chatHistory: currentHistory().map((m) => (m.id === pendingMsg.id ? finalMsg : m)),
          });
          toast.success("Art oratoire modifié", `${changes.length} élément${changes.length > 1 ? "s" : ""}`);
        }
      } else {
        // Explication texte
        const finalMsg: BriefChatMessage = {
          id: pendingMsg.id,
          role: "assistant",
          kind: "text",
          content: response.text.trim(),
          targetStep: activeSubBlock,
          costUsd: response.costUsd,
          durationMs: response.durationMs,
          modelId: activeModel.id,
          at: new Date().toISOString(),
        };
        replaceMessageById(pendingMsg.id, finalMsg);
      }
    } catch (e) {
      const msg =
        e instanceof LLMError
          ? e.kind === "no-key"
            ? "Clé API manquante"
            : e.kind === "cors"
              ? "Bloqué par CORS — essaie Gemini/Groq"
              : e.message
          : e instanceof BriefYamlError
            ? `YAML invalide : ${e.message}`
            : e instanceof Error
              ? e.message
              : String(e);
      const errMsg: BriefChatMessage = {
        id: pendingMsg.id,
        role: "assistant",
        kind: "error",
        content: msg,
        at: new Date().toISOString(),
      };
      replaceMessageById(pendingMsg.id, errMsg);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  function clearHistory() {
    if (messages.length === 0) return;
    if (!confirm("Effacer tout l'historique du chat ?")) return;
    update(brief.id, { chatHistory: [] });
  }

  const suggestions =
    target === "brief"
      ? [
          "Raccourcis la description",
          "Rends le CTA plus urgent",
          "Ajoute 2 hashtags niche",
          "Que penses-tu du nombre de hashtags ?",
        ]
      : target === "art"
        ? [
            "Ajoute plus de pauses pour respirer",
            "Change la prononciation de X",
            "Rends le débit plus rapide",
            "Quelles techniques de mémorabilité utiliser ?",
          ]
        : brief.step2?.kind === "spoken"
          ? [
              "Raccourcis le hook",
              "Rends le CTA plus subtil (moins commercial)",
              "Ajoute un beat storytelling entre le 2 et le 3",
              "Que penses-tu du rythme narratif ?",
            ]
          : brief.step2?.kind === "slides"
            ? [
                "Ajoute une slide preuve après la 3",
                "Raccourcis les slides trop denses",
                "Rends la cover plus punchy",
                "Le nombre de slides est-il optimal ?",
              ]
            : brief.step2?.kind === "caption"
              ? [
                  "Raccourcis l'overlay",
                  "Ajoute un emoji à l'accroche",
                  "Rends la caption plus concrète",
                  "Que penses-tu de la longueur ?",
                ]
              : [
                  "Étoffe l'introduction",
                  "Ajoute une section preuves/données",
                  "Raccourcis la conclusion",
                  "Que penses-tu de la structure ?",
                ];

  return (
    <div className="h-full flex flex-col overflow-hidden bg-bg-elevated">
      {/* Header chat */}
      <div className="flex-none px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <iconify-icon icon="lucide:message-square" width="15" class="text-accent-cyan"></iconify-icon>
            <div className="text-[12px] font-bold">Chat — modifier & questionner <span className="text-text-muted font-normal">· cible : {targetLabel}</span></div>
          </div>
          {activeModel && (
            <div className="text-[10px] text-text-muted mt-0.5 flex items-center gap-1.5">
              <iconify-icon icon="lucide:sparkles" width="10"></iconify-icon>
              {activeModel.label}
              {!activeModelHasKey && <Badge tone="warning">clé manquante</Badge>}
            </div>
          )}
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-[10px] text-text-muted hover:text-danger flex items-center gap-1"
            title="Effacer l'historique"
          >
            <iconify-icon icon="lucide:trash-2" width="10"></iconify-icon>
            Effacer
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-[11px] text-text-muted leading-relaxed">
            <p className="mb-2">
              Demande des modifications ou pose des questions en langage naturel. L&apos;IA décide s&apos;il
              faut modifier le brief ou t&apos;expliquer quelque chose.
            </p>
            <div className="mt-3">
              <div className="text-[9px] uppercase tracking-wider text-text-muted mb-1.5">Exemples</div>
              <div className="flex flex-col gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="text-left text-[11px] px-2 py-1.5 rounded-md bg-bg-input border border-border-subtle hover:border-accent-cyan text-text-secondary transition-colors"
                  >
                    &laquo; {s} &raquo;
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((m) => (
          <MessageBubble key={m.id} m={m} />
        ))}
      </div>

      {/* Warning si pas de modèle */}
      {(!activeModel || !activeModelHasKey) && (
        <div className="flex-none p-3 border-t border-border-subtle">
          <Alert tone="warning" title={!activeModel ? "Aucun modèle" : "Clé manquante"}>
            <div className="text-[10px]">
              <Link href="/settings/api-keys" className="text-accent-cyan hover:underline">
                Configurer →
              </Link>
            </div>
          </Alert>
        </div>
      )}

      {/* Input */}
      <div className="flex-none p-3 border-t border-border-subtle">
        <Textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Modifier ou poser une question… (ex : « raccourcis la description » ou « que penses-tu du CTA ? »)"
          className="text-[11px] resize-none"
          disabled={sending || !activeModelHasKey}
        />
        <div className="flex items-center justify-between mt-2 gap-2">
          <div className="text-[9px] text-text-muted">Enter pour envoyer · Shift+Enter = nouvelle ligne</div>
          <Button variant="primary" size="sm" onClick={() => void send()} disabled={!canSend}>
            {sending ? (
              <>
                <iconify-icon icon="lucide:loader-2" width="12" class="animate-spin"></iconify-icon>
                Envoi…
              </>
            ) : (
              <>
                <iconify-icon icon="lucide:send" width="12"></iconify-icon>
                Envoyer
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Bulle de message ─────────────────────────────────────────────────

function MessageBubble({ m }: { m: BriefChatMessage }) {
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] px-3 py-2 rounded-lg text-[11px] bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30 whitespace-pre-wrap">
          {m.content}
        </div>
      </div>
    );
  }

  if (m.kind === "pending") {
    return (
      <div className="flex justify-start">
        <div className="max-w-[85%] px-3 py-2 rounded-lg text-[11px] bg-bg-input border border-border-subtle text-text-muted flex items-center gap-2">
          <iconify-icon icon="lucide:loader-2" width="12" class="animate-spin"></iconify-icon>
          <span>L&apos;IA analyse…</span>
        </div>
      </div>
    );
  }

  if (m.kind === "error") {
    return (
      <div className="flex justify-start">
        <div className="max-w-[85%] px-3 py-2 rounded-lg text-[11px] bg-danger/10 text-danger border border-danger/30">
          <div className="font-bold text-[10px] uppercase mb-1">Erreur</div>
          <div>{m.content}</div>
        </div>
      </div>
    );
  }

  if (m.kind === "modification") {
    return (
      <div className="flex justify-start">
        <div className="max-w-[90%] px-3 py-2.5 rounded-lg text-[11px] bg-success/10 text-text-primary border border-success/30 space-y-2">
          <div className="flex items-center gap-2 text-success font-bold text-[11px]">
            <iconify-icon icon="lucide:check-circle-2" width="13"></iconify-icon>
            {m.content}
          </div>
          {m.changes && m.changes.length > 0 && (
            <ul className="list-none pl-0 space-y-0.5 text-text-secondary">
              {m.changes.map((c, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[10.5px]">
                  <span className="text-success flex-shrink-0">•</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="text-[9px] text-text-muted font-mono flex items-center gap-2 pt-1 border-t border-border-subtle">
            {m.modelId && <span>{m.modelId}</span>}
            {m.costUsd !== undefined && <span>· ~${m.costUsd.toFixed(4)}</span>}
            {m.durationMs !== undefined && <span>· {(m.durationMs / 1000).toFixed(1)}s</span>}
          </div>
        </div>
      </div>
    );
  }

  // kind === "text" (explication)
  return (
    <div className="flex justify-start">
      <div className="max-w-[90%] px-3 py-2.5 rounded-lg text-[11px] bg-bg-input text-text-secondary border border-border-subtle space-y-1">
        <MarkdownText className="text-[11px]">{m.content}</MarkdownText>
        <div className="text-[9px] text-text-muted font-mono flex items-center gap-2 pt-1 border-t border-border-subtle">
          {m.modelId && <span>{m.modelId}</span>}
          {m.costUsd !== undefined && <span>· ~${m.costUsd.toFixed(4)}</span>}
          {m.durationMs !== undefined && <span>· {(m.durationMs / 1000).toFixed(1)}s</span>}
        </div>
      </div>
    </div>
  );
}
