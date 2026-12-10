import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Project } from '@/types/models';
import { storageService } from '@services/StorageService';
import { useSyncStore } from '@stores/syncStore';

export const useProjectStore = defineStore('project', () => {
  const projects = ref<Project[]>([]);
  const currentProject = ref<Project | null>(null);
  const loading = ref<boolean>(false);

  const sortedProjects = computed(() => {
    return [...projects.value].sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
    );
  });

  async function loadProjects(silent = false) {
    if (!silent) loading.value = true;
    try {
      projects.value = await storageService.loadAllProjectsMetadata();
    } catch (error) {
      console.error('Failed to load projects:', error);
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function createProject(name: string, bpm: number) {
    const newProject: Project = {
      id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      name,
      bpm,
      createdAt: new Date(),
      updatedAt: new Date(),
      duration: 0,
      trackIds: [],
    };

    await storageService.saveProjectMetadata(newProject);
    projects.value.push(newProject);
    useSyncStore().enqueuePush(newProject.id);

    return newProject;
  }

  async function openProject(id: string) {
    loading.value = true;
    try {
      const project = await storageService.loadProjectMetadata(id);
      if (project) {
        currentProject.value = project;
      }
    } catch (error) {
      console.error('Failed to open project:', error);
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function deleteProject(id: string) {
    await storageService.deleteProjectTracks(id);
    await storageService.deleteProjectMetadata(id);
    useSyncStore().enqueueDeleteProject(id);
    projects.value = projects.value.filter((p) => p.id !== id);

    if (currentProject.value?.id === id) {
      currentProject.value = null;
    }
  }

  async function renameProject(id: string, name: string) {
    const project = projects.value.find((p) => p.id === id);
    if (project) {
      project.name = name;
      project.updatedAt = new Date();
      await storageService.saveProjectMetadata(project);
      useSyncStore().enqueuePush(id);

      if (currentProject.value?.id === id) {
        currentProject.value = { ...project };
      }
    }
  }

  async function saveCurrentProject() {
    if (currentProject.value) {
      currentProject.value.updatedAt = new Date();
      await storageService.saveProjectMetadata(currentProject.value);
      useSyncStore().enqueuePush(currentProject.value.id);

      const index = projects.value.findIndex(
        (p) => p.id === currentProject.value!.id,
      );
      if (index !== -1) {
        projects.value[index] = { ...currentProject.value };
      }
    }
  }

  function updateProjectDuration(duration: number) {
    if (currentProject.value) {
      currentProject.value.duration = duration;
    }
  }

  function addTrackToProject(trackId: string) {
    if (
      currentProject.value &&
      !currentProject.value.trackIds.includes(trackId)
    ) {
      currentProject.value.trackIds.push(trackId);
    }
  }

  function removeTrackFromProject(trackId: string) {
    if (currentProject.value) {
      currentProject.value.trackIds = currentProject.value.trackIds.filter(
        (id) => id !== trackId,
      );
    }
  }

  return {
    projects,
    currentProject,
    loading,
    sortedProjects,
    loadProjects,
    createProject,
    openProject,
    deleteProject,
    renameProject,
    saveCurrentProject,
    updateProjectDuration,
    addTrackToProject,
    removeTrackFromProject,
  };
});
