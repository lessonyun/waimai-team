import { ok } from '../../../utils/resp'
import { requireAdmin } from '../../../utils/admin'
import { getSettings } from '../../../utils/settings'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const list = await getSettings()
  return ok(list)
})
