import { prisma } from './prisma'

export async function checkAndIncRate(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + windowMs)

  // 先清理过期
  await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } })

  const existing = await prisma.rateLimit.findUnique({ where: { bucket: key } })
  if (!existing) {
    await prisma.rateLimit.create({ data: { bucket: key, count: 1, expiresAt } })
    return true
  }
  if (existing.count >= limit) return false
  await prisma.rateLimit.update({ where: { bucket: key }, data: { count: { increment: 1 } } })
  return true
}
