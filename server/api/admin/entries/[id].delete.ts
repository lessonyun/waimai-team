import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  await prisma.entry.delete({ where: { id } })
  await logAudit(admin.id, 'entry:delete', String(id), {})
  return ok({ ok: true })
})
