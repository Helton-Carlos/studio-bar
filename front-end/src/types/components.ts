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

export interface ExportModalProps {
  open: boolean;
  projectName: string;
  tracks: Track[];
}

export interface WaveformProps {
  buffer: AudioBuffer;
  color: string;
  start?: number;
  end?: number;
  columns?: number;
}

export interface ClipPosition {
  left: number;
  width: number;
}

export interface ClipView extends ClipPosition {
  id: string;
  sourceStart: number;
  sourceEnd: number;
}

export interface OverviewLane {
  id: string;
  name: string;
  color: string;
  tint: string;
  buffer: AudioBuffer | null;
  clips: ClipView[];
  recording: ClipPosition | null;
  isDimmed: boolean;
  isSelected: boolean;
}

export interface RulerMark {
  key: number;
  percent: number;
  major: boolean;
  label: string;
}
