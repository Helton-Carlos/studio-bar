import type { Component } from 'vue';
import { Drum, Guitar, Mic, MicVocal, Piano } from '@lucide/vue';
import { EFFECTS, INSTRUMENTS } from '@/constants/instruments';
import type { InstrumentId, TrackEffect } from '@/types/instrument';

export const INSTRUMENT_ICONS: Record<InstrumentId, Component> = {
  'electric-guitar': Guitar,
  'acoustic-guitar': Guitar,
  keyboard: Piano,
  drums: Drum,
  voice: MicVocal,
};

export const NO_INSTRUMENT_ICON: Component = Mic;

export function createInstrumentEffects(
  instrument: InstrumentId,
  previous: TrackEffect[] = [],
): TrackEffect[] {
  return INSTRUMENTS[instrument].effects.map((effectId) => {
    const existing = previous.find((effect) => effect.id === effectId);
    if (existing) return { ...existing };

    return {
      id: effectId,
      enabled: false,
      amount: EFFECTS[effectId].defaultAmount,
    };
  });
}

export function applyRecommendedEffects(
  instrument: InstrumentId,
  effects: TrackEffect[],
): TrackEffect[] {
  const { recommended } = INSTRUMENTS[instrument];

  return effects.map((effect) => {
    const isRecommended = recommended.includes(effect.id);
    return {
      ...effect,
      enabled: isRecommended,
      amount: isRecommended ? EFFECTS[effect.id].defaultAmount : effect.amount,
    };
  });
}
