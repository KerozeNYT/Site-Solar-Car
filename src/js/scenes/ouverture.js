/**
 * When the workshop opens next, in one sentence, from its usual hours and its closures
 * (content/site.js), at the time it is in Paris: « L'atelier est ouvert jusqu'à 17 h. »,
 * « L'atelier rouvre à 13 h. », « L'atelier rouvre lundi 4 janvier à 8 h. »
 */
import { parisDay } from '../closures.js';

const NB = '\u00a0';
const hour = (m) => `${Math.floor(m / 60)}${NB}h${m % 60 ? NB + String(m % 60).padStart(2, '0') : ''}`;

/** `hours`: [[days of the week (0: Sunday), opens, closes (minutes)], …]; `closed`: [[from, to], …] */
export function openingText(hours, closed = [], now = Date.now()) {
  const noon = Date.parse(`${parisDay(now)}T12:00:00Z`);
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number);
  for (let d = 0; d < 90; d++) {
    const at = new Date(noon + d * 86400000);
    const day = at.toISOString().slice(0, 10);
    if (closed.some(([from, to]) => from <= day && day <= to)) continue;
    const turns = hours.filter(([days]) => days.includes(at.getUTCDay())).sort((a, b) => a[1] - b[1]);
    const next = turns.find(([, , closes]) => d || closes > h * 60 + m);
    if (!next) continue;
    if (!d && next[1] <= h * 60 + m) return `L’atelier est ouvert jusqu’à ${hour(next[2])}.`;
    const again = d || next !== turns[0] ? 'rouvre' : 'ouvre';
    const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(at).replace(/ 1 /, ' 1er ').replace(/ (?=\D+$)/, NB);
    return `L’atelier ${again} ${d > 1 ? `${date} ` : d ? 'demain ' : ''}à ${hour(next[1])}.`;
  }
  return '';
}
