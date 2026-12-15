import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: { name: 'budget' } },
  {
    path: '/budzet',
    name: 'budget',
    component: () => import('@/views/BudgetView.vue'),
    meta: { title: 'Budżet' },
  },
  {
    path: '/wydatki',
    name: 'expenses',
    component: () => import('@/views/ExpensesView.vue'),
    meta: { title: 'Wydatki' },
  },
  {
    path: '/ustawienia',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { title: 'Ustawienia' },
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'budget' } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.afterEach((to) => {
  const title = to.meta.title
  document.title = typeof title === 'string' ? `${title} · Kopertly` : 'Kopertly'
})

export default router
