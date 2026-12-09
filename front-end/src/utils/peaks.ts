const SAMPLES_PER_BLOCK_TARGET = 50;

const cache = new WeakMap<AudioBuffer, Map<number, Float32Array>>();

export function getPeaks(buffer: AudioBuffer, columns: number): Float32Array {
  let byColumns = cache.get(buffer);
  if (!byColumns) {
    byColumns = new Map();
    cache.set(buffer, byColumns);
  }

  const cached = byColumns.get(columns);
  if (cached) return cached;

  const samples = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(samples.length / columns));
  const stride = Math.max(1, Math.floor(blockSize / SAMPLES_PER_BLOCK_TARGET));
  const peaks = new Float32Array(columns * 2);

  for (let x = 0; x < columns; x++) {
    const start = x * blockSize;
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

  byColumns.set(columns, peaks);
  return peaks;
}
