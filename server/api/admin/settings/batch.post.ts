import { ok, fail } from '../../../utils/resp'
import { requireAdmin, logAudit } from '../../../utils/admin'
import { upsertSetting } from '../../../utils/settings'
import { emitBus } from '../../../utils/bus'
import { readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const items = Array.isArray(body?.items) ? body.items : null
  if (!items) return fail('items 数组必填', 400)

  for (const it of items) {
    if (!it?.key) continue
    await upsertSetting(String(it.key), String(it.value ?? ''), {
      type: it.type,
      group: it.group,
      note: it.note,
      isPublic: it.isPublic,
    })
  }
  emitBus({ type: 'setting:update' })
  await logAudit(admin.id, 'setting:update', '', items.map((i: any) => i.key))
  return ok({ ok: true, count: items.length })
})
