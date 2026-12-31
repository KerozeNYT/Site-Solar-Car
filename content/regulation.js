/**
 * French rules quoted on the site (window film, tinted lights), kept in one place so that every
 * page, simulator and FAQ says exactly the same thing.
 *
 * Checked in October 2026 (see docs/V2-AUDIT.md for the sources); re-read the texts in force on
 * Légifrance before going live: articles R316-3 and R316-3-1 of the Code de la route, décret
 * n° 2016-448 of 13 April 2016, arrêté of 18 October 2016.
 *
 * Read again on 25 December 2026: the rule, the fine and the points on Service-Public (F19459,
 * checked there on 2 November 2026; amounts F18509, 20 November 2026). How the offence is proved:
 * Cour de cassation, 13 November 2018, n° 18-80.944 (what the officer sees and writes down is
 * enough, no measuring device needed), known from the extracts of Légifrance shown by the search
 * engine and from several lawyers' comments: Légifrance refuses robots, so its pages were not
 * opened. The links to the code and to the order of 18 October 2016 are those Service-Public gives.
 *
 * Read again on 30 December 2026 (same Service-Public page, same rule; no text found that would
 * change it in 2027): the guide about the law carries that year in its title. EVERY JANUARY: read
 * the page again, then change `lawYear`, the guide's note and its last question (`npm run check`
 * reminds of it once the year is over).
 *
 * Key point: the 70 % threshold applies to the glazing WITH its film. A film's own percentage
 * never makes a window compliant: the total is roughly glass × film (85 % × 70 % ≈ 60 %).
 */
export const glazing = {
  frontMin: 70, // % of visible light, windscreen and front side windows, film included
  since: '1er janvier 2017',
  lawYear: 2027, // the year the rule was last checked for (title of the guide about the law)
  article: 'article R316-3 du Code de la route',
  decree: 'décret n° 2016-448 du 13 avril 2016',
  fine: 135, // € (amende forfaitaire, 4e classe)
  points: 3,
  finePaidEarly: 90, // € within 15 days (15 more when paying online)
  finePaidLate: 375, // € after 45 days (15 more when paying online)
  fineMax: 750, // € at most, before the court
  // the offences of the latest year known (ONISR, « Bilan 2025 des infractions au code de la route »,
  // 3 December 2026: 5 717 by the national forces and 339 by the municipal police)
  year: { year: 2025, offences: 6056, points: 13647 },
  // typical factory glass, only to explain the arithmetic (never presented as a measurement)
  typicalGlass: 85,
  exemptions:
    'véhicules blindés homologués, et véhicules transportant une personne atteinte de l’une des affections listées par l’arrêté du 18 octobre 2016 (protoporphyrie érythropoïétique, porphyrie érythropoïétique congénitale, xeroderma pigmentosum)',
};

/** The official pages behind those facts, listed at the end of the guide about the law. */
export const glazingSources = [
  { label: 'Code de la route, articles R316-1 à R316-10 (transparence des vitres : R316-3)', by: 'Légifrance', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074228/LEGISCTA000006159582' },
  { label: 'Décret n° 2016-448 du 13 avril 2016', by: 'Légifrance', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000032396247' },
  { label: 'Arrêté du 18 octobre 2016 : homologation des vitrages et installation dans les véhicules', by: 'Légifrance', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000033334651/' },
  { label: 'Cour de cassation, arrêt n° 18-80.944 du 13 novembre 2018 : la preuve de l’infraction', by: 'Légifrance', url: 'https://www.legifrance.gouv.fr/juri/id/JURITEXT000037644558/' },
  { label: 'Équipements obligatoires en voiture : les vitres', by: 'Service-Public', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19459' },
  { label: 'Amende forfaitaire au code de la route : montants et délais', by: 'Service-Public', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F18509' },
  { label: 'Bilan 2025 des infractions au code de la route', by: 'Observatoire national interministériel de la sécurité routière', url: 'https://www.onisr.securite-routiere.gouv.fr/etat-de-linsecurite-routiere/bilans-annuels-infractions-et-permis-points/bilan-2025-des-infractions-au-code-de-la-route' },
];

/** Rough total transmission of a film on typical factory glass (explanation only). */
export const onTypicalGlass = (filmVlt) => Math.round((filmVlt * glazing.typicalGlass) / 100);

/** What the driver risks below the threshold, in the words of the site. */
export const glazingPenalty = `amende de ${glazing.fine} €, retrait de ${glazing.points} points et immobilisation possible`;

/**
 * Road status of a film on a zone ('rear' | 'front' | 'windshield'), as shown on the window tint page
 * and under the windscreen films of the booking page (/reservation/):
 * - ok:    allowed (rear windows have no threshold when the car has two exterior mirrors)
 * - check: may stay above the threshold on clear glass: only a measurement on the car can tell
 * - risk:  below the threshold on most factory glass (e.g. a "70 %" film)
 * - no:    below the threshold whatever the glass: not for public roads
 * `typical`: the film's own figure is only a typical one (the iridescent film, content/pricing.js):
 * the note never quotes it.
 */
export function roadStatus(zone, filmVlt, { typical = false } = {}) {
  if (zone === 'rear') {
    return { id: 'ok', label: 'Autorisé sur route', note: 'Pas de seuil pour les vitres arrière et la lunette (véhicule équipé de deux rétroviseurs extérieurs).' };
  }
  const must = zone === 'windshield' ? 'Le pare-brise doit' : 'Les vitres avant doivent';
  if (filmVlt < glazing.frontMin) {
    return {
      id: 'no',
      label: 'Non autorisé sur route',
      note: `${must} laisser passer au moins ${glazing.frontMin} % de la lumière, film compris : un film à ${filmVlt} % n’est pas autorisé sur la voie publique (hors dérogations).`,
    };
  }
  const total = onTypicalGlass(filmVlt);
  if (total < glazing.frontMin) {
    return {
      id: 'risk',
      label: 'Sous le seuil dans la plupart des cas',
      note: typical
        ? `Le seuil de ${glazing.frontMin} % s’applique au vitrage complet : ce film est clair, mais il s’ajoute au verre d’origine, qui ne laisse déjà pas passer toute la lumière. Seule une mesure sur le véhicule, film posé, permet de conclure.`
        : `Le seuil de ${glazing.frontMin} % s’applique au vitrage complet : un film annoncé à ${filmVlt} %, posé sur un verre d’origine à ${glazing.typicalGlass} %, donne environ ${total} %. Seule une mesure sur le véhicule permet de conclure.`,
    };
  }
  return {
    id: 'check',
    label: 'Conformité à vérifier par mesure',
    note: `Avec un film aussi clair (${filmVlt} %), le vitrage peut rester au-dessus de ${glazing.frontMin} % : la transmission se vérifie sur le véhicule, film posé.`,
  };
}

/** One-paragraph reminder used on the service page. */
export const glazingReminder = `Depuis le ${glazing.since} (${glazing.decree}), le pare-brise et les vitres latérales avant doivent laisser passer au moins ${glazing.frontMin} % de la lumière, mesurés sur la vitre et son film ensemble. En dessous : ${glazingPenalty}. Seules dérogations : ${glazing.exemptions}. L’accord du client ne remplace pas cette règle.`;

export const lightsRule =
  'Les feux sont des dispositifs homologués : leur couleur et leur intensité sont encadrées. Un film modifie la lumière émise : un feu teinté n’est pas conforme pour circuler sur la voie publique, à l’avant comme à l’arrière.';
