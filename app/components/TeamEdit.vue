<script setup>
import { itemNames } from '#shared/icons.js';
import * as T from '#shared/team.js';
const props = defineProps({ team: { type: Object, required: true } });
const emit = defineEmits(['done']);
const { ui, db, allChars, memberInfo, saveTeam, save, toast, findChar } = useBook();
const COMMON = ['生命研磨石', '信念研磨石', '混沌的漆黑飾品箱', '生命的BOSS戒指箱子', '白玉的BOSS戒指箱子', '永恆防具箱'];
const q = ref(''), updating = ref('');
const has = (n) => props.team.items.some((i) => i.n === n);
const own = computed(() => allChars.value.filter((c) => !props.team.members.some((m) => m.id === c.id || T.sameChar(m, c))));
const hits = computed(() => { const s = q.value.trim(); return (s ? itemNames.filter((n) => n.includes(s)) : COMMON).filter((n) => !has(n)); });
const name = (id) => memberInfo(props.team.members.find((m) => m.id === id)).name;
const pickInfo = ({ ocid, name: n, world, job, level, img }) => ({ ocid, name: n, world, job, level, img });
const add = (c, id) => saveTeam(T.addMember(props.team, { id, ...pickInfo(c) }));
const drop = (m) => saveTeam(T.removeMember(props.team, m.id), `已移除${name(m.id)}`, props.team);
const addItem = (n) => saveTeam(T.addItem(props.team, `i${uid()}`, n));
function custom() { const n = q.value.trim(); if (!n) return; if (has(n)) toast(`${n}已經加入了`); else addItem(n); q.value = ''; }
const rename = (e) => { const n = e.target.value.trim(); if (n) saveTeam({ ...props.team, name: n }); else e.target.value = props.team.name; };
async function update(m) {
  updating.value = m.id;
  try { const n = await findChar(m.name, m.ocid), t = db.value.teams[props.team.id]; await saveTeam({ ...t, members: t.members.map((x) => (x.id === m.id ? { ...x, ...n, ocid: n.ocid || x.ocid } : x)) }, `${n.name}已更新，Lv.${n.level}`); } catch (e) { toast(e.message); }
  updating.value = '';
}
async function remove() { const t = props.team; if (await save((s) => s.delTeam(t.id))) { emit('done'); toast(`已刪除隊伍「${t.name}」`, () => save((s) => s.putTeam(t)).then(() => { ui.team = t.id; })); } }
</script>

<template>
  <div class="card"><label class="f" for="tn">隊伍名稱</label><div class="row"><input id="tn" maxlength="30" :value="team.name" @change="rename"></div></div>
  <div class="card blk"><h3>成員</h3>
    <p v-if="!team.members.length" class="mute small">從自己的角色挑選，或輸入隊友的角色名稱查詢後加入。</p>
    <ul class="got-l mem"><li v-for="m in team.members" :key="m.id"><CharFace :c="memberInfo(m)" /><span>{{ name(m.id) }}<br><small class="mute">{{ memberInfo(m).job }}　Lv.{{ memberInfo(m).level }}</small></span><button v-if="!db.chars[m.id]" type="button" class="btn sm" :disabled="updating === m.id" @click="update(m)">{{ updating === m.id ? '更新中…' : '更新' }}</button><button type="button" class="btn sm bad" :data-mdel="m.id" :aria-label="`移除${name(m.id)}`" @click="drop(m)">移除</button></li></ul>
    <template v-if="own.length"><h4 class="f">我的角色</h4><div class="chips"><button v-for="c in own" :key="c.id" type="button" class="chip" :data-own="c.id" @click="add(c, c.id)">＋{{ c.name }}</button></div></template>
    <h4 class="f">查詢隊友</h4><CharFind placeholder="隊友的完整角色名稱" :taken="(c) => team.members.some((m) => T.sameChar(m, c))" @add="add($event, `m${uid()}`)" />
  </div>
  <div class="card blk"><h3>寶物</h3>
    <p class="mute small">按「×」代表不參加這種寶物的輪替。順序到撿寶頁按「選誰先撿」調整。</p>
    <div v-for="i in team.items" :key="i.id" class="ed" :data-ed="i.n"><div class="eh"><DropTag :name="i.n" /><button type="button" class="btn sm bad" :aria-label="`移除${i.n}`" :data-idel="i.n" @click="saveTeam(T.removeItem(team, i.id), `已移除${i.n}`, team)">移除</button></div>
      <ol class="os"><li v-for="(id, k) in i.order" :key="id"><span>{{ k + 1 }}. {{ name(id) }}</span><button type="button" :data-out="`${i.n}|${id}`" :aria-label="`${name(id)}不參加${i.n}`" @click="saveTeam(T.toggle(team, i.id, id))">×</button></li>
        <li v-for="m in team.members.filter((x) => !i.order.includes(x.id))" :key="m.id" class="out"><button type="button" :data-in="`${i.n}|${m.id}`" @click="saveTeam(T.toggle(team, i.id, m.id))">＋{{ name(m.id) }}</button></li></ol></div>
    <h4 class="f">{{ q.trim() ? '搜尋結果' : '常用寶物' }}</h4>
    <div class="chips pick"><button v-for="n in hits" :key="n" type="button" class="chip" :data-additem="n" @click="addItem(n)"><ItemIcon :name="n" />{{ n }}</button><span v-if="!hits.length" class="mute small">{{ q.trim() ? '清單裡沒有，按「加入」會用你輸入的名稱。' : '常用寶物都加入了，其他寶物可以在下面搜尋。' }}</span></div>
    <form id="iq" class="row" @submit.prevent="custom"><input v-model="q" maxlength="60" placeholder="搜尋寶物，或輸入自訂名稱" aria-label="搜尋寶物，或輸入自訂名稱"><button class="btn">加入</button></form>
  </div>
  <div class="row end"><button type="button" class="btn bad" data-tdel @click="remove">刪除隊伍</button><button type="button" class="btn pri" data-tdone @click="emit('done')">完成</button></div>
</template>
