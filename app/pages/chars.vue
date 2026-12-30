<script setup>
import { sameChar } from '#shared/team.js';
const { db, ui, allChars, allLogs, allMeso, weeklyCount, findChar, save, toast } = useBook();
const updating = ref('');
const taken = (f) => allChars.value.some((c) => sameChar(c, f));
const plan = (id) => { ui.dlg = { type: 'plan', char: id }; };
async function add(f) {
  const c = { ...f, id: `c${uid()}`, order: Math.max(0, ...allChars.value.map((x) => x.order)) + 1, archived: false, plan: {} };
  if (await save((s) => s.putChar(c))) plan(c.id);
}
async function update(c) {
  updating.value = c.id;
  try { const n = await findChar(c.name, c.ocid); if (await save((s) => s.putChar({ ...db.value.chars[c.id], ...n, ocid: n.ocid || c.ocid }))) toast(`${n.name}已更新，Lv.${n.level}`); } catch (e) { toast(e.message); }
  updating.value = '';
}
function move(i, n) { const l = [...allChars.value]; [l[i], l[i + n]] = [l[i + n], l[i]]; save((s) => s.putChars(l.map((c, k) => ({ ...c, order: k + 1 })))); }
async function remove(c) {
  const ls = allLogs.value.filter((l) => l.char === c.id), ms = allMeso.value.filter((m) => m.char === c.id);
  if (await save((s) => s.delChar(c.id))) toast(`已刪除${c.name}和${ls.length}筆紀錄`, () => save(async (s) => { await s.putChar(c); await s.putLogs(ls); await s.putMeso(ms); }));
}
</script>

<template>
  <div class="card"><h2>加入角色</h2>
    <CharFind :taken="taken" @add="add" />
  </div>
  <div class="cl"><div v-for="(c, i) in allChars" :key="c.id" class="card ci" :class="[`c${i % 6}`, { off: c.archived }]"><CharFace :c="c" />
    <div class="t"><h3>{{ c.name }}{{ c.archived ? '（暫停打王）' : '' }}</h3><p class="mute">Lv.{{ c.level }}　{{ c.job }}・{{ c.world }}</p><p class="small">{{ weeklyCount(c.plan) ? `每週打${weeklyCount(c.plan)}隻王` : '還沒選要打的王' }}</p></div>
    <div class="chips"><button class="btn" :class="{ pri: !weeklyCount(c.plan) }" :data-plan="c.id" @click="plan(c.id)">選擇要打的王</button><button class="btn" :data-upd="c.id" :disabled="updating === c.id" @click="update(c)">{{ updating === c.id ? '更新中…' : '更新等級與造型' }}</button><button class="btn" :data-mv="`${c.id}|-1`" :aria-label="`${c.name}往前移`" :disabled="!i" @click="move(i, -1)">↑</button><button class="btn" :data-mv="`${c.id}|1`" :aria-label="`${c.name}往後移`" :disabled="i === allChars.length - 1" @click="move(i, 1)">↓</button><button class="btn" :data-arc="c.id" @click="save((s) => s.putChar({ ...c, archived: !c.archived }))">{{ c.archived ? '恢復打王' : '暫停打王' }}</button><button v-if="c.archived" class="btn bad" :data-rm="c.id" @click="remove(c)">刪除</button></div>
  </div></div>
</template>
