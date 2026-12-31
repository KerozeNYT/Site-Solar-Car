/**
 * The gift card and the SOLAR CAR Premium membership: ONE module, read by the site's pages
 * (src/templates/pages.js, src/js/gift.js, src/js/premium.js), the booking server
 * (booking/worker.js, booking/store.js) and its e-mails (booking/mail.js). The server recomputes
 * every amount from here: it never trusts an amount sent by the browser.
 *
 * Decided with SOLAR CAR 37 on 18 November 2026: gift cards of 50, 100, 150, 250 € or a free
 * amount, valid one year, spent online or at the workshop in one or several times; Premium at
 * 19,99 € a year, −10 % on every service, offers kept for the members, a gift at each tier.
 * The tiers' gifts are a proposal, to confirm with the workshop (docs/CARTES.md).
 */

export const giftCard = {
  // the amounts offered (EUR); a free amount between min and max
  amounts: [50, 100, 150, 250],
  min: 20,
  max: 1000,
  // valid 12 months from the purchase, spent in one or several times
  months: 12,
  // the finishes of the card: the 3D card of the page, the e-mail, the printed card
  // (public/img/cartes/cadeau-<id>.jpg, the face without its text)
  looks: [
    { id: 'or', label: 'Or', text: 'Noir profond et dorure à chaud' },
    { id: 'carbone', label: 'Carbone', text: 'Tissage carbone et chrome' },
    { id: 'noel', label: 'Noël', text: 'Rouge velours et or, pour les fêtes' },
  ],
  // sent to the recipient on the chosen day, up to `sendDays` days ahead, at the time chosen
  // (Paris, to the minute: the server looks every minute), `sendTime` unless the buyer changes it
  sendDays: 366,
  sendTime: '08:00',
  // a gift message: at most this many characters
  messageMax: 220,
};

export const premium = {
  name: 'SOLAR CAR Premium',
  // EUR a year, paid once: no automatic renewal (a reminder e-mail comes before the end)
  price: 19.99,
  // off every service, all year (online booking, appointments taken at the workshop, quotes)
  percent: 10,
  months: 12,
  // the reminder e-mail, this many days before the end
  remindDays: 15,
  /**
   * The levels: one level a service (« un palier = une prestation », SOLAR CAR 37, 18 November
   * 2026; gifts set by the workshop the same day). A service counts on the day of its appointment,
   * if the appointment is still in the workshop's calendar then (a booking cancelled and refunded
   * never counts), and if it comes to `countFrom` EUR at least (0: every service). Counted from the
   * first day of membership, renewals included. The level's `gift` is handed over at the
   * appointment that opens it; the workshop ticks « Remis » in its space. `giftCard`: a gift card of
   * that amount made and e-mailed by itself (nothing to hand over). `freeYear` (none now): the card
   * extended by a year by itself. `color`: the level's neon on the card and the pages. Nine gifts
   * chosen by the workshop on 18 November 2026.
   */
  countFrom: 80,
  tiers: [
    { id: 'membre', label: 'Membre', visits: 0, color: '#d9dde4', gift: null, perks: ['−10 % sur toutes les prestations, toute l’année', 'Offres et avant-premières réservées aux membres', 'Votre espace Premium : carte, rendez-vous, cadeaux'] },
    { id: 'ignition', label: 'Ignition', visits: 1, color: '#ff8a3d', gift: 'Une microfibre premium et un parfum d’habitacle' },
    { id: 'turbo', label: 'Turbo', visits: 2, color: '#3dd6ff', gift: 'Le porte-clés Premium et les stickers SOLAR CAR' },
    { id: 'nitro', label: 'Nitro', visits: 3, color: '#8a6bff', gift: 'Une microfibre vitres et un nettoyant vitres premium' },
    // `giftCard`: a gift card of this amount made and e-mailed by itself, to keep or to give
    { id: 'hyper', label: 'Hyper', visits: 4, color: '#ff3d8b', gift: 'Une carte cadeau de 50 €, pour vous ou pour un proche', giftCard: 50 },
    { id: 'apex', label: 'Apex', visits: 5, color: '#c6ff3d', gift: 'Un traitement déperlant du pare-brise, posé pendant votre rendez-vous' },
    { id: 'elite', label: 'Élite', visits: 6, color: '#2ef2a0', gift: 'Les vitres avant teintées offertes, si la mesure faite sur votre voiture le permet (70 % de lumière au moins)' },
    { id: 'legende', label: 'Légende', visits: 7, color: '#e9cd82', gift: 'Voiture du mois : un shooting photo complet et la mise en avant sur notre Instagram' },
    { id: 'mythique', label: 'Mythique', visits: 8, color: '#ff4b3e', gift: 'Une paire de feux teintés offerte' },
    { id: 'infini', label: 'Infini', visits: 9, color: '#4d7cff', gift: '−50 % sur votre ciel étoilé ou votre detailing complet' },
  ],
};

/** the tier of a member after `visits` appointments as a member */
export const tierOf = (visits) => [...premium.tiers].reverse().find((t) => (Number(visits) || 0) >= t.visits) || premium.tiers[0];
/** the next tier, or null at the top */
export const nextTier = (visits) => premium.tiers.find((t) => t.visits > (Number(visits) || 0)) || null;

/** « 19,99 € », « 50 € » */
export const offerEuros = (n) => `${(Math.round(Number(n) * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`;

/** a gift card's amount from the form: one of the amounts, or a free amount in bounds; null otherwise */
export function giftAmount(v) {
  const n = Math.round(Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')) * 100) / 100;
  return Number.isFinite(n) && n >= giftCard.min && n <= giftCard.max ? n : null;
}

/** the codes: CADEAU-7K2Q-X9M4 (a gift card), PREMIUM-7K2Q-X9M4 (a member's number); both fit
 *  the booking page's code field (content/booking.js, referralCode: 20 characters at most) */
export const GIFT_PREFIX = 'CADEAU';
export const PREMIUM_PREFIX = 'PREMIUM';
export const isGiftCode = (code) => /^CADEAU-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(String(code || ''));
export const isPremiumCode = (code) => /^PREMIUM-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(String(code || ''));

/** a sending time as written in the form (« 19:30 »), or null */
export const giftTime = (t) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '')) ? String(t) : null);

/** « 08:00 » → « 8 h », « 19:30 » → « 19 h 30 » */
export const giftTimeText = (t) => {
  const [h, m] = String(giftTime(t) || giftCard.sendTime).split(':');
  return `${Number(h)} h${m === '00' ? '' : ` ${m}`}`;
};
