// IndexNow (booking/indexnow.js): the pages of the sitemap changed today or yesterday, sent in one
// request with the site's key; nothing sent on a day without change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { changedUrls, lastTwoDays, indexNow } from '../indexnow.js';

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://www.solarcar37.fr/</loc><lastmod>2026-12-13</lastmod><priority>1.0</priority><image:image><image:loc>https://www.solarcar37.fr/img/a.jpg</image:loc></image:image></url>
  <url><loc>https://www.solarcar37.fr/vitres-teintees/</loc><lastmod>2026-12-12</lastmod></url>
  <url><loc>https://www.solarcar37.fr/ciel-etoile/</loc><lastmod>2026-12-09</lastmod></url>
  <url><loc>https://www.solarcar37.fr/sans-date/</loc></url>
</urlset>`;

test('the pages changed on the days asked, images left out', () => {
  assert.deepEqual(changedUrls(sitemap, ['2026-12-13', '2026-12-12']), ['https://www.solarcar37.fr/', 'https://www.solarcar37.fr/vitres-teintees/']);
  assert.deepEqual(changedUrls(sitemap, ['2026-12-01']), []);
});

test('today and yesterday, in UTC', () => {
  assert.deepEqual(lastTwoDays(Date.UTC(2026, 11, 13, 16)), ['2026-12-13', '2026-12-12']);
  assert.deepEqual(lastTwoDays(Date.UTC(2027, 0, 1, 16)), ['2027-01-01', '2026-12-31']);
});

test('one request with the key and its address; none without a change or a key', async () => {
  const env = { SITE_URL: 'https://www.solarcar37.fr', INDEXNOW_KEY: 'abc123' };
  const calls = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith('/sitemap.xml')) return new Response(sitemap);
    return new Response('', { status: 202 });
  };
  try {
    assert.deepEqual(await indexNow(env, Date.UTC(2026, 11, 13, 16)), { sent: 2, status: 202 });
    const post = calls.find((c) => c.url === 'https://api.indexnow.org/indexnow');
    assert.equal(post.init.method, 'POST');
    assert.deepEqual(JSON.parse(post.init.body), {
      host: 'www.solarcar37.fr',
      key: 'abc123',
      keyLocation: 'https://www.solarcar37.fr/abc123.txt',
      urlList: ['https://www.solarcar37.fr/', 'https://www.solarcar37.fr/vitres-teintees/'],
    });
    calls.length = 0;
    assert.deepEqual(await indexNow(env, Date.UTC(2026, 11, 25, 16)), { sent: 0 });
    assert.equal(calls.length, 1);
    assert.deepEqual(await indexNow({ SITE_URL: env.SITE_URL }), { skipped: 'no key' });
  } finally {
    globalThis.fetch = real;
  }
});
