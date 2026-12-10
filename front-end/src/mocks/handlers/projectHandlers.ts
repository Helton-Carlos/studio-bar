import { http, HttpResponse } from 'msw';
import type { ApiProject, ProjectPayload } from '@/types/api';
import {
  mockDb,
  projectTracks,
  removeTrack,
  serializeProject,
} from '@mocks/db';
import { failure, isAuthorized, unauthorized } from '@mocks/http';

export const projectHandlers = [
  http.get('/api/projects', ({ request }) => {
    if (!isAuthorized(request)) return unauthorized();
    return HttpResponse.json(
      Array.from(mockDb.projects.values()).map(serializeProject),
    );
  }),

  http.get('/api/projects/:id', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const project = mockDb.projects.get(String(params.id));
    if (!project) return failure(404, 'Project not found');
    return HttpResponse.json(serializeProject(project));
  }),

  http.post('/api/projects', async ({ request }) => {
    if (!isAuthorized(request)) return unauthorized();
    const body = (await request.json()) as Partial<ProjectPayload> & {
      id?: string;
    };

    if (!body.name?.trim()) return failure(422, 'Invalid project');

    const id = body.id ?? `project-${Date.now()}`;
    if (mockDb.projects.has(id)) {
      return failure(409, 'Project id already exists');
    }

    const now = new Date().toISOString();
    const project: ApiProject = {
      id,
      name: body.name.trim(),
      bpm: body.bpm ?? 120,
      duration: body.duration ?? 0,
      createdAt: now,
      updatedAt: now,
      trackIds: [],
    };
    mockDb.projects.set(id, project);
    return HttpResponse.json(serializeProject(project), { status: 201 });
  }),

  http.put('/api/projects/:id', async ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const project = mockDb.projects.get(String(params.id));
    if (!project) return failure(404, 'Project not found');

    const body = (await request.json()) as Partial<ProjectPayload>;
    if (body.name !== undefined && !body.name.trim()) {
      return failure(422, 'Invalid project');
    }

    const updated: ApiProject = {
      ...project,
      name: body.name?.trim() ?? project.name,
      bpm: body.bpm ?? project.bpm,
      duration: body.duration ?? project.duration,
      updatedAt: new Date().toISOString(),
    };
    mockDb.projects.set(project.id, updated);
    return HttpResponse.json(serializeProject(updated));
  }),

  http.delete('/api/projects/:id', ({ request, params }) => {
    if (!isAuthorized(request)) return unauthorized();
    const id = String(params.id);
    if (!mockDb.projects.has(id)) return failure(404, 'Project not found');

    projectTracks(id).forEach((track) => removeTrack(track.id));
    mockDb.projects.delete(id);
    return new HttpResponse(null, { status: 204 });
  }),
];
