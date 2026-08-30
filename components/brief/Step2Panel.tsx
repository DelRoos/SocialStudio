"use client";
import { useState } from "react";
import { clsx } from "clsx";
import { Card, Input, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import type { BriefStep2, ScriptSlide, ScriptSection } from "@/lib/fixtures/briefs";

interface Props {
  step2: BriefStep2;
  onChange: (patch: Partial<BriefStep2>) => void;
  disabled?: boolean;
}

// ═════════════════════════════════════════════════════════════════════════════
// Point d'entrée — route selon le kind
// ═════════════════════════════════════════════════════════════════════════════

export function Step2Panel({ step2, onChange, disabled }: Props) {
  switch (step2.kind) {
    case "spoken":
      return <SpokenView step2={step2} onChange={onChange} disabled={disabled} />;
    case "slides":
      return <SlidesView step2={step2} onChange={onChange} disabled={disabled} />;
    case "caption":
      return <CaptionView step2={step2} onChange={onChange} disabled={disabled} />;
    case "written":
      return <WrittenView step2={step2} onChange={onChange} disabled={disabled} />;
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SPOKEN — voix off
// ═════════════════════════════════════════════════════════════════════════════

function SpokenView({ step2, onChange, disabled }: Props) {
  return (
    <div className="space-y-3">
      <SpokenMetaBar step2={step2} onChange={onChange} />
      <EditableTextCard
        icon="lucide:zap"
        title="Hook (3 premières secondes)"
        value={step2.hook ?? ""}
        onSave={(v) => onChange({ hook: v })}
        rows={2}
        placeholder="Accroche punch qui empêche le skip"
        disabled={disabled}
      />
      <EditableListCard
        icon="lucide:list-ordered"
        title="Corps parlé (beats)"
        items={step2.body ?? []}
        onSave={(v) => onChange({ body: v })}
        addLabel="+ ajouter un beat"
        disabled={disabled}
      />
      <EditableCtaCard
        value={step2.spokenCta ?? ""}
        onSave={(v) => onChange({ spokenCta: v })}
        disabled={disabled}
      />
      <EditableTextCard
        icon="lucide:file-text"
        title="Script complet (prêt pour TTS)"
        value={step2.fullText ?? ""}
        onSave={(v) => onChange({ fullText: v })}
        rows={8}
        mono
        placeholder="Le script complet reconstitué, prêt à passer en TTS"
        disabled={disabled}
      />
      <EditableListCard
        icon="lucide:megaphone"
        title="Notes de délivrance (rythme, pauses, intonations)"
        items={step2.deliveryNotes ?? []}
        onSave={(v) => onChange({ deliveryNotes: v })}
        addLabel="+ ajouter une consigne"
        disabled={disabled}
      />
    </div>
  );
}

function SpokenMetaBar({ step2, onChange }: { step2: BriefStep2; onChange: (p: Partial<BriefStep2>) => void }) {
  const chips: Array<{ icon: string; label: string; value: string }> = [];
  if (step2.estimatedDurationSec) chips.push({ icon: "lucide:clock", label: "Durée", value: `${step2.estimatedDurationSec}s` });
  if (step2.wordCount) chips.push({ icon: "lucide:type", label: "Mots", value: `${step2.wordCount}` });
  if (step2.wordsPerMinute) chips.push({ icon: "lucide:activity", label: "Rythme", value: `${step2.wordsPerMinute} m/min` });
  if (step2.tone) chips.push({ icon: "lucide:palette", label: "Ton", value: step2.tone });
  if (chips.length === 0) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono text-text-muted px-1">
      {chips.map((c, i) => (
        <span key={i} className="flex items-center gap-1 bg-bg-input border border-border-subtle rounded px-2 py-1">
          <iconify-icon icon={c.icon} width="10" class="text-accent-cyan"></iconify-icon>
          <span className="text-text-muted">{c.label}</span>
          <span className="text-text-secondary font-sans font-semibold">{c.value}</span>
        </span>
      ))}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// SLIDES — carousel / slide
// ═════════════════════════════════════════════════════════════════════════════

function SlidesView({ step2, onChange, disabled }: Props) {
  const slides = step2.slides ?? [];

  function updateSlide(index: number, patch: Partial<ScriptSlide>) {
    onChange({ slides: slides.map((s) => (s.index === index ? { ...s, ...patch } : s)) });
  }
  function addSlide() {
    const nextIndex = slides.length > 0 ? Math.max(...slides.map((s) => s.index)) + 1 : 1;
    onChange({ slides: [...slides, { index: nextIndex, headline: "", body: "" }] });
  }
  function removeSlide(index: number) {
    onChange({ slides: slides.filter((s) => s.index !== index) });
  }

  return (
    <div className="space-y-3">
      {step2.tone && (
        <div className="text-[10px] font-mono text-text-muted px-1">
          <span className="bg-bg-input border border-border-subtle rounded px-2 py-1">
            <iconify-icon icon="lucide:palette" width="10" class="text-accent-cyan"></iconify-icon>
            {" "}Ton : <span className="text-text-secondary font-sans font-semibold">{step2.tone}</span>
          </span>
        </div>
      )}
      <EditableTextCard
        icon="lucide:image"
        title="Cover / Slide 1 (accroche)"
        value={step2.coverHeadline ?? ""}
        onSave={(v) => onChange({ coverHeadline: v })}
        rows={2}
        placeholder="Accroche visuelle forte (thumbnail)"
        disabled={disabled}
      />

      <SectionCard icon="lucide:layers" title={`Slides (${slides.length})`}>
        <div className="space-y-2">
          {slides.map((s) => (
            <SlideEditor
              key={s.index}
              slide={s}
              onSave={(patch) => updateSlide(s.index, patch)}
              onRemove={() => removeSlide(s.index)}
              disabled={disabled}
            />
          ))}
          {!disabled && (
            <button
              onClick={addSlide}
              className="w-full text-[11px] text-text-muted hover:text-accent-cyan border border-dashed border-border-subtle rounded-md py-2 flex items-center justify-center gap-1"
            >
              <iconify-icon icon="lucide:plus" width="12"></iconify-icon>
              Ajouter une slide
            </button>
          )}
          {slides.length === 0 && disabled && (
            <div className="text-[11px] text-text-muted italic">(aucune slide)</div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

function SlideEditor({
  slide,
  onSave,
  onRemove,
  disabled,
}: {
  slide: ScriptSlide;
  onSave: (patch: Partial<ScriptSlide>) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [headline, setHeadline] = useState(slide.headline);
  const [body, setBody] = useState(slide.body);
  const [cta, setCta] = useState(slide.cta ?? "");

  function save() {
    const patch: Partial<ScriptSlide> = {};
    if (headline !== slide.headline) patch.headline = headline;
    if (body !== slide.body) patch.body = body;
    const newCta = cta.trim() || undefined;
    if (newCta !== slide.cta) patch.cta = newCta;
    if (Object.keys(patch).length > 0) onSave(patch);
    setEditing(false);
  }

  return (
    <div className="border border-border-subtle rounded-md p-3 bg-bg-input/50">
      <div className="flex items-start gap-3">
        <div className="w-7 h-7 rounded-full bg-accent-cyan/15 text-accent-cyan text-[12px] font-bold flex items-center justify-center flex-shrink-0">
          {slide.index}
        </div>
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="space-y-2">
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Titre-choc"
                className="text-[12px] font-semibold"
                autoFocus
              />
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                placeholder="Corps de la slide"
                className="text-[11px]"
              />
              <Input
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="CTA optionnel"
                className="text-[11px]"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => {
                  setHeadline(slide.headline); setBody(slide.body); setCta(slide.cta ?? "");
                  setEditing(false);
                }}>Annuler</Button>
                <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-[12px] font-semibold text-text-primary">{slide.headline || <span className="italic text-text-muted">(sans titre)</span>}</div>
              <div className="text-[11px] text-text-secondary mt-1 whitespace-pre-wrap leading-relaxed">
                {slide.body || <span className="italic text-text-muted">(vide)</span>}
              </div>
              {slide.cta && (
                <div className="text-[10px] mt-1.5 text-accent-cyan font-semibold">
                  → {slide.cta}
                </div>
              )}
            </>
          )}
        </div>
        {!disabled && !editing && (
          <div className="flex flex-col gap-1 flex-shrink-0">
            <button
              onClick={() => setEditing(true)}
              className="text-text-muted hover:text-accent-cyan"
              title="Éditer"
            >
              <iconify-icon icon="lucide:pencil" width="12"></iconify-icon>
            </button>
            <button
              onClick={onRemove}
              className="text-text-muted hover:text-danger"
              title="Retirer"
            >
              <iconify-icon icon="lucide:trash-2" width="12"></iconify-icon>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// CAPTION — image + overlay
// ═════════════════════════════════════════════════════════════════════════════

function CaptionView({ step2, onChange, disabled }: Props) {
  return (
    <div className="space-y-3">
      {step2.tone && (
        <div className="text-[10px] font-mono text-text-muted px-1">
          <span className="bg-bg-input border border-border-subtle rounded px-2 py-1">
            <iconify-icon icon="lucide:palette" width="10" class="text-accent-cyan"></iconify-icon>
            {" "}Ton : <span className="text-text-secondary font-sans font-semibold">{step2.tone}</span>
          </span>
        </div>
      )}
      <EditableTextCard
        icon="lucide:type"
        title="Texte incrusté (overlay sur l'image)"
        value={step2.overlayText ?? ""}
        onSave={(v) => onChange({ overlayText: v })}
        rows={2}
        placeholder="Texte court, gros, très lisible"
        disabled={disabled}
      />
      <EditableTextCard
        icon="lucide:message-square"
        title="Caption (texte du post sous l'image)"
        value={step2.caption ?? ""}
        onSave={(v) => onChange({ caption: v })}
        rows={6}
        placeholder="Accroche → développement → CTA"
        disabled={disabled}
      />
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// WRITTEN — pdf / long-form
// ═════════════════════════════════════════════════════════════════════════════

function WrittenView({ step2, onChange, disabled }: Props) {
  const sections = step2.sections ?? [];

  function updateSection(idx: number, patch: Partial<ScriptSection>) {
    onChange({ sections: sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)) });
  }
  function addSection() {
    onChange({ sections: [...sections, { title: "", content: "" }] });
  }
  function removeSection(idx: number) {
    onChange({ sections: sections.filter((_, i) => i !== idx) });
  }

  return (
    <div className="space-y-3">
      {step2.tone && (
        <div className="text-[10px] font-mono text-text-muted px-1">
          <span className="bg-bg-input border border-border-subtle rounded px-2 py-1">
            <iconify-icon icon="lucide:palette" width="10" class="text-accent-cyan"></iconify-icon>
            {" "}Ton : <span className="text-text-secondary font-sans font-semibold">{step2.tone}</span>
          </span>
        </div>
      )}
      <EditableTextCard
        icon="lucide:corner-down-right"
        title="Introduction"
        value={step2.introduction ?? ""}
        onSave={(v) => onChange({ introduction: v })}
        rows={4}
        disabled={disabled}
      />

      <SectionCard icon="lucide:list" title={`Sections (${sections.length})`}>
        <div className="space-y-2">
          {sections.map((s, i) => (
            <SectionEditor
              key={i}
              section={s}
              onSave={(patch) => updateSection(i, patch)}
              onRemove={() => removeSection(i)}
              disabled={disabled}
            />
          ))}
          {!disabled && (
            <button
              onClick={addSection}
              className="w-full text-[11px] text-text-muted hover:text-accent-cyan border border-dashed border-border-subtle rounded-md py-2 flex items-center justify-center gap-1"
            >
              <iconify-icon icon="lucide:plus" width="12"></iconify-icon>
              Ajouter une section
            </button>
          )}
        </div>
      </SectionCard>

      <EditableTextCard
        icon="lucide:corner-down-left"
        title="Conclusion"
        value={step2.conclusion ?? ""}
        onSave={(v) => onChange({ conclusion: v })}
        rows={4}
        disabled={disabled}
      />
    </div>
  );
}

function SectionEditor({
  section,
  onSave,
  onRemove,
  disabled,
}: {
  section: ScriptSection;
  onSave: (patch: Partial<ScriptSection>) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(section.title);
  const [content, setContent] = useState(section.content);

  function save() {
    const patch: Partial<ScriptSection> = {};
    if (title !== section.title) patch.title = title;
    if (content !== section.content) patch.content = content;
    if (Object.keys(patch).length > 0) onSave(patch);
    setEditing(false);
  }

  return (
    <div className="border border-border-subtle rounded-md p-3 bg-bg-input/50">
      {editing ? (
        <div className="space-y-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de la section"
            className="text-[12px] font-semibold"
            autoFocus
          />
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            placeholder="Contenu"
            className="text-[11px]"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => {
              setTitle(section.title); setContent(section.content); setEditing(false);
            }}>Annuler</Button>
            <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-semibold text-text-primary">
              {section.title || <span className="italic text-text-muted">(sans titre)</span>}
            </div>
            <div className="text-[11px] text-text-secondary mt-1 whitespace-pre-wrap leading-relaxed">
              {section.content || <span className="italic text-text-muted">(vide)</span>}
            </div>
          </div>
          {!disabled && (
            <div className="flex flex-col gap-1 flex-shrink-0">
              <button onClick={() => setEditing(true)} className="text-text-muted hover:text-accent-cyan" title="Éditer">
                <iconify-icon icon="lucide:pencil" width="12"></iconify-icon>
              </button>
              <button onClick={onRemove} className="text-text-muted hover:text-danger" title="Retirer">
                <iconify-icon icon="lucide:trash-2" width="12"></iconify-icon>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Éditeurs partagés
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

function EditableTextCard({
  icon,
  title,
  value,
  onSave,
  rows = 4,
  placeholder,
  mono,
  disabled,
}: {
  icon: string;
  title: string;
  value: string;
  onSave: (v: string) => void;
  rows?: number;
  placeholder?: string;
  mono?: boolean;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function save() {
    if (draft !== value) onSave(draft);
    setEditing(false);
  }

  return (
    <SectionCard
      icon={icon}
      title={title}
      onEdit={disabled ? undefined : () => (setDraft(value), setEditing(true))}
      editing={editing}
    >
      {editing ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={rows}
            autoFocus
            className={clsx("text-[12px]", mono && "font-mono")}
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
            <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
          </div>
        </div>
      ) : (
        <p className={clsx("text-[12px] text-text-secondary leading-relaxed m-0 whitespace-pre-wrap", mono && "font-mono")}>
          {value || <span className="italic text-text-muted">{placeholder ?? "(vide)"}</span>}
        </p>
      )}
    </SectionCard>
  );
}

function EditableListCard({
  icon,
  title,
  items,
  onSave,
  addLabel,
  disabled,
}: {
  icon: string;
  title: string;
  items: string[];
  onSave: (v: string[]) => void;
  addLabel: string;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(items.join("\n"));

  function save() {
    const list = draft.split("\n").map((s) => s.trim()).filter(Boolean);
    if (JSON.stringify(list) !== JSON.stringify(items)) onSave(list);
    setEditing(false);
  }

  return (
    <SectionCard
      icon={icon}
      title={`${title} (${items.length})`}
      onEdit={disabled ? undefined : () => (setDraft(items.join("\n")), setEditing(true))}
      editing={editing}
    >
      {editing ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.max(4, items.length + 1)}
            autoFocus
            className="text-[12px] font-mono"
            placeholder={addLabel}
          />
          <div className="flex items-center justify-between text-[10px] text-text-muted">
            <span>Un élément par ligne</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
              <Button size="sm" variant="primary" onClick={save}>Enregistrer</Button>
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="text-[11px] text-text-muted italic">(aucun)</div>
      ) : (
        <ul className="m-0 pl-0 list-none space-y-2">
          {items.map((m, i) => (
            <li key={i} className="flex items-start gap-2 text-[12px] text-text-primary">
              <span className="w-5 h-5 rounded-full bg-accent-cyan/15 text-accent-cyan text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="leading-relaxed whitespace-pre-wrap">{m}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function EditableCtaCard({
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
    if (draft.trim() !== value) onSave(draft.trim());
    setEditing(false);
  }

  return (
    <SectionCard
      icon="lucide:megaphone"
      title="CTA parlé"
      onEdit={disabled ? undefined : () => (setDraft(value), setEditing(true))}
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
      ) : value ? (
        <div className="text-[13px] font-semibold text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/30 rounded px-3 py-2 text-center">
          {value}
        </div>
      ) : (
        <div className="text-[11px] text-text-muted italic">(pas encore défini)</div>
      )}
    </SectionCard>
  );
}
