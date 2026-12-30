// ssr:false＝純前端網頁，可用nuxt generate輸出成靜態檔放GitHub Pages。
// 上線時用環境變數指定：NUXT_APP_BASE_URL=/maple-boss-log/、NUXT_PUBLIC_LOOKUP_URL=查詢服務網址
const base = process.env.NUXT_APP_BASE_URL || '/';
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  ssr: false,
  telemetry: false,
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  runtimeConfig: { public: { lookupUrl: '' } }, // 空白＝用本機的server/api/lookup
  nitro: { prerender: { routes: ['/', '/logs', '/loot', '/stats', '/chars'] } },
  app: {
    head: {
      title: '週王掉落紀錄',
      htmlAttrs: { lang: 'zh-Hant' },
      meta: [{ name: 'viewport', content: 'width=device-width,initial-scale=1' }, { name: 'description', content: '記錄每週王的擊殺與掉落' }],
      link: [{ rel: 'icon', type: 'image/png', sizes: '256x256', href: `${base}favicon.png` }, { rel: 'icon', type: 'image/x-icon', href: `${base}favicon.ico` }], // 和MS網站相同
      // 第一次繪製前就套用日夜模式，避免閃一下
      script: [{ innerHTML: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='night'?'night':'day'}catch(e){document.documentElement.dataset.theme='day'}" }],
    },
  },
});
