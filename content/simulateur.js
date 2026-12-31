/**
 * /simulateur-vitres-teintees/: the tint tool on its own page (src/templates/simulateur.js). The scene is the
 * one of /vitres-teintees/ (content/scenes/teinte.js), its two acts under two buttons, the night first.
 *
 * What a shade looks like, the advice for the night and the figures of the film are those of
 * content/sections/vitres-teintees.js and of the guide « choisir-teinte-vitres »: change them together. Prices
 * come from content/pricing.js, the law from content/regulation.js. This page answers « what will it look
 * like, will I see at night »: buying stays with /vitres-teintees/, the law with its guide.
 *
 * `withPhoto` and `photo`: the words that are true only once visitors can try a shade on a photo of their own
 * car (content/scenes/photo.js, `on`).
 */
import { tint } from './pricing.js';
import { glazing as G, glazingPenalty, onTypicalGlass, roadStatus } from './regulation.js';

const shades = [...tint.shades].sort((a, b) => b - a);
const [lightest, darkest] = [shades[0], shades.at(-1)];
const prices = Object.values(tint.rearPackage);

export const simulateur = {
  path: '/simulateur-vitres-teintees/',
  name: 'Simulateur de vitres teintées',
  crumb: 'Simulateur',
  seo: {
    title: `Simulateur vitre teintée : ${shades.length} teintes, jour et nuit | SOLAR CAR 37`,
    description: `Six teintes, de ${lightest} à ${darkest} %, vues du dehors en plein jour et de l’intérieur la nuit, en marche arrière. Le prix pour votre voiture s’affiche. Gratuit, sans compte.`,
  },
  h1: 'Simulateur de vitres teintées : *voyez chaque teinte de jour et de nuit*',
  withPhoto: {
    seo: {
      title: 'Simulateur vitre teintée sur votre voiture | SOLAR CAR 37',
      description: `Essayez une teinte de ${darkest} à ${lightest} % sur une photo de votre voiture, puis voyez-la de nuit, depuis l’habitacle. Gratuit, sans compte, photo gardée sur votre appareil.`,
    },
    h1: 'Simulateur de vitres teintées : *essayez la teinte sur votre voiture*',
    door: ['Votre photo', 'Essayer sur votre photo'], // beside the two buttons: what is read, what is said aloud
  },
  // the two buttons above the glasses; the first one is what the page opens on
  acts: [
    { value: 'nuit', label: 'De nuit', hint: 'de l’intérieur' },
    { value: 'jour', label: 'De jour', hint: 'du dehors' },
  ],

  // a film on glass that is already dark: what each lets through is multiplied
  factory: {
    title: 'Vitres déjà foncées *d’usine ?*',
    glass: 20, // % of light: the glass shown first, then the two ends of the slider
    from: 10,
    to: 85,
    glassName: 'votre vitre',
    filmName: 'le film',
    label: 'Votre vitre laisse passer',
    filmLabel: 'Le film posé dessus',
    text: 'Le film s’ajoute à la teinte du verre : ce que laissent passer l’un et l’autre se multiplie. Le résultat est donc plus foncé que le chiffre du film. À l’atelier, les échantillons se jugent sur votre propre vitre.',
    tip: `Assez foncées à votre goût ? Un film ${lightest} % change à peine leur aspect. D’après la fiche du fabricant, il rejette 85 % des infrarouges, comme les teintes plus sombres. [Bien choisir sa teinte](/guides/choisir-teinte-vitres/)`,
  },

  realTitle: 'Et en vrai, à l’atelier',

  law: {
    title: 'À l’arrière, à l’avant : *ce qui est permis*',
    text: `Les vitres arrière et la lunette sont libres, si la voiture a ses deux rétroviseurs extérieurs. Le pare-brise et les vitres avant doivent laisser passer au moins ${G.frontMin} % de la lumière, vitre et film compris.`,
    caption: `Film posé sur une vitre d’origine claire, qui laisse passer environ ${G.typicalGlass} % de la lumière`,
    head: ['Film', 'Au total', 'À l’arrière', 'À l’avant, sur route'],
    rows: shades.map((v) => [`${v} %`, `≈\u00a0${onTypicalGlass(v)} %`, 'Autorisé', roadStatus('front', v).id === 'no' ? 'Interdit' : 'Le plus souvent sous le seuil']),
    more: 'La règle vitre par vitre, l’amende et les dérogations : [vitres teintées et loi](/guides/vitres-teintees-loi/).',
  },

  faqTitle: 'Huit réponses courtes',
  faq: [
    {
      q: 'À quoi ressemble une voiture en 5, 15, 25, 35, 50 ou 70 % ?',
      a: 'Le chiffre dit la part de lumière qui passe : plus il est petit, plus la vitre est foncée. 70 % : à peine perceptible. 50 % : un voile léger. 35 % : une teinte franche, l’intérieur se voit en plein jour. 25 % : l’intérieur se devine de près. 15 % : à peine une silhouette. 5 % : noir profond, l’habitacle reste invisible en plein jour.',
    },
    {
      q: 'Et le 20 % que l’on voit partout ?',
      a: 'Il ne fait pas partie de nos six teintes : son rendu se place entre notre 15 % et notre 25 %. Vérifiez aussi le sens du chiffre : une vitre « teintée à 80 % » peut vouloir dire qu’il reste 20 % de la lumière.',
    },
    {
      q: 'Est-ce que j’y verrai la nuit, en marche arrière ?',
      a: 'Cela dépend de la teinte de la lunette. En 35 %, la luminosité reste proche de l’origine. En 15 %, c’est plus sombre dès le crépuscule. En 5 %, on distingue surtout les éclairages. Vous roulez beaucoup de nuit ? Prenez plutôt 25 à 35 %.',
    },
    {
      q: 'Mes vitres arrière sont déjà fumées d’usine (« surteintées ») : quel résultat ?',
      a: 'Plus foncé que le chiffre du film. Un film 35 % sur une vitre qui laisse passer 20 % de la lumière donne environ 7 % au total. Un film plus clair peut donc suffire.',
    },
    {
      q: 'Ai-je droit à une teinte à l’avant ?',
      a: `Le pare-brise et les vitres avant doivent laisser passer au moins ${G.frontMin} % de la lumière, vitre et film compris. Un film ${lightest} % sur une vitre d’origine donne en général autour de ${onTypicalGlass(lightest)} % : seule une mesure sur la voiture, film posé, permet de conclure. Sous le seuil : ${glazingPenalty}.`,
    },
    {
      q: 'Combien pour ma voiture ?',
      a: `De ${Math.min(...prices)} à ${Math.max(...prices)} € pour les vitres arrière et la lunette, pose comprise, au même prix dans les six teintes. Choisissez votre voiture sur cette page : son prix s’affiche, et le rendez-vous se prend en ligne.`,
    },
    {
      q: 'Faut-il créer un compte ?',
      a: 'Non. L’outil est gratuit et rien n’est à installer. La teinte choisie reste dans votre navigateur ; elle ne part qu’avec le devis ou le rendez-vous que vous envoyez vous-même.',
      photo: {
        q: 'Ma photo est-elle envoyée quelque part ?',
        a: 'Non. Tout se calcule dans votre téléphone ou votre ordinateur : la photo n’en sort pas, sauf si vous la joignez vous-même à un devis. L’outil est gratuit et sans compte.',
      },
    },
    {
      q: 'Le rendu est-il fidèle ?',
      a: 'C’est une simulation : votre écran, la lumière du jour et le verre d’origine changent le rendu. Elle sert à comparer les teintes entre elles. Pour décider, les échantillons se regardent à l’atelier, à Vouvray, sur votre voiture.',
    },
  ],
};
