import { prisma } from '../../utils/prisma'
import { ok } from '../../utils/resp'
import { requireAdmin } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

  const [
    totalActivity,
    totalTokens,
    activeTokens,
    usedTokens,
    todayNew,
    totalPromos,
    totalContribs,
    recentTokens,
  ] = await Promise.all([
    prisma.activity.count(),
    prisma.tokenItem.count(),
    prisma.tokenItem.count({ where: { used: 0, status: 'active' } }),
    prisma.tokenItem.count({ where: { used: 1 } }),
    prisma.tokenItem.count({ where: { createdAt: { gte: new Date(todayStart) } } }),
    prisma.promo.count(),
    prisma.contribution.count(),
    prisma.tokenItem.findMany({ take: 8, orderBy: { createdAt: 'desc' } }),
  ])

  // 按 activity 统计
  const byActivity = await prisma.tokenItem.groupBy({
    by: ['activityKey', 'used'],
    _count: { _all: true },
  })
  const map: Record<string, { total: number; unused: number; used: number }> = {}
  for (const r of byActivity) {
    const k = r.activityKey
    if (!map[k]) map[k] = { total: 0, unused: 0, used: 0 }
    map[k].total += r._count._all
    if (r.used === 0) map[k].unused += r._count._all
    if (r.used === 1) map[k].used += r._count._all
  }

  return ok({
    summary: {
      totalActivity,
      totalTokens,
      activeTokens,
      usedTokens,
      todayNew,
      totalPromos,
      totalContribs,
    },
    byActivity: map,
    recentTokens,
  })
})
