import { PrismaClient } from '@prisma/client'
import crypto from 'node:crypto'
import { DEFAULT_SETTINGS } from '../server/utils/settings'

const prisma = new PrismaClient()

function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

async function main() {
  // ========== 活动 ==========
  const activities = [
    {
      activityKey: 'jd_waimai_quan',
      platform: 'jd',
      name: '京东外卖券互助',
      tabLabel: '京东外卖',
      placeholder:
        '粘贴京东 App 口令 或 小程序码，例如：\n复制打开京东app，领好友送你的大额外卖券！FEAgcExAnkX！ MU5104\n或\n#小程序://京东购物丨点外卖领国补/dKFnBUuyjQFfU9c',
      description: '粘贴完整口令，自动识别 App 口令 / 小程序码',
      jumpUrl:
        'openapp.jdmobile://virtual?params=%7B%22category%22%3A%22jump%22%2C%22des%22%3A%22m%22%2C%22url%22%3A%22https%3A%2F%2Fm.jd.com%22%7D',
      jumpUrlMini: 'weixin://',
      jumpFallback: 'https://m.jd.com',
      useLimitDefault: 1,
      useLimitFrontMax: 3,
      allowedKinds: 'app,mini',
      labelPresets: JSON.stringify(['4-3', '5-4', '6-5', '三人团', '四人团']),
      requireContribution: true,
      contributionWindowHours: 24,
      useQuotaPerContribution: 3,
      sort: 1,
    },
    {
      activityKey: 'meituan_waimai_quan',
      platform: 'meituan',
      name: '美团拼好饭互助',
      tabLabel: '美团外卖',
      placeholder: '组队页右上角 ··· → 复制链接，粘贴到这里\n示例：#小程序://美团拼好饭/irq5mKol4vuK7tC',
      description: '粘贴完整 #小程序:// 链接；复制后打开微信，粘贴到聊天或搜索框即可打开',
      jumpUrl: 'https://h5.meituan.com',
      jumpUrlMini: 'weixin://',
      jumpFallback: 'https://h5.meituan.com',
      useLimitDefault: 1,
      useLimitFrontMax: 1,
      allowedKinds: 'mini',
      labelPresets: JSON.stringify(['两人团', '三人团', '四人团', '五人团']),
      requireContribution: true,
      contributionWindowHours: 24,
      useQuotaPerContribution: 1,
      sort: 2,
    },
    {
      activityKey: 'taobao_shangou',
      platform: 'taobao',
      name: '淘宝闪购互助',
      tabLabel: '淘宝闪购',
      placeholder: '粘贴淘宝闪购口令或小程序码',
      description: '淘宝闪购互助',
      jumpUrl: 'https://m.taobao.com',
      jumpUrlMini: 'weixin://',
      jumpFallback: 'https://m.taobao.com',
      useLimitDefault: 1,
      useLimitFrontMax: 1,
      allowedKinds: 'app,mini',
      labelPresets: JSON.stringify(['立减', '满减', '新人券', '团长券']),
      requireContribution: false,
      contributionWindowHours: 24,
      useQuotaPerContribution: 1,
      enabled: true,
      sort: 3,
    },
  ]
  for (const a of activities) {
    await prisma.activity.upsert({
      where: { activityKey: a.activityKey },
      create: a,
      update: a,
    })
  }

  // ========== 顶部入口按钮 ==========
  const entries = [
    { title: '领平台券', subtitle: '', variant: 'primary', action: 'url', jumpUrl: 'https://m.jd.com', openInNew: true, icon: '🎟️', enabled: true, sort: 10 },
    { title: '外卖券合集', subtitle: '', variant: 'outline', action: 'url', jumpUrl: 'https://m.jd.com', openInNew: true, icon: '🍱', enabled: true, sort: 20 },
    { title: '官方大额券', subtitle: '', variant: 'outline', action: 'promo_modal', jumpUrl: '', openInNew: false, icon: '🔥', enabled: true, sort: 30 },
    { title: '干饭方案', subtitle: '', variant: 'outline', action: 'copy', jumpUrl: '', copyContent: '', openInNew: false, icon: '🍚', enabled: true, sort: 40 },
  ] as any[]
  const existingEntries = await prisma.entry.count()
  if (existingEntries === 0) {
    for (const e of entries) await prisma.entry.create({ data: e })
  }

  // ========== 配置项 ==========
  for (const s of DEFAULT_SETTINGS) {
    const exists = await prisma.systemSetting.findUnique({ where: { key: s.key } })
    if (!exists) await prisma.systemSetting.create({ data: s as any })
  }

  // ========== 管理员 ==========
  const adminUsername = process.env.ADMIN_USERNAME || 'admin'
  const adminPassword = process.env.ADMIN_PASSWORD || 'wdzd@2026'
  const admin = await prisma.adminUser.findUnique({ where: { username: adminUsername } })
  if (!admin) {
    await prisma.adminUser.create({
      data: { username: adminUsername, passwordHash: hashPassword(adminPassword) },
    })
    console.log(`created admin: ${adminUsername} / ${adminPassword}`)
  }

  // ========== 官方 promo ==========
  const promos = [
    {
      activityKey: 'jd_waimai_quan',
      kind: 'app',
      rawContent: '复制打开京东app 每日必领大额券包 ￥E9pEO5x17WjbG8PZ￥ ZH9112',
      coreToken: 'E9pEO5x17WjbG8PZ',
      tokenLabel: 'App',
      promoTag: '官方大额券',
      promoTagColor: 'red',
      jumpUrl:
        'openapp.jdmobile://virtual?params=%7B%22category%22%3A%22jump%22%2C%22des%22%3A%22m%22%2C%22url%22%3A%22https%3A%2F%2Fm.jd.com%22%7D',
      clickCount: 0,
      sortOrder: 100,
      enabled: true,
    },
    {
      activityKey: 'meituan_waimai_quan',
      kind: 'app',
      rawContent: '1来美团，吃得更好，生活更好❤️复制整条信息，打开👉美团👈 http:/💰xhMmMxY2Q2MTg💰',
      coreToken: 'xhMmMxY2Q2MTg',
      tokenLabel: 'App',
      promoTag: '每日先领券',
      promoTagColor: 'red',
      jumpUrl: 'https://h5.meituan.com',
      clickCount: 0,
      sortOrder: 100,
      enabled: true,
    },
  ]
  const existingPromos = await prisma.promo.count()
  if (existingPromos === 0) {
    for (const p of promos) await prisma.promo.create({ data: p })
  }

  console.log('seed done')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
