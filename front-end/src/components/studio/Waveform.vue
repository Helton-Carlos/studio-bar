<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { getPeaks } from '@/utils/peaks';
import type { WaveformProps } from '@/types/components';

const props = defineProps<WaveformProps>();

const canvas = ref<HTMLCanvasElement | null>(null);

function draw() {
  const element = canvas.value;
  const context = element?.getContext('2d');
  if (!element || !context) return;

  const { width, height } = element;
  const peaks = getPeaks(props.buffer, width);
  const middle = height / 2;

  context.clearRect(0, 0, width, height);
  context.fillStyle = props.color;

  for (let x = 0; x < width; x++) {
    const top = middle - peaks[x * 2 + 1] * middle;
    const bottom = middle - peaks[x * 2] * middle;
    context.fillRect(x, top, 1, Math.max(1, bottom - top));
  }
}

onMounted(draw);
watch(() => [props.buffer, props.color], draw);
</script>

<template>
  <canvas ref="canvas" class="size-full" width="800" height="100"></canvas>
</template>
