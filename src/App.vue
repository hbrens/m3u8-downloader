<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { Download, Settings } from 'lucide-vue-next'
import ToastContainer from './components/ToastContainer.vue'

const router = useRouter()
const route = useRoute()

function navigateTo(path: string) {
  router.push(path)
}
</script>

<template>
  <div class="app-layout">
    <aside class="sidebar">
      <div class="sidebar-logo">
        <div class="logo-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </div>
        <span class="logo-text">HT-DLP</span>
      </div>

      <nav class="sidebar-nav">
        <button
          class="nav-item"
          :class="{ active: route.path === '/' }"
          @click="navigateTo('/')"
        >
          <Download :size="18" :stroke-width="1.8" />
          <span>下载列表</span>
        </button>
        <button
          class="nav-item"
          :class="{ active: route.path === '/settings' }"
          @click="navigateTo('/settings')"
        >
          <Settings :size="18" :stroke-width="1.8" />
          <span>设置</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <span class="version-text">v0.1.0</span>
      </div>
    </aside>

    <main class="main-content">
      <router-view />
    </main>

    <ToastContainer />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 200px;
  background: linear-gradient(180deg, rgba(99, 102, 241, 0.05), transparent 220px), var(--bg-surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  -webkit-app-region: drag;
}

.sidebar-logo {
  padding: 26px 20px 22px;
  display: flex;
  align-items: center;
  gap: 11px;
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: var(--accent-gradient);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  box-shadow: var(--accent-glow), inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.logo-text {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.5px;
  background: linear-gradient(120deg, #F1F5F9 30%, #93B4FF);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 8px;
  -webkit-app-region: no-drag;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  width: 100%;
  text-align: left;
  transition: all var(--transition-normal);
  user-select: none;
}

.nav-item:hover {
  background: rgba(148, 163, 184, 0.08);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--accent-subtle);
  color: #A5C0FF;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: var(--accent-gradient);
  box-shadow: var(--accent-glow);
}

.sidebar-footer {
  margin-top: auto;
  padding: 16px 20px;
  border-top: 1px solid var(--border);
}

.version-text {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
  letter-spacing: 0.3px;
}

.main-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: transparent;
}
</style>
