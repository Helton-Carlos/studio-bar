<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { Download, X } from '@lucide/vue';
import { BITRATE_OPTIONS, DEFAULT_BITRATE } from '@/constants/export';
import { exportService } from '@services/ExportService';
import { useDialogStore } from '@stores/dialogStore';
import { StudioError } from '@/types/models';
import type { ExportModalProps } from '@/types/components';
import type { ExportFormat, ExportProgress } from '@/types/export';

const props = defineProps<ExportModalProps>();
const emit = defineEmits<{ close: [] }>();

const dialogStore = useDialogStore();

const format = ref<ExportFormat>('mp3');
const bitrate = ref<number>(DEFAULT_BITRATE);
const isBusy = ref<boolean>(false);
const progress = ref<ExportProgress>({ stage: 'mixing', percent: 0 });

const options = computed(() => ({
  format: format.value,
  bitrate: bitrate.value,
}));

const duration = computed(() => exportService.getDuration(props.tracks));

const audibleCount = computed(
  () => exportService.getAudibleTracks(props.tracks).length,
);

const recordedCount = computed(
  () =>
    props.tracks.filter((track) => track.audioBuffer && track.clips.length > 0)
      .length,
);

const fileName = computed(() =>
  exportService.buildFileName(props.projectName, format.value),
);

const durationLabel = computed(() => {
  const total = Math.ceil(duration.value);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
});

const sizeLabel = computed(() => {
  const bytes = exportService.estimateSizeInBytes(
    duration.value,
    options.value,
  );
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
});

const formatHint = computed(() =>
  format.value === 'mp3'
    ? 'Arquivo pequeno, toca em qualquer aparelho. Ideal para compartilhar.'
    : 'Sem compressão e sem perda de qualidade. Ideal para masterizar ou gravar CD.',
);

const stageLabel = computed(() =>
  progress.value.stage === 'mixing'
    ? 'Misturando as faixas...'
    : `Gerando o arquivo ${format.value.toUpperCase()}... ${progress.value.percent}%`,
);

function close() {
  if (isBusy.value) return;
  emit('close');
}

async function startExport() {
  isBusy.value = true;
  progress.value = { stage: 'mixing', percent: 0 };

  try {
    const blob = await exportService.exportMix(
      props.tracks,
      options.value,
      (update) => {
        progress.value = update;
      },
    );
    exportService.download(blob, fileName.value);
    isBusy.value = false;
    emit('close');
  } catch (error) {
    isBusy.value = false;
    await dialogStore.alert({
      title: 'Não foi possível exportar',
      message:
        error instanceof StudioError
          ? error.userMessage
          : 'Ocorreu um erro ao gerar o arquivo. Tente novamente.',
      tone: 'error',
      confirmLabel: 'Entendi',
    });
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) close();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div
    v-if="open"
    class="modal modal-open"
    role="dialog"
    aria-modal="true"
    aria-label="Exportar mixagem"
  >
    <div class="modal-box">
      <h2 class="flex items-center gap-2.5 text-2xl font-bold">
        <Download class="size-7 text-primary" />
        Exportar mixagem
      </h2>

      <fieldset class="fieldset mt-3">
        <legend class="fieldset-legend">Formato</legend>
        <div class="join w-full">
          <button
            class="btn join-item flex-1"
            :class="format === 'mp3' ? 'btn-primary' : 'btn-neutral'"
            :aria-pressed="format === 'mp3'"
            :disabled="isBusy"
            @click="format = 'mp3'"
          >
            MP3
          </button>
          <button
            class="btn join-item flex-1"
            :class="format === 'wav' ? 'btn-primary' : 'btn-neutral'"
            :aria-pressed="format === 'wav'"
            :disabled="isBusy"
            @click="format = 'wav'"
          >
            WAV
          </button>
        </div>
        <p class="text-sm text-base-content/60">{{ formatHint }}</p>
      </fieldset>

      <fieldset v-if="format === 'mp3'" class="fieldset">
        <legend class="fieldset-legend">Qualidade</legend>
        <select
          v-model.number="bitrate"
          class="select w-full"
          :disabled="isBusy"
          aria-label="Qualidade do MP3"
        >
          <option
            v-for="option in BITRATE_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </fieldset>

      <dl
        class="mt-4 space-y-2 rounded border border-base-300 bg-base-200 p-3.5 text-sm"
      >
        <div class="flex justify-between gap-3">
          <dt class="text-base-content/60">Arquivo</dt>
          <dd class="truncate font-medium">{{ fileName }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-base-content/60">Faixas incluídas</dt>
          <dd class="font-medium">{{ audibleCount }} de {{ recordedCount }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-base-content/60">Duração</dt>
          <dd class="font-medium">{{ durationLabel }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-base-content/60">Tamanho estimado</dt>
          <dd class="font-medium">{{ sizeLabel }}</dd>
        </div>
      </dl>

      <p v-if="audibleCount < recordedCount" class="mt-2 text-xs text-warning">
        Faixas no mudo, ou fora do solo, não entram no arquivo.
      </p>

      <div v-if="isBusy" class="mt-4 space-y-2" role="status">
        <p class="text-sm">{{ stageLabel }}</p>
        <progress
          class="progress progress-primary w-full"
          :value="progress.stage === 'mixing' ? undefined : progress.percent"
          max="100"
        ></progress>
      </div>

      <div class="modal-action">
        <button class="btn gap-1.5" :disabled="isBusy" @click="close">
          <X class="size-5" />
          Cancelar
        </button>
        <button
          class="btn btn-primary gap-1.5"
          :disabled="isBusy || audibleCount === 0"
          @click="startExport"
        >
          <Download class="size-5" />
          Exportar {{ format.toUpperCase() }}
        </button>
      </div>
    </div>
    <div class="modal-backdrop" @click="close"></div>
  </div>
</template>
