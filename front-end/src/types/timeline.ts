import type { TrackClip } from '@/types/models';

export interface ZoomAnchor {
  time: number;
  viewportX: number;
}

export type ClipSnapshot = Record<string, TrackClip[]>;

export interface RulerStep {
  major: number;
  minor: number;
}
