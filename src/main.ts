import type { IpcMainInvokeEvent } from 'electron'
import type { IpcMainClient, IpcMainContext, IpcMessage, MiddlewareContext, ServicesOptions } from './types'
import { BrowserWindow, ipcMain } from 'electron'
import { IPC_MAIN_SERVICE_CHANNEL, IPC_RENDERER_SERVICE_CHANNEL } from './constants'
import { ipcMainContextStorage } from './context'
import { callMiddleware } from './middleware'

export { useIpcMainContext } from './context'
export { defineMiddleware } from './middleware'
export * from './types'

export function initializeIpcMainServices<T extends object>(
  services: T,
  options?: ServicesOptions,
): T {
  const middleware = options?.middleware ?? []

  ipcMain.handle(IPC_MAIN_SERVICE_CHANNEL, (event: IpcMainInvokeEvent, message: IpcMessage) => {
    const ipcContext: IpcMainContext = { sender: event.sender, event }

    return ipcMainContextStorage.run(ipcContext, () => {
      const middlewareContext: MiddlewareContext = {
        service: message.service,
        method: message.method,
        args: message.args,
      }
      return callMiddleware(middlewareContext, middleware, () => {
        // @ts-expect-error service/method should exist
        return services[message.service][message.method](...message.args)
      })
    })
  })

  return services
}

export function createIpcMainClient<T>(): IpcMainClient<T> {
  const serviceCache = new Map<string, unknown>()

  return new Proxy({} as any, {
    get(_, service: string) {
      let serviceProxy = serviceCache.get(service)
      if (!serviceProxy) {
        serviceProxy = new Proxy({}, {
          get: (_, method: string) => (...args: any[]) => {
            const message: IpcMessage = { service, method, args }
            for (const win of BrowserWindow.getAllWindows()) {
              win.webContents.send(IPC_RENDERER_SERVICE_CHANNEL, message)
            }
          },
        })
        serviceCache.set(service, serviceProxy)
      }
      return serviceProxy
    },
  })
}
