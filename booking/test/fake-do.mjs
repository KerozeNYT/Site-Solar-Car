// A Durable Object namespace on this machine: the real class on an in-memory SQLite database
// (node:sqlite), behind the same `sql.exec(query, ...bindings)` call Cloudflare gives a
// SQLite-backed Durable Object (like fake-stats.mjs, for any class).
import { DatabaseSync } from 'node:sqlite';

// env: the settings the object is given (a function: read at each use, for an env object that
// holds the namespace itself)
export function fakeDO(Class, env) {
  const settings = typeof env === 'function' ? new Proxy({}, { get: (_, k) => env()?.[k], has: (_, k) => k in (env() || {}) }) : env;
  const cursor = (rows) => ({ toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() });
  // an instance a name (and a jurisdiction): its own database, made when first asked for
  const made = new Map();
  const instance = (key) => {
    if (made.has(key)) return made.get(key);
    const db = new DatabaseSync(':memory:');
    const sql = {
      exec(query, ...raw) {
        // Cloudflare takes an ArrayBuffer for a BLOB; node:sqlite a Uint8Array
        const bindings = raw.map((b) => (b instanceof ArrayBuffer ? new Uint8Array(b) : b));
        const st = db.prepare(query);
        if (/^\s*(select|with)\b/i.test(query)) return cursor(st.all(...bindings).map((r) => ({ ...r })));
        st.run(...bindings);
        return cursor([]);
      },
    };
    const one = { db, object: new Class({ storage: { sql } }, settings) };
    made.set(key, one);
    return one;
  };
  const space = (jur) => ({
    idFromName: (name) => `${jur}:${name}`,
    // (no id: the first instance, as the tests written before the instances had names ask for it)
    get: (id) => ({ fetch: (input, init) => instance(id ?? ':solarcar37').object.fetch(input instanceof Request ? input : new Request(input, init)) }),
    jurisdiction: (j) => space(j),
    // the database of an instance (the tests read it directly)
    dbOf: (name) => instance(`${jur}:${name}`).db,
  });
  const main = space('');
  return {
    ...main,
    // the first instance of the tests (« solarcar37 », no jurisdiction)
    get db() {
      return instance(':solarcar37').db;
    },
  };
}
