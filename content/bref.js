/**
 * « En bref » (29 December 2026): what a visitor in a hurry, and an AI engine asked « combien ça
 * coûte ? », must find at once on the page of a service. For each page (service or job page, by
 * its slug), read by src/templates/pages.js:
 *   key      the line under the title: the price first, what it covers, the time
 *   lead     one sentence under it (150 characters at most: three lines on a phone)
 *   answer   the whole answer in one paragraph that stands on its own (who, where, how much, how
 *            long), under the title of the « En bref » block
 *   facts    [label, text] pairs of the block; a text may hold [links](/path/)
 *   toc      [label, id] pairs: the small menu of the page
 *   asks     calls to action between two sections: { after: the section's id, title, text, main:
 *            'book' | 'quote' | 'chat' }
 *   proof    the section after which the photos of jobs and the Google reviews are shown
 *   book     the service of the online booking, when there is one (the bar at the bottom of a phone
 *            then says « Prendre RDV »)
 *   quote    what the quote form opens on
 *   what     the service, as named in the first words of a WhatsApp message
 *
 * Facts only: every figure comes from content/pricing.js, content/booking.js and
 * content/zones-data.js; the rest is already said on the pages (content/sections/, content/landings/).
 * What is not validated is not said: no price for a partial wrap or the tinted PPF; no duration where
 * the pages say « sur le devis ». The detailing, the full wrap and the chrome delete have a starting
 * price, said « dès » or « à partir de » (30 December 2026).
 */
import { tint, lights, headlights, starlight, detailing, covering, quoteTerms, formatPrice } from './pricing.js';
import { bookingRules as R, lightsBooking, atelierExtras } from './booking.js';
import { glazing as G } from './regulation.js';
import { tours } from './from-tours.js';
import { models } from './models.js';
import phares from './scenes/phares.js';

const e = (n) => formatPrice(n).replace(/\u202f/g, '\u00a0');
const rear = Object.values(tint.rearPackage);
const from = Math.min(...rear);
const to = Math.max(...rear);
const both = tint.frontWithRear;
const hours = (m) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);
const extra = (id) => atelierExtras.find((x) => x.id === id)?.minutes;
const pair = lights.perPair.max;
const ceramic = headlights.options.find((o) => o.id === 'ceramic');
const irise = tint.windshield.films.find((f) => f.id === 'irise').price;
const plain = tint.windshield.films.find((f) => f.id === 'athermique').price;
const deposit = `${Math.round(R.depositRate * 100)} %`;
const { km, minutes: min } = tours;
/** the last line of every « En bref »: the way to the workshop (content/zones-data.js) */
export const brefWhere = ['L’atelier', `[395 rue des Entrepreneurs, Vouvray](/atelier-vouvray/), à ${min} min du centre de Tours.`];
const colors = tint.windshield.colors.map((c) => c.label.toLowerCase());
/** the starting price of a detailing package */
const pack = (id) => e(detailing.packages.find((p) => p.id === id).from);
const wrap = e(covering.full.from);
const chrome = e(covering.dechromage.from);
/** the end of an answer on a service priced on quote */
const freeQuote = `Le devis est gratuit, avec une réponse ${quoteTerms.reply}.`;
const list = (l) => `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`;
// the Tesla Model 3: rear window up to its factory tint or whole, without and with the front windows
const [t3Rear, t3Full, t3RearWhole, t3FullWhole] = models.find((m) => m.vehicle === 'tesla').offers.map((o) => o.price);

