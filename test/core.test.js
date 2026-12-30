import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../shared/week.js';
import { itemNames } from '../shared/icons.js';
import fs from 'node:fs';
import { LocalStore, logId } from '../shared/store.js';
import { summarize, summarizeMeso } from '../shared/stats.js';
import * as T from '../shared/team.js';
import { parseMeso, mesoText } from '../shared/meso.js';
import { BOSSES, DIFF } from '../shared/bosses.js';
import { lookup, viaWorker, NAME_RE } from '../shared/lookup.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const L = (char, period, boss, drops = [], diff = 'hard') => ({ char, period, boss, diff, drops: drops.map((n) => ({ n, q: 1 })), at: 1 });
const C = (id) => ({ id, name: id, world: '', job: '', level: 1, img: null, order: 1, archived: false, plan: {} });

test('台北時間週四00:00整換週', () => {
  assert.equal(W.thisWeek(Date.parse('2026-12-30T23:59:59+08:00')), '2026-12-24');
  assert.equal(W.thisWeek(Date.parse('2026-12-31T00:00:00+08:00')), '2026-12-31');
  assert.equal(W.thisMonth(Date.parse('2027-01-01T00:00:00+08:00')), '2027-01');
});
test('2027年是52週，跨年週歸屬正確', () => {
  const w = W.weeksOfYear(2027);
  assert.deepEqual([w.length, w[0], w.at(-1)], [52, '2026-12-31', '2027-12-23']);
  assert.equal(W.yearOf('2026-12-24'), '2026'); assert.equal(W.yearOf('2027-12-30'), '2028');
  assert.deepEqual(W.monthsOf('2026-12-31'), ['2026-12', '2027-01']); assert.deepEqual(W.monthsOf('2027-01-07'), ['2027-01']);
});
test('任一天都落在自己的那一週', () => {
  for (let d = '2026-12-01'; d < '2028-02-01'; d = W.addDays(d, 1)) { const w = W.weekOfDate(d); assert.equal(new Date(w).getUTCDay(), 4); assert.ok(w <= d && d <= W.weekEnd(w)); }
});
test('同角色同週同王只會有一筆；刪角色連同紀錄', async () => {
  const s = new LocalStore(mem()); await s.putChars([C('a'), C('b')]);
  await s.putLogs([L('a', '2026-12-31', 'lotus'), L('b', '2026-12-31', 'lotus')]); await s.putLogs([L('a', '2026-12-31', 'lotus', ['X'])]);
  let d = await s.load(); assert.equal(Object.keys(d.logs).length, 2); assert.equal(d.logs['a|2026-12-31|lotus'].drops.length, 1);
  await s.delChar('a'); d = await s.load(); assert.deepEqual(Object.keys(d.logs), ['b|2026-12-31|lotus']);
});
test('匯出後匯入內容相同；錯誤檔案整份拒絕', async () => {
  const a = new LocalStore(mem()), b = new LocalStore(mem()); await a.putChar(C('a')); await a.putLogs([L('a', '2027-01', 'black-mage', ['創世胸章'])]);
  const f = JSON.parse(JSON.stringify(await a.export())); await b.import(f); assert.deepEqual(await b.load(), await a.load());
  const n = new LocalStore(mem()); await assert.rejects(n.import({ foo: 1 }));
  f.chars.a.img = 'javascript:alert(1)'; await assert.rejects(n.import(f)); assert.deepEqual((await n.load()).chars, {});
  f.chars.a.img = null; f.logs.x = L('a', '2027-01-08', 'lotus'); await assert.rejects(n.import(f)); // 不是週四
});
test('資料損壞時保留原始內容', async () => {
  const m = mem(); m.setItem('maple-boss-log:v1', '{壞掉'); assert.deepEqual((await new LocalStore(m).load()).logs, {}); assert.equal(m.getItem('maple-boss-log:v1:broken'), '{壞掉');
});
test('統計：掉落率、重點物品、年份', () => {
  const logs = [L('a', '2026-12-31', 'lotus', ['箱', '口紅']), L('a', '2027-01-07', 'lotus', ['箱']), L('a', '2027-01-21', 'lotus', []), L('a', '2027-01', 'black-mage', ['箱']), L('a', '2026-12-24', 'lotus', ['口紅'])];
  const s = summarize(logs, 2027); assert.deepEqual([s.bosses.reduce((a, b) => a + b.kills, 0), s.items, s.weeks.get('2026-12-31'), s.weeks.get('2027-01-21')], [4, [['箱', 3], ['口紅', 1]], { kills: 1, drops: 2 }, { kills: 1, drops: 0 }]);
  const k = summarize(logs, 2027, new Set(['口紅'])); assert.deepEqual([k.items, k.weeks.get('2027-01-07')], [[['口紅', 1]], { kills: 1, drops: 0 }]);
  assert.equal(k.bosses.find((b) => b.boss === 'lotus').items.get('口紅'), 1);
});
test('王清單完整且編號不重複', () => {
  assert.equal(new Set(BOSSES.map((b) => b.id)).size, BOSSES.length); assert.deepEqual(BOSSES.filter((b) => b.reset === 'm').map((b) => b.name), ['黑魔法師']);
  for (const b of BOSSES) { assert.ok(!b.id.includes('|')); for (const [d, l] of Object.entries(b.diffs)) { assert.ok(DIFF[d]); assert.equal(new Set(l).size, l.length); } }
});
test('輕量查詢：2次呼叫；有ocid只要1次；錯誤對應', async (t) => {
  const calls = []; let bad = null;
  t.mock.method(globalThis, 'fetch', async (u) => { calls.push(String(u)); if (bad) return Response.json({ error: { name: bad } }, { status: 400 }); return Response.json(String(u).includes('/id?') ? { ocid: 'abc' } : { character_name: '甲', character_level: '290' }); });
  const r = await lookup({ name: '甲' }, 'k'); assert.deepEqual([r.status, r.body.ocid, r.body.level, calls.length], [200, 'abc', 290, 2]);
  await lookup({ name: '甲', ocid: 'abc' }, 'k'); assert.equal(calls.length, 3);
  bad = 'OPENAPI00004'; assert.equal((await lookup({ name: '乙' }, 'k')).status, 404); bad = 'OPENAPI00007'; assert.equal((await lookup({ name: '乙' }, 'k')).status, 429);
  assert.ok(NAME_RE.test('9aYuminG') && !NAME_RE.test('<b>'));
});
test('查詢服務暫時出錯會重試一次', async (t) => {
  let n = 0; t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async () => (++n === 1 ? new Response('x', { status: 502 }) : Response.json({ data: { basic: { character_name: '甲' } } })));
  assert.equal((await viaWorker('甲', 'http://x')).status, 200);
  n = -9; assert.equal((await viaWorker('甲', 'http://x', 0)).status, 200);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('斷線'); }); assert.equal((await viaWorker('甲', 'http://x')).status, 502);
});
test('每週最多12隻：第13隻整批不存，改舊紀錄與每月王不受影響', async () => {
  const s = new LocalStore(mem()), w = BOSSES.filter((b) => b.reset === 'w').map((b) => b.id); await s.putChars([C('a'), C('b')]);
  await s.putLogs(w.slice(0, 11).map((b) => L('a', '2026-12-31', b)));
  await assert.rejects(s.putLogs(w.slice(11, 13).map((b) => L('a', '2026-12-31', b))), /12隻/); assert.equal(Object.keys((await s.load()).logs).length, 11);
  await s.putLogs([L('a', '2026-12-31', w[11])]); await assert.rejects(s.putLogs([L('a', '2026-12-31', w[12])]));
  await s.putLogs([L('a', '2026-12-31', w[0], ['X']), L('a', '2027-01', 'black-mage'), L('b', '2026-12-31', w[12]), L('a', '2027-01-07', w[12])]);
  const f = await s.export(); f.logs = { x: L('a', '2026-12-31', w[13]) }; await assert.rejects(s.import(f), /12隻/);
});
test('每隻王和每種預設掉落物都有圖檔', () => {
  const dir = (d) => new URL(`../public/img/${d}/`, import.meta.url);
  if (!fs.existsSync(dir('boss'))) return; // 上線時可能拿掉圖片
  for (const b of BOSSES) { assert.ok(fs.existsSync(new URL(`${b.id}.png`, dir('boss'))), b.name); for (const n of Object.values(b.diffs).flat()) assert.ok(itemNames.includes(n), n); }
  assert.ok(fs.readdirSync(dir('item')).length >= 70);
});
test('結晶石：輸入解析、空白與0不同', () => {
  assert.deepEqual(['12.5', '１２．５億', '1,234', '0', '', ' ', 'abc', '-1', '1.2.3', '9999999'].map(parseMeso), [125000, 125000, 12340000, 0, null, null, undefined, undefined, undefined, undefined]);
  assert.equal(mesoText(125000), '12.5'); assert.equal(mesoText(parseMeso('0.1') + parseMeso('0.2')), '0.3');
});
test('結晶石：儲存、清空、刪角色、匯出匯入、統計', async () => {
  const s = new LocalStore(mem()), M = (char, period, n) => ({ char, period, n }); await s.putChars([C('a'), C('b')]);
  await s.putMeso([M('a', '2026-12-31', 10000), M('a', '2027-01-07', 30000), M('b', '2027-01-07', 50000), M('a', '2026-12-24', 70000), M('b', '2027-01-14', 1)]);
  await s.putMeso([M('b', '2027-01-14', null)]); const d = await s.load(); assert.equal(Object.keys(d.meso).length, 4);
  const r = summarizeMeso(Object.values(d.meso), 2027); assert.equal(r.total, 90000);
  assert.deepEqual(r.chars, [{ char: 'b', sum: 50000, weeks: 1 }, { char: 'a', sum: 40000, weeks: 2 }]); assert.deepEqual(r.weeks.map((w) => [w[0], w[1].sum]), [['2027-01-07', 80000], ['2026-12-31', 10000]]);
  const f = JSON.parse(JSON.stringify(await s.export())), n = new LocalStore(mem()); await n.import(f); assert.deepEqual(await n.load(), d);
  f.meso.x = M('a', '2027-01', 5); await assert.rejects(n.import(f)); delete f.meso; await n.import(f); // 舊檔沒有這欄也能匯入
  await s.delChar('a'); assert.deepEqual(Object.keys((await s.load()).meso), ['b|2027-01-07']);
});
test('撿寶：輪替、指定、調整順序與名單後仍指向同一人', () => {
  const m = (id) => ({ id, name: id, world: 'w', ocid: null }); let t = { id: 't', name: 't', order: 1, members: [], items: [] };
  for (const x of ['a', 'b', 'c']) t = T.addMember(t, m(x)); t = T.addItem(t, 'i', '箱'); const now = () => T.turn(t.items[0]);
  assert.equal(T.addMember(t, { ...m('z'), name: 'a' }), t); assert.equal(T.addItem(t, 'j', '箱'), t); // 不重複
  assert.equal(now(), 'a'); t = T.picked(t, 'i'); assert.equal(now(), 'b'); const old = t;
  t = T.pointTo(T.setOrder(t, 'i', ['a', 'c', 'b']), 'i', 'b'); assert.deepEqual([t.items[0].order, now()], [['a', 'c', 'b'], 'b']); assert.deepEqual(old.items[0].order, ['a', 'b', 'c']);
  t = T.picked(t, 'i'); assert.equal(now(), 'a'); t = T.pointTo(t, 'i', 'c'); assert.equal(now(), 'c');
  const so = T.setOrder(t, 'i', ['b', 'c', 'a']).items[0]; assert.deepEqual([so.order, T.turn(so)], [['b', 'c', 'a'], 'b']); assert.deepEqual(T.setOrder(t, 'i', ['b', 'b', 'a']), t); // 名單不同就不改
  t = T.removeMember(t, 'c'); assert.deepEqual([t.items[0].order, now()], [['a', 'b'], 'b']); // 移除輪到的人，換後面那位
  t = T.toggle(t, 'i', 'b'); assert.equal(now(), 'a'); t = T.toggle(t, 'i', 'a'); assert.equal(now(), null); assert.equal(T.turn(T.picked(t, 'i').items[0]), null);
  t = T.addMember(t, m('d')); assert.equal(now(), 'd');
});
test('撿寶：儲存、匯出匯入、壞資料拒絕', async () => {
  const s = new LocalStore(mem()), t = { id: 't', name: '隊', order: 1, members: [{ id: 'a', name: '甲', img: null }], items: [{ id: 'i', n: '箱', order: ['a'], next: 0 }] };
  await s.putTeam(t); const f = JSON.parse(JSON.stringify(await s.export())), n = new LocalStore(mem()); await n.import(f); assert.deepEqual((await n.load()).teams.t, t);
  f.teams.t.items[0].next = 5; await assert.rejects(n.import(f)); f.teams.t.items[0].next = 0; f.teams.t.members[0].img = 'http://x/'; await assert.rejects(n.import(f));
  await s.delTeam('t'); assert.deepEqual((await s.load()).teams, {});
});
