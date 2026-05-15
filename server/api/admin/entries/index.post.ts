import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { readBody } from 'h3'

const ALLOWED_ACTIONS = ['url', 'promo_modal', 'about', 'group', 'entries', 'copy']
const ALLOWED_VARIANTS = ['primary', 'outline', 'accent']

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  if (!title) return fail('title 必填', 400)

  const action = ALLOWED_ACTIONS.includes(body?.action) ? body.action : 'url'
  const variant = ALLOWED_VARIANTS.includes(body?.variant) ? body.variant : 'primary'

  const created = await prisma.entry.create({
    data: {
      title,
      subtitle: String(body?.subtitle || '').slice(0, 40),
      variant,
      action,
      jumpUrl: String(body?.jumpUrl || '').slice(0, 500),
      copyContent: String(body?.copyContent || '').slice(0, 2000),
      openInNew: !!body?.openInNew,
      icon: String(body?.icon || '').slice(0, 8),
      enabled: body?.enabled !== false,
      sort: Number(body?.sort || 100),
    },
  })
  await logAudit(admin.id, 'entry:create', String(created.id), created)
  return ok(created)
})
