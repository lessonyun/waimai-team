<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: '外卖互助 · 后台' })

const state = reactive({
  ready: false,
  loggedIn: false,
  username: '',
  tab: 'dashboard' as 'dashboard' | 'activities' | 'entries' | 'promos' | 'tokens' | 'settings' | 'account',
})

// 登录表单
const login = reactive({ username: 'admin', password: '', loading: false, error: '' })

async function checkAuth() {
  try {
    const r: any = await $fetch('/api/admin/auth/me')
    state.loggedIn = !!r?.data?.ok
    state.username = r?.data?.username || ''
  } finally {
    state.ready = true
  }
}
async function doLogin() {
  login.error = ''
  login.loading = true
  try {
    const r: any = await $fetch('/api/admin/auth/login', { method: 'POST', body: { username: login.username, password: login.password } })
    if (r?.data?.ok) {
      state.loggedIn = true
      state.username = r.data.username
      login.password = ''
      await loadAll()
    } else {
      login.error = r?.data?.message || '登录失败'
    }
  } catch {
    login.error = '请求失败'
  } finally { login.loading = false }
}
async function doLogout() {
  await $fetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => {})
  state.loggedIn = false
  state.username = ''
}

// ==== 仪表盘 ====
const stats = ref<any>(null)
async function loadStats() {
  const r: any = await $fetch('/api/admin/stats')
  stats.value = r?.data
}

// ==== 活动 ====
const activities = ref<any[]>([])
async function loadActivities() {
  const r: any = await $fetch('/api/admin/activities')
  activities.value = r?.data || []
}
async function saveActivity(a: any) {
  const body: any = { ...a }
  // labelPresets 可能是字符串 JSON，原样传
  const r: any = await $fetch(`/api/admin/activities/${a.id}`, { method: 'PATCH', body })
  if (r?.data) toast('保存成功', 'success'); await loadActivities()
}

// ==== 入口按钮 ====
const entries = ref<any[]>([])
async function loadEntries() {
  const r: any = await $fetch('/api/admin/entries')
  entries.value = r?.data || []
}
const newEntry = reactive({ title: '', subtitle: '', variant: 'primary', action: 'url', jumpUrl: '', copyContent: '', icon: '', sort: 100, openInNew: true, enabled: true })
async function createEntry() {
  if (!newEntry.title) { toast('标题不能为空', 'warning'); return }
  await $fetch('/api/admin/entries', { method: 'POST', body: newEntry })
  Object.assign(newEntry, { title: '', subtitle: '', variant: 'primary', action: 'url', jumpUrl: '', copyContent: '', icon: '', sort: 100, openInNew: true, enabled: true })
  toast('已创建', 'success')
  await loadEntries()
}
async function updateEntry(e: any) {
  await $fetch(`/api/admin/entries/${e.id}`, { method: 'PATCH', body: e })
  toast('已保存', 'success')
  await loadEntries()
}
async function delEntry(e: any) {
  if (!confirm(`删除入口「${e.title}」？`)) return
  await $fetch(`/api/admin/entries/${e.id}`, { method: 'DELETE' })
  await loadEntries()
}

// ==== Promo ====
const promos = ref<any[]>([])
async function loadPromos() {
  const r: any = await $fetch('/api/admin/promos')
  promos.value = r?.data || []
}
const newPromo = reactive({ activityKey: '', kind: 'app', rawContent: '', coreToken: '', tokenLabel: 'App', promoTag: '官方大额券', promoTagColor: 'red', jumpUrl: '', sortOrder: 100, enabled: true })
async function createPromo() {
  if (!newPromo.activityKey || !newPromo.rawContent) { toast('活动/内容必填', 'warning'); return }
  await $fetch('/api/admin/promos', { method: 'POST', body: newPromo })
  Object.assign(newPromo, { rawContent: '', coreToken: '', promoTag: '官方大额券', tokenLabel: 'App' })
  toast('已创建', 'success')
  await loadPromos()
}
async function updatePromo(p: any) {
  await $fetch(`/api/admin/promos/${p.id}`, { method: 'PATCH', body: p })
  toast('已保存', 'success')
  await loadPromos()
}
async function delPromo(p: any) {
  if (!confirm(`删除 Promo #${p.id}？`)) return
  await $fetch(`/api/admin/promos/${p.id}`, { method: 'DELETE' })
  await loadPromos()
}

