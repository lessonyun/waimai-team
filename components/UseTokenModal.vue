<script setup lang="ts">
const props = defineProps<{
  open: boolean
  rawContent: string
  jumpUrl?: string
  kind?: string
  tokenId?: number
  useToken?: string
  contribId?: number
}>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'revert', payload: { id: number; useToken: string; contribId?: number }): void
}>()

const copied = ref(false)
async function copyOnly() {
  await copyText(props.rawContent)
  copied.value = true
  setTimeout(() => (copied.value = false), 1200)
}
async function copyAndJump() {
  await copyText(props.rawContent)
  if (props.jumpUrl) window.location.href = props.jumpUrl
  emit('close')
}
async function doRevert() {
  if (!props.tokenId) return
  emit('revert', { id: props.tokenId, useToken: props.useToken || '', contribId: props.contribId })
}
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.top = '-1000px'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}
</script>

<template>
  <Teleport to="body">
    <transition name="fade">
      <div v-if="open" class="wmt-modal-mask" @click.self="emit('close')">
        <div class="wmt-modal">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-base font-bold text-slate-900">已领到口令</h3>
            <button class="text-slate-400 hover:text-slate-600" @click="emit('close')">✕</button>
          </div>
          <p class="text-sm text-slate-600 leading-6">
            <template v-if="kind === 'mini'">打开<strong class="text-slate-800">微信</strong>并粘贴口令到聊天或搜索框使用。</template>
            <template v-else>复制后在对应 App 内使用。</template>
          </p>
          <p class="text-xs text-amber-600 mt-1">若暂不使用，请点「放回次数」，避免占用名额。</p>

          <div class="mt-3">
            <div class="text-[11px] text-slate-500 mb-1">口令内容</div>
            <div class="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 text-xs break-all font-mono leading-5 max-h-36 overflow-y-auto select-all">
              {{ rawContent }}
            </div>
          </div>

          <div class="mt-4 flex gap-2">
            <button class="flex-1 h-10 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold" @click="copyOnly">
              {{ copied ? '已复制 ✓' : '仅复制' }}
            </button>
            <button class="flex-1 h-10 rounded-full bg-brand-500 text-white font-semibold" @click="copyAndJump">
              复制并跳转
            </button>
          </div>

          <div class="mt-2 flex items-center justify-between text-xs">
            <button class="text-brand-600 font-medium" @click="doRevert">放回次数</button>
            <button class="text-slate-500" @click="emit('close')">知道了</button>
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
