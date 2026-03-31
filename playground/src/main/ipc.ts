import type { RendererIpcServices } from '../renderer/src/ipc'
import { app } from 'electron'
import { createIpcMainClient, defineMiddleware, initializeIpcMainServices, useIpcMainContext } from 'electron-ipc-service'

const rendererClient = createIpcMainClient<RendererIpcServices>()

class AppService {
  getAppVersion() {
    return app.getVersion()
  }

  async search(input: string) {
    const { sender } = useIpcMainContext()

    const { promise, resolve } = Promise.withResolvers<Electron.Result | null>()
    let requestId = -1
    sender.once('found-in-page', (_, result) => {
      resolve(result.requestId === requestId ? result : null)
    })
    requestId = sender.findInPage(input)
    return promise
  }
}

class UtilService {
  bar() {
    return `util - bar`
  }
}

class NotifyService {
  broadcast(message: string) {
    rendererClient.ui.showToast(message)
    return 'pk'
  }
}

export function initialize() {
  const services = initializeIpcMainServices({
    app: new AppService(),
    util: new UtilService(),
    notify: new NotifyService(),
  }, {
    middleware: [
      defineMiddleware((ctx, next) => {
        console.warn(`[main] ${ctx.service}.${ctx.method}`, ctx.args)
        return next()
      }),
    ],
  })

  // Broadcast to all renderer windows after a short delay (demo)
  setTimeout(() => {
    rendererClient.ui.showToast('Hello from main process!')
  }, 3000)

  return services
}

export type IpcServices = ReturnType<typeof initialize>
