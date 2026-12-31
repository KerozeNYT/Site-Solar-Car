/**
 * What the visitor has just chosen, carried by the four actions that every screen holds (the bar of the
 * phones, and the header of a computer, which copies it: main.js).
 *
 * `carry(href)`: a scene or a tool gives the link of its own button (« Demander ce devis », « Prendre
 * RDV »), and the action that leads to the same page takes it, so that the golden button never forgets
 * what is on screen. `word`: what the button then says (« Devis Correction »).
 * `tell(said)`: the WhatsApp message says the choice too, beside the service it names:
 * « … un renseignement (vitres teintées, arrière en 15 %). Ma voiture : Volkswagen Golf. »
 */
import { kept } from './voiture-connue.js';

export function carry(href, word) {
  const to = new URL(href, location.href);
  const same = (a) => a.host === to.host && a.pathname === to.pathname;
  const link = [...document.querySelectorAll('.action-bar a')].find(same);
  // (and the button of the page's own header, seen again on the way back up)
  for (const a of [link, ...document.querySelectorAll('.service-hero .ctas a')]) if (a && same(a)) a.setAttribute('href', to.pathname + to.search);
  if (link && word) link.querySelector('span').textContent = word;
}

export function tell(said) {
  for (const a of document.querySelectorAll('.action-bar a[href*="wa.me"], .site-header__chat')) {
    // (`usual`: the message without the name of the car, src/js/voiture.js, which writes it at the end)
    const plain = (a.dataset.plain ??= a.dataset.usual || a.getAttribute('href'));
    const [to, text = ''] = plain.split('?text=');
    a.dataset.usual = `${to}?text=${encodeURIComponent(decodeURIComponent(text).replace(')', `, ${said})`))}`;
    a.setAttribute('href', a.dataset.usual);
  }
  if (kept()) import('./voiture.js').then((m) => m.applyCar());
}
