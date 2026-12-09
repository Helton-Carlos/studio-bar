<template>
  <div class="min-h-screen bg-base-100 p-8">
    <div class="max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1 class="text-4xl font-bold mb-2">🎵 Studio de Gravação</h1>
          <p class="text-base-content/60">
            Grave seu próprio CD de forma caseira
          </p>
        </div>
        <button class="btn btn-primary" @click="showNewProjectModal = true">
          + Novo Projeto
        </button>
      </div>

      <div v-if="loading" class="flex justify-center py-12">
        <span class="loading loading-spinner loading-lg text-primary"></span>
      </div>

      <div v-else-if="sortedProjects.length === 0" class="text-center py-12">
        <p class="text-base-content/60 mb-4">Nenhum projeto encontrado</p>
        <button class="btn btn-outline" @click="showNewProjectModal = true">
          Criar seu primeiro projeto
        </button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="project in sortedProjects"
          :key="project.id"
          class="card bg-base-200 hover:bg-base-300 transition-colors cursor-pointer"
          @click="openProject(project.id)"
        >
          <div class="card-body">
            <h3 class="card-title">{{ project.name }}</h3>
            <div class="text-sm text-base-content/60 space-y-1">
              <p>BPM: {{ project.bpm }}</p>
              <p>Faixas: {{ project.trackIds.length }}</p>
              <p>Duração: {{ formatDuration(project.duration) }}</p>
              <p>Atualizado: {{ formatDate(project.updatedAt) }}</p>
            </div>
            <div class="card-actions justify-end mt-2">
              <button
                class="btn btn-sm btn-ghost"
                @click.stop="renameProject(project)"
              >
                Renomear
              </button>
              <button
                class="btn btn-sm btn-error"
                @click.stop="deleteProject(project.id)"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showNewProjectModal" class="modal modal-open">
      <div class="modal-box">
        <h2 class="text-2xl font-bold mb-4">Novo Projeto</h2>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Nome do Projeto</legend>
          <input
            v-model="newProjectName"
            type="text"
            class="input w-full"
            placeholder="Minha Música"
            @keyup.enter="createNewProject"
          />
        </fieldset>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">BPM (Batidas por Minuto)</legend>
          <input
            v-model.number="newProjectBpm"
            type="number"
            min="60"
            max="240"
            class="input w-full"
            placeholder="120"
          />
        </fieldset>

        <div class="modal-action">
          <button class="btn" @click="showNewProjectModal = false">
            Cancelar
          </button>
          <button class="btn btn-primary" @click="createNewProject">
            Criar
          </button>
        </div>
      </div>
      <div class="modal-backdrop" @click="showNewProjectModal = false"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useProjectStore } from '@stores/projectStore';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import type { Project } from '@/types/models';

const router = useRouter();
const projectStore = useProjectStore();
const { sortedProjects, loading } = storeToRefs(projectStore);

const showNewProjectModal = ref<boolean>(false);
const newProjectName = ref<string>('');
const newProjectBpm = ref<number>(120);

onMounted(async () => {
  await projectStore.loadProjects();
});

async function createNewProject() {
  if (!newProjectName.value.trim()) {
    alert('Por favor, insira um nome para o projeto');
    return;
  }

  const project = await projectStore.createProject(
    newProjectName.value.trim(),
    newProjectBpm.value,
  );
  showNewProjectModal.value = false;
  newProjectName.value = '';
  newProjectBpm.value = 120;
  openProject(project.id);
}

function openProject(id: string) {
  router.push({ name: 'studio', params: { id } });
}

function renameProject(project: Project) {
  const newName = prompt('Novo nome:', project.name);
  if (newName && newName.trim()) {
    projectStore.renameProject(project.id, newName.trim());
  }
}

async function deleteProject(id: string) {
  if (confirm('Tem certeza que deseja excluir este projeto?')) {
    await projectStore.deleteProject(id);
  }
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
</script>
