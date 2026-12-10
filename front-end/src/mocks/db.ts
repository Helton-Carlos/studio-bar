import type { ApiProject, ApiTrack, ApiUser } from '@/types/api';
import { mockProjects, mockTracks } from '@mocks/data';

export interface MockAccount {
  user: ApiUser;
  password: string;
}

const projects = new Map<string, ApiProject>(
  mockProjects.map((project) => [
    project.id,
    {
      id: project.id,
      name: project.name,
      bpm: project.bpm,
      duration: project.duration,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      trackIds: [],
    },
  ]),
);

const tracks = new Map<string, ApiTrack>(
  Array.from(mockTracks.values()).map((track) => [
    track.id,
    {
      id: track.id,
      projectId: track.projectId,
      name: track.name,
      color: track.color,
      instrument: track.instrument,
      effects: track.effects,
      clips: track.clips,
      volume: track.volume,
      pan: track.pan,
      mute: track.mute,
      solo: track.solo,
      order: track.order,
      hasAudio: false,
      audioSize: null,
      audioContentType: null,
    },
  ]),
);

export const mockDb = {
  accounts: new Map<string, MockAccount>(),
  projects,
  tracks,
  audio: new Map<string, Blob>(),
};

export function projectTracks(projectId: string): ApiTrack[] {
  return Array.from(tracks.values())
    .filter((track) => track.projectId === projectId)
    .sort((a, b) => a.order - b.order);
}

export function serializeProject(project: ApiProject): ApiProject {
  return {
    ...project,
    trackIds: projectTracks(project.id).map((track) => track.id),
  };
}

export function removeTrack(trackId: string) {
  tracks.delete(trackId);
  mockDb.audio.delete(trackId);
}
