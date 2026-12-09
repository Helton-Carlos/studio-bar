<script setup lang="ts">
import { computed } from 'vue';
import { ArrowLeftRight, Circle, Trash2, Volume2 } from '@lucide/vue';
import Waveform from '@/components/studio/Waveform.vue';
import { useInputLevel } from '@/composables/useInputLevel';
import { useDialogStore } from '@stores/dialogStore';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import { INSTRUMENT_LIST } from '@/constants/instruments';
import { useTimelineStore } from '@stores/timelineStore';
import {
  TRACK_HEADER_WIDTH,
  WAVEFORM_COLUMN_TIERS,
} from '@/constants/timeline';
import { getClipViews } from '@/utils/timeline';
import { INSTRUMENT_ICONS, NO_INSTRUMENT_ICON } from '@/utils/instruments';
import type { ClipView, TrackRowProps } from '@/types/components';
import type { InstrumentId } from '@/types/instrument';

const METER_GAIN = 200;
const LANE_TINT_PERCENT = 14;

const props = defineProps<TrackRowProps>();

const trackStore = useTrackStore();
const transport = useTransportStore();
const dialogStore = useDialogStore();
const timeline = useTimelineStore();

const isRecording = computed(
  () => trackStore.recordingTrackId === props.track.id,
);

const isSelected = computed(
  () => trackStore.selectedTrackId === props.track.id,
);

const instrumentIcon = computed(() =>
  props.track.instrument
    ? INSTRUMENT_ICONS[props.track.instrument]
    : NO_INSTRUMENT_ICON,
);

const { level, isSilent } = useInputLevel(isRecording);

const meterValue = computed(() =>
  Math.min(100, Math.round(level.value * METER_GAIN)),
);

const isAnotherRecording = computed(
  () => trackStore.recordingTrackId !== null && !isRecording.value,
);

const panLabel = computed(() => {
  if (props.track.pan === 0) return 'C';
  const side = props.track.pan < 0 ? 'L' : 'R';
  return `${side}${Math.abs(props.track.pan)}`;
});

const laneTint = computed(
  () =>
    `color-mix(in srgb, ${props.track.color} ${LANE_TINT_PERCENT}%, transparent)`,
);

const clipViews = computed(() => getClipViews(props.track, transport.duration));

function isClipSelected(clipId: string): boolean {
  return isSelected.value && trackStore.selectedClipId === clipId;
}

function columnsFor(view: ClipView): number {
  const pixels = (view.width / 100) * timeline.laneWidth;
  return (
    WAVEFORM_COLUMN_TIERS.find((tier) => tier >= pixels) ??
    WAVEFORM_COLUMN_TIERS[WAVEFORM_COLUMN_TIERS.length - 1]
  );
}

function onLaneClick(event: MouseEvent) {
  if (trackStore.recordingTrackId !== null) return;

  const lane = event.currentTarget as HTMLElement;
  const bounds = lane.getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  transport.seek(Math.min(1, Math.max(0, fraction)) * transport.duration);

  const clipId =
    (event.target as HTMLElement).closest<HTMLElement>('[data-clip-id]')
      ?.dataset.clipId ?? null;
  trackStore.selectClip(props.track.id, clipId);
}

function renameTrack(event: Event) {
  const input = event.target as HTMLInputElement;
  const name = input.value.trim();
  if (!name) {
    input.value = props.track.name;
    return;
  }
  trackStore.updateTrackName(props.track.id, name);
}

function changeInstrument(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  trackStore.setTrackInstrument(
    props.track.id,
    value === '' ? null : (value as InstrumentId),
  );
}

function changeVolume(event: Event) {
  const input = event.target as HTMLInputElement;
  trackStore.updateTrackVolume(props.track.id, Number(input.value));
}

function changePan(event: Event) {
  const input = event.target as HTMLInputElement;
  trackStore.updateTrackPan(props.track.id, Number(input.value));
}

async function toggleRecord() {
  if (isRecording.value) {
    await trackStore.stopRecording();
    return;
  }

  if (props.track.audioBuffer !== null) {
    const shouldReplace = await dialogStore.confirm({
      title: 'Substituir gravação',
      message: `A faixa "${props.track.name}" já tem áudio. Substituir pela nova gravação?`,
      tone: 'warning',
      confirmLabel: 'Substituir',
    });
    if (!shouldReplace) return;
  }

  await trackStore.startRecording(props.track.id);
}
</script>

