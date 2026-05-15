import { onBus } from '../../utils/bus'
import { setHeader, getQuery, getResponseHeaders } from 'h3'

export default defineEventHandler(async (event) => {
  const res = event.node.res
  const req = event.node.req
  const q = getQuery(event)
  const filter = String(q.activityKey || '').trim() // 空串表示全部

  setHeader(event, 'Content-Type', 'text/event-stream; charset=utf-8')
  setHeader(event, 'Cache-Control', 'no-cache, no-transform')
  setHeader(event, 'Connection', 'keep-alive')
  setHeader(event, 'X-Accel-Buffering', 'no')
  res.flushHeaders?.()

  const write = (payload: any) => {
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`)
    } catch {}
  }

  // 首包
  write({ type: 'hello', ts: Date.now() })

  const off = onBus((ev) => {
    if (filter && 'activityKey' in ev && ev.activityKey && ev.activityKey !== filter) return
    write(ev)
  })

  // 心跳
  const hb = setInterval(() => {
    try { res.write(`: ping ${Date.now()}\n\n`) } catch {}
  }, 25000)

  const close = () => {
    clearInterval(hb)
    off()
    try { res.end() } catch {}
  }

  req.on('close', close)
  req.on('aborted', close)

  // 保持连接（h3 需要 return 一个 pending promise）
  return new Promise<void>((resolve) => {
    req.on('close', () => resolve())
    req.on('aborted', () => resolve())
  })
})
