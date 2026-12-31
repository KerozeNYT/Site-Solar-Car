// In-memory Google Calendar and Stripe for the booking server's tests and its local dev server:
// globalThis.fetch is wrapped, calls to Google and Stripe are answered here, the rest passes.
export function installFakes(calendars, { checkoutUrl = () => 'https://checkout.stripe.com/c/pay/x' } = {}) {
  const cal = Object.fromEntries(Object.values(calendars).map((id) => [id, []]));
  const sessions = new Map();
  const mails = [];
  // resend.fail: the next n e-mails answered 500; resend.refuse(mail): a 4xx status to answer it with
  const resend = { fail: 0, refuse: null };
  const drive = { files: {} };
  let nextId = 1;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const method = init.method || 'GET';
    // an e-mail with files (mail.js jsonWithFiles) goes as bytes
    const body = init.body instanceof Uint8Array ? new TextDecoder().decode(init.body) : init.body;
    const ok = (j, status = 200) => new Response(j == null ? null : JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
    if (url.host === 'oauth2.googleapis.com') {
      const assertion = new URLSearchParams(body).get('assertion');
      if (assertion.split('.').length !== 3) throw new Error('bad assertion');
      return ok({ access_token: 'ya29.test', expires_in: 3600 });
    }
    // Google Drive: the files of the rushes folder (drive.files: { folderId: [files] })
    if (url.host === 'www.googleapis.com' && url.pathname === '/drive/v3/files') {
      const id = (url.searchParams.get('q').match(/^'([^']+)' in parents/) || [])[1];
      if (!drive.files[id]) return ok({ error: { message: 'File not found' } }, 404);
      return ok({ files: drive.files[id] });
    }
    if (url.host === 'www.googleapis.com') {
      const p = url.pathname.replace('/calendar/v3', '');
      if (p === '/freeBusy') {
        const j = JSON.parse(body);
        const calendars = {};
        for (const { id } of j.items) calendars[id] = { busy: (cal[id] || []).filter((e) => e.status !== 'cancelled').map((e) => ({ start: e.start.dateTime, end: e.end.dateTime })) };
        return ok({ calendars });
      }
      const m = /^\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/.exec(p);
      const c = decodeURIComponent(m[1]);
      const id = m[2] && decodeURIComponent(m[2]);
      const list = cal[c];
      if (method === 'POST') {
        const ev = { id: `ev${nextId++}`, status: 'confirmed', ...JSON.parse(body) };
        list.push(ev);
        return ok(ev);
      }
      if (method === 'GET' && !id) {
        const [k, v] = (url.searchParams.get('privateExtendedProperty') || '').split('=');
        // like Google: timeMin bounds the end of the events, timeMax their start
        const min = Date.parse(url.searchParams.get('timeMin') || '') || -Infinity;
        const max = Date.parse(url.searchParams.get('timeMax') || '') || Infinity;
        const within = (e) => !e.start?.dateTime || (Date.parse(e.end.dateTime) > min && Date.parse(e.start.dateTime) < max);
        const items = list.filter((e) => (!k || e.extendedProperties?.private?.[k] === v) && within(e));
        if (url.searchParams.get('orderBy') === 'startTime') items.sort((a, b) => Date.parse(a.start?.dateTime || a.start?.date) - Date.parse(b.start?.dateTime || b.start?.date));
        return ok({ items });
      }
      const ev = list.find((e) => e.id === id);
      if (!ev) return ok({ error: { message: 'Not Found' } }, 404);
      if (method === 'GET') return ok(ev);
      if (method === 'PATCH') {
        Object.assign(ev, JSON.parse(body));
        return ok(ev);
      }
      if (method === 'DELETE') {
        list.splice(list.indexOf(ev), 1);
        return new Response(null, { status: 204 });
      }
    }
    if (url.host === 'api.resend.com') {
      if (!/^Bearer re_/.test(init.headers.authorization)) return ok({ message: 'API key is invalid' }, 401);
      if (resend.fail > 0) {
        resend.fail--;
        return ok({ message: 'Internal error' }, 500);
      }
      const parsed = JSON.parse(body);
      const refused = resend.refuse?.(parsed);
      if (refused) return ok({ message: 'Refused' }, refused);
      // /emails/batch: an array of e-mails, one id each
      if (Array.isArray(parsed)) {
        for (const m of parsed) mails.push(m);
        return ok({ data: parsed.map((_, i) => ({ id: `mail${mails.length - parsed.length + i + 1}` })) });
      }
      mails.push(parsed);
      return ok({ id: `mail${mails.length}` });
    }
    if (url.host === 'api.stripe.com') {
      if (!/^Bearer sk_/.test(init.headers.authorization)) throw new Error('no stripe key');
      if (method === 'POST' && url.pathname === '/v1/checkout/sessions') {
        const f = new URLSearchParams(body);
        const metadata = {};
        for (const [k, v] of f) if (k.startsWith('metadata[')) metadata[k.slice(9, -1)] = v;
        const s = {
          id: `cs_test_${nextId}`,
          url: checkoutUrl(`cs_test_${nextId}`),
          status: 'open',
          payment_status: 'unpaid',
          livemode: false,
          amount_total: Number(f.get('line_items[0][price_data][unit_amount]')),
          name: f.get('line_items[0][price_data][product_data][name]'),
          success_url: f.get('success_url'),
          cancel_url: f.get('cancel_url'),
          expires_at: Number(f.get('expires_at')),
          metadata,
        };
        nextId++;
        sessions.set(s.id, s);
        return ok(s);
      }
      // a payment page closed by the server (the workshop cancels a link)
      const exp = /^\/v1\/checkout\/sessions\/([^/]+)\/expire$/.exec(url.pathname);
      if (method === 'POST' && exp) {
        const x = sessions.get(decodeURIComponent(exp[1]));
        if (!x) return ok({ error: { message: 'No such session' } }, 404);
        // (as Stripe: only an open page can be closed, and not while its payment goes through)
        if (x.status !== 'open' || x.paying) return ok({ error: { message: 'Only Checkout Sessions with a status in ["open"] can be expired.' } }, 400);
        x.status = 'expired';
        return ok(x);
      }
      // the account's money (« Paiements Stripe »)
      if (method === 'GET' && url.pathname === '/v1/balance') return ok({ available: [{ amount: 12000, currency: 'eur' }], pending: [{ amount: 8100, currency: 'eur' }], instant_available: [{ amount: 12000, currency: 'eur' }] });
      // an instant payout (« Virement instantané »): kept for the tests
      if (method === 'POST' && url.pathname === '/v1/payouts') {
        const f = new URLSearchParams(init.body);
        (globalThis.instantPayouts ||= []).push({ amount: Number(f.get('amount')), method: f.get('method'), key: init.headers['idempotency-key'] });
        return ok({ id: `po_${globalThis.instantPayouts.length}`, amount: Number(f.get('amount')), method: f.get('method'), status: 'pending' });
      }
      if (method === 'GET' && url.pathname === '/v1/balance_transactions')
        return ok({ data: [{ created: 1795000000, type: 'charge', description: 'Acompte Vitres teintées', amount: 8100, fee: 140, status: 'pending', available_on: 1795259200 }, { created: 1794500000, type: 'charge', description: 'Acompte Feux', amount: 3600, fee: 80, status: 'available', available_on: 1794759200 }] });
      if (method === 'GET' && url.pathname === '/v1/payouts') return ok({ data: [{ created: 1794800000, amount: 3520, status: 'paid', arrival_date: 1794886400, automatic: true }] });
      if (method === 'GET' && url.pathname === '/v1/account') return ok({ payouts_enabled: true, settings: { payouts: { schedule: { interval: 'daily', delay_days: 7 } } }, requirements: { currently_due: [], past_due: [] } });
      const s = sessions.get(decodeURIComponent(url.pathname.split('/').pop()));
      return s ? ok(s) : ok({ error: { message: 'No such session' } }, 404);
    }
    return realFetch(input, init);
  };
  return { cal, sessions, mails, resend, drive };
}
