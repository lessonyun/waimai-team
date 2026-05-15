import { prisma } from '../../../utils/prisma'
import { ok } from '../../../utils/resp'
import { requireAdmin } from '../../../utils/admin'
import { getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const q = getQuery(event)
  const where: any = {}
  if (q.activityKey) where.activityKey = String(q.activityKey)
  const list = await prisma.promo.findMany({
    where,
    orderBy: [{ activityKey: 'asc' }, { sortOrder: 'asc' }, { id: 'desc' }],
  })
  return ok(list)
})
