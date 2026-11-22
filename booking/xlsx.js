// A client file read as rows of cells (strings): an Excel workbook (.xlsx, a zip of XML files; its
// first sheet) or a CSV text (; , or tab). No library: the zip's own index, the platform's deflate
// (DecompressionStream), a few regular expressions for the XML. Old .xls files (binary) are not
// read: saved as .xlsx from Excel, they are.

const utf8 = new TextDecoder();

/** the files of a zip that `want` keeps, inflated */
async function unzip(u8, want) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let end = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error('zip');
  const n = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const out = {};
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const skip = dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = utf8.decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + skip;
    if (!want(name)) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = u8.subarray(start, start + size);
    if (method === 0) out[name] = raw;
    else if (method === 8) out[name] = new Uint8Array(await new Response(new Response(raw).body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  return out;
}

const unxml = (s) =>
  String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
/** the text of a rich string: its <t> runs (not the phonetic guides) */
const textOf = (xml) => [...String(xml).replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join('');
const attr = (s, k) => (s.match(new RegExp(`\\b${k}="([^"]*)"`)) || [])[1];
/** « C12 » → 2 (columns from 0) */
const colOf = (ref) => [...String(ref).replace(/\d+$/, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
/** an Excel day number → « 2024-03-15 » */
const excelDate = (n) => new Date(Math.round((Number(n) - 25569) * 86400000)).toISOString().slice(0, 10);

/** the first sheet of a workbook, as rows of strings (dates as YYYY-MM-DD) */
export async function readXlsx(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const files = await unzip(u8, (n) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)$/.test(n));
  const text = (n) => (files[n] ? utf8.decode(files[n]) : '');
  const book = text('xl/workbook.xml');
  if (!book) throw new Error('xlsx');
  // the first sheet of the workbook (its order, not its file name)
  const rid = attr((book.match(/<sheet\b[^>]*>/) || [''])[0], 'r:id');
  const rel = [...text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => attr(r, 'Id') === rid);
  const target = rel ? attr(rel, 'Target') : 'worksheets/sheet1.xml';
  const sheet = text(target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`) || text(Object.keys(files).find((n) => n.startsWith('xl/worksheets/')) || '');
  const shared = [...text('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  // the styles that show a number as a date
  const styles = text('xl/styles.xml');
  const custom = Object.fromEntries([...styles.matchAll(/<numFmt\b[^>]*>/g)].map((m) => [attr(m[0], 'numFmtId'), unxml(attr(m[0], 'formatCode') || '')]));
  const xfs = [...((styles.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/) || [''])[0].matchAll(/<xf\b[^>]*>/g))].map((m) => Number(attr(m[0], 'numFmtId') || 0));
  const isDate = (s) => {
    const id = xfs[Number(s) || 0];
    if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return true;
    const code = custom[id];
    return !!code && /[dy]|m{3,}/i.test(code.replace(/\[[^\]]*\]|"[^"]*"/g, '')) && !/^[#0.,\s%]+$/.test(code);
  };
  const rows = [];
  for (const rm of sheet.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const at = Number(attr(rm[1], 'r')) - 1;
    const row = [];
    let next = 0;
    for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = cm[1];
      const inner = cm[2] || '';
      const i = attr(a, 'r') ? colOf(attr(a, 'r')) : next;
      next = i + 1;
      const t = attr(a, 't') || 'n';
      const v = unxml((inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/) || [])[1] ?? '');
      let s = '';
      if (t === 's') s = shared[Number(v)] ?? '';
      else if (t === 'inlineStr') s = textOf(inner);
      else if (t === 'b') s = v === '1' ? 'VRAI' : v === '0' ? 'FAUX' : '';
      else if (t === 'n' && v !== '' && isDate(attr(a, 's'))) s = excelDate(v);
      else if (t === 'n' && /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(v)) s = String(Number(v));
      else s = v;
      row[i] = s.trim();
    }
    rows[Number.isInteger(at) && at >= 0 ? at : rows.length] = Array.from(row, (x) => x ?? '');
  }
  return Array.from(rows, (r) => r || []);
}

/** a CSV text (Excel's in France: « ; »), with its quotes; the separator guessed on line 1 */
export function readCsv(text) {
  const s = String(text).replace(/^﻿/, '');
  const first = s.split(/\r?\n/, 1)[0];
  const sep = [';', '\t', ','].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) rows.push([...row, cell.trim()]);
  // an apostrophe put before « = + - @ » by our own export
  return rows.map((r) => r.map((c) => c.replace(/^'(?=[=+\-@])/, '')));
}

/** bytes in UTF-8, else Windows-1252 (an old Excel's CSV) */
export function decodeText(u8) {
  const t = utf8.decode(u8);
  if (!t.includes('�')) return t;
  const cp = { 0x80: '€', 0x82: '‚', 0x84: '„', 0x85: '…', 0x8c: 'Œ', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x96: '–', 0x97: '—', 0x9c: 'œ' };
  return Array.from(u8, (b) => cp[b] || String.fromCharCode(b)).join('');
}

/** a file as rows: by its name and its first bytes (a zip starts « PK ») */
export async function readTable(name, u8) {
  if (u8[0] === 0x50 && u8[1] === 0x4b) return readXlsx(u8);
  if (u8[0] === 0xd0 && u8[1] === 0xcf) throw new Error('xls');
  if (/\.xlsx?$/i.test(name)) throw new Error('xls');
  return readCsv(decodeText(u8));
}
