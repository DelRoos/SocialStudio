import { makeId, putLabRecord } from "./db";
import type { LocalCheckpoint, LocalJob } from "./types";

export function newJob(projectId: string, type: LocalJob["type"], label: string): LocalJob {
  const now = new Date().toISOString();
  return { id: makeId("job"), projectId, type, label, status: "running", progress: 0, attempt: 1, nextAction: "Attendre le prochain checkpoint", createdAt: now, updatedAt: now };
}

export async function checkpointJob(job: LocalJob, progress: number, step: string, payload: Record<string, unknown> = {}): Promise<LocalJob> {
  const checkpoint: LocalCheckpoint = { id: makeId("checkpoint"), projectId: job.projectId, jobId: job.id, step, progress, payload, createdAt: new Date().toISOString() };
  const updated = { ...job, status: "running" as const, progress, checkpointId: checkpoint.id, nextAction: `Continuer : ${step}`, updatedAt: new Date().toISOString() };
  await putLabRecord("checkpoints", checkpoint); await putLabRecord("jobs", updated); return updated;
}

export async function completeJob(job: LocalJob, resultPath: string): Promise<LocalJob> {
  const updated = { ...job, status: "completed" as const, progress: 100, resultPath, nextAction: "Résultat téléchargeable", updatedAt: new Date().toISOString() };
  await putLabRecord("jobs", updated); return updated;
}

export async function failJob(job: LocalJob, error: unknown, interrupted = false): Promise<LocalJob> {
  const updated = { ...job, status: interrupted ? "interrupted" as const : "failed" as const, error: error instanceof Error ? error.message : String(error), nextAction: interrupted ? "Reprendre le rendu" : "Recommencer la tâche", updatedAt: new Date().toISOString() };
  await putLabRecord("jobs", updated); return updated;
}
