"use client";
import { useState } from "react";
import { mediaAssets, MediaKind } from "@/lib/fixtures/media";
import { Card, Badge, Label, Input, PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/Button";

const kindTabs: { kind: MediaKind | "all"; label: string; icon: string }[] = [
  { kind: "all", label: "Tous", icon: "lucide:layers" },
  { kind: "music", label: "Music", icon: "lucide:music-2" },
  { kind: "sfx", label: "SFX", icon: "lucide:zap" },
  { kind: "voice", label: "Voice", icon: "lucide:mic" },
  { kind: "photo", label: "Photos", icon: "lucide:camera" },
  { kind: "illustration", label: "Illustrations", icon: "lucide:palette" },
  { kind: "icon", label: "Icons", icon: "lucide:shapes" },
];

export default function MediaLibraryPage() {
  const [activeKind, setActiveKind] = useState<MediaKind | "all">("all");
  const [query, setQuery] = useState("");
  const filtered = mediaAssets.filter(
    (m) => (activeKind === "all" || m.kind === activeKind) && (query === "" || m.name.toLowerCase().includes(query.toLowerCase()) || m.tags.some((t) => t.includes(query.toLowerCase())))
  );

  return (
    <div className="grid grid-cols-[220px_1fr] min-h-full">
      {/* Filters */}
      <aside className="border-r border-border-subtle bg-[#08080A] p-4 flex flex-col gap-4">
        <h3 className="text-[13px] font-bold m-0">Filtres</h3>
        <div>
          <Label>Type</Label>
          <div className="flex flex-col gap-0.5">
            {kindTabs.map((t) => (
              <button
                key={t.kind}
                onClick={() => setActiveKind(t.kind)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] text-left transition-colors ${
                  activeKind === t.kind ? "bg-[rgba(0,217,255,0.15)] text-accent-cyan" : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                }`}
              >
                <iconify-icon icon={t.icon} width="14"></iconify-icon>
                <span className="flex-1">{t.label}</span>
                <span className="text-[10px] font-mono text-text-muted">
                  {t.kind === "all" ? mediaAssets.length : mediaAssets.filter((m) => m.kind === t.kind).length}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Licenses</Label>
          <div className="flex flex-col gap-1.5 text-[12px]">
            <label className="flex items-center gap-2 cursor-pointer text-text-secondary">
              <input type="checkbox" defaultChecked className="accent-accent-cyan" />CC0
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-text-secondary">
              <input type="checkbox" defaultChecked className="accent-accent-cyan" />CC-BY
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-text-secondary">
              <input type="checkbox" defaultChecked className="accent-accent-cyan" />Commercial
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-text-secondary">
              <input type="checkbox" className="accent-accent-cyan" />Internal
            </label>
          </div>
        </div>
      </aside>

      <div className="p-6 max-w-[1000px]">
        <PageHeader
          title="Media library"
          subtitle={`${mediaAssets.length} assets · réutilisables par tous les briefs`}
          actions={
            <>
              <Button variant="secondary">
                <iconify-icon icon="lucide:upload" width="14"></iconify-icon>
                Upload
              </Button>
              <Button variant="primary">
                <iconify-icon icon="lucide:sparkles" width="14"></iconify-icon>
                Scout externe
              </Button>
            </>
          }
        />

        <Card className="p-3 mb-4 flex items-center gap-2">
          <iconify-icon icon="lucide:search" width="15" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par nom ou tag..."
            className="flex-1 bg-transparent border-none outline-none text-[13px]"
          />
        </Card>

        <div className="grid grid-cols-4 gap-3">
          {filtered.map((asset) => (
            <Card key={asset.id} hoverable className="p-0 overflow-hidden">
              <div className={`aspect-[4/3] flex items-center justify-center relative ${
                asset.kind === "music" ? "bg-gradient-to-br from-[rgba(0,217,255,0.15)] to-[rgba(255,107,53,0.15)]" :
                asset.kind === "sfx" ? "bg-gradient-to-br from-[rgba(251,191,36,0.15)] to-[rgba(255,107,53,0.15)]" :
                asset.kind === "photo" ? "bg-gradient-to-br from-[rgba(96,165,250,0.15)] to-[rgba(139,92,246,0.15)]" :
                asset.kind === "illustration" ? "bg-gradient-to-br from-[rgba(139,92,246,0.15)] to-[rgba(0,217,255,0.15)]" :
                "bg-gradient-to-br from-bg-input to-bg-hover"
              }`}>
                <iconify-icon
                  icon={kindIcon(asset.kind)}
                  width="36"
                  style={{ color: kindColor(asset.kind) }}
                ></iconify-icon>
                {asset.kind === "music" && asset.duration_ms && (
                  <div className="absolute bottom-1 right-1 bg-black/60 backdrop-blur px-1.5 py-0.5 rounded text-[10px] text-white font-mono">
                    {formatDuration(asset.duration_ms)}
                  </div>
                )}
              </div>
              <div className="p-2.5">
                <div className="text-[12px] font-semibold truncate">{asset.name}</div>
                <div className="text-[10px] text-text-muted font-mono mt-0.5">
                  {asset.bpm && `${asset.bpm} bpm · `}
                  {asset.duration_ms && `${formatDuration(asset.duration_ms)} · `}
                  {asset.license}
                </div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {asset.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-bg-input text-text-secondary font-mono">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filtered.length === 0 && (
          <Card className="text-center py-16">
            <iconify-icon icon="lucide:inbox" width="40" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
            <h4 className="mt-3 text-[14px] font-bold">Aucun asset dans cette catégorie</h4>
            <p className="text-[12px] text-text-muted mt-1">Uploader un fichier ou consulter le scout externe.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function kindIcon(k: MediaKind) {
  return { music: "lucide:music-2", sfx: "lucide:zap", voice: "lucide:mic", photo: "lucide:image", illustration: "lucide:palette", icon: "lucide:shapes" }[k];
}
function kindColor(k: MediaKind) {
  return { music: "var(--c-accent-cyan)", sfx: "var(--c-warning)", voice: "var(--c-accent-orange)", photo: "var(--c-info)", illustration: "#8B5CF6", icon: "var(--c-text-secondary)" }[k];
}
function formatDuration(ms: number) {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
