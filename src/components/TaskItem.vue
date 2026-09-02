<script setup lang="ts">
import { ref } from 'vue'
import type { Task } from '../stores/download'
import { Play, Pause, FolderOpen, Trash2, CheckCircle2, AlertCircle, Clock, XCircle, ExternalLink } from 'lucide-vue-next'

const props = defineProps<{
  task: Task
}>()

const emit = defineEmits<{
  start: [id: string]
  cancel: [id: string]
  remove: [id: string]
  retry: [id: string]
}>()

const showConfirm = ref(false)

const statusConfig: Record<string, { label: string; icon: typeof CheckCircle2; color: string; bg: string; borderColor: string }> = {
  pending: { label: '等待中', icon: Clock, color: 'var(--text-muted)', bg: 'var(--gray-subtle)', borderColor: 'var(--gray)' },
  downloading: { label: '下载中', icon: Play, color: 'var(--accent)', bg: 'var(--blue-subtle)', borderColor: 'var(--accent)' },
  completed: { label: '已完成', icon: CheckCircle2, color: 'var(--green)', bg: 'var(--green-subtle)', borderColor: 'var(--green)' },
  failed: { label: '失败', icon: AlertCircle, color: 'var(--red)', bg: 'var(--red-subtle)', borderColor: 'var(--red)' },
  cancelled: { label: '已取消', icon: XCircle, color: 'var(--yellow)', bg: 'var(--yellow-subtle)', borderColor: 'var(--yellow)' }
}

function getStatus(status: string) {
  return statusConfig[status] || statusConfig.pending
}

function openFolder() {
  if (props.task.savePath) {
    window.api.openFolder(props.task.savePath)
  }
}

function openWebpage() {
  if (props.task.webpageUrl) {
    window.api.openExternal(props.task.webpageUrl)
  }
}

const confirmUp = ref(false)

// Popover is clipped by the scroll container when opening downward near its bottom edge,
// so flip it upward when there is not enough room below the delete button.
function confirmDelete(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  confirmUp.value = window.innerHeight - rect.bottom < 120
  showConfirm.value = true
}

function cancelDelete() {
  showConfirm.value = false
  confirmUp.value = false
}

function executeDelete() {
  emit('remove', props.task.id)
  showConfirm.value = false
}
</script>

<template>
  <div class="task-item" :style="{ '--status-border': getStatus(task.status).borderColor }">
    <div class="task-header">
      <div class="task-name">
        <span class="name-text">{{ task.saveName || '未命名' }}</span>
        <span
          class="status-badge"
          :style="{ color: getStatus(task.status).color, background: getStatus(task.status).bg }"
        >
          <component :is="getStatus(task.status).icon" :size="12" :stroke-width="2" />
          {{ getStatus(task.status).label }}
        </span>
      </div>
      <div class="task-actions">
        <button
          v-if="task.status === 'pending' || task.status === 'failed' || task.status === 'cancelled'"
          class="action-btn"
          title="开始"
          @click="emit('start', task.id)"
        >
          <Play :size="14" :stroke-width="2" />
        </button>
        <button
          v-if="task.status === 'downloading'"
          class="action-btn action-warning"
          title="暂停"
          @click="emit('cancel', task.id)"
        >
          <Pause :size="14" :stroke-width="2" />
        </button>
        <button
          v-if="task.savePath"
          class="action-btn action-success"
          title="打开目录"
          @click="openFolder"
        >
          <FolderOpen :size="14" :stroke-width="2" />
        </button>
        <button
          class="action-btn"
          :disabled="!task.webpageUrl"
          :title="task.webpageUrl ? '打开原网页' : '无来源网页'"
          @click="openWebpage"
        >
          <ExternalLink :size="14" :stroke-width="2" />
        </button>
        <div class="delete-wrapper">
          <button
            class="action-btn action-danger"
            title="删除"
            @click="confirmDelete"
          >
            <Trash2 :size="14" :stroke-width="2" />
          </button>
          <Transition name="popconfirm">
            <div v-if="showConfirm" class="confirm-popover" :class="{ 'confirm-popover-up': confirmUp }">
              <span class="confirm-text">确定删除此任务？</span>
              <div class="confirm-actions">
                <button class="confirm-btn confirm-cancel" @click="cancelDelete">取消</button>
                <button class="confirm-btn confirm-delete" @click="executeDelete">删除</button>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <!-- Progress bar -->
    <div class="task-progress" v-if="task.status === 'downloading'">
      <div class="progress-bar">
        <div
          class="progress-fill"
          :style="{ width: Math.min(task.progress, 100) + '%' }"
        />
      </div>
      <div class="progress-info" v-if="task.status === 'downloading'">
        <span class="progress-stat stat-speed">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
          {{ task.speed || '--' }}
        </span>
        <span class="progress-stat stat-size">{{ task.fileSize || '--' }}</span>
        <span class="progress-stat stat-eta">ETA {{ task.eta || '--' }}</span>
        <span v-if="task.fragCurrent && task.fragTotal" class="progress-stat stat-frag">分片 {{ task.fragCurrent }}/{{ task.fragTotal }}</span>
      </div>
    </div>

    <!-- Error message -->
    <div class="task-error" v-if="task.status === 'failed' && task.error">
      <AlertCircle :size="13" :stroke-width="2" />
      {{ task.error }}
    </div>
  </div>
