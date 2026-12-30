<script setup>
// 輸入名稱查詢角色，查到後按「加入」交給外層處理
const props = defineProps({ taken: { type: Function, required: true }, placeholder: { type: String, default: '完整的角色名稱' } });
const emit = defineEmits(['add']);
const { findChar } = useBook();
const name = ref(''), found = ref(null), err = ref(''), busy = ref(false);
const dup = computed(() => found.value && props.taken(found.value));
async function find() {
  if (busy.value) return;
  found.value = null; err.value = ''; const n = name.value.trim(); if (!n) { err.value = '請輸入角色名稱'; return; }
  busy.value = true; try { found.value = await findChar(n); } catch (e) { err.value = e.message; } busy.value = false;
}
function add() { emit('add', found.value); found.value = null; name.value = ''; }
</script>

<template>
  <form id="find" class="row" @submit.prevent="find"><input id="fn" v-model="name" maxlength="20" :placeholder="placeholder" :aria-label="placeholder" autocomplete="off"><button class="btn pri" :disabled="busy">{{ busy ? '查詢中…' : '查詢' }}</button></form>
  <p v-if="err" class="err" role="alert">{{ err }}</p>
  <div v-if="found" class="ci blk"><CharFace :c="found" /><div class="t"><h3>{{ found.name }}</h3><p class="mute">Lv.{{ found.level }}　{{ found.job }}・{{ found.world }}</p></div><span v-if="dup" class="mute">已經加入了</span><button v-else class="btn pri" data-add @click="add">加入</button></div>
</template>
