// The workshop's database moved to another instance (booking/move.js): every row copied and
// checked, the id counters kept, the requests waiting at the door then sent to the new instance;
// a database in use never written over; a move stopped half-way changes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { Atelier, db, atelierStub } from '../store.js';
import { fakeDO } from './fake-do.mjs';

const SELF = 'https://atelier.solarcar37.fr';
const KEY = 'cle-de-test';
const env = { MOVE_KEY: KEY, ATELIER_SECRET: 'secret-de-test', ATELIER: fakeDO(Atelier, () => env) };
const oldDb = () => env.ATELIER.db;
const newDb = () => env.ATELIER.jurisdiction('eu').dbOf('solarcar37');
const move = async (body, key = KEY) => {
  const res = await worker.fetch(new Request(`${SELF}/api/deplacer`, { method: 'POST', headers: { 'x-move-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
  return res.status === 200 ? res.json() : { status: res.status };
};
const dump = (d) => {
  const out = {};
  for (const t of d.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'move_flags' ORDER BY name").all())
    out[t.name] = d.prepare(`SELECT rowid AS __n, * FROM "${t.name}" ORDER BY rowid`).all().map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v instanceof Uint8Array ? `blob:${Buffer.from(v).toString('base64')}` : v])));
  out.sqlite_sequence = d.prepare('SELECT name, seq FROM sqlite_sequence ORDER BY name').all().map((r) => ({ ...r }));
  return out;
};

test('the database is filled (clients, a file of 3 MB, text with accents and emoji, ids with holes)', async () => {
  const now = Date.now();
  // the real routes first (the tables as the code makes them), then rows straight in
  await db(env, 'setting/set', { key: 'signature', value: `data:image/png;base64,${'A'.repeat(5000)}` });
  const d = oldDb();
  const ins = d.prepare('INSERT INTO clients (first, last, email, phone, vehicles, plate, origin, created, last_seen, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 950; i++) ins.run(`Prénom${i}`, `Nom ${i} — éàü 🚗`, `client${i}@example.com`, `06 00 00 ${String(i).padStart(4, '0')}`, 'Peugeot 308 (2021)', `AB-${i}-CD`, 'import fichier', now - i, now, i % 7 ? '' : 'Une note\nsur deux lignes « entre guillemets »');
  // ids with holes: the last clients deleted (their numbers must never be given again)
  d.prepare('DELETE FROM clients WHERE id > 940').run();
  d.prepare('DELETE FROM clients WHERE id IN (3, 500)').run();
  // files: one of 1.9 MB, several small ones (pieces of several rows), bytes of every value
  const big = new Uint8Array(1_900_000).map((_, i) => (i * 31 + 7) % 256);
  const file = d.prepare('INSERT INTO files (request_id, name, type, size, data) VALUES (?, ?, ?, ?, ?)');
  file.run(1, 'photo-grande.jpg', 'image/jpeg', big.length, big);
  for (let i = 0; i < 9; i++) file.run(1, `photo-${i}.jpg`, 'image/jpeg', 400_000, new Uint8Array(400_000).fill(i * 20 + 1));
  d.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('nombre', '12.5');
  assert.equal(d.prepare('SELECT COUNT(*) AS n FROM clients').get().n, 938);
});

test('the address of the move does not exist without its key; a database in use takes no copy', async () => {
  assert.equal((await move({ do: 'state' }, 'mauvaise')).status, 404);
  const before = dump(oldDb());
  const r = await (await atelierStub(env, '').fetch('https://atelier/move/begin', { method: 'POST', body: '{}' })).json();
  assert.equal(r.ok, false);
  assert.match(r.error, /contient déjà des données/);
  assert.deepEqual(dump(oldDb()), before);
});

test('a move stopped half-way changes nothing: the old database serves again', async () => {
  const before = dump(oldDb());
  assert.equal((await move({ do: 'start' })).ok, true);
  const s = await move({ do: 'step', pieces: 1 });
  assert.equal(s.ok, true);
  assert.equal(s.done, false);
  // not all copied: it cannot be finished
  assert.match((await move({ do: 'finish' })).error, /reste des tables/);
  assert.equal((await move({ do: 'abort' })).ok, true);
  assert.equal((await db(env, 'setting/get', { key: 'nombre' })).value, 12.5);
  assert.deepEqual(dump(oldDb()), before);
  // a step without a start is refused
  assert.match((await move({ do: 'step' })).error, /pas commencé/);
});

test('the move: every row and every byte on the new instance, the id counters kept; the requests wait, then go to the new one', async () => {
  const before = dump(oldDb());
  const start = await move({ do: 'start' });
  assert.equal(start.ok, true);
  // a request arriving while the door is closed waits (it is answered once the move is over)
  let answered = false;
  const waiting = db(env, 'setting/get', { key: 'nombre' }).then((r) => ((answered = true), r));
  let n = 0;
  for (;;) {
    const s = await move({ do: 'step', pieces: 3 });
    assert.equal(s.ok, true, s.error);
    n++;
    if (s.done) break;
    assert.ok(n < 200);
  }
  assert.ok(n > 2, 'several calls');
  assert.equal(answered, false);
  const fin = await move({ do: 'finish' });
  assert.equal(fin.ok, true, fin.error);
  assert.equal(fin.moved, 'eu');
  // the request that waited: answered by the new instance
  assert.equal((await waiting).value, 12.5);
  // the copy: the same rows, the same bytes, the same counters
  const copy = dump(newDb());
  assert.deepEqual(Object.keys(copy), Object.keys(before));
  for (const t of Object.keys(before)) assert.deepEqual(copy[t], before[t], t);
  assert.equal(copy.files[0].data.length, before.files[0].data.length);
  // the old one is left as it was (a spare copy), and says where the database went
  assert.deepEqual(dump(oldDb()), before);
  const gone = await atelierStub(env, '').fetch('https://atelier/setting/get', { method: 'POST', body: '{"key":"nombre"}' });
  assert.equal(gone.status, 410);
  assert.equal(gone.headers.get('x-moved'), 'eu');
  // what is written now goes to the new instance; a new client takes the next number (941 was
  // deleted before the move: never given again)
  await db(env, 'setting/set', { key: 'apres', value: 'oui' });
  assert.equal(newDb().prepare("SELECT value FROM settings WHERE key = 'apres'").get().value, '"oui"');
  assert.equal(oldDb().prepare("SELECT value FROM settings WHERE key = 'apres'").get(), undefined);
  newDb().prepare("INSERT INTO clients (first, last, email, created, last_seen) VALUES ('Après', 'Déplacement', 'apres@example.com', 1, 1)").run();
  assert.equal(newDb().prepare("SELECT id FROM clients WHERE email = 'apres@example.com'").get().id, 951);
  // the state, as the address of the move tells it
  const st = await move({ do: 'state' });
  assert.equal(st.old.moved, 'eu');
  assert.ok(st.new.live);
  // moved once: not again, and the new instance takes no other copy
  assert.match((await move({ do: 'start' })).error, /Déjà déplacée/);
  const again = await (await atelierStub(env, 'eu').fetch('https://atelier/move/begin', { method: 'POST', body: '{}' })).json();
  assert.match(again.error, /en service/);
  assert.equal(newDb().prepare('SELECT COUNT(*) AS n FROM clients').get().n, 939);
});

test('with the name of the instance in use set (after the move), the requests go straight to it', async () => {
  env.ATELIER_BASE = 'eu';
  assert.equal((await db(env, 'setting/get', { key: 'apres' })).value, 'oui');
  delete env.ATELIER_BASE;
});
