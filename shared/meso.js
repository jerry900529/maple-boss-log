// 結晶石收入：畫面以「億」輸入與顯示，儲存用整數「萬」，加總才不會有小數誤差。
export const MESO_MAX = 1e9; // 上限10萬億，擋掉打錯的數字
export function parseMeso(v) { // 空白回傳null（未填），看不懂回傳undefined
  const t = String(v).normalize('NFKC').replace(/[,\s億]/g, '');
  if (!t) return null;
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return undefined;
  const n = Math.round(Number(t) * 10000);
  return n <= MESO_MAX ? n : undefined;
}
export const mesoText = (n, digits = 4) => (n / 10000).toLocaleString('en-US', { maximumFractionDigits: digits });
