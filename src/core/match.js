// Pairs of clauses from the scores of the sentence model. S[i][j] is the cosine of English clause i and Arabic clause j.
// The thresholds were measured with the files in the folder "model" (see model/README.md). They hold for whole clauses, not for short labels.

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
// agree(i, j): what the values in the two texts say, see below.
// -> { pairs: [{ i, j, score, how: 'meaning' | 'neighbours' | 'rest' }], left: [i], right: [j] }
export function pairScores(S, { min = SURE.min, margin = SURE.margin, near = 0.86, agree = () => 0 } = {}) {
  let left = S.map((_, i) => i);
  let right = (S[0] ?? []).map((_, j) => j);
  const pairs = [];
  const take = (got, how) => { for (const p of got) { pairs.push({ i: p.i, j: p.j, score: p.score, how }); left = left.filter((i) => i !== p.i); right = right.filter((j) => j !== p.j); } return got.length > 0; };
  const last = () => left.length === 1 && right.length === 1; // one on each side: there is no second best, so the margin says nothing
  while (left.length && right.length && !last() && take(mutualBest(S, left, right).filter((p) => p.score >= min && p.margin >= margin), 'meaning')) { /* again with fewer */ }
  const mate = () => new Map(pairs.map((p) => [p.i, p.j]));
  // bonus: two texts can be as near as each other, and then the one between the same neighbours is the partner.
  const neighbours = (bonus) => {
    while (left.length && right.length) {
      const m = mate();
      const beside = (p) => { const [a, b] = [m.get(p.i - 1), m.get(p.i + 1)]; return (a === undefined ? p.i === 0 && p.j === 0 : a === p.j - 1) || (b === undefined ? p.i === S.length - 1 && p.j === S[0].length - 1 : b === p.j + 1); };
      const between = (i, j) => bonus && i > 0 && j > 0 && m.get(i - 1) === j - 1 && m.get(i + 1) === j + 1;
      const R = S.map((r, i) => r.map((x, j) => x + (between(i, j) ? bonus : 0)));
      if (!take(mutualBest(R, left, right).filter((p) => S[p.i][p.j] >= near && p.margin >= 0.005 && beside(p)).map((p) => ({ ...p, score: S[p.i][p.j] })), 'neighbours')) break;
    }
  };
  neighbours(0);
  // The rest: the best way to pair all of it at once. A pair counts when every other way is clearly worse, when no other clause of
  // the paper is nearer to one of its two texts, and when the values in the two texts do not speak against it.
  for (let go = true; go && left.length && right.length && Math.max(left.length, right.length) <= 40;) {
    const plan = assign(S, left, right, REST.floor);
    const got = plan.pairs.filter(([i, j]) => {
      const say = agree(i, j); // 1: they share a value, -1: both have values and share none, 0: nothing to compare
      const nearest = Math.max(...S[i].filter((_, k) => k !== j), ...S.filter((_, k) => k !== i).map((r) => r[j]), -1);
      return S[i][j] >= (say > 0 ? REST.floor : say < 0 ? min : REST.min) && plan.sum - assign(S, left, right, REST.floor, [i, j]).sum >= REST.margin && S[i][j] - nearest >= (say > 0 || (say === 0 && S[i][j] >= REST.high) ? -REST.margin : 0);
    });
    go = take(got.map(([i, j]) => ({ i, j, score: S[i][j] })), 'rest');
  }
  neighbours(REST.margin);
  pairs.sort((a, b) => a.i - b.i);
  return { pairs, left, right };
}

// Limits for the clauses that the first steps leave. Measured with 75 papers and 649 pairs of the development folders, with clauses
// taken out and clauses in another order.
export const REST = { floor: 0.82, min: 0.84, high: 0.87, margin: 0.01 };

// The pairs with the highest sum of (score - floor); a pair below the floor counts nothing. ban: one pair that is not allowed.
// The usual method for this task (Hungarian), on a square with empty places. -> { pairs: [[i, j]], sum }
export function assign(S, rows, cols, floor, ban = null) {
  const n = Math.max(rows.length, cols.length);
  const W = (a, b) => (a < rows.length && b < cols.length && !(ban && ban[0] === rows[a] && ban[1] === cols[b]) ? Math.max(0, S[rows[a]][cols[b]] - floor) : 0);
  const zero = () => new Array(n + 1).fill(0);
  const [u, v, at, way] = [zero(), zero(), zero(), zero()];
  for (let i = 1; i <= n; i++) {
    at[0] = i;
    let j0 = 0;
    const low = new Array(n + 1).fill(Infinity);
    const used = new Array(n + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = at[j0];
      let d = Infinity;
      let j1 = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const c = -W(i0 - 1, j - 1) - u[i0] - v[j];
        if (c < low[j]) { low[j] = c; way[j] = j0; }
        if (low[j] < d) { d = low[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) if (used[j]) { u[at[j]] += d; v[j] -= d; } else low[j] -= d;
      j0 = j1;
    } while (at[j0]);
    do { const j1 = way[j0]; at[j0] = at[j1]; j0 = j1; } while (j0);
  }
  const pairs = [];
  let sum = 0;
  for (let j = 1; j <= n; j++) { const w = W(at[j] - 1, j - 1); if (w > 0) { pairs.push([rows[at[j] - 1], cols[j - 1]]); sum += w; } }
  return { pairs, sum };
}

// The pairs of the rules (by table row, number, order) and the pairs of the model. rules: [[i, j]]
// The rules stay when they pair every clause of the shorter side and no sure pair of the model speaks against them.
// A pair of the rules with a very low score is marked as odd: do not compare its values, show the two texts to the person.
// -> { pairs, left, right, against: number of sure pairs that contradict the rules, used: 'rules' | 'model' }
export function together(S, rules, agree) {
  const m = pairScores(S, { agree });
  const [a, b] = [new Map(rules), new Map(rules.map(([i, j]) => [j, i]))];
  // A pair of the model speaks against the rules when it is sure, or when it is much nearer than the pairs of the rules.
  const old = (p) => Math.max(a.has(p.i) ? S[p.i][a.get(p.i)] : -1, b.has(p.j) ? S[b.get(p.j)][p.j] : -1);
  const against = m.pairs.filter((p) => ((a.has(p.i) && a.get(p.i) !== p.j) || (b.has(p.j) && b.get(p.j) !== p.i)) && (p.how === 'meaning' || p.score - old(p) >= 0.03)).length;
  const whole = rules.length >= Math.min(S.length, S[0]?.length ?? 0);
  if (whole && !against) return { pairs: rules.map(([i, j]) => ({ i, j, score: S[i][j], how: 'rules', odd: S[i][j] < ODD })), left: S.map((_, i) => i).filter((i) => !a.has(i)), right: S[0].map((_, j) => j).filter((j) => !b.has(j)), against, used: 'rules' };
  return { ...m, against, used: 'model' };
}
