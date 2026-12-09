import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Project, StoredTrack } from '@/types/models';

interface StudioDB extends DBSchema {
  audio: {
    key: string;
    value: {
      key: string;
      blob: Blob;
      createdAt: Date;
    };
  };
}

class StorageService {
  private dbName = 'StudioDB';
  private dbVersion = 1;
  private db: IDBPDatabase<StudioDB> | null = null;

  async init(): Promise<void> {
    this.db = await openDB<StudioDB>(this.dbName, this.dbVersion, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('audio')) {
          db.createObjectStore('audio', { keyPath: 'key' });
        }
      },
    });
  }

  async saveProjectMetadata(project: Project): Promise<void> {
    const projects = await this.loadAllProjectsMetadata();
    const index = projects.findIndex((p) => p.id === project.id);

    if (index !== -1) {
      projects[index] = project;
    } else {
      projects.push(project);
    }

    localStorage.setItem('studio-projects', JSON.stringify(projects));
  }

  async loadProjectMetadata(id: string): Promise<Project | null> {
    const projects = await this.loadAllProjectsMetadata();
    const project = projects.find((p) => p.id === id);

    if (!project) return null;

    return {
      ...project,
      createdAt: new Date(project.createdAt),
      updatedAt: new Date(project.updatedAt),
    };
  }

  async loadAllProjectsMetadata(): Promise<Project[]> {
    const data = localStorage.getItem('studio-projects');
    if (!data) return [];

    try {
      const projects = JSON.parse(data) as Project[];
      return projects.map((p) => ({
        ...p,
        createdAt: new Date(p.createdAt),
        updatedAt: new Date(p.updatedAt),
      }));
    } catch (error) {
      console.error('Failed to parse projects:', error);
      return [];
    }
  }

  async deleteProjectMetadata(id: string): Promise<void> {
    const projects = await this.loadAllProjectsMetadata();
    const filtered = projects.filter((p) => p.id !== id);
    localStorage.setItem('studio-projects', JSON.stringify(filtered));
  }

  async saveTrackAudio(trackId: string, blob: Blob): Promise<void> {
    if (!this.db) await this.init();

    await this.db!.put('audio', {
      key: trackId,
      blob,
      createdAt: new Date(),
    });
  }

  async loadTrackAudio(trackId: string): Promise<Blob | null> {
    if (!this.db) await this.init();

    const record = await this.db!.get('audio', trackId);
    return record?.blob || null;
  }

  async deleteTrackAudio(trackId: string): Promise<void> {
    if (!this.db) await this.init();

    await this.db!.delete('audio', trackId);
  }

  async saveProjectTracks(
    projectId: string,
    tracks: StoredTrack[],
  ): Promise<void> {
    localStorage.setItem(`studio-tracks-${projectId}`, JSON.stringify(tracks));
  }

  async loadProjectTracks(projectId: string): Promise<StoredTrack[]> {
    const data = localStorage.getItem(`studio-tracks-${projectId}`);
    if (!data) return [];

    try {
      return JSON.parse(data) as StoredTrack[];
    } catch (error) {
      console.error('Failed to parse tracks:', error);
      return [];
    }
  }

  async deleteProjectTracks(projectId: string): Promise<void> {
    const tracks = await this.loadProjectTracks(projectId);
    await Promise.all(tracks.map((track) => this.deleteTrackAudio(track.id)));
    localStorage.removeItem(`studio-tracks-${projectId}`);
  }

  async clearAll(): Promise<void> {
    localStorage.clear();

    if (!this.db) await this.init();

    const tx = this.db!.transaction('audio', 'readwrite');
    await tx.objectStore('audio').clear();
    await tx.done;
  }

  async getStorageEstimate(): Promise<{
    usage: number;
    quota: number;
    percent: number;
  }> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const quota = estimate.quota || 0;
      const percent = quota > 0 ? (usage / quota) * 100 : 0;

      return { usage, quota, percent };
    }

    return { usage: 0, quota: 0, percent: 0 };
  }
}

export const storageService = new StorageService();
