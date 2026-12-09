import { watch, onBeforeUnmount } from 'vue';
import { storeToRefs } from 'pinia';
import { audioEngine } from '@services/AudioEngine';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';

export function useAudioPlayback() {
  const transport = useTransportStore();
  const trackStore = useTrackStore();
  const { sortedTracks, recordingTrackId } = storeToRefs(trackStore);

  function playableTracks() {
    return sortedTracks.value.filter(
      (track) => track.id !== recordingTrackId.value,
    );
  }

  function syncMetronome() {
    if (transport.isPlaying && transport.metronomeEnabled) {
      audioEngine.startMetronome(
        transport.bpm,
        transport.metronomeVolume,
        transport.currentTime,
      );
      return;
    }
    audioEngine.stopMetronome();
  }

  function startPlayback() {
    audioEngine.playTracks(playableTracks(), transport.currentTime);
    syncMetronome();
  }

  function stopPlayback() {
    audioEngine.stopTracks();
    audioEngine.stopMetronome();
  }

  watch(
    () => transport.isPlaying,
    (isPlaying) => {
      if (isPlaying) startPlayback();
      else stopPlayback();
    },
  );

  watch(
    () => transport.seekCount,
    () => {
      if (transport.isPlaying) startPlayback();
    },
  );

  watch(() => [transport.metronomeEnabled, transport.bpm], syncMetronome);

  watch(
    () => transport.metronomeVolume,
    (volume) => audioEngine.setMetronomeVolume(volume),
  );

  watch(
    () =>
      sortedTracks.value
        .map((t) => `${t.id}:${t.volume}:${t.pan}:${t.mute}:${t.solo}`)
        .join('|'),
    () => audioEngine.updateMix(playableTracks()),
  );

  watch(
    () =>
      sortedTracks.value
        .map((t) => `${t.id}:${JSON.stringify(t.effects)}`)
        .join('|'),
    () => audioEngine.updateEffects(playableTracks()),
  );

  onBeforeUnmount(stopPlayback);
}
