"use client";
import { clsx } from "clsx";
import { Badge } from "@/components/ui";
import { BRIEF_STEPS, type BriefStepId } from "@/lib/store/settings";
import type { Brief } from "@/lib/fixtures/briefs";

type StepStatus = "done" | "current" | "pending" | "upcoming";

// Étapes déjà implémentées côté app (le reste est marqué "à venir")
const IMPLEMENTED_STEPS: BriefStepId[] = ["brief", "tts"];

export function PipelineStepsSidebar({ brief }: { brief: Brief }) {
  // Le "Brief" unifié est validé quand step1+step2+step3 sont tous validés
  // (step3 est optionnel — n'existe que pour kind = spoken)
  const briefValidated =
    !!brief.step1?.validated &&
    !!brief.step2?.validated &&
    (!brief.step3 || !!brief.step3.validated);
  const briefStarted = !!brief.step1 || !!brief.step2;

  // TTS n'est pertinent que si le kind est "spoken"
  const kind = brief.step2?.kind;
  const ttsApplicable = kind === "spoken";

  function statusOf(stepId: BriefStepId, index: number): StepStatus {
    if (stepId === "brief") {
      if (briefValidated) return "done";
      if (briefStarted) return "current";
      return "pending";
    }
    if (stepId === "tts") {
      if (!ttsApplicable) return "upcoming";  // non applicable pour slides/caption/written
      if (brief.step4?.validated) return "done";
      if (brief.step4) return "current";
      if (briefValidated) return "current";
      return "pending";
    }
    // Étapes non implémentées
    if (!IMPLEMENTED_STEPS.includes(stepId)) return "upcoming";
    // Étapes implémentées mais pas encore atteintes
    const prev = BRIEF_STEPS[index - 1];
    if (prev && statusOf(prev.id, index - 1) === "done") return "current";
    return "pending";
  }

  const progressCount = BRIEF_STEPS.filter(
    (s, i) => statusOf(s.id, i) === "done"
  ).length;

  return (
    <div className="h-full flex flex-col overflow-hidden bg-bg-elevated border-r border-border-subtle">
      {/* Header */}
      <div className="flex-none px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <iconify-icon icon="lucide:list-checks" width="15" class="text-accent-cyan"></iconify-icon>
            <div className="text-[12px] font-bold">Pipeline</div>
          </div>
          <Badge tone={progressCount > 0 ? "success" : "neutral"}>
            {progressCount} / {BRIEF_STEPS.length}
          </Badge>
        </div>
        <div className="text-[10px] text-text-muted mt-0.5">
          {IMPLEMENTED_STEPS.length} étape{IMPLEMENTED_STEPS.length > 1 ? "s" : ""} disponible
          {IMPLEMENTED_STEPS.length > 1 ? "s" : ""} · le reste arrive
        </div>
      </div>

      {/* Steps list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {BRIEF_STEPS.map((step, i) => {
          const status = statusOf(step.id, i);
          const implemented = IMPLEMENTED_STEPS.includes(step.id);
          return (
            <StepItem
              key={step.id}
              index={i + 1}
              label={step.label}
              description={step.description}
              icon={step.icon}
              status={status}
              implemented={implemented}
            />
          );
        })}
      </div>
    </div>
  );
}

function StepItem({
  index,
  label,
  description,
  icon,
  status,
  implemented,
}: {
  index: number;
  label: string;
  description: string;
  icon: string;
  status: StepStatus;
  implemented: boolean;
}) {
  const statusIcon = !implemented
    ? "lucide:lock"
    : status === "done"
      ? "lucide:check-circle-2"
      : status === "current"
        ? "lucide:play-circle"
        : "lucide:circle-dashed";

  const statusTitle = !implemented
    ? "À venir"
    : status === "done"
      ? "Terminé"
      : status === "current"
        ? "En cours"
        : "En attente";

  const statusColor =
    status === "done"
      ? "text-success"
      : status === "current"
        ? "text-accent-cyan"
        : "text-text-muted";

  return (
    <div
      className={clsx(
        "flex items-start gap-2.5 p-2.5 rounded-md border transition-colors",
        status === "current"
          ? "border-accent-cyan/50 bg-accent-cyan/5"
          : status === "done"
            ? "border-success/30 bg-success/5"
            : "border-border-subtle bg-bg-input opacity-70"
      )}
      title={statusTitle}
    >
      <div
        className={clsx(
          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border flex-shrink-0",
          status === "done"
            ? "border-success bg-success/15 text-success"
            : status === "current"
              ? "border-accent-cyan bg-accent-cyan/15 text-accent-cyan"
              : "border-border-strong bg-bg-base text-text-muted"
        )}
      >
        {status === "done" ? <iconify-icon icon="lucide:check" width="11"></iconify-icon> : index}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <iconify-icon icon={icon} width="12" class={statusColor}></iconify-icon>
          <div className="text-[11px] font-bold truncate">{label}</div>
        </div>
        <div className="text-[10px] text-text-muted mt-0.5 leading-snug line-clamp-2">{description}</div>
      </div>
      <iconify-icon
        icon={statusIcon}
        width="15"
        class={clsx(statusColor, "flex-shrink-0 mt-0.5")}
        title={statusTitle}
      ></iconify-icon>
    </div>
  );
}
