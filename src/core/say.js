// Short plain sentences for the log and the sheet.

export function sayNumber(x, dec = null) {
  if (typeof x !== 'number' || !Number.isFinite(x)) return '(not a number)';
  const d = dec ?? (Number.isInteger(x) ? 0 : 2);
  return x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 2) });
}
export const sayMoney = (x, cur) => `${cur ? cur + ' ' : ''}${sayNumber(x, 2)}`;
export const sayPct = (x) => `${sayNumber(x, 0).replace(/(\.\d*?)0+$/, '$1')}%`;
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const short = (s, n = 60) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
