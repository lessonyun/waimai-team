// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-05-01',
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],
  ssr: true,
  app: {
    head: {
      title: '外卖互助 - 京东/美团/淘宝闪购 拼单券',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1' },
        { name: 'description', content: '外卖券互助池：粘贴你的口令，帮别人也被帮，先领平台券再组队拿额外券。' },
      ],
    },
  },
  runtimeConfig: {
    // 服务端私有
    contributionWindowHours: 24,
    useQuotaPerContribution: 3,
    // 默认 30 分钟内同 IP 最多添加 5 条
    addRateLimitPerHour: 10,
    public: {
      siteName: '外卖互助',
      cpsJumpUrls: {
        jd: 'https://u.jd.com/fOIkzXc',
        couponHub: 'https://kzurl15.cn/t0IkF8',
      },
    },
  },
})
