<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, reactive, nextTick } from 'vue'
import { loadAndApplySettings, useSiteSettings } from '~/composables/useSettings'

type Activity = {
  id: number
  activityKey: string
  platform: string
  name: string
  tabLabel: string
  placeholder: string
  description: string
  jumpUrl: string
  jumpUrlMini: string
  jumpFallback: string
  useLimitDefault: number
  useLimitFrontMax: number
  allowedKinds: string[]
  labelPresets?: string[]
  requireContribution: boolean
  contributionWindowHours: number
  useQuotaPerContribution: number
  enabled: boolean
}

type Item = {
  id: number
  platform: string
  activityKey: string
  kind: 'app' | 'mini' | 'code'
  coreToken: string
  tokenLabel: string
  rawContent: string
  useLimit: number
  useCount: number
  used: number
  timestamp: number
  ipMasked: string
  userId?: string
}

type Promo = {
  id: number
  activityKey: string
  kind: string
  rawContent: string
  coreToken: string
  tokenLabel: string
  promoTag: string
  promoTagColor: string
  jumpUrl: string
  jumpUrlMini: string
  clickCount: number
  sortOrder: number
}

type Entry = {
  id: number
  title: string
  subtitle: string
  variant: 'primary' | 'outline' | 'accent'
  action: 'url' | 'promo_modal' | 'about' | 'group' | 'entries' | 'copy'
  jumpUrl: string
  copyContent: string
  openInNew: boolean
  icon: string
}

const cfg = useRuntimeConfig().public
const settings = useSiteSettings()

// 加载活动
const { data: actResp } = await useFetch('/api/token-help/activities', { server: true })
const activities = computed<Activity[]>(() => actResp.value?.data || [])

// 顶部入口按钮
const { data: entriesResp } = await useFetch('/api/token-help/entries', { server: true })
const entries = computed<Entry[]>(() => entriesResp.value?.data || [])

// SSR 初始加载公开 setting
const { data: settingsResp } = await useFetch('/api/token-help/settings', { server: true })
if (settingsResp.value?.data) {
  settings.value = settingsResp.value.data
}

const route = useRoute()
const initialTab = (() => {
  const q = route.query
  const tab = String(q.tab || q.activity || '')
  if (tab) {
    const match = activities.value.find((a) => a.activityKey === tab || a.platform === tab)
    if (match) return match.activityKey
  }
  return activities.value[0]?.activityKey || 'jd_waimai_quan'
})()
const activeKey = ref(initialTab)
const current = computed(() => activities.value.find((a) => a.activityKey === activeKey.value) || null)

// ---- 输入 ----
const rawInput = ref('')
const detect = reactive<{ ok: boolean; kind: string | null; coreToken: string | null; tip: string | null }>({
  ok: false,
  kind: null,
  coreToken: null,
  tip: null,
})
const customLabel = ref('')
const useLimitInput = ref(1)
const labelInputEl = ref<HTMLInputElement | null>(null)

const labelPresets = computed<string[]>(() => {
  if (current.value?.labelPresets?.length) return current.value.labelPresets
  const p = current.value?.platform
  if (p === 'jd') return ['4-3', '5-4', '6-5', '三人团', '四人团']
  if (p === 'meituan') return ['两人团', '三人团', '四人团', '五人团']
  if (p === 'taobao') return ['立减', '满减', '新人券', '团长券']
  return ['三人团', '四人团']
})

