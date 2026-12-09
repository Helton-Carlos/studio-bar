export type ExportFormat = 'mp3' | 'wav';

export interface ExportOptions {
  format: ExportFormat;
  bitrate: number;
}

export type ExportStage = 'mixing' | 'encoding';

export interface ExportProgress {
  stage: ExportStage;
  percent: number;
}

export interface RenderedMix {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  duration: number;
}
