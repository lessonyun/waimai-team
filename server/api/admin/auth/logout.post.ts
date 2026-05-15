import { ok } from '../../../utils/resp'
import { prisma } from '../../../utils/prisma'
import { clearAdminCookie, getAdminFromEvent } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const u = await getAdminFromEvent(event)
  if (u) await prisma.adminSession.delete({ where: { id: u.sessionId } }).catch(() => {})
  clearAdminCookie(event)
  return ok({ ok: true })
})
