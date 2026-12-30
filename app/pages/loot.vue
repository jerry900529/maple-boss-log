<script setup>
const { ui, allTeams, viewTeams, save } = useBook();
const team = computed(() => viewTeams.value.find((t) => t.id === ui.team) || viewTeams.value[0]);
const edit = ref(false), adding = ref(false), name = ref('');
const ready = computed(() => team.value?.members.length && team.value.items.length);
async function create() {
  const t = { id: `t${uid()}`, name: name.value.trim() || '我的隊伍', order: Math.max(0, ...allTeams.value.map((x) => x.order)) + 1, members: [], items: [] };
  if (await save((s) => s.putTeam(t))) { ui.team = t.id; name.value = ''; adding.value = false; edit.value = true; }
}
</script>

<template>
  <FoundTeams />
  <div v-if="!team || adding" class="card empty"><h2>{{ team ? '新增隊伍' : '撿寶輪替' }}</h2><p>記錄隊伍裡每種寶物這次輪到誰撿。只要一個人記錄；隊友用Google登入後，可以申請查看。</p>
    <form id="newteam" class="row nt" @submit.prevent="create"><input v-model="name" maxlength="30" placeholder="隊伍名稱" aria-label="隊伍名稱"><button class="btn pri">建立隊伍</button><button v-if="team" type="button" class="btn" @click="adding = false">取消</button></form></div>
  <template v-else>
    <div class="bar"><h2>{{ team.name }}</h2><span v-if="team.ro" class="tag">只能看</span><select v-if="viewTeams.length > 1" id="team" :value="team.id" aria-label="切換隊伍" @change="ui.team = $event.target.value; edit = false"><option v-for="t in viewTeams" :key="t.id" :value="t.id">{{ t.name }}{{ t.ro ? '（只能看）' : '' }}</option></select><span class="sp" />
      <button v-if="!team.ro && !edit" class="btn" data-tedit @click="edit = true">編輯隊伍</button><button v-else-if="!team.ro" class="btn pri" @click="edit = false">完成</button><button class="btn" data-tnew @click="adding = true">新增隊伍</button></div>
    <TeamAccess v-if="!team.ro" :team="team" :edit="edit" />
    <TeamEdit v-if="edit && !team.ro" :key="team.id" :team="team" @done="edit = false" />
    <TeamBoard v-else-if="ready" :team="team" />
    <div v-else class="card empty"><h2>{{ team.ro ? '隊長還沒設定好' : '還差一步' }}</h2><p v-if="!team.ro">加入{{ team.members.length ? '要輪替的寶物' : '隊伍成員和要輪替的寶物' }}，就會顯示這次輪到誰。</p><button v-if="!team.ro" class="btn pri" @click="edit = true">去設定</button></div>
  </template>
</template>
