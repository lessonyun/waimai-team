import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const activityKey = String(q.activityKey || '')
  if (!activityKey) return fail('缺少 activityKey', 400)

  const list = await prisma.promo.findMany({
    where: { activityKey, enabled: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
  })

  return ok(
    list.map((p) => ({
      id: p.id,
      activityKey: p.activityKey,
      kind: p.kind,
      rawContent: p.rawContent,
      coreToken: p.coreToken,
      tokenLabel: p.tokenLabel,
      promoTag: p.promoTag,
      promoTagColor: p.promoTagColor,
      jumpUrl: p.jumpUrl,
      jumpUrlMini: p.jumpUrlMini,
      clickCount: p.clickCount,
      sortOrder: p.sortOrder,
    }))
  )
})
