// ssr:false＝純前端網頁，可用nuxt generate輸出成靜態檔放GitHub Pages。
// 上線時用環境變數指定：NUXT_APP_BASE_URL=/maple-boss-log/、NUXT_PUBLIC_LOOKUP_URL=查詢服務網址
const base = process.env.NUXT_APP_BASE_URL || '/';
// 貼網址時的預覽（Discord、LINE等）。圖片必須是完整網址，換網域時要一起改
const site = 'https://jerry900529.github.io/maple-boss-log/';
const share = { title: '週王掉落紀錄', description: '記錄每隻角色每週的王、掉落與結晶石收入，還能安排撿寶順序。用Google登入可跨裝置同步。' };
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
      meta: [{ name: 'viewport', content: 'width=device-width,initial-scale=1' }, { name: 'description', content: share.description },
        { property: 'og:type', content: 'website' }, { property: 'og:site_name', content: share.title }, { property: 'og:locale', content: 'zh_TW' },
        { property: 'og:title', content: share.title }, { property: 'og:description', content: share.description }, { property: 'og:url', content: site },
        { property: 'og:image', content: `${site}og.png` }, { property: 'og:image:type', content: 'image/png' }, { property: 'og:image:width', content: '1200' }, { property: 'og:image:height', content: '630' }, { property: 'og:image:alt', content: share.title },
        { name: 'twitter:card', content: 'summary_large_image' }, { name: 'theme-color', content: '#dc4420' }],
      link: [{ rel: 'icon', type: 'image/png', sizes: '256x256', href: `${base}favicon.png` }, { rel: 'icon', type: 'image/x-icon', href: `${base}favicon.ico` }], // 和MS網站相同
      // 第一次繪製前就套用日夜模式，避免閃一下
      script: [{ innerHTML: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='night'?'night':'day'}catch(e){document.documentElement.dataset.theme='day'}" }],
    },
  },
});
