import { prisma } from '../../../utils/prisma'
import { ok } from '../../../utils/resp'
import { requireAdmin } from '../../../utils/admin'
import { getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const q = getQuery(event)
  const where: any = {}
  if (q.activityKey) where.activityKey = String(q.activityKey)
  if (q.kind) where.kind = String(q.kind)
  if (q.status) where.status = String(q.status)
  if (q.used === '0' || q.used === '1') where.used = Number(q.used)
  const page = Math.max(1, Number(q.page || 1))
  const size = Math.min(100, Math.max(1, Number(q.size || 20)))

  const [items, total] = await Promise.all([
    prisma.tokenItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * size,
      take: size,
    }),
    prisma.tokenItem.count({ where }),
  ])
  return ok({ items, total, page, size })
})
