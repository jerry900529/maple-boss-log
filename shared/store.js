// 資料存取層（沒登入時用）：存在瀏覽器的localStorage。登入後改用方法相同的cloud.js。
// chars[id] = {id,name,world,job,level,img,ocid,order,archived,plan:{王id:難度}}
// logs[角色|週期|王] = {char,period,boss,diff,drops:[{n:名稱,q:數量}],at}
// teams[id] = 撿寶隊伍，格式見team.js。成員是加入當時的角色資料，不會出現在chars
// meso[角色|週期] = {char,period,n:萬}　自己輸入的每週結晶石收入
//   用「角色＋週期＋王」當編號，同一隻王同一週不會重複記錄。
import { weekOfDate, isMonth } from './week.js';
import { MESO_MAX } from './meso.js';

const KEY = 'maple-boss-log:v1';
const empty = () => ({ chars: {}, logs: {}, meso: {}, teams: {}, settings: { star: [] } });
export const WEEK_MAX = 12; // 每隻角色每週最多打12隻每週王（每月王不算）
export const weekKills = (logs, char, period) => Object.values(logs).filter((l) => l.char === char && l.period === period).length;
// 加入紀錄；新增後超過上限就整批不存。只檢查新增的，修改舊紀錄不受影響
export function addLogs(d, list) {
  const added = list.filter((l) => !d.logs[logId(l)] && !isMonth(l.period));
  list.forEach((l) => { d.logs[logId(l)] = l; });
  for (const l of added) if (weekKills(d.logs, l.char, l.period) > WEEK_MAX) throw new Error(`${d.chars[l.char]?.name || '角色'}在${l.period}這週超過${WEEK_MAX}隻王的上限`);
}
export const logId = (l) => `${l.char}|${l.period}|${l.boss}`;
export const mesoId = (m) => `${m.char}|${m.period}`;

const str = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n;
// 每月是有效的年月；每週必須剛好是週四
const okPeriod = (p) => typeof p === 'string' && (/^\d{4}-(0[1-9]|1[0-2])$/.test(p) || (/^\d{4}-\d{2}-\d{2}$/.test(p) && !Number.isNaN(Date.parse(p)) && weekOfDate(p) === p));
const okImg = (v) => v == null || (typeof v === 'string' && /^https:\/\/open\.api\.nexon\.com\//.test(v));
const okChar = (c) => c && str(c.id, 60) && !c.id.includes('|') && str(c.name, 40) && okImg(c.img) && c.plan && typeof c.plan === 'object';
const okLog = (l) => l && str(l.char, 60) && str(l.boss, 60) && str(l.diff, 20) && okPeriod(l.period)
  && Array.isArray(l.drops) && l.drops.every((d) => d && str(d.n, 60) && Number.isInteger(d.q) && d.q > 0 && d.q <= 999);
const okMeso = (m) => m && str(m.char, 60) && okPeriod(m.period) && !isMonth(m.period) && Number.isInteger(m.n) && m.n >= 0 && m.n <= MESO_MAX;
const okTeam = (t) => t && str(t.id, 60) && str(t.name, 30) && Array.isArray(t.members) && t.members.every((m) => m && str(m.id, 60) && str(m.name, 40) && okImg(m.img))
  && Array.isArray(t.items) && t.items.every((i) => i && str(i.id, 60) && str(i.n, 60) && Array.isArray(i.order) && i.order.every((o) => t.members.some((m) => m.id === o)) && Number.isInteger(i.next) && i.next >= 0 && i.next < Math.max(1, i.order.length));

// 檢查匯出檔的內容，格式不對就整份拒絕
export function readFile(f) {
  if (f?.app !== 'maple-boss-log' || f.v !== 1 || !f.chars || !f.logs) throw new Error('這不是本網站匯出的檔案');
  const [chars, logs, meso, teams] = [f.chars, f.logs, f.meso, f.teams].map((x) => Object.values(x || {}));
  if (!chars.every(okChar) || !logs.every(okLog) || !meso.every(okMeso) || !teams.every(okTeam)) throw new Error('檔案內容有誤，沒有匯入任何資料');
  return { chars, logs, meso, teams, star: (f.settings?.star || []).filter((n) => str(n, 60)) };
}

export class LocalStore {
  constructor(storage = globalThis.localStorage) { this.s = storage; }

  read() {
    const raw = this.s.getItem(KEY);
    if (!raw) return empty();
    try {
      const d = JSON.parse(raw);
      return { chars: d.chars || {}, logs: d.logs || {}, meso: d.meso || {}, teams: d.teams || {}, settings: { star: [], ...d.settings } };
    } catch { // 內容壞掉時先另存一份，不直接覆蓋
      this.s.setItem(`${KEY}:broken`, raw);
      return empty();
    }
  }
  // 每次都先讀最新內容再寫，開兩個分頁時才不會互相蓋掉
  edit(fn) { const d = this.read(); fn(d); this.s.setItem(KEY, JSON.stringify(d)); }

  async load() { return this.read(); }
  async putChar(c) { this.edit((d) => { d.chars[c.id] = c; }); }
  async putChars(list) { this.edit((d) => list.forEach((c) => { d.chars[c.id] = c; })); }
  async delChar(id) { this.edit((d) => { delete d.chars[id]; for (const k in d.logs) if (d.logs[k].char === id) delete d.logs[k]; for (const k in d.meso) if (d.meso[k].char === id) delete d.meso[k]; }); }
  async putLogs(list) { this.edit((d) => addLogs(d, list)); }
  async delLogs(ids) { this.edit((d) => ids.forEach((i) => { delete d.logs[i]; })); }
  // n是null就清掉，變回「未填」
  async putMeso(list) { this.edit((d) => list.forEach((m) => { if (m.n === null) delete d.meso[mesoId(m)]; else d.meso[mesoId(m)] = m; })); }
  async putTeam(t) { this.edit((d) => { d.teams[t.id] = t; }); }
  async delTeam(id) { this.edit((d) => { delete d.teams[id]; }); }
  async putSettings(s) { this.edit((d) => { d.settings = s; }); }

  // 登入後把本機資料搬到雲端時使用
  async export() { return { app: 'maple-boss-log', v: 1, ...this.read() }; }
  // 合併匯入：相同編號以匯入檔為準，其他保留。格式不對就整份拒絕，不會只匯入一半。
  async import(f) {
    const { chars, logs, meso, teams, star } = readFile(f);
    this.edit((d) => {
      chars.forEach((c) => { d.chars[c.id] = c; }); addLogs(d, logs); meso.forEach((m) => { d.meso[mesoId(m)] = m; }); teams.forEach((t) => { d.teams[t.id] = t; });
      d.settings.star = [...new Set([...d.settings.star, ...star])];
    });
    return { chars: chars.length, logs: logs.length };
  }
  // 搬到雲端後把本機資料改名保留，不刪除
  retire() { this.s.setItem(`${KEY}:moved`, this.s.getItem(KEY)); this.s.removeItem(KEY); }
  onRemote(cb) { // 其他分頁改了資料就通知；回傳取消函式
    const f = (e) => { if (e.key === KEY) cb(); };
    globalThis.addEventListener?.('storage', f); return () => globalThis.removeEventListener?.('storage', f);
  }
}
