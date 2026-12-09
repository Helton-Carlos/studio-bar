export const EXPORT_SAMPLE_RATE = 44100;
export const EXPORT_CHANNELS = 2;
export const EFFECT_TAIL_SECONDS = 3;
export const MAX_EXPORT_PEAK = 0.98;
export const MP3_BLOCK_SIZE = 1152;
export const ENCODER_YIELD_EVERY_BLOCKS = 40;
export const WAV_YIELD_EVERY_SAMPLES = 262144;
export const DEFAULT_BITRATE = 192;

export const BITRATE_OPTIONS = [
  { value: 128, label: '128 kbps (menor arquivo)' },
  { value: 192, label: '192 kbps (recomendado)' },
  { value: 256, label: '256 kbps' },
  { value: 320, label: '320 kbps (máxima qualidade)' },
];
