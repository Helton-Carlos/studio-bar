<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartNoAxesGantt, ChevronDown, ChevronUp } from '@lucide/vue';
import Waveform from '@/components/studio/Waveform.vue';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import {
  OVERVIEW_KEY_STEP_SECONDS,
  OVERVIEW_LABEL_WIDTH,
  OVERVIEW_MAX_ROW,
  OVERVIEW_MIN_ROW,
  OVERVIEW_ROW_BUDGET,
  OVERVIEW_TINT_PERCENT,
} from '@/constants/timeline';
import { getTrackMix } from '@/utils/mix';
import { formatClock } from '@/utils/time';
import { getClipViews } from '@/utils/timeline';
import { useTimelineStore } from '@stores/timelineStore';
import type { OverviewLane, RulerMark } from '@/types/components';

const OVERVIEW_WAVEFORM_COLUMNS = 400;
const SCALE_MINOR_SECONDS = 10;
const SCALE_MAJOR_SECONDS = 30;

const trackStore = useTrackStore();
const transport = useTransportStore();
const timeline = useTimelineStore();

const viewport = computed(() => {
  if (timeline.zoom <= 1 || timeline.laneWidth === 0) return null;

  return {
    left: (timeline.scrollLeft / timeline.laneWidth) * 100,
    width: (timeline.viewportWidth / timeline.laneWidth) * 100,
  };
});

const isCollapsed = ref<boolean>(false);
const isScrubbing = ref<boolean>(false);
const hoverPercent = ref<number | null>(null);
const lanesElement = ref<HTMLElement | null>(null);
let resumeAfterScrub = false;

const canScrub = computed(
  () => trackStore.recordingTrackId === null && transport.duration > 0,
);

const rowHeight = computed(() => {
  const count = Math.max(1, trackStore.sortedTracks.length);
  const fitted = Math.floor(OVERVIEW_ROW_BUDGET / count);
  return Math.max(OVERVIEW_MIN_ROW, Math.min(OVERVIEW_MAX_ROW, fitted));
});

const lanes = computed<OverviewLane[]>(() => {
  const tracks = trackStore.sortedTracks;
  const hasSolo = tracks.some((track) => track.solo);

  return tracks.map((track) => {
    const isRecording = trackStore.recordingTrackId === track.id;
    const duration = transport.duration;
    const recordingStart = trackStore.recordingStartTime;

    return {
      id: track.id,
      name: track.name,
      color: track.color,
      tint: `color-mix(in srgb, ${track.color} ${OVERVIEW_TINT_PERCENT}%, transparent)`,
      buffer: track.audioBuffer,
      clips: getClipViews(track, duration),
      recording:
        isRecording && duration > 0
          ? {
              left: (recordingStart / duration) * 100,
              width: Math.max(
                0,
                ((transport.currentTime - recordingStart) / duration) * 100,
              ),
            }
          : null,
      isDimmed: getTrackMix(track, hasSolo).gain === 0,
      isSelected: trackStore.selectedTrackId === track.id,
    };
  });
});

const scaleMarks = computed<RulerMark[]>(() => {
  const duration = transport.duration;
  if (duration === 0) return [];

  const marks: RulerMark[] = [];
  for (let time = 0; time <= duration; time += SCALE_MINOR_SECONDS) {
    const isMajor = time % SCALE_MAJOR_SECONDS === 0;
    marks.push({
      key: time,
      percent: (time / duration) * 100,
      major: isMajor,
      label: isMajor ? formatClock(time) : '',
    });
  }
  return marks;
});

const hoverLabel = computed(() =>
  hoverPercent.value === null
    ? ''
    : formatClock((hoverPercent.value / 100) * transport.duration),
);

const positionLabel = computed(
  () =>
    `${formatClock(transport.currentTime)} de ${formatClock(transport.duration)}`,
);

function fractionFromEvent(event: PointerEvent): number {
  const element = lanesElement.value;
  if (!element) return 0;

  const bounds = element.getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  return Math.min(1, Math.max(0, fraction));
}

function seekToFraction(fraction: number) {
  transport.seek(fraction * transport.duration);
}

function onPointerDown(event: PointerEvent) {
  if (!canScrub.value) return;

  lanesElement.value?.setPointerCapture(event.pointerId);
  isScrubbing.value = true;
  resumeAfterScrub = transport.isPlaying;
  if (resumeAfterScrub) transport.pause();
  seekToFraction(fractionFromEvent(event));
}

function onPointerMove(event: PointerEvent) {
  const fraction = fractionFromEvent(event);
  hoverPercent.value = fraction * 100;
  if (isScrubbing.value) seekToFraction(fraction);
}

function endScrub(event: PointerEvent) {
  if (!isScrubbing.value) return;

  const element = lanesElement.value;
  if (element?.hasPointerCapture(event.pointerId)) {
    element.releasePointerCapture(event.pointerId);
  }
  isScrubbing.value = false;

  if (resumeAfterScrub) {
    resumeAfterScrub = false;
    transport.play();
  }
}

function onPointerLeave() {
  if (!isScrubbing.value) hoverPercent.value = null;
}

function onKeydown(event: KeyboardEvent) {
  if (!canScrub.value) return;

  if (event.key === 'ArrowRight') {
    transport.seek(transport.currentTime + OVERVIEW_KEY_STEP_SECONDS);
  } else if (event.key === 'ArrowLeft') {
    transport.seek(transport.currentTime - OVERVIEW_KEY_STEP_SECONDS);
  } else if (event.key === 'Home') {
    transport.seek(0);
  } else if (event.key === 'End') {
    transport.seek(transport.duration);
  } else {
    return;
  }
  event.preventDefault();
}
</script>

