// 雲端資料存取（登入後使用），方法和LocalStore相同。fs是firebase/firestore模組，由外面傳入，測試時可換成假的。
// users/{uid}                 = {chars:{id:角色}, star:[重點物品]}
// users/{uid}/weeks/{週期}     = {logs:{"角色|王":紀錄}, meso:{角色:萬}}　一週一份文件，節省讀取次數
// teams/{id}                  = {owner,name,order,members,items,viewers:[被同意查看的uid]}
// teams/{id}/requests/{uid}   = 申請查看的人 {name,email,char,at}
// charTeams/{角色}/teams/{id}  = {on:true}　讓隊友的網站知道「有隊伍加入了這隻角色」
import { addLogs, logId, mesoId, readFile } from './store.js';
import { charKey, sameChar } from './team.js';

const plain = (v) => JSON.parse(JSON.stringify(v));
const WAIT = 4000; // 等伺服器確認最久4秒；離線時先算成功，連線後會自動補傳
const teamDoc = ({ name, order, members, items }) => plain({ name, order, members, items });

export class CloudStore {
  constructor(fs, db, user, onError = () => {}, limit = 15000) {
    Object.assign(this, { fs, db, user, onError, limit, cbs: new Set(), subs: new Map(), chars: {}, star: [], weeks: {}, own: {}, shared: {}, requests: {}, index: {}, sent: {} });
  }
  ref(...p) { return this.fs.doc(this.db, ...p); }
  col(...p) { return this.fs.collection(this.db, ...p); }
  get uid() { return this.user.uid; }

