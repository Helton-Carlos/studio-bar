import type { Track } from '@/types/models';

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

export interface TrackRowProps {
  track: Track;
}

export interface WaveformProps {
  buffer: AudioBuffer;
  color: string;
}