function detectLocal(s: string, act: Activity | null) {
  if (!s || !act) {
    detect.ok = false
    detect.kind = null
    detect.coreToken = null
    detect.tip = null
    return
  }
  const t = s.trim()
  if (t.length < 6) {
    detect.ok = false
    detect.tip = '内容太短'
    return
  }
  const lower = t.toLowerCase()
  const isMini = /(#小程序|小程序:\/\/|gh_|weixin:\/\/)/.test(lower)
  const isApp = /(openapp\.|jdmobile:\/\/|taobao:\/\/|tmall:\/\/)/.test(lower)
  const isCode = /[￥¥]|口令|复制/.test(t)

  if (act.platform === 'meituan') {
    if (!t.includes('美团拼好饭')) {
      Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: '链接里须含「美团拼好饭」' })
      return
    }
    if (!isMini) {
      Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: '请粘贴 #小程序:// 链接' })
      return
    }
    const core = (t.match(/[A-Za-z0-9_-]{6,}/g) || []).sort((a, b) => b.length - a.length)[0] || ''
    Object.assign(detect, { ok: true, kind: 'mini', coreToken: core, tip: null })
    return
  }

  if (act.platform === 'jd') {
    if (!/(京东|jd)/i.test(t)) {
      Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: '需包含"京东/JD"关键词' })
      return
    }
  }
  if (act.platform === 'taobao') {
    if (!/(淘宝|taobao|天猫|tmall|tb)/i.test(t)) {
      Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: '需包含"淘宝/天猫"关键词' })
      return
    }
  }

  let kind: 'app' | 'mini' | null = null
  if (isMini) kind = 'mini'
  else if (isApp || isCode) kind = 'app'

  if (!kind) {
    Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: '未识别到可用的口令或小程序码' })
    return
  }
  if (!act.allowedKinds.includes(kind)) {
    Object.assign(detect, { ok: false, kind: null, coreToken: null, tip: `该活动仅支持 ${act.allowedKinds.join('/')}` })
    return
  }
  const core = (t.match(/[A-Za-z0-9_-]{6,}/g) || []).sort((a, b) => b.length - a.length)[0] || ''
  Object.assign(detect, { ok: true, kind, coreToken: core, tip: null })
}

watch([rawInput, activeKey], ([v, k]) => {
  const act = activities.value.find((a) => a.activityKey === k) || null
  detectLocal(v, act)
})

// ---- 列表 ----
const unused = reactive<{ items: Item[]; total: number; page: number; pageSize: number; hasMore: boolean }>({
  items: [], total: 0, page: 1, pageSize: 10, hasMore: false,
})
const used = reactive<{ items: Item[]; total: number; page: number; pageSize: number; hasMore: boolean; buckets: any }>({
  items: [], total: 0, page: 1, pageSize: 10, hasMore: false, buckets: { app: 0, mini: 0 },
})
const loading = ref(false)
const promos = ref<Promo[]>([])
const newHighlight = ref<Set<number>>(new Set())

async function fetchAll() {
  if (!current.value) return
  loading.value = true
  try {
    const [listRes, promoRes] = await Promise.all([
      $fetch<any>('/api/token-help/list', {
        query: { activityKey: current.value.activityKey, unusedPage: 1, usedPage: 1, unusedSize: 10, usedSize: 10, only: 'all' },
      }),
      $fetch<any>('/api/token-help/promos', {
        query: { activityKey: current.value.activityKey },
      }),
    ])
    const d = listRes?.data || {}
    if (d.unused) Object.assign(unused, d.unused)
    if (d.used) Object.assign(used, d.used)
    promos.value = promoRes?.data || []
    await fetchMe()
  } finally {
    loading.value = false
  }
}

async function loadMore(which: 'unused' | 'used') {
  if (!current.value) return
  const target = which === 'unused' ? unused : used
  if (!target.hasMore) return
  const nextPage = target.page + 1
  const res = await $fetch<any>('/api/token-help/list', {
    query: {
      activityKey: current.value.activityKey,
      unusedPage: which === 'unused' ? nextPage : 1,
      usedPage: which === 'used' ? nextPage : 1,
      unusedSize: 10, usedSize: 10, only: which,
    },
  })
  const d = res?.data?.[which]
  if (!d) return
  target.items = [...target.items, ...d.items]
  target.page = d.page
  target.hasMore = d.hasMore
  target.total = d.total
}

const me = reactive({
  requireContribution: true,
  hasContribution: false,
  quotaRemaining: 0,
  quotaTotal: 0,
})
async function fetchMe() {
  if (!current.value) return
  const res = await $fetch<any>('/api/token-help/me', { query: { activityKey: current.value.activityKey } })
  Object.assign(me, res?.data || {})
}

