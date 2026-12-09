<template>
  <div
    v-if="!isReady || !project"
    class="min-h-screen flex items-center justify-center bg-base-100"
  >
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>

  <div v-else class="flex flex-col h-screen bg-base-100">
    <header class="navbar bg-base-200 border-b border-base-300 px-4 min-h-14">
      <button class="btn btn-ghost btn-sm" @click="goToDashboard">
        ← Projetos
      </button>
      <h1 class="flex-1 px-4 text-lg font-bold">{{ project.name }}</h1>
      <span class="badge badge-outline mr-3">{{ transport.bpm }} BPM</span>
      <button class="btn btn-primary btn-sm" disabled>Exportar</button>
    </header>

    <TransportBar />

    <main class="flex-1 overflow-auto">
      <div class="relative min-w-[900px]">
        <div
          class="sticky top-0 z-10 flex border-b border-base-300 bg-base-200"
        >
          <div
            class="w-72 shrink-0 border-r border-base-300 px-3 py-2 text-xs text-base-content/60"
          >
            Faixas ({{ sortedTracks.length }}/{{ MAX_TRACKS }})
          </div>
          <div
            class="relative flex-1 h-8 cursor-pointer"
            @click="seekFromRuler"
          >
            <div
              v-for="tick in ticks"
              :key="tick.time"
              class="absolute top-0 h-full border-l border-base-300 pl-1 text-xs text-base-content/60 pointer-events-none"
              :style="{ left: `${tick.percent}%` }"
            >
              {{ tick.label }}
            </div>
          </div>
        </div>

        <TrackRow
          v-for="track in sortedTracks"
          :key="track.id"
          :track="track"
        />

        <div class="p-3">
          <button
            class="btn btn-outline btn-sm"
            :disabled="!canAddTrack"
            @click="addTrack"
          >
            + Adicionar faixa
          </button>
        </div>

        <div
          class="absolute top-0 bottom-0 z-20 w-px bg-primary pointer-events-none"
          :style="{ left: playheadLeft }"
        ></div>
      </div>
    </main>

    <div v-if="errorMessage" class="toast toast-end z-50">
      <div class="alert alert-error">
        <span>{{ errorMessage }}</span>
        <button class="btn btn-ghost btn-xs" @click="trackStore.clearError()">
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import TrackRow from '@/components/studio/TrackRow.vue';
import TransportBar from '@/components/studio/TransportBar.vue';
import { useTransportClock } from '@/composables/useTransportClock';
import { useAudioPlayback } from '@/composables/useAudioPlayback';
import { useProjectStore } from '@stores/projectStore';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';

const TIMELINE_DURATION_SECONDS = 180;
const TICK_INTERVAL_SECONDS = 15;
const MAX_TRACKS = 8;
const TRACK_LIST_WIDTH = '18rem';

const route = useRoute();
const router = useRouter();
const projectStore = useProjectStore();
const trackStore = useTrackStore();
const transport = useTransportStore();

const { currentProject: project } = storeToRefs(projectStore);
const { sortedTracks, errorMessage } = storeToRefs(trackStore);

const isReady = ref<boolean>(false);

useTransportClock();
useAudioPlayback();

const canAddTrack = computed(() => sortedTracks.value.length < MAX_TRACKS);

const ticks = computed(() => {
  const count = Math.floor(TIMELINE_DURATION_SECONDS / TICK_INTERVAL_SECONDS);
  return Array.from({ length: count }, (_, index) => {
    const time = index * TICK_INTERVAL_SECONDS;
    const minutes = Math.floor(time / 60);
    const seconds = String(time % 60).padStart(2, '0');
    return {
      time,
      label: `${minutes}:${seconds}`,
      percent: (time / TIMELINE_DURATION_SECONDS) * 100,
    };
  });
});

const playheadLeft = computed(
  () =>
    `calc(${TRACK_LIST_WIDTH} + (100% - ${TRACK_LIST_WIDTH}) * ${transport.progress / 100})`,
);

watch(
  () => transport.isPlaying,
  (isPlaying) => {
    if (!isPlaying) trackStore.stopRecording();
  },
);

onMounted(async () => {
  const projectId = String(route.params.id);
  await projectStore.openProject(projectId);

  const openedProject = projectStore.currentProject;
  if (!openedProject || openedProject.id !== projectId) {
    await router.replace({ name: 'dashboard' });
    return;
  }

  transport.reset();
  transport.setDuration(TIMELINE_DURATION_SECONDS);
  transport.setBPM(openedProject.bpm);
  await trackStore.loadTracks(openedProject.id);
  isReady.value = true;
});

onBeforeUnmount(() => {
  trackStore.stopRecording();
  transport.stop();
});

function goToDashboard() {
  router.push({ name: 'dashboard' });
}

async function addTrack() {
  if (!project.value) return;
  await trackStore.addTrack(project.value.id);
}

function seekFromRuler(event: MouseEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const fraction = (event.clientX - bounds.left) / bounds.width;
  transport.seek(fraction * TIMELINE_DURATION_SECONDS);
}
</script>
