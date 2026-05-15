import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { getActorFingerprint } from '../../utils/session'
import { parseToken } from '../../utils/token-parser'
import { checkAndIncRate } from '../../utils/ratelimit'
import { emitBus } from '../../utils/bus'
import { readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const activityKey = String(body?.activityKey || '')
  const rawContent = String(body?.rawContent || '').trim()
  const tokenLabelIn = String(body?.tokenLabel || '').trim().slice(0, 8)
  const useLimitIn = Number(body?.useLimit || 0)

  if (!activityKey || !rawContent) return fail('参数缺失', 400)
  if (rawContent.length > 2000) return ok({ success: false, message: '内容过长，请只粘贴口令本身' })

  const activity = await prisma.activity.findUnique({ where: { activityKey } })
  if (!activity || !activity.enabled) return fail('活动不存在或已关闭', 404)

  // 识别
  const parsed = parseToken(rawContent, {
    platform: activity.platform,
    name: activity.name,
    allowedKinds: activity.allowedKinds,
  })
  if (!parsed.ok || !parsed.coreToken) {
    return ok({ success: false, message: parsed.tip || '识别失败' })
  }

  // 限流：同 IP + 活动，每小时 add 上限
  const { sessionKey, ip, ipMasked } = getActorFingerprint(event)
  const config = useRuntimeConfig()
  const hourBucket = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, '')
  const rateKey = `add:${ip}:${activityKey}:${hourBucket}`
  const pass = await checkAndIncRate(rateKey, config.addRateLimitPerHour, 60 * 60 * 1000)
  if (!pass) return ok({ success: false, message: '提交太频繁，请稍后再试' })

  // 去重：coreToken + activityKey + active 存在则追加额度
  const existing = await prisma.tokenItem.findFirst({
    where: { activityKey, coreToken: parsed.coreToken, status: 'active' },
  })

  const useLimit = Math.min(
    Math.max(1, useLimitIn || activity.useLimitDefault),
    activity.useLimitFrontMax
  )

  let item
  let duplicate = false
  if (existing) {
    duplicate = true
    item = await prisma.tokenItem.update({
      where: { id: existing.id },
      data: {
        useLimit: Math.max(existing.useLimit, useLimit),
        used: existing.useCount >= Math.max(existing.useLimit, useLimit) ? 1 : 0,
        tokenLabel: tokenLabelIn || existing.tokenLabel,
      },
    })
  } else {
    item = await prisma.tokenItem.create({
      data: {
        activityKey,
        platform: activity.platform,
        kind: parsed.kind!,
        coreToken: parsed.coreToken,
        tokenLabel: tokenLabelIn || guessTokenLabel(parsed.kind!, activity.platform),
        rawContent,
        useLimit,
        useCount: 0,
        used: 0,
        sessionKey,
        ipRaw: ip,
        ipMasked,
      },
    })
  }

  // 记录贡献（用于准入门槛）——只有“新增”算贡献，去重追加额度不再发配额，避免刷额度
  if (!duplicate) {
    const expiresAt = new Date(Date.now() + activity.contributionWindowHours * 3600 * 1000)
    await prisma.contribution.create({
      data: {
        sessionKey,
        activityKey,
        tokenId: item.id,
        quotaUsed: 0,
        quotaTotal: activity.useQuotaPerContribution,
        expiresAt,
      },
    })
  }

  // 广播给 SSE 客户端
  emitBus({ type: duplicate ? 'token:update' : 'token:add', activityKey, id: item.id })

  return ok({
    success: true,
    duplicate,
    id: item.id,
    coreToken: item.coreToken,
    message: duplicate ? '已追加额度' : '提交成功',
  })
})

function guessTokenLabel(kind: string, platform: string) {
  if (kind === 'app') return 'App'
  if (platform === 'jd') return '5-4'
  return '小程序'
}
