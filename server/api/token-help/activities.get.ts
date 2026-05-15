import { prisma } from '../../utils/prisma'
import { ok } from '../../utils/resp'

export default defineEventHandler(async () => {
  const list = await prisma.activity.findMany({
    where: { enabled: true },
    orderBy: { sort: 'asc' },
  })
  const data = list.map((a) => ({
    id: a.id,
    activityKey: a.activityKey,
    platform: a.platform,
    name: a.name,
    tabLabel: a.tabLabel,
    placeholder: a.placeholder,
    description: a.description,
    jumpUrl: a.jumpUrl,
    jumpUrlMini: a.jumpUrlMini,
    jumpFallback: a.jumpFallback,
    useLimitDefault: a.useLimitDefault,
    useLimitFrontMax: a.useLimitFrontMax,
    allowedKinds: a.allowedKinds.split(',').map((x) => x.trim()),
    labelPresets: (() => {
      try {
        const arr = JSON.parse(a.labelPresets || '[]')
        return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 12) : []
      } catch { return [] }
    })(),
    requireContribution: a.requireContribution,
    contributionWindowHours: a.contributionWindowHours,
    useQuotaPerContribution: a.useQuotaPerContribution,
    enabled: a.enabled,
    sort: a.sort,
  }))
  return ok(data)
})
