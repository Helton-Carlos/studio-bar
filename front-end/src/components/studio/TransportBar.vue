<template>
  <div
    class="flex items-center gap-6 px-4 py-3 bg-base-200 border-b border-base-300"
  >
    <div class="join">
      <button
        class="btn btn-sm join-item"
        :class="transport.isPlaying ? 'btn-primary' : 'btn-outline'"
        :aria-label="transport.isPlaying ? 'Pausar' : 'Reproduzir'"
        @click="togglePlay"
      >
        {{ transport.isPlaying ? '⏸' : '▶' }}
      </button>
      <button
        class="btn btn-sm btn-outline join-item"
        aria-label="Parar"
        @click="stop"
      >
        ⏹
      </button>
    </div>

    <div class="font-mono text-2xl tabular-nums">
      {{ transport.currentTimeFormatted }}
    </div>

    <div class="flex items-center gap-2">
      <span class="text-sm text-base-content/60">BPM</span>
      <input
        type="number"
        min="60"
        max="240"
        class="input input-sm w-20"
        :value="transport.bpm"
        @change="changeBpm"
      />
    </div>

    <div class="flex items-center gap-3">
      <label class="label cursor-pointer gap-2">
        <input
          type="checkbox"
          class="toggle toggle-sm toggle-primary"
          :checked="transport.metronomeEnabled"
          @change="toggleMetronome"
        />
        <span class="text-sm">Metrônomo</span>
      </label>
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
import { audioEngine } from '@services/AudioEngine';
import { useTransportStore } from '@stores/transportStore';

const transport = useTransportStore();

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
