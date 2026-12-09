<template>
  <div class="min-h-screen bg-base-100 p-8.5">
    <div class="max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-8.5">
        <div>
          <h1 class="mb-2.5 flex items-center gap-3 text-4xl font-bold">
            <AudioLines class="size-9 text-primary" />
            Studio de Gravação
          </h1>
          <p class="text-base-content/60">
            Grave seu próprio CD de forma caseira
          </p>
        </div>
        <button
          class="btn btn-primary gap-2"
          @click="showNewProjectModal = true"
        >
          <Plus class="size-5" />
          Novo Projeto
        </button>
      </div>

      <div v-if="loading" class="flex justify-center py-12.5">
        <span class="loading loading-spinner loading-lg text-primary"></span>
      </div>

      <div v-else-if="sortedProjects.length === 0" class="text-center py-12.5">
        <p class="text-base-content/60 mb-4.5">Nenhum projeto encontrado</p>
        <button
          class="btn btn-outline gap-2"
          @click="showNewProjectModal = true"
        >
          <Plus class="size-5" />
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
            <ul class="space-y-2 text-sm text-base-content/60">
              <li class="flex items-center gap-2">
                <Gauge class="size-4" />
                BPM: {{ project.bpm }}
              </li>
              <li class="flex items-center gap-2">
                <Layers class="size-4" />
                Faixas: {{ project.trackIds.length }}
              </li>
              <li class="flex items-center gap-2">
                <Clock class="size-4" />
                Duração: {{ formatDuration(project.duration) }}
              </li>
              <li class="flex items-center gap-2">
                <Calendar class="size-4" />
                Atualizado: {{ formatDate(project.updatedAt) }}
              </li>
            </ul>
            <div class="card-actions justify-end mt-2.5">
              <button
                class="btn btn-sm btn-ghost gap-1.5"
                @click.stop="renameProject(project)"
              >
                <Pencil class="size-4" />
                Renomear
              </button>
              <button
                class="btn btn-sm btn-error gap-1.5"
                @click.stop="deleteProject(project.id)"
              >
                <Trash2 class="size-4" />
                Excluir
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showNewProjectModal" class="modal modal-open">
      <div class="modal-box">
        <h2 class="text-2xl font-bold mb-4.5">Novo Projeto</h2>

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
          <button class="btn gap-1.5" @click="showNewProjectModal = false">
            <X class="size-4" />
            Cancelar
          </button>
          <button class="btn btn-primary gap-1.5" @click="createNewProject">
            <Check class="size-4" />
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
import {
  AudioLines,
  Calendar,
  Check,
  Clock,
  Gauge,
  Layers,
  Pencil,
  Plus,
  Trash2,
  X,
} from '@lucide/vue';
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
