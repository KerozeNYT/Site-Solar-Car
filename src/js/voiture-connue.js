/** What this visitor has already said on another page, kept in this browser. Alone in its file: the
 *  online booking and the quote form read it without loading the list of the cars. */

/** the car (src/js/voiture.js), kept 90 days: { name, short, make, model, type, shape, at }, or null */
export const KEY = 'sc37-voiture';
const KEEP = 90; // days
export function kept() {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) || 'null');
    return k?.type && Date.now() - k.at < KEEP * 864e5 ? k : null;
  } catch {
    return null; // storage unavailable
  }
}

/** the shape that draws a car: its category, or the closest one when its price is on quote */
export const shapeOf = (c) => (c.type !== 'devis' ? c.type : /Tesla/.test(c.name) ? 'tesla' : /Smart/.test(c.name) ? 'petite-citadine' : 'coupe');

/** the shade chosen in the scene of the windows, kept for the visit (src/js/scenes/teinte.js), as
 *  the workshop reads it in the message of a booking or of a quote; '' when none was chosen */
export function shadeNote() {
  try {
    const vlt = parseInt(String(sessionStorage.getItem('sc37-teinte')).replace(/\D/g, ''), 10);
    return vlt > 0 && vlt <= 100 ? `Teinte souhaitée à l’arrière : ${vlt}\u00a0%, à confirmer sur échantillon.` : '';
  } catch {
    return '';
  }
}
