import test from 'node:test';
import assert from 'node:assert/strict';
import { CloudStore } from '../shared/cloud.js';
import { LocalStore } from '../shared/store.js';
import { addMember, addItem } from '../shared/team.js';
import { fakeFirestore } from './fake-firestore.js';

const C = (id, name = id) => ({ id, name, world: '愛麗西亞', job: '', level: 1, img: null, ocid: null, order: 1, archived: false, plan: { lotus: 'hard' } });
const L = (char, period, boss, drops = []) => ({ char, period, boss, diff: 'hard', drops, at: 1 });
const open = async (fs, uid) => { const s = new CloudStore(fs, {}, { uid, name: uid, email: `${uid}@x.tw` }); await s.start(); return s; };
const tick = () => new Promise((r) => { setTimeout(r, 5); });

test('雲端：讀寫、清空、刪角色，兩台裝置同步', async () => {
  const fs = fakeFirestore(), a = await open(fs, 'u1'), b = await open(fs, 'u1'), other = await open(fs, 'u2');
  await a.putChars([C('a'), C('b')]); await a.putLogs([L('a', '2026-12-31', 'lotus'), L('b', '2026-12-31', 'lotus'), L('a', '2027-01', 'black-mage')]);
  await a.putMeso([{ char: 'a', period: '2026-12-31', n: 5 }]); await a.putSettings({ star: ['X'] }); await tick();
  let d = await b.load(); assert.deepEqual([Object.keys(d.logs).length, d.meso['a|2026-12-31'].n, d.settings.star], [3, 5, ['X']]);
  await b.putChar({ ...C('a'), plan: { will: 'hard' } }); await tick(); assert.deepEqual((await a.load()).chars.a.plan, { will: 'hard' }); // 整個換掉，不是合併
  await b.putMeso([{ char: 'a', period: '2026-12-31', n: null }]); await b.delLogs(['a|2027-01|black-mage']); await a.delChar('b'); await tick();
  d = await a.load(); assert.deepEqual([Object.keys(d.chars), Object.keys(d.logs), d.meso], [['a'], ['a|2026-12-31|lotus'], {}]);
  assert.deepEqual((await other.load()).chars, {});
  await assert.rejects(a.putLogs(Array.from({ length: 13 }, (_, i) => L('a', '2027-01-07', `b${i}`))), /12隻/);
  fs.failNext(Object.assign(new Error('x'), { code: 'permission-denied' })); await assert.rejects(a.putChar(C('z')));
});
test('雲端：隊友申請、同意、只能看、取消；陌生人看不到', async () => {
  const fs = fakeFirestore(), boss = await open(fs, 'boss'), mate = await open(fs, 'mate'), no = await open(fs, 'no');
  let t = addItem(addMember(addMember({ id: 't', name: '隊', order: 1, members: [], items: [] }, C('x', '隊長')), C('m', '隊友')), 'i', '箱'); await boss.putTeam(t);
  await mate.putChar(C('mine', '隊友')); await no.putChar(C('n', '路人')); await tick(); await tick();
  assert.deepEqual((await mate.load()).found, [{ id: 't', char: '隊友', sent: false }]); assert.deepEqual((await no.load()).found, []);
  await mate.ask('t'); await tick(); assert.equal((await mate.load()).found[0].sent, true); assert.deepEqual((await mate.load()).shared, []);
  let d = await boss.load(); assert.deepEqual([d.access.t.waiting[0].email, d.access.t.allowed.length], ['mate@x.tw', 0]);
  await boss.allow('t', 'mate'); await tick(); d = await mate.load(); assert.deepEqual([d.shared[0].ro, d.shared[0].items[0].n, d.found, d.teams], [true, '箱', [], {}]); assert.ok(!('viewers' in d.shared[0]));
  t = { ...t, name: '新名' }; await boss.putTeam(t); await tick(); assert.equal((await mate.load()).shared[0].name, '新名'); assert.equal((await boss.load()).access.t.allowed.length, 1); // 修改隊伍不會影響名單
  await boss.deny('t', 'mate'); await tick(); await tick(); d = await mate.load(); assert.deepEqual([d.shared, d.found[0].sent], [[], false]);
  await mate.ask('t'); await tick(); await boss.delTeam('t'); await tick(); assert.deepEqual([...fs.docs.keys()].filter((k) => /teams/i.test(k)), []); assert.deepEqual((await mate.load()).found, []);
});
test('雲端：搬入本機資料，同角色合併、已有的不覆蓋、可重複執行', async () => {
  const m = new Map(), local = new LocalStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
  await local.putChars([C('l1', '甲'), C('l2', '乙')]); await local.putLogs([L('l1', '2026-12-31', 'lotus', [{ n: '舊', q: 1 }]), L('l1', '2027-01-07', 'lotus'), L('l2', '2026-12-31', 'will')]); await local.putMeso([{ char: 'l1', period: '2026-12-31', n: 7 }]);
  await local.putTeam(addItem(addMember({ id: 't', name: '隊', order: 1, members: [], items: [] }, C('l1', '甲')), 'i', '箱'));
  const s = await open(fakeFirestore(), 'u'); await s.putChar(C('c1', '甲')); await s.putLogs([L('c1', '2026-12-31', 'lotus', [{ n: '新', q: 1 }])]);
  for (let i = 0; i < 2; i++) { await s.import(await local.export()); await tick(); }
  const d = await s.load(); assert.deepEqual(Object.keys(d.chars).sort(), ['c1', 'l2']); assert.equal(Object.keys(d.logs).length, 3); assert.equal(d.logs['c1|2026-12-31|lotus'].drops[0].n, '新');
  assert.deepEqual([d.meso['c1|2026-12-31'].n, d.teams.t.members[0].id, d.teams.t.items[0].order], [7, 'c1', ['c1']]);
  local.retire(); assert.deepEqual((await local.load()).chars, {}); assert.ok(m.get('maple-boss-log:v1:moved').includes('甲'));
});
test('雲端：離線時登入會回報連不上，不會當成空資料', async () => {
  const fs = fakeFirestore(); fs.goOffline(); const s = new CloudStore(fs, {}, { uid: 'u' }, () => {}, 30);
  await assert.rejects(s.start(), { code: 'unavailable' }); assert.ok(!s.ready);
});
