<script setup>
// 隊長：誰申請查看、誰已經可以看
const props = defineProps({ team: { type: Object, required: true }, edit: Boolean });
const { db, save, toast } = useBook();
const a = computed(() => db.value.access?.[props.team.id]);
const role = (r) => r.char.split('|')[1];
async function allow(r) { if (await save((s) => s.allow(props.team.id, r.uid))) toast(`${r.name}可以查看這個隊伍了`); }
async function deny(r, msg) { if (await save((s) => s.deny(props.team.id, r.uid))) toast(msg); }
</script>

<template>
  <div v-if="a?.waiting.length" class="card ask"><h3>有人申請查看撿寶狀況</h3><p class="small">網站無法確認角色是不是本人的，請先看Email是不是你的隊友。同意後對方只能看，不能修改。</p>
    <ul class="got-l"><li v-for="r in a.waiting" :key="r.uid" :data-ask="r.uid"><span><b>{{ r.name }}</b><br><small>{{ r.email }}　角色：{{ role(r) }}</small></span><button class="btn sm pri" data-allow @click="allow(r)">同意</button><button class="btn sm bad" data-deny @click="deny(r, '已拒絕')">拒絕</button></li></ul></div>
  <div v-if="edit && a" class="card acc"><h3>可以查看的人</h3><p v-if="!a.allowed.length" class="mute small">隊友登入並加入自己的角色後，就能向你申請查看。</p>
    <ul class="got-l"><li v-for="r in a.allowed" :key="r.uid" :data-allowed="r.uid"><span>{{ r.name }}<br><small class="mute">{{ r.email }}　角色：{{ role(r) }}</small></span><button class="btn sm bad" data-revoke @click="deny(r, `${r.name}不能再查看了`)">取消查看</button></li></ul></div>
</template>
