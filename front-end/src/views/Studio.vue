<template>
  <div
    v-if="!isReady || !project"
    class="flex min-h-screen items-center justify-center bg-base-100"
  >
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>

  <div v-else class="flex h-screen flex-col bg-base-100">
    <header
      class="flex h-9 shrink-0 items-center gap-3 border-b border-base-300 bg-base-300 px-3 text-xs"
    >
      <button class="btn btn-ghost btn-xs" @click="goToDashboard">
        ← Projetos
      </button>
      <h1 class="text-sm font-semibold">{{ project.name }}</h1>
      <span class="flex-1"></span>
      <button class="btn btn-primary btn-xs" disabled>Exportar</button>
    </header>

    <TransportBar />

    <div
      class="flex h-9 shrink-0 items-center gap-3 border-b border-base-300 bg-base-200 px-3 text-xs"
    >
      <button
        class="btn btn-neutral btn-xs"
        :disabled="!canAddTrack"
        @click="addTrack"
      >
        + Faixa
      </button>
      <span class="text-base-content/60">
        Faixas {{ sortedTracks.length }}/{{ MAX_TRACKS }}
      </span>
    </div>

    <main class="flex-1 overflow-auto">
      <div class="relative min-w-225">
        <TimelineRuler />

        <TrackRow
          v-for="track in sortedTracks"
          :key="track.id"
          :track="track"
        />

        <div
          class="pointer-events-none absolute bottom-0 top-0 z-20 w-px bg-primary"
          :style="{ left: playheadLeft }"
        ></div>
      </div>
    </main>

    <OverviewBar />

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
import OverviewBar from '@/components/studio/OverviewBar.vue';
import TimelineRuler from '@/components/studio/TimelineRuler.vue';
import TrackRow from '@/components/studio/TrackRow.vue';
import TransportBar from '@/components/studio/TransportBar.vue';
import { useTransportClock } from '@/composables/useTransportClock';
import { useAudioPlayback } from '@/composables/useAudioPlayback';
import { useProjectStore } from '@stores/projectStore';
import { useTrackStore } from '@stores/trackStore';
import { useTransportStore } from '@stores/transportStore';
import {
  MAX_TRACKS,
  TIMELINE_DURATION_SECONDS,
  TRACK_HEADER_WIDTH,
} from '@/constants/timeline';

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

const playheadLeft = computed(
  () =>
    `calc(${TRACK_HEADER_WIDTH} + (100% - ${TRACK_HEADER_WIDTH}) * ${transport.progress / 100})`,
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
</script>
