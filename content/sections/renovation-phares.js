/**
 * Rénovation de phares (/renovation-phares/): long-form sections and extra FAQ, rendered between
 * the price table and the benefits (src/templates/pages.js, `richSections`).
 *
 * Facts used here come from content/pricing.js (`headlights`: both headlights 79 €, ceramic
 * option +30 €), content/booking.js (`atelierExtras`: about 1 h 30, 1 h 45 with the ceramic) and
 * agree with the guide « Phares jaunis ou opaques » (content/guides.js). No lifespan or warranty
 * may be promised here: it depends on the sun and on the care of the optics.
 *
 * FAQ answers are plain text (no *emphasis*, no links): faqBlock escapes them.
 */
import { headlights, priceText } from '../pricing.js';
import { atelierExtras } from '../booking.js';

const ceramic = headlights.options.find((o) => o.id === 'ceramic');
const minutes = (id) => atelierExtras.find((x) => x.id === id)?.minutes;
const hours = (m) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);

export const sections = [
  {
    type: 'prose',
    id: 'phares-pourquoi',
    kicker: 'Phares jaunis ou opaques',
    title: 'Pourquoi vos phares *jaunissent et deviennent opaques*',
    text: [
      'Les optiques de phares modernes sont en polycarbonate, un plastique léger et solide, protégé en usine par un vernis anti-UV. Avec le soleil, les intempéries, les lavages et les projections de la route, ce vernis s’use : le plastique s’oxyde, jaunit, devient mat et finit par se microfissurer en surface.',
      'Le jaunissement ne touche que la surface extérieure de l’optique. C’est ce qui rend la rénovation possible : en retirant la couche abîmée puis en protégeant le plastique, on lui rend sa transparence sans changer le phare.',
    ],
  },
  {
    type: 'blocks',
    id: 'phares-consequences',
    title: 'Ce que des phares voilés *vous coûtent*',
    lead: 'Un phare jauni n’est pas qu’une question d’allure : il éclaire moins bien la route.',
    items: [
      { title: 'Moins de lumière sur la route', text: ['La couche opaque absorbe et disperse la lumière : le faisceau est plus faible et plus diffus, la visibilité de nuit baisse.'] },
      { title: 'Plus d’éblouissement', text: ['Une lumière dispersée éblouit davantage les autres conducteurs qu’un faisceau net.'] },
      { title: 'Le contrôle technique', text: ['Des optiques très opacifiées réduisent l’efficacité de l’éclairage et peuvent être signalées lors du contrôle technique.'] },
      { title: 'Une voiture qui paraît plus vieille', text: ['Des phares jaunes vieillissent toute la face avant, et pèsent sur l’impression d’un acheteur au moment de la revente.'] },
    ],
  },
  {
    type: 'steps',
    id: 'phares-etapes',
    title: 'Comment se déroule *la rénovation*',
    lead: `Comptez environ ${hours(minutes('phares'))} pour les deux phares, ${hours(minutes('phares-ceramique'))} avec le traitement céramique, optiques en place.`,
    items: [
      { title: 'Diagnostic', text: 'Nous regardons l’état des optiques avec vous : jaunissement en surface, rayures, ou défaut à l’intérieur du phare que la rénovation ne peut pas traiter.' },
      { title: 'Protection de la carrosserie', text: 'La peinture et les joints autour des phares sont masqués : le ponçage ne touche que l’optique.' },
      { title: 'Ponçage progressif', text: 'Un ponçage à l’eau, du grain le plus gros au plus fin, retire la couche oxydée jusqu’au plastique sain.' },
      { title: 'Polissage', text: 'Le polissage efface les traces du ponçage et rend à l’optique toute sa transparence.' },
      { title: 'Protection', text: `Une protection anti-UV est appliquée pour ralentir le retour du jaunissement. En option, le traitement céramique (${priceText.headlightsCeramic}) ajoute une couche de protection.` },
    ],
  },
  {
    type: 'prose',
    id: 'phares-limites',
    title: 'Rénover ou remplacer : *ce que la rénovation ne fait pas*',
    text: [
      'La rénovation traite la surface extérieure de l’optique. Si la buée ou l’humidité est à l’intérieur du phare, si le réflecteur est terni ou si l’optique est fendue, il faut réparer ou remplacer le bloc : nous vous le disons avant d’intervenir, et vous ne payez pas une rénovation inutile.',
      'Pour faire durer le résultat, lavez les optiques sans produit abrasif et sans frotter à sec. Une voiture qui dort dehors, plein sud, verra le jaunissement revenir plus vite qu’une voiture garée à l’abri : c’est tout l’intérêt de la couche de protection finale.',
    ],
  },
  {
    type: 'prose',
    id: 'phares-tours',
    local: true, // read with the address, lower on the page (src/templates/pages.js, visitBlock)
    kicker: 'Vouvray, Tours, Indre-et-Loire',
    title: 'Rénovation de phares à Vouvray, *pour Tours et l’Indre-et-Loire*',
    text: [
      `Les deux phares sont rénovés pour ${priceText.headlights} dans notre atelier de la zone d’activités de l’Étang Vignon, à Vouvray (395 rue des Entrepreneurs), à quelques minutes de Tours. Nos clients viennent de toute l’agglomération : [trouvez le trajet depuis votre commune](/zones-intervention/).`,
      'Une rénovation se combine volontiers avec un [detailing](/detailing-carrosserie/) de la carrosserie, ou avec des [vitres teintées](/vitres-teintees/) le même jour. Pour fixer un créneau, [demandez un devis](/contact/?prestation=renovation-phares) ou appelez-nous.',
    ],
  },
];

export const faq = [
  {
    q: 'Combien coûte une rénovation de phares ?',
    a: `${priceText.headlights} pour les deux phares, ponçage, polissage et protection compris. Le traitement céramique en option ajoute ${priceText.headlightsCeramic.replace('+', '')}.`,
  },
  {
    q: 'Combien de temps faut-il laisser la voiture ?',
    a: `Environ ${hours(minutes('phares'))} pour les deux phares, ${hours(minutes('phares-ceramique'))} avec le traitement céramique.`,
  },
  {
    q: 'La rénovation suffit-elle pour le contrôle technique ?',
    a: 'Elle rend sa transparence à une optique jaunie en surface, ce qui améliore l’éclairage. Si le défaut vient de l’intérieur du phare (buée, réflecteur abîmé, fissure), il faut réparer ou remplacer le bloc : nous vous le disons avant d’intervenir.',
  },
];
