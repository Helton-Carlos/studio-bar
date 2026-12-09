import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type {
  DialogKind,
  DialogOptions,
  DialogRequest,
  DialogResult,
} from '@/types/dialog';

export const useDialogStore = defineStore('dialog', () => {
  const queue = ref<DialogRequest[]>([]);
  let nextId = 0;

  const current = computed(() => queue.value[0] ?? null);

  function open(
    kind: DialogKind,
    options: DialogOptions,
  ): Promise<DialogResult> {
    return new Promise((resolve) => {
      queue.value.push({ ...options, id: nextId++, kind, resolve });
    });
  }

  function alert(options: DialogOptions): Promise<void> {
    return open('alert', options).then(() => undefined);
  }

  function confirm(options: DialogOptions): Promise<boolean> {
    return open('confirm', options).then((result) => result === true);
  }

  function prompt(options: DialogOptions): Promise<string | null> {
    return open('prompt', options).then((result) =>
      typeof result === 'string' ? result : null,
    );
  }

  function accept(text = '') {
    const request = queue.value.shift();
    if (!request) return;
    request.resolve(request.kind === 'prompt' ? text : true);
  }

  function dismiss() {
    const request = queue.value.shift();
    if (!request) return;

    if (request.kind === 'alert') request.resolve(true);
    else if (request.kind === 'confirm') request.resolve(false);
    else request.resolve(null);
  }

  return { current, alert, confirm, prompt, accept, dismiss };
});
