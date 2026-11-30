# Fiche Google via Metricool (depuis le 30 novembre 2026)

Google a refusé l'accès à son API Business Profile (refus automatique du formulaire, 29/11/2026).
Les photos des réalisations passent donc par **Metricool**, qui a son propre accès Google :

- marque Metricool **Solar Car 37** (blogId `7498375`), réseau « Google Business Profile » (`gmb`) ;
- **2 publications par semaine** : mardi 9 h 30 et vendredi 17 h 30 (heure de Paris) ;
- chaque publication = une photo de la file (`https://www.solarcar37.fr/fiche-google/photos.json`)
  + un texte court, préparé à l'avance ;
- **publication automatique** par Metricool à l'heure prévue (choix de Nicolas, 30/11/2026). Pour
  une fiche Google, Metricool ne propose ni la publication par notification sur le téléphone
  (réservée à Instagram et TikTok), ni le bouton « Approuver » (abonnement « gestion d'équipe »
  requis, refusé par l'API : 403). Nicolas peut modifier ou supprimer chaque publication dans le
  calendrier Metricool avant sa date.

Le robot du serveur (`booking/fiche-google.js`) reste en place mais ne peut rien publier tant que
Google n'a pas donné son accord (quota 0).

## Règles des textes

- Vraies photos uniquement ; pas de numéro de téléphone (Google refuse les posts qui en
  contiennent) ; pas de prix ; pas de promesse non vérifiable.
- Feux arrière fumés : ne jamais écrire « homologué » ni « conforme ».
- Fin de texte : « Devis gratuit sur solarcar37.fr » puis « 📍 Vouvray, à quelques minutes de Tours ».
- Décembre 2026 (publications 1 à 7) : ligne en plus « 🎄 Jusqu'au 24 décembre : −15 % sur toutes nos
  prestations avec le code NOEL. » (même offre que sur Instagram et TikTok).
- Type Metricool : `gmbData.type = "publication"` (texte + photo, visible dans les actualités de la
  fiche).

## Les 22 publications (file du 29/11/2026)

Photo : `https://www.solarcar37.fr/fiche-google/<id>.jpg`

| # | Date | Photo (id) | Texte |
|---|---|---|---|
| 1 | mar. 1/12 9 h 30 | mclaren-720s-covering-noir-satine-avant | Face avant de la McLaren 720S, passée en noir satiné à l'atelier. Le covering change complètement le caractère d'une voiture, tout en protégeant la peinture d'origine… et il reste réversible. Un projet de couleur en tête ? Parlons-en ! Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 2 | ven. 4/12 17 h 30 | porsche-panamera-vitres-teintees-arriere | La Porsche Panamera 4, vue de l'arrière : lunette teintée et bandeau de feux, une ligne encore plus élégante. Des vitres teintées, c'est aussi plus d'intimité, plus de confort l'été et une vraie protection UV pour l'habitacle. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 3 | mar. 8/12 9 h 30 | bmw-serie-2-ciel-etoile-habitacle | La nuit tombe, et l'habitacle de cette BMW Série 2 change d'ambiance : un ciel étoilé au-dessus des sièges avant. Chaque trajet devient un petit moment à part. Envie d'étoiles dans votre voiture ? Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 4 | ven. 11/12 17 h 30 | bmw-m2-detailing-lustrage-avant | BMW M2 noire devant l'atelier, après lustrage : des reflets nets sur le capot et les ailes. Le noir ne pardonne rien… c'est justement là que le detailing fait toute la différence. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 5 | mar. 15/12 9 h 30 | audi-s1-ciel-etoile-violet | Ciel étoilé en lumière violette dans l'Audi S1. Une ambiance unique, réglée selon vos envies, pour redécouvrir votre habitacle. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 6 | ven. 18/12 17 h 30 | porsche-cayenne-coupe-vitres-teintees | Porsche Cayenne Coupé gris foncé : vitres arrière et lunette teintées. La silhouette s'affine, l'habitacle gagne en intimité et en fraîcheur. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 7 | mar. 22/12 9 h 30 | bmw-m2-covering-violet-34 | Cette BMW M2 a changé de couleur : covering violet et jantes bronze, un duo qui ne passe pas inaperçu. La peinture d'origine reste protégée dessous. Et vous, quelle couleur ? Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 8 | mar. 29/12 9 h 30 | audi-a7-sportback-vitres-teintees-profil | Audi A7 Sportback grise, de profil : les vitres arrière sombres soulignent sa ligne de coupé. Intimité, confort thermique et protection UV, posés à l'atelier. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 9 | mar. 5/1 9 h 30 | porsche-911-detailing | Une Porsche 911 orange devant l'atelier de Vouvray, après son detailing. Quand la peinture retrouve cette profondeur, on a juste envie de reprendre la route. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 10 | ven. 8/1 17 h 30 | mercedes-c63-break-vitres-teintees | Mercedes-AMG C 63 Break blanche : vitres arrière et lunette teintées noires. Le contraste blanc et noir, toujours aussi efficace. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 11 | mar. 12/1 9 h 30 | audi-a6-allroad-covering-kaki | Audi A6 Allroad en covering vert kaki mat, jantes bronze. Un look baroudeur, et une peinture d'origine protégée dessous. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 12 | ven. 15/1 17 h 30 | mercedes-a45-vitres-teintees | Mercedes-AMG A 45 blanche, de profil, vitres arrière teintées. Une compacte sportive encore plus affirmée, et un habitacle plus agréable au soleil. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 13 | mar. 19/1 9 h 30 | mercedes-classe-a-covering | Mercedes Classe A grise aux accents orange, devant l'atelier. Quelques touches de covering suffisent parfois à donner une vraie personnalité à une voiture. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 14 | ven. 22/1 17 h 30 | mazda-3-detailing-profil | Mazda 3 gris clair, de profil, devant la porte de l'atelier, après son detailing. Une voiture bien entretenue, ça se voit… et ça se garde plus longtemps. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 15 | mar. 26/1 9 h 30 | porsche-cayenne-feux-arriere-fonces | Porsche Cayenne noir aux feux arrière fumés, devant l'atelier. Un détail qui change toute la signature arrière de la voiture. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 16 | ven. 29/1 17 h 30 | peugeot-206-feux-arriere-fonces | Peugeot 206 blanche aux feux arrière foncés : la preuve qu'un petit changement peut donner un vrai coup de jeune. Toutes les voitures ont droit à leur moment ! Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 17 | mar. 2/2 9 h 30 | mclaren-720s-covering-noir-satine-34 | La McLaren 720S noir satiné, de trois quarts avant : les reflets doux du film sous l'éclairage de l'atelier. Le satiné, c'est l'élégance discrète. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 18 | ven. 5/2 17 h 30 | bmw-m2-detailing-lustrage-arriere | L'arrière de la BMW M2 noire, peinture lustrée et feux arrière. Après un lustrage, le noir redevient profond, presque comme un miroir. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 19 | mar. 9/2 9 h 30 | bmw-m2-covering-violet-profil | La BMW M2 violette, vue de près : les reflets du film sur l'aile et le capot. Un covering bien posé, c'est aussi dans les détails que ça se joue. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 20 | ven. 12/2 17 h 30 | porsche-911-detailing-arriere | L'arrière de la Porsche 911 orange, peinture brillante sous le ciel bleu. Le detailing, c'est redonner à une voiture l'éclat qu'elle mérite. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 21 | mar. 16/2 9 h 30 | audi-a6-allroad-covering-kaki-arriere | L'Audi A6 Allroad vert kaki mat, de trois quarts arrière. Un covering qui lui va comme un gant, pour un break qui ne ressemble à aucun autre. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |
| 22 | ven. 19/2 17 h 30 | mercedes-classe-a-covering-34 | Mercedes Classe A grise de trois quarts avant, filets orange sur le bouclier. Le genre de détail qui fait se retourner les passants. Devis gratuit sur solarcar37.fr. 📍 Vouvray, à quelques minutes de Tours |

## État

- [x] Fiche Google reliée à la marque Solar Car 37 (`gbpData` =
  `accounts/113381945020068210387/locations/10154223012645834309`, 30/11/2026).
- [x] 22 publications programmées (30/11/2026), du mardi 1er décembre 2026 au vendredi
  19 février 2027, sans les vendredis 25 décembre et 1er janvier. Le texte du 15/12 ajoute
  « Et si c'était le cadeau de Noël idéal ? ».
- [ ] Vérifier la 1re publication (mardi 1er décembre 9 h 30) sur la fiche.
- [ ] Vers le 10 février 2027 : programmer la suite avec les nouvelles réalisations du site
  (file `photos.json`, sans reprendre les 22 ci-dessus).
