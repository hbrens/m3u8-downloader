import { reactive } from 'vue'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info' | 'warning'
}

export interface ToastApi {
  show(message: string, type?: Toast['type'], duration?: number): void
  success(message: string, duration?: number): void
  error(message: string, duration?: number): void
  info(message: string, duration?: number): void
  warning(message: string, duration?: number): void
}

const toasts = reactive<Toast[]>([])
let nextId = 0

function createToast() {
  return {
    show(message: string, type: Toast['type'] = 'info', duration = 3000) {
      const id = nextId++
      toasts.push({ id, message, type })
      setTimeout(() => {
        const idx = toasts.findIndex(t => t.id === id)
        if (idx !== -1) toasts.splice(idx, 1)
      }, duration)
    },
    success(message: string, duration?: number) {
      this.show(message, 'success', duration)
    },
    error(message: string, duration?: number) {
      this.show(message, 'error', duration)
    },
    info(message: string, duration?: number) {
      this.show(message, 'info', duration)
    },
    warning(message: string, duration?: number) {
      this.show(message, 'warning', duration)
    }
  }
}

export { createToast, toasts }
export type { Toast }
