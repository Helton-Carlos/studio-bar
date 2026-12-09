import type { TrackEffect } from '@/types/instrument';

export interface EffectUnit {
  input: AudioNode;
  output: AudioNode;
  apply(effect: TrackEffect, immediate: boolean): void;
  dispose(): void;
}

export interface EffectChain {
  input: AudioNode;
  output: AudioNode;
  update(effects: TrackEffect[]): void;
  dispose(): void;
}

export interface ScheduledClips {
  sources: AudioBufferSourceNode[];
  fades: GainNode[];
}

export interface PlayingTrack {
  scheduled: ScheduledClips;
  chain: EffectChain;
  gain: GainNode;
  panner: StereoPannerNode;
}

export interface TrackMix {
  gain: number;
  pan: number;
}

export interface RecordingResult {
  blob: Blob;
  peak: number;
  signalMeasured: boolean;
}
