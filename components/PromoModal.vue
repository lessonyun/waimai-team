<script setup lang="ts">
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
}
const props = defineProps<{
  open: boolean
  promos: Promo[]
}>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'pick', p: Promo): void
}>()

function maskDisplay(t: string) {
  if (!t) return ''
  if (t.length <= 8) return t
  return t.slice(0, 4) + '***' + t.slice(-4)
}
function tagColor(c: string) {
  switch (c) {
    case 'red': return 'bg-red-100 text-red-600 border-red-200'
    case 'amber': return 'bg-amber-100 text-amber-700 border-amber-200'
    case 'orange': return 'bg-orange-100 text-orange-600 border-orange-200'
    case 'green': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'blue': return 'bg-sky-100 text-sky-700 border-sky-200'
    default: return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}
</script>

<template>
  <Teleport to="body">
    <transition name="fade">
      <div v-if="open" class="wmt-modal-mask" @click.self="emit('close')">
        <div class="wmt-modal">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-base font-bold text-slate-900">🔥 官方大额券</h3>
            <button class="text-slate-400 hover:text-slate-600" @click="emit('close')">✕</button>
          </div>
          <p class="text-xs text-slate-500 mb-2">平台/官方发布，长期有效，数量充足。</p>
          <ul v-if="promos.length" class="flex flex-col gap-2">
            <li v-for="p in promos" :key="p.id"
              class="rounded-xl border border-slate-100 bg-white px-3 py-2.5 flex items-center justify-between gap-2">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-mono text-[13px] font-semibold text-slate-800 truncate">{{ maskDisplay(p.coreToken) }}</span>
                  <span v-if="p.promoTag"
                    :class="['text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap', tagColor(p.promoTagColor)]">
                    {{ p.promoTag }}
                  </span>
                </div>
                <div class="text-[10px] text-slate-500 mt-1">已点击 {{ p.clickCount }}+</div>
              </div>
              <button class="px-3 h-7 rounded-full bg-brand-500 text-white text-[11px] font-semibold hover:bg-brand-600"
                @click="emit('pick', p)">
                领取
              </button>
            </li>
          </ul>
          <div v-else class="text-center text-sm text-slate-400 py-8">暂无官方大额券，稍后再来看看</div>
          <div class="mt-3">
            <button class="w-full h-10 rounded-full bg-slate-100 text-slate-700 font-semibold" @click="emit('close')">关闭</button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.18s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
