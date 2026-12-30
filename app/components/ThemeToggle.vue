<script setup>
const night = ref(document.documentElement.dataset.theme === 'night');
function flip() {
  night.value = !night.value;
  document.documentElement.dataset.theme = night.value ? 'night' : 'day';
  try { localStorage.setItem('theme', night.value ? 'night' : 'day'); } catch { /* 無法儲存時，這次仍會生效 */ }
}
</script>

<template>
  <button id="theme" type="button" :aria-label="night ? '切換成白天模式' : '切換成深夜模式'" :title="night ? '切換成白天模式' : '切換成深夜模式'" @click="flip">
    <svg v-if="night" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.8 8.8 0 0 1 9.5 3.5a8.8 8.8 0 1 0 11 11z" fill="currentColor" /></svg>
  </button>
</template>