// ---- SSE 实时 ----
let es: EventSource | null = null
function openStream() {
  if (!current.value) return
  try { es?.close() } catch {}
  es = new EventSource(`/api/token-help/stream?activityKey=${encodeURIComponent(current.value.activityKey)}`)
  es.onmessage = (e) => {
    try {
      const ev = JSON.parse(e.data)
      if (ev.type === 'token:add' || ev.type === 'token:update' || ev.type === 'token:remove') {
        // 轻量刷新第一页，不整站 reload
        refreshFirstPage()
        if (ev.type === 'token:add' && ev.id) newHighlight.value.add(ev.id)
        setTimeout(() => newHighlight.value.delete(ev.id), 1200)
      } else if (ev.type === 'promo:update') {
        refreshFirstPage()
        refreshPromos()
      } else if (ev.type === 'activity:update' || ev.type === 'setting:update') {
        location.reload()
      }
    } catch {}
  }
  es.onerror = () => {
    // 尝试 5s 后重连
    try { es?.close() } catch {}
    es = null
    setTimeout(() => { if (current.value) openStream() }, 5000)
  }
}
async function refreshFirstPage() {
  if (!current.value) return
  const res = await $fetch<any>('/api/token-help/list', {
    query: { activityKey: current.value.activityKey, unusedPage: 1, usedPage: 1, unusedSize: 10, usedSize: 10, only: 'all' },
  }).catch(() => null)
  if (!res) return
  const d = res.data || {}
  if (d.unused) Object.assign(unused, d.unused)
  if (d.used) Object.assign(used, d.used)
}
async function refreshPromos() {
  if (!current.value) return
  const res = await $fetch<any>('/api/token-help/promos', { query: { activityKey: current.value.activityKey } }).catch(() => null)
  if (res?.data) promos.value = res.data
}

// ---- 时间 ----
const nowTick = ref(Date.now())
let tickTimer: any = null
let pollTimer: any = null
onMounted(() => {
  loadAndApplySettings()
  fetchAll()
  openStream()
  tickTimer = setInterval(() => (nowTick.value = Date.now()), 1000)
  pollTimer = setInterval(fetchAll, 60000) // 兜底轮询
})
onBeforeUnmount(() => {
  clearInterval(tickTimer)
  clearInterval(pollTimer)
  try { es?.close() } catch {}
})

watch(activeKey, () => {
  unused.items = []
  used.items = []
  promos.value = []
  fetchAll()
  openStream()
})

function switchTo(key: string) {
  activeKey.value = key
  const url = new URL(window.location.href)
  url.searchParams.set('tab', key)
  history.replaceState(null, '', url.toString())
}

const nowTimeStr = computed(() => {
  const d = new Date(nowTick.value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
})

// ---- 粘贴 ----
async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText()
    if (text) rawInput.value = text
  } catch {
    toast('请手动长按粘贴')
  }
}

// ---- 提交 ----
const submitting = ref(false)
async function submitAdd() {
  if (!current.value || !detect.ok) return
  const useLimit = Math.min(Math.max(1, useLimitInput.value || current.value.useLimitDefault), current.value.useLimitFrontMax)
  submitting.value = true
  try {
    const res = await $fetch<any>('/api/token-help/add', {
      method: 'POST',
      body: {
        activityKey: current.value.activityKey,
        rawContent: rawInput.value,
        tokenLabel: customLabel.value.trim(),
        useLimit,
      },
    })
    const d = res?.data
    if (!d || d.success === false) {
      toast(d?.message || '提交失败', 'warning')
    } else {
      rawInput.value = ''
      customLabel.value = ''
      toast(d.duplicate ? '已追加额度' : '提交成功，已生成互助入口', 'success')
      await fetchAll()
    }
  } catch {
    toast('提交失败')
  } finally {
    submitting.value = false
  }
}

// ---- 使用 ----
const busyUse = ref(new Set<number>())
const useModal = reactive({
  open: false,
  rawContent: '',
  jumpUrl: '',
  kind: '',
  tokenId: 0,
  useToken: '',
  contribId: 0,
})
async function doUse(item: Item) {
  const isPromo = (item as any).isPromo || (item as any).entityKind === 'promo'
  const busyKey = (isPromo ? 'p' : 'u') + item.id
  if (busyUse.value.has(busyKey as any)) return
  busyUse.value.add(busyKey as any)
  try {
    const res = await $fetch<any>('/api/token-help/use', {
      method: 'POST',
      body: { id: item.id, isPromo },
    })
    const d = res?.data
    if (!d?.ok) {
      if (d?.code === 'need_contribution') showGate.value = true
      else toast(d?.message || '操作失败', 'warning')
      return
    }
    // 弹出"已领到口令"弹窗，不自动跳转
    Object.assign(useModal, {
      open: true,
      rawContent: d.rawContent || '',
      jumpUrl: d.jumpUrl || d.fallbackUrl || '',
      kind: d.kind || '',
      tokenId: isPromo ? 0 : item.id, // promo 不可 revert
      useToken: d.useToken || '',
      contribId: d.contribId || 0,
    })
    if (!isPromo) fetchAll()
  } finally {
    busyUse.value.delete(busyKey as any)
  }
}

