import { prisma } from './prisma'

/**
 * SystemSetting 封装：读 / 批量读 / 公开集 / 写 / 默认值
 */
export type SettingValueType = 'string' | 'json' | 'html' | 'url'

export async function getSetting(key: string, fallback = ''): Promise<string> {
  const s = await prisma.systemSetting.findUnique({ where: { key } })
  return s?.value ?? fallback
}

export async function getSettings(prefix?: string) {
  const where = prefix ? { key: { startsWith: prefix } } : undefined
  return prisma.systemSetting.findMany({ where, orderBy: [{ group: 'asc' }, { key: 'asc' }] })
}

export async function getPublicSettings(): Promise<Record<string, any>> {
  const rows = await prisma.systemSetting.findMany({ where: { isPublic: true } })
  const out: Record<string, any> = {}
  for (const r of rows) {
    if (r.type === 'json') {
      try { out[r.key] = JSON.parse(r.value || 'null') } catch { out[r.key] = null }
    } else {
      out[r.key] = r.value
    }
  }
  return out
}

export async function upsertSetting(key: string, value: string, opts: { type?: SettingValueType; group?: string; note?: string; isPublic?: boolean } = {}) {
  return prisma.systemSetting.upsert({
    where: { key },
    create: {
      key,
      value,
      type: opts.type ?? 'string',
      group: opts.group ?? 'misc',
      note: opts.note ?? '',
      isPublic: opts.isPublic ?? false,
    },
    update: {
      value,
      ...(opts.type ? { type: opts.type } : {}),
      ...(opts.group ? { group: opts.group } : {}),
      ...(opts.note != null ? { note: opts.note } : {}),
      ...(opts.isPublic != null ? { isPublic: opts.isPublic } : {}),
    },
  })
}

/** 默认配置：首次部署时 seed */
export const DEFAULT_SETTINGS = [
  // 主题（CSS 变量）
  { key: 'theme.primary', value: '#F97316', type: 'string', group: 'theme', note: '主色 (Tailwind brand-500)', isPublic: true },
  { key: 'theme.primaryDark', value: '#EA580C', type: 'string', group: 'theme', note: '主色深 (hover)', isPublic: true },
  { key: 'theme.primaryLight', value: '#FFEDD5', type: 'string', group: 'theme', note: '主色浅 (背景)', isPublic: true },
  { key: 'theme.accent', value: '#0EA5E9', type: 'string', group: 'theme', note: '辅助色 (链接)', isPublic: true },

  // 站点文案
  { key: 'site.title', value: '外卖互助', type: 'string', group: 'site', note: '顶部标题', isPublic: true },
  { key: 'site.subtitle', value: 'wdzd.52xnz.cn', type: 'string', group: 'site', note: '顶部副标题', isPublic: true },
  { key: 'site.heroTitle', value: '省钱三步走', type: 'string', group: 'site', note: '主卡片标题', isPublic: true },
  { key: 'site.heroSteps', value: '① 先领券|② 组队互助|③ 叠券下单', type: 'string', group: 'site', note: '三步用 | 分隔', isPublic: true },
  { key: 'site.heroSubtitle', value: '先领平台券，再互助拿额外券，下单更便宜', type: 'string', group: 'site', note: '主卡片说明', isPublic: true },
  { key: 'site.tipText', value: 'Tip：如口令未使用，请及时退回次数，大家共建维护互助。', type: 'string', group: 'site', note: '待使用区提示', isPublic: true },
  { key: 'site.footerText', value: '© 外卖互助 · 仅作信息互助展示，不代表任何平台立场', type: 'string', group: 'site', note: '页脚', isPublic: true },

  // 关于弹窗
  { key: 'modal.about.title', value: '关于', type: 'string', group: 'modal', note: '', isPublic: true },
  { key: 'modal.about.body', value: '外卖互助是一个用户自发的口令互助池：你贡献一个口令，就能用别人贡献的口令。\n\n所有口令均由用户上传，平台仅做搬运展示，请自行甄别使用。\n\n如有问题请联系管理员。', type: 'html', group: 'modal', note: '关于弹窗正文 (支持换行)', isPublic: true },

  // 加群弹窗
  { key: 'modal.group.title', value: '加群领券', type: 'string', group: 'modal', note: '', isPublic: true },
  { key: 'modal.group.body', value: '扫码加入微信群，第一时间领取官方大额券。', type: 'html', group: 'modal', note: '加群弹窗正文', isPublic: true },
  { key: 'modal.group.qrUrl', value: '', type: 'url', group: 'modal', note: '加群二维码图片 URL', isPublic: true },

  // 常用入口弹窗
  { key: 'modal.entries.title', value: '常用入口', type: 'string', group: 'modal', note: '', isPublic: true },
  { key: 'modal.entries.body', value: '更多入口即将上线，欢迎扫码关注最新动态。', type: 'html', group: 'modal', note: '常用入口弹窗正文', isPublic: true },
  { key: 'modal.entries.qrUrl', value: '', type: 'url', group: 'modal', note: '公众号二维码 URL', isPublic: true },
]

export async function seedDefaultSettings() {
  for (const s of DEFAULT_SETTINGS) {
    const exists = await prisma.systemSetting.findUnique({ where: { key: s.key } })
    if (!exists) {
      await prisma.systemSetting.create({ data: s as any })
    }
  }
}
