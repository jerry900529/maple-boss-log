<script setup>
import { label } from '#shared/week.js';
const { ui, db, BOSSES, BOSS, allChars, allLogs, logId, editLog } = useBook();
const rank = Object.fromEntries(BOSSES.map((b, i) => [b.id, i]));
const used = computed(() => BOSSES.filter((b) => allLogs.value.some((l) => l.boss === b.id)));
const list = computed(() => {
  const q = ui.q.trim().toLowerCase(), o = (l) => db.value.chars[l.char]?.order ?? 0;
  return allLogs.value.filter((l) => (!ui.char || l.char === ui.char) && (!ui.boss || l.boss === ui.boss) && (!ui.drop || l.drops.length) && (!q || l.drops.some((d) => d.n.toLowerCase().includes(q))))
    .sort((a, b) => b.period.localeCompare(a.period) || o(a) - o(b) || rank[a.boss] - rank[b.boss]);
});
const groups = computed(() => { const m = new Map(); for (const l of list.value.slice(0, ui.limit)) (m.get(l.period) || m.set(l.period, []).get(l.period)).push(l); return [...m]; });
const open = (l) => { if (db.value.chars[l.char] && BOSS[l.boss]) editLog(l.char, l.period, l.boss); };
</script>

<template>
  <EmptyCard v-if="!allLogs.length" title="還沒有紀錄" to="/" go="前往本週">在「本週」把打完的王點一下，就會出現在這裡。</EmptyCard>
  <template v-else>
    <div class="bar">
      <CharSelect /><select v-model="ui.boss" aria-label="王"><option value="">全部的王</option><option v-for="b in used" :key="b.id" :value="b.id">{{ b.name }}</option></select>
      <input v-model="ui.q" type="search" data-f="q" placeholder="搜尋掉落物" aria-label="搜尋掉落物"><label><input v-model="ui.drop" type="checkbox"> 只看有掉寶</label><span class="sp" /><span class="mute">{{ list.length }}筆</span>
    </div>
    <section v-for="[p, ls] in groups" :key="p"><h3 class="wk">{{ label(p) }}</h3><div class="ls">
      <button v-for="l in ls" :key="logId(l)" class="li" :data-edit="logId(l)" @click="open(l)"><span>{{ db.chars[l.char]?.name || '已刪除的角色' }}</span><BossName :id="l.boss" :diff="l.diff" bold /><span class="dl" :class="{ mute: !l.drops.length }"><DropTag v-for="d in l.drops" :key="d.n" :name="d.n" :q="d.q" /><template v-if="!l.drops.length">沒掉寶</template></span></button>
    </div></section>
    <p v-if="!list.length" class="mute">沒有符合條件的紀錄。</p>
    <div v-if="list.length > ui.limit" class="bar blk"><button class="btn" @click="ui.limit += 300">顯示更多</button></div>
  </template>
</template>
