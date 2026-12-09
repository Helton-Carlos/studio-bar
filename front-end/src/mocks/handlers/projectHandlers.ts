import { http, HttpResponse } from 'msw';
import { mockProjects } from '../data';
import type { Project } from '../../types/models';

let projects = [...mockProjects];

export const projectHandlers = [
  // Get all projects
  http.get('/api/projects', () => {
    return HttpResponse.json(projects);
  }),

  // Get single project
  http.get('/api/projects/:id', ({ params }) => {
    const { id } = params;
    const project = projects.find((p) => p.id === id);

    if (!project) {
      return new HttpResponse(null, { status: 404 });
    }

    return HttpResponse.json(project);
  }),

  // Create project
  http.post('/api/projects', async ({ request }) => {
    const body = (await request.json()) as { name: string; bpm: number };

    const newProject: Project = {
      id: `project-${Date.now()}`,
      name: body.name,
      bpm: body.bpm,
      createdAt: new Date(),
      updatedAt: new Date(),
      duration: 0,
      trackIds: [],
    };

    projects.push(newProject);

    return HttpResponse.json(newProject, { status: 201 });
  }),

  // Update project
  http.put('/api/projects/:id', async ({ params, request }) => {
    const { id } = params;
    const body = (await request.json()) as Partial<Project>;

    const index = projects.findIndex((p) => p.id === id);

    if (index === -1) {
      return new HttpResponse(null, { status: 404 });
    }

    projects[index] = {
      ...projects[index],
      ...body,
      updatedAt: new Date(),
    };

    return HttpResponse.json(projects[index]);
  }),

  // Delete project
  http.delete('/api/projects/:id', ({ params }) => {
    const { id } = params;
    const index = projects.findIndex((p) => p.id === id);

    if (index === -1) {
      return new HttpResponse(null, { status: 404 });
    }

    projects.splice(index, 1);

    return new HttpResponse(null, { status: 204 });
  }),
];
