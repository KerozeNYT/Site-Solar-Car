// A SQLite Durable Object moved to another instance (another region of the network): every table
// copied row for row, each piece read back and compared on arrival, the counters of the ids kept;
// then the old instance answers « moved » for good and is left as it was (a spare copy).
// Generic: any class whose state is `state.storage.sql`. Used by booking/store.js (the workshop's
// database, moved from the United States to Europe, 26 November 2026).
//
// The steps, driven from outside (booking/worker.js, a keyed address), all on the OLD instance:
//   move/start   the door closed (the other requests wait), the new instance emptied
//   move/step    pieces copied (as many as one call may send), until { done }
//   move/finish  the tables counted on both sides, the id counters set; equal: the new instance is
//                « live », the old one « moved »; else the door opens again, nothing changed
// A request reaching a moved instance gets 410: the caller sends it to the new one (store.js).

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** the markers of the move, in a table of their own (never copied): 'receiving', 'live', 'to' */
export const FLAGS = 'move_flags';
export function flagsOf(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS ${FLAGS} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  return {
    flag: (key) => sql.exec(`SELECT value FROM ${FLAGS} WHERE key = ?`, key).toArray()[0]?.value || '',
    setFlag: (key, value) => sql.exec(`INSERT INTO ${FLAGS} (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, key, String(value)),
  };
}
/** the pieces: rows a call for a plain table, bytes at most a piece (rows are 2 MB at most) */
const ROWS = 400;
const BYTES = 3_500_000;

const toB64 = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** a value as it travels (a BLOB as { b: base64 }) and back */
const enc = (v) => (v instanceof ArrayBuffer ? { b: toB64(new Uint8Array(v)) } : ArrayBuffer.isView(v) ? { b: toB64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) } : typeof v === 'bigint' ? Number(v) : v);
const dec = (v) => (v && typeof v === 'object' && typeof v.b === 'string' ? fromB64(v.b).buffer : v);
const size = (v) => (v == null ? 4 : typeof v === 'string' ? v.length : typeof v === 'object' ? v.b.length : 12);

async function sha(text) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...d].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** the tables of a database: [{ name, cols, key (the column that is the row's own number, else '') }] */
export function tablesOf(sql) {
  return sql
    .exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")
    .toArray()
    // (the markers of the move itself stay where they are)
    .filter((t) => NAME.test(t.name) && t.name !== FLAGS)
    .map((t) => {
      const cols = sql.exec(`SELECT name, type, pk FROM pragma_table_info('${t.name}')`).toArray().filter((c) => NAME.test(c.name));
      const pks = cols.filter((c) => c.pk);
      return { name: t.name, cols: cols.map((c) => c.name), key: pks.length === 1 && /^INTEGER$/i.test(pks[0].type || '') ? pks[0].name : '', heavy: cols.some((c) => /BLOB/i.test(c.type || '')) };
    });
}

/** rows of a table after a row number, as they travel: [[rowid, ...values]] (a piece: BYTES at most) */
export function readRows(sql, t, after, { limit = ROWS, upTo = 0 } = {}) {
  const out = [];
  let bytes = 0;
  let last = after;
  // a heavy table (photos, files): a few rows at a time, read again from where the piece stopped
  const page = t.heavy ? 6 : limit;
  for (;;) {
    const rows = upTo ? sql.exec(`SELECT rowid AS "__n", * FROM "${t.name}" WHERE rowid > ? AND rowid <= ? ORDER BY rowid LIMIT ?`, last, upTo, page).toArray() : sql.exec(`SELECT rowid AS "__n", * FROM "${t.name}" WHERE rowid > ? ORDER BY rowid LIMIT ?`, last, page).toArray();
    for (const r of rows) {
      const row = [Number(r.__n), ...t.cols.map((c) => enc(r[c]))];
      const n = row.reduce((a, v) => a + size(v), 0);
      if (out.length && bytes + n > BYTES) return { rows: out, last, more: true };
      out.push(row);
      bytes += n;
      last = row[0];
    }
    if (rows.length < page) return { rows: out, last, more: false };
    if (out.length >= limit || bytes >= BYTES) return { rows: out, last, more: true };
  }
}

/** the same text for the same rows on both sides (what is compared) */
const canon = (rows) => JSON.stringify(rows);

/** rows written into a table, their row numbers kept */
export function writeRows(sql, t, rows) {
  // the row's own number: the key column when the table has one, the hidden rowid otherwise
  const names = t.key ? t.cols : ['rowid', ...t.cols];
  const q = `INSERT INTO "${t.name}" (${names.map((c) => `"${c}"`).join(', ')}) VALUES (${names.map(() => '?').join(', ')})`;
  for (const row of rows) {
    const vals = row.slice(1).map(dec);
    sql.exec(q, ...(t.key ? vals : [row[0], ...vals]));
  }
}

/** every table emptied (the new instance, before it receives the copy), the id counters too */
export function wipe(sql) {
  for (const t of tablesOf(sql)) sql.exec(`DELETE FROM "${t.name}"`);
  try {
    sql.exec('DELETE FROM sqlite_sequence');
  } catch {}
}

/** the counters of the automatic ids (so that a number given once is never given again) */
export function sequences(sql) {
  try {
    return sql.exec('SELECT name, seq FROM sqlite_sequence ORDER BY name').toArray().map((r) => [r.name, Number(r.seq)]);
  } catch {
    return [];
  }
}
export function setSequences(sql, list) {
  for (const [name, seq] of list) {
    if (!NAME.test(name)) continue;
    const has = sql.exec('SELECT seq FROM sqlite_sequence WHERE name = ?', name).toArray()[0];
    if (has) sql.exec('UPDATE sqlite_sequence SET seq = ? WHERE name = ?', seq, name);
    else sql.exec('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)', name, seq);
  }
}

/** the rows of each table and the highest row number (what both sides must agree on at the end) */
export function census(sql) {
  return tablesOf(sql).map((t) => {
    const r = sql.exec(`SELECT COUNT(*) AS n, COALESCE(MAX(rowid), 0) AS top FROM "${t.name}"`).toArray()[0];
    return [t.name, Number(r.n), Number(r.top)];
  });
}

// ---------------------------------------------------------------- the new instance (it receives)
/**
 * A request of the move reaching the instance that receives: 'move/begin' { tables } (emptied),
 * 'move/put' { table, cols, heavy, rows, sha } (written, read back, compared), 'move/end' { census,
 * sequences } (counted; equal: live). `flag` / `setFlag`: flagsOf(sql). `blank()`: true while the
 * instance holds nothing of its own (the class knows). Returns the answer, or null when not one.
 *
 * A database in use is never written over: only an instance that was blank at its first
 * 'move/begin' (marked « receiving » then) and is not live yet takes a copy.
 */
export async function receive(sql, path, b, { flag, setFlag, blank }) {
  if (path === 'move/census') return { census: census(sql), sequences: sequences(sql), live: flag('live'), receiving: flag('receiving'), moved: flag('to') };
  if (!['move/begin', 'move/put', 'move/end'].includes(path)) return null;
  if (flag('live') || flag('to')) return { ok: false, error: 'Cette base est en service : elle ne reçoit pas de copie.' };
  if (path === 'move/begin') {
    if (!flag('receiving') && !blank()) return { ok: false, error: 'Cette base contient déjà des données : elle ne reçoit pas de copie.' };
    setFlag('receiving', Date.now());
    wipe(sql);
    // a table the sender still holds and this version no longer makes: made as it was there
    const mine = new Set(tablesOf(sql).map((t) => t.name));
    for (const t of b.tables || []) if (NAME.test(t.name) && !mine.has(t.name) && /^CREATE TABLE /i.test(t.sql || '')) sql.exec(t.sql);
    return { ok: true, tables: tablesOf(sql).map((t) => t.name) };
  }
  if (!flag('receiving')) return { ok: false, error: 'Cette base n’attend pas de copie.' };
  if (path === 'move/put') {
    const local = tablesOf(sql).find((x) => x.name === b.table);
    if (!local) return { ok: false, error: `Table inconnue ici : ${b.table}` };
    const cols = (b.cols || []).filter((c) => NAME.test(c));
    if (cols.length !== local.cols.length || cols.some((c) => !local.cols.includes(c))) return { ok: false, error: `Colonnes différentes pour ${b.table}` };
    // the sender's order of columns (a table altered over time has them in another order here)
    const t = { name: local.name, cols, key: local.key, heavy: !!b.heavy };
    const rows = b.rows || [];
    if (!rows.length) return { ok: true, n: 0 };
    writeRows(sql, t, rows);
    // read back what was written, exactly these rows, and compare
    const back = readRows(sql, t, rows[0][0] - 1, { limit: rows.length + 1, upTo: rows.at(-1)[0] });
    const got = await sha(canon(back.rows));
    return got === b.sha && back.rows.length === rows.length ? { ok: true, n: rows.length } : { ok: false, error: `Copie différente pour ${b.table} (lignes ${rows[0][0]} à ${rows.at(-1)[0]})` };
  }
  // the end: the id counters set, then the count of each table compared with the sender's
  setSequences(sql, b.sequences || []);
  const mine = census(sql);
  const same = JSON.stringify(mine) === JSON.stringify(b.census) && JSON.stringify(sequences(sql)) === JSON.stringify(b.sequences || []);
  if (!same) return { ok: false, error: 'Le compte des lignes diffère à l’arrivée.', census: mine, sequences: sequences(sql) };
  setFlag('live', Date.now());
  return { ok: true, census: mine };
}

// ---------------------------------------------------------------- the old instance (it sends)
/**
 * The sender's state, kept in memory while the move runs (lost if the instance sleeps: the move is
 * then started again, the door having opened by itself): { to, at: [table index, last row], sent }.
 */
export function mover() {
  return { on: false, until: 0, at: [0, 0], sent: 0, wait: null, open: null, to: '' };
}
/** the door opened again (the move done, stopped, or left half-way too long) */
export function reopen(m) {
  m.on = false;
  m.until = 0;
  if (m.open) m.open();
  m.wait = m.open = null;
}

/**
 * One step of the move on the old instance. `send(path, body)` posts to the new instance.
 * 'move/start' { minutes }: the door closed for that long at most; 'move/step' { pieces }: that
 * many pieces copied; 'move/finish'; 'move/abort'. Returns the answer, or null when not one.
 */
export async function give(sql, path, b, m, { send, flag, setFlag, name }) {
  if (!['move/start', 'move/step', 'move/finish', 'move/abort', 'move/plan'].includes(path)) return null;
  if (path !== 'move/plan' && flag('to')) return { ok: false, error: 'Déjà déplacée.', moved: flag('to') };
  // (a door left closed too long has opened: what was copied is no longer sure)
  if (m.on && Date.now() >= m.until) reopen(m);
  const open = () => reopen(m);
  if (path === 'move/plan') {
    const out = tablesOf(sql).map((t) => {
      const r = sql.exec(`SELECT COUNT(*) AS n, COALESCE(SUM(${t.cols.map((c) => `COALESCE(LENGTH(CAST("${c}" AS BLOB)), 0)`).join(' + ')}), 0) AS bytes FROM "${t.name}"`).toArray()[0];
      return [t.name, Number(r.n), Number(r.bytes)];
    });
    return { tables: out, rows: out.reduce((a, x) => a + x[1], 0), bytes: out.reduce((a, x) => a + x[2], 0) };
  }
  if (path === 'move/abort') {
    open();
    return { ok: true };
  }
  try {
    if (path === 'move/start') {
      const ddl = sql.exec("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").toArray().filter((t) => t.name !== FLAGS);
      const r = await send('move/begin', { tables: ddl });
      if (!r.ok) return r;
      m.on = true;
      m.until = Date.now() + Math.min(10, Math.max(1, Number(b.minutes) || 3)) * 60000;
      m.at = [0, 0];
      m.sent = 0;
      m.wait = new Promise((ok) => (m.open = ok));
      return { ok: true, tables: census(sql), to: name };
    }
    if (!m.on) return { ok: false, error: 'Le déplacement n’est pas commencé (ou a été interrompu) : recommencez par move/start.' };
    if (path === 'move/step') {
      const all = tablesOf(sql);
      let pieces = Math.min(40, Math.max(1, Number(b.pieces) || 20));
      while (pieces > 0 && m.at[0] < all.length) {
        const t = all[m.at[0]];
        const r = readRows(sql, t, m.at[1]);
        if (r.rows.length) {
          const out = await send('move/put', { table: t.name, cols: t.cols, heavy: t.heavy, rows: r.rows, sha: await sha(canon(r.rows)) });
          if (!out.ok) throw new Error(out.error || 'copie refusée');
          m.sent += r.rows.length;
          pieces--;
        }
        m.at = r.more ? [m.at[0], r.last] : [m.at[0] + 1, 0];
      }
      return { ok: true, done: m.at[0] >= all.length, table: all[m.at[0]]?.name || '', sent: m.sent };
    }
    // move/finish
    if (m.at[0] < tablesOf(sql).length) return { ok: false, error: 'Il reste des tables à copier.' };
    const mine = census(sql);
    const out = await send('move/end', { census: mine, sequences: sequences(sql) });
    if (!out.ok) throw new Error(`${out.error || 'vérification refusée'} ${JSON.stringify(out.census || '')}`);
    // from here every request is sent to the new instance
    setFlag('to', name);
    open();
    return { ok: true, moved: name, rows: m.sent, census: mine };
  } catch (err) {
    open();
    return { ok: false, error: `Déplacement interrompu, rien n’a changé : ${err.message}` };
  }
}
