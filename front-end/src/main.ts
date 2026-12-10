import { createApp } from 'vue';
import { createPinia } from 'pinia';
import '@/style.css';
import App from '@/App.vue';
import { router } from '@/router';
import { USE_MOCKS } from '@/constants/api';
import { useAuthStore } from '@stores/authStore';

async function enableMocking() {
  if (!USE_MOCKS) {
    return;
  }

  const { worker } = await import('@mocks/browser');

  return worker.start();
}

enableMocking().then(() => {
  const app = createApp(App);
  const pinia = createPinia();

  app.use(pinia);
  app.use(router);
  useAuthStore().init();
  app.mount('#app');
});
