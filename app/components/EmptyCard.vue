<script setup>
defineProps({ title: { type: String, required: true }, to: { type: String, required: true }, go: { type: String, required: true } });
</script>

<template><div class="card empty"><h2>{{ title }}</h2><p><slot /></p><NuxtLink class="btn pri" :to="to">{{ go }}</NuxtLink></div></template>
