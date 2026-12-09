const SAMPLES_PER_BLOCK_TARGET = 50;

const cache = new WeakMap<AudioBuffer, Map<string, Float32Array>>();

export function getPeaks(
  buffer: AudioBuffer,
  columns: number,
  startSeconds = 0,
  endSeconds = buffer.duration,
): Float32Array {
  let byRange = cache.get(buffer);
  if (!byRange) {
    byRange = new Map();
    cache.set(buffer, byRange);
  }

  const key = `${columns}:${startSeconds.toFixed(4)}:${endSeconds.toFixed(4)}`;
  const cached = byRange.get(key);
  if (cached) return cached;

  const samples = buffer.getChannelData(0);
  const from = Math.max(0, Math.floor(startSeconds * buffer.sampleRate));
  const to = Math.min(
    samples.length,
    Math.floor(endSeconds * buffer.sampleRate),
  );
  const blockSize = Math.max(1, Math.floor((to - from) / columns));
  const stride = Math.max(1, Math.floor(blockSize / SAMPLES_PER_BLOCK_TARGET));
  const peaks = new Float32Array(columns * 2);

  for (let x = 0; x < columns; x++) {
    const start = from + x * blockSize;
    let min = 0;
    let max = 0;

    for (let i = 0; i < blockSize; i += stride) {
      const value = samples[start + i] ?? 0;
      if (value < min) min = value;
      if (value > max) max = value;
    }

    peaks[x * 2] = min;
    peaks[x * 2 + 1] = max;
  }

  byRange.set(key, peaks);
  return peaks;
}