<template>
  <div class="flex border-b border-base-300">
    <div
      class="sticky left-0 z-30 flex shrink-0 border-r border-base-300 bg-base-200"
      :class="{ 'ring-2 ring-inset ring-primary/60': isSelected }"
      :style="{ width: TRACK_HEADER_WIDTH }"
      @click="trackStore.selectTrack(track.id)"
    >
      <div
        class="w-1.5 shrink-0"
        :style="{ backgroundColor: track.color }"
      ></div>

      <div class="min-w-0 flex-1 space-y-3.5 p-3.5">
        <div class="flex items-center gap-2">
          <input
            type="text"
            class="input input-ghost input-sm min-w-0 flex-1 font-semibold"
            :value="track.name"
            aria-label="Nome da faixa"
            @change="renameTrack"
          />
          <button
            class="btn btn-ghost btn-sm btn-square text-base-content/60 hover:text-error"
            aria-label="Excluir faixa"
            @click="trackStore.deleteTrack(track.id)"
          >
            <Trash2 class="size-4.5" />
          </button>
        </div>

        <div class="flex items-center gap-2.5">
          <component
            :is="instrumentIcon"
            class="size-5 shrink-0 text-base-content/60"
          />
          <select
            class="select select-sm min-w-0 flex-1"
            :value="track.instrument ?? ''"
            aria-label="Instrumento da faixa"
            @change="changeInstrument"
          >
            <option value="">Escolher instrumento</option>
            <option
              v-for="item in INSTRUMENT_LIST"
              :key="item.id"
              :value="item.id"
            >
              {{ item.label }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            class="btn btn-circle btn-sm"
            :class="isRecording ? 'btn-error animate-pulse' : 'btn-neutral'"
            :disabled="isAnotherRecording"
            aria-label="REC - gravar nesta faixa"
            @click="toggleRecord"
          >
            <Circle
              class="size-4"
              :class="
                isRecording ? 'fill-white text-white' : 'fill-error text-error'
              "
            />
          </button>
          <button
            class="btn btn-sm w-10"
            :class="track.mute ? 'btn-warning' : 'btn-neutral'"
            aria-label="Mudo"
            @click="trackStore.toggleMute(track.id)"
          >
            M
          </button>
          <button
            class="btn btn-sm w-10"
            :class="track.solo ? 'btn-success' : 'btn-neutral'"
            aria-label="Solo"
            @click="trackStore.toggleSolo(track.id)"
          >
            S
          </button>
        </div>

        <div class="grid grid-cols-2 gap-5">
          <label
            class="flex items-center gap-2 text-xs text-base-content/60"
            :title="`Volume ${track.volume}`"
          >
            <Volume2 class="size-4.5 shrink-0" />
            <input
              type="range"
              min="0"
              max="100"
              class="range range-xs range-primary min-w-0 flex-1"
              :value="track.volume"
              @input="changeVolume"
            />
          </label>
          <label
            class="flex items-center gap-2 text-xs text-base-content/60"
            :title="`Pan ${panLabel}`"
          >
            <ArrowLeftRight class="size-4.5 shrink-0" />
            <input
              type="range"
              min="-100"
              max="100"
              class="range range-xs range-primary min-w-0 flex-1"
              :value="track.pan"
              @input="changePan"
            />
          </label>
        </div>
      </div>
    </div>

    <div
      class="relative min-h-20 flex-1 bg-base-100"
      :class="isRecording ? 'cursor-default' : 'cursor-pointer'"
      @click="onLaneClick"
    >
      <div
        class="absolute inset-0"
        :style="{ backgroundColor: laneTint }"
      ></div>
      <div v-if="isRecording" class="absolute inset-0 bg-error/15"></div>

      <template v-if="track.audioBuffer">
        <div
          v-for="view in clipViews"
          :key="view.id"
          :data-clip-id="view.id"
          class="absolute inset-y-1 overflow-hidden rounded-sm border"
          :class="
            isClipSelected(view.id)
              ? 'z-10 border-white ring-2 ring-white/70'
              : 'border-black/30'
          "
          :style="{
            left: `${view.left}%`,
            width: `${view.width}%`,
            backgroundColor: track.color,
          }"
        >
          <span
            class="pointer-events-none absolute left-1 top-0.5 z-10 max-w-full truncate rounded-sm bg-black/40 px-1.5 text-xs text-white"
          >
            {{ track.name }}
          </span>
          <Waveform
            :buffer="track.audioBuffer"
            color="rgba(255,255,255,0.85)"
            :start="view.sourceStart"
            :end="view.sourceEnd"
            :columns="columnsFor(view)"
          />
        </div>
      </template>

      <div
        v-if="isRecording"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1"
      >
        <span class="text-sm text-error animate-pulse">● Gravando</span>
        <progress
          class="progress progress-error w-40"
          :value="meterValue"
          max="100"
          aria-label="Nível do microfone"
        ></progress>
        <span v-if="isSilent" class="text-xs text-warning">
          Sem sinal. Verifique o microfone selecionado.
        </span>
      </div>
      <div
        v-else-if="!track.audioBuffer"
        class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-base-content/30"
      >
        Faixa vazia. Clique no botão vermelho para gravar.
      </div>
      <div
        v-else-if="clipViews.length === 0"
        class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-base-content/40"
      >
        Todos os trechos foram removidos. Use Ctrl+Z para desfazer.
      </div>
    </div>
  </div>
</template>
