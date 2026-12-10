export const API_BASE_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(
  /\/+$/,
  '',
);

export const USE_MOCKS: boolean = import.meta.env.VITE_USE_MOCKS === 'true';

export const REQUEST_TIMEOUT_MS = 30_000;
export const AUDIO_TIMEOUT_MS = 300_000;

export const SYNC_DEBOUNCE_MS = 1_500;
export const SYNC_RETRY_MS = 30_000;

export const MIN_PASSWORD_LENGTH = 8;

export const AUDIO_FALLBACK_TYPE = 'audio/webm';

export const STORAGE_KEYS = {
  token: 'studio-token',
  user: 'studio-user',
  sync: 'studio-sync',
} as const;
