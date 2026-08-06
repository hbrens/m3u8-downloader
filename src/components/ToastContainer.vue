<script setup lang="ts">
import { toasts } from '../composables/useToast'
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-vue-next'

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle
}

const colorMap = {
  success: 'var(--green)',
  error: 'var(--red)',
  info: 'var(--blue)',
  warning: 'var(--yellow)'
}
</script>

<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast-item"
          :style="{ '--toast-color': colorMap[toast.type] }"
        >
          <component :is="iconMap[toast.type]" :size="16" :stroke-width="2" class="toast-icon" />
          <span class="toast-message">{{ toast.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-container {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}

.toast-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 15px;
  background: rgba(21, 30, 51, 0.92);
  border: 1px solid var(--border-light);
  border-left: 3px solid var(--toast-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  font-size: 13px;
  color: var(--text-primary);
  min-width: 240px;
  max-width: 380px;
  pointer-events: auto;
  backdrop-filter: blur(16px);
}

.toast-icon {
  color: var(--toast-color);
  flex-shrink: 0;
}

.toast-message {
  line-height: 1.4;
}

.toast-enter-active {
  transition: all var(--transition-normal);
}

.toast-leave-active {
  transition: all var(--transition-normal);
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(30px) scale(0.96);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(30px) scale(0.96);
}
</style>
