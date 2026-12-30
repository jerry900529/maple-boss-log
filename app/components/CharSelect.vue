<script setup>
const { ui, allChars } = useBook();
</script>

<template><select v-model="ui.char" aria-label="角色"><option value="">全部角色</option><option v-for="c in allChars" :key="c.id" :value="c.id">{{ c.name }}</option></select></template>
