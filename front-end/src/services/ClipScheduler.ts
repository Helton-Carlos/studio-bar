import { CLIP_FADE_SECONDS } from '@/constants/timeline';
import { getClipDuration, isContinuation } from '@/utils/clips';
import type { ScheduledClips } from '@/types/audio';
import type { Track } from '@/types/models';

export function scheduleClips(
  context: BaseAudioContext,
  track: Track,
  destination: AudioNode,
  offsetSeconds: number,
  startAt: number,
): ScheduledClips {
  const scheduled: ScheduledClips = { sources: [], fades: [] };
  const buffer = track.audioBuffer;
  if (!buffer) return scheduled;

  const clips = [...track.clips].sort((a, b) => a.start - b.start);

  clips.forEach((clip, index) => {
    const duration = getClipDuration(clip);
    const end = clip.start + duration;
    if (end <= offsetSeconds) return;

    const skipped = Math.max(0, offsetSeconds - clip.start);
    const delay = Math.max(0, clip.start - offsetSeconds);
    const playDuration = duration - skipped;
    const when = startAt + delay;

    const previous = clips[index - 1];
    const next = clips[index + 1];
    const joinsPrevious =
      skipped === 0 && previous !== undefined && isContinuation(previous, clip);
    const joinsNext = next !== undefined && isContinuation(clip, next);
    const fade = Math.min(CLIP_FADE_SECONDS, playDuration / 2);

    const gain = context.createGain();
    gain.gain.setValueAtTime(joinsPrevious ? 1 : 0, when);
    if (!joinsPrevious) gain.gain.linearRampToValueAtTime(1, when + fade);
    if (!joinsNext) {
      gain.gain.setValueAtTime(1, when + playDuration - fade);
      gain.gain.linearRampToValueAtTime(0, when + playDuration);
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(destination);
    source.start(when, clip.sourceStart + skipped, playDuration);

    scheduled.sources.push(source);
    scheduled.fades.push(gain);
  });

  return scheduled;
}

export function stopScheduledClips(scheduled: ScheduledClips) {
  for (const source of scheduled.sources) {
    try {
      source.stop();
    } catch {
      continue;
    }
    source.disconnect();
  }
  scheduled.fades.forEach((gain) => gain.disconnect());
}
