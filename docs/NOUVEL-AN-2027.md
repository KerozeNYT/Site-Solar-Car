# Nouvel An 2027 : la maquette (préparée, PAS programmée)

Préparée le 14 décembre 2026 à la demande de l'atelier : « pas de promotion, sans trop dénaturer le
site, un bandeau bonne année ou des petits feux d'artifice ». **Rien n'est programmé** : le look n'a
pas de dates (`content/themes.js`) et aucun bandeau n'est enregistré. L'atelier valide la maquette,
puis on programme le passage au 1er janvier 2027 à minuit (heure de Paris).

## Ce qui est prêt

- **Le look `nouvel-an`** (`content/themes.js`, `src/styles/main.css`, « nouvel-an ») : le noir et
  or habituel est **gardé** (boutons dorés, logo habituel, sans bonnet ni neige). En plus :
  - une étincelle dorée ✦ devant les petits titres ;
  - une rangée de petites lumières dorées qui scintillent sous l'en-tête ;
  - un halo champagne en haut du décor ;
  - **des petits feux d'artifice dorés** pendant environ six secondes à l'arrivée sur le site, une
    seule fois par visite (`src/js/fireworks.js`). Rien pour les visiteurs qui ont demandé à leur
    appareil de réduire les animations ; le dessin s'arrête quand l'onglet est caché.
- **Le style de bandeau « Nouvel An »** (noir et or, quelques étincelles). Le serveur de réservation
  l'accepte et l'espace atelier le propose (« Codes et promos », Style « Nouvel An »). Un bandeau
  **sans code** n'affiche plus de compte à rebours (c'est un message, pas une offre).

Aperçu du look, à n'importe quelle date (le bandeau n'y est pas, il n'existe pas encore) :
`https://www.solarcar37.fr/?apercu-theme=nouvel-an&feux=1` ; retour normal : `?apercu-theme=aucun`.

## Le bandeau proposé

- Titre : **Bonne année 2027**
- Texte : « L'atelier SOLAR CAR 37 vous souhaite une belle et heureuse année 2027. Merci pour votre
  confiance ! Vitres teintées, detailing, covering, ciel étoilé : on se retrouve à Vouvray dès le
  4 janvier. » (l'atelier est fermé du 23 décembre au 3 janvier inclus)
- Bouton : « Prendre rendez-vous » (vers la réservation, sans code)
- Dates proposées : du 1er au 10 janvier 2027.

## Le jour où l'atelier confirme

1. `content/themes.js` : sur la ligne `nouvel-an`, `starts: '2027-01-01'` et `ends: '2027-01-10'`
   (ou la date de fin choisie). Le look de Noël s'arrête le 31 décembre à 23 h 59 : les pages
   passent au Nouvel An à minuit, à leur ouverture, sans reconstruire le site.
2. `content/promos.js`, `bannerSeeds` : le bandeau ci-dessus, `id: 'nouvel-an-2027'`,
   `theme: 'nouvel-an'`, `starts: '2027-01-01'`, `ends: '2027-01-10'`, sans `code` ; puis
   déployer le serveur de réservation (le bandeau s'enregistre au démarrage). L'atelier peut aussi
   le créer lui-même dans « Codes et promos ».
3. Construire, pousser, vérifier en ligne avec `?apercu-bandeau=nouvel-an-2027`.

Entre le 26 et le 31 décembre, il n'y a plus de bandeau (Noël se termine le 25) ; le look de Noël
reste jusqu'au 31.
