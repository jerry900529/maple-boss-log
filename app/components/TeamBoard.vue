<script setup>
import { turn, picked, pointTo, setOrder } from '#shared/team.js';
const props = defineProps({ team: { type: Object, required: true } });
const { memberInfo, saveTeam } = useBook();
const people = computed(() => props.team.members.map((m, i) => ({ ...memberInfo(m), k: i % 6 })));
const who = (id) => people.value.find((m) => m.id === id);
const mine = (id) => props.team.items.filter((i) => turn(i) === id);
function take(i) { const t = picked(props.team, i.id), n = turn(t.items.find((x) => x.id === i.id)); saveTeam(t, `${i.n}：${who(turn(i)).name}已撿取，換${who(n).name}`, props.team); }
function point(i, m) { if (turn(i) !== m.id) saveTeam(pointTo(props.team, i.id, m.id), `${i.n}：改成輪到${m.name}`, props.team); }
// 選誰先撿：依序點名字，剩最後一位時自動排入並儲存
const sort = ref({ id: '', seq: [] });
function choose(i, id) {
  let seq = [...sort.value.seq, id];
  if (seq.length === i.order.length - 1) seq = [...seq, i.order.find((m) => !seq.includes(m))];
  if (seq.length < i.order.length) { sort.value = { id: i.id, seq }; return; }
  sort.value = { id: '', seq: [] };
  saveTeam(setOrder(props.team, i.id, seq), `${i.n}：${seq.map((m) => who(m).name).join(' → ')}`, props.team);
}
</script>

<template>
  <div class="who"><div v-for="m in people" :key="m.id" class="card" :class="`c${m.k}`" :data-who="m.id"><div class="ph"><CharFace :c="m" /><div><h3>{{ m.name }}</h3><span class="mute small">{{ m.job }}　Lv.{{ m.level }}</span></div></div>
    <div v-if="mine(m.id).length" class="dl"><DropTag v-for="i in mine(m.id)" :key="i.id" :name="i.n" /></div><p v-else class="mute small">目前沒有輪到的寶物</p></div></div>
  <div class="its"><div v-for="i in team.items" :key="i.id" class="card it" :class="`c${who(turn(i))?.k}`" :data-item="i.n">
    <h3><ItemIcon :name="i.n" />{{ i.n }}</h3>
    <template v-if="i.order.length">
      <div class="now"><CharFace :c="who(turn(i))" /><div><span class="mute small">這次輪到</span><b>{{ who(turn(i)).name }}</b></div></div>
      <template v-if="sort.id === i.id">
        <p class="small" role="status">{{ sort.seq.length ? `第${sort.seq.length + 1}位是誰？` : '點選第一個撿的人' }}</p>
        <div class="ord" role="group" :aria-label="`選擇${i.n}的撿取順序`"><button v-for="id in i.order" :key="id" type="button" class="chip" :class="[`c${who(id).k}`, { on: sort.seq.includes(id) }]" :disabled="sort.seq.includes(id)" :data-choose="`${i.n}|${id}`" @click="choose(i, id)">{{ sort.seq.includes(id) ? `${sort.seq.indexOf(id) + 1}. ` : '' }}{{ who(id).name }}</button></div>
        <button type="button" class="btn act" @click="sort = { id: '', seq: [] }">取消</button>
      </template>
      <template v-else>
      <div class="ord" role="group" :aria-label="team.ro ? `${i.n}的順序` : `${i.n}的順序，點名字可以改成輪到誰`"><button v-for="(id, k) in i.order" :key="id" type="button" class="chip" :class="[`c${who(id).k}`, { on: id === turn(i) }]" :aria-pressed="id === turn(i)" :disabled="team.ro" :data-point="`${i.n}|${id}`" @click="point(i, who(id))">{{ k + 1 }}. {{ who(id).name }}</button></div>
      <button v-if="!team.ro && i.order.length > 1" type="button" class="btn pri" :data-take="i.n" @click="take(i)">已撿取，換下一位</button>
      <button v-if="!team.ro && i.order.length > 1" type="button" class="btn" :data-sort="i.n" @click="sort = { id: i.id, seq: [] }">選誰先撿</button>
      </template>
    </template>
    <p v-else class="mute">還沒有人參加輪替{{ team.ro ? '' : '，到「編輯隊伍」加入' }}。</p>
  </div></div>
</template>
