// The place for the language model. The core never loads one: the page gives it an object with
//   embed(texts: string[]) -> Promise<Float32Array[]>
// Texts are passed as they are; a model that needs a prefix ("query: ") adds it inside embed(). The one of the page is in src/model.
// Without a model everything here answers "could not check". How clauses are paired with its help: pairing.js.

let encoder = null;
export function setEncoder(e) {
  if (e !== null && typeof e?.embed !== 'function') throw new TypeError('setEncoder needs { embed(texts) }');
  encoder = e;
}
export const getEncoder = () => encoder;
export const hasEncoder = () => !!encoder;

// Words for a desk without a model. They do not speak of one.
export const NOT_LOADED = 'The meaning of the sentences was not compared.';

export function cosine(a, b) {
  let d = 0;
  let x = 0;
  let y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return x && y ? d / Math.sqrt(x * y) : 0;
}

// Pairs two lists by mutual best match. A pair needs a margin over the second-best on both sides.
// -> { ok, reason?, scores: number[][], pairs: [{ i, j, score, margin }], aAlone: [i], bAlone: [j], unsure: [{ i, j, score, margin }] }
export async function pairByMeaning(a, b, { margin = 0.015, min = 0, model = encoder } = {}) {
  const none = { pairs: [], aAlone: [], bAlone: [], unsure: [] };
  if (!model) return { ok: false, reason: NOT_LOADED, ...none };
  if (!a.length || !b.length) return { ok: true, ...none, aAlone: a.map((_, i) => i), bAlone: b.map((_, i) => i) };
  let vec;
  try {
    vec = await model.embed([...a, ...b]);
    if (!vec || vec.length !== a.length + b.length || vec.some((v) => !v || v.length !== vec[0].length)) throw new Error('wrong result');
  } catch (e) {
    return { ok: false, reason: `The sentence model did not answer (${e?.message ?? e}). The meaning could not be checked.`, ...none };
  }
  const A = vec.slice(0, a.length);
  const B = vec.slice(a.length);
  const S = A.map((x) => B.map((y) => cosine(x, y)));
  const top = (list) => { let i1 = 0; let v2 = -Infinity; list.forEach((v, i) => { if (v > list[i1]) i1 = i; }); list.forEach((v, i) => { if (i !== i1 && v > v2) v2 = v; }); return [i1, list[i1], v2]; };
  const rows = S.map(top);
  const cols = B.map((_, j) => top(S.map((r) => r[j])));
  const pairs = [];
  const unsure = [];
  const ua = new Set();
  const ub = new Set();
  rows.forEach(([j, score, second], i) => {
    if (cols[j][0] !== i || score < min) return;
    const m = Math.min(score - second, score - cols[j][2]);
    const p = { i, j, score, margin: Number.isFinite(m) ? m : 1 };
    if (p.margin >= margin) { pairs.push(p); ua.add(i); ub.add(j); } else unsure.push(p);
  });
  // A clause close to nothing: its best score is clearly below the scores of the found pairs.
  const mu = new Set(unsure.map((p) => p.i));
  const mb = new Set(unsure.map((p) => p.j));
  return { ok: true, scores: S, pairs, unsure, aAlone: a.map((_, i) => i).filter((i) => !ua.has(i) && !mu.has(i)), bAlone: b.map((_, j) => j).filter((j) => !ub.has(j) && !mb.has(j)) };
}
