import { onBeforeUnmount, ref, watch, type Ref } from 'vue';
import {
  recordingService,
  SILENCE_PEAK_THRESHOLD,
} from '@services/RecordingService';

const SILENCE_HINT_DELAY_MS = 1500;

export function useInputLevel(isActive: Ref<boolean>) {
  const level = ref<number>(0);
  const isSilent = ref<boolean>(false);
  let frameId = 0;
  let startedAt = 0;
  let peakSeen = 0;

  function tick() {
    const current = recordingService.getLevel();
    level.value = current;
    if (current > peakSeen) peakSeen = current;

    const waited = performance.now() - startedAt > SILENCE_HINT_DELAY_MS;
    isSilent.value = waited && peakSeen < SILENCE_PEAK_THRESHOLD;

    frameId = requestAnimationFrame(tick);
  }

  watch(
    isActive,
    (active) => {
      cancelAnimationFrame(frameId);
      level.value = 0;
      isSilent.value = false;

      if (active) {
        startedAt = performance.now();
        peakSeen = 0;
        frameId = requestAnimationFrame(tick);
      }
    },
    { immediate: true },
  );

  onBeforeUnmount(() => cancelAnimationFrame(frameId));

  return { level, isSilent };
}
