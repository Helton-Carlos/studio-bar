import { AUDIO_FALLBACK_TYPE, AUDIO_TIMEOUT_MS } from '@/constants/api';
import type { ApiProject, ApiTrack } from '@/types/api';
import type { StoredTrack } from '@/types/models';
import { ApiError, apiService } from '@services/ApiService';
import { storageService } from '@services/StorageService';
import {
  toProject,
  toProjectPayload,
  toStoredTrack,
  toTrackPayload,
} from '@/utils/apiMappers';

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

class SyncService {
  listRemoteProjects(): Promise<ApiProject[]> {
    return apiService.get<ApiProject[]>('/api/projects');
  }

  async pushProject(projectId: string): Promise<void> {
    const project = await storageService.loadProjectMetadata(projectId);
    if (!project) return;

    const payload = toProjectPayload(project);
    try {
      await apiService.put<ApiProject>(`/api/projects/${projectId}`, {
        json: payload,
      });
    } catch (error) {
      if (!isNotFound(error)) throw error;
      await apiService.post<ApiProject>('/api/projects', {
        json: { id: projectId, ...payload },
      });
    }

    const remoteTracks = await apiService.get<ApiTrack[]>(
      `/api/projects/${projectId}/tracks`,
    );
    const remoteById = new Map(remoteTracks.map((track) => [track.id, track]));
    const localTracks = await storageService.loadProjectTracks(projectId);

    for (const track of localTracks) {
      const body = toTrackPayload(track);
      if (remoteById.has(track.id)) {
        await apiService.put<ApiTrack>(`/api/tracks/${track.id}`, {
          json: body,
        });
      } else {
        const created = await apiService.post<ApiTrack>(
          `/api/projects/${projectId}/tracks`,
          { json: { id: track.id, ...body } },
        );
        remoteById.set(track.id, created);
      }
    }

    for (const track of localTracks) {
      await this.pushAudio(track, remoteById.get(track.id));
    }
  }

  private async pushAudio(
    track: StoredTrack,
    remote: ApiTrack | undefined,
  ): Promise<void> {
    const blob = await storageService.loadTrackAudio(track.id);
    if (!blob) return;
    if (remote?.hasAudio && remote.audioSize === blob.size) return;

    await apiService.put<ApiTrack>(`/api/tracks/${track.id}/audio`, {
      blob,
      contentType: blob.type || AUDIO_FALLBACK_TYPE,
      timeoutMs: AUDIO_TIMEOUT_MS,
    });
  }

  async deleteProject(projectId: string): Promise<void> {
    try {
      await apiService.delete(`/api/projects/${projectId}`);
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
  }

  async deleteTrack(trackId: string): Promise<void> {
    try {
      await apiService.delete(`/api/tracks/${trackId}`);
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
  }

  async pullProject(
    remote: ApiProject,
    canApply: () => boolean,
  ): Promise<boolean> {
    const remoteTracks = await apiService.get<ApiTrack[]>(
      `/api/projects/${remote.id}/tracks`,
    );

    const downloads = new Map<string, Blob>();
    for (const track of remoteTracks) {
      if (!track.hasAudio) continue;
      const local = await storageService.loadTrackAudio(track.id);
      if (local && local.size === track.audioSize) continue;

      const blob = await apiService.get<Blob>(
        `/api/tracks/${track.id}/audio`,
        { responseType: 'blob', timeoutMs: AUDIO_TIMEOUT_MS },
      );
      downloads.set(track.id, blob);
    }

    if (!canApply()) return false;

    const previous = await storageService.loadProjectTracks(remote.id);
    const remoteIds = new Set(remoteTracks.map((track) => track.id));

    for (const track of previous) {
      if (!remoteIds.has(track.id)) {
        await storageService.deleteTrackAudio(track.id);
      }
    }
    for (const track of remoteTracks) {
      const blob = downloads.get(track.id);
      if (blob) await storageService.saveTrackAudio(track.id, blob);
      else if (!track.hasAudio) await storageService.deleteTrackAudio(track.id);
    }

    await storageService.saveProjectTracks(
      remote.id,
      remoteTracks.map(toStoredTrack),
    );
    await storageService.saveProjectMetadata(toProject(remote));
    return true;
  }
}

export const syncService = new SyncService();
