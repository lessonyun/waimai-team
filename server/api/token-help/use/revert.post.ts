import { prisma } from '../../../utils/prisma'
import { ok, fail } from '../../../utils/resp'
import { getActorFingerprint } from '../../../utils/session'
import { emitBus } from '../../../utils/bus'
import { verifyUseToken } from '../../../utils/use-token'
import { readBody } from 'h3'

/**
 * 退回本次使用计数：
 * - 使用方：凭 use.post 返回的 useToken 退回一次（15min 内）
 * - 贡献者本人：随时可退回（不需要 useToken）
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const id = Number(body?.id || 0)
  const useToken = String(body?.useToken || '')
  const contribId = Number(body?.contribId || 0)
  if (!id) return fail('参数缺失', 400)

  const item = await prisma.tokenItem.findUnique({ where: { id } })
  if (!item) return ok({ ok: false, message: '口令不存在' })

  if (item.useCount <= 0) {
    return ok({ ok: false, message: '没有可放回的使用次数' })
  }

  const { sessionKey } = getActorFingerprint(event)
  const isOwner = item.sessionKey === sessionKey

  if (!isOwner) {
    // 非贡献者：必须用 useToken
    const v = verifyUseToken(useToken, sessionKey)
    if (!v.ok || v.tokenId !== id) {
      return ok({ ok: false, message: '无法退回：凭证无效或已过期' })
    }
  }

  const updated = await prisma.tokenItem.update({
    where: { id },
    data: {
      useCount: { decrement: 1 },
      used: item.used === 1 ? 0 : item.used,
    },
  })

  // 如果使用者退回，且携带了 contribId，则归还贡献额度
  if (!isOwner && contribId) {
    try {
      const c = await prisma.contribution.findUnique({ where: { id: contribId } })
      if (c && c.sessionKey === sessionKey && c.quotaUsed > 0) {
        await prisma.contribution.update({
          where: { id: contribId },
          data: { quotaUsed: { decrement: 1 } },
        })
      }
    } catch {}
  }

  emitBus({ type: 'token:update', activityKey: item.activityKey, id })

  return ok({
    ok: true,
    id,
    useCount: updated.useCount,
    useLimit: updated.useLimit,
    used: updated.used,
  })
})
