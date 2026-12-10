import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  SYNC_DEBOUNCE_MS,
  SYNC_RETRY_MS,
} from '@/constants/api';
import type { SyncOp, SyncStatus } from '@/types/sync';
import { ApiError, NetworkError } from '@services/ApiService';
import { storageService } from '@services/StorageService';
import { syncQueue } from '@services/SyncQueue';
import { syncService } from '@services/SyncService';
import { describeApiError } from '@/utils/apiErrors';
import { planPull } from '@/utils/syncPlan';

export const useSyncStore = defineStore('sync', () => {
  const enabled = ref<boolean>(false);
  const syncing = ref<boolean>(false);
  const offline = ref<boolean>(false);
  const lastError = ref<string>('');
  const lastSyncedAt = ref<Date | null>(null);
  const pendingCount = ref<number>(syncQueue.size);
  const revision = ref<number>(0);

  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setInterval> | null = null;
  let flushRun: Promise<void> | null = null;
  let syncRun: Promise<void> | null = null;

  const status = computed<SyncStatus>(() => {
    if (!enabled.value) return 'signed-out';
    if (syncing.value) return 'syncing';
    if (offline.value) return 'offline';
    if (lastError.value) return 'error';
    if (pendingCount.value > 0) return 'pending';
    return 'synced';
  });

  function refreshPending() {
    pendingCount.value = syncQueue.size;
  }

  function scheduleFlush() {
    if (!enabled.value) return;
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flush();
    }, SYNC_DEBOUNCE_MS);
  }

  function enqueue(type: SyncOp['type'], projectId: string, trackId?: string) {
    if (syncQueue.ownerId === null) return;
    syncQueue.enqueue(type, projectId, trackId);
    refreshPending();
    scheduleFlush();
  }

  function enqueuePush(projectId: string) {
    enqueue('project:push', projectId);
  }

  function enqueueDeleteProject(projectId: string) {
    enqueue('project:delete', projectId);
  }

  function enqueueDeleteTrack(projectId: string, trackId: string) {
    enqueue('track:delete', projectId, trackId);
  }

  async function runOperation(op: SyncOp) {
    if (op.type === 'project:push') {
      await syncService.pushProject(op.projectId);
      syncQueue.markSynced(op.projectId);
    } else if (op.type === 'project:delete') {
      await syncService.deleteProject(op.projectId);
      syncQueue.unmarkSynced(op.projectId);
    } else if (op.trackId) {
      await syncService.deleteTrack(op.trackId);
    }
  }

  async function drainQueue(): Promise<string[]> {
    const errors: string[] = [];
    let progressed = true;

    while (progressed) {
      progressed = false;
      for (const op of syncQueue.operations) {
        try {
          await runOperation(op);
          syncQueue.complete(op);
          offline.value = false;
          progressed = true;
        } catch (error) {
          if (error instanceof NetworkError) {
            offline.value = true;
            return errors;
          }
          if (error instanceof ApiError && error.status === 401) return errors;
          errors.push(describeApiError(error));
          if (error instanceof ApiError && error.status >= 500) return errors;
          syncQueue.complete(op);
          progressed = true;
        }
      }
    }
    return errors;
  }

  function flush(): Promise<void> {
    if (!enabled.value) return Promise.resolve();
    if (flushRun) return flushRun;

    syncing.value = true;
    flushRun = drainQueue()
      .then((errors) => {
        lastError.value = errors[0] ?? '';
        if (!offline.value && errors.length === 0) {
          lastSyncedAt.value = new Date();
        }
      })
      .finally(() => {
        flushRun = null;
        syncing.value = false;
        refreshPending();
      });
    return flushRun;
  }

  async function pull() {
    const remote = await syncService.listRemoteProjects();
    const local = await storageService.loadAllProjectsMetadata();
    const plan = planPull({
      remoteIds: remote.map((project) => project.id),
      localIds: local.map((project) => project.id),
      syncedIds: syncQueue.syncedProjectIds,
      pendingIds: syncQueue.pendingProjectIds,
    });
    let changed = false;

    for (const id of plan.removeLocal) {
      await storageService.deleteProjectTracks(id);
      await storageService.deleteProjectMetadata(id);
      syncQueue.unmarkSynced(id);
      changed = true;
    }

    for (const id of plan.push) enqueuePush(id);

    for (const project of remote) {
      if (!plan.download.includes(project.id)) continue;
      const applied = await syncService.pullProject(
        project,
        () => !syncQueue.pendingProjectIds.includes(project.id),
      );
      if (applied) {
        syncQueue.markSynced(project.id);
        changed = true;
      }
    }

    if (changed) revision.value++;
  }

  function sync(): Promise<void> {
    if (!enabled.value) return Promise.resolve();
    if (syncRun) return syncRun;

    syncRun = (async () => {
      await flush();
      if (offline.value) return;

      syncing.value = true;
      try {
        await pull();
        offline.value = false;
        await flush();
      } catch (error) {
        if (error instanceof NetworkError) offline.value = true;
        else if (!(error instanceof ApiError && error.status === 401)) {
          lastError.value = describeApiError(error);
        }
      } finally {
        syncing.value = false;
        refreshPending();
      }
    })().finally(() => {
      syncRun = null;
    });
    return syncRun;
  }

  function handleOnline() {
    offline.value = false;
    void flush();
  }

  function handleOffline() {
    offline.value = true;
  }

  function start() {
    if (enabled.value) return;
    enabled.value = true;
    offline.value = !navigator.onLine;
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    retryTimer = setInterval(() => {
      if (syncQueue.size > 0 && !syncing.value) void flush();
    }, SYNC_RETRY_MS);
    refreshPending();
    if (syncQueue.size > 0) scheduleFlush();
  }

  function stop() {
    enabled.value = false;
    syncing.value = false;
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    if (flushTimer) clearTimeout(flushTimer);
    if (retryTimer) clearInterval(retryTimer);
    flushTimer = null;
    retryTimer = null;
  }

  function reset() {
    syncQueue.reset();
    lastError.value = '';
    lastSyncedAt.value = null;
    offline.value = false;
    refreshPending();
  }

  return {
    status,
    syncing,
    lastError,
    lastSyncedAt,
    pendingCount,
    revision,
    enqueuePush,
    enqueueDeleteProject,
    enqueueDeleteTrack,
    flush,
    sync,
    start,
    stop,
    reset,
  };
});
