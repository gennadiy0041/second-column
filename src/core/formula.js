// A small calculator for simple Excel formulas: + - * / ^ %, SUM, ROUND, PRODUCT, AVERAGE, MIN, MAX, COUNT, COUNTA, ABS, IF-free.
// Used when a file was saved without results, and to see which cells a total covers. Anything else gives null.

const FN = new Set(['SUM', 'ROUND', 'PRODUCT', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'ABS', 'SUBTOTAL']);

function colNo(s) { let c = 0; for (const ch of s) c = c * 26 + ch.charCodeAt(0) - 64; return c; }
const colOf = (n) => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

// get(sheet, 'B4') -> number | string | null
export function evaluate(formula, sheet, get) {
  const src = formula.replace(/^=/, '');
  const re = /\s*(?:((?:'(?:[^']|'')+'|[\p{L}\p{N}_.]+)!)?(\$?[A-Z]{1,3}\$?\d{1,7})(?::(\$?[A-Z]{1,3}\$?\d{1,7}))?(?![\p{L}(])|([A-Z][A-Z.]*)\(|(\d+(?:\.\d+)?(?:E[+-]?\d+)?)|([-+*/^%(),;]))/uy;
  const T = [];
  let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) return null;
    i = re.lastIndex;
    const sh = m[1] ? m[1].slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : sheet;
    if (m[2]) T.push({ k: 'ref', sh, a: m[2].replace(/\$/g, ''), b: m[3]?.replace(/\$/g, '') });
    else if (m[4]) { if (!FN.has(m[4])) return null; T.push({ k: 'fn', v: m[4] }); } else if (m[5]) T.push({ k: 'num', v: Number(m[5]) });
    else T.push({ k: 'op', v: m[6] === ';' ? ',' : m[6] });
  }
  let p = 0;
  const is = (v) => T[p]?.k === 'op' && T[p].v === v;
  const num = (x) => { const v = Array.isArray(x) ? x[0] : x; if (v === null || v === undefined || v === '') return 0; if (typeof v !== 'number') throw 0; return v; };
  function range(t) {
    if (!t.b) return [get(t.sh, t.a)];
    const A = /([A-Z]+)(\d+)/.exec(t.a);
    const B = /([A-Z]+)(\d+)/.exec(t.b);
    const out = [];
    const [r0, r1] = [Math.min(+A[2], +B[2]), Math.max(+A[2], +B[2])];
    const [c0, c1] = [Math.min(colNo(A[1]), colNo(B[1])), Math.max(colNo(A[1]), colNo(B[1]))];
    if ((r1 - r0 + 1) * (c1 - c0 + 1) > 50000) throw 0;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(get(t.sh, colOf(c) + r));
    return out;
  }
  function atom() {
    const t = T[p++];
    if (!t) throw 0;
    if (t.k === 'num') return t.v;
    if (t.k === 'ref') return range(t);
    if (t.k === 'op' && t.v === '-') return -num(power());
    if (t.k === 'op' && t.v === '+') return num(power());
    if (t.k === 'op' && t.v === '(') { const v = sum(); if (!is(')')) throw 0; p++; return v; }
    if (t.k === 'fn') {
      const args = [];
      if (!is(')')) for (;;) { args.push(sum()); if (is(',')) { p++; continue; } break; }
      if (!is(')')) throw 0;
      p++;
      let list = args;
      if (t.v === 'SUBTOTAL') { if (![9, 109].includes(num(args[0]))) throw 0; list = args.slice(1); }
      const all = list.flat();
      const n = all.filter((x) => typeof x === 'number');
      switch (t.v) {
        case 'SUM': case 'SUBTOTAL': return n.reduce((a, b) => a + b, 0);
        case 'PRODUCT': return n.reduce((a, b) => a * b, 1);
        case 'AVERAGE': if (!n.length) throw 0; return n.reduce((a, b) => a + b, 0) / n.length;
        case 'MIN': return Math.min(...n);
        case 'MAX': return Math.max(...n);
        case 'COUNT': return n.length;
        case 'COUNTA': return all.filter((x) => x !== null && x !== '').length;
        case 'ABS': return Math.abs(num(args[0]));
        case 'ROUND': { const k = 10 ** num(args[1] ?? 0); return Math.round((num(args[0]) + Number.EPSILON) * k) / k; }
        default: throw 0;
      }
    }
    throw 0;
  }
  function post() { let v = atom(); while (is('%')) { p++; v = num(v) / 100; } return v; }
  function power() { let v = post(); while (is('^')) { p++; v = num(v) ** num(post()); } return v; }
  function prod() { let v = power(); for (;;) { if (is('*')) { p++; v = num(v) * num(power()); } else if (is('/')) { p++; const d = num(power()); if (!d) throw 0; v = num(v) / d; } else return v; } }
  function sum() { let v = prod(); for (;;) { if (is('+')) { p++; v = num(v) + num(prod()); } else if (is('-')) { p++; v = num(v) - num(prod()); } else return v; } }
  try {
    const v = sum();
    if (p !== T.length) return null;
    const r = Array.isArray(v) ? (v.length === 1 ? v[0] : null) : v;
    return typeof r === 'number' && Number.isFinite(r) ? r : null;
  } catch { return null; }
}
