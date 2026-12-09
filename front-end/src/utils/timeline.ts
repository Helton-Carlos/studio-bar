import type { Track } from '@/types/models';
import type { ClipPosition } from '@/types/components';

export function getClipPosition(
  track: Track,
  durationSeconds: number,
): ClipPosition | null {
  const buffer = track.audioBuffer;
  if (!buffer || durationSeconds === 0) return null;

  const left = (track.startTime / durationSeconds) * 100;
  const width = (buffer.duration / durationSeconds) * 100;

  return { left, width: Math.min(width, 100 - left) };
}