</template>

<style scoped>
.task-item {
  position: relative;
  flex-shrink: 0;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.02), transparent), var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 6px 12px;
  transition: all var(--transition-normal);
  box-shadow: var(--shadow-sm);
}

/* Status accent strip, rounded with the card */
.task-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--status-border);
  opacity: 0.85;
  border-radius: var(--radius-lg) 0 0 var(--radius-lg);
}

.task-item:hover {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), transparent), var(--bg-card-hover);
  border-color: var(--border-light);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
  z-index: 10;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.task-name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.name-text {
  font-weight: 500;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 480px;
  color: var(--text-primary);
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
  letter-spacing: 0.2px;
  border: 1px solid color-mix(in srgb, var(--status-border) 30%, transparent);
}

.task-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: all var(--transition-fast);
}

/* A disabled button still matches :hover, so exclude it to keep it visually dead */
.action-btn:hover:not(:disabled) {
  background: var(--accent-subtle);
  color: var(--accent);
}

.action-btn:active {
  transform: scale(0.92);
}

.action-warning:hover {
  background: var(--yellow-subtle);
  color: var(--yellow);
}

.action-success:hover {
  background: var(--green-subtle);
  color: var(--green);
}

.action-danger:hover {
  background: var(--red-subtle);
  color: var(--red);
}

.action-btn:disabled {
  opacity: 0.4;
  color: var(--text-muted);
  cursor: not-allowed;
}

.delete-wrapper {
  position: relative;
}

.confirm-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  background: rgba(21, 30, 51, 0.95);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  box-shadow: var(--shadow-lg), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  z-index: 100;
  width: 200px;
}

.confirm-popover-up {
  top: auto;
  bottom: calc(100% + 6px);
}

.confirm-text {
  font-size: 13px;
  color: var(--text-primary);
  display: block;
  margin-bottom: 10px;
}

.confirm-actions {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}

.confirm-btn {
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 500;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.confirm-cancel {
  background: transparent;
  color: var(--text-secondary);
}

.confirm-cancel:hover {
  background: var(--bg-card);
  color: var(--text-primary);
}

.confirm-delete {
  background: var(--red);
  color: white;
}

.confirm-delete:hover {
  background: #DC2626;
}

.task-progress {
  margin-top: 6px;
}

.progress-bar {
  height: 5px;
  background: rgba(148, 163, 184, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent-gradient);
  border-radius: 3px;
  transition: width 0.3s ease;
  position: relative;
  box-shadow: 0 0 10px rgba(79, 124, 247, 0.4);
}

.progress-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
  animation: shimmer 1.8s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.progress-info {
  display: flex;
  gap: 12px;
  margin-top: 4px;
  align-items: center;
  flex-wrap: wrap;
}

.progress-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.stat-speed {
  min-width: 96px;
}

.stat-size {
  min-width: 72px;
}

.stat-eta {
  min-width: 84px;
}

.stat-frag {
  min-width: 72px;
}

.task-error {
  margin-top: 6px;
  font-size: 12px;
  color: var(--red);
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--red-subtle);
  border: 1px solid rgba(248, 113, 113, 0.2);
  border-radius: var(--radius-sm);
  padding: 5px 9px;
}

/* Popconfirm transition */
.popconfirm-enter-active {
  transition: all var(--transition-normal);
}

.popconfirm-leave-active {
  transition: all var(--transition-fast);
}

.popconfirm-enter-from {
  opacity: 0;
  transform: translateY(-4px) scale(0.95);
}

.popconfirm-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.95);
}
</style>
