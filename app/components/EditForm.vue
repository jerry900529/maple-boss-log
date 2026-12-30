<script setup>
import { label } from '#shared/week.js';
const props = defineProps({ type: String, char: { type: String, required: true }, period: { type: String, required: true }, boss: { type: String, required: true } });
const emit = defineEmits(['close']);
const { db, BOSS, DIFF, allLogs, getLog, newLog, logId, bossName, save, toast } = useBook();
const c = db.value.chars[props.char], b = BOSS[props.boss], old = getLog(props.char, props.period, props.boss);
const diffs = Object.keys(b?.diffs || { [old?.diff]: 1 });
const ed = ref(old ? JSON.parse(JSON.stringify(old)) : newLog(props.char, props.period, props.boss, c.plan[props.boss] || diffs[0]));
const custom = ref('');
const list = computed(() => b?.diffs[ed.value.diff] || []);
const known = [...new Set(allLogs.value.flatMap((l) => l.drops.map((d) => d.n)))];
const has = (n) => ed.value.drops.some((d) => d.n === n);
function add(n) { const d = ed.value.drops.find((x) => x.n === n); if (d) d.q = Math.min(999, d.q + 1); else ed.value.drops.push({ n, q: 1 }); }
function flip(n) { const i = ed.value.drops.findIndex((d) => d.n === n); if (i < 0) add(n); else ed.value.drops.splice(i, 1); }
function step(i, n) { const d = ed.value.drops[i]; d.q = Math.min(999, d.q + n); if (d.q < 1) ed.value.drops.splice(i, 1); }
function addCustom() { const n = custom.value.trim(); if (n) add(n); custom.value = ''; }
async function submit() { addCustom(); const l = JSON.parse(JSON.stringify(ed.value)); if (await save((s) => s.putLogs([l]))) emit('close'); } // 打了字忘記按加入也一起存
async function remove() { if (await save((s) => s.delLogs([logId(old)]))) { emit('close'); toast('已取消這筆紀錄', () => save((s) => s.putLogs([old]))); } }
</script>

<template>
  <div class="dh"><BossName :id="boss" big><h2 id="dlgT">{{ bossName(boss) }}</h2><span class="mute">{{ c.name }}・{{ label(period) }}</span></BossName><button type="button" class="x" data-x aria-label="關閉" @click="emit('close')">×</button></div>
  <div class="db">
    <h3 class="f">難度</h3>
    <div class="chips seg"><button v-for="d in diffs" :key="d" type="button" class="chip" :data-diff="d" :aria-pressed="d === ed.diff" @click="ed.diff = d">{{ DIFF[d] || d }}</button></div>
    <h3 class="f">掉落物</h3>
    <div v-if="list.length" class="chips"><button v-for="n in list" :key="n" type="button" class="chip" :class="{ on: has(n) }" :data-drop="n" :aria-pressed="has(n)" @click="flip(n)"><ItemIcon :name="n" />{{ n }}</button></div>
    <p v-else class="mute small">這隻王沒有預設清單，可以自己輸入。</p>
    <form id="cust" class="row" @submit.prevent="addCustom"><input id="custN" v-model="custom" maxlength="60" list="known" placeholder="其他物品名稱" aria-label="其他物品名稱"><datalist id="known"><option v-for="n in known" :key="n" :value="n" /></datalist><button class="btn">加入</button></form>
    <ul v-if="ed.drops.length" class="got-l"><li v-for="(d, i) in ed.drops" :key="d.n"><ItemIcon :name="d.n" /><span>{{ d.n }}</span><button type="button" :data-q="`${i}|-1`" :aria-label="`${d.n}減少`" @click="step(i, -1)">－</button><b>{{ d.q }}</b><button type="button" :data-q="`${i}|1`" :aria-label="`${d.n}增加`" @click="step(i, 1)">＋</button></li></ul>
    <div class="row end"><button v-if="old" type="button" class="btn bad" data-del @click="remove">取消這筆紀錄</button><span v-else /><button type="button" class="btn pri" data-save @click="submit">儲存</button></div>
  </div>
</template>
