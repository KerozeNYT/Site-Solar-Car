# Suivi du référencement

Tenu par le prompt maître (`docs/PROMPT-MASTER-SEO.md`) : la carte des mots-clés, puis un relevé daté
à chaque passage. Chaque chiffre porte sa source ; « non mesuré » veut dire que l'outil n'était pas
accessible ce jour-là, pas que la valeur est nulle.

## Carte des mots-clés (mise à jour : 6 décembre 2026)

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
| covering tours, covering voiture tours, covering tours 37 | 90, 30 et 10 | faible | `/covering-tours/` | non mesuré | page peu liée (5 pages du site y mènent) : renforcer le maillage |
| detailing tours | 50 | faible | `/detailing-tours/` | non mesuré | page peu liée (4 pages y mènent) : renforcer le maillage |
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
| lustrage voiture (prix, tarif, professionnel) | 2 400 | forte | `/detailing-carrosserie/` | mot presque absent du site (5 pages, aucun titre) : à employer là où il est juste |
| film teinté voiture ; film vitre teinté | 1 900 ; 1 600 | forte | `/vitres-teintees/` | — |
| traitement céramique auto ; céramique voiture ; traitement céramique voiture ; protection céramique voiture | 1 000 ; 880 ; 590 ; 590 | forte | aucune page dédiée (forfait Signature de `/detailing-carrosserie/`, guide polissage-céramique-cire) | page de prestation à envisager |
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
« jaunis ou opaques »), « lustrage » (5 pages), « protection céramique » (1 page).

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

### Actions proposées (en attente d'accord)

Dans le code :
1. Bandeau promotionnel sans décalage de page.
2. Liens vers `/covering-tours/` et `/detailing-tours/` depuis le pied de page, l'accueil et la
   page des zones.
3. Type d'entreprise `AutomotiveBusiness`, et description de l'entreprise sur les pages de
   prestations.
4. Vocabulaire des clients dans les textes existants (lustrage, anti-chaleur, vitres fumées,
   phares opaques, protection céramique), là où il est exact.
5. Page de prestation « traitement céramique » (texte et prix à valider par l'atelier).
6. `llms.txt` produit au build (effet non démontré).

Hors du site (atelier) : brancher Search Console au connecteur ; Bing Webmaster Tools et Crawler
Hints ; réglage des robots d'IA dans Cloudflare ; test des résultats enrichis sur six adresses ;
exports Trends, AnswerThePublic, Ubersuggest ; statistiques de la fiche Google ; décision sur
Sorank.
