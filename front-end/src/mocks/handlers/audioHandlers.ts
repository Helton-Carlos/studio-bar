import { http, HttpResponse } from 'msw';
import { mockDb } from '@mocks/db';
import { failure, isAuthorized, unauthorized } from '@mocks/http';

const ALLOWED_AUDIO = /^audio\/(webm|ogg|mp4|mpeg|wav)/;

export const audioHandlers = [
  http.put('/api/tracks/:id/audio', async ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const track = mockDb.tracks.get(String(params.id));
    if (!track) return failure(404, 'Track not found');

    const contentType = request.headers.get('Content-Type') ?? '';
    if (!ALLOWED_AUDIO.test(contentType)) {
      return failure(415, 'Unsupported audio type');
    }

    const blob = await request.blob();
    if (blob.size === 0) return failure(400, 'Empty audio body');

    mockDb.audio.set(track.id, blob);
    const updated = {
      ...track,
      hasAudio: true,
      audioSize: blob.size,
      audioContentType: contentType.split(';')[0],
    };
    mockDb.tracks.set(track.id, updated);
    return HttpResponse.json(updated);
  }),

  http.get('/api/tracks/:id/audio', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const track = mockDb.tracks.get(String(params.id));
    const blob = track ? mockDb.audio.get(track.id) : undefined;
    if (!track || !blob) return failure(404, 'Audio not found');

    return new HttpResponse(blob, {
      headers: { 'Content-Type': track.audioContentType ?? 'audio/webm' },
    });
  }),

  http.delete('/api/tracks/:id/audio', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const track = mockDb.tracks.get(String(params.id));
    if (!track) return failure(404, 'Track not found');

    mockDb.audio.delete(track.id);
    mockDb.tracks.set(track.id, {
      ...track,
      hasAudio: false,
      audioSize: null,
      audioContentType: null,
    });
    return new HttpResponse(null, { status: 204 });
  }),
];
