import type { SyncStatus } from '@/types/sync';

export const SYNC_STATUS_LABELS: Record<SyncStatus, string> = {
  'signed-out': 'Sem conta',
  syncing: 'Sincronizando',
  offline: 'Offline',
  error: 'Erro no backup',
  pending: 'Aguardando envio',
  synced: 'Sincronizado',
};

export const SYNC_STATUS_TONES: Record<SyncStatus, string> = {
  'signed-out': 'text-base-content/60',
  syncing: 'text-primary',
  offline: 'text-warning',
  error: 'text-error',
  pending: 'text-warning',
  synced: 'text-success',
};
