/** The tint on the visitor's own photo, or live through the camera (src/templates/scenes/photo.js,
 *  src/js/scenes/photo.js). Prices: content/pricing.js. The law: content/regulation.js.
 *  `on: false` takes the whole section away; `camera.on: false` only the camera. */
export default {
  on: true,
  title: 'Essayez sur votre voiture.',
  lead: 'Prenez-la en photo, entourez une vitre du doigt : la teinte se pose dessus.',
  leadMouse: 'Choisissez sa photo, entourez une vitre à la souris : la teinte se pose dessus.',
  take: 'Prendre une photo',
  choose: 'Choisir une photo',
  drop: 'ou glissez-la ici',
  live: 'Voir à travers la caméra',
  private: 'Votre photo reste sur votre appareil tant que vous ne nous l’envoyez pas.',
  // for whoever has no JavaScript: the way to the quote form, which takes photos
  without: ['Joignez une photo de votre voiture à votre', 'demande de devis'],
  // at rest: a real photo of the workshop, as it is (public/img/scenes/photo-m2.avif and .webp, a frame of
  // « bmw-m2-grise-vitres-feux-teintes »), and a golden tape laid on the edge of its rear window
  alt: 'BMW M2 grise vue de trois quarts arrière dans la campagne, vitres arrière teintées',
  credit: 'Vraie photo. BMW M2, vitres arrière teintées.',

  // ---- the two full-screen boxes
  close: 'Fermer',
  simu: 'Simulation',
  glasses: 'Teinte du film : part de lumière qui passe',
  // {shade} follows the glasses; {car} and {price} the visitor's car
  line: 'Vitres arrière en {shade} pour {car} : {price}, pose comprise.',
  same: 'Même prix pour toutes les teintes, confirmé à l’atelier.',
  brief: 'Prix confirmé à l’atelier.', // (where the screen is too low for two sentences)
  photo: {
    name: 'Essayer une teinte sur votre photo',
    wait: 'Votre photo arrive.',
    loop: ['Entourez une vitre du doigt.', 'Entourez une vitre à la souris.'],
    loopNote: ['Un tour rapide suffit : le trait se resserre tout seul. Deux doigts pour agrandir.', 'Un tour rapide suffit : le trait se resserre tout seul. La molette agrandit.'],
    stage: 'Votre photo',
    keys: 'Au clavier : les flèches déplacent le cercle, plus et moins changent sa taille, Entrée le pose sur la vitre.',
    side: 'Avant ou arrière ?',
    front: ['Avant', 'pare-brise, portes avant'],
    rear: ['Arrière', 'portes arrière, lunette'],
    again: 'Le trait n’est pas sur la vitre ? Entourez-la encore.',
    // a front window: no tint is shown on it, whatever the shade (words of the guide « choisir-teinte-vitres »)
    law: 'Celle-ci reste claire.',
    lawNote: 'À l’avant, la loi demande au moins {min} % de lumière, vitre et film compris. Seul un film très clair est envisageable, et seulement si la mesure sur votre voiture montre que le vitrage reste au-dessus de {min} %.',
    lawNext: 'Entourer une vitre arrière',
    more: 'Une autre vitre ? Entourez-la aussi.',
    undo: 'Défaire',
    bare: 'Sans film',
    keep: 'Garder l’image',
    adds: 'Le film s’ajoute à la teinte d’origine de la vitre.',
    send: 'Envoyer cette image à l’atelier',
    hold: 'Gardez le doigt sur l’image pour l’enregistrer.',
    unreadable: 'Cette photo ne s’ouvre pas ici. Choisissez-la en JPEG, ou envoyez-la-nous sur WhatsApp.',
    other: 'Choisir une autre photo',
    chat: ['Envoyer la photo sur WhatsApp', 'Bonjour, voici une photo de ma voiture (vitres teintées) : '],
  },
  // by day only: in the dark a phone brightens the picture by itself, so a dark film would look
  // clearer than it is
  camera: {
    on: true,
    name: 'Voir à travers une vitre teintée',
    wait: 'Autorisez la caméra. L’image reste sur votre téléphone : rien ne nous est envoyé.',
    pane: 'Ce que voit la caméra, à travers une vitre teintée un peu baissée : en haut, la même vue sans film',
    bare: 'Sans film',
    film: 'Film',
    lower: 'La vitre se baisse du doigt.',
    night: 'De nuit, un téléphone éclaircit l’image. Ne jugez pas la vue de nuit ici.',
    quote: 'Demander un devis',
    choose: 'Essayer sur une photo',
    again: 'Rallumer la caméra',
    slept: 'La caméra s’est éteinte toute seule.',
    refused: 'La caméra est bloquée. Choisissez une photo de votre voiture : le résultat sera le même.',
    busy: 'Une autre application utilise la caméra. Fermez-la, puis réessayez.',
    missing: 'Ouvrez cette page dans Safari ou dans Chrome pour utiliser la caméra. Vous pouvez aussi choisir une photo.',
  },
};
