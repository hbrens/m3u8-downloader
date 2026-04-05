<script setup lang="ts">
import { ref, onMounted, inject } from 'vue'
import { FolderOpen, FolderSearch, Save, Link2, Info, RotateCcw, ExternalLink } from 'lucide-vue-next'
import type { ToastApi } from '../composables/useToast'

const toast = inject<ToastApi>('toast')!

const settings = ref({
  savePath: ''
})

const ytdlpStatus = ref<{ available: boolean; version: string }>({
  available: false,
  version: ''
})

const loading = ref(false)

const catCatchTemplate = '"${url}" --save-name "${title}" ${referer|exists:--headers "Referer:*"}'

onMounted(async () => {
  const saved = await window.api.getSettings()
  if (saved) {
    settings.value = { ...settings.value, ...saved }
  }
  await checkYtdlp()
})

async function checkYtdlp() {
  ytdlpStatus.value = await window.api.checkYtdlp()
}

async function selectSavePath() {
  const path = await window.api.selectDirectory()
  if (path) {
    settings.value.savePath = path
  }
}

async function saveSettings() {
  loading.value = true
  try {
    await window.api.saveSettings(settings.value)
    toast.success('设置已保存')
  } catch {
    toast.error('保存设置失败')
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  const result = await window.api.registerProtocol()
  if (result.success) {
    toast.success(result.message)
  } else {
    toast.error(result.message)
  }
}

async function handleUnregister() {
  const result = await window.api.unregisterProtocol()
  if (result.success) {
    toast.success(result.message)
  } else {
    toast.error(result.message)
  }
}

function openSaveFolder() {
  if (settings.value.savePath) {
    window.api.openFolder(settings.value.savePath)
  }
}
</script>

<template>
  <div class="settings-page">
    <h2 class="page-title">设置</h2>

    <div class="settings-section">
      <h3 class="section-title">
        <FolderOpen :size="16" :stroke-width="2" />
        存储设置
      </h3>
      <div class="settings-card">
        <div class="setting-row">
          <label class="setting-label">默认保存目录</label>
          <div class="input-group">
            <input
              v-model="settings.savePath"
              class="form-input"
              placeholder="选择下载保存目录"
              readonly
            />
            <button class="btn btn-outline" @click="selectSavePath">
              <FolderSearch :size="14" :stroke-width="2" />
              浏览
            </button>
            <button
              class="btn btn-outline"
              @click="openSaveFolder"
              :disabled="!settings.savePath"
            >
              <ExternalLink :size="14" :stroke-width="2" />
              打开
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">
        <Link2 :size="16" :stroke-width="2" />
        yt-dlp 配置
      </h3>
      <div class="settings-card">
        <div class="setting-row">
          <label class="setting-label">yt-dlp 状态</label>
          <div class="ytdlp-status">
            <span
              class="status-dot"
              :class="ytdlpStatus.available ? 'status-ok' : 'status-error'"
            />
            <span v-if="ytdlpStatus.available" class="status-text status-ok-text">
              yt-dlp {{ ytdlpStatus.version }}
            </span>
            <span v-else class="status-text status-error-text">
              yt-dlp 未找到或不可用
            </span>
            <button class="btn btn-ghost btn-sm" @click="checkYtdlp">
              <RotateCcw :size="13" :stroke-width="2" />
              重新检测
            </button>
          </div>
        </div>
        <div class="setting-actions">
          <button class="btn btn-primary" @click="saveSettings" :disabled="loading">
            <Save :size="15" :stroke-width="2" />
            保存设置
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">
        <Info :size="16" :stroke-width="2" />
        协议注册
      </h3>
      <div class="settings-card">
        <p class="setting-desc">
          注册 <code class="code">m3u8dl://</code> 自定义协议后，猫抓浏览器扩展可通过该协议拉起本应用并自动添加下载任务。
        </p>
        <div class="protocol-actions">
          <button class="btn btn-success" @click="handleRegister">
            注册 m3u8dl:// 协议
          </button>
          <button class="btn btn-danger-outline" @click="handleUnregister">
            取消注册
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">
        <ExternalLink :size="16" :stroke-width="2" />
        猫抓配置说明
      </h3>
      <div class="settings-card hint-card">
        <p class="hint-text">在猫抓扩展的「自定义协议」设置中：</p>
        <ul class="hint-list">
          <li><strong>协议名：</strong><code class="code">m3u8dl</code></li>
          <li><strong>参数模板：</strong></li>
        </ul>
        <textarea
          readonly
          class="form-input form-textarea hint-code"
          rows="2"
          :model-value="catCatchTemplate"
        />
        <p class="hint-note">
          猫抓会将参数 base64 编码后通过 <code class="code">m3u8dl://&lt;base64&gt;</code> 协议发送给本应用。
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-page {
  padding: 20px 28px;
  overflow-y: auto;
  height: 100%;
  padding-right: 16px;
}

.page-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 24px;
}

.settings-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.settings-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 20px;
}

.setting-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.setting-row:last-child {
  margin-bottom: 0;
}

.setting-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.setting-desc {
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 14px;
}

.setting-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.input-group {
  display: flex;
  gap: 8px;
  width: 100%;
}

.input-group .form-input {
  flex: 1;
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

.ytdlp-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-ok {
  background: var(--green);
  box-shadow: 0 0 8px rgba(34, 197, 94, 0.4);
}

.status-error {
  background: var(--red);
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.4);
}

.status-text {
  font-size: 13px;
  font-weight: 500;
}

.status-ok-text {
  color: var(--green);
}

.status-error-text {
  color: var(--red);
}

.protocol-actions {
  display: flex;
  gap: 10px;
}

.hint-card {
  font-size: 14px;
}

.hint-text {
  color: var(--text-secondary);
  margin-bottom: 8px;
  line-height: 1.5;
}

.hint-list {
  color: var(--text-secondary);
  padding-left: 20px;
  margin: 6px 0 12px;
}

.hint-list li {
  margin-bottom: 4px;
  line-height: 1.5;
}

.hint-code {
  font-family: var(--font-mono) !important;
  font-size: 12.5px;
  margin-bottom: 10px;
}

.hint-note {
  color: var(--text-muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.code {
  background: var(--bg-elevated);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12.5px;
  font-family: var(--font-mono);
  color: var(--accent);
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: 13px;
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

.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}

.btn-primary {
  background: var(--accent);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-success {
  background: var(--green);
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #16A34A;
}

.btn-danger-outline {
  background: transparent;
  color: var(--red);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.btn-danger-outline:hover:not(:disabled) {
  background: var(--red-subtle);
  border-color: var(--red);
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
</style>
