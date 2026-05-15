import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { readBody, getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const body = await readBody(event)

  const data: any = {}
  if (body.status !== undefined && ['active', 'banned'].includes(body.status)) data.status = body.status
  if (body.used !== undefined) data.used = body.used ? 1 : 0
  if (body.useLimit !== undefined) data.useLimit = Math.max(1, Number(body.useLimit))
  if (body.useCount !== undefined) data.useCount = Math.max(0, Number(body.useCount))
  if (body.tokenLabel !== undefined) data.tokenLabel = String(body.tokenLabel).slice(0, 10)

  const updated = await prisma.tokenItem.update({ where: { id }, data })
  emitBus({ type: 'token:update', activityKey: updated.activityKey, id })
  await logAudit(admin.id, 'token:update', String(id), data)
  return ok(updated)
})