async function onRevert(payload: { id: number; useToken: string; contribId?: number }) {
  const r = await $fetch<any>('/api/token-help/use/revert', {
    method: 'POST',
    body: { id: payload.id, useToken: payload.useToken, contribId: payload.contribId },
  }).catch(() => null)
  const d = r?.data
  if (d?.ok) {
    toast('已退回使用次数', 'success')
    useModal.open = false
    fetchAll()
  } else {
    toast(d?.message || '退回失败', 'warning')
  }
}

// ---- 分享 ----
const shareModal = reactive({ open: false, url: '' })
function doShare(item: Item) {
  shareModal.url = `${location.origin}/kl?tab=${activeKey.value}#item-${item.id}`
  shareModal.open = true
}

// ---- Promo 弹窗 ----
const promoModal = reactive({ open: false })
async function doPromoClick(p: Promo) {
  const act = current.value
  if (!act) return
  $fetch('/api/token-help/promo-click', { method: 'POST', body: { id: p.id } }).catch(() => {})
  p.clickCount = (p.clickCount || 0) + 1
  // 同样用"已领到口令"弹窗展示 promo 内容
  Object.assign(useModal, {
    open: true,
    rawContent: p.rawContent,
    jumpUrl: p.jumpUrl || act.jumpUrl || act.jumpFallback,
    kind: p.kind,
    tokenId: 0, // 不可 revert
    useToken: '',
    contribId: 0,
  })
}

// ---- 顶部 4 按钮 ----
const infoModal = reactive({ open: false, title: '', body: '', qrUrl: '', ctaText: '', ctaHref: '' })
function clickEntry(e: Entry) {
  switch (e.action) {
    case 'url':
      if (!e.jumpUrl) return
      if (e.openInNew) window.open(e.jumpUrl, '_blank')
      else window.location.href = e.jumpUrl
      break
    case 'promo_modal':
      promoModal.open = true
      break
    case 'about':
      openAbout()
      break
    case 'group':
      openGroup()
      break
    case 'entries':
      openEntries()
      break
    case 'copy':
      const text = e.copyContent || e.title
      copyText(text)
      toast('已复制到剪贴板', 'success')
      if (e.jumpUrl) {
        setTimeout(() => { window.location.href = e.jumpUrl }, 300)
      }
      break
  }
}
function openAbout() {
  infoModal.open = true
  infoModal.title = settings.value['modal.about.title'] || '关于'
  infoModal.body = settings.value['modal.about.body'] || ''
  infoModal.qrUrl = ''
  infoModal.ctaText = ''
  infoModal.ctaHref = ''
}
function openGroup() {
  infoModal.open = true
  infoModal.title = settings.value['modal.group.title'] || '加群'
  infoModal.body = settings.value['modal.group.body'] || ''
  infoModal.qrUrl = settings.value['modal.group.qrUrl'] || ''
  infoModal.ctaText = ''
  infoModal.ctaHref = ''
}
function openEntries() {
  infoModal.open = true
  infoModal.title = settings.value['modal.entries.title'] || '常用入口'
  infoModal.body = settings.value['modal.entries.body'] || ''
  infoModal.qrUrl = settings.value['modal.entries.qrUrl'] || ''
  infoModal.ctaText = ''
  infoModal.ctaHref = ''
}

// ---- 工具 ----
async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch {}
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.top = '-1000px'
  document.body.appendChild(ta)
  ta.focus(); ta.select()
  document.execCommand('copy')
  document.body.removeChild(ta)
  return true
}

const toasts = ref<{ id: number; msg: string; type: string }[]>([])
let toastSeq = 0
function toast(msg: string, type: 'info' | 'success' | 'warning' = 'info') {
  const id = ++toastSeq
  toasts.value.push({ id, msg, type })
  setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id) }, 2400)
}

const showGate = ref(false)

function maskDisplay(t: string) {
  if (!t) return ''
  if (t.length <= 8) return t
  return t.slice(0, 4) + '***' + t.slice(-4)
}

