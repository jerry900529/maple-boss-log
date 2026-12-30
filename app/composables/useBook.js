// 全站共用的資料與操作。畫面只透過這裡讀寫，store可能是瀏覽器或雲端，由useAccount決定。
import { reactive, ref, computed } from 'vue';
import { BOSSES, BOSS, DIFF } from '#shared/bosses.js';
import { isMonth, thisWeek } from '#shared/week.js';
import { logId, mesoId, weekKills, WEEK_MAX } from '#shared/store.js';
import { slim } from '#shared/lookup.js';

const empty = () => ({ chars: {}, logs: {}, meso: {}, teams: {}, settings: { star: [] } });
let store = null, off = null;
const db = ref(empty());
const ready = ref(false);
const ui = reactive({ week: thisWeek(), char: '', boss: '', q: '', drop: false, year: null, team: '', only: null, limit: 300, dlg: null });
const toastMsg = ref(null);
let timer;

function toast(text, undo = null) {
  clearTimeout(timer);
  toastMsg.value = { text, undo };
  timer = setTimeout(() => { toastMsg.value = null; }, undo ? 8000 : 4000);
}
async function refresh() { const s = store, d = await s?.load(); if (d && s === store) { db.value = d; ready.value = true; } }
// 換資料來源（登入、登出）。先清掉畫面與可復原的動作，避免把前一個帳號的資料寫進來
async function useStore(s) {
  off?.(); store = s; ready.value = false; db.value = empty(); toastMsg.value = null; Object.assign(ui, { dlg: null, team: '', char: '', boss: '', only: null });
  off = s?.onRemote(refresh); await refresh();
}
async function save(fn) {
  try { await fn(store); await refresh(); return true; } catch (e) {
    toast(e?.name === 'QuotaExceededError' ? '瀏覽器空間不足，沒有存成功' : `沒有存成功：${e?.code === 'permission-denied' ? '雲端拒絕存取' : e.message}`);
    return false;
  }
}
const allChars = computed(() => Object.values(db.value.chars).sort((a, b) => a.order - b.order));
const allLogs = computed(() => Object.values(db.value.logs));
const allMeso = computed(() => Object.values(db.value.meso));
const getMeso = (char, period) => db.value.meso[mesoId({ char, period })];
const allTeams = computed(() => Object.values(db.value.teams).sort((a, b) => a.order - b.order));
const viewTeams = computed(() => [...allTeams.value, ...(db.value.shared || [])]); // 自己的＋別人同意我看的（ro）
const waiting = computed(() => Object.values(db.value.access || {}).reduce((n, a) => n + a.waiting.length, 0));
const memberInfo = (m) => { const c = db.value.chars[m.id]; return c ? { ...m, name: c.name, job: c.job, level: c.level, img: c.img } : m; }; // 自己的角色用最新資料
// 存隊伍；有給訊息就顯示，有給before就可以復原
async function saveTeam(t, msg, before) { if (await save((s) => s.putTeam({ ...t, members: t.members.map(memberInfo) })) && msg) toast(msg, before && (() => save((s) => s.putTeam(before)))); }
const getLog = (char, period, boss) => db.value.logs[logId({ char, period, boss })];
const newLog = (char, period, boss, diff) => ({ char, period, boss, diff, drops: [], at: Date.now() });
const isFull = (char, period) => !isMonth(period) && weekKills(db.value.logs, char, period) >= WEEK_MAX; // 這週已打滿12隻
// 某週期要顯示的王：有角色排定，或該週期已經有紀錄
const rowsOf = (reset, period, chars) => BOSSES.filter((b) => b.reset === reset && chars.some((c) => c.plan[b.id] || getLog(c.id, period, b.id)));

function editLog(char, period, boss) {
  if (!getLog(char, period, boss) && isFull(char, period)) { ui.dlg = null; return toast(`${db.value.chars[char].name}這週已打滿${WEEK_MAX}隻，要先取消其中一隻`); }
  ui.dlg = { type: 'edit', char, period, boss };
}
const ERR = { 400: '名稱格式不正確', 404: '找不到這個角色，名稱必須完全相同（含大小寫）', 429: '目前查詢人數太多，請過1分鐘再試' };
async function findChar(name, ocid) {
  const { app, public: pub } = useRuntimeConfig();
  let r;
  try { r = await fetch(`${pub.lookupUrl || `${app.baseURL}api/lookup`}?${new URLSearchParams({ name, ...(ocid && { ocid }) })}`); } catch { throw new Error('連不上查詢服務，請稍後再試'); }
  if (!r.ok) throw new Error(ERR[r.status] || '查詢失敗，請稍後再試');
  const v = await r.json();
  return v.data?.basic ? slim(v.data.basic) : v; // 線上查詢服務回傳完整資料，只取需要的
}
export const uid = () => crypto.randomUUID();
export const useBook = () => ({
  db, ready, ui, toastMsg, toast, useStore, save, viewTeams, waiting, allChars, allLogs, allMeso, getMeso, allTeams, memberInfo, saveTeam, getLog, newLog, isFull, rowsOf, editLog, findChar,
  BOSSES, BOSS, DIFF, WEEK_MAX, logId, weekKills,
  bossName: (id) => BOSS[id]?.name || id,
  weeklyCount: (plan) => Object.keys(plan).filter((b) => BOSS[b]?.reset === 'w').length,
  dropText: (l) => l.drops.map((d) => d.n + (d.q > 1 ? `×${d.q}` : '')).join('、'),
});
