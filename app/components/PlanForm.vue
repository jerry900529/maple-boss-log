<script setup>
const props = defineProps({ id: { type: String, required: true } });
const emit = defineEmits(['close']);
const { db, BOSSES, DIFF, WEEK_MAX, allChars, weeklyCount, save } = useBook();
const c = db.value.chars[props.id], plan = ref({ ...c.plan });
const n = computed(() => weeklyCount(plan.value));
const others = allChars.value.filter((o) => o.id !== props.id && Object.keys(o.plan).length), from = ref(others[0]?.id);
const groups = [['每週王', 'w'], ['每月王', 'm']];
function set(b, d) { if (d) plan.value[b] = d; else delete plan.value[b]; }
async function submit() { const p = { ...plan.value }; if (await save((s) => s.putChar({ ...db.value.chars[props.id], plan: p }))) emit('close'); }
</script>

<template>
  <div class="dh"><div><h2 id="dlgT">{{ c.name }}要打的王</h2><span role="status" :class="n > WEEK_MAX ? 'err' : 'mute'">每週王{{ n }}／{{ WEEK_MAX }}{{ n > WEEK_MAX ? '，超過上限，請取消幾隻' : n === WEEK_MAX ? '，已選滿，要換王請先把其中一隻改成不打' : '' }}</span></div><button type="button" class="x" data-x aria-label="關閉" @click="emit('close')">×</button></div>
  <div class="db">
    <div v-if="others.length" class="row"><select id="cp" v-model="from" aria-label="複製來源"><option v-for="o in others" :key="o.id" :value="o.id">{{ o.name }}</option></select><button type="button" class="btn" data-copy @click="plan = { ...db.chars[from].plan }">複製這隻角色的設定</button></div>
    <template v-for="[title, r] in groups" :key="r">
      <h3 class="f">{{ title }}</h3>
      <div class="plan"><label v-for="b in BOSSES.filter((x) => x.reset === r)" :key="b.id" :class="{ sel: plan[b.id] }"><BossName :id="b.id" /><select :data-pb="b.id" :value="plan[b.id] || ''" :disabled="r === 'w' && n >= WEEK_MAX && !plan[b.id]" @change="set(b.id, $event.target.value)"><option value="">不打</option><option v-for="(_, d) in b.diffs" :key="d" :value="d">{{ DIFF[d] }}</option></select></label></div>
    </template>
    <div class="row end"><span class="mute small">只影響還沒記錄的王，過去的紀錄不會變。</span><button type="button" class="btn pri" data-saveplan :disabled="n > WEEK_MAX" @click="submit">儲存</button></div>
  </div>
</template>
