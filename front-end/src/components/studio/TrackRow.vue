<template>
  <div class="flex border-b border-base-300">
    <div
      class="w-72 shrink-0 bg-base-200 border-r border-base-300 p-3 space-y-2"
    >
      <div class="flex items-center gap-2">
        <span
          class="size-3 rounded-full shrink-0"
          :style="{ backgroundColor: track.color }"
        ></span>
        <input
          type="text"
          class="input input-ghost input-xs flex-1 font-semibold"
          :value="track.name"
          aria-label="Nome da faixa"
          @change="renameTrack"
        />
        <button
          class="btn btn-ghost btn-xs text-error"
          aria-label="Excluir faixa"
          @click="trackStore.deleteTrack(track.id)"
        >
          ✕
        </button>
      </div>

      <div class="flex gap-1">
        <button
          class="btn btn-xs"
          :class="isRecording ? 'btn-error' : 'btn-outline btn-error'"
          :disabled="isAnotherRecording"
          @click="toggleRecord"
        >
          ● REC
        </button>
        <button
          class="btn btn-xs"
          :class="track.mute ? 'btn-warning' : 'btn-outline'"
          @click="trackStore.toggleMute(track.id)"
        >
          M
        </button>
        <button
          class="btn btn-xs"
          :class="track.solo ? 'btn-success' : 'btn-outline'"
          @click="trackStore.toggleSolo(track.id)"
        >
          S
        </button>
      </div>

      <label class="flex items-center gap-2 text-xs text-base-content/60">
        <span class="w-8">Vol</span>
        <input
          type="range"
          min="0"
          max="100"
          class="range range-xs range-primary flex-1"
          :value="track.volume"
          @input="changeVolume"
        />
        <span class="w-8 text-right tabular-nums">{{ track.volume }}</span>
      </label>

      <label class="flex items-center gap-2 text-xs text-base-content/60">
        <span class="w-8">Pan</span>
        <input
          type="range"
          min="-100"
          max="100"
          class="range range-xs range-secondary flex-1"
          :value="track.pan"
          @input="changePan"
        />
        <span class="w-8 text-right tabular-nums">{{ panLabel }}</span>
      </label>
    </div>

    <div
      class="relative flex-1 h-28 bg-base-100"
      :class="{ 'bg-error/10': isRecording }"
    >
      <div
        v-if="track.audioBuffer"
        class="absolute inset-y-2 overflow-hidden rounded border border-base-300 bg-base-200"
        :style="clipStyle"
      >
        <Waveform :buffer="track.audioBuffer" :color="track.color" />
      </div>

      <div
        v-if="isRecording"
        class="absolute inset-0 flex flex-col items-center justify-center gap-2"
      >
        <span class="text-sm text-error animate-pulse">● Gravando</span>
        <progress
          class="progress progress-error w-48"
          :value="meterValue"
          max="100"
          aria-label="Nível do microfone"
        ></progress>
        <span v-if="isSilent" class="text-xs text-warning">
          Sem sinal do microfone. Verifique se o microfone certo está
          selecionado e não está mudo.
        </span>
      </div>
      <div
        v-else-if="!track.audioBuffer"
        class="absolute inset-0 flex items-center justify-center text-sm text-base-content/30"
      >
        Faixa vazia. Clique em REC para gravar.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Waveform from '@/components/studio/Waveform.vue';
import { useInputLevel } from '@/composables/useInputLevel';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import type { TrackRowProps } from '@/types/components';

const METER_GAIN = 200;

const props = defineProps<TrackRowProps>();

const trackStore = useTrackStore();
const transport = useTransportStore();

const isRecording = computed(
  () => trackStore.recordingTrackId === props.track.id,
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

const clipStyle = computed(() => {
  const buffer = props.track.audioBuffer;
  if (!buffer || transport.duration === 0) return {};

  const left = (props.track.startTime / transport.duration) * 100;
  const width = (buffer.duration / transport.duration) * 100;
  return {
    left: `${left}%`,
    width: `${Math.min(width, 100 - left)}%`,
  };
});

function renameTrack(event: Event) {
  const input = event.target as HTMLInputElement;
  const name = input.value.trim();
  if (!name) {
    input.value = props.track.name;
    return;
  }
  trackStore.updateTrackName(props.track.id, name);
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

  const hasAudio = props.track.audioBuffer !== null;
  if (
    hasAudio &&
    !confirm('Esta faixa já tem áudio. Substituir pela nova gravação?')
  ) {
    return;
  }

  await trackStore.startRecording(props.track.id);
}
</script>
