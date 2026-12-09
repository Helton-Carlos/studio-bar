import { MIN_CLIP_SECONDS } from '@/constants/timeline';
import type { Track, TrackClip } from '@/types/models';

const CONTINUITY_TOLERANCE = 1e-6;

export function createClipId(): string {
  return `clip-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getClipDuration(clip: TrackClip): number {
  return clip.sourceEnd - clip.sourceStart;
}

export function getClipEnd(clip: TrackClip): number {
  return clip.start + getClipDuration(clip);
}

export function getTrackEnd(track: Track): number {
  return track.clips.reduce((end, clip) => Math.max(end, getClipEnd(clip)), 0);
}

export function cloneClips(clips: TrackClip[]): TrackClip[] {
  return clips.map((clip) => ({ ...clip }));
}

export function findClipAt(
  clips: TrackClip[],
  time: number,
): TrackClip | null {
  return (
    clips.find((clip) => time > clip.start && time < getClipEnd(clip)) ?? null
  );
}

export function isContinuation(
  previous: TrackClip,
  next: TrackClip,
): boolean {
  return (
    Math.abs(getClipEnd(previous) - next.start) < CONTINUITY_TOLERANCE &&
    Math.abs(previous.sourceEnd - next.sourceStart) < CONTINUITY_TOLERANCE
  );
}

export function splitClip(
  clip: TrackClip,
  time: number,
): [TrackClip, TrackClip] | null {
  const offset = time - clip.start;
  const remaining = getClipDuration(clip) - offset;
  if (offset < MIN_CLIP_SECONDS || remaining < MIN_CLIP_SECONDS) return null;

  const splitPoint = clip.sourceStart + offset;
  return [
    { ...clip, sourceEnd: splitPoint },
    {
      id: createClipId(),
      sourceStart: splitPoint,
      sourceEnd: clip.sourceEnd,
      start: time,
    },
  ];
}

export function removeClip(
  clips: TrackClip[],
  clipId: string,
  closeGap: boolean,
): TrackClip[] {
  const removed = clips.find((clip) => clip.id === clipId);
  if (!removed) return clips;

  const removedEnd = getClipEnd(removed);
  const removedDuration = getClipDuration(removed);

  return clips
    .filter((clip) => clip.id !== clipId)
    .map((clip) =>
      closeGap && clip.start >= removedEnd - CONTINUITY_TOLERANCE
        ? { ...clip, start: Math.max(0, clip.start - removedDuration) }
        : clip,
    );
}
