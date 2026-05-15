import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { verifyPassword, createAdminSession, setAdminCookie, logAudit } from '../../../utils/admin'
import { getRequestIP, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const username = String(body?.username || '').trim()
  const password = String(body?.password || '')
  if (!username || !password) return fail('参数缺失', 400)

  const user = await prisma.adminUser.findUnique({ where: { username } })
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return ok({ ok: false, message: '账号或密码错误' })
  }

  const { token, expiresAt } = await createAdminSession(user.id, 7)
  setAdminCookie(event, token, expiresAt)
  await logAudit(user.id, 'login', '', {}, getRequestIP(event, { xForwardedFor: true }) || '')

  return ok({ ok: true, username: user.username })
})
