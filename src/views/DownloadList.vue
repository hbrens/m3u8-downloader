<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDownloadStore, type Task } from '../stores/download'
import AddTaskDialog from '../components/AddTaskDialog.vue'
import TaskItem from '../components/TaskItem.vue'
import { ElNotification } from 'element-plus'

const store = useDownloadStore()
const showAddDialog = ref(false)
const filterStatus = ref<string>('all')
const debugInfo = ref<string>('等待协议数据...')

onMounted(async () => {
  await store.loadTasks()

  // 显示启动参数调试用
  const argv = (window as any).process?.argv || []
  debugInfo.value = `启动参数: ${JSON.stringify(argv)}`

  window.api.onAddTask((task: Task) => {
    debugInfo.value = `收到任务: ${JSON.stringify(task).slice(0, 200)}`
    ElNotification({
      title: '收到协议任务',
      message: `URL: ${task.url?.slice(0, 50) || 'empty'}...`,
      type: 'success',
      duration: 5000
    })
    store.addTask(task)
  })

  window.api.onDownloadProgress((progress) => {
    store.updateProgress(progress)
  })
})

onUnmounted(() => {
  window.api.removeAllListeners('add-task')
  window.api.removeAllListeners('download-progress')
})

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
}

function handleClearAll() {
  store.clearAll()
}

function testProtocol() {
  const testUrl = 'm3u8dl://"https://example.com/video.m3u8" --save-name "test"'
  debugInfo.value = `测试协议: ${testUrl}`
  const testTask = {
    id: Date.now().toString(),
    url: 'https://example.com/video.m3u8',
    saveName: 'test',
    savePath: '',
    headers: {},
    rawArgs: '',
    status: 'pending' as const,
    progress: 0,
    speed: '',
    eta: '',
    fileSize: '',
    error: '',
    createdAt: Date.now()
  }
  store.addTask(testTask)
  ElNotification({
    title: '测试任务已添加',
    message: '手动测试成功',
    type: 'success'
  })
}
</script>

<template>
  <div class="download-list">
    <!-- Toolbar -->
    <div class="toolbar">
      <div class="toolbar-left">
        <el-button type="primary" @click="showAddDialog = true">
          <el-icon><Plus /></el-icon>
          添加任务
        </el-button>
        <el-button @click="handleStartAll" :disabled="store.pendingTasks.length === 0">
          <el-icon><VideoPlay /></el-icon>
          全部开始
        </el-button>
        <el-button @click="handleCancelAll" :disabled="store.downloadingTasks.length === 0">
          <el-icon><VideoPause /></el-icon>
          全部暂停
        </el-button>
        <el-button type="warning" size="small" @click="testProtocol">
          测试协议
        </el-button>
      </div>
      <div class="toolbar-right">
        <el-select v-model="filterStatus" style="width: 120px" size="default">
          <el-option label="全部" value="all" />
          <el-option label="等待中" value="pending" />
          <el-option label="下载中" value="downloading" />
          <el-option label="已完成" value="completed" />
          <el-option label="失败" value="failed" />
        </el-select>
        <el-dropdown trigger="click">
          <el-button>
            <el-icon><More /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="handleClearCompleted">清除已完成</el-dropdown-item>
              <el-dropdown-item @click="handleClearAll" divided>
                <span style="color: var(--el-color-danger)">清除全部</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <!-- Debug info -->
    <div style="background: #f0f0f0; padding: 8px; font-size: 11px; font-family: monospace; margin-bottom: 8px; max-height: 60px; overflow: auto;">
      {{ debugInfo }}
    </div>
    <div class="summary">
      <span>共 {{ store.tasks.length }} 个任务</span>
      <span v-if="store.downloadingTasks.length > 0" class="summary-active">
        · {{ store.downloadingTasks.length }} 个下载中
      </span>
      <span v-if="store.completedTasks.length > 0" class="summary-done">
        · {{ store.completedTasks.length }} 个已完成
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
      <el-empty description="暂无下载任务">
        <el-button type="primary" @click="showAddDialog = true">添加任务</el-button>
      </el-empty>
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
  padding: 16px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.toolbar-left, .toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 12px;
  flex-shrink: 0;
}

.summary-active {
  color: var(--el-color-primary);
}

.summary-done {
  color: var(--el-color-success);
}

.task-container {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
