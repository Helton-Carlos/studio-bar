import { createApp } from 'vue';
import { createPinia } from 'pinia';
import '@/style.css';
import App from '@/App.vue';
import { router } from '@/router';
import { useAuthStore } from '@stores/authStore';

async function enableMocking() {
  if (import.meta.env.MODE !== 'development') {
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
