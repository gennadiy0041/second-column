// Language of a passage by its letters: 'en', 'ar', 'mixed', or 'none' when there are no words (a number cell).

const AR = /[\u0621-\u064A\u0671-\u06D3\uFB50-\uFDFF\uFE70-\uFEFC]/g;
const LATIN_WORD = /[A-Za-z\u00C0-\u024F]+/g;

export function langOf(text) {
  const a = (text.match(AR) || []).length;
  // Currency codes and reference letters inside an Arabic sentence do not make it a mixed passage.
  let l = 0;
  let all = 0;
  for (const w of text.match(LATIN_WORD) || []) {
    all += w.length;
    if (!(a && w.length <= 4 && w === w.toUpperCase())) l += w.length;
  }
  if (!a && !all) return 'none';
  if (!a) return 'en';
  if (!l) return 'ar';
  const share = l / (a + l);
  if (share < 0.2) return 'ar';
  if (share > 0.9) return 'en';
  return 'mixed';
}

export const isRtl = (lang) => lang === 'ar';
