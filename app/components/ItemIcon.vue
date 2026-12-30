<script setup>
import { itemImg } from '#shared/icons.js';
const props = defineProps({ name: { type: String, required: true } });
const base = useRuntimeConfig().app.baseURL, bad = ref(false), src = computed(() => itemImg(props.name));
watch(src, () => { bad.value = false; });
</script>

<template>
  <svg v-if="!src" class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8-4 8 4v8l-8 4-8-4z M4 9l8 4 8-4 M12 13v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
  <img v-else-if="!bad" class="ic" :src="base + src" alt="" loading="lazy" @error="bad = true">
</template>
