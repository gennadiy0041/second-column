// The four demo folders (all data is invented) and files that a person opens.

import { LIMITS } from '../core/index.js';

export const FOLDERS = [
  {
    id: 'A', dir: 'A-supply-contract', name: 'Supply contract', goal: 'sign',
    about: 'A contract in English and Arabic, its price schedule, three quotations and the purchase policy.',
    files: ['Supply contract SC-2027-014.docx', 'Price schedule SC-2027-014.xlsx', 'Purchase policy.docx', 'Quotation Q-1187 Falaj.docx', 'Quotation DC-88 Dune.docx', 'Quotation 2026-355 Sahel.docx'],
  },
  {
    id: 'B', dir: 'B-invoice-to-pay', name: 'Invoice to pay', goal: 'pay',
    about: 'An invoice, the supply agreement, an amendment and the delivery note.',
    files: ['Supply agreement EQ-2026-207.docx', 'Amendment No. 1 to EQ-2026-207.docx', 'Delivery note DN-5521.docx', 'Invoice INV-20418.xlsx'],
  },
  {
    id: 'C', dir: 'C-university-order', name: 'University order', goal: 'sign',
    about: 'An order to send students abroad, the student list and the scholarship table.',
    files: ['Order 118-S exchange semester.docx', 'Student list 118-S.xlsx', 'Scholarship table 118-S.xlsx'],
  },
  {
    id: 'D', dir: 'D-clean-folder', name: 'Clean folder', goal: 'sign',
    about: 'Five documents of one purchase that agree. The agent must not raise a false alarm here.',
    files: ['Contract LF-2027-009.docx', 'Price schedule LF-2027-009.xlsx', 'Purchase order PO-3307.docx', 'Invoice HF-771 advance.docx', 'Purchasing rules.docx'],
  },
];

export async function openDemo(folder) {
  return Promise.all(folder.files.map(async (name) => {
    const r = await fetch(['demo', folder.dir, name].map(encodeURIComponent).join('/'));
    if (!r.ok) throw new Error(`"${name}" was not found on this site (${r.status}).`);
    return { name, bytes: new Uint8Array(await r.arrayBuffer()) };
  }));
}

export const MAX_FILES = 30;
const skip = (name) => /^(?:~\$|\.)|^(?:thumbs\.db|desktop\.ini)$/i.test(name);

export async function takeFiles(list) {
  const files = [...list].filter((f) => !skip(f.name));
  const taken = files.slice(0, MAX_FILES);
  const out = [];
  for (const f of taken) {
    // A file over the limit is not loaded into memory. The agent gets a stand-in of a size that it refuses.
    out.push({ name: f.name, bytes: f.size > LIMITS.fileBytes ? new Uint8Array(LIMITS.fileBytes + 1) : new Uint8Array(await f.arrayBuffer()) });
  }
  return { files: out, left: files.slice(MAX_FILES).map((f) => f.name) };
}

// Files and folders that were dropped. A folder is read to the end, but not more than 200 entries.
export async function dropped(data) {
  const entries = [...(data.items ?? [])].map((i) => (i.kind === 'file' ? i.webkitGetAsEntry?.() : null)).filter(Boolean);
  if (!entries.some((e) => e.isDirectory)) return [...data.files];
  const out = [];
  const walk = async (e) => {
    if (out.length >= 200) return;
    if (e.isFile) { out.push(await new Promise((ok, no) => e.file(ok, no))); return; }
    const reader = e.createReader();
    for (;;) {
      const part = await new Promise((ok, no) => reader.readEntries(ok, no));
      if (!part.length) return;
      for (const x of part) await walk(x);
    }
  };
  for (const e of entries) await walk(e);
  return out;
}
