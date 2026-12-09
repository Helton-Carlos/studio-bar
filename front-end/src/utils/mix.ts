import type { Track } from '@/types/models';
import type { TrackMix } from '@/types/audio';

export function getTrackMix(track: Track, hasSolo: boolean): TrackMix {
  const isAudible = !track.mute && (!hasSolo || track.solo);
  return {
    gain: isAudible ? track.volume / 100 : 0,
    pan: track.pan / 100,
  };
}
