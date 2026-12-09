<script setup lang="ts">
import { computed } from 'vue';
import { Lightbulb, Sparkles, X } from '@lucide/vue';
import { EFFECTS, INSTRUMENTS } from '@/constants/instruments';
import { useTrackStore } from '@stores/trackStore';
import { INSTRUMENT_ICONS, NO_INSTRUMENT_ICON } from '@/utils/instruments';
import type { EffectId } from '@/types/instrument';

const trackStore = useTrackStore();

const track = computed(() => trackStore.selectedTrack ?? null);

const instrument = computed(() =>
  track.value?.instrument ? INSTRUMENTS[track.value.instrument] : null,
);

const icon = computed(() =>
  track.value?.instrument
    ? INSTRUMENT_ICONS[track.value.instrument]
    : NO_INSTRUMENT_ICON,
);

function isRecommended(effectId: EffectId): boolean {
  return instrument.value?.recommended.includes(effectId) ?? false;
}

function toggleEffect(effectId: EffectId, event: Event) {
  if (!track.value) return;
  const input = event.target as HTMLInputElement;
  trackStore.setTrackEffect(track.value.id, effectId, {
    enabled: input.checked,
  });
}

function changeAmount(effectId: EffectId, event: Event) {
  if (!track.value) return;
  const input = event.target as HTMLInputElement;
  trackStore.setTrackEffect(track.value.id, effectId, {
    amount: Number(input.value),
  });
}
</script>

<template>
  <aside
    v-if="track"
    class="flex w-88 shrink-0 flex-col border-l border-base-300 bg-base-200"
    aria-label="Painel da faixa"
  >
    <header class="flex items-start gap-3 border-b border-base-300 p-4">
      <component :is="icon" class="size-8 shrink-0 text-primary" />
      <div class="min-w-0 flex-1">
        <h2 class="truncate font-semibold">{{ track.name }}</h2>
        <p class="text-sm text-base-content/60">
          {{ instrument?.label ?? 'Sem instrumento' }}
        </p>
      </div>
      <button
        class="btn btn-ghost btn-sm btn-square"
        aria-label="Fechar painel da faixa"
        @click="trackStore.selectTrack(null)"
      >
        <X class="size-5" />
      </button>
    </header>

    <p v-if="!instrument" class="p-4 text-sm text-base-content/60">
      Escolha um instrumento no cartão da faixa para ver dicas de gravação e os
      efeitos disponíveis.
    </p>

    <div v-else class="flex-1 space-y-4 overflow-y-auto p-4">
      <section class="rounded border border-base-300 bg-base-100 p-3.5">
        <h3 class="mb-2 flex items-center gap-2 font-semibold">
          <Lightbulb class="size-5 text-warning" />
          Dica de gravação
        </h3>
        <p class="text-sm text-base-content/70">{{ instrument.tip }}</p>
      </section>

      <div class="flex items-center justify-between gap-2">
        <h3 class="font-semibold">Efeitos</h3>
        <button
          class="btn btn-neutral btn-sm gap-1.5"
          @click="trackStore.applyRecommendedToTrack(track.id)"
        >
          <Sparkles class="size-5" />
          Aplicar sugestão
        </button>
      </div>

      <ul class="space-y-3">
        <li
          v-for="effect in track.effects"
          :key="effect.id"
          class="rounded border bg-base-100 p-3.5"
          :class="effect.enabled ? 'border-primary/60' : 'border-base-300'"
        >
          <label class="flex cursor-pointer items-center justify-between gap-3">
            <span class="flex items-center gap-2 font-medium">
              {{ EFFECTS[effect.id].label }}
              <span
                v-if="isRecommended(effect.id)"
                class="badge badge-primary badge-sm"
              >
                sugerido
              </span>
            </span>
            <input
              type="checkbox"
              class="toggle toggle-primary toggle-sm"
              :checked="effect.enabled"
              :aria-label="`Ativar ${EFFECTS[effect.id].label}`"
              @change="toggleEffect(effect.id, $event)"
            />
          </label>

          <p class="mt-1.5 text-xs text-base-content/60">
            {{ EFFECTS[effect.id].description }}
          </p>

          <div class="mt-3 flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="100"
              class="range range-primary range-xs flex-1"
              :value="effect.amount"
              :disabled="!effect.enabled"
              :aria-label="`Intensidade de ${EFFECTS[effect.id].label}`"
              @input="changeAmount(effect.id, $event)"
            />
            <span class="w-8 text-right text-xs tabular-nums">
              {{ effect.amount }}
            </span>
          </div>
        </li>
      </ul>
    </div>
  </aside>
</template>
