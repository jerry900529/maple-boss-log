<script setup>
import { today, addDays, weekOfDate, thisWeek, thisMonth, monthsOf, label } from '#shared/week.js';
const { ui, WEEK_MAX, allChars, allLogs, allMeso, db, getLog, newLog, rowsOf, weekKills, logId, save, toast } = useBook();
const now = computed(() => { void ui.week; return thisWeek(); });
const cs = computed(() => allChars.value.filter((c) => !c.archived || [...allLogs.value, ...allMeso.value].some((l) => l.char === c.id && l.period === ui.week)));
const hasMeso = computed(() => allMeso.value.some((m) => m.period === ui.week));
const sections = computed(() => [{ p: ui.week, title: '', rows: rowsOf('w', ui.week, cs.value) },
  ...monthsOf(ui.week).filter((m) => m <= thisMonth()).map((m) => ({ p: m, title: `每月王・${label(m)}`, rows: rowsOf('m', m, cs.value) }))].filter((s) => s.rows.length));
const heads = computed(() => cs.value.map((c) => {
  const bs = rowsOf('w', ui.week, [c]), n = bs.filter((b) => getLog(c.id, ui.week, b.id)).length, max = Math.min(WEEK_MAX, bs.length);
  return { c, n, max, pct: max ? Math.min(100, n / max * 100) : 0 };
}));
async function all(c) {
  const w = ui.week, ls = rowsOf('w', w, [c]).filter((b) => !getLog(c.id, w, b.id)).slice(0, Math.max(0, WEEK_MAX - weekKills(db.value.logs, c.id, w))).map((b) => newLog(c.id, w, b.id, c.plan[b.id]));
  if (await save((s) => s.putLogs(ls))) toast(`${c.name}已標記${ls.length}隻完成`, () => save((s) => s.delLogs(ls.map(logId))));
}
function jump(e) { if (!e.target.value) return; const w = weekOfDate(e.target.value); ui.week = w > thisWeek() ? thisWeek() : w; }
</script>

<template>
  <EmptyCard v-if="!allChars.length" title="先加入你的角色" to="/chars" go="加入角色">輸入角色名稱就能查到資料並加入，數量不限。加入後選好每週要打的王，就能開始記錄。</EmptyCard>
  <template v-else>
    <div class="bar">
      <button class="btn" data-wk="-7" aria-label="上一週" @click="ui.week = addDays(ui.week, -7)">‹</button><h2>{{ label(ui.week) }}</h2><button class="btn" data-wk="7" aria-label="下一週" :disabled="ui.week >= now" @click="ui.week = addDays(ui.week, 7)">›</button>
      <span v-if="ui.week === now" class="tag">本週</span><button v-else class="btn" data-wk="0" @click="ui.week = thisWeek()">回到本週</button><span class="sp" />
      <label class="small">跳到日期 <input id="jump" type="date" :value="ui.week === now ? today() : ui.week" :max="today()" @change="jump"></label><button class="btn" data-extra @click="ui.dlg = { type: 'extra' }">補記其他王</button>
    </div>
    <EmptyCard v-if="!sections.length && !hasMeso" title="還沒有排定要打的王" to="/chars" go="去設定">到「角色」頁替每隻角色選好要打的王和難度，之後每週都會自動帶出來。</EmptyCard>
    <template v-else>
      <div class="tw"><table class="grid" :style="{ '--n': cs.length }">
        <thead><tr><th scope="col">王</th><th v-for="(h, i) in heads" :key="h.c.id" scope="col" :class="`c${i % 6}`"><CharFace :c="h.c" />{{ h.c.name }}<div class="prog"><i :style="{ width: `${h.pct}%` }" /></div><span class="mute small">{{ h.n }}／{{ h.max }}</span><template v-if="h.n < h.max"><br><button class="btn sm" :data-all="h.c.id" :aria-label="`${h.c.name}本週全部標記完成`" @click="all(h.c)">全部完成</button></template></th></tr></thead>
        <tbody><tr class="mr"><th scope="row">本週結晶石賺取<span class="mute small">（億）</span></th><td v-for="c in cs" :key="c.id"><MesoInput :key="`${c.id}|${ui.week}`" :c="c" :period="ui.week" /></td></tr></tbody>
        <tbody v-for="s in sections" :key="s.p">
          <tr v-if="s.title" class="sec"><th scope="colgroup" :colspan="cs.length + 1">{{ s.title }}</th></tr>
          <tr v-for="b in s.rows" :key="b.id"><th scope="row"><BossName :id="b.id" /></th><td v-for="c in cs" :key="c.id"><BossCell :c="c" :boss="b" :period="s.p" /></td></tr>
        </tbody>
      </table></div>
      <p class="mute small">點一下標記完成，再點一次可加入掉落、改難度或取消。結晶石填這隻角色實際分到的金額，例如12.5就是12.5億。</p>
    </template>
  </template>
</template>
