import type { IpcMainInvokeEvent, WebContents } from 'electron'

export interface ServicesOptions {
  middleware?: Middleware[]
}

export type IpcRendererClient<T> = {
  [K in keyof T as T[K] extends (...args: any[]) => any
    ? K
    : T[K] extends object
      ? [keyof IpcRendererClient<T[K]>] extends [never] ? never : K
      : never
  ]: T[K] extends (...args: infer Args) => infer Output
    ? (...args: Args) => Promise<Awaited<Output>>
    : IpcRendererClient<T[K]>
}

export type IpcMainClient<T> = {
  [K in keyof T as T[K] extends (...args: any[]) => any
    ? K
    : T[K] extends object
      ? [keyof IpcMainClient<T[K]>] extends [never] ? never : K
      : never
  ]: T[K] extends (...args: infer Args) => any
    ? (...args: Args) => Promise<void>
    : IpcMainClient<T[K]>
}

export interface IpcMainContext {
  sender: WebContents
  event: IpcMainInvokeEvent
}

export interface MiddlewareContext {
  service: string
  method: string
  args: unknown[]
}

export interface IpcMessage {
  service: string
  method: string
  args: any[]
}

export type Middleware = (context: MiddlewareContext, next: () => MaybePromise) => MaybePromise

export type MaybePromise<T = unknown> = T | Promise<T>
