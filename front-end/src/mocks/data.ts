import type { Project, Track } from '@/types/models';

export const generateTrackColor = (): string => {
  const colors = [
    '#f97316',
    '#f59e0b',
    '#eab308',
    '#84cc16',
    '#22c55e',
    '#10b981',
    '#14b8a6',
    '#06b6d4',
    '#0ea5e9',
    '#3b82f6',
    '#6366f1',
    '#8b5cf6',
    '#a855f7',
    '#d946ef',
    '#ec4899',
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const mockProjects: Project[] = [
  {
    id: '1',
    name: 'My First Song',
    bpm: 120,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    duration: 180,
    trackIds: ['track-1', 'track-2'],
  },
  {
    id: '2',
    name: 'Demo Recording',
    bpm: 95,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-12'),
    duration: 240,
    trackIds: ['track-3'],
  },
];

export const mockTracks: Map<string, Track> = new Map([
  [
    'track-1',
    {
      id: 'track-1',
      projectId: '1',
      name: 'Vocals',
      color: '#ef4444',
      instrument: null,
      effects: [],
      audioBlob: null,
      audioBuffer: null,
      startTime: 0,
      volume: 80,
      pan: 0,
      mute: false,
      solo: false,
      order: 0,
      regions: [],
    },
  ],
  [
    'track-2',
    {
      id: 'track-2',
      projectId: '1',
      name: 'Guitar',
      color: '#3b82f6',
      instrument: null,
      effects: [],
      audioBlob: null,
      audioBuffer: null,
      startTime: 0,
      volume: 70,
      pan: -20,
      mute: false,
      solo: false,
      order: 1,
      regions: [],
    },
  ],
  [
    'track-3',
    {
      id: 'track-3',
      projectId: '2',
      name: 'Piano',
      color: '#8b5cf6',
      instrument: null,
      effects: [],
      audioBlob: null,
      audioBuffer: null,
      startTime: 0,
      volume: 75,
      pan: 15,
      mute: false,
      solo: false,
      order: 0,
      regions: [],
    },
  ],
]);
