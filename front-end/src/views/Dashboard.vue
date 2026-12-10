<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useProjectStore } from '@stores/projectStore';
import { useDialogStore } from '@stores/dialogStore';
import { usePwaStore } from '@stores/pwaStore';
import { useSyncStore } from '@stores/syncStore';
import AccountBar from '@/components/account/AccountBar.vue';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import {
  AudioLines,
  Calendar,
  Check,
  Clock,
  Download,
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
const dialogStore = useDialogStore();
const pwaStore = usePwaStore();
const syncStore = useSyncStore();
const { sortedProjects, loading } = storeToRefs(projectStore);
const { revision } = storeToRefs(syncStore);

const showNewProjectModal = ref<boolean>(false);
const newProjectName = ref<string>('');
const newProjectBpm = ref<number>(120);
const nameError = ref<string>('');

onMounted(async () => {
  await projectStore.loadProjects();
  void syncStore.sync();
});

watch(revision, () => projectStore.loadProjects(true));

async function createNewProject() {
  if (!newProjectName.value.trim()) {
    nameError.value = 'Informe um nome para o projeto.';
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

async function renameProject(project: Project) {
  const newName = await dialogStore.prompt({
    title: 'Renomear projeto',
    inputLabel: 'Novo nome',
    inputValue: project.name,
    confirmLabel: 'Salvar',
  });

  if (newName) {
    await projectStore.renameProject(project.id, newName);
  }
}

async function deleteProject(project: Project) {
  const shouldDelete = await dialogStore.confirm({
    title: 'Excluir projeto',
    message: `Tem certeza que deseja excluir "${project.name}"? As faixas e gravações dele serão apagadas e não podem ser recuperadas.`,
    tone: 'error',
    confirmLabel: 'Excluir',
  });

  if (shouldDelete) {
    await projectStore.deleteProject(project.id);
  }
}

function closeNewProjectModal() {
  showNewProjectModal.value = false;
  nameError.value = '';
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

<template>
  <div class="min-h-screen bg-base-100 p-8.5">
    <div class="max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-8.5">
        <div>
          <h1 class="mb-2.5 flex items-center gap-3 text-4xl font-bold">
            <AudioLines class="size-10 text-primary" />
            Studio de Gravação
          </h1>
          <p class="text-base-content/60">
            Grave seu próprio CD de forma caseira
          </p>
        </div>
        <div class="flex items-center gap-3">
          <AccountBar />
          <button
            v-if="pwaStore.canInstall"
            class="btn btn-outline gap-2"
            @click="pwaStore.install()"
          >
            <Download class="size-6" />
            Instalar app
          </button>
          <button
            class="btn btn-primary gap-2"
            @click="showNewProjectModal = true"
          >
            <Plus class="size-6" />
            Novo Projeto
          </button>
        </div>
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
          <Plus class="size-6" />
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
                <Gauge class="size-5" />
                BPM: {{ project.bpm }}
              </li>
              <li class="flex items-center gap-2">
                <Layers class="size-5" />
                Faixas: {{ project.trackIds.length }}
              </li>
              <li class="flex items-center gap-2">
                <Clock class="size-5" />
                Duração: {{ formatDuration(project.duration) }}
              </li>
              <li class="flex items-center gap-2">
                <Calendar class="size-5" />
                Atualizado: {{ formatDate(project.updatedAt) }}
              </li>
            </ul>
            <div class="card-actions justify-end mt-2.5">
              <button
                class="btn btn-sm btn-ghost gap-1.5"
                @click.stop="renameProject(project)"
              >
                <Pencil class="size-5" />
                Renomear
              </button>
              <button
                class="btn btn-sm btn-error gap-1.5"
                @click.stop="deleteProject(project)"
              >
                <Trash2 class="size-5" />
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
            :class="{ 'input-error': nameError }"
            placeholder="Minha Música"
            @input="nameError = ''"
            @keyup.enter="createNewProject"
          />
          <p v-if="nameError" class="text-sm text-error">{{ nameError }}</p>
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
          <button class="btn gap-1.5" @click="closeNewProjectModal">
            <X class="size-5" />
            Cancelar
          </button>
          <button class="btn btn-primary gap-1.5" @click="createNewProject">
            <Check class="size-5" />
            Criar
          </button>
        </div>
      </div>
      <div class="modal-backdrop" @click="closeNewProjectModal"></div>
    </div>
  </div>
</template>
