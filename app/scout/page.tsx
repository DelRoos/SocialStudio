import { scoutSuggestions } from "@/lib/fixtures/media";
import { Card, Badge, PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/Button";

export default function ScoutPage() {
  return (
    <div className="max-w-[1000px] mx-auto p-8">
      <PageHeader
        title="Asset scout"
        subtitle="Suggestions d'assets externes depuis Iconify, Unsplash, Pexels, Freesound, Pixabay Music, unDraw, Storyset."
      />

      {scoutSuggestions.map((s) => (
        <Card key={s.id} className="mb-4">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-1">Requête agent</div>
              <p className="m-0 text-[14px] italic">"{s.requirement}"</p>
            </div>
            <Badge tone="cyan">{s.candidates.length} candidats</Badge>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {s.candidates.map((c, i) => (
              <div key={i} className="border border-border-subtle rounded-lg p-3">
                <div className="aspect-video bg-gradient-to-br from-bg-input to-bg-hover rounded-md mb-2 flex items-center justify-center">
                  <iconify-icon icon="lucide:image" width="28" style={{ color: "var(--c-text-muted)" }}></iconify-icon>
                </div>
                <div className="text-[12px] font-semibold mb-1">{c.title}</div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge tone="info">{c.source}</Badge>
                  <span className="text-[10px] text-text-muted font-mono">{c.license}</span>
                </div>
                <div className="text-[11px] text-text-muted mb-3 line-clamp-2">{c.why}</div>
                <div className="flex gap-1">
                  <Button variant="secondary" size="sm" className="flex-1">
                    <iconify-icon icon="lucide:external-link" width="11"></iconify-icon>
                    Ouvrir
                  </Button>
                  <Button variant="ghost" size="sm">
                    <iconify-icon icon="lucide:upload" width="11"></iconify-icon>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
