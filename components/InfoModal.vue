<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  body?: string
  qrUrl?: string
  /** 额外 CTA 按钮，可点击 */
  ctaText?: string
  ctaHref?: string
}>()
const emit = defineEmits<{ (e: 'close'): void }>()
</script>

<template>
  <Teleport to="body">
    <transition name="fade">
      <div v-if="open" class="wmt-modal-mask" @click.self="emit('close')">
        <div class="wmt-modal">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-base font-bold text-slate-900">{{ title }}</h3>
            <button class="text-slate-400 hover:text-slate-600" @click="emit('close')">✕</button>
          </div>
          <div v-if="qrUrl" class="flex flex-col items-center gap-2 my-3">
            <img :src="qrUrl" alt="QR" class="w-40 h-40 object-contain rounded-lg border border-slate-100 bg-slate-50" />
            <div class="text-xs text-slate-500">扫码关注 / 加入</div>
          </div>
          <div v-if="body" class="text-sm text-slate-600 leading-6 whitespace-pre-wrap break-words">{{ body }}</div>
          <div class="mt-4 flex gap-2">
            <a v-if="ctaHref && ctaText" :href="ctaHref" target="_blank"
              class="flex-1 h-10 rounded-full bg-brand-500 text-white font-semibold inline-flex items-center justify-center">
              {{ ctaText }}
            </a>
            <button class="flex-1 h-10 rounded-full bg-slate-100 text-slate-700 font-semibold" @click="emit('close')">
              知道了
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
