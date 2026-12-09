import { EFFECT_ORDER } from '@/constants/instruments';
import type { EffectChain, EffectUnit } from '@/types/audio';
import type { EffectId, TrackEffect } from '@/types/instrument';

const SMOOTHING_SECONDS = 0.02;
const CURVE_SAMPLES = 2048;
const REVERB_SECONDS = 2.2;
const REVERB_DECAY_POWER = 3;
const CHORUS_BASE_DELAY_SECONDS = 0.022;
const CHORUS_RATE_HZ = 0.8;
const DELAY_SECONDS = 0.35;
const DELAY_FEEDBACK = 0.38;

const impulseResponses = new WeakMap<BaseAudioContext, AudioBuffer>();

function setParam(
  context: BaseAudioContext,
  param: AudioParam,
  value: number,
  immediate: boolean,
) {
  if (immediate) {
    param.value = value;
    return;
  }
  param.setTargetAtTime(value, context.currentTime, SMOOTHING_SECONDS);
}

function getImpulseResponse(context: BaseAudioContext): AudioBuffer {
  const cached = impulseResponses.get(context);
  if (cached) return cached;

  const length = Math.floor(context.sampleRate * REVERB_SECONDS);
  const buffer = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, REVERB_DECAY_POWER);
      data[i] = (Math.random() * 2 - 1) * decay;
    }
  }

  impulseResponses.set(context, buffer);
  return buffer;
}

function createDistortionCurve(level: number) {
  const drive = 1 + level * 30;
  const curve = new Float32Array(CURVE_SAMPLES);

  for (let i = 0; i < CURVE_SAMPLES; i++) {
    const x = (i * 2) / (CURVE_SAMPLES - 1) - 1;
    curve[i] = Math.tanh(drive * x) / Math.tanh(drive);
  }

  return curve;
}

interface UnitFrame {
  input: GainNode;
  output: GainNode;
  dry: GainNode;
  wet: GainNode;
}

function createFrame(context: BaseAudioContext): UnitFrame {
  const input = context.createGain();
  const output = context.createGain();
  const dry = context.createGain();
  const wet = context.createGain();

  wet.gain.value = 0;
  input.connect(dry);
  dry.connect(output);
  wet.connect(output);

  return { input, output, dry, wet };
}

function createUnit(context: BaseAudioContext, id: EffectId): EffectUnit {
  const frame = createFrame(context);
  const stoppable: OscillatorNode[] = [];

  function applyInsert(enabled: boolean, immediate: boolean) {
    setParam(context, frame.dry.gain, enabled ? 0 : 1, immediate);
    setParam(context, frame.wet.gain, enabled ? 1 : 0, immediate);
  }

  function applySend(enabled: boolean, wetLevel: number, immediate: boolean) {
    setParam(context, frame.dry.gain, 1, immediate);
    setParam(context, frame.wet.gain, enabled ? wetLevel : 0, immediate);
  }

  let apply: (effect: TrackEffect, immediate: boolean) => void;

  if (id === 'compressor') {
    const compressor = context.createDynamicsCompressor();
    const makeup = context.createGain();
    compressor.knee.value = 20;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;
    frame.input.connect(compressor);
    compressor.connect(makeup);
    makeup.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      const level = amount / 100;
      setParam(context, compressor.threshold, -12 - level * 30, immediate);
      setParam(context, compressor.ratio, 2 + level * 10, immediate);
      setParam(context, makeup.gain, 1 + level * 0.8, immediate);
      applyInsert(enabled, immediate);
    };
  } else if (id === 'equalizer') {
    const presence = context.createBiquadFilter();
    const air = context.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3000;
    presence.Q.value = 0.9;
    air.type = 'highshelf';
    air.frequency.value = 8000;
    frame.input.connect(presence);
    presence.connect(air);
    air.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      const level = amount / 100;
      setParam(context, presence.gain, level * 9, immediate);
      setParam(context, air.gain, level * 6, immediate);
      applyInsert(enabled, immediate);
    };
  } else if (id === 'distortion') {
    const shaper = context.createWaveShaper();
    const trim = context.createGain();
    shaper.oversample = '4x';
    trim.gain.value = 0.8;
    frame.input.connect(shaper);
    shaper.connect(trim);
    trim.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      shaper.curve = createDistortionCurve(amount / 100);
      applyInsert(enabled, immediate);
    };
  } else if (id === 'chorus') {
    const delay = context.createDelay(0.1);
    const lfo = context.createOscillator();
    const depth = context.createGain();
    delay.delayTime.value = CHORUS_BASE_DELAY_SECONDS;
    lfo.frequency.value = CHORUS_RATE_HZ;
    lfo.connect(depth);
    depth.connect(delay.delayTime);
    lfo.start();
    stoppable.push(lfo);
    frame.input.connect(delay);
    delay.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      const level = amount / 100;
      setParam(context, depth.gain, 0.001 + level * 0.004, immediate);
      applySend(enabled, level * 0.8, immediate);
    };
  } else if (id === 'delay') {
    const delay = context.createDelay(2);
    const feedback = context.createGain();
    delay.delayTime.value = DELAY_SECONDS;
    feedback.gain.value = DELAY_FEEDBACK;
    frame.input.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      applySend(enabled, (amount / 100) * 0.7, immediate);
    };
  } else {
    const convolver = context.createConvolver();
    convolver.buffer = getImpulseResponse(context);
    frame.input.connect(convolver);
    convolver.connect(frame.wet);

    apply = ({ enabled, amount }, immediate) => {
      applySend(enabled, (amount / 100) * 0.9, immediate);
    };
  }

  return {
    input: frame.input,
    output: frame.output,
    apply,
    dispose() {
      stoppable.forEach((oscillator) => oscillator.stop());
      frame.input.disconnect();
      frame.output.disconnect();
    },
  };
}

export function createEffectChain(
  context: BaseAudioContext,
  effects: TrackEffect[],
): EffectChain {
  const input = context.createGain();
  const output = context.createGain();

  const units = EFFECT_ORDER.filter((id) =>
    effects.some((effect) => effect.id === id),
  ).map((id) => ({ id, unit: createUnit(context, id) }));

  let previous: AudioNode = input;
  for (const { unit } of units) {
    previous.connect(unit.input);
    previous = unit.output;
  }
  previous.connect(output);

  function applyAll(list: TrackEffect[], immediate: boolean) {
    for (const { id, unit } of units) {
      const effect = list.find((item) => item.id === id);
      if (effect) unit.apply(effect, immediate);
    }
  }

  applyAll(effects, true);

  return {
    input,
    output,
    update: (list) => applyAll(list, false),
    dispose() {
      units.forEach(({ unit }) => unit.dispose());
      input.disconnect();
      output.disconnect();
    },
  };
}
