<script setup lang="ts">
import type { Task } from '../stores/download'

const props = defineProps<{
  task: Task
}>()

const emit = defineEmits<{
  start: [id: string]
  cancel: [id: string]
  remove: [id: string]
  retry: [id: string]
}>()

const statusMap: Record<string, { label: string; type: string }> = {
  pending: { label: '等待中', type: 'info' },
  downloading: { label: '下载中', type: '' },
  completed: { label: '已完成', type: 'success' },
  failed: { label: '失败', type: 'danger' },
  cancelled: { label: '已取消', type: 'warning' }
}

function getStatusInfo(status: string) {
  return statusMap[status] || { label: status, type: 'info' }
}

function openFolder() {
  if (props.task.savePath) {
    window.api.openFolder(props.task.savePath)
  }
}

function truncateUrl(url: string, max = 80): string {
  if (url.length <= max) return url
  return url.substring(0, max) + '...'
}
</script>

<template>
  <div class="task-item" :class="'status-' + task.status">
    <div class="task-header">
      <div class="task-name">
        <span class="name-text">{{ task.saveName || '未命名' }}</span>
        <el-tag :type="getStatusInfo(task.status).type as any" size="small" class="status-tag">
          {{ getStatusInfo(task.status).label }}
        </el-tag>
      </div>
      <div class="task-actions">
        <el-button
          v-if="task.status === 'pending' || task.status === 'failed' || task.status === 'cancelled'"
          size="small"
          type="primary"
          text
          @click="emit('start', task.id)"
        >
          <el-icon><VideoPlay /></el-icon>
        </el-button>
        <el-button
          v-if="task.status === 'downloading'"
          size="small"
          type="warning"
          text
          @click="emit('cancel', task.id)"
        >
          <el-icon><VideoPause /></el-icon>
        </el-button>
        <el-button
          v-if="task.savePath"
          size="small"
          type="success"
          text
          @click="openFolder"
          title="打开目录"
        >
          <el-icon><FolderOpened /></el-icon>
        </el-button>
        <el-popconfirm
          title="确定删除此任务？"
          @confirm="emit('remove', task.id)"
          confirm-button-text="删除"
          cancel-button-text="取消"
        >
          <template #reference>
            <el-button size="small" type="danger" text>
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-popconfirm>
      </div>
    </div>

    <div class="task-url">{{ truncateUrl(task.url) }}</div>

    <!-- Progress bar for downloading -->
    <div class="task-progress" v-if="task.status === 'downloading' || task.progress > 0">
      <el-progress
        :percentage="Math.round(task.progress)"
        :status="task.status === 'completed' ? 'success' : task.status === 'failed' ? 'exception' : undefined"
        :stroke-width="6"
      />
      <div class="progress-info" v-if="task.status === 'downloading'">
        <span v-if="task.speed">{{ task.speed }}</span>
        <span v-if="task.fileSize">{{ task.fileSize }}</span>
        <span v-if="task.eta">ETA {{ task.eta }}</span>
        <span v-if="task.fragCurrent && task.fragTotal">分片 {{ task.fragCurrent }}/{{ task.fragTotal }}</span>
      </div>
    </div>

    <!-- Error message -->
    <div class="task-error" v-if="task.status === 'failed' && task.error">
      {{ task.error }}
    </div>
  </div>
</template>

<style scoped>
.task-item {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 12px 16px;
  transition: border-color 0.2s;
}

.task-item:hover {
  border-color: var(--el-border-color);
}

.task-item.status-downloading {
  border-left: 3px solid var(--el-color-primary);
}

.task-item.status-completed {
  border-left: 3px solid var(--el-color-success);
}

.task-item.status-failed {
  border-left: 3px solid var(--el-color-danger);
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.task-name {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.name-text {
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 500px;
}

.status-tag {
  flex-shrink: 0;
}

.task-actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
}

.task-url {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  word-break: break-all;
}

.task-progress {
  margin-top: 8px;
}

.progress-info {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.task-error {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-color-danger);
}
</style>
