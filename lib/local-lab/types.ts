export type CapabilityState = "compatible" | "limited" | "incompatible" | "permission" | "untested";
export interface CapabilityResult { id: string; label: string; state: CapabilityState; detail: string; impact: string; critical: boolean; }
export interface StorageSnapshot { usage: number; quota: number; persisted: boolean; }
export interface LocalProject {
  id: string; schemaVersion: 1; name: string; description: string; colors: string[]; fonts: string[];
  workflowState: "draft" | "running" | "interrupted" | "done"; currentStep: string; productionId: string;
  createdAt: string; updatedAt: string;
}
export interface LocalAsset {
  id: string; projectId: string; name: string; path: string; mimeType: string; size: number; hash: string;
  kind: "image" | "audio" | "video" | "svg" | "json" | "other";
  width?: number; height?: number; duration?: number; createdAt: string;
}
export type LocalJobStatus = "pending" | "running" | "interrupted" | "failed" | "completed" | "cancelled";
export interface LocalJob {
  id: string; projectId: string; type: "png" | "audio" | "video" | "project-export" | "asset-analysis";
  label: string; status: LocalJobStatus; progress: number; attempt: number; checkpointId?: string; resultPath?: string;
  error?: string; nextAction?: string; createdAt: string; updatedAt: string;
}
export interface LocalCheckpoint {
  id: string; projectId: string; jobId: string; step: string; progress: number;
  payload: Record<string, unknown>; createdAt: string;
}
export interface LocalEvent {
  id: string; projectId?: string; level: "info" | "warning" | "error";
  category: "storage" | "render" | "project" | "network" | "system"; message: string; createdAt: string;
}
export interface PerformanceMeasure {
  id: string; projectId?: string; operation: string; durationMs: number; outputBytes?: number; createdAt: string;
}
export interface NetworkAuditEntry {
  id: string; domain: string; operation: string; dataTypes: string[]; approximateBytes: number;
  status: "allowed" | "blocked" | "failed"; createdAt: string;
}
export interface ProjectBundleManifestEntry {
  id: string; type: "project" | "asset" | "checkpoint" | "job" | "event"; path: string;
  size: number; hash: string; version: number; dependencies: string[];
}
export interface ProjectBundle {
  format: "socialstudio.contentflow"; formatVersion: 1; exportedAt: string; project: LocalProject;
  assets: Array<LocalAsset & { base64: string }>; checkpoints: LocalCheckpoint[]; jobs: LocalJob[];
  events: LocalEvent[]; manifest: ProjectBundleManifestEntry[];
}