const promoTagBg = (c: string) => {
  switch (c) {
    case 'red': return 'bg-red-100 text-red-600 border-red-200'
    case 'amber': return 'bg-amber-100 text-amber-700 border-amber-200'
    case 'orange': return 'bg-orange-100 text-orange-600 border-orange-200'
    case 'green': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'blue': return 'bg-sky-100 text-sky-700 border-sky-200'
    default: return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

// ---- 站点文案 ----
const siteTitle = computed(() => settings.value['site.title'] || '外卖互助')
const siteSubtitle = computed(() => settings.value['site.subtitle'] || 'wdzd.52xnz.cn')
const heroTitle = computed(() => settings.value['site.heroTitle'] || '省钱三步走')
const heroSteps = computed(() => (settings.value['site.heroSteps'] || '① 先领券|② 组队互助|③ 叠券下单').split('|'))
const heroSubtitle = computed(() => settings.value['site.heroSubtitle'] || '先领平台券，再互助拿额外券，下单更便宜')
const tipText = computed(() => settings.value['site.tipText'] || '')
const footerText = computed(() => settings.value['site.footerText'] || '')

// 按钮样式
function entryClass(variant: string) {
  if (variant === 'primary') return 'bg-brand-500 hover:bg-brand-600 text-white border border-brand-500'
  if (variant === 'accent') return 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-500'
  return 'bg-white text-brand-700 border border-brand-300 hover:bg-brand-50'
}
</script>

<template>
  <div class="mobile-frame flex flex-col min-h-screen">
    <!-- 顶部导航 -->
    <header class="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-100">
      <div class="flex items-center justify-between px-4 py-3">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold">外</div>
          <div class="leading-tight">
            <div class="text-[15px] font-bold text-slate-800">{{ siteTitle }}</div>
            <div class="text-[11px] text-slate-500">{{ siteSubtitle }}</div>
          </div>
        </div>
        <div class="flex gap-1.5 text-xs">
          <button class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium" @click="openEntries">常用入口</button>
          <button class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium" @click="openGroup">加群</button>
          <button class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium" @click="openAbout">关于</button>
        </div>
      </div>
    </header>

    <main class="flex-1 px-3 pt-3 pb-20">
      <!-- 顶部卡片 -->
      <section class="bg-white border-0 rounded-2xl shadow-sm p-4 mb-3"
        style="background:radial-gradient(circle at 50% 45%,rgb(var(--brand-100) / 0.6) 0,rgb(var(--brand-50) / 0.3) 40%,transparent 72%),linear-gradient(180deg,#fff,#fffdfa);">
        <h1 class="text-[18px] font-bold text-slate-900 leading-tight">{{ siteTitle }}</h1>
        <p class="text-xs text-slate-500 mt-1">{{ heroSubtitle }}</p>

        <!-- 省钱三步走 -->
        <div class="rounded-xl py-2.5 px-3 mt-3" style="background:rgba(255,255,255,0.55);backdrop-filter:saturate(115%) blur(2px);">
          <div class="text-center text-[15px] font-bold text-slate-900 mb-2">{{ heroTitle }}</div>
          <div class="flex items-center justify-center flex-wrap gap-2 text-[13px]">
            <template v-for="(step, idx) in heroSteps" :key="idx">
              <span :class="idx === 0 ? 'text-brand-500 font-bold' : 'text-slate-500'">{{ step }}</span>
              <span v-if="idx < heroSteps.length - 1" class="text-slate-300">→</span>
            </template>
          </div>
          <p class="text-center text-xs text-slate-500 mt-2">{{ heroSubtitle }}</p>

          <!-- 顶部入口按钮（后台可配） -->
          <div class="grid grid-cols-2 gap-2 mt-3">
            <button v-for="e in entries" :key="e.id"
              @click="clickEntry(e)"
              :class="['h-10 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1 transition', entryClass(e.variant)]">
              <span v-if="e.icon" class="text-base leading-none">{{ e.icon }}</span>
              <span>{{ e.title }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Tabs -->
      <section class="bg-white rounded-2xl shadow-sm p-1.5 mb-3">
        <div class="grid grid-cols-3 gap-1">
          <button v-for="a in activities" :key="a.activityKey"
            @click="switchTo(a.activityKey)"
            :class="[
              'h-10 rounded-xl text-sm font-semibold transition',
              activeKey === a.activityKey
                ? 'bg-brand-500 text-white shadow'
                : 'text-slate-600 hover:bg-slate-50',
            ]">
            {{ a.tabLabel }}
          </button>
        </div>
      </section>

      <!-- 输入区 -->
      <section v-if="current" class="bg-white rounded-2xl shadow-sm p-3 mb-3">
        <textarea v-model="rawInput"
          class="w-full h-28 resize-none rounded-xl border border-slate-200 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 p-3 text-sm leading-relaxed placeholder-slate-400"
          :placeholder="current.placeholder"></textarea>

        <!-- 检测提示 -->
        <div v-if="rawInput" class="mt-2">
          <div v-if="detect.ok"
            class="text-[12px] rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 inline-flex items-center gap-2">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            已识别：{{ detect.kind === 'mini' ? '小程序码' : 'App 口令' }} · {{ maskDisplay(detect.coreToken || '') }}
          </div>
          <div v-else class="text-[12px] rounded-lg bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1.5">
            {{ detect.tip || '识别中…' }}
          </div>
        </div>

        <!-- 参数 -->
        <div v-if="detect.ok" class="mt-3 space-y-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs text-slate-600 shrink-0">口令类型</span>
            <button v-for="p in labelPresets" :key="p"
              @click="customLabel = p"
              :class="[
                'h-7 px-2.5 rounded-md text-xs font-medium border transition',
                customLabel === p
                  ? 'bg-brand-500 border-brand-500 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300',
              ]">
              {{ p }}
            </button>
            <button
              @click="customLabel = ''; nextTick(() => labelInputEl?.focus?.())"
              :class="[
                'h-7 px-2.5 rounded-md text-xs font-medium border transition',
                customLabel && !labelPresets.includes(customLabel)
                  ? 'bg-brand-500 border-brand-500 text-white'
                  : 'bg-white border-slate-200 text-slate-500',
              ]">
              自定义
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input ref="labelInputEl" v-model="customLabel" maxlength="10"
              placeholder="≤10字描述（可选）"
              class="w-40 h-7 px-2 text-xs rounded border border-slate-200 focus:border-brand-400 focus:ring-1 focus:ring-brand-100" />
            <span class="text-[11px] text-slate-400">选上方类型或自填描述</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-600">可用次数</span>
            <div class="inline-flex items-center gap-1">
              <button v-for="n in current.useLimitFrontMax" :key="n"
                @click="useLimitInput = n"
                :class="[
                  'w-7 h-7 rounded-md text-xs font-semibold border transition',
                  useLimitInput === n
                    ? 'bg-brand-500 border-brand-500 text-white'
                    : 'bg-white border-slate-200 text-slate-600',
                ]">
                {{ n }}次
              </button>
            </div>
          </div>
        </div>

        <button
          :disabled="!detect.ok || submitting"
          @click="submitAdd"
          class="mt-3 w-full h-11 rounded-xl text-white text-sm font-semibold transition"
          :class="detect.ok && !submitting ? 'bg-brand-500 hover:bg-brand-600 shadow-sm' : 'bg-slate-300 cursor-not-allowed'">
          {{ submitting ? '提交中…' : '发起组队' }}
        </button>

        <div v-if="current.requireContribution" class="mt-2.5 text-[11px] leading-relaxed rounded-lg bg-amber-50 border border-amber-200 text-amber-700 px-2.5 py-1.5">
          <strong class="font-bold">准入门槛：</strong>先粘贴 1 条你自己的口令帮他人，即可获得
          <span class="font-semibold">{{ current.useQuotaPerContribution }}</span> 次使用别人口令的额度（{{ current.contributionWindowHours }}h 内有效）。
          <span v-if="me.hasContribution" class="font-semibold text-emerald-700 ml-1">
            剩余额度：{{ me.quotaRemaining }}
          </span>
        </div>
      </section>

      <!-- 待使用列表 -->
      <section class="bg-white rounded-2xl shadow-sm p-3 mb-3">
        <div class="flex items-center justify-between mb-1.5">
          <h3 class="text-[15px] font-bold text-slate-900">
            待使用 <span class="text-brand-500 text-base">{{ unused.total }}</span>
          </h3>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] text-slate-500 tabular-nums">{{ nowTimeStr }}</span>
            <span class="text-[10px] text-emerald-600 flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />实时
            </span>
          </div>
        </div>

        <div class="flex items-center gap-1.5 text-[11px] mb-1.5 flex-wrap">
          <a :href="cfg.cpsJumpUrls.couponHub" target="_blank" class="text-slate-500 hover:text-brand-600">千层方案</a>
          <span class="text-slate-300">·</span>
          <a :href="cfg.cpsJumpUrls.jd" target="_blank" class="text-brand-600 font-semibold underline hover:text-brand-700">立即领券</a>
          <span class="text-slate-300">·</span>
          <span class="text-slate-500">→ 组队</span>
          <span class="text-slate-300">→</span>
          <span class="text-slate-500">叠券下单</span>
        </div>

        <p class="text-[11px] text-slate-500 mb-2">{{ tipText }}</p>

        <ul v-if="unused.items.length > 0" class="flex flex-col gap-2">
          <template v-for="item in unused.items" :key="(item.isPromo ? 'p' : 'u') + item.id">
            <div :class="newHighlight.has(item.id) ? 'wmt-row-new' : ''">
              <TokenRow :item="item" @use="doUse" @share="doShare" :now="nowTick" />
            </div>
          </template>
        </ul>

        <div v-else class="text-center text-sm text-slate-400 py-8">
          {{ loading ? '加载中…' : '暂无口令，快粘贴你的让别人也帮到你' }}
        </div>

        <div v-if="unused.hasMore" class="mt-3 text-center">
          <button @click="loadMore('unused')"
            class="text-xs text-sky-600 hover:text-sky-700 font-medium">加载更多</button>
        </div>
      </section>

      <!-- 已使用 -->
      <section class="bg-white rounded-2xl shadow-sm p-3 mb-3">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-[15px] font-bold text-slate-900">
            已使用 <span class="text-slate-500 text-base">{{ used.total }}</span>
          </h3>
          <div class="flex gap-1.5 text-[10px] font-semibold">
            <span class="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-600">App {{ used.buckets?.app || 0 }}</span>
            <span class="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">小程序 {{ used.buckets?.mini || 0 }}</span>
          </div>
        </div>

        <ul class="flex flex-col gap-2 opacity-80">
          <TokenRow v-for="item in used.items" :key="'used' + item.id" :item="item" @use="doUse" @share="doShare" :now="nowTick" used-view />
        </ul>
        <div v-if="used.items.length === 0" class="text-center text-xs text-slate-400 py-4">暂无</div>

        <div v-if="used.hasMore" class="mt-3 text-center">
          <button @click="loadMore('used')"
            class="text-xs text-sky-600 hover:text-sky-700 font-medium">加载更多</button>
        </div>
      </section>

      <footer class="text-center text-[11px] text-slate-400 py-4 leading-relaxed whitespace-pre-wrap">
        {{ footerText }}
      </footer>
    </main>

    <!-- 准入门槛弹窗 -->
    <div v-if="showGate" class="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center" @click.self="showGate = false">
      <div class="w-full max-w-[420px] bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-xl">
        <div class="text-lg font-bold text-slate-900 mb-2">先帮别人，再用别人的券</div>
        <div class="text-sm text-slate-600 leading-relaxed">
          先粘贴一条你自己的「{{ current?.tabLabel }}」口令，即可获得
          <span class="font-bold text-brand-500">{{ current?.useQuotaPerContribution }}</span> 次使用别人口令的额度（{{ current?.contributionWindowHours }}h 内有效）。
        </div>
        <div class="mt-4 flex gap-2">
          <button class="flex-1 h-11 rounded-xl bg-slate-100 text-slate-600 font-semibold" @click="showGate = false">知道了</button>
          <button class="flex-1 h-11 rounded-xl bg-brand-500 text-white font-semibold" @click="pasteFromClipboard(); showGate = false">粘贴我的口令</button>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <UseTokenModal v-bind="useModal" @close="useModal.open = false" @revert="onRevert" />
    <ShareModal :open="shareModal.open" :share-url="shareModal.url" @close="shareModal.open = false" />
    <PromoModal :open="promoModal.open" :promos="promos" @close="promoModal.open = false" @pick="(p) => { promoModal.open = false; doPromoClick(p) }" />
    <InfoModal :open="infoModal.open" :title="infoModal.title" :body="infoModal.body" :qr-url="infoModal.qrUrl" :cta-text="infoModal.ctaText" :cta-href="infoModal.ctaHref" @close="infoModal.open = false" />

    <!-- Toast -->
    <div class="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
      <div v-for="t in toasts" :key="t.id"
        class="px-4 py-2 rounded-lg text-sm shadow-lg border text-white pointer-events-auto"
        :class="{
          'bg-slate-800 border-slate-700': t.type === 'info',
          'bg-emerald-600 border-emerald-500': t.type === 'success',
          'bg-amber-500 border-amber-400': t.type === 'warning',
        }">
        {{ t.msg }}
      </div>
    </div>
  </div>
</template>
