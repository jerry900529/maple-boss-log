// 統計（純計算，不碰畫面）。only：只計算這些物品；不給就全部計算。
import { yearOf, isMonth, weeksOfYear } from './week.js';

export function summarize(logs, year, only = null) {
  const list = logs.filter((l) => yearOf(l.period) === String(year));
  const pick = (l) => l.drops.filter((d) => !only || only.has(d.n));
  const items = new Map(), bosses = new Map(), weeks = new Map(weeksOfYear(year).map((w) => [w, { kills: 0, drops: 0 }]));
  for (const l of list) {
    const got = pick(l), n = got.reduce((a, d) => a + d.q, 0);
    const k = `${l.boss}|${l.diff}`;
    const b = bosses.get(k) || bosses.set(k, { boss: l.boss, diff: l.diff, kills: 0, items: new Map() }).get(k);
    b.kills++;
    for (const d of got) {
      items.set(d.n, (items.get(d.n) || 0) + d.q);
      b.items.set(d.n, (b.items.get(d.n) || 0) + 1); // 掉落率算「有掉的場次」，不是數量
    }
    if (!isMonth(l.period)) { const w = weeks.get(l.period); w.kills++; w.drops += n; }
  }
  return { items: [...items].sort((a, b) => b[1] - a[1]), bosses: [...bosses.values()], weeks };
}

// 結晶石收入：每隻角色的總額與填寫週數（總額高的在前）、每週明細（新的在前）。沒填的週不算進平均。
export function summarizeMeso(list, year) {
  const chars = new Map(), weeks = new Map();
  let total = 0;
  for (const m of list) {
    if (yearOf(m.period) !== String(year)) continue;
    total += m.n;
    const c = chars.get(m.char) || chars.set(m.char, { char: m.char, sum: 0, weeks: 0 }).get(m.char);
    c.sum += m.n; c.weeks++;
    const w = weeks.get(m.period) || weeks.set(m.period, { sum: 0, by: {} }).get(m.period);
    w.sum += m.n; w.by[m.char] = m.n;
  }
  return { total, chars: [...chars.values()].sort((a, b) => b.sum - a.sum), weeks: [...weeks].sort((a, b) => b[0].localeCompare(a[0])) };
}
