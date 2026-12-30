// 輕量角色查詢：只取立繪、等級、職業，每次2次API呼叫（給ocid時只要1次）。
// 不依賴套件，之後可直接搬進Cloudflare Worker。
const BASE = 'https://open.api.nexon.com/maplestorytw/v1';
export const NAME_RE = /^[\p{L}\p{N}_ -]{1,20}$/u;

export const slim = (b, ocid) => ({
  ocid: ocid || null, name: b.character_name, world: b.world_name || '', job: b.character_class || '', level: Number(b.character_level) || 0, img: b.character_image || null,
});
async function nexon(key, path, params) {
  const r = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, { headers: { 'x-nxopen-api-key': key } });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('API error'), { code: v.error?.name, status: r.status });
  return v;
}
const fail = (e) => {
  if (['OPENAPI00007', 'OPENAPI00009'].includes(e.code) || e.status === 429) return { status: 429, body: { error: 'busy' } }; // 要先判斷，額度用完時HTTP狀態也可能是400
  if (['OPENAPI00003', 'OPENAPI00004'].includes(e.code) || e.status === 400 || e.status === 404) return { status: 404, body: { error: 'not_found' } };
  return { status: 502, body: { error: 'upstream' } };
};
export async function lookup({ name, ocid }, key) {
  try {
    const id = ocid || (await nexon(key, '/id', { character_name: name })).ocid;
    const date = new Date(Date.now() + 8 * 3600e3 - 864e5).toISOString().slice(0, 10); // 台北時間的昨天
    const b = await nexon(key, '/character/basic', { ocid: id, date });
    return b.character_name ? { status: 200, body: slim(b, id) } : { status: 404, body: { error: 'not_found' } };
  } catch (e) { return fail(e); }
}
// 本機沒有金鑰時，改用已上線的MS角色查詢服務（完整查詢，較慢，同名快取6小時）
export async function viaWorker(name, base, retry = 1) {
  try {
    const r = await fetch(`${base}?name=${encodeURIComponent(name)}`);
    if (r.status >= 500) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    if (!r.ok) return fail({ status: r.status });
    const b = (await r.json()).data?.basic;
    return b?.character_name ? { status: 200, body: slim(b) } : { status: 404, body: { error: 'not_found' } };
  } catch (e) { // 連線中斷或對方暫時出錯：重試一次，仍失敗就把原因印在伺服器畫面
    if (retry > 0) return viaWorker(name, base, retry - 1);
    console.error('角色查詢失敗：', e.message, e.cause?.code || '');
    return fail(e);
  }
}
