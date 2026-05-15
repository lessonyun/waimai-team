import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { readBody, getRouterParam } from 'h3'

const ALLOWED_ACTIONS = ['url', 'promo_modal', 'about', 'group', 'entries', 'copy']
const ALLOWED_VARIANTS = ['primary', 'outline', 'accent']

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) return fail('参数缺失', 400)
  const body = await readBody(event)

  const data: any = {}
  if (body?.title !== undefined) data.title = String(body.title).slice(0, 20)
  if (body?.subtitle !== undefined) data.subtitle = String(body.subtitle).slice(0, 40)
  if (body?.variant !== undefined && ALLOWED_VARIANTS.includes(body.variant)) data.variant = body.variant
  if (body?.action !== undefined && ALLOWED_ACTIONS.includes(body.action)) data.action = body.action
  if (body?.jumpUrl !== undefined) data.jumpUrl = String(body.jumpUrl).slice(0, 500)
  if (body?.copyContent !== undefined) data.copyContent = String(body.copyContent).slice(0, 2000)
  if (body?.openInNew !== undefined) data.openInNew = !!body.openInNew
  if (body?.icon !== undefined) data.icon = String(body.icon).slice(0, 8)
  if (body?.enabled !== undefined) data.enabled = !!body.enabled
  if (body?.sort !== undefined) data.sort = Number(body.sort)

  const updated = await prisma.entry.update({ where: { id }, data })
  await logAudit(admin.id, 'entry:update', String(id), data)
  return ok(updated)
})
