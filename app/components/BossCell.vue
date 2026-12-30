<script setup>
const props = defineProps({ c: { type: Object, required: true }, boss: { type: Object, required: true }, period: { type: String, required: true } });
const { DIFF, WEEK_MAX, getLog, newLog, isFull, editLog, save, dropText } = useBook();
const l = computed(() => getLog(props.c.id, props.period, props.boss.id)), d = computed(() => l.value?.diff || props.c.plan[props.boss.id]);
const full = computed(() => !l.value && isFull(props.c.id, props.period));
const text = computed(() => `${props.c.name} ${props.boss.name}，${l.value ? `已完成${l.value.drops.length ? `，掉落${dropText(l.value)}` : ''}，按下編輯` : full.value ? `本週已打滿${WEEK_MAX}隻` : d.value ? `${DIFF[d.value]}，未完成，按下標記完成` : '未排定，按下補記'}`);
function click() {
  if (!l.value && d.value) save((s) => s.putLogs([newLog(props.c.id, props.period, props.boss.id, d.value)]));
  else editLog(props.c.id, props.period, props.boss.id);
}
</script>

<template>
  <button type="button" class="cell" :class="{ ok: l, got: l?.drops.length, no: !l && (full || !d) }" :data-d="l ? null : d" :data-cell="`${c.id}|${period}|${boss.id}`" :disabled="full" :title="full ? `本週已打滿${WEEK_MAX}隻` : null" :aria-label="text" @click="click">
    <template v-if="l">✓ <DiffTag :d="d" /><small><template v-if="l.drops.length"><DropTag v-for="x in l.drops" :key="x.n" :name="x.n" :q="x.q" /></template><template v-else>＋掉落</template></small></template>
    <template v-else>{{ d ? DIFF[d] : '－' }}</template>
  </button>
</template>
