<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { Check, CircleAlert, Info, TriangleAlert, X } from '@lucide/vue';
import { useDialogStore } from '@stores/dialogStore';
import type { DialogTone } from '@/types/dialog';

const ICONS = {
  primary: Info,
  warning: TriangleAlert,
  error: CircleAlert,
};

const ICON_CLASSES: Record<DialogTone, string> = {
  primary: 'text-primary',
  warning: 'text-warning',
  error: 'text-error',
};

const BUTTON_CLASSES: Record<DialogTone, string> = {
  primary: 'btn-primary',
  warning: 'btn-warning',
  error: 'btn-error',
};

const dialogStore = useDialogStore();
const { current } = storeToRefs(dialogStore);

const inputText = ref<string>('');
const inputElement = ref<HTMLInputElement | null>(null);
const confirmButton = ref<HTMLButtonElement | null>(null);

const tone = computed<DialogTone>(() => current.value?.tone ?? 'primary');
const icon = computed(() => ICONS[tone.value]);
const iconClass = computed(() => ICON_CLASSES[tone.value]);
const buttonClass = computed(() => BUTTON_CLASSES[tone.value]);

const isConfirmDisabled = computed(
  () => current.value?.kind === 'prompt' && inputText.value.trim() === '',
);

watch(
  () => current.value?.id,
  async (id) => {
    if (id === undefined) return;

    inputText.value = current.value?.inputValue ?? '';
    await nextTick();

    if (current.value?.kind === 'prompt') {
      inputElement.value?.focus();
      inputElement.value?.select();
      return;
    }
    confirmButton.value?.focus();
  },
);

function confirmDialog() {
  if (isConfirmDisabled.value) return;
  dialogStore.accept(inputText.value.trim());
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && current.value) dialogStore.dismiss();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div
    v-if="current"
    :key="current.id"
    class="modal modal-open z-50"
    role="dialog"
    aria-modal="true"
    :aria-label="current.title"
  >
    <div class="modal-box">
      <h2 class="flex items-center gap-2.5 text-xl font-bold">
        <component :is="icon" class="size-7 shrink-0" :class="iconClass" />
        {{ current.title }}
      </h2>

      <p v-if="current.message" class="mt-3 text-base-content/70">
        {{ current.message }}
      </p>

      <fieldset v-if="current.kind === 'prompt'" class="fieldset mt-2">
        <legend v-if="current.inputLabel" class="fieldset-legend">
          {{ current.inputLabel }}
        </legend>
        <input
          ref="inputElement"
          v-model="inputText"
          type="text"
          class="input w-full"
          :placeholder="current.inputPlaceholder"
          @keyup.enter="confirmDialog"
        />
      </fieldset>

      <div class="modal-action">
        <button
          v-if="current.kind !== 'alert'"
          class="btn gap-1.5"
          @click="dialogStore.dismiss()"
        >
          <X class="size-5" />
          {{ current.cancelLabel ?? 'Cancelar' }}
        </button>
        <button
          ref="confirmButton"
          class="btn gap-1.5"
          :class="buttonClass"
          :disabled="isConfirmDisabled"
          @click="confirmDialog"
        >
          <Check class="size-5" />
          {{ current.confirmLabel ?? 'OK' }}
        </button>
      </div>
    </div>
    <div class="modal-backdrop" @click="dialogStore.dismiss()"></div>
  </div>
</template>
