import { EventEmitter } from 'node:events'

/**
 * SSE Bus：跨请求广播实时事件。
 * 用于 token 新增 / 使用后列表刷新通知前端。
 */
class Bus extends EventEmitter {}
const bus = new Bus()
bus.setMaxListeners(500)

export type BusEvent =
  | { type: 'token:add'; activityKey: string; id: number }
  | { type: 'token:update'; activityKey: string; id: number }
  | { type: 'token:remove'; activityKey: string; id: number }
  | { type: 'promo:update'; activityKey: string; id?: number }
  | { type: 'activity:update' }
  | { type: 'setting:update' }
  | { type: 'ping' }

export function emitBus(ev: BusEvent) {
  bus.emit('ev', ev)
}

export function onBus(handler: (ev: BusEvent) => void) {
  bus.on('ev', handler)
  return () => bus.off('ev', handler)
}
