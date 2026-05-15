import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { readBody, getRouterParam } from 'h3'

const ALLOWED_COLORS = ['red', 'amber', 'orange', 'slate', 'green', 'blue']

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const body = await readBody(event)

  const data: any = {}
  const keys = ['activityKey', 'kind', 'rawContent', 'coreToken', 'tokenLabel', 'promoTag', 'jumpUrl', 'jumpUrlMini', 'sortOrder', 'enabled']
  for (const k of keys) if (body[k] !== undefined) data[k] = body[k]
  if (body.promoTagColor !== undefined && ALLOWED_COLORS.includes(body.promoTagColor)) {
    data.promoTagColor = body.promoTagColor
  }
  const updated = await prisma.promo.update({ where: { id }, data })
  emitBus({ type: 'promo:update', activityKey: updated.activityKey, id })
  await logAudit(admin.id, 'promo:update', String(id), data)
  return ok(updated)
})
