// Pairs of clauses from the scores of the sentence model. S[i][j] is the cosine of English clause i and Arabic clause j.
// The thresholds were measured with the files in this folder (see NOTES.md). They hold for whole clauses, not for short labels.

export const SURE = { min: 0.86, margin: 0.02 };
export const ODD = 0.83; // two texts of 40 signs and more that stand side by side and score lower speak of different things

const best2 = (L) => { let a = -1; let b = -1; L.forEach((v, i) => { if (a < 0 || v > L[a]) { b = a; a = i; } else if (b < 0 || v > L[b]) b = i; }); return [a, b]; };

// Best for each other, with a distance to the second best on both sides -> [{ i, j, score, margin }]
export function mutualBest(S, rows, cols) {
  const C = new Map(cols.map((j) => { const [a, b] = best2(rows.map((i) => S[i][j])); return [j, [rows[a], b < 0 ? -1 : rows[b]]]; }));
  const out = [];
  for (const i of rows) {
    const [a, b] = best2(cols.map((j) => S[i][j]));
    const j = cols[a];
    if (j === undefined || C.get(j)[0] !== i) continue;
    const k = C.get(j)[1];
    out.push({ i, j, score: S[i][j], margin: Math.min(b < 0 ? 1 : S[i][j] - S[i][cols[b]], k < 0 ? 1 : S[i][j] - S[k][j]) });
  }
  return out;
}

// Pairs that are sure leave the pool, then the rest is compared again. What stays between the same neighbours may have a lower score.
// -> { pairs: [{ i, j, score, how: 'meaning' | 'neighbours' }], left: [i], right: [j] }
export function pairScores(S, { min = SURE.min, margin = SURE.margin, near = 0.86 } = {}) {
  let left = S.map((_, i) => i);
  let right = (S[0] ?? []).map((_, j) => j);
  const pairs = [];
  const take = (got, how) => { for (const p of got) { pairs.push({ i: p.i, j: p.j, score: p.score, how }); left = left.filter((i) => i !== p.i); right = right.filter((j) => j !== p.j); } return got.length > 0; };
  const last = () => left.length === 1 && right.length === 1; // one on each side: there is no second best, so the margin says nothing
  while (left.length && right.length && !last() && take(mutualBest(S, left, right).filter((p) => p.score >= min && p.margin >= margin), 'meaning')) { /* again with fewer */ }
  const mate = () => new Map(pairs.map((p) => [p.i, p.j]));
  while (left.length && right.length) {
    const m = mate();
    const beside = (p) => { const [a, b] = [m.get(p.i - 1), m.get(p.i + 1)]; return (a === undefined ? p.i === 0 && p.j === 0 : a === p.j - 1) || (b === undefined ? p.i === S.length - 1 && p.j === S[0].length - 1 : b === p.j + 1); };
    if (!take(mutualBest(S, left, right).filter((p) => p.score >= near && beside(p)), 'neighbours')) break;
  }
  pairs.sort((a, b) => a.i - b.i);
  return { pairs, left, right };
}

// The pairs of the rules (by table row, number, order) and the pairs of the model. rules: [[i, j]]
// The rules stay when they pair every clause of the shorter side and no sure pair of the model speaks against them.
// A pair of the rules with a very low score is marked as odd: do not compare its values, show the two texts to the person.
// -> { pairs, left, right, against: number of sure pairs that contradict the rules, used: 'rules' | 'model' }
export function together(S, rules) {
  const m = pairScores(S);
  const [a, b] = [new Map(rules), new Map(rules.map(([i, j]) => [j, i]))];
  const against = m.pairs.filter((p) => p.how === 'meaning' && ((a.has(p.i) && a.get(p.i) !== p.j) || (b.has(p.j) && b.get(p.j) !== p.i))).length;
  const whole = rules.length >= Math.min(S.length, S[0]?.length ?? 0);
  if (whole && !against) return { pairs: rules.map(([i, j]) => ({ i, j, score: S[i][j], how: 'rules', odd: S[i][j] < ODD })), left: S.map((_, i) => i).filter((i) => !a.has(i)), right: S[0].map((_, j) => j).filter((j) => !b.has(j)), against, used: 'rules' };
  return { ...m, against, used: 'model' };
}
