// Project Model
export interface Project {
  id: string;
  name: string;
  bpm: number;
  createdAt: Date;
  updatedAt: Date;
  duration: number;
  trackIds: string[];
}

// Track Model
export interface Track {
  id: string;
  projectId: string;
  name: string;
  color: string;
  audioBlob: Blob | null;
  audioBuffer: AudioBuffer | null;
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  order: number;
  regions: AudioRegion[];
}

export interface AudioRegion {
  id: string;
  startTime: number;
  endTime: number;
  deleted: boolean;
}

// Transport State Model
export interface TransportState {
  isPlaying: boolean;
  isPaused: boolean;
  isRecording: boolean;
  currentTime: number;
  duration: number;
  metronomeEnabled: boolean;
  metronomeVolume: number;
}

// Error Types
export const ErrorType = {
  MICROPHONE_ACCESS_DENIED: 'MICROPHONE_ACCESS_DENIED',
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

// Component Props Interfaces
export interface TrackProps {
  id: string;
  name: string;
  audioBuffer: AudioBuffer | null;
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  color: string;
}

export interface ChannelStripProps {
  trackId: string;
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  level: number;
}

export interface WaveformProps {
  audioBuffer: AudioBuffer;
  currentTime: number;
  width: number;
  height: number;
  color: string;
}
