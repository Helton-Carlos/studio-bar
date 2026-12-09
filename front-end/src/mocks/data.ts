import type { Project, Track } from '../types/models'

// Generate random color for tracks
export const generateTrackColor = (): string => {
  const colors = [
    '#ef4444', // red
    '#f97316', // orange
    '#f59e0b', // amber
    '#eab308', // yellow
    '#84cc16', // lime
    '#22c55e', // green
    '#10b981', // emerald
    '#14b8a6', // teal
    '#06b6d4', // cyan
    '#0ea5e9', // sky
    '#3b82f6', // blue
    '#6366f1', // indigo
    '#8b5cf6', // violet
    '#a855f7', // purple
    '#d946ef', // fuchsia
    '#ec4899', // pink
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

// Mock projects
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
]

// Mock tracks
export const mockTracks: Map<string, Track> = new Map([
  [
    'track-1',
    {
      id: 'track-1',
      projectId: '1',
      name: 'Vocals',
      color: '#ef4444',
      audioBlob: null,
      audioBuffer: null,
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
      audioBlob: null,
      audioBuffer: null,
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
      audioBlob: null,
      audioBuffer: null,
      volume: 75,
      pan: 15,
      mute: false,
      solo: false,
      order: 0,
      regions: [],
    },
  ],
])
