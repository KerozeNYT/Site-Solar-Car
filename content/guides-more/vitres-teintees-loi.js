/**
 * More of the guide « vitres-teintees-loi » (content/guides.js): long-form sections and questions added on
 * 30 November 2026, merged into the guide by content/guides.js (`after`: the heading of the
 * existing section they follow, else at the end).
 *
 * Facts come from content/pricing.js, content/regulation.js, content/booking.js and
 * content/offers.js only. The film's maker is not named (as on the window tint page); its data
 * sheet figures are given as the maker's. Paragraphs and list items accept [links](/path/) and
 * *emphasis*; FAQ answers are plain text.
 */
import { priceText as P, tint, vehicleTypes } from '../pricing.js';
import { glazing as G } from '../regulation.js';
import { giftCard, premium } from '../offers.js';
import { bookingRules } from '../booking.js';

/** 1000 -> « 1 000 » */
const big = (n) => n.toLocaleString("fr-FR");
// NEW sections only, in the order they should appear after the existing ones; `after` (optional) = the exact h2 of the existing section to insert after, else appended at the end
export const sections = [
  {
    h2: 'Comment le taux est-il calculé ?',
    after: 'Quel pourcentage de teinte à l’avant ? La règle des 70 %',
    p: [
      `La règle figure à l’${G.article}. Elle ne vise pas le pourcentage écrit sur le film, mais la lumière qui traverse réellement la vitre équipée. En première approche, les deux valeurs se multiplient : avec un verre qui laisse passer environ ${G.typicalGlass} % de la lumière et un film annoncé à 70 %, le vitrage obtenu tourne autour de 60 %. Le film affiche le bon chiffre, la vitre est pourtant sous le seuil.`,
      'C’est pour cette raison que nous ne promettons jamais la conformité d’une vitre avant sur la foi d’un pourcentage : seule une mesure sur le véhicule, film posé, permet de conclure.',
    ],
  },
  {
    h2: 'Contrôle routier : faut-il un appareil pour verbaliser ?',
    after: 'Quel pourcentage de teinte à l’avant ? La règle des 70 %',
    p: [
      'Non. Il existe des appareils de mesure, mais l’agent n’est pas tenu d’en utiliser un : pour la Cour de cassation, ce qu’il constate et décrit dans son procès-verbal suffit. Dans l’affaire jugée le 13 novembre 2018, il avait noté qu’il ne distinguait pas le conducteur à travers des vitres latérales avant couvertes d’un film noir.',
      `C’est ensuite au conducteur de prouver le contraire, notamment en démontrant que la vitre laisse passer au moins ${G.frontMin} % de la lumière. La fiche du film n’y suffit pas : elle donne le taux du film seul, pas celui de la vitre équipée.`,
      `En ${G.year.year}, les forces de l’ordre ont relevé ${big(G.year.offences)} infractions pour vitres surteintées en France, et ${big(G.year.points)} points ont été retirés pour ce motif, selon l’Observatoire national interministériel de la sécurité routière.`,
    ],
  },
  {
    h2: 'Et le film sur le pare-brise ?',
    after: 'Quel pourcentage de teinte à l’avant ? La règle des 70 %',
    p: [
      `Le pare-brise suit exactement la même règle que les vitres avant : au moins ${G.frontMin} % de lumière, film compris. Comme un pare-brise d’origine ne laisse déjà pas passer toute la lumière, même un film clair fait le plus souvent descendre l’ensemble sous ce seuil. Le texte ajoute que ces vitres ne doivent ni déformer ce que l’on voit au travers, ni en modifier les couleurs.`,
      `À l’atelier, le film athermique (${P.windshield('athermique')}) et le film irisé à effet caméléon (${P.windshield('irise')}) sont chiffrés à part, et leur référence comme leur transmission figurent sur le devis. Un film teinté plus sombre, à 50 % par exemple, n’est pas autorisé sur route pour un pare-brise. Le détail des tarifs est dans notre guide sur le [prix des vitres teintées](/guides/prix-vitres-teintees-tours/).`,
    ],
  },
  {
    h2: 'Vitre par vitre : ce que la loi permet',
    after: 'Vitres arrière : aucun pourcentage imposé',
    p: ['Pour savoir d’un coup d’œil ce qui est possible sur chaque vitre de votre voiture :'],
    table: {
      caption: 'Règle applicable et pratique de l’atelier, selon la vitre',
      head: ['Vitre', 'Ce que dit la règle', 'En pratique'],
      rows: [
        ['Pare-brise', `${G.frontMin} % de lumière au moins, verre et film ensemble`, 'Même un film clair passe souvent sous le seuil : rien n’est promis sans mesure'],
        ['Vitres latérales avant', `${G.frontMin} % de lumière au moins, verre et film ensemble`, 'Verre d’origine le plus souvent ; un film très clair seulement après mesure'],
        ['Vitres des portes arrière', 'Aucun seuil, avec deux rétroviseurs extérieurs', 'Toutes nos teintes, jusqu’à 5 %'],
        ['Custodes arrière', 'Aucun seuil, avec deux rétroviseurs extérieurs', 'Comprises dans le forfait 3/4 arrière'],
        ['Lunette arrière', 'Aucun seuil, avec deux rétroviseurs extérieurs', 'Toutes nos teintes ; pensez à la vision de nuit en marche arrière'],
      ],
    },
  },
  {
    h2: 'Vitres surteintées d’usine : ce qui change',
    after: 'Vitres arrière : aucun pourcentage imposé',
    p: [
      'Certaines voitures sortent d’usine avec des vitres arrière déjà foncées. À l’arrière, cela ne pose aucune question légale : il n’y a pas de seuil, vous pouvez donc ajouter un film par-dessus. Le film s’ajoute à la teinte du verre, et le résultat est plus sombre que le pourcentage du film seul.',
      `À l’avant, en revanche, le verre d’origine entre dans le calcul. Plus il est teinté, moins il reste de marge avant les ${G.frontMin} % : un film qui pourrait passer sur un verre très clair ne passera plus forcément sur un verre déjà légèrement teinté. Là encore, c’est la mesure sur votre voiture qui tranche. Pour le rendu d’un film sur un verre déjà foncé, voyez notre guide [choisir sa teinte](/guides/choisir-teinte-vitres/).`,
    ],
  },
  {
    h2: 'Voiture achetée avec des vitres avant trop foncées : que faire ?',
    after: 'Quelle amende pour des vitres avant trop teintées ?',
    p: [
      'Les sanctions visent le conducteur : si vous roulez avec ces vitres, c’est vous qui êtes exposé lors d’un contrôle. Le plus sûr est de régulariser sans attendre :',
    ],
    list: [
      'faites retirer le film des vitres avant, et du pare-brise s’il en porte un : à l’atelier, l’ancien film est déposé avec ses résidus de colle ;',
      'profitez-en pour regarder l’arrière : un film usé ou bullé se retire de la même façon ; sur la lunette, la dépose demande une attention particulière pour préserver les filaments du dégivrage ;',
      'la dépose allonge l’intervention : elle est précisée sur le devis ;',
      'ensuite, l’arrière peut être reteinté dans la teinte de votre choix ; à l’avant, seul un film très clair peut être envisagé, sous réserve de mesure.',
    ],
  },
  {
    h2: 'Faire le point à l’atelier de Vouvray',
    p: [
      'Vous hésitez sur ce qui est permis pour votre voiture ? À l’atelier de la ZA de l’Étang Vignon, à Vouvray, à 13 km de Tours, nous faisons le point avec vous, vitre par vitre, échantillons en main et à la lumière du jour. Le devis indique ensuite la référence du film, le prix et la durée d’immobilisation du véhicule.',
      'Accès et horaires sont sur la page de [l’atelier](/atelier-vouvray/). Pour un devis ou une question sur un film déjà posé, passez par le [formulaire de contact](/contact/) ; pour teinter l’arrière, le créneau se [réserve en ligne](/reservation/).',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Les vitres teintées sont-elles interdites en France ?',
    a: `Non. Les vitres latérales arrière et la lunette peuvent recevoir la teinte de votre choix, jusqu’aux films les plus sombres, dès lors que le véhicule a deux rétroviseurs extérieurs. Seuls le pare-brise et les vitres latérales avant sont encadrés : ils doivent laisser passer au moins ${G.frontMin} % de la lumière, film compris.`,
  },
  {
    q: 'Depuis quand la règle des 70 % s’applique-t-elle ?',
    a: `Depuis le ${G.since}, en application du ${G.decree}. La règle figure à l’${G.article} et concerne le pare-brise et les vitres latérales avant, mesurés avec leur film.`,
  },
  {
    q: `La loi sur les vitres teintées change-t-elle en ${G.lawYear} ?`,
    a: `Au 30 décembre 2026, nous n’avons trouvé aucun texte qui annonce un changement pour ${G.lawYear}. La fiche de Service-Public, vérifiée le 2 novembre 2026, demande toujours au moins ${G.frontMin} % de lumière au pare-brise et aux vitres latérales avant, et ne fixe de seuil que pour celles-là. Si la règle évolue, nous mettrons cette page à jour.`,
  },
  {
    q: 'Peut-on quand même filmer les vitres avant ?',
    a: `Oui, mais uniquement avec un film très clair, et seulement si le vitrage complet reste au-dessus de ${G.frontMin} %. Un film annoncé à 70 % ne suffit pas : sur un verre qui transmet environ ${G.typicalGlass} % de la lumière, l’ensemble descend autour de 60 %. Nous vérifions sur votre voiture ce que le film choisi permet.`,
  },
  {
    q: 'Faut-il deux rétroviseurs extérieurs pour teinter la lunette arrière ?',
    a: 'Oui. L’absence de seuil pour les vitres latérales arrière et la lunette vaut pour un véhicule équipé de deux rétroviseurs extérieurs. Assurez-vous qu’ils sont bien en place avant de choisir une teinte très foncée à l’arrière.',
  },
];
