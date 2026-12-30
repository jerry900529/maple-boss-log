// 週期計算：一律用台北時間（UTC+8），每週四00:00換週、每月1日00:00換月。
// 週期代號：每週＝該週週四的日期（2026-12-31），每月＝年月（2027-01）。
const H8 = 8 * 3600e3, DAY = 864e5;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

export const today = (t = Date.now()) => iso(t + H8);
export const addDays = (d, n) => iso(Date.parse(d) + n * DAY);
export const weekOfDate = (d) => addDays(d, -((new Date(d).getUTCDay() + 3) % 7));
export const thisWeek = (t = Date.now()) => weekOfDate(today(t));
export const thisMonth = (t = Date.now()) => today(t).slice(0, 7);
export const weekEnd = (w) => addDays(w, 6);
export const isMonth = (p) => p.length === 7;
// 跨年的那一週算在「有1/1的那一年」：2026-12-31這週屬於2027，所以2027剛好52週
export const yearOf = (p) => (isMonth(p) ? p : weekEnd(p)).slice(0, 4);
// 一週可能跨兩個月，每月王要分開記
export const monthsOf = (w) => [...new Set([w.slice(0, 7), weekEnd(w).slice(0, 7)])];
export function weeksOfYear(y) {
  const out = [];
  for (let w = weekOfDate(`${y}-01-01`); yearOf(w) === String(y); w = addDays(w, 7)) out.push(w);
  return out;
}
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
export const label = (p) => (isMonth(p) ? `${p.slice(0, 4)}年${+p.slice(5)}月` : `${p.slice(0, 4)}/${md(p)}～${md(weekEnd(p))}`);
