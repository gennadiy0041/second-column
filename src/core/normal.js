// One normal form for matching: Western digits, one spelling for Arabic letters, no diacritics, plain dashes and quotes.
// at[i] is the place of character i in the original text, so every match can be quoted exactly.

const MAP = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه', 'ک': 'ك', 'ﻻ': 'لا',
  '٫': '.', '٬': ',', '٪': '%', '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '’': "'", '‘': "'", '`': "'",
  '–': '-', '—': '-', '‑': '-', '−': '-', '‐': '-', '\u202F': '\u00A0', '\u2009': '\u00A0', '\u2007': '\u00A0', '؛': ';', '⁄': '/',
};
const SKIP = /[\u064B-\u065F\u0670\u0610-\u061A\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD]/;

export function normal(text) {
  let n = '';
  const at = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    const code = c.charCodeAt(0);
    if (code > 127) {
      if (SKIP.test(c)) continue;
      if (code >= 0x660 && code <= 0x669) c = String(code - 0x660);
      else if (code >= 0x6f0 && code <= 0x6f9) c = String(code - 0x6f0);
      else if (c in MAP) c = MAP[c];
      else if (code >= 0xfb50 && code <= 0xfefc) c = c.normalize('NFKC').replace(/[أإآٱىیئؤةک]/g, (x) => MAP[x]);
    }
    for (const x of c) { n += x; at.push(i); }
  }
  // An Arabic comma between digits is a thousands separator when a group of three follows.
  if (n.includes('،')) n = n.replace(/(\d)،(?=\d{3}(?!\d))/g, '$1,');
  at.push(text.length);
  return {
    n, at, text,
    // place of a match in the original text; trailing diacritics belong to the last letter
    span(s, e) {
      const a = at[s];
      let b = e > s ? at[e - 1] + 1 : a;
      while (b < text.length && b < at[e] && /[\u064B-\u065F\u0670]/.test(text[b])) b++;
      return [a, b];
    },
  };
}

export const norm = (text) => normal(text).n;
export const low = (text) => normal(text).n.toLowerCase();

// Folded form for comparing labels and descriptions.
export const fold = (text) => low(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
