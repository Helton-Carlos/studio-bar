export type SyncOpType = 'project:push' | 'project:delete' | 'track:delete';

export interface SyncOp {
  type: SyncOpType;
  projectId: string;
  trackId?: string;
  rev: number;
}

export interface SyncState {
  ownerId: string | null;
  syncedProjectIds: string[];
  queue: SyncOp[];
  nextRev: number;
}

export type SyncStatus =
  | 'signed-out'
  | 'syncing'
  | 'offline'
  | 'error'
  | 'pending'
  | 'synced';

export interface PullPlanInput {
  remoteIds: string[];
  localIds: string[];
  syncedIds: string[];
  pendingIds: string[];
}

export interface PullPlan {
  download: string[];
  push: string[];
  removeLocal: string[];
}
