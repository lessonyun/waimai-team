import { prisma } from '../../utils/prisma'
import { ok } from '../../utils/resp'
import { getActorFingerprint } from '../../utils/session'
import { getQuery } from 'h3'

/**
 * 查询当前会话在某 activity 下的贡献与使用配额
 */
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const activityKey = String(q.activityKey || '')
  const { sessionKey } = getActorFingerprint(event)

  if (!activityKey) {
    return ok({ hasContribution: false, quotaRemaining: 0, quotaTotal: 0 })
  }

  const activity = await prisma.activity.findUnique({ where: { activityKey } })
  if (!activity) return ok({ hasContribution: false, quotaRemaining: 0, quotaTotal: 0 })

  if (!activity.requireContribution) {
    return ok({
      requireContribution: false,
      hasContribution: true,
      quotaRemaining: 9999,
      quotaTotal: 9999,
    })
  }

  const now = new Date()
  const list = await prisma.contribution.findMany({
    where: { sessionKey, activityKey, expiresAt: { gt: now } },
  })

  let totalQuota = 0
  let remaining = 0
  for (const c of list) {
    totalQuota += c.quotaTotal
    remaining += Math.max(0, c.quotaTotal - c.quotaUsed)
  }

  return ok({
    requireContribution: true,
    hasContribution: list.length > 0,
    quotaRemaining: remaining,
    quotaTotal: totalQuota,
    contributionWindowHours: activity.contributionWindowHours,
    useQuotaPerContribution: activity.useQuotaPerContribution,
  })
})
