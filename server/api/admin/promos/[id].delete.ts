import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const p = await prisma.promo.findUnique({ where: { id } })
  await prisma.promo.delete({ where: { id } })
  if (p) emitBus({ type: 'promo:update', activityKey: p.activityKey, id })
  await logAudit(admin.id, 'promo:delete', String(id), {})
  return ok({ ok: true })
})
