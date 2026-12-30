// 角色查詢（只在本機使用；上線後由Cloudflare Worker提供）。
// 環境變數有NEXON_API_KEY就直接查Nexon，沒有就用MS已上線的查詢服務。
import net from 'node:net';
import { lookup, viaWorker, NAME_RE } from '#shared/lookup.js';

net.setDefaultAutoSelectFamilyAttemptTimeout(3000); // 預設每個位址只等250ms，網路稍慢就會ETIMEDOUT
const WORKER = process.env.LOOKUP_URL || 'https://tms-lookup.jerry900529.workers.dev';
const cache = new Map(), TTL = 6 * 3600e3; // 同一角色6小時內不重複查

async function find(q) {
  const k = q.ocid || q.name, hit = cache.get(k), key = process.env.NEXON_API_KEY;
  if (hit && Date.now() - hit.t < TTL) return hit.r;
  const r = key ? await lookup(q, key) : await viaWorker(q.name, WORKER);
  if (r.status === 200) cache.set(k, { t: Date.now(), r });
  return r;
}
export default defineEventHandler(async (event) => {
  const q = getQuery(event), name = String(q.name || '').trim(), id = String(q.ocid || '');
  const r = NAME_RE.test(name) ? await find({ name, ocid: /^[0-9a-f]{16,64}$/i.test(id) ? id : null }) : { status: 400, body: { error: 'bad_name' } };
  setResponseStatus(event, r.status);
  return r.body;
});
