<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const settings = ref({
  savePath: '',
  ytdlpPath: 'yt-dlp',
  maxConcurrent: 3,
  extraArgs: ''
})

const ytdlpStatus = ref<{ available: boolean; version: string }>({
  available: false,
  version: ''
})

const loading = ref(false)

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

async function selectYtdlpPath() {
  const path = await window.api.selectFile()
  if (path) {
    settings.value.ytdlpPath = path
    await checkYtdlp()
  }
}

async function saveSettings() {
  loading.value = true
  try {
    await window.api.saveSettings(settings.value)
    ElMessage.success('设置已保存')
  } catch {
    ElMessage.error('保存设置失败')
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  const result = await window.api.registerProtocol()
  if (result.success) {
    ElMessage.success(result.message)
  } else {
    ElMessage.error(result.message)
  }
}

async function handleUnregister() {
  const result = await window.api.unregisterProtocol()
  if (result.success) {
    ElMessage.success(result.message)
  } else {
    ElMessage.error(result.message)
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
    <h2>设置</h2>

    <el-form label-width="140px" label-position="left" class="settings-form">
      <!-- Save Path -->
      <el-form-item label="默认保存目录">
        <div class="input-with-btn">
          <el-input v-model="settings.savePath" placeholder="选择下载保存目录" readonly />
          <el-button @click="selectSavePath">浏览</el-button>
          <el-button @click="openSaveFolder" :disabled="!settings.savePath">打开</el-button>
        </div>
      </el-form-item>

      <!-- yt-dlp path -->
      <el-form-item label="yt-dlp 路径">
        <div class="input-with-btn">
          <el-input v-model="settings.ytdlpPath" placeholder="yt-dlp 可执行文件路径" />
          <el-button @click="selectYtdlpPath">浏览</el-button>
          <el-button @click="checkYtdlp">检测</el-button>
        </div>
        <div class="ytdlp-status">
          <el-tag v-if="ytdlpStatus.available" type="success" size="small">
            ✓ yt-dlp {{ ytdlpStatus.version }}
          </el-tag>
          <el-tag v-else type="danger" size="small">
            ✗ yt-dlp 未找到或不可用
          </el-tag>
        </div>
      </el-form-item>

      <!-- Max concurrent -->
      <el-form-item label="最大并发下载数">
        <el-input-number v-model="settings.maxConcurrent" :min="1" :max="10" />
      </el-form-item>

      <!-- Extra args -->
      <el-form-item label="额外 yt-dlp 参数">
        <el-input
          v-model="settings.extraArgs"
          placeholder="例如: --proxy http://127.0.0.1:7890 --format bestvideo+bestaudio"
          type="textarea"
          :rows="2"
        />
      </el-form-item>

      <!-- Save button -->
      <el-form-item>
        <el-button type="primary" @click="saveSettings" :loading="loading">保存设置</el-button>
      </el-form-item>
    </el-form>

    <!-- Protocol Registration -->
    <el-divider />
    <h3>协议注册</h3>
    <p class="protocol-desc">
      注册 <code>ytdlp://</code> 自定义协议后，猫抓浏览器扩展可通过该协议拉起本应用并自动添加下载任务。
    </p>

    <div class="protocol-actions">
      <el-button type="success" @click="handleRegister">注册 ytdlp:// 协议</el-button>
      <el-button type="danger" plain @click="handleUnregister">取消注册</el-button>
    </div>

    <!-- Cat Catch config hint -->
    <el-divider />
    <h3>猫抓配置说明</h3>
    <div class="hint-box">
      <p>在猫抓扩展的「自定义协议」设置中：</p>
      <ul>
        <li><strong>协议名：</strong><code>ytdlp</code></li>
        <li><strong>参数模板：</strong></li>
      </ul>
      <el-input
        readonly
        type="textarea"
        :rows="2"
        model-value='"${url}" --save-name "${title}" ${referer|exists:&apos;--headers "Referer:*"&apos;}'
      />
      <p style="margin-top: 8px; color: var(--el-text-color-secondary); font-size: 13px;">
        猫抓会将参数 base64 编码后通过 <code>ytdlp://&lt;base64&gt;</code> 协议发送给本应用。
      </p>
    </div>
  </div>
</template>

<style scoped>
.settings-page {
  padding: 16px 24px;
  overflow-y: auto;
  height: 100%;
}

h2 {
  margin: 0 0 20px 0;
  font-size: 20px;
}

h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.settings-form {
  max-width: 700px;
}

.input-with-btn {
  display: flex;
  gap: 8px;
  width: 100%;
}

.input-with-btn .el-input {
  flex: 1;
}

.ytdlp-status {
  margin-top: 6px;
}

.protocol-desc {
  font-size: 14px;
  color: var(--el-text-color-regular);
  margin-bottom: 12px;
}

.protocol-actions {
  display: flex;
  gap: 12px;
}

.hint-box {
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  padding: 16px;
  font-size: 14px;
}

.hint-box ul {
  padding-left: 20px;
  margin: 8px 0;
}

.hint-box li {
  margin-bottom: 4px;
}

.hint-box code {
  background: var(--el-fill-color);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 13px;
}
</style>
