<template>
  <div class="shrink-0 border-t border-base-300 bg-base-200 p-1.5">
    <div
      class="relative h-12 cursor-pointer overflow-hidden rounded border border-base-300 bg-base-100"
      aria-label="Resumo do projeto"
      @click="seekFromOverview"
    >
      <div
        v-for="clip in clips"
        :key="clip.id"
        class="absolute rounded-sm opacity-80"
        :style="{
          top: `${clip.top}%`,
          height: `${ROW_HEIGHT_PERCENT}%`,
          left: `${clip.left}%`,
          width: `${clip.width}%`,
          backgroundColor: clip.color,
        }"
      ></div>

      <div
        class="pointer-events-none absolute inset-y-0 w-px bg-primary"
        :style="{ left: `${transport.progress}%` }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import { MAX_TRACKS } from '@/constants/timeline';
import { getClipPosition } from '@/utils/timeline';
import type { OverviewClip } from '@/types/components';

const ROW_HEIGHT_PERCENT = (100 / MAX_TRACKS) * 0.8;

const trackStore = useTrackStore();
const transport = useTransportStore();

const clips = computed<OverviewClip[]>(() => {
  const result: OverviewClip[] = [];

  trackStore.sortedTracks.forEach((track, index) => {
    const position = getClipPosition(track, transport.duration);
    if (!position) return;

    result.push({
      id: track.id,
      color: track.color,
      top: (index / MAX_TRACKS) * 100 + (100 / MAX_TRACKS) * 0.1,
      ...position,
    });
  });

  return result;
});

function seekFromOverview(event: MouseEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  transport.seek(fraction * transport.duration);
}
</script>
