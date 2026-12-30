<script setup>
import { label, monthsOf, thisMonth } from '#shared/week.js';
const emit = defineEmits(['close']);
const { ui, BOSSES, BOSS, allChars, editLog } = useBook();
const cs = allChars.value.filter((c) => !c.archived), char = ref(cs[0]?.id), boss = ref(BOSSES[0].id);
const next = () => editLog(char.value, BOSS[boss.value].reset === 'm' ? monthsOf(ui.week).filter((m) => m <= thisMonth()).at(-1) : ui.week, boss.value);
</script>

<template>
  <div class="dh"><h2 id="dlgT">補記其他王</h2><button type="button" class="x" data-x aria-label="關閉" @click="emit('close')">×</button></div>
  <form id="extra" class="db" @submit.prevent="next">
    <label class="f" for="xc">角色</label><select id="xc" v-model="char" class="w"><option v-for="c in cs" :key="c.id" :value="c.id">{{ c.name }}</option></select>
    <label class="f" for="xb">王</label><select id="xb" v-model="boss" class="w"><option v-for="b in BOSSES" :key="b.id" :value="b.id">{{ b.name }}{{ b.reset === 'm' ? '（每月）' : '' }}</option></select>
    <p class="mute small">記在{{ label(ui.week) }}這一週，不會改變每週固定要打的王。</p>
    <div class="row end"><span /><button class="btn pri" :disabled="!cs.length">下一步</button></div>
  </form>
</template>
