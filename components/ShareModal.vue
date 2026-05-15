<script setup lang="ts">
const props = defineProps<{
  open: boolean
  shareUrl: string
  title?: string
}>()
const emit = defineEmits<{ (e: 'close'): void }>()

const copied = ref(false)
const qrSrc = computed(() => {
  if (!props.shareUrl) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=0&data=${encodeURIComponent(props.shareUrl)}`
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(props.shareUrl)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {}
}
</script>

<template>
  <Teleport to="body">
    <transition name="fade">
      <div v-if="open" class="wmt-modal-mask" @click.self="emit('close')">
        <div class="wmt-modal">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-base font-bold text-slate-900">{{ title || '分享给朋友' }}</h3>
            <button class="text-slate-400 hover:text-slate-600" @click="emit('close')">✕</button>
          </div>
          <p class="text-xs text-slate-500 mb-2">让更多人来互助，你可用次数也会变多～</p>

          <div class="flex flex-col items-center gap-2 my-3">
            <img v-if="qrSrc" :src="qrSrc" class="w-36 h-36 rounded-lg border border-slate-100 bg-white" />
          </div>

          <div class="rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs break-all font-mono text-slate-700">
            {{ shareUrl }}
          </div>

          <div class="mt-3 flex gap-2">
            <button class="flex-1 h-10 rounded-full bg-brand-500 text-white font-semibold" @click="copyLink">
              {{ copied ? '已复制 ✓' : '复制链接' }}
            </button>
            <button class="flex-1 h-10 rounded-full bg-slate-100 text-slate-700 font-semibold" @click="emit('close')">
              关闭
            </button>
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
