<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { ArrowLeft, AudioLines, Download, Layers, Plus } from '@lucide/vue';
import EditToolbar from '@/components/studio/EditToolbar.vue';
import ExportModal from '@/components/studio/ExportModal.vue';
import OverviewBar from '@/components/studio/OverviewBar.vue';
import TimelineRuler from '@/components/studio/TimelineRuler.vue';
import TrackInspector from '@/components/studio/TrackInspector.vue';
import TrackRow from '@/components/studio/TrackRow.vue';
import TransportBar from '@/components/studio/TransportBar.vue';
import { useTransportClock } from '@/composables/useTransportClock';
import { useAudioPlayback } from '@/composables/useAudioPlayback';
import { useEditShortcuts } from '@/composables/useEditShortcuts';
import { useTimelineZoom } from '@/composables/useTimelineZoom';
import { useTimelineStore } from '@stores/timelineStore';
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
const { sortedTracks } = storeToRefs(trackStore);

const timeline = useTimelineStore();

const isReady = ref<boolean>(false);
const showExportModal = ref<boolean>(false);
const timelineContainer = ref<HTMLElement | null>(null);

useTransportClock();
useAudioPlayback();
useTimelineZoom(timelineContainer);
useEditShortcuts();

const contentWidth = computed(
  () => `calc(${TRACK_HEADER_WIDTH} + ${timeline.laneWidth}px)`,
);

const canAddTrack = computed(() => sortedTracks.value.length < MAX_TRACKS);

const canExport = computed(
  () =>
    sortedTracks.value.some(
      (track) => track.audioBuffer && track.clips.length > 0,
    ) && trackStore.recordingTrackId === null,
);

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

<template>
  <div
    v-if="!isReady || !project"
    class="flex min-h-screen items-center justify-center bg-base-100"
  >
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>

  <div v-else class="flex h-screen flex-col bg-base-100">
    <header
      class="flex h-12 shrink-0 items-center gap-3 border-b border-base-300 bg-base-300 px-3.5"
    >
      <button
        class="btn btn-ghost btn-sm gap-2 pl-2.5"
        aria-label="Voltar para os projetos"
        @click="goToDashboard"
      >
        <ArrowLeft class="size-5" />
        Projetos
      </button>
      <span class="h-5 w-px bg-base-content/20"></span>
      <h1 class="flex items-center gap-2 text-sm font-semibold">
        <AudioLines class="size-5 text-primary" />
        {{ project.name }}
      </h1>
      <span class="flex-1"></span>
      <button
        class="btn btn-primary btn-sm gap-2"
        :disabled="!canExport"
        :title="canExport ? '' : 'Grave ao menos uma faixa para exportar'"
        @click="showExportModal = true"
      >
        <Download class="size-5" />
        Exportar
      </button>
    </header>

    <TransportBar />

    <div
      class="flex h-9 shrink-0 items-center gap-3 border-b border-base-300 bg-base-200 px-3.5 text-xs"
    >
      <button
        class="btn btn-neutral btn-xs gap-1"
        :disabled="!canAddTrack"
        @click="addTrack"
      >
        <Plus class="size-4.5" />
        Faixa
      </button>
      <span class="flex items-center gap-1.5 text-base-content/60">
        <Layers class="size-4.5" />
        Faixas {{ sortedTracks.length }}/{{ MAX_TRACKS }}
      </span>
      <span class="flex-1"></span>
      <EditToolbar />
    </div>

    <div class="flex min-h-0 flex-1">
      <main ref="timelineContainer" class="min-w-0 flex-1 overflow-auto">
        <div class="relative min-w-full" :style="{ width: contentWidth }">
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

      <TrackInspector />
    </div>

    <OverviewBar />

    <ExportModal
      :open="showExportModal"
      :project-name="project.name"
      :tracks="sortedTracks"
      @close="showExportModal = false"
    />
  </div>
</template>
