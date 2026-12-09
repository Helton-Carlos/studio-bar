<template>
  <canvas ref="canvas" class="size-full" width="800" height="100"></canvas>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import type { WaveformProps } from '@/types/components';

const props = defineProps<WaveformProps>();

const SAMPLE_STRIDE_TARGET = 50;

const canvas = ref<HTMLCanvasElement | null>(null);

function draw() {
  const element = canvas.value;
  const context = element?.getContext('2d');
  if (!element || !context) return;

  const { width, height } = element;
  const samples = props.buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(samples.length / width));
  const stride = Math.max(1, Math.floor(blockSize / SAMPLE_STRIDE_TARGET));
  const middle = height / 2;

  context.clearRect(0, 0, width, height);
  context.fillStyle = props.color;

  for (let x = 0; x < width; x++) {
    const start = x * blockSize;
    let min = 1;
    let max = -1;

    for (let i = 0; i < blockSize; i += stride) {
      const value = samples[start + i] ?? 0;
      if (value < min) min = value;
      if (value > max) max = value;
    }

    const top = middle - max * middle;
    const bottom = middle - min * middle;
    context.fillRect(x, top, 1, Math.max(1, bottom - top));
  }
}

onMounted(draw);
watch(() => [props.buffer, props.color], draw);
</script>
