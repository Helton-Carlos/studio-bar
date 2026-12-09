import { getClipDuration } from '@/utils/clips';
import type { Track } from '@/types/models';
import type { ClipView } from '@/types/components';

export function getClipViews(
  track: Track,
  durationSeconds: number,
): ClipView[] {
  if (!track.audioBuffer || durationSeconds === 0) return [];

  return track.clips
    .map((clip) => {
      const left = (clip.start / durationSeconds) * 100;
      const width = (getClipDuration(clip) / durationSeconds) * 100;

      return {
        id: clip.id,
        sourceStart: clip.sourceStart,
        sourceEnd: clip.sourceEnd,
        left,
        width: Math.min(width, 100 - left),
      };
    })
    .filter((view) => view.width > 0);
}
