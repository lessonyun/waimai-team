/**
 * 口令识别与 coreToken 提取
 * 仿 acdog.cn 的逻辑：按活动平台校验关键词 + 识别 kind
 */

export type ParseResult = {
  ok: boolean
  kind: 'app' | 'mini' | 'code' | null
  coreToken: string | null
  tip: string | null
}

const includesAny = (s: string, arr: string[]) => arr.some((x) => s.includes(x.toLowerCase()))

function extractCoreToken(raw: string): string {
  // 匹配 6+ 的字母数字下划线片段，取最长
  const matches = raw.match(/[A-Za-z0-9_-]{6,}/g)
  if (!matches || matches.length === 0) return raw.slice(0, 32)
  return matches.sort((a, b) => b.length - a.length)[0]
}

function platformGuard(
  platform: string,
  activityName: string
): { hits: string[]; tip: string } | null {
  const t = `${activityName} ${platform}`.toLowerCase()
  if (includesAny(t, ['京东', 'jd'])) {
    return {
      hits: ['京东', 'jd', 'jdmobile', 'openapp.jdmobile'],
      tip: '该活动需包含"京东/JD"相关关键词',
    }
  }
  if (includesAny(t, ['拼好饭', '美团拼好饭'])) {
    return {
      hits: ['美团拼好饭', '拼好饭', '#小程序', '小程序://'],
      tip: '须含「美团拼好饭」小程序链接（组队页 ··· → 复制链接）',
    }
  }
  if (includesAny(t, ['外卖', '美团', 'mt'])) {
    return {
      hits: ['外卖', '美团', 'mt', 'wm', 'eleme', '饿了么'],
      tip: '该活动需包含对应外卖平台关键词',
    }
  }
  if (includesAny(t, ['淘宝', 'tb', '天猫'])) {
    return {
      hits: ['淘宝', 'tb', 'taobao', '天猫', 'tmall'],
      tip: '该活动需包含"淘宝/天猫"相关关键词',
    }
  }
  return null
}

export function parseToken(
  raw: string,
  activity: { platform: string; name: string; allowedKinds: string }
): ParseResult {
  const s = String(raw || '').trim()
  if (!s || s.length < 6) {
    return { ok: false, kind: null, coreToken: null, tip: '内容太短，请粘贴完整口令' }
  }
  const noSpace = s.replace(/\s+/g, '')
  const lower = noSpace.toLowerCase()

  const guard = platformGuard(activity.platform, activity.name)
  if (guard && !includesAny(lower, guard.hits.map((x) => x.toLowerCase()))) {
    return { ok: false, kind: null, coreToken: null, tip: guard.tip }
  }

  // 美团特殊：必须有"美团拼好饭"且含 #小程序 链接
  if (activity.platform === 'meituan') {
    if (!lower.includes('美团拼好饭')) {
      return {
        ok: false,
        kind: null,
        coreToken: null,
        tip: '链接里须有「美团拼好饭」。组队页右上角 ··· → 复制链接，见上方说明。',
      }
    }
    if (!includesAny(lower, ['#小程序', '小程序://', 'gh_', 'weixin://'])) {
      return { ok: false, kind: null, coreToken: null, tip: '请粘贴 #小程序:// 开头的完整链接' }
    }
    return { ok: true, kind: 'mini', coreToken: extractCoreToken(s), tip: null }
  }

  let kind: 'app' | 'mini' | 'code' | null = null
  if (includesAny(lower, ['mini', 'gh_', 'weixin://', '小程序'])) kind = 'mini'
  else if (includesAny(lower, ['openapp.', 'jdmobile://', 'taobao://', 'tmall://'])) kind = 'app'
  else if (includesAny(lower, ['口令', '￥', '复制'])) kind = 'code'

  if (!kind) {
    return { ok: false, kind: null, coreToken: null, tip: '未识别到可用的口令或小程序码' }
  }

  const allowed = activity.allowedKinds.split(',').map((x) => x.trim())
  const mappedKind = kind === 'code' ? 'app' : kind // code 当作 app 口令
  if (!allowed.includes(mappedKind)) {
    return {
      ok: false,
      kind: null,
      coreToken: null,
      tip: `该活动仅支持 ${allowed.join(' / ')} 类型`,
    }
  }

  return { ok: true, kind: mappedKind as 'app' | 'mini', coreToken: extractCoreToken(s), tip: null }
}

/**
 * 口令脱敏显示：首 4 位 + *** + 末 4 位
 */
export function maskToken(coreToken: string): string {
  if (!coreToken) return ''
  if (coreToken.length <= 8) return coreToken
  return coreToken.slice(0, 4) + '***' + coreToken.slice(-4)
}
