import type { PullPlan, PullPlanInput } from '@/types/sync';

export function planPull(input: PullPlanInput): PullPlan {
  const remote = new Set(input.remoteIds);
  const synced = new Set(input.syncedIds);
  const pending = new Set(input.pendingIds);

  return {
    download: input.remoteIds.filter((id) => !pending.has(id)),
    push: input.localIds.filter(
      (id) => !remote.has(id) && !synced.has(id) && !pending.has(id),
    ),
    removeLocal: input.localIds.filter(
      (id) => !remote.has(id) && synced.has(id) && !pending.has(id),
    ),
  };
}
