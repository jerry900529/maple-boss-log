<script setup>
import { parseMeso, mesoText } from '#shared/meso.js';
const props = defineProps({ c: { type: Object, required: true }, period: { type: String, required: true } });
const { getMeso, save, toast } = useBook();
const text = computed(() => { const m = getMeso(props.c.id, props.period); return m ? mesoText(m.n) : ''; });
async function change(e) {
  const el = e.target, n = parseMeso(el.value); // null＝清空，undefined＝看不懂
  if (n === undefined) toast('請輸入數字，單位是億，例如12.5');
  else await save((s) => s.putMeso([{ char: props.c.id, period: props.period, n }]));
  el.value = text.value; // 沒存成功就還原成原本的數字
}
</script>

<template><input class="meso" type="text" inputmode="decimal" autocomplete="off" placeholder="未填" :value="text" :data-meso="`${c.id}|${period}`" :aria-label="`${c.name}本週結晶石賺取，單位億`" @change="change" @keydown.enter="$event.target.blur()"></template>