// ==== 口令管理 ====
const tokenFilter = reactive({ activityKey: '', used: '', status: '' })
const tokenList = reactive({ items: [] as any[], total: 0, page: 1, size: 30 })
async function loadTokens() {
  const q: any = { page: tokenList.page, size: tokenList.size }
  if (tokenFilter.activityKey) q.activityKey = tokenFilter.activityKey
  if (tokenFilter.used !== '') q.used = tokenFilter.used
  if (tokenFilter.status) q.status = tokenFilter.status
  const r: any = await $fetch('/api/admin/tokens', { query: q })
  Object.assign(tokenList, r?.data || {})
}
async function updateToken(t: any, patch: any) {
  await $fetch(`/api/admin/tokens/${t.id}`, { method: 'PATCH', body: patch })
  await loadTokens()
}
async function delToken(t: any) {
  if (!confirm(`删除口令 #${t.id}？`)) return
  await $fetch(`/api/admin/tokens/${t.id}`, { method: 'DELETE' })
  await loadTokens()
}

// ==== 设置 ====
const settings = ref<any[]>([])
async function loadSettings() {
  const r: any = await $fetch('/api/admin/settings')
  settings.value = r?.data || []
}
const settingDirty = ref<Record<string, boolean>>({})
function markDirty(key: string) { settingDirty.value[key] = true }
async function saveSettings() {
  const items = settings.value.filter((s) => settingDirty.value[s.key])
  if (!items.length) { toast('没有改动', 'info'); return }
  await $fetch('/api/admin/settings/batch', { method: 'POST', body: { items } })
  settingDirty.value = {}
  toast(`已保存 ${items.length} 项`, 'success')
  await loadSettings()
}

const groupedSettings = computed(() => {
  const g: Record<string, any[]> = {}
  for (const s of settings.value) {
    const key = s.group || 'misc'
    if (!g[key]) g[key] = []
    g[key].push(s)
  }
  return g
})

// ==== 改密码 ====
const pw = reactive({ old: '', next: '', confirm: '', loading: false })
async function changePassword() {
  if (pw.next.length < 6) { toast('新密码至少 6 位', 'warning'); return }
  if (pw.next !== pw.confirm) { toast('两次输入不一致', 'warning'); return }
  pw.loading = true
  try {
    const r: any = await $fetch('/api/admin/auth/changePassword', { method: 'POST', body: { oldPassword: pw.old, newPassword: pw.next } })
    if (r?.data?.ok) { toast('改密成功，请重新登录', 'success'); await doLogout() }
    else toast(r?.data?.message || '改密失败', 'warning')
  } catch { toast('请求失败', 'warning') }
  finally { pw.loading = false }
}

// ==== 加载 ====
async function loadAll() {
  await Promise.all([loadStats(), loadActivities(), loadEntries(), loadPromos(), loadTokens(), loadSettings()])
}

// Toast
const toasts = ref<{ id: number; msg: string; type: string }[]>([])
let seq = 0
function toast(msg: string, type: 'info' | 'success' | 'warning' = 'info') {
  const id = ++seq
  toasts.value.push({ id, msg, type })
  setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id) }, 2500)
}

onMounted(async () => {
  await checkAuth()
  if (state.loggedIn) await loadAll()
})
</script>

