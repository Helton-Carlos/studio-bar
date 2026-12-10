import { createRouter, createWebHistory } from 'vue-router';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@views/Dashboard.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@views/Login.vue'),
    },
    {
      path: '/studio/:id',
      name: 'studio',
      component: () => import('@views/Studio.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});
