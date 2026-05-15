import { ok } from '../../../utils/resp'
import { getAdminFromEvent } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const u = await getAdminFromEvent(event)
  return ok({ ok: !!u, username: u?.username || null })
})