export const brefs = {
  'vitres-teintees': {
    book: 'vitres',
    quote: 'vitres-teintees',
    what: 'vitres teintées',
    key: { price: `Dès ${e(from)}`, zone: 'rear', note: 'les vitres arrière', time: `${hours(R.jobMinutes)} à l’atelier` },
    lead: 'Moins de chaleur, moins d’éblouissement, plus d’intimité : un film nano-céramique découpé et posé sur mesure, vitre par vitre.',
    title: 'Vitres teintées près de Tours, *en bref*',
    answer: `À l’atelier SOLAR CAR 37 de Vouvray, à ${min} minutes de Tours, faire teinter les vitres arrière d’une voiture coûte de ${e(from)} (coupé) à ${e(to)} (utilitaire), film et pose compris. Avec les deux vitres avant, comptez ${e(both)} de plus. La pose prend un créneau de ${hours(R.jobMinutes)} et le film, un nano-céramique, est garanti à vie.`,
    facts: [
      ['Prix', `Pour [votre voiture](/guides/prix-vitres-teintees-tours/#modeles), vitres arrière : [${e(from)} à ${e(to)}](rear). Voiture complète : [${e(from + both)} à ${e(to + both)}](all) ; Tesla Model 3, lunette entière : ${e(tint.rearPackage.berline + both + tint.wholeRearWindow)}. Vitres avant seules : ${e(tint.frontOnly)}. Prix confirmé à l’atelier.`],
      ['Durée', `Un créneau de ${hours(R.jobMinutes)} : vous repartez avec la voiture le jour même.`],
      ['Garantie', 'À vie sur le film et la pose, tant que la voiture est à vous ; certificat remis à la fin.'],
      ['Teintes', 'De 5 % à 70 %, toutes au même prix, choisies sur échantillon.'],
      ['La loi', `À l’avant, ${G.frontMin} % de lumière au moins, vitre et film ensemble. À l’arrière, teinte libre avec deux rétroviseurs extérieurs.`],
      ['Rendez-vous', `[En ligne](/reservation/?prestation=vitres), au moins ${R.noticeHours} h à l’avance, avec un acompte de ${deposit}.`],
    ],
    toc: [
      ['Mon prix', 'simulateur'],
      ['Tarifs', 'grille-tarifs'],
      ['Le film', 'notre-film-nano-ceramique'],
      ['Photos et avis', 'works-vitres-teintees'],
      ['Teintes', 'teintes'],
      ['La loi', 'loi-vitres-teintees'],
      ['La pose', 'pose-vitres-teintees'],
      ['Questions', 'faq-title'],
    ],
    proof: 'notre-film-nano-ceramique',
    asks: [
      { after: 'grille-tarifs', title: 'Votre prix vous convient ?', text: `Choisissez votre créneau en ligne : acompte de ${deposit}, le reste à l’atelier.`, main: 'book' },
      { after: 'pose-vitres-teintees', title: 'Un doute sur la teinte ?', text: 'Envoyez-nous une photo de votre voiture : nous vous disons ce qui est possible.', main: 'chat' },
    ],
  },

  'feux-arriere-teintes': {
    book: 'feux',
    quote: 'feux-arriere-teintes',
    what: 'feux teintés',
    key: { price: `${e(pair)} la paire`, note: 'pose comprise', time: `${hours(lightsBooking.minutesPerPair)} à l’atelier` },
    lead: 'Un film fumé découpé à la forme exacte de vos optiques, du voile léger au noir profond. Il se retire proprement.',
    title: 'Feux teintés près de Tours, *en bref*',
    answer: `Faire teinter une paire de feux coûte ${e(pair)}, pose comprise, à l’atelier SOLAR CAR 37 de Vouvray, à ${min} minutes de Tours. Comptez environ ${hours(lightsBooking.minutesPerPair)} par paire. Un feu teinté n’est pas conforme pour circuler sur la voie publique : nous vous l’expliquons, et vous signez une décharge avant la pose.`,
    facts: [
      ['Prix', `${e(pair)} la paire, avant ou arrière. ${e(pair * 2)} pour les quatre feux.`],
      ['Durée', `Environ ${hours(lightsBooking.minutesPerPair)} par paire.`],
      ['Intensité', `${list(lights.shades.map((s) => `fumé ${s.id} %`)).replace(/^f/, 'F').replace(' et ', ' ou ')}, choisi avec vous.`],
      ['Retrait', 'Le film se dépose proprement si vous changez d’avis.'],
      ['La loi', 'Un feu teinté n’est pas conforme sur la voie publique : [ce que dit la règle](/guides/feux-teintes-legal/).'],
      ['Rendez-vous', '[En ligne](/reservation/?prestation=feux), seuls ou avec vos vitres.'],
    ],
    toc: [
      ['Tarifs', 'tarifs'],
      ['Les films', 'feux-teintes-materiaux'],
      ['Intensité', 'feux-teintes-intensite'],
      ['Photos et avis', 'works-feux-arriere-teintes'],
      ['La pose', 'feux-teintes-pose'],
      ['La loi', 'law-feux-arriere-teintes'],
      ['Questions', 'faq-title'],
    ],
    proof: 'feux-teintes-intensite',
    asks: [{ after: 'feux-teintes-pose', title: 'Prêt à changer de look ?', text: `Une paire de feux, ${hours(lightsBooking.minutesPerPair)} d’atelier : le créneau se choisit en ligne.`, main: 'book' }],
  },

  'detailing-carrosserie': {
    quote: 'detailing-carrosserie',
    what: 'detailing',
    key: { price: `Dès ${pack('essentiel')}`, note: 'quatre forfaits', time: 'devis gratuit' },
    lead: 'Nettoyage en profondeur, micro-rayures corrigées au polissage, peinture protégée : votre carrosserie retrouve sa profondeur.',
    title: 'Detailing près de Tours, *en bref*',
    answer: `Le detailing est le soin complet d’une carrosserie : décontamination, polissage contre les micro-rayures et les hologrammes, puis protection. À l’atelier SOLAR CAR 37 de Vouvray, à ${min} minutes de Tours, le forfait Essentiel commence à ${pack('essentiel')}, Éclat à ${pack('eclat')}, Correction à ${pack('correction')} et Signature céramique à ${pack('signature')}. Le montant exact dépend de la taille de la voiture et de l’état du vernis. ${freeQuote}`,
    facts: [
      ['Prix', `Essentiel dès ${pack('essentiel')}, Éclat dès ${pack('eclat')}, Correction dès ${pack('correction')}, Signature céramique dès ${pack('signature')}.`],
      ['Lustrage', 'C’est le forfait Éclat : un polissage en une étape, qui ravive les reflets.'],
      ['Rayures', 'Les micro-rayures de lavage partent en grande partie avec le forfait Correction. Une rayure qui accroche l’ongle, rarement.'],
      ['Céramique', 'Dans le forfait Signature : une peinture corrigée, puis scellée. [Le traitement céramique](/traitement-ceramique/).'],
      ['Durée', 'Selon le forfait : elle est indiquée sur le devis.'],
    ],
    toc: [
      ['Forfaits', 'forfaits'],
      ['Comparer', 'comparatif-forfaits'],
      ['Photos et avis', 'works-detailing-carrosserie'],
      ['Les étapes', 'etapes-detailing'],
      ['Rayures', 'rayures-hologrammes'],
      ['Entretien', 'entretien-apres-detailing'],
      ['Questions', 'faq-title'],
    ],
    proof: 'comparatif-forfaits',
    asks: [
      { after: 'comparatif-forfaits', title: 'Quel forfait pour votre voiture ?', text: `Décrivez l’état de la peinture, ajoutez quelques photos. ${freeQuote}`, main: 'quote' },
    ],
  },

  'covering-dechromage': {
    quote: 'covering-dechromage',
    what: 'covering',
    key: { price: `Dès ${wrap}`, note: 'le covering complet', time: 'devis gratuit' },
    lead: 'Une nouvelle couleur sans peinture : toute la carrosserie, un toit noir ou quelques accents, choisis sur nuancier à l’atelier.',
    title: 'Covering près de Tours, *en bref*',
    answer: `Le covering change la couleur ou la finition d’une voiture avec un film adhésif, sans la repeindre. L’atelier SOLAR CAR 37, à Vouvray, à ${min} minutes de Tours, pose des films 3M™, Avery Dennison, TeckWrap, Oracal, APA et Ravoony, en covering complet ou partiel. Un covering complet commence à ${wrap} ; un covering partiel se chiffre selon les éléments. Un professionnel peut retirer le film quand vous voulez changer. ${freeQuote}`,
    facts: [
      ['Prix', `Complet dès ${wrap}. Partiel sur devis, selon les éléments et le film : [ce qui fait le prix](/guides/covering-voiture-prix/).`],
      ['Complet', 'Toute la carrosserie : brillant, satiné, mat, métallisé ou à reflets changeants.'],
      ['Partiel', 'Un [toit noir](/guides/toit-noir-covering/), un capot, des rétroviseurs, ou les chromes : c’est le [déchromage](/dechromage/).'],
      ['Couleur', 'Choisie sur nuancier, à l’atelier, sur rendez-vous.'],
      ['Retrait', 'La peinture d’origine reste dessous : un professionnel peut retirer le film.'],
    ],
    toc: [
      ['Offres', 'offres-title'],
      ['Films', 'films-title'],
      ['Photos et avis', 'works-covering-dechromage'],
      ['Finitions', 'finitions-effets'],
      ['Tenue', 'tenue-covering'],
      ['Carte grise', 'couleur-carte-grise'],
      ['Questions', 'faq-title'],
    ],
    asks: [{ after: 'choisir-teinte', title: 'Une couleur en tête ?', text: `Décrivez votre idée et votre voiture. ${freeQuote}`, main: 'quote' }],
  },

  dechromage: {
    quote: 'dechromage',
    what: 'déchromage',
    key: { price: `Dès ${chrome}`, note: 'selon les pièces', time: 'devis gratuit' },
    lead: 'Calandre, entourages de vitres, baguettes, logos : les chromes passent au noir brillant, satiné, mat ou carbone, sans peinture.',
    title: 'Déchromage près de Tours, *en bref*',
    answer: `Le déchromage habille de film les pièces chromées d’une voiture : calandre, entourages de vitres, baguettes, logos. Elles passent au noir sans peinture ni pièce neuve, et le chrome d’origine reste intact dessous. L’atelier SOLAR CAR 37 le réalise à Vouvray, à ${min} minutes de Tours, à partir de ${chrome}. Le montant exact dépend du nombre de pièces et de leur forme. ${freeQuote}`,
    facts: [
      ['Prix', `Dès ${chrome}, selon les pièces et leur forme.`],
      ['Pièces', 'Calandre, entourages de vitres, baguettes, logos : ensemble ou séparément.'],
      ['Finitions', 'Noir brillant, satiné, mat, ou carbone.'],
      ['Retrait', 'Le chrome d’origine reste sous le film : un professionnel peut le retirer.'],
    ],
    toc: [
      ['Le principe', 'principe-dechromage'],
      ['Les pièces', 'pieces-dechromage'],
      ['Finitions', 'finitions-dechromage'],
      ['La pose', 'pose-dechromage'],
      ['Entretien', 'entretien-depose'],
      ['Questions', 'faq-title'],
    ],
    proof: 'finitions-dechromage',
    asks: [{ after: 'pose-dechromage', title: 'Quels chromes chez vous ?', text: `Une photo de face et une de profil suffisent. ${freeQuote}`, main: 'quote' }],
  },

  'ciel-etoile': {
    quote: 'ciel-etoile',
    what: 'ciel étoilé',
    key: { price: `${starlight.range.min} à ${e(starlight.range.max).replace('1490', '1\u00a0490')}`, note: 'posé, selon la voiture', time: 'devis gratuit' },
    lead: 'Des centaines de points de lumière dans le plafond de votre voiture : densité, couleur et effets au choix.',
    title: 'Le ciel étoilé, *en bref*',
    answer: `Un ciel étoilé posé par l’atelier SOLAR CAR 37, à Vouvray, à ${min} minutes de Tours, coûte de ${starlight.range.min} à ${e(starlight.range.max)} selon la voiture, le nombre d’étoiles et les effets choisis. Pour un utilitaire, le prix est fixé sur devis. Chaque étoile est une fibre optique, posée une à une dans le ciel de toit.`,
    facts: [
      ['Prix', `${starlight.range.min} à ${e(starlight.range.max)}, fixé par un devis. Utilitaires : sur devis.`],
      ['Étoiles', `De ${starlight.starSteps[0]} à ${String(starlight.starSteps.at(-1)).replace(/(\d)(\d{3})$/, '$1\u00a0$2')} dans le configurateur, posées une à une.`],
      ['Effets', 'Bicolore, scintillement, étoiles filantes, constellation.'],
      ['Durée', 'Selon la voiture et le nombre d’étoiles : elle est indiquée sur le devis.'],
    ],
    toc: [
      ['Mon ciel', 'ciel'],
      ['En 3D', 'simulateur'],
      ['Principe', 'fonctionnement'],
      ['Photos et avis', 'works-ciel-etoile'],
      ['Densité', 'densite-etoiles'],
      ['Véhicules', 'vehicules-compatibles'],
      ['Prix', 'prix-devis'],
      ['Questions', 'faq-title'],
    ],
    proof: 'fonctionnement',
    asks: [{ after: 'densite-etoiles', title: 'Votre ciel est composé ?', text: 'Il part avec votre demande de devis : nombre d’étoiles, couleurs et effets.', main: 'quote' }],
  },

  'renovation-phares': {
    quote: 'renovation-phares',
    what: 'rénovation de phares',
    key: { price: `${e(headlights.renovation)} les deux`, note: 'polissage et protection', time: `environ ${hours(extra('phares'))}` },
    lead: 'Phares jaunis, ternes ou opaques : nous les ponçons, les polissons et les protégeons des UV. La lumière passe à nouveau.',
    title: 'Rénovation de phares près de Tours, *en bref*',
    answer: `Rénover les deux phares d’une voiture coûte ${e(headlights.renovation)} à l’atelier SOLAR CAR 37 de Vouvray, à ${min} minutes de Tours, et prend environ ${hours(extra('phares'))}. L’optique jaunie est poncée, polie, puis protégée des UV : c’est bien moins cher que de remplacer les blocs optiques. Un traitement céramique est proposé en option, pour ${e(ceramic.price)} de plus.`,
    facts: [
      ['Prix', `${e(headlights.renovation)} les deux phares.`],
      ['Option', `Traitement céramique : +${e(ceramic.price)}.`],
      ['Durée', `Environ ${hours(extra('phares'))}, ${hours(extra('phares-ceramique'))} avec la céramique.`],
      ['Le travail', 'Carrosserie protégée, ponçage progressif, polissage, protection anti-UV.'],
      ['Contrôle', 'Des phares très opaques peuvent être signalés au contrôle technique.'],
    ],
    toc: [
      ['Tarifs', 'tarifs'],
      ['Pourquoi', 'phares-pourquoi'],
      phares.on ? ['Avis', 'avis-google'] : ['Photos et avis', 'works-renovation-phares'],
      ['Les étapes', 'phares-etapes'],
      ['Limites', 'phares-limites'],
      ['Questions', 'faq-title'],
    ],
    proof: 'phares-consequences',
    asks: [{ after: 'phares-etapes', title: 'Vos phares sont-ils rattrapables ?', text: 'Envoyez une photo de près : nous vous donnons notre avis.', main: 'chat' }],
  },

  // ---- the page of a car model (content/models.js)
  'vitres-teintees-tesla-model-3': {
    book: 'vitres&vehicule=tesla',
    quote: 'vitres-teintees',
    what: 'vitres teintées Tesla Model 3',
    key: { price: `${e(t3Rear)} ou ${e(t3RearWhole)}`, note: 'les vitres arrière', time: `dès ${hours(R.jobMinutes)} à l’atelier` },
    toc: [
      ['Les 2 forfaits', 'tesla-forfaits'],
      ['Prix', 'tesla-prix'],
      ['La loi', 'tesla-loi'],
      ['La pose', 'tesla-pose'],
      ['Photos et avis', 'works-vitres-teintees'],
      ['Questions', 'faq-title'],
    ],
    asks: [{ after: 'tesla-pose', title: 'Prêt à teinter votre Model 3 ?', text: `Le créneau se choisit en ligne : acompte de ${deposit}, le reste à l’atelier.`, main: 'book' }],
  },

  // ---- pages of one job (content/landings/)
  'traitement-ceramique': {
    quote: 'detailing-carrosserie&forfait=signature',
    what: 'traitement céramique',
    key: { price: `Dès ${pack('signature')}`, note: 'correction et céramique', time: 'devis gratuit' },
    lead: 'Une couche dure sur le vernis : la peinture garde sa brillance, l’eau glisse et la voiture se lave plus simplement.',
    title: 'Le traitement céramique, *en bref*',
    answer: `Un traitement céramique est un revêtement posé sur le vernis d’une voiture : en durcissant, il forme une couche dure et hydrophobe, qui garde la brillance et simplifie le lavage. Il n’efface aucune micro-rayure : la peinture est donc corrigée avant. L’atelier SOLAR CAR 37 le pose à Vouvray, à ${km} km de Tours, dans son forfait Signature céramique, à partir de ${pack('signature')}. ${freeQuote}`,
    facts: [
      ['Prix', `À partir de ${pack('signature')}, avec la correction de la peinture. Le montant exact est fixé après l’avoir examinée.`],
      ['Avant', 'La peinture est examinée, puis corrigée par polissage si besoin.'],
      ['Le résultat', 'Brillance gardée, eau qui glisse, lavage plus simple.'],
      ['Ses limites', 'Elle n’efface pas les rayures et ne remplace pas le lavage.'],
      ['En option', 'Les jantes, les vitres et les phares.'],
      ['Durée', 'Selon l’état du vernis, séchage compris : elle est sur le devis.'],
    ],
    toc: [
      ['Le principe', 'ceramique-principe'],
      ['Ce qu’elle apporte', 'ceramique-apports'],
      ['La pose', 'ceramique-pose'],
      ['Le forfait', 'forfait-signature-ceramique'],
      ['Entretien', 'ceramique-entretien'],
      ['Questions', 'faq-title'],
    ],
    asks: [{ after: 'forfait-signature-ceramique', title: 'Voiture neuve ou déjà marquée ?', text: `Décrivez votre voiture, ajoutez quelques photos de la peinture. ${freeQuote}`, main: 'quote' }],
  },

  'pare-brise-irise': {
    // booked online with window tint only; on its own, by a quote or a call
    quote: 'vitres-teintees&forfait=pare-brise-irise',
    what: 'pare-brise irisé',
    key: { price: `${e(irise)}`, note: 'pose comprise', time: `${hours(R.jobMinutes)} à l’atelier` },
    lead: `Un film transparent dont les reflets changent avec l’angle et la lumière : ${list(colors).replace(' et ', ' ou ')}.`,
    title: 'Le pare-brise irisé, *en bref*',
    answer: `Faire poser un film irisé, aussi appelé caméléon, sur un pare-brise coûte ${e(irise)}, pose comprise, à l’atelier SOLAR CAR 37 de Vouvray, à ${km} km de Tours. Le film existe en ${colors.length} couleurs et se pose dans un créneau de ${hours(R.jobMinutes)}, seul ou avec des vitres teintées. La loi demande au moins ${G.frontMin} % de lumière au pare-brise, verre et film ensemble.`,
    facts: [
      ['Prix', `${e(irise)}, film et pose. Film athermique clair : ${e(plain)}.`],
      ['Couleurs', `${list(colors).replace(/^./, (c) => c.toUpperCase())}.`],
      ['Durée', `Un créneau de ${hours(R.jobMinutes)}, le même que vos vitres teintées.`],
      ['La loi', `${G.frontMin} % de lumière au moins, verre et film ensemble : [les règles](/pare-brise-irise/#pare-brise-irise-loi).`],
      ['Rendez-vous', '[En ligne](/reservation/?prestation=vitres) avec des vitres teintées ; seul, appelez l’atelier.'],
    ],
    toc: [
      ['Le principe', 'pare-brise-irise-principe'],
      ['Couleurs', 'pare-brise-irise-couleurs'],
      ['La loi', 'pare-brise-irise-loi'],
      ['Prix', 'pare-brise-irise-prix'],
      ['La pose', 'pare-brise-irise-pose'],
      ['Questions', 'faq-title'],
    ],
    asks: [{ after: 'pare-brise-irise-prix', title: 'Quelle couleur pour votre voiture ?', text: 'Envoyez-nous sa photo : nous choisissons le reflet ensemble.', main: 'chat' }],
  },
};
