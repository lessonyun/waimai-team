import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { emitBus } from '../../../utils/bus'
import { readBody, getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const body = await readBody(event)

  const allowedKeys = [
    'name', 'tabLabel', 'placeholder', 'description',
    'jumpUrl', 'jumpUrlMini', 'jumpFallback',
    'useLimitDefault', 'useLimitFrontMax', 'allowedKinds',
    'labelPresets',
    'requireContribution', 'contributionWindowHours', 'useQuotaPerContribution',
    'enabled', 'sort',
  ]
  const data: any = {}
  for (const k of allowedKeys) {
    if (body[k] !== undefined) data[k] = body[k]
  }
  if (typeof data.allowedKinds === 'object' && Array.isArray(data.allowedKinds)) {
    data.allowedKinds = data.allowedKinds.join(',')
  }
  if (data.labelPresets !== undefined && typeof data.labelPresets !== 'string') {
    data.labelPresets = JSON.stringify(Array.isArray(data.labelPresets) ? data.labelPresets : [])
  }

  const updated = await prisma.activity.update({ where: { id }, data })
  emitBus({ type: 'activity:update' })
  await logAudit(admin.id, 'activity:update', String(id), data)
  return ok(updated)
})
