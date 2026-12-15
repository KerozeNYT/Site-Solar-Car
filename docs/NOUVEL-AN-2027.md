# Nouvel An 2027 : programmé du 1er au 10 janvier

Préparée le 14 décembre 2026 à la demande de l'atelier : « pas de promotion, sans trop dénaturer le
site, un bandeau bonne année ou des petits feux d'artifice ». **Confirmée par l'atelier le 15 décembre
2026 et programmée** : le look `nouvel-an` du 1er janvier 2027 à minuit au 10 janvier 23 h 59 (heure
de Paris, `content/themes.js`) et le bandeau « Bonne année 2027 » aux mêmes dates
(`content/promos.js`, `bannerSeeds`, `nouvel-an-2027`, enregistré par le serveur de réservation au
déploiement du 15 décembre). Rien d'autre à faire le jour J : les pages changent seules à leur
ouverture. L'atelier peut couper ou modifier le bandeau dans son espace (« Codes et promos »).

## Ce qui est prêt

- **Le look `nouvel-an`** (`content/themes.js`, `src/styles/main.css`, « nouvel-an »), habillé
  davantage le 14 décembre à la demande de l'atelier (« un peu plus d'artifices et de couleur ») :
  la base noir et or reste (boutons dorés, logo habituel), avec en plus :
  - un ciel de fête en haut du décor : halos violet, rose et champagne ;
  - les mots en italique des titres en dégradé or, rose et violet ;
  - une étoile ✦ qui change de couleur devant les petits titres, une étoile qui scintille au coin
    du logo ;
  - une guirlande de lumières de couleur (or, rose, violet, cyan, vert) sous l'en-tête et au bord
    du pied de page ;
  - **un feu d'artifice d'une dizaine de secondes à l'arrivée** (une fois par visite) : bouquets
    or, rose, violet, cyan et vert, anneaux, saules dorés, crépitements ; ensuite un ou deux
    bouquets de temps en temps (toutes les 14 à 26 secondes), seulement en haut de page ;
  - **des confettis** qui tombent doucement sur toutes les pages, comme la neige de Noël
    (`src/js/fireworks.js`). Rien de tout ça ne bouge pour les visiteurs qui ont demandé à leur
    appareil de réduire les animations ; le dessin s'arrête quand l'onglet est caché.
- **Le style de bandeau « Nouvel An »** (ciel de nuit bleu, violet et rose, titre et bouton dorés, étincelles de couleur). Le serveur de réservation
  l'accepte et l'espace atelier le propose (« Codes et promos », Style « Nouvel An »). Un bandeau
  **sans code** n'affiche plus de compte à rebours (c'est un message, pas une offre).

Aperçu du look, à n'importe quelle date :
`https://www.solarcar37.fr/?apercu-theme=nouvel-an&feux=1` ; le bandeau : `?apercu-bandeau=nouvel-an-2027` ;
retour normal : `?apercu-theme=aucun`.

## Le bandeau proposé

- Titre : **Bonne année 2027**
- Texte : « L'atelier SOLAR CAR 37 vous souhaite une belle et heureuse année 2027. Merci pour votre
  confiance ! Vitres teintées, detailing, covering, ciel étoilé : on se retrouve à Vouvray dès le
  4 janvier. » (l'atelier est fermé du 23 décembre au 3 janvier inclus)
- Bouton : « Prendre rendez-vous » (vers la réservation, sans code)
- Dates proposées : du 1er au 10 janvier 2027.

## Ce qui a été fait le 15 décembre (l'atelier a confirmé)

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
