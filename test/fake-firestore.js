// 測試用的假Firestore，只實作cloud.js用到的部分。不檢查安全規則。
export function fakeFirestore() {
  const docs = new Map(), subs = new Set(); let fail = null, offline = false;
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  class FieldPath { constructor(...p) { this.p = p; } }
  const DEL = { op: 'del' }, isOp = (v) => v?.op;
  const put = (o, path, v) => { const k = path.at(-1); let t = o; for (const x of path.slice(0, -1)) t = t[x] ||= {}; if (v === DEL) delete t[k]; else if (v?.op === 'add') t[k] = [...new Set([...(t[k] || []), v.v])]; else if (v?.op === 'rm') t[k] = (t[k] || []).filter((x) => x !== v.v); else t[k] = clone(v); };
  const snapDoc = (p) => ({ id: p.split('/').at(-1), exists: () => docs.has(p), data: () => clone(docs.get(p)), metadata: { hasPendingWrites: false } });
  const get = (r) => (r.kind === 'doc' ? snapDoc(r.path) : { docs: [...docs.keys()].filter((p) => p.startsWith(`${r.path}/`) && !p.slice(r.path.length + 1).includes('/') && (!r.w || (r.w[1] === '==' ? docs.get(p)[r.w[0]] === r.w[2] : docs.get(p)[r.w[0]].includes(r.w[2])))).map(snapDoc) });
  const emit = () => [...subs].forEach((s) => { const j = JSON.stringify(s.r.kind === 'doc' ? [docs.has(s.r.path), docs.get(s.r.path)] : get(s.r).docs.map((d) => [d.id, d.data()])); if (j !== s.last) { s.last = j; queueMicrotask(() => subs.has(s) && s.cb(offline ? { id: '', exists: () => false, data: () => undefined, docs: [], metadata: { fromCache: true } } : get(s.r))); } });
  return {
    docs, goOffline: () => { offline = true; }, failNext: (e) => { fail = e; }, FieldPath, deleteField: () => DEL, arrayUnion: (v) => ({ op: 'add', v }), arrayRemove: (v) => ({ op: 'rm', v }),
    doc: (_, ...p) => ({ kind: 'doc', path: p.join('/') }), collection: (_, ...p) => ({ kind: 'col', path: p.join('/') }), where: (...w) => w, query: (c, w) => ({ ...c, w }),
    onSnapshot: (r, _o, cb) => { const s = { r, cb }; subs.add(s); emit(); return () => subs.delete(s); },
    writeBatch: () => { const ops = []; return {
      set: (r, v, o = {}) => ops.push(() => { const d = o.merge || o.mergeFields ? docs.get(r.path) || {} : {}; for (const f of o.mergeFields || Object.keys(v)) { const p = f.p || [f]; put(d, p, p.reduce((a, k) => a[k], v)); } docs.set(r.path, d); }),
      delete: (r) => ops.push(() => docs.delete(r.path)),
      commit: async () => { if (fail) { const e = fail; fail = null; throw e; } ops.forEach((f) => f()); emit(); await new Promise((x) => { setTimeout(x, 0); }); },
    }; },
  };
}
