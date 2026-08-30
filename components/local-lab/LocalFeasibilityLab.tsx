"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Badge, Card, PageHeader, ProgressBar } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { toast } from "@/lib/store/toasts";
import { getStorageSnapshot, inspectBrowserCapabilities, requestPersistentStorage } from "@/lib/local-lab/capabilities";
import { appendEvent, deleteLabRecord, getAllLabRecords, markRunningJobsInterrupted, putLabRecord } from "@/lib/local-lab/db";
import { startTabCoordinator, type TabRole } from "@/lib/local-lab/coordinator";
import { deleteOpfsFile, readOpfsFile, writeOpfsFile } from "@/lib/local-lab/opfs";
import { DEMO_PROJECT_ID, ensureDemoProject, exportProjectBundle, importLocalAsset, restoreProjectBundle } from "@/lib/local-lab/project-bundle";
import { downloadBlob, renderDemoAudio, renderDemoPng, renderDemoVideo } from "@/lib/local-lab/renderers";
import { checkpointJob, completeJob, failJob, newJob } from "@/lib/local-lab/workflow";
import type { CapabilityResult, LocalAsset, LocalEvent, LocalJob, LocalProject, PerformanceMeasure, StorageSnapshot } from "@/lib/local-lab/types";

type Artifact = "png" | "audio" | "video";

