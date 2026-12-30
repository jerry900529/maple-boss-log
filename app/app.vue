<script setup>
import { version } from '../package.json';
import { today, weekOfDate, thisWeek } from '#shared/week.js';
const { ready, ui, toastMsg, waiting } = useBook();
const { state, pending, init, move, skip } = useAccount();
const reload = () => location.reload();
const tabs = [['/', 'week', '本週'], ['/stats', 'stats', '統計'], ['/loot', 'loot', '撿寶'], ['/logs', 'logs', '紀錄'], ['/chars', 'chars', '角色']];
let day = today();
onMounted(() => {
  init();
  document.addEventListener('visibilitychange', () => { // 放著過了週四00:00，回來時自動換到新的一週
    if (document.hidden || today() === day) return;
    if (ui.week === weekOfDate(day)) ui.week = thisWeek();
    day = today();
  });
});
</script>

<template>
  <header><div class="in">
    <h1>週王掉落紀錄</h1>
    <nav aria-label="分頁"><NuxtLink v-for="[to, id, name] in tabs" :key="id" :to="to" :data-tab="id">{{ name }}<i v-if="id === 'loot' && waiting" class="dot" :aria-label="`${waiting}個申請`">{{ waiting }}</i></NuxtLink></nav>
    <AccountButton />
  </div></header>
  <main>
    <div v-if="ready && pending" id="move" class="card ask"><h3>這個瀏覽器裡有還沒搬到雲端的紀錄</h3><div class="row"><p class="small">搬到你的Google帳號後，換裝置也看得到。雲端已有的紀錄不會被覆蓋。</p><button class="btn" data-skip @click="skip">不用</button><button class="btn pri" data-move @click="move">搬到雲端</button></div></div>
    <NuxtPage v-if="ready" />
    <div v-else-if="state === 'error'" class="card empty"><h2>連不上雲端</h2><p>你的資料還在，請確認網路後再試一次。</p><button class="btn pri" @click="reload">重新載入</button></div>
    <p v-else class="mute" role="status">載入中…</p>
  </main>
  <footer>{{ state === 'cloud' ? '資料存在你的Google帳號，掉落與收入只有你看得到。' : '未登入：資料只存在這個瀏覽器，清除瀏覽器資料就會消失。' }}<br>角色資料來自Nexon Open API，掉落清單參考<a href="https://maple-kit.com/data/bosses" target="_blank" rel="noopener">MapleKit</a>（v284），遊戲圖示版權屬於Nexon。<br><span id="ver">v{{ version }}</span></footer>
  <AppDialog />
  <AppToast :msg="toastMsg" @close="toastMsg = null" />
  <ThemeToggle />
</template>
