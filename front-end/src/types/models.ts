import type { InstrumentId, TrackEffect } from '@/types/instrument';

export interface Project {
  id: string;
  name: string;
  bpm: number;
  createdAt: Date;
  updatedAt: Date;
  duration: number;
  trackIds: string[];
}

export interface Track {
  id: string;
  projectId: string;
  name: string;
  color: string;
  instrument: InstrumentId | null;
  effects: TrackEffect[];
  audioBlob: Blob | null;
  audioBuffer: AudioBuffer | null;
  clips: TrackClip[];
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  order: number;
  regions: AudioRegion[];
}

export interface TrackClip {
  id: string;
  sourceStart: number;
  sourceEnd: number;
  start: number;
}

export type StoredTrack = Omit<Track, 'audioBlob' | 'audioBuffer'>;

export interface AudioRegion {
  id: string;
  startTime: number;
  endTime: number;
  deleted: boolean;
}

export interface TransportState {
  isPlaying: boolean;
  isPaused: boolean;
  isRecording: boolean;
  currentTime: number;
  duration: number;
  metronomeEnabled: boolean;
  metronomeVolume: number;
}

export const ErrorType = {
  MICROPHONE_ACCESS_DENIED: 'MICROPHONE_ACCESS_DENIED',
  RECORDING_FAILED: 'RECORDING_FAILED',
  AUDIO_CONTEXT_FAILED: 'AUDIO_CONTEXT_FAILED',
  STORAGE_QUOTA_EXCEEDED: 'STORAGE_QUOTA_EXCEEDED',
  EXPORT_FAILED: 'EXPORT_FAILED',
  TRACK_LOAD_FAILED: 'TRACK_LOAD_FAILED',
  INVALID_PROJECT: 'INVALID_PROJECT',
} as const;

export type ErrorType = (typeof ErrorType)[keyof typeof ErrorType];

export class StudioError extends Error {
  type: ErrorType;
  userMessage: string;

  constructor(type: ErrorType, message: string, userMessage: string) {
    super(message);
    this.name = 'StudioError';
    this.type = type;
    this.userMessage = userMessage;
  }
}
