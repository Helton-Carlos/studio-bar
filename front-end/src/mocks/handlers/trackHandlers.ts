import { http, HttpResponse } from 'msw';
import type { ApiTrack, TrackPayload } from '@/types/api';
import { MAX_TRACKS } from '@/constants/timeline';
import { mockDb, projectTracks, removeTrack } from '@mocks/db';
import { generateTrackColor } from '@mocks/data';
import { failure, isAuthorized, unauthorized } from '@mocks/http';

type TrackBody = Partial<TrackPayload> & { id?: string };

export const trackHandlers = [
  http.get('/api/projects/:projectId/tracks', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const projectId = String(params.projectId);
    if (!mockDb.projects.has(projectId)) {
      return failure(404, 'Project not found');
    }
    return HttpResponse.json(projectTracks(projectId));
  }),

  http.get('/api/tracks/:id', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const track = mockDb.tracks.get(String(params.id));
    if (!track) return failure(404, 'Track not found');
    return HttpResponse.json(track);
  }),

  http.post('/api/projects/:projectId/tracks', async ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const projectId = String(params.projectId);
    if (!mockDb.projects.has(projectId)) {
      return failure(404, 'Project not found');
    }
    if (projectTracks(projectId).length >= MAX_TRACKS) {
      return failure(409, `A project supports at most ${MAX_TRACKS} tracks`);
    }

    const body = (await request.json()) as TrackBody;
    const id = body.id ?? `track-${Date.now()}`;
    if (mockDb.tracks.has(id)) {
      return failure(409, 'Track id already exists');
    }

    const track: ApiTrack = {
      id,
      projectId,
      name: body.name?.trim() || 'New Track',
      color: body.color ?? generateTrackColor(),
      instrument: body.instrument ?? null,
      effects: body.effects ?? [],
      clips: body.clips ?? [],
      volume: body.volume ?? 80,
      pan: body.pan ?? 0,
      mute: body.mute ?? false,
      solo: body.solo ?? false,
      order: body.order ?? 0,
      hasAudio: false,
      audioSize: null,
      audioContentType: null,
    };
    mockDb.tracks.set(id, track);
    return HttpResponse.json(track, { status: 201 });
  }),

  http.put('/api/tracks/:id', async ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const track = mockDb.tracks.get(String(params.id));
    if (!track) return failure(404, 'Track not found');

    const body = (await request.json()) as TrackBody;
    const changes = { ...body };
    delete changes.id;
    const updated: ApiTrack = { ...track, ...changes };
    mockDb.tracks.set(track.id, updated);
    return HttpResponse.json(updated);
  }),

  http.delete('/api/tracks/:id', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const id = String(params.id);
    if (!mockDb.tracks.has(id)) return failure(404, 'Track not found');

    removeTrack(id);
    return new HttpResponse(null, { status: 204 });
  }),
];
