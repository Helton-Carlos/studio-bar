<template>
  <div class="min-h-screen bg-background p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1 class="text-4xl font-bold text-text-primary mb-2">
            🎵 Studio de Gravação
          </h1>
          <p class="text-text-secondary">
            Grave seu próprio CD de forma caseira
          </p>
        </div>
        <button @click="showNewProjectModal = true" class="btn-primary">
          + Novo Projeto
        </button>
      </div>

      <!-- Projects Grid -->
      <div v-if="loading" class="text-center py-12">
        <div class="text-text-secondary">Carregando projetos...</div>
      </div>

      <div v-else-if="sortedProjects.length === 0" class="text-center py-12">
        <div class="text-text-secondary mb-4">Nenhum projeto encontrado</div>
        <button @click="showNewProjectModal = true" class="btn-secondary">
          Criar seu primeiro projeto
        </button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="project in sortedProjects"
          :key="project.id"
          class="card hover:bg-surface-elevated transition-colors cursor-pointer"
          @click="openProject(project.id)"
        >
          <h3 class="text-xl font-semibold text-text-primary mb-2">
            {{ project.name }}
          </h3>
          <div class="text-sm text-text-secondary space-y-1">
            <p>BPM: {{ project.bpm }}</p>
            <p>Faixas: {{ project.trackIds.length }}</p>
            <p>Duração: {{ formatDuration(project.duration) }}</p>
            <p>Atualizado: {{ formatDate(project.updatedAt) }}</p>
          </div>

          <div class="flex gap-2 mt-4">
            <button
              @click.stop="renameProject(project)"
              class="btn-secondary text-sm"
            >
              Renomear
            </button>
            <button
              @click.stop="deleteProject(project.id)"
              class="btn-danger text-sm"
            >
              Excluir
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- New Project Modal -->
    <div
      v-if="showNewProjectModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showNewProjectModal = false"
    >
      <div class="card max-w-md w-full mx-4">
        <h2 class="text-2xl font-bold text-text-primary mb-4">Novo Projeto</h2>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">
              Nome do Projeto
            </label>
            <input
              v-model="newProjectName"
              type="text"
              class="input-field w-full"
              placeholder="Minha Música"
              @keyup.enter="createNewProject"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">
              BPM (Batidas por Minuto)
            </label>
            <input
              v-model.number="newProjectBpm"
              type="number"
              min="60"
              max="240"
              class="input-field w-full"
              placeholder="120"
            />
          </div>

          <div class="flex gap-2 justify-end">
            <button @click="showNewProjectModal = false" class="btn-secondary">
              Cancelar
            </button>
            <button @click="createNewProject" class="btn-primary">Criar</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useProjectStore } from '../stores/projectStore';
import { storeToRefs } from 'pinia';

const projectStore = useProjectStore();
const { sortedProjects, loading } = storeToRefs(projectStore);

const showNewProjectModal = ref(false);
const newProjectName = ref('');
const newProjectBpm = ref(120);

onMounted(async () => {
  await projectStore.loadProjects();
});

async function createNewProject() {
  if (!newProjectName.value.trim()) {
    alert('Por favor, insira um nome para o projeto');
    return;
  }

  await projectStore.createProject(newProjectName.value, newProjectBpm.value);
  showNewProjectModal.value = false;
  newProjectName.value = '';
  newProjectBpm.value = 120;
}

async function openProject(id: string) {
  await projectStore.openProject(id);
  // TODO: Navigate to Studio view
  console.log('Opening project:', id);
}

function renameProject(project: any) {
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
