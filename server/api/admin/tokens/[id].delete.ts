import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const item = await prisma.tokenItem.findUnique({ where: { id } })
  await prisma.tokenItem.delete({ where: { id } })
  if (item) emitBus({ type: 'token:remove', activityKey: item.activityKey, id })
  await logAudit(admin.id, 'token:delete', String(id), {})
  return ok({ ok: true })
})
