<script setup lang="ts">
import { computed } from 'vue';
import { useTransportStore } from '@stores/transportStore';
import { BEATS_PER_BAR, TRACK_HEADER_WIDTH } from '@/constants/timeline';
import type { RulerMark } from '@/types/components';

const MINOR_TICK_SECONDS = 5;
const MAJOR_TICK_SECONDS = 15;
const MIN_BAR_LABEL_SECONDS = 10;
const BAR_LABEL_STEPS = [1, 2, 4, 8, 16, 32];

const transport = useTransportStore();

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

const timeMarks = computed<RulerMark[]>(() => {
  const duration = transport.duration;
  if (duration === 0) return [];

  const count = Math.floor(duration / MINOR_TICK_SECONDS);
  return Array.from({ length: count }, (_, index) => {
    const time = index * MINOR_TICK_SECONDS;
    const isMajor = time % MAJOR_TICK_SECONDS === 0;
    return {
      key: time,
      percent: (time / duration) * 100,
      major: isMajor,
      label: isMajor ? formatTime(time) : '',
    };
  });
});

const barMarks = computed<RulerMark[]>(() => {
  const duration = transport.duration;
  if (duration === 0) return [];

  const barSeconds = (BEATS_PER_BAR * 60) / transport.bpm;
  const minimumStep = Math.ceil(MIN_BAR_LABEL_SECONDS / barSeconds);
  const step =
    BAR_LABEL_STEPS.find((candidate) => candidate >= minimumStep) ??
    BAR_LABEL_STEPS[BAR_LABEL_STEPS.length - 1];
  const totalBars = Math.floor(duration / barSeconds);

  const marks: RulerMark[] = [];
  for (let bar = 0; bar < totalBars; bar += step) {
    marks.push({
      key: bar,
      percent: ((bar * barSeconds) / duration) * 100,
      major: true,
      label: String(bar + 1),
    });
  }
  return marks;
});

function seekFromRuler(event: MouseEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  transport.seek(fraction * transport.duration);
}
</script>

<template>
  <div class="sticky top-0 z-10 border-b border-base-300 bg-base-200">
    <div class="flex border-b border-base-300">
      <div
        class="shrink-0 border-r border-base-300 px-2.5 py-1 text-xs text-base-content/60"
        :style="{ width: TRACK_HEADER_WIDTH }"
      >
        Timecode
      </div>
      <div class="relative h-7 flex-1 cursor-pointer" @click="seekFromRuler">
        <div
          v-for="mark in timeMarks"
          :key="mark.key"
          class="pointer-events-none absolute bottom-0 border-l"
          :class="
            mark.major
              ? 'h-full border-base-content/40'
              : 'h-2 border-base-content/20'
          "
          :style="{ left: `${mark.percent}%` }"
        >
          <span v-if="mark.label" class="pl-1.5 text-xs text-base-content/70">
            {{ mark.label }}
          </span>
        </div>
      </div>
    </div>

    <div class="flex">
      <div
        class="shrink-0 border-r border-base-300 px-2.5 py-1 text-xs text-base-content/60"
        :style="{ width: TRACK_HEADER_WIDTH }"
      >
        Compassos
      </div>
      <div class="relative h-7 flex-1 cursor-pointer" @click="seekFromRuler">
        <div
          v-for="mark in barMarks"
          :key="mark.key"
          class="pointer-events-none absolute bottom-0 h-full border-l border-primary/60"
          :style="{ left: `${mark.percent}%` }"
        >
          <span class="pl-1.5 text-xs text-primary">{{ mark.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
