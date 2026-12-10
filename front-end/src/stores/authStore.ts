import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { STORAGE_KEYS } from '@/constants/api';
import type { ApiTokenResponse, ApiUser, AuthMode } from '@/types/api';
import { apiService } from '@services/ApiService';
import { storageService } from '@services/StorageService';
import { syncQueue } from '@services/SyncQueue';
import { useDialogStore } from '@stores/dialogStore';
import { useSyncStore } from '@stores/syncStore';

function readStoredUser(): ApiUser | null {
  const raw = localStorage.getItem(STORAGE_KEYS.user);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as ApiUser;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(STORAGE_KEYS.token));
  const user = ref<ApiUser | null>(readStoredUser());
  const busy = ref<boolean>(false);

  const isAuthenticated = computed(() => token.value !== null);

  function persistSession() {
    if (token.value && user.value) {
      localStorage.setItem(STORAGE_KEYS.token, token.value);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user.value));
    } else {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
    }
  }

  function handleUnauthorized() {
    if (!token.value) return;

    token.value = null;
    persistSession();
    useSyncStore().stop();
    useDialogStore().alert({
      title: 'Sessão expirada',
      message:
        'Entre novamente para continuar o backup. Suas alterações continuam salvas neste dispositivo e serão enviadas depois.',
      tone: 'warning',
      confirmLabel: 'Entendi',
    });
  }

  async function refreshUser() {
    try {
      user.value = await apiService.get<ApiUser>('/api/auth/me');
      persistSession();
    } catch {
      return;
    }
  }

  function init() {
    apiService.configure({
      getToken: () => token.value,
      onUnauthorized: handleUnauthorized,
    });

    if (token.value) {
      useSyncStore().start();
      void refreshUser();
    }
  }

  async function wipeLocalData() {
    await storageService.clearAll();
    syncQueue.reset();
  }

  async function claimDevice(account: ApiUser): Promise<boolean> {
    const owner = syncQueue.ownerId;
    if (owner === account.id) return true;

    if (owner !== null) {
      const projects = await storageService.loadAllProjectsMetadata();
      if (projects.length > 0) {
        const confirmed = await useDialogStore().confirm({
          title: 'Dados de outra conta',
          message:
            'Este dispositivo tem projetos de outra conta. Para entrar, eles serão apagados daqui (continuam salvos na nuvem da outra conta). Deseja continuar?',
          tone: 'warning',
          confirmLabel: 'Apagar e entrar',
        });
        if (!confirmed) return false;
      }
      await wipeLocalData();
    }

    syncQueue.setOwner(account.id);
    return true;
  }

  async function authenticate(
    mode: AuthMode,
    email: string,
    password: string,
  ): Promise<boolean> {
    busy.value = true;
    try {
      if (mode === 'register') {
        await apiService.post<ApiUser>('/api/auth/register', {
          json: { email, password },
          auth: false,
        });
      }

      const session = await apiService.post<ApiTokenResponse>(
        '/api/auth/login',
        { form: { username: email, password }, auth: false },
      );

      token.value = session.access_token;
      const account = await apiService.get<ApiUser>('/api/auth/me');

      if (!(await claimDevice(account))) {
        token.value = null;
        return false;
      }

      user.value = account;
      persistSession();
      useSyncStore().start();
      return true;
    } catch (error) {
      token.value = null;
      throw error;
    } finally {
      busy.value = false;
    }
  }

  async function logout(): Promise<boolean> {
    const confirmed = await useDialogStore().confirm({
      title: 'Sair da conta',
      message:
        'O backup automático para até você entrar de novo. Seus projetos continuam neste dispositivo.',
      confirmLabel: 'Sair',
    });
    if (!confirmed) return false;

    const sync = useSyncStore();
    await sync.flush();
    sync.stop();
    token.value = null;
    user.value = null;
    persistSession();
    return true;
  }

  return {
    user,
    busy,
    isAuthenticated,
    init,
    authenticate,
    logout,
  };
});
