// Rules made from a person's decisions. They are kept in a store that the page gives (localStorage has the right shape),
// can be listed and deleted, and change the next plan.
//
// rule: { id, kind, text, data, made }
//   same-name         { a, b }                    two spellings are one person or company
//   policy-exception  { rule, value, supplier }   this value was approved for this supplier
//   source            { topic, prefer }           which document decides; prefer: a document type or 'support'
//   date-order        { order: 'dmy' | 'mdy' }
//   dismiss           { sign }                    a finding that is not a problem, with the exact same values

const KEY = 'before-you-sign.rules';

export function createMemory(store = null) {
  let rules = [];
  const read = () => {
    if (!store) return rules;
    try { const x = JSON.parse(store.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter((r) => r && r.id && r.kind && r.data) : []; } catch { return []; }
  };
  const write = (r) => { rules = r; if (store) try { store.setItem(KEY, JSON.stringify(r)); } catch { /* a full or closed store: the rule stays for this session */ } };
  rules = read();
  return {
    list: () => rules.slice(),
    add(rule) {
      const same = rules.find((r) => r.kind === rule.kind && JSON.stringify(r.data) === JSON.stringify(rule.data));
      if (same) return same;
      const n = rules.reduce((m, r) => Math.max(m, Number(r.id.slice(1)) || 0), 0) + 1;
      const r = { id: `R${n}`, kind: rule.kind, text: rule.text, data: rule.data, made: rule.made ?? null };
      write([...rules, r]);
      return r;
    },
    remove(id) { const had = rules.some((r) => r.id === id); write(rules.filter((r) => r.id !== id)); return had; },
    clear() { write([]); },
  };
}

// The same finding in another run: the same kind and the same values, whatever the file is called.
export function signOf(f) {
  const d = f.data ?? {};
  const v = [d.a, d.b, d.va, d.vb, d.item, d.qa, d.qb, d.pa, d.pb, d.billed, d.got, d.was, d.right, d.code, d.want, d.name, d.count, d.names, d.clause, d.rule].map((x) => (x === undefined || (typeof x === 'string' && /\.(docx|xlsx|csv|txt)$/i.test(x)) ? null : x));
  return `${f.kind}|${JSON.stringify(v)}${v.every((x) => x === null) ? '|' + (f.evidence[0]?.quote ?? f.title) : ''}`;
}
