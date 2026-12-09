import { computed, watch } from 'vue';
import { useRegisterSW } from 'virtual:pwa-register/vue';
import { useDialogStore } from '@stores/dialogStore';
import { useTrackStore } from '@stores/trackStore';

export function usePwaUpdate() {
  const dialogStore = useDialogStore();
  const trackStore = useTrackStore();
  const { needRefresh, updateServiceWorker } = useRegisterSW({
    immediate: true,
  });

  const isRecording = computed(() => trackStore.recordingTrackId !== null);
  let isAsking = false;

  watch([needRefresh, isRecording], async ([needsUpdate, recording]) => {
    if (!needsUpdate || recording || isAsking) return;

    isAsking = true;
    const shouldUpdate = await dialogStore.confirm({
      title: 'Nova versão disponível',
      message:
        'Há uma versão mais recente do estúdio. Atualizar recarrega a página, então termine qualquer gravação antes.',
      confirmLabel: 'Atualizar agora',
      cancelLabel: 'Depois',
    });
    isAsking = false;

    if (shouldUpdate) {
      await updateServiceWorker(true);
      return;
    }
    needRefresh.value = false;
  });
}
