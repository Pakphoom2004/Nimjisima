import { createRouter, createWebHistory } from 'vue-router'
import { getEnabledModules } from '@/core/config/modules.config'

const moduleRoutes = getEnabledModules().map((mod) => ({
  path: mod.route,
  name: mod.id,
  component: mod.component,
  meta: {
    title: mod.label,
    status: mod.status,
    description: mod.description,
  },
}))

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...moduleRoutes,
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = to.meta?.title ? `${to.meta.title} · Nimjisima` : 'Nimjisima — Personal Space'
  document.title = title
})

export default router
