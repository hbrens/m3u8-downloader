import { createRouter, createMemoryHistory } from 'vue-router'
import DownloadList from '../views/DownloadList.vue'
import Settings from '../views/Settings.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'downloads', component: DownloadList },
    { path: '/settings', name: 'settings', component: Settings }
  ]
})

export default router
