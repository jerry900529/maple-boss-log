<script setup>
// 隊友：有隊伍加入了我的角色，可以申請查看
const { db, save, toast } = useBook();
const list = computed(() => db.value.found || []);
async function ask(f) { if (await save((s) => s.ask(f.id))) toast('已送出申請'); }
</script>

<template>
  <div v-for="f in list" :key="f.id" class="card ask" :data-found="f.id"><h3>有撿寶隊伍加入了你的角色「{{ f.char }}」</h3>
    <div class="row"><p class="small">{{ f.sent ? '已送出申請，隊長同意後就會出現在這裡。' : '可以向隊長申請查看撿寶狀況。隊長會看到你的Google名稱和Email。' }}</p><button v-if="f.sent" class="btn" data-unask @click="save((s) => s.unask(f.id))">取消申請</button><button v-else class="btn pri" data-doask @click="ask(f)">申請查看</button></div></div>
</template>
