<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { getPeaks } from '@/utils/peaks';
import type { WaveformProps } from '@/types/components';

const DEFAULT_COLUMNS = 800;

const props = withDefaults(defineProps<WaveformProps>(), {
  start: 0,
  end: undefined,
  columns: DEFAULT_COLUMNS,
});

const canvas = ref<HTMLCanvasElement | null>(null);

function draw() {
  const element = canvas.value;
  const context = element?.getContext('2d');
  if (!element || !context) return;

  const { width, height } = element;
  const peaks = getPeaks(
    props.buffer,
    width,
    props.start,
    props.end ?? props.buffer.duration,
  );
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
watch(
  () => [props.buffer, props.color, props.start, props.end, props.columns],
  draw,
  { flush: 'post' },
);
</script>

<template>
  <canvas ref="canvas" class="size-full" :width="columns" height="100"></canvas>
</template>
