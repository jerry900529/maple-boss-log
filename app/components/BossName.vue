<script setup>
import { bossImg } from '#shared/icons.js';
const props = defineProps({ id: { type: String, required: true }, diff: { type: String, default: '' }, big: Boolean, bold: Boolean });
const { bossName } = useBook();
const base = useRuntimeConfig().app.baseURL, bad = ref(false), src = computed(() => bossImg(props.id));
watch(src, () => { bad.value = false; });
</script>

<template>
  <span class="bn" :class="{ big }"><img v-if="src && !bad" class="bi" :src="base + src" alt="" loading="lazy" @error="bad = true"><span><slot><b v-if="bold">{{ bossName(id) }}</b><template v-else>{{ bossName(id) }}</template><template v-if="diff">&nbsp;<DiffTag :d="diff" /></template></slot></span></span>
</template>
