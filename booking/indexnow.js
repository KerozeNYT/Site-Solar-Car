/**
 * IndexNow: Bing (and the other engines of the protocol: Yandex, Seznam, Naver, Yep) told of the
 * site's pages that changed, so they come back to read them without waiting for their next visit.
 * Bing's index also serves Copilot and part of ChatGPT's answers (docs/ANNUAIRES.md).
 *
 * Every day (cron '0 16 * * *', booking/worker.js): the site's sitemap is read, and the pages whose
 * <lastmod> is today or yesterday (UTC) are sent in one request. <lastmod> is the day a page's
 * content last changed (scripts/render.mjs, content/lastmod.json), not the build date, so a day
 * without change sends nothing. A page changed in the morning is sent twice (that day and the
 * next): harmless, and nothing has to be remembered between two runs.
 *
 * The key (INDEXNOW_KEY, booking/wrangler.toml) is public by design: the engines check it at
 * https://www.solarcar37.fr/<key>.txt (public/<key>.txt), which proves the site is ours.
 *
 * Off since 15 December 2026 (no INDEXNOW_KEY in booking/wrangler.toml: { skipped: 'no key' }):
 * Cloudflare's Crawler Hints, on for the zone since 8 December, already sends the changed pages to
 * IndexNow, and the two together were refused (429).
 */

const ENDPOINT = 'https://api.indexnow.org/indexnow';

/** the pages of a sitemap changed on `days` (YYYY-MM-DD strings) */
export function changedUrls(xml, days) {
  const want = new Set(days);
  const out = [];
  for (const m of String(xml).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(m[1])?.[1];
    const mod = /<lastmod>\s*(\d{4}-\d{2}-\d{2})/.exec(m[1])?.[1];
    if (loc && mod && want.has(mod)) out.push(loc.replace(/&amp;/g, '&'));
  }
  return out;
}

/** today and yesterday (UTC) of a time in ms */
export function lastTwoDays(t) {
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);
  return [day(t), day(t - 86400000)];
}

export async function indexNow(env, t = Date.now()) {
  const key = env.INDEXNOW_KEY;
  const site = env.SITE_URL;
  if (!key || !site) return { skipped: 'no key' };
  const res = await fetch(`${site}/sitemap.xml`, { cf: { cacheTtl: 0 } });
  if (!res.ok) return { error: `sitemap ${res.status}` };
  const urls = changedUrls(await res.text(), lastTwoDays(t));
  if (!urls.length) return { sent: 0 };
  const host = new URL(site).host;
  const answer = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList: urls.slice(0, 10000) }),
  });
  // 200 and 202: received; 403: the key file was not found; 422: a URL not of this host
  return { sent: urls.length, status: answer.status };
}
