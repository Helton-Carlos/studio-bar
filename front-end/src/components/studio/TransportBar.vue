<template>
  <div
    class="flex flex-wrap items-center gap-3 border-b border-base-300 bg-base-200 px-3.5 py-2.5"
  >
    <div
      class="flex w-40 items-center gap-2 rounded border border-base-300 bg-base-100 px-2.5 py-2 text-xs"
    >
      <span class="size-2 rounded-full" :class="status.dot"></span>
      <span>{{ status.label }}</span>
    </div>

    <div class="join">
      <button
        class="btn btn-neutral btn-sm join-item"
        aria-label="Voltar ao início"
        @click="goToStart"
      >
        <SkipBack class="size-4 fill-current" />
      </button>
      <button
        class="btn btn-neutral btn-sm join-item"
        aria-label="Parar"
        @click="stop"
      >
        <Square class="size-4 fill-current" />
      </button>
      <button
        class="btn btn-sm join-item"
        :class="transport.isPlaying ? 'btn-primary' : 'btn-neutral'"
        :aria-label="transport.isPlaying ? 'Pausar' : 'Reproduzir'"
        @click="togglePlay"
      >
        <Pause v-if="transport.isPlaying" class="size-4 fill-current" />
        <Play v-else class="size-4 fill-current" />
      </button>
    </div>

    <div
      class="rounded border border-base-300 bg-base-300 px-3.5 py-1.5 shadow-inner"
    >
      <div
        class="flex items-center gap-1 text-xs uppercase leading-none text-base-content/40"
      >
        <Clock class="size-3" />
        Tempo
      </div>
      <div
        class="font-mono text-2xl leading-tight tabular-nums text-success"
        aria-label="Posição atual"
      >
        {{ transport.currentTimeFormatted }}
      </div>
    </div>

    <div
      class="rounded border border-base-300 bg-base-300 px-3.5 py-1.5 shadow-inner"
    >
      <div
        class="flex items-center gap-1 text-xs uppercase leading-none text-base-content/40"
      >
        <Music class="size-3" />
        Compasso
      </div>
      <div class="font-mono text-2xl leading-tight tabular-nums text-success">
        {{ barsBeatsTicks }}
      </div>
    </div>

    <div
      class="flex items-center gap-2 rounded border border-base-300 bg-base-100 px-2.5 py-1.5 text-xs"
    >
      <Gauge class="size-4 text-base-content/50" />
      <span class="text-base-content/50">BPM</span>
      <input
        type="number"
        min="60"
        max="240"
        class="input input-xs w-16 text-center"
        aria-label="BPM"
        :value="transport.bpm"
        @change="changeBpm"
      />
      <span class="text-base-content/50">Fórmula</span>
      <span class="font-mono">{{ BEATS_PER_BAR }}/4</span>
    </div>

    <div class="flex items-center gap-2">
      <button
        class="btn btn-xs gap-1"
        :class="transport.metronomeEnabled ? 'btn-primary' : 'btn-neutral'"
        :aria-pressed="transport.metronomeEnabled"
        @click="toggleMetronome"
      >
        <Metronome class="size-3.5" />
        Metrônomo
      </button>
      <Volume2 class="size-4 text-base-content/50" />
      <input
        type="range"
        min="0"
        max="100"
        class="range range-xs range-primary w-24"
        :value="transport.metronomeVolume"
        :disabled="!transport.metronomeEnabled"
        aria-label="Volume do metrônomo"
        @input="changeMetronomeVolume"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  Clock,
  Gauge,
  Metronome,
  Music,
  Pause,
  Play,
  SkipBack,
  Square,
  Volume2,
} from '@lucide/vue';
import { audioEngine } from '@services/AudioEngine';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import { BEATS_PER_BAR, TICKS_PER_BEAT } from '@/constants/timeline';

const transport = useTransportStore();
const trackStore = useTrackStore();

const status = computed(() => {
  if (trackStore.recordingTrackId) {
    return { label: 'Em gravação', dot: 'bg-error animate-pulse' };
  }
  if (transport.isPlaying) {
    return { label: 'Reproduzindo', dot: 'bg-success' };
  }
  if (transport.isPaused) {
    return { label: 'Pausado', dot: 'bg-warning' };
  }
  return { label: 'Parado', dot: 'bg-base-content/30' };
});

const barsBeatsTicks = computed(() => {
  const totalBeats = (transport.currentTime * transport.bpm) / 60;
  const bar = Math.floor(totalBeats / BEATS_PER_BAR) + 1;
  const beat = (Math.floor(totalBeats) % BEATS_PER_BAR) + 1;
  const ticks = Math.floor((totalBeats % 1) * TICKS_PER_BEAT);

  return [
    String(bar).padStart(3, '0'),
    String(beat).padStart(2, '0'),
    String(ticks).padStart(4, '0'),
  ].join('|');
});

function goToStart() {
  transport.seek(0);
}

function togglePlay() {
  if (transport.isPlaying) {
    transport.pause();
    return;
  }
  audioEngine.unlock();
  transport.play();
}

function toggleMetronome() {
  transport.toggleMetronome();
  if (transport.metronomeEnabled) {
    audioEngine.previewClick(transport.metronomeVolume);
  }
}

function stop() {
  transport.stop();
}

function changeBpm(event: Event) {
  const input = event.target as HTMLInputElement;
  transport.setBPM(Number(input.value));
  input.value = String(transport.bpm);
}

function changeMetronomeVolume(event: Event) {
  const input = event.target as HTMLInputElement;
  transport.setMetronomeVolume(Number(input.value));
}
</script>
