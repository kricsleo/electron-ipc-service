import type { IpcServices } from '../../../src/main/ipc.ts'
import { createIpcRendererClient, defineMiddleware, initializeIpcRendererServices } from 'electron-ipc-service/renderer'
import { reactive } from 'vue'

export const ipc = createIpcRendererClient<IpcServices>()

export const toastMessages = reactive<string[]>([])

class UiService {
  showToast(message: string) {
    toastMessages.push(`[${new Date().toLocaleTimeString()}] ${message}`)
    return 'pk'
  }
}

const logger = defineMiddleware(async (ctx, next) => {
  console.warn(`[renderer] calling ${ctx.service}.${ctx.method}`, ctx.args)
  const result = await next()
  console.warn(`[renderer] result from ${ctx.service}.${ctx.method}`, result)
  return result
})

export const rendererServices = initializeIpcRendererServices({
  ui: new UiService(),
}, {
  middleware: [logger],
})
export type RendererIpcServices = typeof rendererServices