export default function LocalFeasibilityLab() {
  const [capabilities, setCapabilities] = useState<CapabilityResult[]>([]); const [storage, setStorage] = useState<StorageSnapshot>();
  const [project, setProject] = useState<LocalProject>(); const [assets, setAssets] = useState<LocalAsset[]>([]); const [jobs, setJobs] = useState<LocalJob[]>([]);
  const [events, setEvents] = useState<LocalEvent[]>([]); const [metrics, setMetrics] = useState<PerformanceMeasure[]>([]); const [role, setRole] = useState<TabRole>("unsupported");
  const [busy, setBusy] = useState<string>(); const [videoProgress, setVideoProgress] = useState(0); const [urls, setUrls] = useState<Partial<Record<Artifact, string>>>({});
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    const [nextAssets, nextJobs, nextEvents, nextMetrics, nextStorage] = await Promise.all([
      getAllLabRecords<LocalAsset>("assets"), getAllLabRecords<LocalJob>("jobs"), getAllLabRecords<LocalEvent>("events"), getAllLabRecords<PerformanceMeasure>("metrics"), getStorageSnapshot(),
    ]);
    setAssets(nextAssets.filter(a => a.projectId === DEMO_PROJECT_ID)); setJobs(nextJobs.filter(j => j.projectId === DEMO_PROJECT_ID).sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
    setEvents(nextEvents.sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12)); setMetrics(nextMetrics.sort((a,b) => b.createdAt.localeCompare(a.createdAt))); setStorage(nextStorage);
  }, []);

  useEffect(() => {
    let alive = true; const stopCoordinator = startTabCoordinator(setRole);
    void (async () => {
      try { const interrupted = await markRunningJobsInterrupted(); const demo = await ensureDemoProject(); const checks = await inspectBrowserCapabilities(); if (!alive) return;
        setProject(demo); setCapabilities(checks); await refresh(); if (interrupted.length) toast.warning("Tâche interrompue détectée", "Le dernier checkpoint est conservé.");
      } catch (error) { toast.error("Diagnostic impossible", message(error)); }
    })();
    return () => { alive = false; stopCoordinator(); abortRef.current?.abort(); Object.values(urls).forEach(url => URL.revokeObjectURL(url)); };
  // urls are intentionally not a dependency: cleanup is only for component teardown.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  const completed = useMemo(() => new Set(jobs.filter(j => j.status === "completed").map(j => j.type)), [jobs]);
  const criticalFailures = capabilities.filter(c => c.critical && c.state === "incompatible");
  const verdict = criticalFailures.length ? "NO-GO" : completed.has("png") && completed.has("audio") && completed.has("video") ? (capabilities.some(c => c.critical && c.state !== "compatible") ? "GO avec limitations" : "GO") : "Tests incomplets";

  const measure = async (operation: string, started: number, bytes?: number) => putLabRecord("metrics", { id: crypto.randomUUID(), projectId: DEMO_PROJECT_ID, operation, durationMs: performance.now() - started, outputBytes: bytes, createdAt: new Date().toISOString() });
  const expose = (kind: Artifact, blob: Blob) => { setUrls(old => { if (old[kind]) URL.revokeObjectURL(old[kind]!); return { ...old, [kind]: URL.createObjectURL(blob) }; }); };

  async function runArtifact(kind: Artifact, resumed?: LocalJob) {
    if (role === "observer") { toast.warning("Onglet observateur", "Lance le test depuis l'onglet orchestrateur."); return; }
    let job = resumed ? { ...resumed, status: "running" as const, attempt: resumed.attempt + 1, error: undefined, updatedAt: new Date().toISOString() } : newJob(DEMO_PROJECT_ID, kind, `Démonstration ${kind.toUpperCase()}`);
    setBusy(job.id); const started = performance.now(); await putLabRecord("jobs", job);
    try {
      job = await checkpointJob(job, 10, "Entrées validées", { deterministic: true }); let blob: Blob; let path: string;
      if (kind === "png") { blob = await renderDemoPng(); path = `projects/${DEMO_PROJECT_ID}/renders/demo.png`; job = await checkpointJob(job, 70, "Canvas rendu"); }
      else if (kind === "audio") { blob = await renderDemoAudio(); path = `projects/${DEMO_PROJECT_ID}/renders/demo-master.wav`; job = await checkpointJob(job, 70, "Mix audio rendu"); }
      else { abortRef.current = new AbortController(); setVideoProgress(0); blob = await renderDemoVideo(setVideoProgress, abortRef.current.signal); path = `projects/${DEMO_PROJECT_ID}/renders/demo-video.webm`; job = await checkpointJob(job, 85, "Flux vidéo encodé", { strategy: "restart-current-short-render" }); }
      await writeOpfsFile(path, blob); await measure(`Rendu ${kind}`, started, blob.size); await completeJob(job, path); expose(kind, blob); await appendEvent(`${kind.toUpperCase()} produit localement (${formatBytes(blob.size)})`, "info", "render", DEMO_PROJECT_ID); toast.success(`${kind.toUpperCase()} prêt`, "Artefact sauvegardé dans OPFS.");
    } catch (error) { await failJob(job, error, error instanceof DOMException && error.name === "AbortError"); toast.error("Rendu non terminé", message(error)); }
    finally { abortRef.current = null; setBusy(undefined); await refresh(); }
  }

  async function downloadStored(kind: Artifact) {
    const job = jobs.find(j => j.type === kind && j.status === "completed" && j.resultPath); if (!job?.resultPath) return;
    const blob = await readOpfsFile(job.resultPath); downloadBlob(blob, kind === "png" ? "socialstudio-demo.png" : kind === "audio" ? "socialstudio-demo.wav" : "socialstudio-demo.webm");
  }

  async function handleAsset(file?: File) {
    if (!file) return; setBusy("asset"); try { const asset = await importLocalAsset(file); await appendEvent(`Asset importé : ${asset.name}`, "info", "storage", DEMO_PROJECT_ID); toast.success("Asset conservé", `${asset.name} est dans OPFS.`); await refresh(); } catch (error) { toast.error("Asset refusé", message(error)); } finally { setBusy(undefined); }
  }
  async function removeAsset(asset: LocalAsset) { await deleteOpfsFile(asset.path); await deleteLabRecord("assets", asset.id); await refresh(); toast.info("Asset supprimé", "L'espace OPFS correspondant a été libéré."); }
  async function restore(file?: File) { if (!file) return; try { const bundle = await restoreProjectBundle(file); setProject(bundle.project); await refresh(); toast.success("Projet restauré", "Manifest et empreintes validés."); } catch (error) { toast.error("Import bloqué", message(error)); } }

  return <div className="p-8 max-w-[1280px] mx-auto">
    <PageHeader title="Faisabilité locale — Itération 0" subtitle="Stocker, interrompre, reprendre, rendre et exporter sans backend ni cloud." actions={<Badge tone={verdict === "GO" ? "success" : verdict === "NO-GO" ? "danger" : verdict.includes("limitations") ? "warning" : "neutral"}>{verdict}</Badge>} />
    <div className="grid grid-cols-4 gap-3 mb-5">
      <Stat icon="lucide:hard-drive" label="Stockage" value={storage ? `${formatBytes(storage.usage)} / ${formatBytes(storage.quota)}` : "Analyse…"} />
      <Stat icon="lucide:shield-check" label="Persistance" value={storage?.persisted ? "Accordée" : "Non garantie"} tone={storage?.persisted ? "success" : "warning"} />
      <Stat icon="lucide:panels-top-left" label="Cet onglet" value={role === "leader" ? "Orchestrateur" : role === "observer" ? "Observateur" : "Non contrôlé"} />
      <Stat icon="lucide:check-check" label="Preuves réussies" value={`${["png","audio","video"].filter(x => completed.has(x as LocalJob["type"])).length} / 3`} />
    </div>
    {role === "observer" && <Alert tone="warning" title="Second onglet détecté">Cet onglet observe les données, mais ne lance aucun rendu afin d'éviter les doublons.</Alert>}

    <Section title="Environnement officiellement supporté" icon="lucide:monitor-check">
      <div className="grid grid-cols-2 gap-4"><Card className="p-4"><List items={["Chrome ou Edge desktop récent", "localhost ou HTTPS", "mode normal, hors navigation privée", "PWA installable après un build de production"]} good /></Card><Card className="p-4"><List items={["Firefox, Safari et mobile exclus", "aucune authentification", "aucun stockage métier distant", "travail suspendu lorsque le navigateur ferme"]} /></Card></div>
    </Section>

    <Section title="Compatibilité du navigateur" icon="lucide:scan-search" action={<div className="flex gap-2"><Button size="sm" onClick={async()=>{setCapabilities(await inspectBrowserCapabilities());await refresh();}}>Relancer</Button><Button size="sm" variant="primary" onClick={async()=>{try{setStorage(await requestPersistentStorage());}catch(e){toast.error("Permission indisponible",message(e));}}}>Demander la persistance</Button></div>}>
      <div className="overflow-hidden border border-border-subtle rounded-lg"><table className="w-full text-left text-[12px]"><thead className="bg-bg-input text-text-muted"><tr><th className="p-3">Capacité</th><th>État</th><th>Détail</th><th>Impact</th></tr></thead><tbody>{capabilities.map(c=><tr key={c.id} className="border-t border-border-subtle"><td className="p-3 font-semibold">{c.label}{c.critical&&<span className="text-danger ml-1">*</span>}</td><td><StateBadge state={c.state}/></td><td className="text-text-secondary">{c.detail}</td><td className="text-text-muted">{c.impact}</td></tr>)}</tbody></table></div>
    </Section>

    <Section title="Projet local et assets" icon="lucide:database" action={<div className="flex gap-2"><Button size="sm" onClick={()=>void exportProjectBundle()}>Exporter .contentflow</Button><label className="cursor-pointer"><span className="inline-flex px-2.5 py-1.5 text-[12px] rounded-sm border border-border-strong bg-bg-input font-semibold">Importer un projet</span><input type="file" accept=".contentflow" className="hidden" onChange={e=>void restore(e.target.files?.[0])}/></label></div>}>
      <div className="grid grid-cols-[1fr_1.4fr] gap-4"><Card className="p-4"><div className="text-[15px] font-bold">{project?.name ?? "Initialisation…"}</div><p className="text-[12px] text-text-secondary">{project?.description}</p><div className="flex gap-2">{project?.colors.map(color=><span key={color} className="w-8 h-8 rounded-md border border-border-strong" style={{background:color}} title={color}/>)}</div><div className="text-[11px] text-text-muted mt-3">Sauvegardé dans IndexedDB • version de schéma {project?.schemaVersion}</div></Card>
      <Card className="p-4"><div className="flex items-center justify-between mb-3"><div><div className="font-bold text-[13px]">Catalogue OPFS</div><div className="text-[11px] text-text-muted">PNG, JPG, SVG, WAV, MP3, OGG, MP4, WebM ou JSON • 100 Mo max</div></div><label className="cursor-pointer"><span className="text-[12px] text-accent-cyan font-semibold">+ Importer</span><input type="file" className="hidden" onChange={e=>void handleAsset(e.target.files?.[0])}/></label></div>{assets.length ? <div className="space-y-2">{assets.map(a=><div key={a.id} className="flex items-center gap-3 p-2 rounded bg-bg-input"><iconify-icon icon={a.kind==="audio"?"lucide:audio-waveform":a.kind==="video"?"lucide:film":"lucide:file"} width="15"/><div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold">{a.name}</div><div className="text-[10px] text-text-muted">{a.kind} • {formatBytes(a.size)} • SHA {a.hash.slice(0,8)}</div></div><button onClick={()=>void removeAsset(a)} className="text-danger"><iconify-icon icon="lucide:trash-2" width="13"/></button></div>)}</div>:<div className="text-[12px] text-text-muted py-5 text-center">Aucun asset importé.</div>}</Card></div>
    </Section>

    <Section title="Démonstration de rendu locale" icon="lucide:clapperboard">
      <div className="grid grid-cols-3 gap-4"><ArtifactCard kind="png" label="Image PNG" icon="lucide:image" ready={completed.has("png")} busy={!!busy} url={urls.png} onRun={()=>void runArtifact("png")} onDownload={()=>void downloadStored("png")} />
      <ArtifactCard kind="audio" label="Master audio WAV" icon="lucide:audio-lines" ready={completed.has("audio")} busy={!!busy} url={urls.audio} onRun={()=>void runArtifact("audio")} onDownload={()=>void downloadStored("audio")} />
      <ArtifactCard kind="video" label="Vidéo WebM • 6 s" icon="lucide:film" ready={completed.has("video")} busy={!!busy} url={urls.video} progress={videoProgress} onRun={()=>void runArtifact("video")} onDownload={()=>void downloadStored("video")} onCancel={()=>abortRef.current?.abort()} /></div>
      <Alert tone="info" title="Stratégie de reprise validée pour I0">Les entrées, jobs et checkpoints sont persistés avant le rendu. Si l'onglet ferme, le job devient « interrompu ». La V1 de démonstration relance uniquement le rendu court et déterministe en cours ; elle ne prétend pas encore concaténer des segments WebM.</Alert>
    </Section>

    <Section title="File locale, reprise et performances" icon="lucide:list-restart">
      <div className="grid grid-cols-[1.35fr_1fr] gap-4"><Card className="p-0 overflow-hidden"><table className="w-full text-[11px]"><thead className="bg-bg-input"><tr><th className="p-3 text-left">Tâche</th><th>État</th><th>Progression</th><th>Action</th></tr></thead><tbody>{jobs.slice(0,8).map(j=><tr key={j.id} className="border-t border-border-subtle"><td className="p-3"><b>{j.label}</b><div className="text-text-muted">tentative {j.attempt} • {j.checkpointId?.slice(0,12) ?? "sans checkpoint"}</div></td><td><Badge tone={j.status==="completed"?"success":j.status==="interrupted"?"warning":j.status==="failed"?"danger":"info"}>{j.status}</Badge></td><td className="w-28"><ProgressBar value={j.progress}/></td><td>{j.status==="interrupted"&&<Button size="sm" onClick={()=>void runArtifact(j.type as Artifact,j)}>Reprendre</Button>}</td></tr>)}</tbody></table></Card>
      <Card className="p-4"><div className="font-bold text-[13px] mb-3">Benchmarks de cette machine</div>{metrics.length?<div className="space-y-2">{metrics.slice(0,8).map(m=><div key={m.id} className="flex justify-between text-[11px] border-b border-border-subtle pb-2"><span>{m.operation}</span><span className="font-mono text-text-secondary">{(m.durationMs/1000).toFixed(2)} s {m.outputBytes?`• ${formatBytes(m.outputBytes)}`:""}</span></div>)}</div>:<div className="text-text-muted text-[12px]">Lance les trois rendus pour établir la référence.</div>}</Card></div>
    </Section>

    <Section title="Politique locale des données" icon="lucide:shield-check">
      <div className="grid grid-cols-3 gap-4"><Policy title="Reste sur l'ordinateur" tone="success" items={["projets, assets et exports", "scripts et scènes validés", "checkpoints, tests et critiques", "préférences apprises"]}/><Policy title="Peut être envoyé après accord" tone="warning" items={["idée, brief ou script nécessaires", "requête de recherche", "description de scènes", "audio explicitement sélectionné"]}/><Policy title="Jamais envoyé automatiquement" tone="danger" items={["dossier projet complet", "clé API et données de session", "anciens projets ou historique complet", "exports terminés"]}/></div>
      <div className="mt-4 text-[12px] text-text-secondary p-3 bg-bg-input rounded-md"><b className="text-text-primary">Frontière réseau actuelle :</b> aucun appel métier externe n'est effectué par ce laboratoire. Les opérations locales restent disponibles hors connexion. Les futurs appels afficheront fournisseur, tâche, données, coût éventuel et consentement.</div>
    </Section>

    <Section title="Journal diagnostic" icon="lucide:scroll-text"><div className="grid grid-cols-2 gap-2">{events.map(e=><div key={e.id} className="p-2.5 bg-bg-input rounded text-[11px] flex gap-2"><span className={e.level==="error"?"text-danger":e.level==="warning"?"text-warning":"text-success"}>●</span><span className="flex-1">{e.message}</span><span className="text-text-muted font-mono">{new Date(e.createdAt).toLocaleTimeString()}</span></div>)}</div></Section>
  </div>;
}

function Section({title,icon,action,children}:{title:string;icon:string;action?:React.ReactNode;children:React.ReactNode}) { return <section className="mt-7"><div className="flex items-center gap-2 mb-3"><iconify-icon icon={icon} width="16" style={{color:"var(--c-accent-cyan)"}}/><h2 className="text-[15px] font-bold m-0">{title}</h2><div className="ml-auto">{action}</div></div>{children}</section>; }
function Stat({icon,label,value,tone}:{icon:string;label:string;value:string;tone?:"success"|"warning"}) { return <Card className="p-3 flex items-center gap-3"><div className="w-9 h-9 rounded bg-bg-input flex items-center justify-center"><iconify-icon icon={icon} width="17"/></div><div><div className="text-[10px] uppercase tracking-wider text-text-muted">{label}</div><div className={`text-[12px] font-bold ${tone?`text-${tone}`:""}`}>{value}</div></div></Card>; }
function List({items,good}:{items:string[];good?:boolean}) { return <ul className="m-0 p-0 list-none space-y-2">{items.map(x=><li key={x} className="text-[12px] flex gap-2"><iconify-icon icon={good?"lucide:check":"lucide:minus"} width="13" style={{color:good?"var(--c-success)":"var(--c-text-muted)"}}/>{x}</li>)}</ul>; }
function StateBadge({state}:{state:CapabilityResult["state"]}) { return <Badge tone={state==="compatible"?"success":state==="incompatible"?"danger":state==="limited"||state==="permission"?"warning":"neutral"}>{state}</Badge>; }
function ArtifactCard({kind,label,icon,ready,busy,url,progress,onRun,onDownload,onCancel}:{kind:Artifact;label:string;icon:string;ready:boolean;busy:boolean;url?:string;progress?:number;onRun:()=>void;onDownload:()=>void;onCancel?:()=>void}) { return <Card className="p-4"><div className="flex items-center gap-2"><iconify-icon icon={icon} width="18" style={{color:"var(--c-accent-cyan)"}}/><b>{label}</b><span className="ml-auto"><Badge tone={ready?"success":"neutral"}>{ready?"validé":"à tester"}</Badge></span></div><div className="h-40 my-3 rounded bg-bg-input overflow-hidden flex items-center justify-center">{kind==="png"&&url?<img src={url} alt="Preview PNG" className="h-full"/>:kind==="audio"&&url?<audio src={url} controls className="w-[90%]"/>:kind==="video"&&url?<video src={url} controls className="h-full"/>:<iconify-icon icon={icon} width="42" style={{color:"var(--c-text-muted)"}}/>}</div>{kind==="video"&&busy&&<div className="mb-2"><ProgressBar value={progress??0}/><div className="text-[10px] text-text-muted mt-1">{progress}% • rendu temps réel</div></div>}<div className="flex gap-2"><Button size="sm" variant="primary" disabled={busy} onClick={onRun}>{ready?"Rejouer":"Tester"}</Button>{ready&&<Button size="sm" onClick={onDownload}>Télécharger</Button>}{kind==="video"&&busy&&<Button size="sm" variant="danger" onClick={onCancel}>Interrompre</Button>}</div></Card>; }
function Policy({title,tone,items}:{title:string;tone:"success"|"warning"|"danger";items:string[]}) { return <Card className="p-4"><Badge tone={tone}>{title}</Badge><ul className="mt-3 mb-0 pl-4 text-[12px] text-text-secondary space-y-1">{items.map(x=><li key={x}>{x}</li>)}</ul></Card>; }
function formatBytes(value:number):string { if(!value)return "0 o";const units=["o","Ko","Mo","Go"];const i=Math.min(Math.floor(Math.log(value)/Math.log(1024)),3);return `${(value/1024**i).toFixed(i?1:0)} ${units[i]}`; }
const message=(error:unknown)=>error instanceof Error?error.message:String(error);
