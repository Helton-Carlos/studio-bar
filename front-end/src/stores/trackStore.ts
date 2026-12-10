import { defineStore } from 'pinia';
import { ref, computed, markRaw } from 'vue';
import { StudioError } from '@/types/models';
import type {
  Track,
  TrackClip,
  AudioRegion,
  StoredTrack,
} from '@/types/models';
import type { ClipSnapshot } from '@/types/timeline';
import { MAX_HISTORY } from '@/constants/timeline';
import {
  cloneClips,
  createClipId,
  findClipAt,
  removeClip,
  splitClip,
} from '@/utils/clips';
import { storageService } from '@services/StorageService';
import { audioEngine } from '@services/AudioEngine';
import {
  recordingService,
  SILENCE_PEAK_THRESHOLD,
} from '@services/RecordingService';
import { generateTrackColor } from '@mocks/data';
import { useTransportStore } from '@stores/transportStore';
import { useDialogStore } from '@stores/dialogStore';
import { useSyncStore } from '@stores/syncStore';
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
  const selectedClipId = ref<string | null>(null);
  const rippleDelete = ref<boolean>(false);
  const undoStack = ref<ClipSnapshot[]>([]);
  const redoStack = ref<ClipSnapshot[]>([]);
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
      clips: cloneClips(track.clips),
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
      useSyncStore().enqueuePush(activeProjectId.value);
    } catch {
      reportError('Não foi possível salvar as faixas do projeto.');
    }
  }

  function createFullClip(buffer: AudioBuffer, start: number): TrackClip {
    return {
      id: createClipId(),
      sourceStart: 0,
      sourceEnd: buffer.duration,
      start,
    };
  }

  async function restoreTrackAudio(id: string, legacyStart?: number) {
    try {
      const blob = await storageService.loadTrackAudio(id);
      if (!blob) return;

      const buffer = await audioEngine.decode(blob);
      const track = tracks.value.get(id);
      if (track) {
        track.audioBlob = markRaw(blob);
        track.audioBuffer = markRaw(buffer);
        if (legacyStart !== undefined) {
          track.clips = [createFullClip(buffer, legacyStart)];
        }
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

    const legacyStarts = new Map<string, number>();

    for (const item of stored) {
      if (item.clips === undefined) {
        legacyStarts.set(
          item.id,
          (item as { startTime?: number }).startTime ?? 0,
        );
      }

      tracks.value.set(item.id, {
        ...item,
        instrument: item.instrument ?? null,
        effects: item.effects ?? [],
        clips: item.clips ?? [],
        audioBlob: null,
        audioBuffer: null,
      });
    }

    await Promise.all(
      stored.map((item) =>
        restoreTrackAudio(item.id, legacyStarts.get(item.id)),
      ),
    );
    if (legacyStarts.size > 0) await persistTracks();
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
      clips: [],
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
      if (activeProjectId.value) {
        useSyncStore().enqueueDeleteTrack(activeProjectId.value, id);
      }
      clearHistory();

      if (selectedTrackId.value === id) {
        selectedTrackId.value = null;
        selectedClipId.value = null;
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
    track.clips = [createFullClip(audioBuffer, startTime)];
    selectedClipId.value = null;
    clearHistory();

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
    selectedClipId.value = null;
  }

  function selectClip(trackId: string, clipId: string | null) {
    selectedTrackId.value = trackId;
    selectedClipId.value = clipId;
  }

  function takeSnapshot(): ClipSnapshot {
    const snapshot: ClipSnapshot = {};
    for (const track of tracks.value.values()) {
      snapshot[track.id] = cloneClips(track.clips);
    }
    return snapshot;
  }

  function restoreSnapshot(snapshot: ClipSnapshot) {
    for (const [trackId, clips] of Object.entries(snapshot)) {
      const track = tracks.value.get(trackId);
      if (track) track.clips = cloneClips(clips);
    }
    selectedClipId.value = null;
    persistTracks();
  }

  function recordEdit() {
    undoStack.value.push(takeSnapshot());
    if (undoStack.value.length > MAX_HISTORY) undoStack.value.shift();
    redoStack.value = [];
  }

  function clearHistory() {
    undoStack.value = [];
    redoStack.value = [];
  }

  function undo() {
    const snapshot = undoStack.value.pop();
    if (!snapshot) return;

    redoStack.value.push(takeSnapshot());
    restoreSnapshot(snapshot);
  }

  function redo() {
    const snapshot = redoStack.value.pop();
    if (!snapshot) return;

    undoStack.value.push(takeSnapshot());
    restoreSnapshot(snapshot);
  }

  function getClipToSplit(): { track: Track; clip: TrackClip } | null {
    const track = selectedTrack.value;
    if (!track || recordingTrackId.value) return null;

    const time = useTransportStore().currentTime;
    const selected = track.clips.find(
      (clip) => clip.id === selectedClipId.value,
    );
    const clip =
      selected && findClipAt([selected], time)
        ? selected
        : findClipAt(track.clips, time);

    return clip && splitClip(clip, time) ? { track, clip } : null;
  }

  const canSplit = computed(() => getClipToSplit() !== null);

  const canDeleteClip = computed(
    () => selectedClipId.value !== null && recordingTrackId.value === null,
  );

  const canUndo = computed(
    () => undoStack.value.length > 0 && recordingTrackId.value === null,
  );

  const canRedo = computed(
    () => redoStack.value.length > 0 && recordingTrackId.value === null,
  );

  function splitAtPlayhead() {
    const target = getClipToSplit();
    if (!target) return;

    const pieces = splitClip(target.clip, useTransportStore().currentTime);
    if (!pieces) return;

    recordEdit();
    target.track.clips = target.track.clips.flatMap((clip) =>
      clip.id === target.clip.id ? pieces : [clip],
    );
    selectedClipId.value = null;
    persistTracks();
  }

  function deleteSelectedClip() {
    const track = selectedTrack.value;
    const clipId = selectedClipId.value;
    if (!track || !clipId || recordingTrackId.value) return;

    recordEdit();
    track.clips = removeClip(track.clips, clipId, rippleDelete.value);
    selectedClipId.value = null;
    persistTracks();
  }

  function setRippleDelete(value: boolean) {
    rippleDelete.value = value;
  }

  function clearTracks() {
    tracks.value.clear();
    selectedTrackId.value = null;
    selectedClipId.value = null;
    recordingTrackId.value = null;
    clearHistory();
  }

  return {
    tracks,
    selectedTrackId,
    recordingTrackId,
    recordingStartTime,
    selectedClipId,
    rippleDelete,
    canSplit,
    canDeleteClip,
    canUndo,
    canRedo,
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
    selectClip,
    splitAtPlayhead,
    deleteSelectedClip,
    setRippleDelete,
    undo,
    redo,
    clearTracks,
  };
});
