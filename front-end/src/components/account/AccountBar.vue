<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import {
  CloudAlert,
  CloudCheck,
  CloudOff,
  CloudUpload,
  LogIn,
  LogOut,
  RefreshCw,
} from '@lucide/vue';
import { SYNC_STATUS_LABELS, SYNC_STATUS_TONES } from '@/constants/sync';
import { useAuthStore } from '@stores/authStore';
import { useSyncStore } from '@stores/syncStore';

const router = useRouter();
const authStore = useAuthStore();
const syncStore = useSyncStore();
const { status, pendingCount, lastError } = storeToRefs(syncStore);

const statusLabel = computed(() => {
  const label = SYNC_STATUS_LABELS[status.value];
  return status.value === 'pending'
    ? `${label} (${pendingCount.value})`
    : label;
});

const statusTitle = computed(() =>
  status.value === 'error' ? lastError.value : statusLabel.value,
);

function goToLogin() {
  router.push({ name: 'login' });
}
</script>

<template>
  <button
    v-if="!authStore.isAuthenticated"
    class="btn btn-outline gap-2"
    title="Entre para guardar seus projetos na nuvem"
    @click="goToLogin"
  >
    <LogIn class="size-6" />
    Entrar
  </button>

  <div v-else class="flex items-center gap-3">
    <div
      class="flex items-center gap-2 text-sm"
      :class="SYNC_STATUS_TONES[status]"
      :title="statusTitle"
      data-testid="sync-status"
      :data-status="status"
    >
      <RefreshCw v-if="status === 'syncing'" class="size-6 animate-spin" />
      <CloudCheck v-else-if="status === 'synced'" class="size-6" />
      <CloudUpload v-else-if="status === 'pending'" class="size-6" />
      <CloudOff v-else-if="status === 'offline'" class="size-6" />
      <CloudAlert v-else class="size-6" />
      <span>{{ statusLabel }}</span>
    </div>
    <span class="hidden text-sm text-base-content/60 lg:inline">
      {{ authStore.user?.email }}
    </span>
    <button
      class="btn btn-ghost btn-sm gap-1.5"
      :disabled="status === 'syncing'"
      @click="syncStore.sync()"
    >
      <RefreshCw class="size-5" />
      Sincronizar
    </button>
    <button class="btn btn-ghost btn-sm gap-1.5" @click="authStore.logout()">
      <LogOut class="size-5" />
      Sair
    </button>
  </div>
</template>
