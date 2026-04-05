<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Task } from '../stores/download'
import { X } from 'lucide-vue-next'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  add: [task: Task]
}>()

const dialogVisible = ref(props.modelValue)
watch(() => props.modelValue, (v) => { dialogVisible.value = v })
watch(dialogVisible, (v) => { emit('update:modelValue', v) })

const form = ref({
  url: '',
  saveName: '',
  savePath: '',
  headers: ''
})

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
}

function parseHeaders(raw: string): Record<string, string> {
  const headers: Record<string, string> = {}
  if (!raw.trim()) return headers
  const lines = raw.split('\n')
  for (const line of lines) {
    const idx = line.indexOf(':')
    if (idx > 0) {
      headers[line.substring(0, idx).trim()] = line.substring(idx + 1).trim()
    }
  }
  return headers
}

async function handleSubmit() {
  if (!form.value.url.trim()) return

  let savePath = form.value.savePath.trim()
  if (!savePath) {
    const settings = await window.api.getSettings()
    savePath = settings.savePath || ''
  }

  const task: Task = {
    id: generateId(),
    url: form.value.url.trim(),
    saveName: form.value.saveName.trim() || 'video',
    savePath,
    headers: parseHeaders(form.value.headers),
    rawArgs: '',
    status: 'pending',
    progress: 0,
    speed: '',
    eta: '',
    fileSize: '',
    error: '',
    createdAt: Date.now()
  }

  emit('add', task)
  dialogVisible.value = false
  resetForm()
}

function resetForm() {
  form.value = { url: '', saveName: '', savePath: '', headers: '' }
}

async function selectSavePath() {
  const path = await window.api.selectDirectory()
  if (path) {
    form.value.savePath = path
  }
}

function handleBackdropClick(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    dialogVisible.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="dialogVisible" class="modal-backdrop" @click="handleBackdropClick">
        <div class="modal-panel">
          <div class="modal-header">
            <h3 class="modal-title">添加下载任务</h3>
            <button class="modal-close" @click="dialogVisible = false">
              <X :size="18" :stroke-width="2" />
            </button>
          </div>

          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">下载链接 <span class="required">*</span></label>
              <textarea
                v-model="form.url"
                class="form-input form-textarea"
                placeholder="输入 m3u8 / 视频链接"
                rows="2"
              />
            </div>

            <div class="form-group">
              <label class="form-label">保存名称</label>
              <input
                v-model="form.saveName"
                class="form-input"
                placeholder="文件名（不含扩展名）"
              />
            </div>

            <div class="form-group">
              <label class="form-label">保存目录</label>
              <div class="input-group">
                <input
                  v-model="form.savePath"
                  class="form-input"
                  placeholder="留空则使用默认目录"
                  readonly
                />
                <button class="btn btn-outline" @click="selectSavePath">浏览</button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">请求头</label>
              <textarea
                v-model="form.headers"
                class="form-input form-textarea"
                placeholder="每行一个，格式: Key: Value&#10;例如: Referer: https://example.com"
                rows="2"
              />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-ghost" @click="dialogVisible = false">取消</button>
            <button
              class="btn btn-primary"
              @click="handleSubmit"
              :disabled="!form.url.trim()"
            >
              添加
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: var(--bg-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xl);
  width: 520px;
  max-width: calc(100vw - 48px);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 0;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.modal-close {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-close:hover {
  color: var(--text-primary);
  background: var(--bg-card);
}

.modal-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.modal-footer {
  padding: 0 24px 20px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.required {
  color: var(--red);
}

.form-input {
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 9px 12px;
  font-size: 13.5px;
  color: var(--text-primary);
  outline: none;
  transition: border-color var(--transition-fast);
  width: 100%;
}

.form-input:focus {
  border-color: var(--border-focus);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.form-input::placeholder {
  color: var(--text-muted);
}

.form-input[readonly] {
  color: var(--text-secondary);
  cursor: default;
}

.form-textarea {
  resize: vertical;
  min-height: 56px;
  line-height: 1.5;
}

.input-group {
  display: flex;
  gap: 8px;
  width: 100%;
}

.input-group .form-input {
  flex: 1;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13.5px;
  font-weight: 500;
  border-radius: var(--radius-md);
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
  user-select: none;
}

.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--accent);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
}

.btn-ghost:hover:not(:disabled) {
  background: var(--bg-card);
  color: var(--text-primary);
}

.btn-outline {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-outline:hover:not(:disabled) {
  background: var(--bg-card);
  color: var(--text-primary);
  border-color: var(--text-muted);
}

/* Modal transitions */
.modal-enter-active {
  transition: opacity var(--transition-normal);
}

.modal-enter-active .modal-panel {
  transition: transform var(--transition-normal), opacity var(--transition-normal);
}

.modal-leave-active {
  transition: opacity var(--transition-fast);
}

.modal-leave-active .modal-panel {
  transition: transform var(--transition-fast), opacity var(--transition-fast);
}

.modal-enter-from {
  opacity: 0;
}

.modal-enter-from .modal-panel {
  opacity: 0;
  transform: scale(0.95) translateY(8px);
}

.modal-leave-to {
  opacity: 0;
}

.modal-leave-to .modal-panel {
  opacity: 0;
  transform: scale(0.95) translateY(8px);
}
</style>
