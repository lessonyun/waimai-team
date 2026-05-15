<script setup lang="ts">
type Item = {
  id: number
  entityKind?: 'token' | 'promo'
  isPromo?: boolean
  promoTag?: string
  promoTagColor?: string
  kind: string
  coreToken: string
  tokenLabel: string
  rawContent?: string
  useLimit: number
  useCount: number
  used: number
  timestamp: number
  ipMasked: string
  userId?: string
  platform?: string
}

const props = defineProps<{
  item: Item
  now: number
  usedView?: boolean
}>()

const emit = defineEmits<{
  (e: 'use', item: Item): void
  (e: 'share', item: Item): void
}>()

function relTime(ts: number) {
  const d = new Date(ts * 1000)
  const diff = Math.floor((props.now - d.getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)}分`
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 标签颜色映射（按文案内容区分，跟 acdog 对齐）
function labelColor(label: string): string {
  if (!label) return ''
  if (/三人团|3人团/.test(label)) return 'bg-orange-50 text-orange-600 border-orange-200'
  if (/四人团|4人团/.test(label)) return 'bg-sky-50 text-sky-700 border-sky-200'
  if (/五人团|5人团/.test(label)) return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  if (/两人团|2人团/.test(label)) return 'bg-teal-50 text-teal-700 border-teal-200'
  if (/^\d-\d$/.test(label)) return 'bg-purple-50 text-purple-700 border-purple-200'
  if (/立减|满减/.test(label)) return 'bg-rose-50 text-rose-600 border-rose-200'
  if (/新人|券/.test(label)) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-slate-50 text-slate-600 border-slate-200'
}

// Promo 徽章颜色
function promoBg(c?: string): string {
  switch (c) {
    case 'red': return 'bg-red-100 text-red-600 border-red-200'
    case 'amber': return 'bg-amber-100 text-amber-700 border-amber-200'
    case 'orange': return 'bg-orange-100 text-orange-600 border-orange-200'
    case 'green': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'blue': return 'bg-sky-100 text-sky-700 border-sky-200'
    default: return 'bg-red-100 text-red-600 border-red-200'
  }
}

function kindBadge(kind: string): { text: string; cls: string } | null {
  if (kind === 'mini') return { text: '小程序', cls: 'bg-violet-50 text-violet-700 border-violet-200' }
  if (kind === 'app') return { text: 'App', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
  return null
}

const isPromo = computed(() => props.item.isPromo || props.item.entityKind === 'promo')
</script>

<template>
  <li
    :class="[
      'relative rounded-xl transition px-3 py-2.5',
      isPromo
        ? 'border-2 border-red-300 bg-gradient-to-r from-red-50 via-amber-50 to-orange-50 hover:from-red-100'
        : 'border border-slate-100 bg-white hover:bg-slate-50',
    ]">
    <!-- Promo 右上 ✓平台 角标 -->
    <div v-if="isPromo"
      class="absolute -top-2 right-3 text-[10px] font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-md px-2 py-0.5 shadow-sm">
      ✓ 平台
    </div>

    <div class="flex items-center justify-between gap-2">
      <div class="flex-1 min-w-0">
        <!-- 第一行：核心码 + 徽章 -->
        <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span v-if="isPromo" class="font-mono text-[14px] font-bold text-slate-900">
            {{ item.coreToken }}
          </span>
          <span v-else class="font-mono text-[13px] font-semibold text-slate-800">
            {{ item.userId || '匹配中' }}
          </span>
          <span v-if="isPromo"
            :class="['text-[10px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap', promoBg(item.promoTagColor)]">
            {{ item.promoTag || '官方大额券' }}
          </span>
          <span v-else-if="item.tokenLabel"
            :class="['text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap', labelColor(item.tokenLabel)]">
            {{ item.tokenLabel }}
          </span>
          <span v-if="kindBadge(item.kind)"
            :class="['text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap', kindBadge(item.kind)!.cls]">
            {{ kindBadge(item.kind)!.text }}
          </span>
        </div>
        <!-- 第二行 -->
        <div class="flex items-center gap-1 text-[10px] text-slate-500 mt-1 flex-wrap">
          <template v-if="isPromo">
            <span>长期有效</span>
            <span>·</span>
            <span>已用 {{ item.useCount }}+</span>
          </template>
          <template v-else>
            <span>{{ relTime(item.timestamp) }}</span>
            <span>·</span>
            <span>{{ item.ipMasked }}</span>
            <span>·</span>
            <span>总 {{ item.useLimit }} / 已用 {{ item.useCount }}</span>
          </template>
        </div>
      </div>
      <div class="flex gap-1.5 flex-shrink-0">
        <button v-if="!usedView"
          :class="[
            'px-3 h-7 rounded-full text-white text-[11px] font-semibold',
            isPromo ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-500 hover:bg-brand-600',
          ]"
          @click="emit('use', item)">
          使用
        </button>
        <button v-if="!isPromo"
          class="px-2.5 h-7 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold hover:bg-slate-50"
          @click="emit('share', item)">
          分享
        </button>
      </div>
    </div>
  </li>
</template>
