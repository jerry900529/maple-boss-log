<script setup>
defineProps({ c: { type: Object, required: true } });
</script>

<template><img v-if="c.img" class="ava" :src="c.img" alt=""><span v-else class="ava" /></template>
