/**
 * The workshop's exceptional closures (content/site.js, `closures`), announced beside the opening
 * hours wherever a page shows them ([data-hours]: foot of every page, contact card, « L'atelier »):
 *   before        « Fermé du 23 décembre au 3 janvier inclus », « Fermé le 6 mai (Ascension) »
 *   while closed  « Fermé jusqu'au 3 janvier inclus », « Fermé aujourd'hui (Ascension) »
 * The site is static and is not rebuilt every day: the choice is made here, in the visitor's
 * browser, from the day it is in Paris. The next closure is announced `days` days before its first
 * day and until its last day; then the line is simply no longer written.
 * The list comes with the page: <body data-closures='{"days":30,"list":[[from,to,label],…]}'>
 * (src/templates/pages.js, closuresAttr), days as 'YYYY-MM-DD', in order of date.
 */
const TZ = 'Europe/Paris';
const DAY = 86400000;
// no line break inside « 23 décembre »
const NB = ' ';
// noon UTC: the same calendar day whatever the time zone it is formatted in
const at = (day) => Date.parse(`${day}T12:00:00Z`);

/** the day it is in Paris, 'YYYY-MM-DD' */
export function parisDay(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** the closure to announce on `today`: the first one that is not over, once its first day is `days` days away or less */
export function nextClosure(list, today, days = 30) {
  const c = list.find(([, to]) => to >= today);
  return c && (at(c[0]) - at(today)) / DAY <= days ? c : null;
}

/** « 23 décembre », « 1er mai » */
function dayText(day) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(at(day)).replace(/^1 /, '1er ').replace(' ', NB);
}

/** the line of a closure, as read on `today` */
export function closureText([from, to, label], today) {
  const started = today >= from;
  let text;
  if (from === to) text = started ? 'Fermé aujourd’hui' : `Fermé le ${dayText(from)}`;
  else if (started) text = `Fermé jusqu’au ${dayText(to)} inclus`;
  // « du 2 au 6 août » within a month, « du 23 décembre au 3 janvier » across two
  else text = `Fermé du ${from.slice(0, 7) === to.slice(0, 7) ? dayText(from).split(NB)[0] : dayText(from)} au ${dayText(to)} inclus`;
  return label ? `${text} (${label})` : text;
}

/** writes the next closure under each line of opening hours; nothing when there is none to announce */
export function startClosures(now = Date.now()) {
  try {
    const cfg = JSON.parse(document.body.dataset.closures || 'null');
    if (!cfg?.list?.length) return;
    const today = parisDay(now);
    const closure = nextClosure(cfg.list, today, cfg.days);
    if (!closure) return;
    const text = closureText(closure, today);
    for (const el of document.querySelectorAll('[data-hours]')) {
      if (el.querySelector('.hours-closure')) continue; // already said (the foot of the page stays)
      const note = document.createElement('strong');
      note.className = 'hours-closure';
      note.textContent = text;
      el.append(' ', note);
    }
  } catch {
    // a page without the announcement still shows its opening hours
  }
}
