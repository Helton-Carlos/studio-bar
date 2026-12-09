import { defineStore } from 'pinia';
import { ref, computed, markRaw } from 'vue';
import { StudioError } from '@/types/models';
import type { Track, AudioRegion, StoredTrack } from '@/types/models';
import { storageService } from '@services/StorageService';
import { audioEngine } from '@services/AudioEngine';
import {
  recordingService,
  SILENCE_PEAK_THRESHOLD,
} from '@services/RecordingService';
import { generateTrackColor } from '@mocks/data';
import { useTransportStore } from '@stores/transportStore';
import { useDialogStore } from '@stores/dialogStore';
import {
  applyRecommendedEffects,
  createInstrumentEffects,
} from '@/utils/instruments';
import type {
  EffectId,
  InstrumentId,
  TrackEffectPatch,
} from '@/types/instrument';

export const useTrackStore = defineStore('track', () => {
  const tracks = ref<Map<string, Track>>(new Map());
  const selectedTrackId = ref<string | null>(null);
  const recordingTrackId = ref<string | null>(null);
  const activeProjectId = ref<string | null>(null);
  const recordingStartTime = ref<number>(0);
  let isStartingRecording = false;

  function reportError(message: string) {
    useDialogStore().alert({
      title: 'Algo deu errado',
      message,
      tone: 'error',
      confirmLabel: 'Entendi',
    });
  }

  const sortedTracks = computed(() => {
    return Array.from(tracks.value.values()).sort((a, b) => a.order - b.order);
  });

  const selectedTrack = computed(() => {
    return selectedTrackId.value
      ? tracks.value.get(selectedTrackId.value)
      : null;
  });

  const recordingTrack = computed(() => {
    return recordingTrackId.value
      ? tracks.value.get(recordingTrackId.value)
      : null;
  });

  const soloTracks = computed(() => {
    return Array.from(tracks.value.values()).filter((t) => t.solo);
  });

  const hasSoloTracks = computed(() => soloTracks.value.length > 0);

  function toStoredTrack(track: Track): StoredTrack {
    return {
      id: track.id,
      projectId: track.projectId,
      name: track.name,
      color: track.color,
      instrument: track.instrument,
      effects: track.effects.map((effect) => ({ ...effect })),
      startTime: track.startTime,
      volume: track.volume,
      pan: track.pan,
      mute: track.mute,
      solo: track.solo,
      order: track.order,
      regions: track.regions.map((region) => ({ ...region })),
    };
  }

  async function persistTracks() {
    if (!activeProjectId.value) return;
    try {
      await storageService.saveProjectTracks(
        activeProjectId.value,
        sortedTracks.value.map(toStoredTrack),
      );
    } catch {
      reportError('Não foi possível salvar as faixas do projeto.');
    }
  }

  async function restoreTrackAudio(id: string) {
    try {
      const blob = await storageService.loadTrackAudio(id);
      if (!blob) return;

      const buffer = await audioEngine.decode(blob);
      const track = tracks.value.get(id);
      if (track) {
        track.audioBlob = markRaw(blob);
        track.audioBuffer = markRaw(buffer);
      }
    } catch {
      reportError('Não foi possível carregar o áudio de uma faixa.');
    }
  }

  async function loadTracks(projectId: string) {
    clearTracks();
    activeProjectId.value = projectId;

    const stored = await storageService.loadProjectTracks(projectId);
    if (stored.length === 0) {
      await addTrack(projectId);
      return;
    }

    for (const item of stored) {
      tracks.value.set(item.id, {
        ...item,
        instrument: item.instrument ?? null,
        effects: item.effects ?? [],
        audioBlob: null,
        audioBuffer: null,
      });
    }
    await Promise.all(stored.map((item) => restoreTrackAudio(item.id)));
  }

  async function addTrack(projectId: string, name?: string): Promise<Track> {
    const newTrack: Track = {
      id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      projectId,
      name: name || `Track ${tracks.value.size + 1}`,
      color: generateTrackColor(),
      instrument: null,
      effects: [],
      audioBlob: null,
      audioBuffer: null,
      startTime: 0,
      volume: 80,
      pan: 0,
      mute: false,
      solo: false,
      order: tracks.value.size,
      regions: [],
    };

    tracks.value.set(newTrack.id, newTrack);
    await persistTracks();
    return newTrack;
  }

  async function deleteTrack(id: string) {
    if (recordingTrackId.value === id) {
      await stopRecording();
    }

    if (tracks.value.has(id)) {
      await storageService.deleteTrackAudio(id);
      tracks.value.delete(id);

      if (selectedTrackId.value === id) {
        selectedTrackId.value = null;
      }
      await persistTracks();
    }
  }

  function updateTrackName(id: string, name: string) {
    const track = tracks.value.get(id);
    if (track) {
      track.name = name;
      persistTracks();
    }
  }

  function updateTrackVolume(id: string, volume: number) {
    const track = tracks.value.get(id);
    if (track) {
      track.volume = Math.max(0, Math.min(100, volume));
      persistTracks();
    }
  }

  function updateTrackPan(id: string, pan: number) {
    const track = tracks.value.get(id);
    if (track) {
      track.pan = Math.max(-100, Math.min(100, pan));
      persistTracks();
    }
  }

  function setTrackInstrument(id: string, instrument: InstrumentId | null) {
    const track = tracks.value.get(id);
    if (!track) return;

    track.instrument = instrument;
    track.effects = instrument
      ? createInstrumentEffects(instrument, track.effects)
      : [];
    selectedTrackId.value = id;
    persistTracks();
  }

  function setTrackEffect(
    id: string,
    effectId: EffectId,
    patch: TrackEffectPatch,
  ) {
    const effect = tracks.value
      .get(id)
      ?.effects.find((item) => item.id === effectId);
    if (!effect) return;

    if (patch.enabled !== undefined) effect.enabled = patch.enabled;
    if (patch.amount !== undefined) {
      effect.amount = Math.max(0, Math.min(100, patch.amount));
    }
    persistTracks();
  }

  function applyRecommendedToTrack(id: string) {
    const track = tracks.value.get(id);
    if (!track?.instrument) return;

    track.effects = applyRecommendedEffects(track.instrument, track.effects);
    persistTracks();
  }

  function toggleMute(id: string) {
    const track = tracks.value.get(id);
    if (track) {
      track.mute = !track.mute;
      persistTracks();
    }
  }

  function toggleSolo(id: string) {
    const track = tracks.value.get(id);
    if (track) {
      track.solo = !track.solo;
      persistTracks();
    }
  }

  function reorderTrack(id: string, newOrder: number) {
    const track = tracks.value.get(id);
    if (track) {
      const oldOrder = track.order;
      track.order = newOrder;

      tracks.value.forEach((t) => {
        if (t.id !== id) {
          if (
            oldOrder < newOrder &&
            t.order > oldOrder &&
            t.order <= newOrder
          ) {
            t.order--;
          } else if (
            oldOrder > newOrder &&
            t.order >= newOrder &&
            t.order < oldOrder
          ) {
            t.order++;
          }
        }
      });
      persistTracks();
    }
  }

  async function setTrackAudio(
    id: string,
    audioBlob: Blob,
    audioBuffer: AudioBuffer,
    startTime: number,
  ) {
    const track = tracks.value.get(id);
    if (!track) return;

    track.audioBlob = markRaw(audioBlob);
    track.audioBuffer = markRaw(audioBuffer);
    track.startTime = startTime;

    await storageService.saveTrackAudio(id, audioBlob);
    await persistTracks();
  }

  async function startRecording(id: string) {
    if (recordingTrackId.value || isStartingRecording) return;

    const transport = useTransportStore();
    audioEngine.unlock();
    isStartingRecording = true;

    try {
      await recordingService.start();
    } catch (error) {
      reportError(
        error instanceof StudioError
          ? error.userMessage
          : 'Não foi possível iniciar a gravação.',
      );
      return;
    } finally {
      isStartingRecording = false;
    }

    recordingStartTime.value = transport.currentTime;
    recordingTrackId.value = id;
    transport.play();
  }

  async function stopRecording() {
    const id = recordingTrackId.value;
    if (!id) return;

    recordingTrackId.value = null;
    const transport = useTransportStore();
    if (transport.isPlaying) transport.pause();

    try {
      const result = await recordingService.stop();
      if (result.blob.size === 0) {
        reportError('Nenhum áudio foi capturado. Tente gravar de novo.');
        return;
      }

      if (result.signalMeasured && result.peak < SILENCE_PEAK_THRESHOLD) {
        reportError(
          'O microfone estava aberto, mas não captou som, e a gravação foi descartada. Confira se o microfone certo está selecionado no Windows e no navegador e se ele não está mudo.',
        );
        return;
      }

      const buffer = await audioEngine.decode(result.blob);
      await setTrackAudio(id, result.blob, buffer, recordingStartTime.value);
    } catch {
      reportError('Não foi possível salvar a gravação.');
    }
  }

  function addRegion(trackId: string, startTime: number, endTime: number) {
    const track = tracks.value.get(trackId);
    if (track) {
      const region: AudioRegion = {
        id: `region-${Date.now()}`,
        startTime,
        endTime,
        deleted: false,
      };
      track.regions.push(region);
    }
  }

  function deleteRegion(trackId: string, regionId: string) {
    const track = tracks.value.get(trackId);
    if (track) {
      const region = track.regions.find((r) => r.id === regionId);
      if (region) {
        region.deleted = true;
      }
    }
  }

  function selectTrack(id: string | null) {
    selectedTrackId.value = id;
  }

  function clearTracks() {
    tracks.value.clear();
    selectedTrackId.value = null;
    recordingTrackId.value = null;
  }

  return {
    tracks,
    selectedTrackId,
    recordingTrackId,
    recordingStartTime,
    sortedTracks,
    selectedTrack,
    recordingTrack,
    soloTracks,
    hasSoloTracks,
    loadTracks,
    addTrack,
    deleteTrack,
    updateTrackName,
    updateTrackVolume,
    updateTrackPan,
    setTrackInstrument,
    setTrackEffect,
    applyRecommendedToTrack,
    toggleMute,
    toggleSolo,
    reorderTrack,
    setTrackAudio,
    startRecording,
    stopRecording,
    addRegion,
    deleteRegion,
    selectTrack,
    clearTracks,
  };
});
