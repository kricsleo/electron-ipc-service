import type { MaybePromise, Middleware, MiddlewareContext } from './types'

export function defineMiddleware<T extends Middleware>(fn: T): T {
  return fn
}

export function callMiddleware(
  context: MiddlewareContext,
  middleware: Middleware[],
  handler: () => MaybePromise,
  index: number = 0,
): unknown | Promise<unknown> {
  if (index === middleware.length) {
    return handler()
  }
  const _middleware = middleware[index]!
  let nextCalled = false
  let nextResult: unknown
  const next = () => {
    if (nextCalled)
      return nextResult
    nextCalled = true
    nextResult = callMiddleware(context, middleware, handler, index + 1)
    return nextResult
  }
  return _middleware(context, next)
}
