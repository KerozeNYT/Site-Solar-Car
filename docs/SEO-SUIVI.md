# Suivi du référencement

Tenu par le prompt maître (`docs/PROMPT-MASTER-SEO.md`) : la carte des mots-clés, puis un relevé daté
à chaque passage. Chaque chiffre porte sa source ; « non mesuré » veut dire que l'outil n'était pas
accessible ce jour-là, pas que la valeur est nulle.

## Carte des mots-clés (mise à jour : 7 décembre 2026)

**Volumes** : Keyword Planner du compte Google Ads de l'atelier, France, français, recherches par
mois en moyenne, relevé du 6 décembre 2026. Google donne le même chiffre à toutes les variantes
d'une même requête (« vitre teinté », « vitre teintée », « vitres teintees »…) : une ligne = une
famille, les chiffres ne s'additionnent pas. **Concurrence** : celle des annonces Google Ads, pas la
difficulté en référencement naturel (Ubersuggest : non mesuré). **Position, clics** : non mesuré
(Search Console pas encore branchée). **Saison, tendance** (Google Trends) : non mesuré.

### Achat local (Tours et alentours)

| Requête | Volume / mois | Concurrence | Page cible | Position | Action |
|---|---|---|---|---|---|
| vitre teinté tours, vitres teintées tours | 90 et 20 | faible | `/vitres-teintees-tours/` | non mesuré | vérifier dans Search Console que Google choisit bien cette page et non `/vitres-teintees/` |
| covering tours, covering voiture tours, covering tours 37 | 90, 30 et 10 | faible | `/covering-tours/` | non mesuré | liée depuis toutes les pages depuis le 7 décembre 2026 (elle ne l'était que depuis 5) |
| detailing tours | 50 | faible | `/detailing-tours/` | non mesuré | liée depuis toutes les pages depuis le 7 décembre 2026 (elle ne l'était que depuis 4) |
| pose film solaire voiture tours | 10 | — | `/vitres-teintees-tours/` | non mesuré | — |
| rénovation phares tours, polissage voiture tours, traitement céramique tours, ciel étoilé voiture tours | 0 (sous le seuil de mesure) | — | pages des prestations | non mesuré | pas de page « Tours » à créer pour ces prestations |
| covering voiture, recherché depuis l'Indre-et-Loire | 110 | forte | `/covering-dechromage/` | non mesuré | seule requête pour laquelle l'outil a renvoyé un volume départemental |

Ces volumes sont petits : l'essentiel de la demande locale passe par des recherches sans nom de
ville (« vitre teintée », « covering voiture ») faites depuis la Touraine, où Google affiche la
carte. C'est donc la fiche Google qui pèse le plus.

### Prestations (France entière)

| Requête | Volume / mois | Concurrence | Page cible | Action |
|---|---|---|---|---|
| covering voiture | 14 800 | forte | `/covering-dechromage/` | — |
| vitre teintée (et variantes) | 12 100 | moyenne | `/vitres-teintees/` | — |
| vitres teintées voiture, teinte vitre voiture | 8 100 | forte | `/vitres-teintees/` | — |
| lustrage voiture (prix, tarif, professionnel) | 2 400 | forte | `/detailing-carrosserie/` | mot employé depuis le 7 décembre 2026 dans la description et la présentation des forfaits (le « lustrage » des clients est le forfait Éclat) |
| film teinté voiture ; film vitre teinté | 1 900 ; 1 600 | forte | `/vitres-teintees/` | — |
| traitement céramique auto ; céramique voiture ; traitement céramique voiture ; protection céramique voiture | 1 000 ; 880 ; 590 ; 590 | forte | `/traitement-ceramique/` (créée le 7 décembre 2026) | texte à relire par l'atelier ; prix « sur devis » tant qu'aucun tarif n'est validé |
| detailing voiture | 720 | forte | `/detailing-carrosserie/` | — |
| déchromage voiture | 260 | moyenne | `/dechromage/` | — |
| feu teinté ; teinte feux arrière ; film teinté phare homologué | 140 ; 110 ; 140 | forte | `/feux-arriere-teintes/`, `/guides/feux-teintes-legal/` | — |
| ciel étoilé voiture | non mesuré (aucun volume renvoyé) | — | `/ciel-etoile/` | — |

### Questions et conseils (France entière)

| Requête | Volume / mois | Concurrence | Page cible | Action |
|---|---|---|---|---|
| polir voiture | 9 900 | forte | `/guides/polissage-ceramique-cire/` | intention « à faire soi-même » |
| rénovation phares ; nettoyage phare voiture ; rénovateur phare ; optique de phares | 2 900 ; 2 900 ; 2 400 ; 720 | forte | `/renovation-phares/`, `/guides/phares-jaunis-renovation/` | beaucoup de recherches de kits et d'enseignes (Norauto, Feu Vert) |
| prix covering voiture | 2 900 | moyenne | `/guides/covering-voiture-prix/` | — |
| vitre teintée voiture réglementation ; loi vitres teintées (variantes) | 390 ; 260 | faible | `/guides/vitres-teintees-loi/` | concurrence la plus faible de la carte |

Mots que les clients tapent et que le site n'emploie pas ou presque (recherche dans le texte des
82 pages) : « anti-chaleur » (0 page), « vitre fumée » (0), « phare opaque » (0, le site écrit
« jaunis ou opaques »), « lustrage » (5 pages), « protection céramique » (1 page). Relevé du
6 décembre ; ces mots ont été ajoutés le 7 décembre là où ils sont exacts (voir plus bas).

---

## Relevé du 6 décembre 2026 (premier passage)

Le site est en ligne depuis le 17 novembre 2026 : trois semaines de recul.

### Ce qui a été mesuré

| Outil | État | Résultat |
|---|---|---|
| 1. Search Console | **non mesuré** | le connecteur n'est pas branché ; aucune position, aucun clic, aucun état d'indexation |
| 2. Keyword Planner | fait (5 appels) | la carte ci-dessus |
| 3. Google Trends | **non mesuré** | pas d'accès |
| 4. AnswerThePublic | **non mesuré** | pas d'accès |
| 5. Ubersuggest | **non mesuré** | pas d'accès |
| 6. Crawl (`node scripts/seo-audit.mjs --live https://www.solarcar37.fr`) | fait | 82 pages du plan du site, toutes en 200 ; 212 liens et fichiers internes vérifiés, 0 cassé ; 0 page orpheline ; aucune page à plus de 2 clics de l'accueil ; http et domaine nu → `www` en une redirection ; 14 anciennes adresses de local.fr redirigées en 301 ; adresse inconnue → 404 ; adresse canonique juste partout ; aucun `noindex` égaré ; compression active |
| 7. Vitesse | fait en laboratoire | tableau ci-dessous ; données de vrais visiteurs : non mesuré (Cloudflare Web Analytics ne renvoie aucun Web Vital par l'API, PageSpeed Insights saturé) |
| 8. Données structurées | fait hors test Google | JSON valide sur les 82 pages ; `AutoBodyShop` (accueil, atelier, contact, zones, communes), `Service`, `FAQPage`, `BreadcrumbList`, `Article` avec dates sur les 14 guides, `CreativeWork` sur les 18 réalisations ; aucun `aggregateRating` (conforme à la règle 2) ; test des résultats enrichis de Google : non passé (pas d'accès) |
| 9. Pages | fait | titres de 40 à 65 caractères (16 au-dessus de 60, aucun au-dessus de 70), descriptions de 121 à 160, un seul H1 partout, aucun doublon de titre, de description ou de H1, aucune image sans texte alternatif, de 467 à 4 864 mots |
| 10. Fiche Google | partiel | **5,0 sur 5, 304 avis** (note affichée par Google sur le site le 6 décembre) ; catégories, services, rythme des avis, concurrents du pack local, appels et itinéraires : non mesuré |
| 11. Assistants IA | partiel | `robots.txt` ouvert ; GPTBot, OAI-SearchBot, ClaudeBot et PerplexityBot reçoivent la page (test par nom d'agent) ; pas de `llms.txt` ; réglage Cloudflare des robots d'IA : non vérifiable par l'API ; Crawler Hints (IndexNow) : semble désactivé, à confirmer ; présence dans Bing et citations par ChatGPT, Claude, Gemini (Sorank) : non mesuré |

Vitesse, Lighthouse 13.7 sur le site en ligne, mobile simulé (un passage par page) :

| Page | Score | LCP | Temps de blocage | CLS |
|---|---|---|---|---|
| Accueil | 92 | 1,2 s | 220 ms | 0,115 |
| `/vitres-teintees/` | 91 | 2,0 s | 230 ms | 0,113 |
| `/vitres-teintees-tours/` | 88 | 1,2 s | 340 ms | 0,115 |
| `/guides/vitres-teintees-loi/` | 96 | 1,8 s | 30 ms | 0,113 |
| `/realisations/mclaren-720s-covering/` | 95 | 1,5 s | 130 ms | 0,114 |
| `/reservation/` | 96 | 1,1 s | 70 ms | 0,112 |

Sur ordinateur : accueil et `/vitres-teintees/` à 100, CLS 0,04. SEO et accessibilité : 100 sur
les six pages.

### Constats

1. **Rien n'est cassé.** Le contrôle technique ne trouve aucune erreur.
2. **Le CLS mobile dépasse le seuil (0,11 à 0,14 pour 0,1) sur toutes les pages, à cause du
   bandeau promotionnel** (« Offre de Noël », jusqu'au 25 décembre) : il arrive après le
   chargement et pousse la page d'une centaine de pixels (`showBand` dans `src/js/main.js`,
   `--band-h` dans `src/styles/main.css`). Sans bandeau, le défaut disparaît.
3. **`/covering-tours/` et `/detailing-tours/` sont les pages les moins liées du site** (5 et
   4 liens entrants, contre 90 pour `/vitres-teintees-tours/`), alors qu'elles visent les deux
   meilleures requêtes locales après les vitres teintées.
4. **Le traitement céramique n'a pas de page à lui**, alors que c'est une famille de recherches à
   part entière.
5. **Les pages de communes chargent la bibliothèque Google Maps** pour afficher la note (au repos,
   après le chargement) : c'est ce qui fait leur temps de blocage plus élevé en laboratoire.
6. **Le type déclaré aux moteurs est `AutoBodyShop`** (carrosserie), activité que l'atelier ne
   propose pas ; `AutomotiveBusiness` serait plus juste. Les pages de prestations citent
   l'entreprise sans la décrire sur la page.
7. **304 avis à 5,0** : la notoriété de la fiche Google est un point fort, à comparer aux ateliers
   du pack local.

### Objectifs

Pas d'objectif de position possible tant que Search Console n'est pas branchée : il n'y a pas de
point de départ. Objectifs mesurables dès maintenant : CLS mobile sous 0,1 sur les six pages
témoins avec un bandeau actif ; contrôle technique toujours à zéro erreur ; au prochain relevé,
positions de départ des requêtes « achat local » de la carte.

### Actions réalisées le 7 décembre 2026

Accord de l'atelier donné le 7 décembre (« lance les étapes »), puis pour la mise en ligne
(« mets tout en ligne ») : **en ligne depuis le 7 décembre 2026** (mesures sur le site plus bas).

1. **Bandeau promotionnel sans décalage de page.** La place du bandeau est faite d'un coup, avec
   le défilement décalé d'autant dans la même image : à l'écran rien ne bouge ; la page remonte
   ensuite pour montrer le bandeau. Sur les pages suivantes de la visite, la place est réservée
   avant le premier affichage (le bandeau est gardé douze heures dans le navigateur). Un premier
   essai, qui faisait glisser la page puis échangeait le glissement contre la vraie place, était
   encore compté comme un décalage par Chrome sur les pages à photo d'en-tête : abandonné.
   Le film de l'accueil ne prend pas ce défilement pour celui du visiteur (la version nette n'est
   toujours téléchargée qu'au premier vrai défilement, vérifié).
   Corrigé le jour même après la mise en ligne : voir « Mise en ligne et mesure sur le site ».
2. **Liens vers `/covering-tours/` et `/detailing-tours/`** depuis le pied de page de toutes les
   pages, l'accueil (« Vous venez de Tours ? ») et la page des zones : 90 pages y mènent, contre
   5 et 4.
3. **Type d'entreprise `AutomotiveBusiness`** à la place de `AutoBodyShop`, et l'entreprise décrite
   (nom, adresse, téléphone, horaires, zone) sur les pages de prestations, qui ne faisaient que la
   citer.
4. **Vocabulaire des clients**, là où il est exact : « vitres fumées » et « film anti-chaleur »
   (une question de plus sur `/vitres-teintees/`), « phares opaques » (`/renovation-phares/`),
   « lustrage » (`/detailing-carrosserie/` : c'est le forfait Éclat).
5. **Page `/traitement-ceramique/`**, écrite uniquement avec ce que le site disait déjà (forfait
   Signature céramique, déroulé, limites, entretien, option céramique des phares au prix de
   `content/pricing.js`). Aucun prix, aucune marque, aucune durée, aucune garantie : rien de cela
   n'est validé. **À relire par l'atelier**, puisqu'elle décrit son travail. C'est une page de
   prestation, pas une page « Tours » : « traitement céramique tours » n'a pas de volume mesuré.
6. **`llms.txt`** produit au build (l'atelier, ses prestations, ses guides, une ligne par page).
   Aucun moteur n'a dit s'en servir : effet non démontré.

Mesure après, en laboratoire (Lighthouse 13.7, mobile simulé, un passage par page), sur une copie
locale du site avec le vrai bandeau « Offre de Noël » :

| Page | CLS avant (en ligne, 6 déc.) | CLS après (copie locale, 7 déc.) |
|---|---|---|
| Accueil | 0,115 | 0 |
| `/vitres-teintees/` | 0,113 | 0 |
| `/vitres-teintees-tours/` | 0,115 | 0 |
| `/guides/vitres-teintees-loi/` | 0,113 | 0 |
| `/realisations/mclaren-720s-covering/` | 0,114 | 0 |
| `/reservation/` | 0,112 | 0 |
| `/traitement-ceramique/` (nouvelle) | — | 0 |

Sur ordinateur : 0 (0,04 avant). Vérifié aussi hors Lighthouse, sur dix types de pages, mobile et
ordinateur : première vue, fermeture par la croix, bandeau retiré par l'atelier pendant la visite,
visiteur déjà plus bas dans la page : 0 partout. SEO et accessibilité : 100 sur les sept pages.
Les autres chiffres de vitesse (LCP, temps de blocage) ne se comparent pas entre le site en ligne
et une copie locale : à relever de nouveau sur le site une fois la mise en ligne faite. À
conditions égales (ancienne et nouvelle version sur la même copie locale, deux passages chacune,
guide et `/vitres-teintees/`) : CLS de 0,09 – 0,10 à 0, LCP inchangé (3,0 s et 3,1 – 3,2 s dans
ces conditions), score de 88 – 92 à 90 – 94. Contrôle
technique (`node scripts/seo-audit.mjs`) : 83 pages au plan du site, zéro erreur.

### Mise en ligne et mesure sur le site (7 décembre 2026)

Mis en ligne en deux fois : les six actions à 9 h 50 (UTC), puis une correction du bandeau à
10 h 32. Vérifié sur le site : `/traitement-ceramique/` et `/llms.txt` répondent, la page est au
plan du site, `AutomotiveBusiness` est en place (plus aucun `AutoBodyShop`), l'hébergeur des
mentions légales est Cloudflare, le contrôle technique en ligne
(`node scripts/seo-audit.mjs --live https://www.solarcar37.fr`) ne signale rien sur 83 adresses et
212 liens internes.

**La correction.** Après la première mise en ligne, Lighthouse relevait encore un CLS de 0,124 sur
`/reservation/`, deux passages sur trois, alors que les autres pages étaient à 0. Cause trouvée
dans la trace : quand le navigateur est occupé au moment où le bandeau prend sa place, le premier
pas du glissement tombait dans la même image que la mise en place ; Chrome compte alors toute la
hauteur du bandeau comme un décalage, même si l'écran ne montre qu'un glissement. Toutes les pages
étaient exposées, pas seulement la réservation ; les essais du matin ne le voyaient pas parce que
le navigateur d'essai rend ses images autrement que le Chrome complet de Lighthouse. Corrigé : le
glissement laisse passer une image avant de bouger, et à la fermeture la place est retirée dans
une image à part. Reproduit puis vérifié dans Chrome complet avec un navigateur ralenti (image en
retard de 40 ms) : 0,124 avant, 0 après ; puis, mobile et ordinateur, première vue, croix et
bandeau retiré : 0 partout, sur onze types de pages en local et sur quatre pages du site.

Lighthouse 13.7 sur le site en ligne après la correction, mobile simulé, avec le bandeau « Offre
de Noël » :

| Page | Passages | Score | LCP | Temps de blocage | CLS | CLS le 6 déc. |
|---|---|---|---|---|---|---|
| Accueil | 6 | 98 – 99 (94 – 95 sur deux) | 1,2 s (2,8 s sur deux) | 80 – 160 ms | 0 | 0,115 |
| `/vitres-teintees/` | 1 | 96 | 2,0 s | 200 ms | 0 | 0,113 |
| `/vitres-teintees-tours/` | 1 | 90 | 1,4 s | 390 ms | 0 | 0,115 |
| `/guides/vitres-teintees-loi/` | 1 | 99 | 2,0 s | 40 ms | 0 | 0,113 |
| `/realisations/mclaren-720s-covering/` | 1 | 100 | 1,4 s | 20 ms | 0 | 0,114 |
| `/reservation/` | 5 | 97 – 100 | 1,1 s (2,1 s sur un) | 70 – 170 ms | 0 | 0,112 |
| `/traitement-ceramique/` | 1 | 90 | 2,1 s | 380 ms | 0 | — |

Sur ordinateur (accueil, `/vitres-teintees/`, `/reservation/`) : 100, CLS 0. SEO et accessibilité :
100 partout. « Bonnes pratiques » : 96, à cause du poste de mesure (son réseau bloque la balise
de statistiques de Cloudflare, d'où une erreur en console) et non du site. Deux passages
(un sur `/reservation/`, un sur l'accueil) ont échoué côté outil (`NO_NAVSTART`) et ne comptent pas.

**À surveiller : le plus grand élément de l'accueil.** Sur deux des six passages de l'accueil
(les deux premiers après la mise en ligne), Chrome a retenu comme « plus grand élément affiché »
l'emblème qui tourne dans le décor, dessiné après le chargement, au lieu du texte d'introduction :
LCP simulé de 2,8 s au lieu de 1,2 s. Ce n'est pas la correction du bandeau : ancienne et nouvelle
version donnent le même résultat sur des copies de laboratoire (quatre passages chacune : le
texte d'introduction retenu à chaque fois, même LCP, scores de 97 – 98 des deux côtés) et les
quatre passages suivants sur le site sont revenus à 1,2 s.
Fréquence chez de vrais visiteurs : non mesuré. Si le rapport d'expérience de Chrome (Search
Console, Core Web Vitals) montre un LCP mobile dégradé sur l'accueil, la piste est là : faire en
sorte que cet emblème ne compte pas (décision à prendre avec l'atelier, rien n'a été changé).

Ces chiffres sont des mesures de laboratoire. Les données de vrais visiteurs (CrUX) : non mesuré.

### Reste à faire

Par l'atelier : relire `/traitement-ceramique/` (elle est en ligne) ; brancher Search Console au
connecteur ; Bing Webmaster Tools et Crawler Hints ; réglage des robots d'IA dans Cloudflare ;
test des résultats enrichis sur six adresses ; exports Trends, AnswerThePublic, Ubersuggest ;
statistiques de la fiche Google ; décision sur Sorank.

Au prochain relevé : Core Web Vitals des vrais visiteurs (Search Console) ; positions de départ ;
indexation de `/traitement-ceramique/` ; LCP de l'accueil (voir « À surveiller »).
