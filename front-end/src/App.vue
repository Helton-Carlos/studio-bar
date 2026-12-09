<script setup lang="ts">
import DialogHost from '@/components/ui/DialogHost.vue';
import { usePwaUpdate } from '@/composables/usePwaUpdate';
import { usePwaStore } from '@stores/pwaStore';

usePwaStore().listen();
usePwaUpdate();
</script>

<template>
  <RouterView />
  <DialogHost />
</template>
