// Small helpers to build the page. Text always goes in as text, never as HTML: file names and passages come from outside.

export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = `${el.className} ${v}`.trim();
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (['checked', 'disabled', 'value', 'open', 'hidden', 'tabIndex', 'colSpan'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  return el;
}
export function icon(name) {
  const el = s('svg', { class: 'icon', 'aria-hidden': 'true', focusable: 'false' });
  el.append(s('use', { href: `#i-${name}` }));
  return el;
}

// English sentences of the agent can hold Arabic words. Each Arabic part gets its own direction and language.
const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC](?:[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC\s\d.,()%\-«»]*[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC])?/g;
export function say(text) {
  const out = [];
  let at = 0;
  for (const m of String(text ?? '').matchAll(AR)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(h('bdi', { lang: 'ar', dir: 'rtl' }, m[0]));
    at = m.index + m[0].length;
  }
  if (at < String(text ?? '').length) out.push(text.slice(at));
  return out;
}

export const $ = (id) => document.getElementById(id);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wide = () => matchMedia('(min-width: 900px)').matches;
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function saveFile(name, bytes) {
  const type = /\.docx$/i.test(name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
