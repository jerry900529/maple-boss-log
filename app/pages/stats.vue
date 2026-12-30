<script setup>
import { label, thisWeek, yearOf } from '#shared/week.js';
import { summarize, summarizeMeso } from '#shared/stats.js';
import { mesoText } from '#shared/meso.js';
const { ui, db, allLogs, allMeso, save } = useBook();
const now = thisWeek();
const base = useRuntimeConfig().app.baseURL;
const crystals = ref([['weekly', '週王結晶石'], ['monthly', '月王結晶石']]);
const all = computed(() => [...allLogs.value, ...allMeso.value]);
const years = computed(() => [...new Set([...all.value.map((l) => yearOf(l.period)), yearOf(now), '2027'])].sort().reverse());
const year = computed({ get: () => ui.year || yearOf(now), set: (v) => { ui.year = v; } });
const stars = computed(() => new Set(db.value.settings.star));
const only = computed({ get: () => ui.only ?? stars.value.size > 0, set: (v) => { ui.only = v; } });
const list = computed(() => (ui.char ? allLogs.value.filter((l) => l.char === ui.char) : allLogs.value));
const s = computed(() => summarize(list.value, year.value, only.value ? stars.value : null));
const meso = computed(() => summarizeMeso(ui.char ? allMeso.value.filter((m) => m.char === ui.char) : allMeso.value, year.value));
const items = computed(() => (only.value ? summarize(list.value, year.value) : s.value).items);
const bosses = computed(() => [...s.value.bosses].sort((a, b) => b.kills - a.kills).map((b) => ({ ...b, items: [...b.items].sort((x, y) => y[1] - x[1]) })));
const pct = (a, b) => (b ? `${(a / b * 100).toFixed(1)}%` : '－');
const tip = (w, v) => `${label(w)}：擊殺${v.kills}，掉落${v.drops}`;
function star(n) { const x = new Set(stars.value); if (!x.delete(n)) x.add(n); save((st) => st.putSettings({ ...db.value.settings, star: [...x] })); }
function go(w) { ui.week = w; navigateTo('/'); }
</script>

<template>
  <div class="bar"><h2>{{ year }}年</h2><select id="year" v-model="year" aria-label="年份"><option v-for="y in years" :key="y">{{ y }}</option></select><CharSelect /><label><input id="only" v-model="only" type="checkbox"> 只計算★重點物品</label></div>
  <div class="card" id="income"><h3 class="cr">結晶石收入<img v-for="[k, t] in crystals" :key="k" :src="`${base}img/crystal/${k}.png`" :alt="t" :title="t" @error="crystals = crystals.filter((x) => x[0] !== k)"></h3>
    <template v-if="meso.chars.length">
      <p class="sum"><b>{{ mesoText(meso.total) }}</b> 億</p>
      <table class="tb"><thead><tr><th>角色</th><th class="n">總收入</th><th class="n">平均每週</th><th class="n">已填</th></tr></thead><tbody><tr v-for="c in meso.chars" :key="c.char"><td>{{ db.chars[c.char]?.name }}</td><td class="n"><b>{{ mesoText(c.sum) }}億</b></td><td class="n">{{ mesoText(c.sum / c.weeks, 2) }}億</td><td class="n">{{ c.weeks }}週</td></tr></tbody></table>
      <h3 class="f">每週明細（億）</h3>
      <div class="ws"><table class="tb"><thead><tr><th>週</th><th v-for="c in meso.chars" :key="c.char" class="n">{{ db.chars[c.char]?.name }}</th><th class="n">合計</th></tr></thead><tbody><tr v-for="[w, v] in meso.weeks" :key="w"><td><button class="lk" @click="go(w)">{{ label(w) }}</button></td><td v-for="c in meso.chars" :key="c.char" class="n" :class="{ mute: !(c.char in v.by) }">{{ c.char in v.by ? mesoText(v.by[c.char]) : '未填' }}</td><td class="n"><b>{{ mesoText(v.sum) }}</b></td></tr></tbody></table></div>
      <p class="mute small">平均只計算有填的週次。</p>
    </template>
    <p v-else class="mute">這一年還沒有填結晶石收入。到「本週」頁上方輸入每隻角色賺了多少。</p>
  </div>
  <div class="card blk"><h3>每週掉落</h3><div class="cal"><button v-for="[w, v] in s.weeks" :key="w" :class="{ g: v.drops, k: !v.drops && v.kills }" :data-cal="w" :title="tip(w, v)" :aria-label="tip(w, v)" :disabled="w > now" @click="go(w)">{{ v.drops || '' }}</button></div><p class="mute small">一格是一週，數字是掉落件數；綠底表示有打但沒掉。點格子可前往該週。每月王不列入這張圖。</p></div>
  <div class="card blk"><h3>物品</h3><table v-if="items.length" class="tb"><thead><tr><th>重點</th><th>名稱</th><th class="n">數量</th></tr></thead><tbody><tr v-for="[n, c] in items" :key="n"><td><button class="star" :data-star="n" :aria-pressed="stars.has(n)" :aria-label="`把${n}設為重點`" @click="star(n)">{{ stars.has(n) ? '★' : '☆' }}</button></td><td><DropTag :name="n" /></td><td class="n">{{ c }}</td></tr></tbody></table><p v-else class="mute">這一年還沒有掉落紀錄。</p></div>
  <div id="rate" class="card blk"><h3>各王掉落率</h3><table v-if="bosses.length" class="tb"><thead><tr><th>王</th><th>物品（有掉的場次）</th><th class="n">擊殺</th></tr></thead><tbody><tr v-for="b in bosses" :key="b.boss + b.diff"><td><BossName :id="b.boss" :diff="b.diff" /></td><td><DropTag v-for="[n, k] in b.items" :key="n" :name="n"><b>{{ pct(k, b.kills) }}</b></DropTag><span v-if="!b.items.length" class="mute">還沒掉過</span></td><td class="n">{{ b.kills }}</td></tr></tbody></table><p v-else class="mute">這一年還沒有擊殺紀錄。</p></div>
</template>
