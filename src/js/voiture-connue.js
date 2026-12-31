/** The visitor's car as this browser keeps it (src/js/voiture.js), or null: { name, short, type,
 *  shape, at }. Alone in its file: the online booking reads it without loading the list of cars. */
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
