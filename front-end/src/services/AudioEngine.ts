import type { Track } from '@/types/models';
import type { PlayingTrack, TrackMix } from '@/types/audio';
import { BEATS_PER_BAR } from '@/constants/timeline';
import { createEffectChain } from '@services/EffectsEngine';

const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_SECONDS = 0.1;
const CLICK_DURATION_SECONDS = 0.05;
const CLICK_PEAK_GAIN = 0.8;
const ACCENT_FREQUENCY_HZ = 1500;
const BEAT_FREQUENCY_HZ = 1000;
const MIX_SMOOTHING_SECONDS = 0.01;

class AudioEngine {
  private context: AudioContext | null = null;
  private playing = new Map<string, PlayingTrack>();
  private metronomeGain: GainNode | null = null;
  private metronomeTimer: number | null = null;
  private metronomeBpm = 120;
  private nextClickTime = 0;
  private beatIndex = 0;

  private getContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
    }
    return this.context;
  }

  isRunning(): boolean {
    return this.context?.state === 'running';
  }

  unlock(): AudioContext {
    const context = this.getContext();
    if (context.state === 'suspended') {
      context.resume();
    }
    return context;
  }

  async decode(blob: Blob): Promise<AudioBuffer> {
    const data = await blob.arrayBuffer();
    return this.getContext().decodeAudioData(data);
  }

  private mixValues(track: Track, hasSolo: boolean): TrackMix {
    const isAudible = !track.mute && (!hasSolo || track.solo);
    return {
      gain: isAudible ? track.volume / 100 : 0,
      pan: track.pan / 100,
    };
  }

  playTracks(tracks: Track[], offsetSeconds: number) {
    const context = this.unlock();
    this.stopTracks();
    const hasSolo = tracks.some((track) => track.solo);

    for (const track of tracks) {
      const buffer = track.audioBuffer;
      if (!buffer) continue;

      const trackOffset = offsetSeconds - track.startTime;
      if (trackOffset >= buffer.duration) continue;

      const source = context.createBufferSource();
      source.buffer = buffer;
      const gain = context.createGain();
      const panner = context.createStereoPanner();

      const mix = this.mixValues(track, hasSolo);
      gain.gain.value = mix.gain;
      panner.pan.value = mix.pan;

      const chain = createEffectChain(context, track.effects);

      source.connect(chain.input);
      chain.output.connect(gain);
      gain.connect(panner).connect(context.destination);

      if (trackOffset >= 0) {
        source.start(context.currentTime, trackOffset);
      } else {
        source.start(context.currentTime - trackOffset);
      }

      this.playing.set(track.id, { source, chain, gain, panner });
    }
  }

  updateEffects(tracks: Track[]) {
    for (const track of tracks) {
      this.playing.get(track.id)?.chain.update(track.effects);
    }
  }

  updateMix(tracks: Track[]) {
    const context = this.context;
    if (!context) return;
    const hasSolo = tracks.some((track) => track.solo);

    for (const track of tracks) {
      const playingTrack = this.playing.get(track.id);
      if (!playingTrack) continue;

      const mix = this.mixValues(track, hasSolo);
      playingTrack.gain.gain.setTargetAtTime(
        mix.gain,
        context.currentTime,
        MIX_SMOOTHING_SECONDS,
      );
      playingTrack.panner.pan.setTargetAtTime(
        mix.pan,
        context.currentTime,
        MIX_SMOOTHING_SECONDS,
      );
    }
  }

  stopTracks() {
    for (const { source, chain, gain, panner } of this.playing.values()) {
      source.stop();
      source.disconnect();
      chain.dispose();
      gain.disconnect();
      panner.disconnect();
    }
    this.playing.clear();
  }

  startMetronome(bpm: number, volumePercent: number, offsetSeconds: number) {
    const context = this.unlock();
    this.stopMetronome();

    const secondsPerBeat = 60 / bpm;
    const nextBeat = Math.ceil(offsetSeconds / secondsPerBeat - 1e-6);

    this.metronomeBpm = bpm;
    this.beatIndex = nextBeat;
    this.nextClickTime =
      context.currentTime + (nextBeat * secondsPerBeat - offsetSeconds);

    const gain = context.createGain();
    gain.gain.value = volumePercent / 100;
    gain.connect(context.destination);
    this.metronomeGain = gain;

    this.scheduleClicks();
    this.metronomeTimer = window.setInterval(
      () => this.scheduleClicks(),
      SCHEDULER_INTERVAL_MS,
    );
  }

  stopMetronome() {
    if (this.metronomeTimer !== null) {
      window.clearInterval(this.metronomeTimer);
      this.metronomeTimer = null;
    }
    if (this.metronomeGain) {
      this.metronomeGain.disconnect();
      this.metronomeGain = null;
    }
  }

  setMetronomeVolume(volumePercent: number) {
    if (!this.context || !this.metronomeGain) return;
    this.metronomeGain.gain.setTargetAtTime(
      volumePercent / 100,
      this.context.currentTime,
      MIX_SMOOTHING_SECONDS,
    );
  }

  previewClick(volumePercent: number) {
    const context = this.unlock();
    const gain = context.createGain();
    gain.gain.value = volumePercent / 100;
    gain.connect(context.destination);
    this.playClick(context, gain, context.currentTime, true);
  }

  private scheduleClicks() {
    const context = this.context;
    const destination = this.metronomeGain;
    if (!context || !destination) return;

    const secondsPerBeat = 60 / this.metronomeBpm;

    while (this.nextClickTime < context.currentTime + LOOKAHEAD_SECONDS) {
      const isAccent = this.beatIndex % BEATS_PER_BAR === 0;
      this.playClick(context, destination, this.nextClickTime, isAccent);
      this.nextClickTime += secondsPerBeat;
      this.beatIndex += 1;
    }
  }

  private playClick(
    context: AudioContext,
    destination: AudioNode,
    time: number,
    isAccent: boolean,
  ) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();

    oscillator.type = 'square';
    oscillator.frequency.value = isAccent
      ? ACCENT_FREQUENCY_HZ
      : BEAT_FREQUENCY_HZ;

    envelope.gain.setValueAtTime(CLICK_PEAK_GAIN, time);
    envelope.gain.exponentialRampToValueAtTime(
      0.001,
      time + CLICK_DURATION_SECONDS,
    );

    oscillator.connect(envelope).connect(destination);
    oscillator.start(time);
    oscillator.stop(time + CLICK_DURATION_SECONDS + 0.01);
  }
}

export const audioEngine = new AudioEngine();
