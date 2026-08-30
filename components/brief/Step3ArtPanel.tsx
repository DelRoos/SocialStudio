"use client";
import { useState } from "react";
import { clsx } from "clsx";
import { Card, Input, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import type { BriefStep3, ArtoratoirePronunciation } from "@/lib/fixtures/briefs";

interface Props {
  step3: BriefStep3;
  onChange: (patch: Partial<BriefStep3>) => void;
  disabled?: boolean;
}

export function Step3ArtPanel({ step3, onChange, disabled }: Props) {
  return (
    <div className="space-y-3">
      {/* Meta bar */}
      <ArtMetaBar step3={step3} />

      {/* Script annoté (le cœur du bloc) */}
      <EditableTextCard
        icon="lucide:list-tree"
        title="Script annoté (rythme + insistance + intonations)"
        value={step3.annotatedText}
        onSave={(v) => onChange({ annotatedText: v })}
        rows={10}
        mono
        placeholder="Le fullText annoté avec markup inline : [0.3s] pauses · **mot** insistance · ↗ montée · ↘ descente"
        legend='Markup : [0.3s] pause · **mot** insistance · ↗ montée d&apos;intonation · ↘ descente'
        disabled={disabled}
      />

      {/* Notes de prononciation */}
      <PronunciationCard
        notes={step3.pronunciationNotes ?? []}
        onSave={(v) => onChange({ pronunciationNotes: v.length > 0 ? v : undefined })}
        disabled={disabled}
      />

      {/* Delivery tips */}
      <EditableListCard
        icon="lucide:megaphone"
        title="Conseils de délivrance"
        items={step3.deliveryTips}
        onSave={(v) => onChange({ deliveryTips: v })}
        addLabel="+ ajouter un conseil"
        disabled={disabled}
      />

      {/* Memorability devices */}
      <EditableListCard
        icon="lucide:sparkles"
        title="Techniques de mémorabilité utilisées"
        items={step3.memorabilityDevices ?? []}
        onSave={(v) => onChange({ memorabilityDevices: v.length > 0 ? v : undefined })}
        addLabel="+ ajouter une technique"
        disabled={disabled}
      />
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Meta bar
// ═════════════════════════════════════════════════════════════════════════════

function ArtMetaBar({ step3 }: { step3: BriefStep3 }) {
  const chips: Array<{ icon: string; label: string; value: string }> = [];
  if (step3.targetWpm) chips.push({ icon: "lucide:activity", label: "Débit", value: `${step3.targetWpm} m/min` });
  const pronCount = step3.pronunciationNotes?.length ?? 0;
  if (pronCount > 0) chips.push({ icon: "lucide:volume-2", label: "Prononciation", value: `${pronCount} mot${pronCount > 1 ? "s" : ""}` });
  const memCount = step3.memorabilityDevices?.length ?? 0;
  if (memCount > 0) chips.push({ icon: "lucide:sparkles", label: "Techniques", value: `${memCount}` });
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
// Prononciation — liste de { word, note }
// ═════════════════════════════════════════════════════════════════════════════

function PronunciationCard({
  notes,
  onSave,
  disabled,
}: {
  notes: ArtoratoirePronunciation[];
  onSave: (v: ArtoratoirePronunciation[]) => void;
  disabled?: boolean;
}) {
  const [addingWord, setAddingWord] = useState("");
  const [addingNote, setAddingNote] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editWord, setEditWord] = useState("");
  const [editNote, setEditNote] = useState("");

  function addOne() {
    if (!addingWord.trim() || !addingNote.trim()) return;
    onSave([...notes, { word: addingWord.trim(), note: addingNote.trim() }]);
    setAddingWord("");
    setAddingNote("");
  }
  function removeOne(i: number) {
    onSave(notes.filter((_, j) => j !== i));
  }
  function startEdit(i: number) {
    setEditingIndex(i);
    setEditWord(notes[i].word);
    setEditNote(notes[i].note);
  }
  function saveEdit() {
    if (editingIndex === null) return;
    if (!editWord.trim() || !editNote.trim()) {
      removeOne(editingIndex);
    } else {
      onSave(notes.map((n, j) => (j === editingIndex ? { word: editWord.trim(), note: editNote.trim() } : n)));
    }
    setEditingIndex(null);
    setEditWord("");
    setEditNote("");
  }

  return (
    <SectionCard icon="lucide:volume-2" title={`Prononciation (${notes.length})`}>
      <div className="space-y-2">
        {notes.length === 0 && !disabled && (
          <div className="text-[11px] text-text-muted italic">Aucun mot difficile à noter.</div>
        )}
        {notes.map((n, i) =>
          editingIndex === i ? (
            <div key={i} className="border border-border-subtle rounded-md p-2 bg-bg-input/50 space-y-2">
              <Input
                value={editWord}
                onChange={(e) => setEditWord(e.target.value)}
                placeholder="Mot"
                className="text-[12px] font-semibold"
                autoFocus
              />
              <Input
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Comment le prononcer"
                className="text-[12px]"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditingIndex(null)}>Annuler</Button>
                <Button size="sm" variant="primary" onClick={saveEdit}>Enregistrer</Button>
              </div>
            </div>
          ) : (
            <div key={i} className="flex items-start gap-3 border border-border-subtle rounded-md p-2 bg-bg-input/50">
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold text-accent-cyan font-mono">{n.word}</div>
                <div className="text-[11px] text-text-secondary mt-0.5">{n.note}</div>
              </div>
              {!disabled && (
                <div className="flex flex-col gap-1 flex-shrink-0">
                  <button onClick={() => startEdit(i)} className="text-text-muted hover:text-accent-cyan" title="Éditer">
                    <iconify-icon icon="lucide:pencil" width="11"></iconify-icon>
                  </button>
                  <button onClick={() => removeOne(i)} className="text-text-muted hover:text-danger" title="Retirer">
                    <iconify-icon icon="lucide:trash-2" width="11"></iconify-icon>
                  </button>
                </div>
              )}
            </div>
          )
        )}

        {!disabled && (
          <div className="flex items-center gap-2 pt-1">
            <Input
              value={addingWord}
              onChange={(e) => setAddingWord(e.target.value)}
              placeholder="Mot"
              className="text-[11px] font-mono w-32 h-7"
            />
            <Input
              value={addingNote}
              onChange={(e) => setAddingNote(e.target.value)}
              placeholder="Prononciation / astuce"
              className="text-[11px] flex-1 h-7"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addOne();
                }
              }}
            />
            <button
              onClick={addOne}
              disabled={!addingWord.trim() || !addingNote.trim()}
              className="text-accent-cyan hover:text-accent-cyan-hover disabled:opacity-40"
              title="Ajouter"
            >
              <iconify-icon icon="lucide:plus" width="14"></iconify-icon>
            </button>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Éditeurs partagés (dupliqués minimalement du Step2Panel)
// ═════════════════════════════════════════════════════════════════════════════

function SectionCard({
  icon,
  title,
  children,
  onEdit,
  editing,
  legend,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
  editing?: boolean;
  legend?: string;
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
      {legend && <div className="text-[10px] text-text-muted mb-2 font-mono">{legend}</div>}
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
  legend,
  disabled,
}: {
  icon: string;
  title: string;
  value: string;
  onSave: (v: string) => void;
  rows?: number;
  placeholder?: string;
  mono?: boolean;
  legend?: string;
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
      legend={legend}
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
