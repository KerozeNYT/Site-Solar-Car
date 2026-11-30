/**
 * E-mail campaigns to the client file (booking/store.js campaigns, booking/atelier.js
 * « Campagnes », docs/ATELIER.md). Each campaign below is written ONCE into the workshop's database
 * as a draft (never sent by itself): the workshop reads it in its space, changes what it wants,
 * sends itself a test, then launches it. Once launched, each day's batch (`perDay` clients) waits
 * for the workshop: told at 7:30, it reads the list, takes off whom it wants (the next one comes in)
 * and approves it in one tap; only then do the e-mails leave, a few at a time, in the daytime
 * (booking/worker.js, campaignTick).
 *
 * Who receives it: the clients (a booking, a quote validated, or marked « client » / imported from
 * the workshop's file), with an e-mail, who did not ask to stop the offers. Never a prospect who
 * only asked for a quote: in France, an offer by e-mail to someone who is not a client needs their
 * prior consent (CNIL). Every e-mail carries its link to stop the offers (and the List-Unsubscribe
 * header, one click in Gmail and Apple Mail).
 *
 * `{prénom}` is replaced by each client's first name. **between two stars**: in bold.
 * `gift`: a gift card of this amount made for each client, in their name, when their e-mail
 * leaves (content/offers.js looks), valid until `giftUntil` (a day in Paris, inclusive); 0: none.
 * `code`: the promotion put forward (its button opens the booking page with it, and the gift card).
 */
export const campaignSeeds = [
  {
    // Christmas 2026 (asked on 30 November 2026): −15 % with NOEL (1–25 December) and, on top,
    // a 20 € gift card in each client's name
    id: 'noel-2026',
    name: 'Noël 2026',
    subject: '🎄 {prénom}, votre carte cadeau de 20 € pour Noël',
    title: 'Un double cadeau pour Noël',
    code: 'NOEL',
    gift: 20,
    look: 'noel',
    giftUntil: '2027-02-28',
    // (60, then 80 a day from 30 November 2026)
    perDay: 80,
    text: [
      'Bonjour {prénom},',
      'Noël approche, et je voulais prendre un moment pour vous dire merci. Merci de m’avoir confié votre véhicule : c’est grâce à vous que l’atelier grandit, un peu plus chaque année, et ça me touche sincèrement.',
      'Alors pour les fêtes, je vous ai réservé un **double cadeau** :',
      '🎄 **−15 % sur toutes nos prestations** avec le code **NOEL**, jusqu’au 25 décembre ;\n🎁 et en plus, **une carte cadeau de 20 € à votre nom**, juste en dessous, **cumulable avec le code NOEL**.',
      'Vitres teintées, feux teintés, detailing, ciel étoilé, covering, rénovation de phares… pour vous faire plaisir, ou pour faire plaisir à un proche : il suffit de lui transférer cet e-mail.',
    ].join('\n\n'),
    outro: [
      'Une question, une envie, un projet pour votre voiture ? Répondez simplement à cet e-mail : je vous réponds personnellement.',
      'Je vous souhaite de très belles fêtes de fin d’année, à vous et à vos proches.',
    ].join('\n\n'),
  },
];

/** a new campaign made in the space: a warm start, no gift card, no code */
export const blankCampaign = {
  name: 'Nouvelle campagne',
  subject: '{prénom}, une nouvelle de l’atelier',
  title: 'Des nouvelles de l’atelier',
  code: '',
  gift: 0,
  look: 'or',
  giftUntil: '',
  perDay: 60,
  text: 'Bonjour {prénom},\n\n',
  outro: 'Une question, une envie ? Répondez simplement à cet e-mail : je vous réponds personnellement.\n\nÀ très bientôt à l’atelier,',
};

/** how many e-mails a day at most, and the hours (Paris) they leave in */
export const campaignRules = {
  perDayMax: 500,
  // the day's batch ready, and the workshop told on its phone (Paris): it reads it, takes off whom it
  // wants (the next client comes in), approves it at once; then it leaves from `from` o'clock
  askAt: '07:30',
  // the first and the last hour of sending (Paris): a look every 5 minutes (9:02 → 18:57), the
  // e-mails approved spread at random over what is left of the day (30 November 2026: never a
  // burst in the morning), the last ones by 19:00
  from: 9,
  to: 19,
  everyMinutes: 5,
  atMinute: 2,
};
