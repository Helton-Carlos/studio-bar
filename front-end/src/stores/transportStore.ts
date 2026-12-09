import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useTransportStore = defineStore('transport', () => {
  const isPlaying = ref<boolean>(false);
  const isPaused = ref<boolean>(false);
  const currentTime = ref<number>(0);
  const duration = ref<number>(0);
  const metronomeEnabled = ref<boolean>(false);
  const metronomeVolume = ref<number>(70);
  const bpm = ref<number>(120);
  const seekCount = ref<number>(0);

  const isRecording = computed(() => false);

  const currentTimeFormatted = computed(() => {
    const minutes = Math.floor(currentTime.value / 60);
    const seconds = Math.floor(currentTime.value % 60);
    const milliseconds = Math.floor((currentTime.value % 1) * 1000);

    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}:${milliseconds.toString().padStart(3, '0')}`;
  });

  const durationFormatted = computed(() => {
    const minutes = Math.floor(duration.value / 60);
    const seconds = Math.floor(duration.value % 60);

    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });

  const progress = computed(() => {
    if (duration.value === 0) return 0;
    return (currentTime.value / duration.value) * 100;
  });

  function play() {
    isPlaying.value = true;
    isPaused.value = false;
  }

  function pause() {
    isPlaying.value = false;
    isPaused.value = true;
  }

  function stop() {
    isPlaying.value = false;
    isPaused.value = false;
    currentTime.value = 0;
  }

  function seek(time: number) {
    currentTime.value = Math.max(0, Math.min(duration.value, time));
    seekCount.value += 1;
  }

  function updateCurrentTime(time: number) {
    currentTime.value = time;
  }

  function setDuration(newDuration: number) {
    duration.value = newDuration;
  }

  function toggleMetronome() {
    metronomeEnabled.value = !metronomeEnabled.value;
  }

  function setMetronomeVolume(volume: number) {
    metronomeVolume.value = Math.max(0, Math.min(100, volume));
  }

  function setBPM(newBpm: number) {
    bpm.value = Math.max(60, Math.min(240, newBpm));
  }

  function reset() {
    isPlaying.value = false;
    isPaused.value = false;
    currentTime.value = 0;
    duration.value = 0;
    metronomeEnabled.value = false;
    metronomeVolume.value = 70;
    bpm.value = 120;
  }

  return {
    isPlaying,
    isPaused,
    currentTime,
    duration,
    metronomeEnabled,
    metronomeVolume,
    bpm,
    seekCount,
    isRecording,
    currentTimeFormatted,
    durationFormatted,
    progress,
    play,
    pause,
    stop,
    seek,
    updateCurrentTime,
    setDuration,
    toggleMetronome,
    setMetronomeVolume,
    setBPM,
    reset,
  };
});
