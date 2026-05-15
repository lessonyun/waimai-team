import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { requireAdmin, hashPassword, verifyPassword, logAudit } from '../../../utils/admin'
import { readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const oldPw = String(body?.oldPassword || '')
  const newPw = String(body?.newPassword || '')
  if (!newPw || newPw.length < 6) return fail('新密码至少 6 位', 400)

  const user = await prisma.adminUser.findUnique({ where: { id: admin.id } })
  if (!user) return ok({ ok: false, message: '账号不存在' })
  if (!verifyPassword(oldPw, user.passwordHash)) return ok({ ok: false, message: '原密码错误' })

  const passwordHash = await hashPassword(newPw)
  await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash } })
  // 清除其他会话
  await prisma.adminSession.deleteMany({ where: { userId: admin.id, NOT: { id: admin.sessionId } } })
  await logAudit(admin.id, 'admin:changePassword', '', {})
  return ok({ ok: true })
})
