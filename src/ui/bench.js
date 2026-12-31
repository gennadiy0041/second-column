// The front of the desk: one or two pages that the agent works with now, and the line that joins two passages.

import { h, s, calm } from './el.js';
import { drawDoc, widthOf } from './page.js';

const near = (a, b, x) => Math.min(Math.max(x, a), b);

export function createBench({ bench, front, svg }) {
  let papers = []; // { key, file, el, body }
  let line = null; // { tone }
  let now = null; // what show() got last
  let raf = 0;

  // ---------- The line ----------

  const g = s('g', { class: 'thread-g' });
  const halo = s('path', { class: 'halo' });
  const path = s('path', { class: 'line', pathLength: 1 });
  const dots = [s('circle', { r: 3.5 }), s('circle', { r: 3.5 })];
  const knot = s('g', { class: 'knot' });
  const sign = s('path', { class: 'sign' });
  knot.append(s('circle', { r: 11 }), sign);
  const move = s('g');
  move.append(halo, path, ...dots, knot);
  g.append(move);
  svg.append(g);

  function find(end) {
    const els = [...front.querySelectorAll(`[data-end="${end}"]`)];
    if (!els.length) return null;
    const view = els[0].closest('.paper-body').getBoundingClientRect();
    const all = els.flatMap((e) => [...e.getClientRects()]).filter((r) => r.width > 1);
    if (!all.length) return null;
    const seen = all.filter((r) => r.bottom > view.top + 6 && r.top < view.bottom - 6 && r.right > view.left && r.left < view.right);
    return { el: els[0], rects: seen.length ? seen : all, view, seen: seen.length > 0 };
  }
  // The line leaves a passage along its underline, so it runs between two lines of text and does not cross the words.
  // It changes height where there is no text: between two pages, on the border of two columns, or in the margin.
  function point(p, side) {
    const r = p.rects.reduce((x, y) => (side === 'right' ? (y.right > x.right + 1 ? y : x) : y.left < x.left - 1 ? y : x));
    const x = p.seen ? (side === 'right' ? r.right : r.left) : side === 'right' ? p.view.right - 14 : p.view.left + 14;
    return { x: near(p.view.left + 4, p.view.right - 4, x), y: near(p.view.top + 5, p.view.bottom - 5, r.bottom - 1) };
  }
  const n = (v) => v.toFixed(1);
  function route(a, b) {
    const stacked = a.view.bottom <= b.view.top + 1 || b.view.bottom <= a.view.top + 1;
    const mid = (z) => (Math.min(...z.rects.map((r) => r.left)) + Math.max(...z.rects.map((r) => r.right))) / 2;
    const onePage = a.view.left === b.view.left && !stacked;
    if (!stacked) {
      const [l, r] = (onePage ? mid(a) <= mid(b) : a.view.left < b.view.left) ? [a, b] : [b, a];
      const p = point(l, 'right');
      const q = point(r, 'left');
      const cell = (z) => z.el.closest('td')?.getBoundingClientRect();
      const [from, to] = onePage ? [cell(l) ? Math.max(p.x, cell(l).right - 11) : p.x, cell(r) ? Math.min(q.x, cell(r).left + 11) : q.x] : [Math.max(p.x, l.view.right - 9), Math.min(q.x, r.view.left + 9)];
      if (q.x - p.x > 14) {
        const c = (from + to) / 2;
        return { p, q, knot: { x: c, y: (p.y + q.y) / 2 }, d: `M${n(p.x)} ${n(p.y)}H${n(from)}C${n(c)} ${n(p.y)} ${n(c)} ${n(q.y)} ${n(to)} ${n(q.y)}H${n(q.x)}` };
      }
    }
    // One under the other: along the margin that is nearer. A line through a column of the table costs more than a long way.
    const [up, down] = a.rects[0].top + a.view.top <= b.rects[0].top + b.view.top ? [a, b] : [b, a];
    const cost = (side) => [up, down].reduce((sum, z) => {
      const x = point(z, side).x;
      const cells = [...(z.el.closest('tr')?.children ?? [])].filter((c) => { const m = c.getBoundingClientRect(); return side === 'right' ? m.left > x : m.right < x; }).length;
      return sum + cells * 1000 + (side === 'right' ? z.view.right - x : x - z.view.left);
    }, 0);
    const side = cost('left') < cost('right') ? 'left' : 'right';
    const k = side === 'right' ? 1 : -1;
    const p = point(up, side);
    const q = point(down, side);
    const x = (k > 0 ? Math.min(up.view.right, down.view.right) : Math.max(up.view.left, down.view.left)) - k * (stacked ? 7 : 16);
    const r = Math.min(9, Math.abs(q.y - p.y) / 2);
    const s1 = q.y >= p.y ? 1 : -1;
    const at = stacked ? (up.view.bottom + down.view.top) / 2 : (p.y + q.y) / 2;
    const turn = (z) => (k > 0 ? Math.max(z.x, x - r) : Math.min(z.x, x + r));
    return { p, q, knot: { x: stacked ? x - k * 5 : x, y: at }, d: `M${n(p.x)} ${n(p.y)}H${n(turn(p))}Q${n(x)} ${n(p.y)} ${n(x)} ${n(p.y + s1 * r)}V${n(q.y - s1 * r)}Q${n(x)} ${n(q.y)} ${n(turn(q))} ${n(q.y)}H${n(q.x)}` };
  }
  function draw() {
    const a = line && find('a');
    const b = line && find('b');
    if (!a || !b) { g.setAttribute('visibility', 'hidden'); return; }
    const box = svg.getBoundingClientRect();
    const r = route(a, b);
    move.setAttribute('transform', `translate(${n(-box.left)} ${n(-box.top)})`);
    path.setAttribute('d', r.d);
    halo.setAttribute('d', r.d);
    [r.p, r.q].forEach((z, i) => { dots[i].setAttribute('cx', n(z.x)); dots[i].setAttribute('cy', n(z.y)); });
    knot.setAttribute('transform', `translate(${n(r.knot.x)} ${n(r.knot.y)})`);
    g.setAttribute('class', `thread-g ${line.tone}${a.seen && b.seen ? '' : ' away'}`);
    sign.setAttribute('d', line.tone === 'agree' ? 'M-4.5 -2.2H4.5M-4.5 2.2H4.5' : 'M-4.5 -2.2H4.5M-4.5 2.2H4.5M2.4 -5.8 -2.4 5.8');
    g.setAttribute('visibility', 'visible');
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  // Follow the pages while they move.
  function follow(ms) {
    const end = performance.now() + ms;
    const step = () => { draw(); if (performance.now() < end) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  front.addEventListener('scroll', later, true);
  new ResizeObserver(later).observe(bench);
  let width = 0;
  new ResizeObserver(() => {
    for (const p of papers) fit(p.body);
    // Another width breaks the lines in other places: bring the passages back into view.
    if (Math.abs(front.clientWidth - width) > 2) { width = front.clientWidth; for (const p of papers) p.body.scrollTop = target(p.body) ?? p.body.scrollTop; }
    later();
  }).observe(front);
  addEventListener('resize', later);
  document.fonts?.ready.then(later);

  // ---------- The pages ----------

  // view: { pages: [{ key, file, doc, title, note, marks, edits }], tone: 'conflict' | 'agree' | null }
  function show(view, { quick = false } = {}) {
    now = view;
    const still = quick || calm();
    const old = new Map(papers.map((p) => [p.key, p]));
    const same = view.pages.length === papers.length && view.pages.every((p, i) => papers[i].key === p.key);
    const from = new Map(papers.map((p) => [p.key, p.el.getBoundingClientRect()]));
    papers = view.pages.map((p) => {
      const kept = old.get(p.key);
      const body = kept?.body ?? h('div.paper-body', { tabindex: '0', role: 'group' });
      const at = body.scrollTop;
      body.setAttribute('aria-label', `Text of ${p.file}`);
      body.replaceChildren(drawDoc(p.doc, { marks: p.marks, edits: p.edits }));
      const el = kept?.el ?? h('article.paper', { data: { kind: p.doc.kind } }, h('header.paper-head'), body);
      el.firstChild.replaceChildren(h('h3', null, h('bdi', null, p.title)), p.note ? h('p', null, p.note) : '');
      el.style.setProperty('--w', view.pages.length > 1 ? widthOf(p.doc) : 1);
      return { ...p, el, body, was: at, isNew: !kept };
    });
    front.dataset.pages = papers.length;
    if (!same) front.replaceChildren(...papers.map((p) => p.el));
    for (const p of papers) fit(p.body);
    // Two passages far from each other on one page: open the page two times.
    if (papers.length === 1 && view.tone) {
      const [a, b] = ['a', 'b'].map((x) => papers[0].body.querySelector(`[data-end="${x}"]`)?.getBoundingClientRect());
      if (a && b && Math.abs(a.top - b.top) > papers[0].body.clientHeight - 40) {
        const p = view.pages[0];
        const half = (end) => ({ ...p, key: `${p.key}#${end}`, note: p.ends?.[end] ?? p.note, marks: p.marks.map((m) => (m.end && m.end !== end ? { ...m, end: null } : m)) });
        show({ ...view, pages: [half('a'), half('b')] }, { quick });
        return;
      }
    }
    for (const p of papers) {
      const to = target(p.body);
      if (p.isNew || still) p.body.scrollTop = to ?? p.was;
      else { p.body.scrollTop = p.was; if (to !== null && Math.abs(to - p.was) > 4) p.body.scrollTo({ top: to, behavior: 'smooth' }); }
      if (still) continue;
      const r = from.get(p.key);
      if (!r) p.el.animate([{ opacity: 0, transform: 'translateY(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' });
      else {
        const n = p.el.getBoundingClientRect();
        if (Math.abs(r.left - n.left) > 2) p.el.animate([{ transform: `translateX(${r.left - n.left}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    }
    const before = line;
    line = view.tone ? { tone: view.tone } : null;
    draw();
    if (line && !still && !(same && before?.tone === line.tone)) {
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, easing: 'ease-out' });
      knot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 480 });
      dots[1].animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 480 });
    }
    if (!still) follow(520);
  }

  // A wide table is made smaller to fit the page, like the zoom of a spreadsheet. What still does not fit can be scrolled.
  function fit(body) {
    for (const box of body.querySelectorAll('.table')) {
      const table = box.firstElementChild;
      table.style.zoom = '';
      const need = table.scrollWidth;
      const room = box.clientWidth;
      if (room && need > room + 1) table.style.zoom = Math.max(0.74, Math.floor((room / need) * 100) / 100);
      if (box.scrollWidth > box.clientWidth + 1) {
        const m = box.querySelector('[data-end], .m-agree, .m-look');
        if (m) box.scrollLeft += m.getBoundingClientRect().right - box.getBoundingClientRect().right + 12;
      }
    }
  }

  // Where to scroll so that the marked words are in view.
  function target(body) {
    const els = [...body.querySelectorAll('[data-end]')];
    const list = els.length ? els : [body.querySelector('.here') ?? body.querySelector('ins[data-edit], .m-agree, .m-look')].filter(Boolean);
    if (!list.length) return null;
    const base = body.getBoundingClientRect().top - body.scrollTop;
    const r = list.flatMap((e) => [...e.getClientRects()]);
    if (!r.length) return null;
    const top = Math.min(...r.map((x) => x.top)) - base;
    const bottom = Math.max(...r.map((x) => x.bottom)) - base;
    const room = body.clientHeight;
    const t = bottom - top > room - 40 ? top - 20 : (top + bottom) / 2 - room * 0.42;
    return near(0, Math.max(0, body.scrollHeight - room), Math.round(t));
  }

  return { show, draw: later, clear() { papers = []; line = null; now = null; front.replaceChildren(); draw(); }, view: () => now, papers: () => papers };
}
