<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Task } from '../stores/download'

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
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    title="添加下载任务"
    width="560px"
    :close-on-click-modal="false"
  >
    <el-form label-width="90px" label-position="left">
      <el-form-item label="下载链接" required>
        <el-input
          v-model="form.url"
          placeholder="输入 m3u8 / 视频链接"
          type="textarea"
          :rows="2"
        />
      </el-form-item>

      <el-form-item label="保存名称">
        <el-input v-model="form.saveName" placeholder="文件名（不含扩展名）" />
      </el-form-item>

      <el-form-item label="保存目录">
        <div class="input-with-btn">
          <el-input v-model="form.savePath" placeholder="留空则使用默认目录" readonly />
          <el-button @click="selectSavePath">浏览</el-button>
        </div>
      </el-form-item>

      <el-form-item label="请求头">
        <el-input
          v-model="form.headers"
          type="textarea"
          :rows="2"
          placeholder="每行一个，格式: Key: Value&#10;例如: Referer: https://example.com"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSubmit" :disabled="!form.url.trim()">
        添加
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.input-with-btn {
  display: flex;
  gap: 8px;
  width: 100%;
}

.input-with-btn .el-input {
  flex: 1;
}
</style>
