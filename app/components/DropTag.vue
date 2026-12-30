<script setup>
defineProps({ name: { type: String, required: true }, q: { type: Number, default: 1 } });
</script>

<template><span class="dp"><ItemIcon :name="name" /><span>{{ name }}{{ q > 1 ? `×${q}` : '' }} <slot /></span></span></template>
