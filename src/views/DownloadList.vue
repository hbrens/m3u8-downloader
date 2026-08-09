<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDownloadStore, type Task } from '../stores/download'
import AddTaskDialog from '../components/AddTaskDialog.vue'
import TaskItem from '../components/TaskItem.vue'
import { Plus, Play, Pause, MoreVertical, CheckCircle2, ListTodo } from 'lucide-vue-next'

const store = useDownloadStore()
const showAddDialog = ref(false)
const filterStatus = ref<string>('all')
const showMoreMenu = ref(false)
const showFilterDropdown = ref(false)
const showConcurrentDropdown = ref(false)
const concurrentFragments = ref(3)

onMounted(async () => {
  await store.loadTasks()
  loadSettings()

  window.api.onAddTask((task: Task) => {
    store.addTask(task)
  })

  window.api.onDownloadProgress((progress) => {
    store.updateProgress(progress)
  })

  // Close dropdown when clicking outside
  document.addEventListener('click', closeMenus)
})

onUnmounted(() => {
  window.api.removeAllListeners('add-task')
  window.api.removeAllListeners('download-progress')
  document.removeEventListener('click', closeMenus)
})

async function loadSettings() {
  const settings = await window.api.getSettings()
  concurrentFragments.value = settings.concurrentFragments || 3
}

async function saveConcurrentFragments(value: number) {
  concurrentFragments.value = value
  showConcurrentDropdown.value = false
  const settings = await window.api.getSettings()
  settings.concurrentFragments = value
  await window.api.saveSettings(settings)
}

const filteredTasks = computed(() => {
  if (filterStatus.value === 'all') return store.tasks
  return store.tasks.filter(t => t.status === filterStatus.value)
})

function handleStartAll() {
  store.startAll()
}

function handleCancelAll() {
  store.cancelAll()
}

function handleClearCompleted() {
  store.clearCompleted()
  showMoreMenu.value = false
}

function handleClearAll() {
  store.clearAll()
  showMoreMenu.value = false
}

function toggleMoreMenu(e: Event) {
  e.stopPropagation()
  showMoreMenu.value = !showMoreMenu.value
  showFilterDropdown.value = false
}

function toggleFilterDropdown(e: Event) {
  e.stopPropagation()
  showFilterDropdown.value = !showFilterDropdown.value
  showMoreMenu.value = false
  showConcurrentDropdown.value = false
}

function toggleConcurrentDropdown(e: Event) {
  e.stopPropagation()
  showConcurrentDropdown.value = !showConcurrentDropdown.value
  showMoreMenu.value = false
  showFilterDropdown.value = false
}

function closeMenus() {
  showMoreMenu.value = false
  showFilterDropdown.value = false
  showConcurrentDropdown.value = false
}

const filterOptions = [
  { label: '全部', value: 'all' },
  { label: '等待中', value: 'pending' },
  { label: '下载中', value: 'downloading' },
  { label: '已完成', value: 'completed' },
  { label: '失败', value: 'failed' }
]
</script>

