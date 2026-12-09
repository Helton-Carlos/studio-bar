import {
  EFFECT_TAIL_SECONDS,
  ENCODER_YIELD_EVERY_BLOCKS,
  EXPORT_CHANNELS,
  EXPORT_SAMPLE_RATE,
  MAX_EXPORT_PEAK,
  MP3_BLOCK_SIZE,
  WAV_YIELD_EVERY_SAMPLES,
} from '@/constants/export';
import { createEffectChain } from '@services/EffectsEngine';
import { scheduleClips } from '@services/ClipScheduler';
import { getTrackEnd } from '@/utils/clips';
import { getTrackMix } from '@/utils/mix';
import { ErrorType, StudioError } from '@/types/models';
import type { Track } from '@/types/models';
import type {
  ExportOptions,
  ExportProgress,
  RenderedMix,
} from '@/types/export';

type ProgressHandler = (progress: ExportProgress) => void;

function nextTick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function toInt16(samples: Float32Array): Int16Array {
  const result = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    result[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return result;
}

class ExportService {
  getAudibleTracks(tracks: Track[]): Track[] {
    const hasSolo = tracks.some((track) => track.solo);
    return tracks.filter(
      (track) =>
        track.audioBuffer &&
        track.clips.length > 0 &&
        getTrackMix(track, hasSolo).gain > 0,
    );
  }

  getDuration(tracks: Track[]): number {
    const audible = this.getAudibleTracks(tracks);
    if (audible.length === 0) return 0;

    const hasTail = audible.some((track) =>
      track.effects.some(
        (effect) =>
          effect.enabled && (effect.id === 'reverb' || effect.id === 'delay'),
      ),
    );

    const end = Math.max(...audible.map(getTrackEnd));
    return end + (hasTail ? EFFECT_TAIL_SECONDS : 0);
  }

  estimateSizeInBytes(durationSeconds: number, options: ExportOptions): number {
    if (options.format === 'mp3') {
      return Math.round((options.bitrate * 1000 * durationSeconds) / 8);
    }
    return Math.round(
      durationSeconds * EXPORT_SAMPLE_RATE * EXPORT_CHANNELS * 2 + 44,
    );
  }

  async exportMix(
    tracks: Track[],
    options: ExportOptions,
    onProgress: ProgressHandler,
  ): Promise<Blob> {
    try {
      onProgress({ stage: 'mixing', percent: 0 });
      const mix = await this.renderMix(tracks);
      onProgress({ stage: 'mixing', percent: 100 });

      return options.format === 'mp3'
        ? await this.encodeMp3(mix, options.bitrate, onProgress)
        : await this.encodeWav(mix, onProgress);
    } catch (error) {
      if (error instanceof StudioError) throw error;
      throw new StudioError(
        ErrorType.EXPORT_FAILED,
        String(error),
        'Não foi possível gerar o arquivo. Tente novamente.',
      );
    }
  }

  async renderMix(tracks: Track[]): Promise<RenderedMix> {
    const audible = this.getAudibleTracks(tracks);
    if (audible.length === 0) {
      throw new StudioError(
        ErrorType.EXPORT_FAILED,
        'No audible tracks',
        'Não há nenhuma faixa com áudio para exportar. Grave algo ou desative o mudo das faixas.',
      );
    }

    const hasSolo = tracks.some((track) => track.solo);
    const duration = this.getDuration(tracks);
    const context = new OfflineAudioContext(
      EXPORT_CHANNELS,
      Math.ceil(duration * EXPORT_SAMPLE_RATE),
      EXPORT_SAMPLE_RATE,
    );

    for (const track of audible) {
      const mix = getTrackMix(track, hasSolo);
      const chain = createEffectChain(context, track.effects);
      const gain = context.createGain();
      const panner = context.createStereoPanner();
      gain.gain.value = mix.gain;
      panner.pan.value = mix.pan;

      chain.output.connect(gain);
      gain.connect(panner).connect(context.destination);
      scheduleClips(context, track, chain.input, 0, 0);
    }

    const rendered = await context.startRendering();
    const left = rendered.getChannelData(0);
    const right = rendered.getChannelData(1);
    this.limitPeak(left, right);

    return { left, right, sampleRate: EXPORT_SAMPLE_RATE, duration };
  }

  private limitPeak(left: Float32Array, right: Float32Array) {
    let peak = 0;
    for (let i = 0; i < left.length; i++) {
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
    if (peak <= MAX_EXPORT_PEAK) return;

    const scale = MAX_EXPORT_PEAK / peak;
    for (let i = 0; i < left.length; i++) {
      left[i] *= scale;
      right[i] *= scale;
    }
  }

  async encodeMp3(
    mix: RenderedMix,
    bitrate: number,
    onProgress: ProgressHandler,
  ): Promise<Blob> {
    const { Mp3Encoder } = await import('@breezystack/lamejs');
    const encoder = new Mp3Encoder(EXPORT_CHANNELS, mix.sampleRate, bitrate);
    const left = toInt16(mix.left);
    const right = toInt16(mix.right);
    const parts: Uint8Array<ArrayBuffer>[] = [];

    for (
      let start = 0, block = 0;
      start < left.length;
      start += MP3_BLOCK_SIZE, block++
    ) {
      const end = start + MP3_BLOCK_SIZE;
      const encoded = encoder.encodeBuffer(
        left.subarray(start, end),
        right.subarray(start, end),
      );
      if (encoded.length > 0) parts.push(new Uint8Array(encoded));

      if (block % ENCODER_YIELD_EVERY_BLOCKS === 0) {
        onProgress({
          stage: 'encoding',
          percent: Math.round((start / left.length) * 100),
        });
        await nextTick();
      }
    }

    const tail = encoder.flush();
    if (tail.length > 0) parts.push(new Uint8Array(tail));
    onProgress({ stage: 'encoding', percent: 100 });

    return new Blob(parts, { type: 'audio/mpeg' });
  }

  async encodeWav(
    mix: RenderedMix,
    onProgress: ProgressHandler,
  ): Promise<Blob> {
    const frames = mix.left.length;
    const dataSize = frames * EXPORT_CHANNELS * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeText = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    };

    writeText(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeText(8, 'WAVE');
    writeText(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, EXPORT_CHANNELS, true);
    view.setUint32(24, mix.sampleRate, true);
    view.setUint32(28, mix.sampleRate * EXPORT_CHANNELS * 2, true);
    view.setUint16(32, EXPORT_CHANNELS * 2, true);
    view.setUint16(34, 16, true);
    writeText(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < frames; i++) {
      for (const channel of [mix.left, mix.right]) {
        const clamped = Math.max(-1, Math.min(1, channel[i]));
        view.setInt16(
          offset,
          clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
          true,
        );
        offset += 2;
      }

      if (i % WAV_YIELD_EVERY_SAMPLES === 0) {
        onProgress({
          stage: 'encoding',
          percent: Math.round((i / frames) * 100),
        });
        await nextTick();
      }
    }

    onProgress({ stage: 'encoding', percent: 100 });
    return new Blob([buffer], { type: 'audio/wav' });
  }

  buildFileName(name: string, format: ExportOptions['format']): string {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${slug || 'mixagem'}.${format}`;
  }

  download(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

export const exportService = new ExportService();
