import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { MIN_LANE_WIDTH, ZOOM_LEVELS } from '@/constants/timeline';
import { useTransportStore } from '@stores/transportStore';
import type { ZoomAnchor } from '@/types/timeline';

const MAX_ZOOM = ZOOM_LEVELS[ZOOM_LEVELS.length - 1];

export const useTimelineStore = defineStore('timeline', () => {
  const zoom = ref<number>(1);
  const viewportWidth = ref<number>(MIN_LANE_WIDTH);
  const scrollLeft = ref<number>(0);
  const pendingAnchor = shallowRef<ZoomAnchor | null>(null);

  const laneWidth = computed(() => viewportWidth.value * zoom.value);

  const pixelsPerSecond = computed(() => {
    const duration = useTransportStore().duration;
    return duration > 0 ? laneWidth.value / duration : 0;
  });

  const visibleStart = computed(() =>
    pixelsPerSecond.value > 0 ? scrollLeft.value / pixelsPerSecond.value : 0,
  );

  const visibleEnd = computed(() =>
    pixelsPerSecond.value > 0
      ? (scrollLeft.value + viewportWidth.value) / pixelsPerSecond.value
      : 0,
  );

  const canZoomIn = computed(() => zoom.value < MAX_ZOOM);
  const canZoomOut = computed(() => zoom.value > ZOOM_LEVELS[0]);

  function setZoom(next: number, anchor: ZoomAnchor | null = null) {
    const clamped = Math.min(MAX_ZOOM, Math.max(ZOOM_LEVELS[0], next));
    if (clamped === zoom.value) return;

    pendingAnchor.value = anchor;
    zoom.value = clamped;
  }

  function zoomIn(anchor: ZoomAnchor | null = null) {
    const next = ZOOM_LEVELS.find((level) => level > zoom.value + 1e-9);
    if (next !== undefined) setZoom(next, anchor);
  }

  function zoomOut(anchor: ZoomAnchor | null = null) {
    const previous = [...ZOOM_LEVELS]
      .reverse()
      .find((level) => level < zoom.value - 1e-9);
    if (previous !== undefined) setZoom(previous, anchor);
  }

  function fit() {
    setZoom(ZOOM_LEVELS[0]);
  }

  function takeAnchor(): ZoomAnchor | null {
    const anchor = pendingAnchor.value;
    pendingAnchor.value = null;
    return anchor;
  }

  function reset() {
    zoom.value = 1;
    scrollLeft.value = 0;
    pendingAnchor.value = null;
  }

  return {
    zoom,
    viewportWidth,
    scrollLeft,
    laneWidth,
    pixelsPerSecond,
    visibleStart,
    visibleEnd,
    canZoomIn,
    canZoomOut,
    setZoom,
    zoomIn,
    zoomOut,
    fit,
    takeAnchor,
    reset,
  };
});