  // 開始監聽；第一批資料都從伺服器收到才完成。離線時會先收到空的快取，不能當成「沒有資料」
  start() {
    const { fs, uid } = this, meta = { includeMetadataChanges: true }, data = (snap) => Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    const teams = (field, op) => fs.query(this.col('teams'), fs.where(field, op, uid));
    const first = (key, ref, opt, apply) => new Promise((ok, bad) => {
      setTimeout(() => bad(Object.assign(new Error('timeout'), { code: 'unavailable' })), this.limit);
      this.subs.set(key, fs.onSnapshot(ref, { ...opt, includeMetadataChanges: true }, (s) => { if (!this.ready && s.metadata?.fromCache) return; apply(s); ok(); this.changed(); }, (e) => { bad(e); this.onError(e); }));
    });
    return Promise.all([
      first('main', this.ref('users', uid), {}, (s) => { const d = s.data() || {}; this.chars = d.chars || {}; this.star = d.star || []; }),
      first('weeks', this.col('users', uid, 'weeks'), {}, (s) => { this.weeks = data(s); }),
      first('own', teams('owner', '=='), meta, (s) => { this.own = data(s); this.saved = s.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => d.id); }),
      first('shared', teams('viewers', 'array-contains'), {}, (s) => { this.shared = data(s); }),
    ]).then(() => { this.ready = true; this.changed(); });
  }
  stop() { this.stopped = true; this.subs.forEach((f) => f()); this.subs.clear(); this.cbs.clear(); }
  changed() { if (!this.ready || this.stopped) return; this.follow(); this.cbs.forEach((f) => f()); }

  // 依目前的隊伍與角色，增減要監聽的申請與配對
  follow() {
    const want = new Map(), { fs, uid } = this;
    for (const id of this.saved) want.set(`req/${id}`, [this.col('teams', id, 'requests'), (s) => { this.requests[id] = s.docs.map((d) => ({ uid: d.id, ...d.data() })); }]);
    for (const c of Object.values(this.chars)) { const k = charKey(c); want.set(`idx/${k}`, [this.col('charTeams', k, 'teams'), (s) => { this.index[k] = s.docs.map((d) => d.id); }]); }
    for (const id of this.foundIds()) want.set(`sent/${id}`, [this.ref('teams', id, 'requests', uid), (s) => { this.sent[id] = s.exists(); }]);
    for (const [k, off] of this.subs) if (k.includes('/') && !want.has(k)) { off(); this.subs.delete(k); }
    for (const [k, [ref, apply]] of want) {
      if (this.subs.has(k)) continue;
      this.subs.set(k, () => {}); // 先佔位，避免重複監聽
      const off = fs.onSnapshot(ref, {}, (s) => { apply(s); this.changed(); }, () => { this.subs.delete(k); }); // 隊伍剛好被刪除時會被拒絕，略過即可
      if (this.subs.has(k)) this.subs.set(k, off); else off();
    }
  }
  charOf(id) { return Object.values(this.chars).find((c) => this.index[charKey(c)]?.includes(id)); }
  foundIds() { return [...new Set(Object.values(this.chars).flatMap((c) => this.index[charKey(c)] || []))].filter((id) => !this.own[id] && !this.shared[id]); }

  read() {
    const d = { chars: { ...this.chars }, logs: {}, meso: {}, teams: {}, settings: { star: [...this.star] }, shared: [], found: [], access: {} };
    for (const [period, w] of Object.entries(this.weeks)) {
      for (const l of Object.values(w.logs || {})) d.logs[logId(l)] = l;
      for (const [char, n] of Object.entries(w.meso || {})) { const m = { char, period, n }; d.meso[mesoId(m)] = m; }
    }
    for (const [id, t] of Object.entries(this.own)) {
      d.teams[id] = { id, ...teamDoc(t) };
      const list = this.requests[id] || [];
      d.access[id] = { waiting: list.filter((r) => !t.viewers.includes(r.uid)), allowed: list.filter((r) => t.viewers.includes(r.uid)) };
    }
    d.shared = Object.entries(this.shared).filter(([id]) => !this.own[id]).map(([id, t]) => ({ id, ...teamDoc(t), ro: true }));
    d.found = this.foundIds().filter((id) => id in this.sent).map((id) => ({ id, char: this.charOf(id).name, sent: this.sent[id] }));
    return d;
  }
  async load() { return plain(this.read()); }
  onRemote(cb) { this.cbs.add(cb); return () => this.cbs.delete(cb); }

  // 送出一批修改。伺服器拒絕就丟出錯誤，畫面會自動回到原本的內容
  async commit(ops) {
    for (let i = 0; i < ops.length; i += 400) {
      const b = this.fs.writeBatch(this.db); ops.slice(i, i + 400).forEach((f) => f(b));
      let late = false;
      const done = b.commit().catch((e) => { if (late) this.onError(e); else throw e; });
      await Promise.race([done, new Promise((r) => { setTimeout(() => { late = true; r(); }, WAIT); })]);
    }
  }
  // 只寫入有變動的欄位，兩台裝置同時改不同東西時不會互相蓋掉。值是null代表刪除
  patch({ chars = {}, star, logs = {}, meso = {} }) {
    const { fs } = this, val = (v) => (v === null ? fs.deleteField() : plain(v)), ops = [], weeks = {};
    const main = { data: { chars: {} }, fields: [] };
    for (const [id, c] of Object.entries(chars)) { main.data.chars[id] = val(c); main.fields.push(new fs.FieldPath('chars', id)); }
    if (star) { main.data.star = [...star]; main.fields.push(new fs.FieldPath('star')); }
    if (main.fields.length) ops.push((b) => b.set(this.ref('users', this.uid), main.data, { mergeFields: main.fields }));
    const put = (period, kind, key, v) => { const w = weeks[period] ||= { data: { logs: {}, meso: {} }, fields: [] }; w.data[kind][key] = val(v); w.fields.push(new fs.FieldPath(kind, key)); };
    for (const [id, l] of Object.entries(logs)) { const [char, period, boss] = id.split('|'); put(period, 'logs', `${char}|${boss}`, l); }
    for (const [id, n] of Object.entries(meso)) { const [char, period] = id.split('|'); put(period, 'meso', char, n); }
    for (const [period, w] of Object.entries(weeks)) ops.push((b) => b.set(this.ref('users', this.uid, 'weeks', period), w.data, { mergeFields: w.fields }));
    return ops;
  }
  teamOps(t) {
    const old = this.own[t.id], keys = (x) => new Set((x?.members || []).map(charKey)), was = keys(old), now = keys(t), d = teamDoc(t);
    return [
      (b) => (old ? b.set(this.ref('teams', t.id), d, { mergeFields: Object.keys(d) }) : b.set(this.ref('teams', t.id), { ...d, owner: this.uid, viewers: [] })),
      ...[...now].filter((k) => !was.has(k)).map((k) => (b) => b.set(this.ref('charTeams', k, 'teams', t.id), { on: true })),
      ...[...was].filter((k) => !now.has(k)).map((k) => (b) => b.delete(this.ref('charTeams', k, 'teams', t.id))),
    ];
  }
  putChar(c) { return this.commit(this.patch({ chars: { [c.id]: c } })); }
  putChars(list) { return this.commit(this.patch({ chars: Object.fromEntries(list.map((c) => [c.id, c])) })); }
  async delChar(id) {
    const d = this.read(), mine = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.char === id).map(([k]) => [k, null]));
    await this.commit(this.patch({ chars: { [id]: null }, logs: mine(d.logs), meso: mine(d.meso) }));
  }
  async putLogs(list) { addLogs(this.read(), list); await this.commit(this.patch({ logs: Object.fromEntries(list.map((l) => [logId(l), l])) })); }
  delLogs(ids) { return this.commit(this.patch({ logs: Object.fromEntries(ids.map((i) => [i, null])) })); }
  putMeso(list) { return this.commit(this.patch({ meso: Object.fromEntries(list.map((m) => [mesoId(m), m.n])) })); }
  putSettings(s) { return this.commit(this.patch({ star: s.star })); }
  putTeam(t) { return this.commit(this.teamOps(t)); }
  delTeam(id) {
    const keys = new Set(this.own[id].members.map(charKey));
    return this.commit([...(this.requests[id] || []).map((r) => (b) => b.delete(this.ref('teams', id, 'requests', r.uid))), ...[...keys].map((k) => (b) => b.delete(this.ref('charTeams', k, 'teams', id))), (b) => b.delete(this.ref('teams', id))]);
  }

  // 申請查看（隊友）
  ask(id) { return this.commit([(b) => b.set(this.ref('teams', id, 'requests', this.uid), { name: (this.user.name || '').slice(0, 100), email: this.user.email, char: charKey(this.charOf(id)), at: Date.now() })]); }
  unask(id) { return this.commit([(b) => b.delete(this.ref('teams', id, 'requests', this.uid))]); }
  // 同意、拒絕或取消（隊長）
  allow(id, uid) { return this.commit([(b) => b.set(this.ref('teams', id), { viewers: this.fs.arrayUnion(uid) }, { merge: true })]); }
  deny(id, uid) { return this.commit([(b) => b.set(this.ref('teams', id), { viewers: this.fs.arrayRemove(uid) }, { merge: true }), (b) => b.delete(this.ref('teams', id, 'requests', uid))]); }

  // 把本機資料搬上來：雲端已有的不覆蓋；同一隻角色會合併成雲端那一隻
  async import(f) {
    const src = readFile(plain(f)), d = this.read(), all = Object.values(d.chars), ids = {}, chars = {}, logs = {}, meso = {};
    let order = Math.max(0, ...all.map((c) => c.order));
    for (const c of src.chars.sort((a, b) => a.order - b.order)) {
      const same = all.find((x) => x.id === c.id || sameChar(x, c)); ids[c.id] = same?.id || c.id;
      if (!same) chars[c.id] = { ...c, order: ++order };
    }
    const id = (x) => ids[x] || x;
    for (const l of src.logs) { const n = { ...l, char: id(l.char) }; if (!d.logs[logId(n)]) logs[logId(n)] = n; }
    for (const m of src.meso) { const k = mesoId({ ...m, char: id(m.char) }); if (!d.meso[k]) meso[k] = m.n; }
    addLogs({ ...d, chars: { ...d.chars, ...chars } }, Object.values(logs));
    const teams = src.teams.filter((t) => !d.teams[t.id]).map((t) => ({ ...t, members: t.members.map((m) => ({ ...m, id: id(m.id) })), items: t.items.map((i) => ({ ...i, order: i.order.map(id) })) }));
    await this.commit([...this.patch({ chars, logs, meso, star: [...new Set([...d.settings.star, ...src.star])] }), ...teams.flatMap((t) => this.teamOps(t))]);
  }
}
