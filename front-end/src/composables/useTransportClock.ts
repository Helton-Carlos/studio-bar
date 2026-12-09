import { watch, onBeforeUnmount } from 'vue';
import { useTransportStore } from '@stores/transportStore';

export function useTransportClock() {
  const transport = useTransportStore();
  let frameId = 0;
  let lastTimestamp = 0;

  function tick(timestamp: number) {
    const elapsedSeconds = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    const nextTime = transport.currentTime + elapsedSeconds;

    if (nextTime >= transport.duration) {
      transport.stop();
      return;
    }

    transport.updateCurrentTime(nextTime);
    frameId = requestAnimationFrame(tick);
  }

  function start() {
    lastTimestamp = performance.now();
    frameId = requestAnimationFrame(tick);
  }

  function halt() {
    cancelAnimationFrame(frameId);
  }

  watch(
    () => transport.isPlaying,
    (isPlaying) => {
      halt();
      if (isPlaying) start();
    },
  );

  onBeforeUnmount(halt);
}
