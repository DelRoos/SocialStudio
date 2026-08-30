export type TabRole = "leader" | "observer" | "unsupported";
type LockManagerLike = { request: (name: string, options: { ifAvailable: boolean }, callback: (lock: unknown | null) => Promise<void>) => Promise<void> };

export function startTabCoordinator(onRole: (role: TabRole) => void): () => void {
  if (!("locks" in navigator) || !("BroadcastChannel" in window)) { onRole("unsupported"); return () => {}; }
  let release: (() => void) | undefined; let stopped = false; let leader = false; let attempting = false;
  const channel = new BroadcastChannel("socialstudio-local-lab");
  const locks = navigator.locks as unknown as LockManagerLike;
  const attempt = async () => {
    if (stopped || leader || attempting) return; attempting = true;
    await locks.request("socialstudio-local-orchestrator", { ifAvailable: true }, async lock => {
      if (!lock) { onRole("observer"); return; }
      leader = true; onRole("leader"); channel.postMessage({ type: "leader", at: Date.now() });
      await new Promise<void>(resolve => { release = resolve; if (stopped) resolve(); }); leader = false;
    }).catch(() => onRole("unsupported")); attempting = false;
  };
  void attempt();
  const election = window.setInterval(() => { if (leader) channel.postMessage({ type: "heartbeat", at: Date.now() }); else void attempt(); }, 2000);
  return () => { stopped = true; release?.(); window.clearInterval(election); channel.close(); };
}
