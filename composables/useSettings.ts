/**
 * 公共配置：加载 + 应用主题 CSS 变量
 * 通过 /api/token-help/settings 获取公开配置，渲染前注入
 */

type Settings = Record<string, any>
const settingsState = ref<Settings>({})

function hex2rgb(hex: string): string {
  const v = hex.replace('#', '').trim()
  if (v.length !== 3 && v.length !== 6) return ''
  const x = v.length === 3 ? v.split('').map((c) => c + c).join('') : v
  const r = parseInt(x.slice(0, 2), 16)
  const g = parseInt(x.slice(2, 4), 16)
  const b = parseInt(x.slice(4, 6), 16)
  if ([r, g, b].some((n) => Number.isNaN(n))) return ''
  return `${r} ${g} ${b}`
}

function mix(rgb: string, target: string, amount: number): string {
  const [r1, g1, b1] = rgb.split(' ').map(Number)
  const [r2, g2, b2] = target.split(' ').map(Number)
  const r = Math.round(r1 + (r2 - r1) * amount)
  const g = Math.round(g1 + (g2 - g1) * amount)
  const b = Math.round(b1 + (b2 - b1) * amount)
  return `${r} ${g} ${b}`
}

export function applyTheme(settings: Settings) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const primary = hex2rgb(settings['theme.primary'] || '#F97316')
  const dark = hex2rgb(settings['theme.primaryDark'] || '#EA580C')
  const light = hex2rgb(settings['theme.primaryLight'] || '#FFEDD5')
  const accent = hex2rgb(settings['theme.accent'] || '#0EA5E9')
  if (primary) {
    root.style.setProperty('--brand-500', primary)
    // 自动生成 400/600 via 与白/黑混合
    root.style.setProperty('--brand-400', mix(primary, '255 255 255', 0.15))
    root.style.setProperty('--brand-700', dark || mix(primary, '0 0 0', 0.2))
  }
  if (dark) {
    root.style.setProperty('--brand-600', dark)
  }
  if (light) {
    root.style.setProperty('--brand-100', light)
    root.style.setProperty('--brand-50', mix(light, '255 255 255', 0.5))
    root.style.setProperty('--brand-300', mix(light, '0 0 0', 0.12))
  }
  if (accent) root.style.setProperty('--accent', accent)
}

export function useSiteSettings() {
  return settingsState
}

export async function loadAndApplySettings() {
  try {
    const res: any = await $fetch('/api/token-help/settings')
    const data = res?.data || {}
    settingsState.value = data
    applyTheme(data)
    return data
  } catch {
    return {}
  }
}
