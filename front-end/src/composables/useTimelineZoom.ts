import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue';
import {
  MIN_LANE_WIDTH,
  PLAYHEAD_FOLLOW_MARGIN,
  TRACK_HEADER_WIDTH,
  WHEEL_ZOOM_STEP,
  ZOOM_LEVELS,
} from '@/constants/timeline';
import { useTimelineStore } from '@stores/timelineStore';
import { useTransportStore } from '@stores/transportStore';
import type { ZoomAnchor } from '@/types/timeline';

export function useTimelineZoom(container: Ref<HTMLElement | null>) {
  const timeline = useTimelineStore();
  const transport = useTransportStore();
  let observer: ResizeObserver | null = null;
  let attached: HTMLElement | null = null;

  function headerPixels(): number {
    const rootFontSize = parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    return parseFloat(TRACK_HEADER_WIDTH) * rootFontSize;
  }

  function measure() {
    const element = container.value;
    if (!element) return;

    timeline.viewportWidth = Math.max(
      MIN_LANE_WIDTH,
      element.clientWidth - headerPixels(),
    );
  }

  function playheadX(): number {
    return (transport.progress / 100) * timeline.laneWidth;
  }

  function defaultAnchor(): ZoomAnchor {
    const x = playheadX();
    const inView =
      x >= timeline.scrollLeft &&
      x <= timeline.scrollLeft + timeline.viewportWidth;

    return {
      time: inView
        ? transport.currentTime
        : timeline.visibleStart +
          (timeline.visibleEnd - timeline.visibleStart) / 2,
      viewportX: inView ? x - timeline.scrollLeft : timeline.viewportWidth / 2,
    };
  }

  function anchorFromPointer(clientX: number): ZoomAnchor | null {
    const element = container.value;
    if (!element || timeline.pixelsPerSecond === 0) return null;

    const viewportX =
      clientX - element.getBoundingClientRect().left - headerPixels();
    if (viewportX < 0) return null;

    return {
      time: (element.scrollLeft + viewportX) / timeline.pixelsPerSecond,
      viewportX,
    };
  }

  function onWheel(event: WheelEvent) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();

    const anchor = anchorFromPointer(event.clientX);
    const factor = event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP;
    timeline.setZoom(timeline.zoom * factor, anchor);
  }

  function onScroll() {
    if (container.value) timeline.scrollLeft = container.value.scrollLeft;
  }

  function scrollTo(left: number) {
    const element = container.value;
    if (!element) return;

    const max = element.scrollWidth - element.clientWidth;
    element.scrollLeft = Math.max(0, Math.min(max, left));
  }

  function revealPlayhead() {
    if (timeline.zoom <= ZOOM_LEVELS[0]) return;

    const x = playheadX();
    const margin = timeline.viewportWidth * PLAYHEAD_FOLLOW_MARGIN;
    const left = timeline.scrollLeft;
    const right = left + timeline.viewportWidth;

    if (x < left || x > right - margin) {
      scrollTo(x - margin);
    }
  }

  watch(
    () => timeline.zoom,
    async () => {
      const anchor = timeline.takeAnchor() ?? defaultAnchor();
      await nextTick();
      scrollTo(anchor.time * timeline.pixelsPerSecond - anchor.viewportX);
      onScroll();
    },
    { flush: 'pre' },
  );

  watch(
    () => transport.currentTime,
    () => {
      if (transport.isPlaying) revealPlayhead();
    },
  );

  watch(
    () => transport.seekCount,
    async () => {
      await nextTick();
      revealPlayhead();
    },
  );

  function detach() {
    attached?.removeEventListener('wheel', onWheel);
    attached?.removeEventListener('scroll', onScroll);
    observer?.disconnect();
    observer = null;
    attached = null;
  }

  function attach(element: HTMLElement | null) {
    detach();
    if (!element) return;

    attached = element;
    measure();
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('scroll', onScroll, { passive: true });
    observer = new ResizeObserver(measure);
    observer.observe(element);
    onScroll();
  }

  watch(container, attach, { flush: 'post', immediate: true });

  onBeforeUnmount(() => {
    detach();
    timeline.reset();
  });
}
