import type { DBSchema } from 'idb';

export interface AudioRecord {
  key: string;
  blob: Blob;
  createdAt: Date;
}

export interface StudioDB extends DBSchema {
  audio: {
    key: string;
    value: AudioRecord;
  };
}

export interface StorageUsage {
  usage: number;
  quota: number;
  percent: number;
}
