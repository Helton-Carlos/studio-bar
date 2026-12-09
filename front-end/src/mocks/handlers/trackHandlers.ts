import { http, HttpResponse } from 'msw'
import { mockTracks, generateTrackColor } from '../data'
import type { Track } from '../../types/models'

let tracks = new Map(mockTracks)

export const trackHandlers = [
  // Get tracks for a project
  http.get('/api/projects/:projectId/tracks', ({ params }) => {
    const { projectId } = params
    const projectTracks = Array.from(tracks.values()).filter(
      (t) => t.projectId === projectId
    )

    return HttpResponse.json(projectTracks)
  }),

  // Get single track
  http.get('/api/tracks/:id', ({ params }) => {
    const { id } = params
    const track = tracks.get(id as string)

    if (!track) {
      return new HttpResponse(null, { status: 404 })
    }

    return HttpResponse.json(track)
  }),

  // Create track
  http.post('/api/projects/:projectId/tracks', async ({ params, request }) => {
    const { projectId } = params
    const body = (await request.json()) as Partial<Track>

    const newTrack: Track = {
      id: `track-${Date.now()}`,
      projectId: projectId as string,
      name: body.name || 'New Track',
      color: body.color || generateTrackColor(),
      audioBlob: null,
      audioBuffer: null,
      volume: 80,
      pan: 0,
      mute: false,
      solo: false,
      order: body.order || 0,
      regions: [],
    }

    tracks.set(newTrack.id, newTrack)

    return HttpResponse.json(newTrack, { status: 201 })
  }),

  // Update track
  http.put('/api/tracks/:id', async ({ params, request }) => {
    const { id } = params
    const body = (await request.json()) as Partial<Track>

    const track = tracks.get(id as string)

    if (!track) {
      return new HttpResponse(null, { status: 404 })
    }

    const updatedTrack = {
      ...track,
      ...body,
    }

    tracks.set(id as string, updatedTrack)

    return HttpResponse.json(updatedTrack)
  }),

  // Delete track
  http.delete('/api/tracks/:id', ({ params }) => {
    const { id } = params

    if (!tracks.has(id as string)) {
      return new HttpResponse(null, { status: 404 })
    }

    tracks.delete(id as string)

    return new HttpResponse(null, { status: 204 })
  }),
]
