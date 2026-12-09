<script setup lang="ts">
import {
  Maximize,
  Redo2,
  Scissors,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from '@lucide/vue';
import { useTimelineStore } from '@stores/timelineStore';
import { useTrackStore } from '@stores/trackStore';

const trackStore = useTrackStore();
const timeline = useTimelineStore();

function toggleRipple(event: Event) {
  trackStore.setRippleDelete((event.target as HTMLInputElement).checked);
}
</script>

<template>
  <div class="flex items-center gap-3.5 text-xs">
    <div class="join">
      <button
        class="btn btn-neutral btn-xs join-item gap-1"
        :disabled="!trackStore.canSplit"
        title="Dividir o trecho no cursor (S)"
        @click="trackStore.splitAtPlayhead()"
      >
        <Scissors class="size-4.5" />
        Dividir
      </button>
      <button
        class="btn btn-neutral btn-xs join-item gap-1"
        :disabled="!trackStore.canDeleteClip"
        title="Excluir o trecho selecionado (Delete)"
        @click="trackStore.deleteSelectedClip()"
      >
        <Trash2 class="size-4.5" />
        Excluir
      </button>
    </div>

    <label
      class="flex cursor-pointer items-center gap-2 text-base-content/70"
      title="Ao excluir um trecho, aproxima os trechos seguintes da mesma faixa"
    >
      <input
        type="checkbox"
        class="toggle toggle-primary toggle-sm"
        :checked="trackStore.rippleDelete"
        @change="toggleRipple"
      />
      Fechar espaço
    </label>

    <div class="join">
      <button
        class="btn btn-neutral btn-xs join-item btn-square"
        :disabled="!trackStore.canUndo"
        title="Desfazer (Ctrl+Z)"
        aria-label="Desfazer"
        @click="trackStore.undo()"
      >
        <Undo2 class="size-4.5" />
      </button>
      <button
        class="btn btn-neutral btn-xs join-item btn-square"
        :disabled="!trackStore.canRedo"
        title="Refazer (Ctrl+Shift+Z)"
        aria-label="Refazer"
        @click="trackStore.redo()"
      >
        <Redo2 class="size-4.5" />
      </button>
    </div>

    <span class="h-5 w-px bg-base-content/20"></span>

    <div class="flex items-center gap-1.5">
      <button
        class="btn btn-neutral btn-xs btn-square"
        :disabled="!timeline.canZoomOut"
        title="Diminuir o zoom (Ctrl + rolar o mouse)"
        aria-label="Diminuir o zoom"
        @click="timeline.zoomOut()"
      >
        <ZoomOut class="size-4.5" />
      </button>
      <span
        class="w-14 text-center font-mono tabular-nums"
        aria-label="Nível de zoom"
      >
        {{ Math.round(timeline.zoom * 100) }}%
      </span>
      <button
        class="btn btn-neutral btn-xs btn-square"
        :disabled="!timeline.canZoomIn"
        title="Aumentar o zoom (Ctrl + rolar o mouse)"
        aria-label="Aumentar o zoom"
        @click="timeline.zoomIn()"
      >
        <ZoomIn class="size-4.5" />
      </button>
      <button
        class="btn btn-neutral btn-xs gap-1"
        :disabled="timeline.zoom <= 1"
        title="Mostrar o projeto inteiro"
        @click="timeline.fit()"
      >
        <Maximize class="size-4.5" />
        Ajustar
      </button>
    </div>
  </div>
</template>
