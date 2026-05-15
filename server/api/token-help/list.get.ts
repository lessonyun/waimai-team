import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { getActorFingerprint } from '../../utils/session'
import { getQuery } from 'h3'
import crypto from 'node:crypto'

// 从 sessionKey 派生一个稳定的脱敏用户名（不可逆）
function deriveUserId(sessionKey: string): string {
  if (!sessionKey) return 'anon'
  const hash = crypto.createHash('sha1').update(String(sessionKey)).digest('base64')
    .replace(/[^A-Za-z0-9]/g, '')
  if (hash.length < 8) return hash || 'anon'
  return hash.slice(0, 4) + '***' + hash.slice(-4)
}

type Only = 'all' | 'unused' | 'used'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const activityKey = String(q.activityKey || '')
  if (!activityKey) return fail('缺少 activityKey', 400)

  const only = (String(q.only || 'all') as Only) || 'all'
  const unusedPage = Math.max(1, Number(q.unusedPage || 1))
  const usedPage = Math.max(1, Number(q.usedPage || 1))
  const unusedSize = Math.min(50, Math.max(1, Number(q.unusedSize || 10)))
  const usedSize = Math.min(50, Math.max(1, Number(q.usedSize || 10)))
  const unusedKind = String(q.unusedKind || '') // 'mini' | 'app' | ''

  // 会话指纹（用于后续使用权限校验）
  getActorFingerprint(event)

  const baseWhere = { activityKey, status: 'active' as const }

  const fetchUnused = async () => {
    const where: any = { ...baseWhere, used: 0 }
    if (unusedKind === 'mini' || unusedKind === 'app') where.kind = unusedKind
    const [items, total, promos] = await Promise.all([
      prisma.tokenItem.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (unusedPage - 1) * unusedSize,
        take: unusedSize,
      }),
      prisma.tokenItem.count({ where }),
      // 第一页时置顶官方组队
      unusedPage === 1
        ? prisma.promo.findMany({
            where: { activityKey, enabled: true, ...(unusedKind ? { kind: unusedKind } : {}) },
            orderBy: [{ sortOrder: 'desc' }, { id: 'asc' }],
          })
        : Promise.resolve([]),
    ])
    const shapedTokens = items.map(shapeItem)
    const shapedPromos = (promos as any[]).map(shapePromo)
    return {
      items: [...shapedPromos, ...shapedTokens],
      total,
      promoCount: shapedPromos.length,
      page: unusedPage,
      pageSize: unusedSize,
      hasMore: unusedPage * unusedSize < total,
    }
  }

  const fetchUsed = async () => {
    const where: any = { ...baseWhere, used: 1 }
    const [items, total] = await Promise.all([
      prisma.tokenItem.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (usedPage - 1) * usedSize,
        take: usedSize,
      }),
      prisma.tokenItem.count({ where }),
    ])
    const [appTotal, miniTotal] = await Promise.all([
      prisma.tokenItem.count({ where: { activityKey, used: 1, kind: 'app' } }),
      prisma.tokenItem.count({ where: { activityKey, used: 1, kind: 'mini' } }),
    ])
    return {
      items: items.map(shapeItem),
      total,
      page: usedPage,
      pageSize: usedSize,
      hasMore: usedPage * usedSize < total,
      buckets: { app: appTotal, mini: miniTotal },
    }
  }

  let unused: any = null
  let used: any = null
  if (only === 'all' || only === 'unused') unused = await fetchUnused()
  if (only === 'all' || only === 'used') used = await fetchUsed()

  return ok({ unused, used })
})

function shapeItem(t: any) {
  return {
    id: t.id,
    entityKind: 'token' as const,
    platform: t.platform,
    activityKey: t.activityKey,
    kind: t.kind,
    coreToken: t.coreToken,
    tokenLabel: t.tokenLabel,
    useLimit: t.useLimit,
    useCount: t.useCount,
    used: t.used,
    timestamp: Math.floor(new Date(t.createdAt).getTime() / 1000),
    ipMasked: t.ipMasked,
    userId: deriveUserId(t.sessionKey),
  }
}

function shapePromo(p: any) {
  return {
    id: p.id,
    entityKind: 'promo' as const,
    isPromo: true,
    platform: '',
    activityKey: p.activityKey,
    kind: p.kind,
    coreToken: p.coreToken,
    tokenLabel: p.tokenLabel || 'App',
    promoTag: p.promoTag || '官方大额券',
    promoTagColor: p.promoTagColor || 'red',
    // 不限次数：前端根据 isPromo 隐藏计数
    useLimit: 9999,
    useCount: p.clickCount || 0,
    used: 0,
    timestamp: Math.floor(new Date(p.updatedAt || p.createdAt || Date.now()).getTime() / 1000),
    ipMasked: '',
    userId: '',
  }
}

