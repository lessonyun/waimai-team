import { getPublicSettings } from '../../utils/settings'
import { ok } from '../../utils/resp'

export default defineEventHandler(async () => {
  return ok(await getPublicSettings())
})