<template>
  <div class="download-list">
    <!-- Toolbar -->
    <div class="toolbar">
      <div class="toolbar-left">
        <button class="btn btn-primary" @click="showAddDialog = true">
          <Plus :size="16" :stroke-width="2" />
          添加任务
        </button>
        <button
          class="btn btn-ghost"
          @click="handleStartAll"
          :disabled="store.pendingTasks.length === 0 && store.failedTasks.length === 0"
        >
          <Play :size="16" :stroke-width="2" />
          全部开始
        </button>
        <button
          class="btn btn-ghost"
          @click="handleCancelAll"
          :disabled="store.downloadingTasks.length === 0"
        >
          <Pause :size="16" :stroke-width="2" />
          全部暂停
        </button>
        <button
          class="btn btn-ghost"
          @click="handleClearCompleted"
          :disabled="store.completedTasks.length === 0"
        >
          <CheckCircle2 :size="16" :stroke-width="2" />
          清除已完成
        </button>
      </div>
      <div class="toolbar-right">
        <!-- Concurrent fragments select -->
        <div class="concurrent-select" @click.stop>
          <button class="btn btn-ghost concurrent-trigger" @click="toggleConcurrentDropdown">
            <span class="concurrent-label">并发</span>
            <span class="concurrent-value">{{ concurrentFragments }}</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <Transition name="dropdown">
            <div v-if="showConcurrentDropdown" class="dropdown-menu">
              <button
                v-for="n in [1, 2, 3]"
                :key="n"
                class="dropdown-item"
                :class="{ active: concurrentFragments === n }"
                @click="saveConcurrentFragments(n)"
              >
                {{ n }}
              </button>
            </div>
          </Transition>
        </div>

        <!-- Filter select -->
        <div class="filter-select" @click.stop>
          <button class="btn btn-ghost filter-trigger" @click="toggleFilterDropdown">
            {{ filterOptions.find(o => o.value === filterStatus)?.label }}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <Transition name="dropdown">
            <div v-if="showFilterDropdown" class="dropdown-menu">
              <button
                v-for="opt in filterOptions"
                :key="opt.value"
                class="dropdown-item"
                :class="{ active: filterStatus === opt.value }"
                @click="filterStatus = opt.value; showFilterDropdown = false"
              >
                {{ opt.label }}
              </button>
            </div>
          </Transition>
        </div>

        <!-- More actions -->
        <div class="more-wrapper">
          <button class="btn btn-ghost" @click="toggleMoreMenu">
            <MoreVertical :size="16" :stroke-width="2" />
          </button>
          <Transition name="dropdown">
            <div v-if="showMoreMenu" class="dropdown-menu dropdown-menu-right">
              <button class="dropdown-item dropdown-item-danger" @click="handleClearAll">
                清除全部
              </button>
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <div class="summary">
      <span class="summary-text">共 {{ store.tasks.length }} 个任务</span>
      <span v-if="store.downloadingTasks.length > 0" class="summary-badge summary-active">
        {{ store.downloadingTasks.length }} 下载中
      </span>
      <span v-if="store.completedTasks.length > 0" class="summary-badge summary-done">
        {{ store.completedTasks.length }} 已完成
      </span>
    </div>

    <!-- Task list -->
    <div class="task-container" v-if="filteredTasks.length > 0">
      <TaskItem
        v-for="task in filteredTasks"
        :key="task.id"
        :task="task"
        @start="store.startTask"
        @cancel="store.cancelTask"
        @remove="store.removeTask"
        @retry="store.startTask"
      />
    </div>

    <!-- Empty state -->
    <div class="empty-state" v-else>
      <div class="empty-icon">
        <ListTodo :size="48" :stroke-width="1.2" />
      </div>
      <p class="empty-title">暂无下载任务</p>
      <p class="empty-desc">点击「添加任务」或通过猫抓扩展发送链接</p>
      <button class="btn btn-primary" @click="showAddDialog = true">
        <Plus :size="16" :stroke-width="2" />
        添加任务
      </button>
    </div>

    <!-- Add task dialog -->
    <AddTaskDialog v-model="showAddDialog" @add="store.addTask" />
  </div>
</template>

<style scoped>
.download-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 14px 18px 12px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  flex-shrink: 0;
  gap: 8px;
}

.toolbar-left, .toolbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.summary {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.summary-text {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 500;
}

.summary-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 99px;
  letter-spacing: 0.2px;
}

.summary-active {
  background: var(--blue-subtle);
  color: #93B4FF;
  border: 1px solid rgba(79, 124, 247, 0.25);
}

.summary-done {
  background: var(--green-subtle);
  color: var(--green);
  border: 1px solid rgba(52, 211, 153, 0.25);
}

.task-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 4px;
  padding-bottom: 8px;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.empty-icon {
  width: 88px;
  height: 88px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 24px;
  background: linear-gradient(160deg, rgba(99, 102, 241, 0.12), rgba(59, 130, 246, 0.04));
  border: 1px solid var(--border-light);
  color: #7B95D6;
  margin-bottom: 10px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.empty-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.empty-desc {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 12.5px;
  font-weight: 500;
  border-radius: var(--radius-md);
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
  user-select: none;
}

.btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btn:active:not(:disabled) {
  transform: scale(0.97);
}

.btn-primary {
  background: var(--accent-gradient);
  color: white;
  font-weight: 600;
  box-shadow: 0 2px 10px rgba(79, 124, 247, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(1.1);
  box-shadow: 0 3px 16px rgba(79, 124, 247, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
}

.btn-ghost:hover:not(:disabled) {
  background: rgba(148, 163, 184, 0.1);
  color: var(--text-primary);
}

/* Custom filter dropdown */
.filter-select {
  position: relative;
}

.concurrent-select {
  position: relative;
}

.concurrent-trigger {
  display: flex;
  align-items: center;
  gap: 4px;
}

.concurrent-label {
  color: var(--text-muted);
  font-size: 11px;
}

.concurrent-value {
  font-weight: 600;
  color: var(--text-secondary);
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  background: rgba(21, 30, 51, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  padding: 4px;
  min-width: 120px;
  z-index: 100;
}

.dropdown-menu-right {
  left: auto;
  right: 0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  font-size: 13px;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: left;
}

.dropdown-item:hover {
  background: rgba(148, 163, 184, 0.1);
  color: var(--text-primary);
}

.dropdown-item.active {
  color: var(--accent);
  background: var(--accent-subtle);
}

.dropdown-item-danger {
  color: var(--red);
}

.dropdown-item-danger:hover {
  background: var(--red-subtle);
  color: var(--red);
}

.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.more-wrapper {
  position: relative;
}

/* Dropdown transition */
.dropdown-enter-active {
  transition: all var(--transition-normal);
}

.dropdown-leave-active {
  transition: all var(--transition-fast);
}

.dropdown-enter-from {
  opacity: 0;
  transform: translateY(-4px);
}

.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
