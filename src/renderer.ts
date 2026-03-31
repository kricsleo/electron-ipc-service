import type { IpcMessage, IpcRendererClient, MiddlewareContext, ServicesOptions } from './types'
import { IPC_MAIN_SERVICE_CHANNEL, IPC_MAIN_SERVICE_FN, IPC_RENDERER_SERVICE_FN } from './constants'
import { callMiddleware } from './middleware'

export { defineMiddleware } from './middleware'
export * from './types'

export function createIpcRendererClient<T>(): IpcRendererClient<T> {
  // @ts-expect-error injected by preload script
  if (!window[IPC_MAIN_SERVICE_FN]) {
    throw new Error('IPC channel is not available. Make sure to call `initializeIpcPreload()` in the preload script.')
  }

  const serviceCache = new Map<string, unknown>()

  return new Proxy({} as any, {
    get(_, service: string) {
      let serviceProxy = serviceCache.get(service)

      if (!serviceProxy) {
        serviceProxy = new Proxy({}, {
          get: (_, method: string) => (...args: any[]) => {
            const message: IpcMessage = { service, method, args }
            // @ts-expect-error injected by preload script
            return window[IPC_MAIN_SERVICE_FN](IPC_MAIN_SERVICE_CHANNEL, message)
          },
        })
        serviceCache.set(service, serviceProxy)
      }

      return serviceProxy
    },
  })
}

export function initializeIpcRendererServices<T extends object>(
  services: T,
  options?: ServicesOptions,
): T {
  // @ts-expect-error injected by preload script
  if (!window[IPC_RENDERER_SERVICE_FN]) {
    throw new Error('IPC channel is not available. Make sure to call `initializeIpcPreload()` in the preload script.')
  }

  const middleware = options?.middleware ?? []

  // @ts-expect-error injected by preload script
  window[IPC_RENDERER_SERVICE_FN]((message: IpcMessage) => {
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

  return services
}
