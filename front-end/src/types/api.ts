import type { InstrumentId, TrackEffect } from '@/types/instrument';
import type { TrackClip } from '@/types/models';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type AuthMode = 'login' | 'register';

export interface ApiUser {
  id: string;
  email: string;
  createdAt: string;
}

export interface ApiTokenResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface ApiProject {
  id: string;
  name: string;
  bpm: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
  trackIds: string[];
}

export interface ProjectPayload {
  name: string;
  bpm: number;
  duration: number;
}

export interface TrackPayload {
  name: string;
  color: string;
  instrument: InstrumentId | null;
  effects: TrackEffect[];
  clips: TrackClip[];
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  order: number;
}

export interface ApiTrack extends TrackPayload {
  id: string;
  projectId: string;
  hasAudio: boolean;
  audioSize: number | null;
  audioContentType: string | null;
}

export interface ApiRequestOptions {
  json?: unknown;
  form?: Record<string, string>;
  blob?: Blob;
  contentType?: string;
  responseType?: 'json' | 'blob';
  auth?: boolean;
  timeoutMs?: number;
}

export interface ApiClientConfig {
  getToken: () => string | null;
  onUnauthorized: () => void;
}
