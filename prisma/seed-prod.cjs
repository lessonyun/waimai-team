const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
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
      placeholder: '开发中：本 Tab 暂不收集用户口令',
      description: '淘宝闪购互助 · 开发中。右上角「联系」反馈。',
      jumpUrl: 'https://m.taobao.com',
      jumpUrlMini: '',
      jumpFallback: 'https://m.taobao.com',
      useLimitDefault: 1,
      useLimitFrontMax: 1,
      allowedKinds: 'app',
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

  await prisma.promo.deleteMany({})
  for (const p of promos) {
    await prisma.promo.create({ data: p })
  }

  console.log('seed done')
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
