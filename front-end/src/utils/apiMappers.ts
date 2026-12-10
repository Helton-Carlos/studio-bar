import type {
  ApiProject,
  ApiTrack,
  ProjectPayload,
  TrackPayload,
} from '@/types/api';
import type { Project, StoredTrack } from '@/types/models';

const MIN_BPM = 60;
const MAX_BPM = 240;
const MAX_NAME_LENGTH = 120;
const MAX_ORDER = 1000;
const DEFAULT_TRACK_COLOR = '#3b82f6';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(finiteOr(value, min))));
}

function cleanName(name: string, fallback: string): string {
  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH).trim();
  return trimmed || fallback;
}

export function toProject(dto: ApiProject): Project {
  return {
    id: dto.id,
    name: dto.name,
    bpm: dto.bpm,
    duration: dto.duration,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
    trackIds: [...dto.trackIds],
  };
}

export function toProjectPayload(project: Project): ProjectPayload {
  return {
    name: cleanName(project.name, 'Projeto'),
    bpm: clampInt(project.bpm, MIN_BPM, MAX_BPM),
    duration: Math.max(0, finiteOr(project.duration, 0)),
  };
}

export function toStoredTrack(dto: ApiTrack): StoredTrack {
  return {
    id: dto.id,
    projectId: dto.projectId,
    name: dto.name,
    color: dto.color,
    instrument: dto.instrument,
    effects: dto.effects.map((effect) => ({ ...effect })),
    clips: dto.clips.map((clip) => ({ ...clip })),
    volume: dto.volume,
    pan: dto.pan,
    mute: dto.mute,
    solo: dto.solo,
    order: dto.order,
    regions: [],
  };
}

export function toTrackPayload(track: StoredTrack): TrackPayload {
  return {
    name: cleanName(track.name, 'Faixa'),
    color: HEX_COLOR.test(track.color) ? track.color : DEFAULT_TRACK_COLOR,
    instrument: track.instrument,
    effects: track.effects.map((effect) => ({
      id: effect.id,
      enabled: effect.enabled,
      amount: clampInt(effect.amount, 0, 100),
    })),
    clips: track.clips
      .filter(
        (clip) =>
          clip.sourceStart >= 0 &&
          clip.start >= 0 &&
          clip.sourceEnd > clip.sourceStart,
      )
      .map((clip) => ({ ...clip })),
    volume: clampInt(track.volume, 0, 100),
    pan: clampInt(track.pan, -100, 100),
    mute: track.mute,
    solo: track.solo,
    order: clampInt(track.order, 0, MAX_ORDER),
  };
}
