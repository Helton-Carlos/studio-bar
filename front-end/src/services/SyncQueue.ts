import { STORAGE_KEYS } from '@/constants/api';
import type { SyncOp, SyncOpType, SyncState } from '@/types/sync';

function emptyState(): SyncState {
  return { ownerId: null, syncedProjectIds: [], queue: [], nextRev: 1 };
}

function readState(): SyncState {
  const raw = localStorage.getItem(STORAGE_KEYS.sync);
  if (!raw) return emptyState();

  try {
    const parsed = JSON.parse(raw) as Partial<SyncState>;
    return {
      ownerId: parsed.ownerId ?? null,
      syncedProjectIds: parsed.syncedProjectIds ?? [],
      queue: parsed.queue ?? [],
      nextRev: parsed.nextRev ?? 1,
    };
  } catch {
    return emptyState();
  }
}

function keyOf(op: Pick<SyncOp, 'type' | 'projectId' | 'trackId'>): string {
  return `${op.type}:${op.projectId}:${op.trackId ?? ''}`;
}

class SyncQueue {
  private state: SyncState = readState();

  private save() {
    localStorage.setItem(STORAGE_KEYS.sync, JSON.stringify(this.state));
  }

  reload() {
    this.state = readState();
  }

  get ownerId(): string | null {
    return this.state.ownerId;
  }

  setOwner(ownerId: string | null) {
    this.state.ownerId = ownerId;
    this.save();
  }

  get operations(): SyncOp[] {
    return [...this.state.queue];
  }

  get size(): number {
    return this.state.queue.length;
  }

  get syncedProjectIds(): string[] {
    return [...this.state.syncedProjectIds];
  }

  get pendingProjectIds(): string[] {
    return [...new Set(this.state.queue.map((op) => op.projectId))];
  }

  enqueue(type: SyncOpType, projectId: string, trackId?: string) {
    const op: SyncOp = { type, projectId, trackId, rev: this.state.nextRev++ };
    const key = keyOf(op);

    this.state.queue = this.state.queue.filter((item) => {
      if (type === 'project:delete' && item.projectId === projectId) {
        return false;
      }
      return keyOf(item) !== key;
    });
    this.state.queue.push(op);
    this.save();
  }

  complete(op: SyncOp) {
    this.state.queue = this.state.queue.filter(
      (item) => !(keyOf(item) === keyOf(op) && item.rev === op.rev),
    );
    this.save();
  }

  markSynced(projectId: string) {
    if (this.state.syncedProjectIds.includes(projectId)) return;
    this.state.syncedProjectIds.push(projectId);
    this.save();
  }

  unmarkSynced(projectId: string) {
    this.state.syncedProjectIds = this.state.syncedProjectIds.filter(
      (id) => id !== projectId,
    );
    this.save();
  }

  reset() {
    this.state = emptyState();
    this.save();
  }
}

export const syncQueue = new SyncQueue();
