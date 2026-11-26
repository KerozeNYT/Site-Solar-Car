// The workshop's agenda kept in its database (26 November 2026): the pages that show the calendar
// (the home, the office screen, the appointments, the agenda) read this copy, 20 ms away, instead
// of asking Google each time (300 to 400 ms).
//
//   - Refreshed every minute (booking/worker.js, the minute's cron wakes the database, which lists
//     Google itself: booking/store.js calRefresh): what was changed straight in
//     Google Calendar (on the phone) shows within a minute, and the screens open redraw themselves.
//   - What the space writes to the calendar (a note, a booking, a move, a deletion) is written to
//     the copy at once (booking/google.js, mirror): seen straight away.
//   - The copy covers 40 days back and 200 days ahead; a day outside, or a copy not refreshed for
//     5 minutes (Google unreachable), and the page asks Google itself, as before.
//   - The free slots (online booking, « Nouveau RDV ») are always asked of Google itself.
//   env.CAL_CACHE = "off": no copy, every page asks Google.
import { db } from './store.js';
import { listEvents } from './google.js';
export { CAL_BACK, CAL_AHEAD } from './calendar-span.js';

/** a copy older than this is not trusted (the minute's refresh has failed several times) */
export const CAL_FRESH = 5 * 60000;

const on = (env) => !!(env.ATELIER && env.CALENDAR_WRITE && env.CAL_CACHE !== 'off');

/** the copy refreshed (the minute's cron): the database lists Google itself and keeps what changed */
export async function calendarSync(env, now = Date.now()) {
  if (!on(env)) return { off: true };
  return db(env, 'cal/refresh', { now });
}

/**
 * The events of the workshop's calendar between two instants, in time order: from the copy when it
 * covers them and is fresh, else from Google. Throws as listEvents does (Google unreachable).
 */
export async function calEvents(env, fromMs, toMs, now = Date.now()) {
  if (on(env)) {
    const r = await db(env, 'cal/list', { from: fromMs, to: toMs, now, fresh: CAL_FRESH }).catch(() => null);
    if (r && Array.isArray(r.items)) return r.items;
  }
  return listEvents(env, env.CALENDAR_WRITE, fromMs, toMs);
}
