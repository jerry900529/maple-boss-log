<script setup>
defineProps({ d: { type: String, required: true } });
const { DIFF } = useBook();
</script>

<template><span :data-d="d">{{ DIFF[d] || d }}</span></template>
