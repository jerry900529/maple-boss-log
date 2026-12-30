<script setup>
const props = defineProps({ msg: { type: Object, default: null } });
const emit = defineEmits(['close']);
const el = ref(null);
// 用popover才能顯示在對話框上面
watch(() => props.msg, async (m) => { await nextTick(); el.value.hidePopover(); if (m) el.value.showPopover(); });
function undo() { const f = props.msg.undo; emit('close'); f(); }
</script>

<template>
  <div id="toast" ref="el" role="status" popover="manual"><span>{{ msg?.text }}</span><button v-if="msg?.undo" type="button" @click="undo">復原</button></div>
</template>
