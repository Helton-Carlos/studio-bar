import {
  defineConfig,
  minimal2023Preset,
} from '@vite-pwa/assets-generator/config';

const BACKGROUND_COLOR = '#2b2d31';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    transparent: {
      ...minimal2023Preset.transparent,
      padding: 0,
    },
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0,
      resizeOptions: { fit: 'contain', background: BACKGROUND_COLOR },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0,
      resizeOptions: { fit: 'contain', background: BACKGROUND_COLOR },
    },
  },
  images: ['public/favicon.svg'],
});
