// Google登入。沒登入時資料存在瀏覽器；登入後改用雲端。
import { ref } from 'vue';
import { firebaseConfig } from '#shared/firebase-config.js';
import { CloudStore } from '#shared/cloud.js';
import { LocalStore } from '#shared/store.js';

const FLAG = 'maple-boss-log:signed-in', SKIP = 'maple-boss-log:skip-move';
const account = ref(null); // {uid,name,email}
const state = ref('local'); // local＝未登入，wait＝連線中，cloud＝已登入，error＝連不上雲端
const pending = ref(0); // 這個瀏覽器還沒搬上雲端的角色數
let fb, cloud;

const ERR = {
  'auth/operation-not-allowed': 'Firebase還沒啟用Google登入', 'auth/unauthorized-domain': '這個網址還沒加入Firebase的已授權網域',
  'auth/popup-blocked': '登入視窗被瀏覽器擋住了，請允許彈出式視窗', 'auth/network-request-failed': '連不上網路，請稍後再試', 'permission-denied': '雲端拒絕存取，請確認資料庫規則已更新', unavailable: '連不上雲端，請稍後再試',
};
const explain = (e) => (/referer/i.test(`${e?.code}${e?.message}`) ? '金鑰的網域限制擋住了這個網址' : ERR[e?.code] || e?.message || '發生錯誤');
const local = new LocalStore();
const countLocal = async () => { const d = await local.load(); pending.value = localStorage.getItem(SKIP) === account.value?.uid ? 0 : Object.keys(d.chars).length || Object.keys(d.teams).length; };

export function useAccount() {
  const { useStore, toast, save } = useBook();

  async function enter(user) {
    cloud?.stop(); cloud = null;
    if (!user) { localStorage.removeItem(FLAG); account.value = null; state.value = 'local'; pending.value = 0; return useStore(local); }
    state.value = 'wait'; useStore(null);
    account.value = { uid: user.uid, name: user.displayName || user.email, email: user.email };
    const c = cloud = new CloudStore(fb.fs, fb.db, account.value, (e) => { console.error(e); if (c === cloud) toast(`雲端同步失敗：${explain(e)}`); });
    try { await c.start(); } catch { if (c === cloud) { c.stop(); state.value = 'error'; } return; }
    if (c !== cloud) return; // 等待時已登出或換帳號
    localStorage.setItem(FLAG, '1'); await useStore(c); state.value = 'cloud'; await countLocal();
  }
  async function init() {
    const back = localStorage.getItem(FLAG);
    if (back) state.value = 'wait'; else useStore(local); // 上次有登入就等雲端，避免先閃過本機資料
    try {
      const [app, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
      const a = app.initializeApp(firebaseConfig, 'boss-log'); // 另取名稱，才不會和同網域的MS撿寶頁共用登入狀態
      fb = { auth, fs, a: auth.getAuth(a), db: fs.initializeFirestore(a, { ignoreUndefinedProperties: true }) };
      let first = true;
      auth.onAuthStateChanged(fb.a, (u) => { if (first && !u && !back) { first = false; return; } first = false; enter(u); });
    } catch (e) { console.error(e); if (back) state.value = 'error'; }
  }
  async function login() {
    if (!fb) return toast('登入功能還在載入，請稍後再按一次');
    const p = new fb.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await fb.auth.signInWithPopup(fb.a, p); } catch (e) { if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) { console.error(e); toast(`登入失敗：${explain(e)}`); } }
  }
  const logout = () => fb.auth.signOut(fb.a);
  async function move() { const f = await local.export(); if (await save((s) => s.import(f))) { local.retire(); pending.value = 0; toast('已搬到雲端'); } }
  function skip() { localStorage.setItem(SKIP, account.value.uid); pending.value = 0; }
  return { account, state, pending, init, login, logout, move, skip };
}