<template>
  <section
    class="shrink-0 border-t border-base-300 bg-base-200"
    aria-label="Resumo do projeto"
  >
    <header class="flex items-center gap-3 px-3.5 py-1.5 text-xs">
      <h2 class="flex items-center gap-2 font-semibold">
        <ChartNoAxesGantt class="size-5 text-base-content/60" />
        Resumo
      </h2>
      <span class="flex-1"></span>
      <span class="font-mono tabular-nums text-base-content/70">
        {{ positionLabel }}
      </span>
      <button
        class="btn btn-ghost btn-xs btn-square"
        :aria-label="isCollapsed ? 'Expandir resumo' : 'Recolher resumo'"
        :aria-expanded="!isCollapsed"
        @click="isCollapsed = !isCollapsed"
      >
        <ChevronUp v-if="isCollapsed" class="size-5" />
        <ChevronDown v-else class="size-5" />
      </button>
    </header>

    <div v-show="!isCollapsed" class="px-3.5 pb-2.5">
      <div
        class="flex overflow-hidden rounded border border-base-300 bg-base-100"
      >
        <div
          class="shrink-0 border-r border-base-300"
          :style="{ width: OVERVIEW_LABEL_WIDTH }"
        >
          <button
            v-for="lane in lanes"
            :key="lane.id"
            class="flex w-full items-center gap-2 border-b border-base-300/60 px-3 text-left text-xs last:border-b-0"
            :class="[
              lane.isSelected ? 'bg-base-300' : 'hover:bg-base-200',
              lane.isDimmed ? 'text-base-content/40' : '',
            ]"
            :style="{ height: `${rowHeight}px` }"
            @click="trackStore.selectTrack(lane.id)"
          >
            <span
              class="size-2.5 shrink-0 rounded-full"
              :style="{ backgroundColor: lane.color }"
            ></span>
            <span class="truncate">{{ lane.name }}</span>
          </button>
        </div>

        <div
          ref="lanesElement"
          class="relative min-w-0 flex-1 touch-none select-none"
          :class="canScrub ? 'cursor-pointer' : 'cursor-not-allowed'"
          role="slider"
          tabindex="0"
          aria-label="Posição da música"
          :aria-valuemin="0"
          :aria-valuemax="Math.round(transport.duration)"
          :aria-valuenow="Math.round(transport.currentTime)"
          :aria-valuetext="positionLabel"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="endScrub"
          @pointercancel="endScrub"
          @pointerleave="onPointerLeave"
          @keydown="onKeydown"
        >
          <div
            v-for="lane in lanes"
            :key="lane.id"
            class="relative border-b border-base-300/60 last:border-b-0"
            :class="{ 'opacity-40': lane.isDimmed }"
            :style="{ height: `${rowHeight}px` }"
          >
            <div
              class="absolute inset-0"
              :style="{ backgroundColor: lane.tint }"
            ></div>

            <template v-if="lane.buffer">
              <div
                v-for="clip in lane.clips"
                :key="clip.id"
                class="absolute inset-y-0.5 overflow-hidden rounded-sm"
                :style="{
                  left: `${clip.left}%`,
                  width: `${clip.width}%`,
                  backgroundColor: lane.color,
                }"
              >
                <Waveform
                  :buffer="lane.buffer"
                  color="rgba(255,255,255,0.85)"
                  :start="clip.sourceStart"
                  :end="clip.sourceEnd"
                  :columns="OVERVIEW_WAVEFORM_COLUMNS"
                />
              </div>
            </template>

            <div
              v-if="lane.recording"
              class="absolute inset-y-0.5 animate-pulse rounded-sm bg-error/70"
              :style="{
                left: `${lane.recording.left}%`,
                width: `${lane.recording.width}%`,
              }"
            ></div>
          </div>

          <div
            class="pointer-events-none absolute inset-y-0 left-0 bg-primary/10"
            :style="{ width: `${transport.progress}%` }"
          ></div>

          <div
            v-if="viewport"
            class="pointer-events-none absolute inset-y-0 rounded-sm border-2 border-primary/70 bg-primary/10"
            :style="{
              left: `${viewport.left}%`,
              width: `${viewport.width}%`,
            }"
            aria-hidden="true"
          ></div>

          <div
            v-if="hoverPercent !== null"
            class="pointer-events-none absolute inset-y-0 w-px bg-base-content/40"
            :style="{ left: `${hoverPercent}%` }"
          >
            <span
              class="absolute left-1.5 top-0.5 whitespace-nowrap rounded-sm bg-base-300 px-1.5 text-xs"
            >
              {{ hoverLabel }}
            </span>
          </div>

          <div
            class="pointer-events-none absolute inset-y-0 z-10 w-px bg-primary"
            :style="{ left: `${transport.progress}%` }"
          >
            <span
              class="absolute -left-1 -top-0.5 size-2.5 rounded-full bg-primary"
            ></span>
          </div>
        </div>
      </div>

      <div class="flex">
        <div
          class="shrink-0"
          :style="{ width: `calc(${OVERVIEW_LABEL_WIDTH} + 1px)` }"
        ></div>
        <div class="relative h-7 min-w-0 flex-1">
          <div
            v-for="mark in scaleMarks"
            :key="mark.key"
            class="pointer-events-none absolute top-0 border-l"
            :class="
              mark.major
                ? 'h-2.5 border-base-content/40'
                : 'h-1.5 border-base-content/20'
            "
            :style="{ left: `${mark.percent}%` }"
          >
            <span
              v-if="mark.label"
              class="absolute top-2.5 -translate-x-1/2 text-xs text-base-content/60"
            >
              {{ mark.label }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
