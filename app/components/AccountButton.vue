<script setup>
const { account, state, login, logout } = useAccount();
</script>

<template>
  <details v-if="account" id="acct"><summary :aria-label="`帳號：${account.name}`"><span aria-hidden="true">{{ account.name.slice(0, 1) }}</span></summary><div><b>{{ account.name }}</b><span class="mute small">{{ account.email }}</span><button class="btn" data-logout @click="logout">登出</button></div></details>
  <button v-else id="login" type="button" :disabled="state === 'wait'" @click="login">{{ state === 'wait' ? '連線中…' : 'Google登入' }}</button>
</template>
