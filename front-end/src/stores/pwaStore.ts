import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';
import type { BeforeInstallPromptEvent } from '@/types/pwa';

export const usePwaStore = defineStore('pwa', () => {
  const installPrompt = shallowRef<BeforeInstallPromptEvent | null>(null);
  let isListening = false;

  const canInstall = computed(() => installPrompt.value !== null);

  function listen() {
    if (isListening) return;
    isListening = true;

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      installPrompt.value = event as BeforeInstallPromptEvent;
    });

    window.addEventListener('appinstalled', () => {
      installPrompt.value = null;
    });
  }

  async function install() {
    const prompt = installPrompt.value;
    if (!prompt) return;

    await prompt.prompt();
    await prompt.userChoice;
    installPrompt.value = null;
  }

  return { canInstall, listen, install };
});
