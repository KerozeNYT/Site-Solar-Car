/** Home page, last screen: the hexagon ceiling of the workshop goes out tube after tube while the page
 *  scrolls (src/js/scenes/fin.js); one hexagon stays lit around the phone number. The hours and the
 *  closures come from content/site.js. */
export default {
  on: true,
  title: 'Éteignez en partant.',
  // beside the number: when the workshop is closed, a call may stay unanswered
  quote: 'Devis gratuit, réponse sous 48 h ouvrées',
  // {heures}: « du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h ». The script writes instead when
  // the workshop opens next: « L'atelier rouvre lundi 4 janvier à 8 h. »
  open: 'L’atelier est ouvert {heures}.',
  ask: { label: 'Demander un devis', href: '/contact/' },
  chat: 'WhatsApp',
  book: { label: 'Prendre RDV', href: '/reservation/' },
  said: 'Le plafond de l’atelier, dessiné',
};
