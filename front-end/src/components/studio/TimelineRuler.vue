<script setup lang="ts">
import { computed } from 'vue';
import { useTimelineStore } from '@stores/timelineStore';
import { useTransportStore } from '@stores/transportStore';
import {
  BAR_LABEL_STEPS,
  BEATS_PER_BAR,
  MIN_BAR_LABEL_SPACING_PX,
  MIN_LABEL_SPACING_PX,
  RULER_STEPS,
  TRACK_HEADER_WIDTH,
} from '@/constants/timeline';
import { formatClock } from '@/utils/time';
import type { RulerMark } from '@/types/components';

const FLOAT_TOLERANCE = 1e-6;
const LABEL_FLIP_PERCENT = 99.5;
const BAR_LABEL_FLIP_PERCENT = 97;

const transport = useTransportStore();
const timeline = useTimelineStore();

const timeMarks = computed<RulerMark[]>(() => {
  const duration = transport.duration;
  const pixelsPerSecond = timeline.pixelsPerSecond;
  if (duration === 0 || pixelsPerSecond === 0) return [];

  const step =
    RULER_STEPS.find(
      (item) => item.major * pixelsPerSecond >= MIN_LABEL_SPACING_PX,
    ) ?? RULER_STEPS[RULER_STEPS.length - 1];
  const decimals = step.major < 1 ? 1 : 0;

  const first = Math.max(
    0,
    Math.floor((timeline.visibleStart - step.major) / step.minor),
  );
  const last = Math.floor(
    Math.min(duration, timeline.visibleEnd + step.major) / step.minor,
  );

  const marks: RulerMark[] = [];
  for (let index = first; index <= last; index++) {
    const time = Math.round(index * step.minor * 1000) / 1000;
    const ratio = time / step.major;
    const isMajor = Math.abs(ratio - Math.round(ratio)) < FLOAT_TOLERANCE;

    marks.push({
      key: Math.round(time * 1000),
      percent: (time / duration) * 100,
      major: isMajor,
      label: isMajor ? formatClock(time, decimals) : '',
    });
  }
  return marks;
});

const barMarks = computed<RulerMark[]>(() => {
  const duration = transport.duration;
  const pixelsPerSecond = timeline.pixelsPerSecond;
  if (duration === 0 || pixelsPerSecond === 0) return [];

  const barSeconds = (BEATS_PER_BAR * 60) / transport.bpm;
  const minimumStep = Math.ceil(
    MIN_BAR_LABEL_SPACING_PX / (barSeconds * pixelsPerSecond),
  );
  const step =
    BAR_LABEL_STEPS.find((candidate) => candidate >= minimumStep) ??
    BAR_LABEL_STEPS[BAR_LABEL_STEPS.length - 1];

  const totalBars = Math.floor(duration / barSeconds);
  const firstVisible = Math.floor(timeline.visibleStart / barSeconds) - step;
  const lastVisible = Math.ceil(timeline.visibleEnd / barSeconds) + step;
  const start = Math.max(0, Math.floor(firstVisible / step) * step);

  const marks: RulerMark[] = [];
  for (let bar = start; bar < totalBars && bar <= lastVisible; bar += step) {
    marks.push({
      key: bar,
      percent: ((bar * barSeconds) / duration) * 100,
      major: true,
      label: String(bar + 1),
    });
  }
  return marks;
});

function markLeft(mark: RulerMark): string {
  return mark.percent >= 100 ? 'calc(100% - 1px)' : `${mark.percent}%`;
}

function seekFromRuler(event: MouseEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  transport.seek(Math.min(1, Math.max(0, fraction)) * transport.duration);
}
</script>

<template>
  <div class="sticky top-0 z-30 border-b border-base-300 bg-base-200">
    <div class="flex border-b border-base-300">
      <div
        class="sticky left-0 z-10 shrink-0 border-r border-base-300 bg-base-200 px-2.5 py-1 text-xs text-base-content/60"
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
          :style="{ left: markLeft(mark) }"
        >
          <span
            v-if="mark.label"
            class="text-xs text-base-content/70"
            :class="
              mark.percent > LABEL_FLIP_PERCENT
                ? 'absolute right-1.5 pr-0'
                : 'pl-1.5'
            "
          >
            {{ mark.label }}
          </span>
        </div>
      </div>
    </div>

    <div class="flex">
      <div
        class="sticky left-0 z-10 shrink-0 border-r border-base-300 bg-base-200 px-2.5 py-1 text-xs text-base-content/60"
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
          <span
            class="text-xs text-primary"
            :class="
              mark.percent > BAR_LABEL_FLIP_PERCENT
                ? 'absolute right-1.5 pr-0'
                : 'pl-1.5'
            "
          >
            {{ mark.label }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
