import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { readBody } from 'h3'

const ALLOWED_COLORS = ['red', 'amber', 'orange', 'slate', 'green', 'blue']

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const activityKey = String(body?.activityKey || '').trim()
  const rawContent = String(body?.rawContent || '').trim()
  if (!activityKey || !rawContent) return fail('activityKey / rawContent 必填', 400)

  const created = await prisma.promo.create({
    data: {
      activityKey,
      kind: String(body?.kind || 'app'),
      rawContent,
      coreToken: String(body?.coreToken || '').slice(0, 60),
      tokenLabel: String(body?.tokenLabel || '').slice(0, 10),
      promoTag: String(body?.promoTag || '').slice(0, 12),
      promoTagColor: ALLOWED_COLORS.includes(body?.promoTagColor) ? body.promoTagColor : 'red',
      jumpUrl: String(body?.jumpUrl || '').slice(0, 500),
      jumpUrlMini: String(body?.jumpUrlMini || '').slice(0, 500),
      sortOrder: Number(body?.sortOrder || 100),
      enabled: body?.enabled !== false,
    },
  })
  emitBus({ type: 'promo:update', activityKey, id: created.id })
  await logAudit(admin.id, 'promo:create', String(created.id), created)
  return ok(created)
})
