import type { RulerStep } from '@/types/timeline';

export const TIMELINE_DURATION_SECONDS = 180;
export const MAX_TRACKS = 8;
export const TRACK_HEADER_WIDTH = '19rem';
export const BEATS_PER_BAR = 4;
export const OVERVIEW_LABEL_WIDTH = '11rem';
export const OVERVIEW_ROW_BUDGET = 136;
export const OVERVIEW_MIN_ROW = 20;
export const OVERVIEW_MAX_ROW = 36;
export const OVERVIEW_TINT_PERCENT = 14;
export const OVERVIEW_KEY_STEP_SECONDS = 5;
export const TICKS_PER_BEAT = 1920;
export const MIN_LANE_WIDTH = 560;
export const ZOOM_LEVELS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32];
export const WHEEL_ZOOM_STEP = 1.2;
export const PLAYHEAD_FOLLOW_MARGIN = 0.1;
export const MIN_LABEL_SPACING_PX = 80;
export const MIN_BAR_LABEL_SPACING_PX = 64;
export const WAVEFORM_COLUMN_TIERS = [400, 800, 1600, 3200, 4800];
export const RULER_STEPS: RulerStep[] = [
  { major: 0.5, minor: 0.1 },
  { major: 1, minor: 0.2 },
  { major: 2, minor: 0.5 },
  { major: 5, minor: 1 },
  { major: 10, minor: 2 },
  { major: 15, minor: 5 },
  { major: 30, minor: 10 },
  { major: 60, minor: 15 },
];
export const BAR_LABEL_STEPS = [1, 2, 4, 8, 16, 32, 64];
export const MIN_CLIP_SECONDS = 0.02;
export const CLIP_FADE_SECONDS = 0.005;
export const MAX_HISTORY = 50;
