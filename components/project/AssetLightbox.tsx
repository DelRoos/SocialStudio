"use client";
import { Dialog } from "@/components/ui/Dialog";
import { Badge } from "@/components/ui";
import type { ProjectAsset } from "@/lib/fixtures/projects";

export function AssetLightbox({ asset, onClose }: { asset: ProjectAsset | null; onClose: () => void }) {
  if (!asset) return null;
  return (
    <Dialog open={!!asset} onClose={onClose} title={asset.displayName || asset.name} size="xl">
      <div className="p-4 flex flex-col gap-3 max-h-[85vh]">
        <div className="flex-1 min-h-0 flex items-center justify-center bg-black/40 rounded-md overflow-hidden">
          {asset.kind === "image" ? (
            <img
              src={asset.url}
              alt={asset.name}
              className="max-w-full max-h-[70vh] object-contain"
            />
          ) : asset.kind === "video" ? (
            <video src={asset.url} controls autoPlay className="max-w-full max-h-[70vh]" />
          ) : asset.kind === "audio" ? (
            <div className="p-6 flex flex-col items-center gap-3">
              <iconify-icon icon="lucide:audio-lines" width="48" class="text-accent-cyan"></iconify-icon>
              <audio src={asset.url} controls className="w-96 max-w-full" />
            </div>
          ) : (
            <div className="p-8 flex flex-col items-center gap-2 text-text-muted">
              <iconify-icon icon="lucide:file" width="48"></iconify-icon>
              <div className="text-[12px]">Aperçu non disponible pour ce type de fichier.</div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] pt-2 border-t border-border-subtle">
          <span className="font-mono text-text-secondary">{asset.name}</span>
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
          {asset.description && (
            <div className="w-full text-[11px] text-text-secondary italic mt-1 leading-relaxed">
              {asset.description}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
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
