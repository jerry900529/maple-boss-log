// 撿寶輪替（純計算）。每個函式都回傳新的隊伍，不改動傳入的內容。
// team = {id,name,order,members:[{id,name,world,job,level,img,ocid}],items:[{id,n:名稱,order:[成員id],next:輪到第幾位}]}
const mapItem = (t, id, fn) => ({ ...t, items: t.items.map((i) => (i.id === id ? fn(i) : i)) });
// 換了順序或名單後，仍指向原本輪到的人；那個人不在了就輪到他後面那位
function reorder(item, order) {
  const n = item.order.length;
  for (let k = 0; k < n; k++) { const at = order.indexOf(item.order[(item.next + k) % n]); if (at >= 0) return { ...item, order, next: at }; }
  return { ...item, order, next: 0 };
}
// 角色的公開對照編號，雲端用它配對「誰的角色在哪個隊伍」
export const charKey = (c) => `${c.world}|${c.name}`.replaceAll('/', '_');
export const turn = (item) => item.order[item.next] ?? null;
export const picked = (t, id) => mapItem(t, id, (i) => ({ ...i, next: i.order.length ? (i.next + 1) % i.order.length : 0 }));
export const pointTo = (t, id, member) => mapItem(t, id, (i) => (i.order.includes(member) ? { ...i, next: i.order.indexOf(member) } : i));
// 重排順序，從第一位開始輪；名單必須和原本相同
export const setOrder = (t, id, order) => mapItem(t, id, (i) => (order.length === i.order.length && i.order.every((m) => order.includes(m)) ? { ...i, order, next: 0 } : i));
export const toggle = (t, id, member) => mapItem(t, id, (i) => reorder(i, i.order.includes(member) ? i.order.filter((m) => m !== member) : [...i.order, member]));
export const sameChar = (a, b) => (!!a.ocid && a.ocid === b.ocid) || (a.name === b.name && a.world === b.world);
export const addMember = (t, m) => (t.members.some((x) => x.id === m.id || sameChar(x, m)) ? t : { ...t, members: [...t.members, m], items: t.items.map((i) => ({ ...i, order: [...i.order, m.id] })) });
export const removeMember = (t, id) => ({ ...t, members: t.members.filter((m) => m.id !== id), items: t.items.map((i) => reorder(i, i.order.filter((m) => m !== id))) });
export const addItem = (t, id, n) => (t.items.some((i) => i.n === n) ? t : { ...t, items: [...t.items, { id, n, order: t.members.map((m) => m.id), next: 0 }] });
export const removeItem = (t, id) => ({ ...t, items: t.items.filter((i) => i.id !== id) });