<template>
  <div class="min-h-screen bg-slate-100 text-slate-800">
    <div v-if="!state.ready" class="flex items-center justify-center min-h-screen text-slate-400">Loading…</div>

    <!-- 登录 -->
    <div v-else-if="!state.loggedIn" class="flex items-center justify-center min-h-screen px-4">
      <div class="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6">
        <h1 class="text-xl font-bold text-slate-900 mb-1">外卖互助 · 后台</h1>
        <p class="text-xs text-slate-500 mb-4">请输入管理员账号</p>
        <div class="space-y-3">
          <label class="block">
            <span class="text-xs text-slate-600">用户名</span>
            <input v-model="login.username" class="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 focus:border-orange-400 focus:ring-1 focus:ring-orange-100" />
          </label>
          <label class="block">
            <span class="text-xs text-slate-600">密码</span>
            <input v-model="login.password" type="password" @keyup.enter="doLogin" class="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 focus:border-orange-400 focus:ring-1 focus:ring-orange-100" />
          </label>
          <div v-if="login.error" class="text-xs text-rose-500">{{ login.error }}</div>
          <button @click="doLogin" :disabled="login.loading" class="w-full h-11 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold">
            {{ login.loading ? '登录中…' : '登录' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 主面板 -->
    <div v-else class="flex min-h-screen">
      <!-- 侧栏 -->
      <aside class="w-52 bg-slate-900 text-slate-200 flex flex-col">
        <div class="px-4 py-4 border-b border-slate-700">
          <div class="text-sm font-bold">外卖互助</div>
          <div class="text-[11px] text-slate-400">管理员：{{ state.username }}</div>
        </div>
        <nav class="flex-1 py-2 text-sm">
          <button v-for="(n, i) in [
            { key: 'dashboard', label: '📊 仪表盘' },
            { key: 'activities', label: '🗂 活动 Tab' },
            { key: 'entries', label: '🎯 顶部入口' },
            { key: 'promos', label: '🔥 官方大额券' },
            { key: 'tokens', label: '🎟 口令管理' },
            { key: 'settings', label: '🎨 主题与文案' },
            { key: 'account', label: '👤 账号安全' },
          ]" :key="i"
            @click="state.tab = n.key as any"
            :class="['w-full text-left px-4 py-2.5 transition', state.tab === n.key ? 'bg-slate-700 text-white' : 'hover:bg-slate-800']">
            {{ n.label }}
          </button>
        </nav>
        <div class="p-3 border-t border-slate-700">
          <button @click="doLogout" class="w-full h-9 text-xs rounded-md bg-slate-700 hover:bg-slate-600">退出登录</button>
        </div>
      </aside>

      <main class="flex-1 overflow-y-auto p-6">
        <!-- Dashboard -->
        <section v-if="state.tab === 'dashboard'" class="space-y-4">
          <h2 class="text-lg font-bold">仪表盘</h2>
          <div v-if="stats" class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div v-for="(kv, k) in {
              '活动数': stats.summary.totalActivity,
              '口令总数': stats.summary.totalTokens,
              '可用口令': stats.summary.activeTokens,
              '今日新增': stats.summary.todayNew,
              '已用完': stats.summary.usedTokens,
              '官方券': stats.summary.totalPromos,
              '贡献条数': stats.summary.totalContribs,
            }" :key="k" class="bg-white rounded-xl p-4 shadow-sm">
              <div class="text-xs text-slate-500">{{ k }}</div>
              <div class="text-2xl font-bold mt-1">{{ kv }}</div>
            </div>
          </div>

          <div class="bg-white rounded-xl p-4 shadow-sm">
            <h3 class="font-bold mb-2 text-sm">各 Tab 分布</h3>
            <table class="w-full text-sm">
              <thead class="text-xs text-slate-500 text-left">
                <tr><th class="py-1">Activity</th><th>总计</th><th>可用</th><th>已用</th></tr>
              </thead>
              <tbody>
                <tr v-for="(v, k) in stats.byActivity" :key="k" class="border-t">
                  <td class="py-1.5">{{ k }}</td>
                  <td>{{ v.total }}</td>
                  <td class="text-emerald-600">{{ v.unused }}</td>
                  <td class="text-slate-500">{{ v.used }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="bg-white rounded-xl p-4 shadow-sm">
            <h3 class="font-bold mb-2 text-sm">最近 8 条口令</h3>
            <div class="space-y-1 text-xs">
              <div v-for="t in stats.recentTokens" :key="t.id" class="flex gap-2 items-center border-t py-1.5">
                <span class="font-mono font-semibold">{{ t.coreToken }}</span>
                <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{{ t.activityKey }}</span>
                <span class="px-1.5 py-0.5 rounded bg-orange-50 text-orange-600">{{ t.tokenLabel }}</span>
                <span class="ml-auto text-slate-400">{{ new Date(t.createdAt).toLocaleString() }}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 活动 -->
        <section v-if="state.tab === 'activities'" class="space-y-4">
          <h2 class="text-lg font-bold">活动 Tab 管理</h2>
          <div v-for="a in activities" :key="a.id" class="bg-white rounded-xl p-4 shadow-sm space-y-2">
            <div class="flex items-center justify-between">
              <div class="text-sm font-bold">{{ a.name }} <span class="text-xs text-slate-400 ml-2">{{ a.activityKey }}</span></div>
              <label class="inline-flex items-center text-xs gap-1"><input type="checkbox" v-model="a.enabled" /> 启用</label>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs">
              <label>Tab 标签<input v-model="a.tabLabel" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>排序<input v-model.number="a.sort" type="number" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label class="col-span-2">Placeholder<textarea v-model="a.placeholder" rows="2" class="w-full p-2 rounded border border-slate-200 text-xs"></textarea></label>
              <label>allowedKinds (逗号分隔)<input v-model="a.allowedKinds" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>labelPresets (JSON 数组)<input v-model="a.labelPresets" class="w-full h-8 px-2 rounded border border-slate-200 font-mono" /></label>
              <label>jumpUrl<input v-model="a.jumpUrl" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>jumpFallback<input v-model="a.jumpFallback" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>useLimitDefault<input v-model.number="a.useLimitDefault" type="number" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>useLimitFrontMax<input v-model.number="a.useLimitFrontMax" type="number" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label class="inline-flex items-center gap-1"><input v-model="a.requireContribution" type="checkbox" /> 要求贡献</label>
              <label>贡献有效期（小时）<input v-model.number="a.contributionWindowHours" type="number" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
              <label>每贡献配额次数<input v-model.number="a.useQuotaPerContribution" type="number" class="w-full h-8 px-2 rounded border border-slate-200" /></label>
            </div>
            <button @click="saveActivity(a)" class="h-8 px-4 rounded bg-orange-500 text-white text-xs font-semibold">保存</button>
          </div>
        </section>

        <!-- 入口按钮 -->
        <section v-if="state.tab === 'entries'" class="space-y-4">
          <h2 class="text-lg font-bold">顶部入口按钮</h2>
          <p class="text-xs text-slate-500">在首页「省钱三步走」下方展示的按钮。常见：领平台券 / 外卖券合集 / 官方大额券 / 干饭方案</p>

          <div class="bg-white rounded-xl p-4 shadow-sm">
            <h3 class="font-bold text-sm mb-2">新增入口</h3>
            <div class="grid grid-cols-6 gap-2 text-xs">
              <input v-model="newEntry.title" placeholder="标题" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="newEntry.icon" placeholder="icon emoji" class="h-8 px-2 rounded border border-slate-200" />
              <select v-model="newEntry.variant" class="h-8 px-2 rounded border border-slate-200">
                <option value="primary">主色实心</option>
                <option value="outline">描边</option>
                <option value="accent">强调色</option>
              </select>
              <select v-model="newEntry.action" class="h-8 px-2 rounded border border-slate-200">
                <option value="url">跳转 URL</option>
                <option value="copy">复制文本</option>
                <option value="promo_modal">官方大额券弹窗</option>
                <option value="about">关于弹窗</option>
                <option value="group">加群弹窗</option>
                <option value="entries">常用入口弹窗</option>
              </select>
              <input v-model.number="newEntry.sort" type="number" placeholder="排序" class="h-8 px-2 rounded border border-slate-200" />
              <input v-model="newEntry.jumpUrl" placeholder="跳转 URL (action=url/copy 时用)" class="h-8 px-2 rounded border border-slate-200 col-span-4" />
              <input v-model="newEntry.copyContent" placeholder="复制内容 (action=copy 时用)" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
            </div>
            <button @click="createEntry" class="mt-2 h-8 px-4 rounded bg-emerald-500 text-white text-xs font-semibold">➕ 创建</button>
          </div>

          <div v-for="e in entries" :key="e.id" class="bg-white rounded-xl p-3 shadow-sm">
            <div class="grid grid-cols-6 gap-2 text-xs items-center">
              <input v-model="e.title" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="e.icon" class="h-8 px-2 rounded border border-slate-200" />
              <select v-model="e.variant" class="h-8 px-2 rounded border border-slate-200">
                <option value="primary">主色</option><option value="outline">描边</option><option value="accent">强调</option>
              </select>
              <select v-model="e.action" class="h-8 px-2 rounded border border-slate-200">
                <option value="url">跳转</option><option value="copy">复制</option><option value="promo_modal">大额券</option>
                <option value="about">关于</option><option value="group">加群</option><option value="entries">常用入口</option>
              </select>
              <input v-model.number="e.sort" type="number" class="h-8 px-2 rounded border border-slate-200" />
              <input v-model="e.jumpUrl" placeholder="url" class="h-8 px-2 rounded border border-slate-200 col-span-4" />
              <input v-model="e.copyContent" placeholder="复制内容" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <label class="inline-flex items-center gap-1 col-span-2"><input v-model="e.enabled" type="checkbox" /> 启用</label>
              <label class="inline-flex items-center gap-1 col-span-2"><input v-model="e.openInNew" type="checkbox" /> 新窗口</label>
              <div class="col-span-2 flex gap-2 justify-end">
                <button @click="updateEntry(e)" class="h-8 px-3 rounded bg-orange-500 text-white">保存</button>
                <button @click="delEntry(e)" class="h-8 px-3 rounded bg-rose-500 text-white">删除</button>
              </div>
            </div>
          </div>
        </section>

        <!-- 官方大额券 -->
        <section v-if="state.tab === 'promos'" class="space-y-4">
          <h2 class="text-lg font-bold">官方大额券（常驻组队）</h2>
          <div class="bg-white rounded-xl p-4 shadow-sm">
            <h3 class="font-bold text-sm mb-2">新增 Promo</h3>
            <div class="grid grid-cols-6 gap-2 text-xs">
              <select v-model="newPromo.activityKey" class="h-8 px-2 rounded border border-slate-200 col-span-2">
                <option value="">选择活动</option>
                <option v-for="a in activities" :key="a.id" :value="a.activityKey">{{ a.tabLabel }}</option>
              </select>
              <select v-model="newPromo.kind" class="h-8 px-2 rounded border border-slate-200">
                <option value="app">App 口令</option><option value="mini">小程序</option>
              </select>
              <input v-model="newPromo.promoTag" placeholder="徽章文字" class="h-8 px-2 rounded border border-slate-200" />
              <select v-model="newPromo.promoTagColor" class="h-8 px-2 rounded border border-slate-200">
                <option value="red">红</option><option value="amber">琥珀</option><option value="orange">橙</option>
                <option value="green">绿</option><option value="blue">蓝</option><option value="slate">灰</option>
              </select>
              <input v-model.number="newPromo.sortOrder" type="number" placeholder="sort" class="h-8 px-2 rounded border border-slate-200" />
              <textarea v-model="newPromo.rawContent" rows="2" placeholder="完整口令内容" class="p-2 rounded border border-slate-200 text-xs col-span-6"></textarea>
              <input v-model="newPromo.coreToken" placeholder="核心码" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="newPromo.tokenLabel" placeholder="标签" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="newPromo.jumpUrl" placeholder="跳转 URL" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
            </div>
            <button @click="createPromo" class="mt-2 h-8 px-4 rounded bg-emerald-500 text-white text-xs font-semibold">➕ 创建</button>
          </div>
          <div v-for="p in promos" :key="p.id" class="bg-white rounded-xl p-3 shadow-sm">
            <div class="grid grid-cols-6 gap-2 text-xs items-center">
              <select v-model="p.activityKey" class="h-8 px-2 rounded border border-slate-200 col-span-2">
                <option v-for="a in activities" :key="a.id" :value="a.activityKey">{{ a.tabLabel }}</option>
              </select>
              <select v-model="p.kind" class="h-8 px-2 rounded border border-slate-200">
                <option value="app">App</option><option value="mini">小程序</option>
              </select>
              <input v-model="p.promoTag" class="h-8 px-2 rounded border border-slate-200" />
              <select v-model="p.promoTagColor" class="h-8 px-2 rounded border border-slate-200">
                <option value="red">红</option><option value="amber">琥珀</option><option value="orange">橙</option>
                <option value="green">绿</option><option value="blue">蓝</option><option value="slate">灰</option>
              </select>
              <input v-model.number="p.sortOrder" type="number" class="h-8 px-2 rounded border border-slate-200" />
              <textarea v-model="p.rawContent" rows="2" class="p-2 rounded border border-slate-200 text-xs col-span-6"></textarea>
              <input v-model="p.coreToken" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="p.tokenLabel" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <input v-model="p.jumpUrl" class="h-8 px-2 rounded border border-slate-200 col-span-2" />
              <label class="inline-flex items-center gap-1 col-span-2"><input v-model="p.enabled" type="checkbox" /> 启用</label>
              <span class="col-span-2 text-slate-400">点击 {{ p.clickCount }}</span>
              <div class="col-span-2 flex gap-2 justify-end">
                <button @click="updatePromo(p)" class="h-8 px-3 rounded bg-orange-500 text-white">保存</button>
                <button @click="delPromo(p)" class="h-8 px-3 rounded bg-rose-500 text-white">删除</button>
              </div>
            </div>
          </div>
        </section>

        <!-- 口令管理 -->
        <section v-if="state.tab === 'tokens'" class="space-y-4">
          <h2 class="text-lg font-bold">口令管理</h2>
          <div class="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-end text-xs">
            <label>活动<select v-model="tokenFilter.activityKey" class="h-8 px-2 rounded border border-slate-200 ml-1">
              <option value="">全部</option>
              <option v-for="a in activities" :key="a.id" :value="a.activityKey">{{ a.tabLabel }}</option>
            </select></label>
            <label>使用状态<select v-model="tokenFilter.used" class="h-8 px-2 rounded border border-slate-200 ml-1">
              <option value="">全部</option><option value="0">未用完</option><option value="1">已用完</option>
            </select></label>
            <label>状态<select v-model="tokenFilter.status" class="h-8 px-2 rounded border border-slate-200 ml-1">
              <option value="">全部</option><option value="active">active</option><option value="banned">banned</option>
            </select></label>
            <button @click="() => { tokenList.page = 1; loadTokens() }" class="h-8 px-3 rounded bg-orange-500 text-white">筛选</button>
          </div>
          <div class="bg-white rounded-xl p-3 shadow-sm overflow-x-auto">
            <table class="w-full text-xs">
              <thead class="text-slate-500">
                <tr class="border-b">
                  <th class="text-left py-1.5">ID</th><th>活动</th><th>kind</th><th>核心码</th><th>标签</th>
                  <th>次数</th><th>状态</th><th>时间</th><th>IP</th><th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="t in tokenList.items" :key="t.id" class="border-b">
                  <td class="py-1.5">{{ t.id }}</td>
                  <td>{{ t.activityKey }}</td>
                  <td>{{ t.kind }}</td>
                  <td class="font-mono">{{ t.coreToken }}</td>
                  <td>{{ t.tokenLabel }}</td>
                  <td>{{ t.useCount }}/{{ t.useLimit }}</td>
                  <td>
                    <span :class="['px-1.5 py-0.5 rounded', t.status === 'banned' ? 'bg-rose-100 text-rose-600' : t.used === 1 ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-600']">
                      {{ t.status === 'banned' ? 'banned' : (t.used === 1 ? 'used' : 'active') }}
                    </span>
                  </td>
                  <td>{{ new Date(t.createdAt).toLocaleString() }}</td>
                  <td>{{ t.ipMasked }}</td>
                  <td class="space-x-1">
                    <button v-if="t.status !== 'banned'" @click="updateToken(t, { status: 'banned' })" class="px-2 py-0.5 rounded bg-rose-500 text-white">封禁</button>
                    <button v-else @click="updateToken(t, { status: 'active' })" class="px-2 py-0.5 rounded bg-emerald-500 text-white">解封</button>
                    <button v-if="t.used !== 1" @click="updateToken(t, { used: 1 })" class="px-2 py-0.5 rounded bg-slate-400 text-white">标已用</button>
                    <button @click="delToken(t)" class="px-2 py-0.5 rounded bg-rose-600 text-white">删</button>
                  </td>
                </tr>
              </tbody>
            </table>
            <div class="flex items-center gap-2 mt-3 text-xs">
              <button :disabled="tokenList.page <= 1" @click="() => { tokenList.page--; loadTokens() }" class="h-7 px-3 rounded bg-slate-200">上一页</button>
              <span>第 {{ tokenList.page }} 页 · 共 {{ tokenList.total }} 条</span>
              <button :disabled="tokenList.page * tokenList.size >= tokenList.total" @click="() => { tokenList.page++; loadTokens() }" class="h-7 px-3 rounded bg-slate-200">下一页</button>
            </div>
          </div>
        </section>

        <!-- 主题与文案 -->
        <section v-if="state.tab === 'settings'" class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold">主题与文案</h2>
            <button @click="saveSettings" class="h-9 px-4 rounded bg-orange-500 text-white font-semibold text-sm">💾 保存全部修改</button>
          </div>

          <div v-for="(list, grp) in groupedSettings" :key="grp" class="bg-white rounded-xl p-4 shadow-sm space-y-2">
            <div class="text-sm font-bold text-slate-700">{{ grp }}</div>
            <div v-for="s in list" :key="s.key" class="grid grid-cols-6 gap-2 items-start text-xs border-t pt-2">
              <div class="col-span-2">
                <div class="font-mono text-slate-700">{{ s.key }}</div>
                <div class="text-slate-400 text-[11px]">{{ s.note }}</div>
              </div>
              <div class="col-span-3">
                <input v-if="s.type === 'url' || s.key.startsWith('theme.')" v-model="s.value" @input="markDirty(s.key)" class="w-full h-9 px-2 rounded border border-slate-200" />
                <textarea v-else v-model="s.value" @input="markDirty(s.key)" rows="3" class="w-full p-2 rounded border border-slate-200 text-xs"></textarea>
                <div v-if="s.key.startsWith('theme.')" class="mt-1 inline-flex items-center gap-1">
                  <span class="w-5 h-5 rounded border border-slate-300" :style="{ background: s.value }"></span>
                  <input type="color" :value="s.value" @input="(e: any) => { s.value = e.target.value; markDirty(s.key) }" class="w-7 h-7 p-0 border-0 bg-transparent" />
                </div>
              </div>
              <div class="text-[11px] text-slate-400 col-span-1">
                {{ s.isPublic ? '🌐 公开' : '🔒 内部' }}<br />{{ s.type }}
              </div>
            </div>
          </div>
        </section>

        <!-- 账号 -->
        <section v-if="state.tab === 'account'" class="space-y-4 max-w-md">
          <h2 class="text-lg font-bold">账号安全</h2>
          <div class="bg-white rounded-xl p-4 shadow-sm space-y-3 text-sm">
            <div><span class="text-slate-500">当前账号：</span>{{ state.username }}</div>
            <label class="block">原密码<input v-model="pw.old" type="password" class="mt-1 w-full h-9 px-2 rounded border border-slate-200" /></label>
            <label class="block">新密码<input v-model="pw.next" type="password" class="mt-1 w-full h-9 px-2 rounded border border-slate-200" /></label>
            <label class="block">确认新密码<input v-model="pw.confirm" type="password" class="mt-1 w-full h-9 px-2 rounded border border-slate-200" /></label>
            <button @click="changePassword" :disabled="pw.loading" class="h-9 px-4 rounded bg-orange-500 text-white font-semibold">修改密码</button>
          </div>
        </section>
      </main>
    </div>

    <!-- Toast -->
    <div class="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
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
