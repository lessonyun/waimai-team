import type { H3Event } from 'h3'
import { getCookie, getHeader, setCookie, deleteCookie, createError } from 'h3'
import crypto from 'node:crypto'
import { prisma } from './prisma'

const COOKIE = 'wmt_admin'

export function randomToken(len = 32) {
  return crypto.randomBytes(len).toString('hex')
}

export async function hashPassword(pw: string) {
  // 不引入 bcrypt，用 scrypt（Node 原生）
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

export function verifyPassword(pw: string, stored: string) {
  try {
    const [algo, salt, hash] = stored.split('$')
    if (algo !== 'scrypt') return false
    const hash2 = crypto.scryptSync(pw, salt, 64).toString('hex')
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(hash2, 'hex'))
  } catch {
    return false
  }
}

export async function createAdminSession(userId: number, ttlDays = 7) {
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 3600 * 1000)
  await prisma.adminSession.create({ data: { token, userId, expiresAt } })
  return { token, expiresAt }
}

export function setAdminCookie(event: H3Event, token: string, expiresAt: Date) {
  setCookie(event, COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
    secure: false,
  })
}

export function clearAdminCookie(event: H3Event) {
  deleteCookie(event, COOKIE, { path: '/' })
}

export async function getAdminFromEvent(event: H3Event) {
  const token = getCookie(event, COOKIE) || (getHeader(event, 'x-admin-token') || '')
  if (!token) return null
  const sess = await prisma.adminSession.findUnique({ where: { token } })
  if (!sess) return null
  if (sess.expiresAt.getTime() < Date.now()) {
    await prisma.adminSession.delete({ where: { id: sess.id } }).catch(() => {})
    return null
  }
  const user = await prisma.adminUser.findUnique({ where: { id: sess.userId } })
  return user ? { id: user.id, username: user.username, sessionId: sess.id } : null
}

export async function requireAdmin(event: H3Event) {
  const u = await getAdminFromEvent(event)
  if (!u) throw createError({ statusCode: 401, statusMessage: 'unauthorized' })
  return u
}

export async function logAudit(adminId: number, action: string, target = '', payload: any = {}, ip = '') {
  try {
    await prisma.auditLog.create({
      data: {
        adminId,
        action,
        target,
        payload: typeof payload === 'string' ? payload : JSON.stringify(payload),
        ip,
      },
    })
  } catch {}
}
