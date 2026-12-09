import { http, HttpResponse } from 'msw';
import { mockTracks, generateTrackColor } from '@mocks/data';
import type { Track } from '@/types/models';

const tracks = new Map(mockTracks);

export const trackHandlers = [
  http.get('/api/projects/:projectId/tracks', ({ params }) => {
    const { projectId } = params;
    const projectTracks = Array.from(tracks.values()).filter(
      (t) => t.projectId === projectId,
    );

    return HttpResponse.json(projectTracks);
  }),

  http.get('/api/tracks/:id', ({ params }) => {
    const { id } = params;
    const track = tracks.get(id as string);

    if (!track) {
      return new HttpResponse(null, { status: 404 });
    }

    return HttpResponse.json(track);
  }),

  http.post('/api/projects/:projectId/tracks', async ({ params, request }) => {
    const { projectId } = params;
    const body = (await request.json()) as Partial<Track>;

    const newTrack: Track = {
      id: `track-${Date.now()}`,
      projectId: projectId as string,
      name: body.name || 'New Track',
      color: body.color || generateTrackColor(),
      instrument: null,
      effects: [],
      audioBlob: null,
      audioBuffer: null,
      startTime: 0,
      volume: 80,
      pan: 0,
      mute: false,
      solo: false,
      order: body.order || 0,
      regions: [],
    };

    tracks.set(newTrack.id, newTrack);

    return HttpResponse.json(newTrack, { status: 201 });
  }),

  http.put('/api/tracks/:id', async ({ params, request }) => {
    const { id } = params;
    const body = (await request.json()) as Partial<Track>;

    const track = tracks.get(id as string);

    if (!track) {
      return new HttpResponse(null, { status: 404 });
    }

    const updatedTrack = {
      ...track,
      ...body,
    };

    tracks.set(id as string, updatedTrack);

    return HttpResponse.json(updatedTrack);
  }),

  http.delete('/api/tracks/:id', ({ params }) => {
    const { id } = params;

    if (!tracks.has(id as string)) {
      return new HttpResponse(null, { status: 404 });
    }

    tracks.delete(id as string);

    return new HttpResponse(null, { status: 204 });
  }),
];
