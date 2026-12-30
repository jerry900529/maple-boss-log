<script setup>
const { ui } = useBook();
const el = ref(null);
watch(() => ui.dlg, async (d) => { await nextTick(); if (d && !el.value.open) el.value.showModal(); else if (!d && el.value.open) el.value.close(); });
</script>

<template>
  <dialog id="dlg" ref="el" aria-labelledby="dlgT" :class="{ wide: ui.dlg?.type === 'plan' }" @close="ui.dlg = null" @click.self="ui.dlg = null">
    <EditForm v-if="ui.dlg?.type === 'edit'" :key="`${ui.dlg.char}|${ui.dlg.period}|${ui.dlg.boss}`" v-bind="ui.dlg" @close="ui.dlg = null" />
    <PlanForm v-else-if="ui.dlg?.type === 'plan'" :id="ui.dlg.char" :key="ui.dlg.char" @close="ui.dlg = null" />
    <ExtraForm v-else-if="ui.dlg?.type === 'extra'" @close="ui.dlg = null" />
  </dialog>
</template>
