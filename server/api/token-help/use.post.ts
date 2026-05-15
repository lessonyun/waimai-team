import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { getActorFingerprint } from '../../utils/session'
import { emitBus } from '../../utils/bus'
import { signUseToken } from '../../utils/use-token'
import { readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const rawId = body?.id
  const isPromo = body?.isPromo === true || (typeof rawId === 'string' && String(rawId).startsWith('promo:'))
  const id = Number(typeof rawId === 'string' ? String(rawId).replace(/^promo:/, '') : rawId || 0)
  if (!id) return fail('参数缺失', 400)

  // ===== 官方组队（不限次数、不走门槛） =====
  if (isPromo) {
    const p = await prisma.promo.findUnique({ where: { id } })
    if (!p || !p.enabled) return ok({ ok: false, message: '官方组队不存在或已下架' })
    const activity = await prisma.activity.findUnique({ where: { activityKey: p.activityKey } })
    if (!activity || !activity.enabled) return ok({ ok: false, message: '活动已关闭' })
    await prisma.promo.update({ where: { id }, data: { clickCount: { increment: 1 } } })
    emitBus({ type: 'promo:update', activityKey: p.activityKey, id })
    return ok({
      ok: true,
      id,
      isPromo: true,
      rawContent: p.rawContent,
      jumpUrl: p.jumpUrl || activity.jumpUrl || activity.jumpFallback,
      jumpUrlMini: p.jumpUrlMini || activity.jumpUrlMini,
      fallbackUrl: activity.jumpFallback,
      kind: p.kind,
      used: 0,
      useCount: p.clickCount + 1,
      useLimit: 9999,
      useToken: '',
      contribId: null,
    })
  }

  // ===== 用户口令（有次数限制、可能走准入门槛） =====
  const item = await prisma.tokenItem.findUnique({ where: { id } })
  if (!item || item.status !== 'active') {
    return ok({ ok: false, message: '口令不存在或已下架' })
  }
  if (item.used >= 1 || item.useCount >= item.useLimit) {
    return ok({ ok: false, message: '该口令已被用完' })
  }

  const activity = await prisma.activity.findUnique({ where: { activityKey: item.activityKey } })
  if (!activity || !activity.enabled) return ok({ ok: false, message: '活动已关闭' })

  const { sessionKey } = getActorFingerprint(event)

  // 准入门槛：requireContribution（自己贡献的可以免门槛使用）
  let contribUsed: { id: number } | null = null
  if (activity.requireContribution && item.sessionKey !== sessionKey) {
    const now = new Date()
    const list = await prisma.contribution.findMany({
      where: { sessionKey, activityKey: item.activityKey, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
    })
    const useable = list.find((c) => c.quotaUsed < c.quotaTotal)
    if (!useable) {
      return ok({
        ok: false,
        code: 'need_contribution',
        message:
          '请先粘贴一条你自己的口令帮他人，再来使用别人的口令（' +
          activity.contributionWindowHours +
          'h 内有效，每贡献 1 次可用 ' +
          activity.useQuotaPerContribution +
          ' 次）',
      })
    }
    contribUsed = { id: useable.id }
  }

  // 原子条件更新：只有 useCount < useLimit 才 +1，避免并发超用
  const updateRes = await prisma.tokenItem.updateMany({
    where: { id, status: 'active', used: 0 },
    data: { useCount: { increment: 1 } },
  })
  if (updateRes.count === 0) {
    return ok({ ok: false, message: '该口令刚被用完' })
  }

  const updated = await prisma.tokenItem.findUnique({ where: { id } })
  if (!updated) return ok({ ok: false, message: '口令已失效' })

  let markedUsed = false
  if (updated.useCount >= updated.useLimit && updated.used === 0) {
    await prisma.tokenItem.updateMany({
      where: { id, used: 0 },
      data: { used: 1 },
    })
    markedUsed = true
  }

  if (contribUsed) {
    await prisma.contribution.update({
      where: { id: contribUsed.id },
      data: { quotaUsed: { increment: 1 } },
    })
  }

  const useToken = signUseToken(sessionKey, id)
  emitBus({ type: 'token:update', activityKey: item.activityKey, id })

  return ok({
    ok: true,
    id,
    itemId: id,
    rawContent: item.rawContent,
    jumpUrl: activity.jumpUrl || activity.jumpFallback,
    jumpUrlMini: activity.jumpUrlMini,
    fallbackUrl: activity.jumpFallback,
    kind: item.kind,
    used: markedUsed ? 1 : 0,
    useCount: updated.useCount,
    useLimit: updated.useLimit,
    useToken,
    contribId: contribUsed?.id || null,
  })
})
