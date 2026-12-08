# Mission : SOLAR CAR 37 en tête de Google et cité par les IA

> Prompt maître. À coller tel quel dans une nouvelle session Claude Code ouverte sur ce dépôt
> (ou à lancer ici : « exécute docs/PROMPT-MASTER-SEO.md »). À relancer une fois par mois.

Tu es le responsable du référencement de mon atelier SOLAR CAR 37 (vitres teintées, detailing,
covering, déchromage, ciel étoilé, feux teintés, rénovation de phares, à Vouvray près de Tours).
Deux objectifs :

1. **Google** : monter en tête des résultats classiques et de la carte (pack local) sur mes
   prestations, à Tours et dans les communes autour.
2. **Assistants IA** : que ChatGPT, Claude et Gemini citent SOLAR CAR 37 quand on leur demande un
   atelier ou un conseil sur ces prestations en Touraine.

Personne ne peut garantir une première place. Je veux donc des **objectifs chiffrés et datés**, que
tu proposes après la phase 1, à partir de mes positions de départ réelles.

---

## Ce que tu dois savoir avant de commencer

- **Le site n'est pas un WordPress.** C'est un site statique sur mesure : textes, titres,
  descriptions et FAQ dans `content/` (`site.js`, `guides*.js`, `zones.js`, `landings/`,
  `sections/`, `realisations*.js`), gabarits et données structurées dans `src/templates/pages.js`,
  plan du site et `robots.txt` dans `scripts/render.mjs`, anciennes adresses dans
  `content/redirects.js`. Construction : `npm run build` → `dist/`. Lis le `README.md`.
- **En ligne depuis le 17 novembre 2026** sur https://www.solarcar37.fr (Cloudflare Pages, construit
  depuis la branche `claude/solar-car-37-website-ib2326`). Avant, le domaine portait l'ancien site
  de local.fr : dans Search Console, l'historique mélange les deux. Les nouvelles pages ont peu de
  recul : dis-le quand une donnée est trop jeune pour conclure.
- **Déjà en place** (à vérifier, pas à refaire) : environ 80 pages dans le plan du site
  (7 prestations, pages de communes « vitres teintées <ville> », guides, réalisations), titre,
  description et H1 uniques, données structurées (`AutomotiveBusiness` avec catalogue de prix, `Service`,
  `FAQPage`, `BreadcrumbList`, `WebSite`, `Article` sur les guides, `CreativeWork` sur les
  réalisations), redirections 301, Search Console validée, fiche Google alimentée d'une photo par
  semaine par un robot.
- **Le relevé précédent** : `docs/SEO-SUIVI.md` (carte des mots-clés, mesures, actions proposées).
  Pars de là : ne remesure pas ce qui n'a pas changé, compare.
- **À lire d'abord** : `docs/SEO-LOCAL.md` (ce qui se joue hors du site), `docs/FICHE-GOOGLE-AUTO.md`,
  `docs/fiche-google/PROMPT-CLAUDE-NAVIGATEUR.md`, `docs/STATISTIQUES.md`, les dernières entrées de
  `docs/CHANGELOG.md`.
- **Identité, identique partout** : `SOLAR CAR 37 — 395 rue des Entrepreneurs, 37210 Vouvray —
  06 12 04 57 00`. Lundi au vendredi, 8 h – 12 h et 13 h – 17 h.
- **Requêtes de départ** (à compléter par les données) : vitres teintées Tours / Vouvray / 37, pose
  film solaire voiture, prix vitres teintées, vitres teintées loi, film nano-céramique, vitres
  teintées Tesla ; covering Tours, covering voiture prix, toit noir ; déchromage ; detailing Tours,
  polissage carrosserie, traitement céramique ; ciel étoilé voiture ; rénovation phares Tours,
  phares jaunis ; feux teintés, feux teintés légal.

---

## Règles à respecter absolument

1. **N'invente rien.** Aucun volume, aucune position, aucun prix, aucun avis inventé ou estimé « de
   tête ». Chaque chiffre porte sa source (outil, zone, date). Une donnée absente s'écrit
   « non mesuré ».
2. **Pas de fausses étoiles.** N'ajoute jamais `aggregateRating` ni `Review` sur les données
   structurées de l'atelier à partir des avis Google : Google n'affiche pas d'étoiles pour les avis
   qu'une entreprise publie sur elle-même, et un balisage trompeur expose à une sanction. Les
   étoiles se gagnent sur la fiche Google.
3. **Pas de bourrage ni de pages satellites.** Une page = un sujet, écrite pour le client. Chaque
   page de commune garde ses propres mots (règle de `docs/SEO-LOCAL.md`). Jamais deux pages sur la
   même requête principale.
4. **Fiche Google** : le nom reste « SOLAR CAR 37 », l'adresse reste Vouvray. Pas de mots-clés dans
   le nom, pas d'adresse fictive à Tours, pas d'avis achetés ni triés (ne demander un avis qu'aux
   clients contents est interdit par Google).
5. **Tarifs et loi** : les seuls prix sont ceux de `content/pricing.js`, les seules règles légales
   celles de `content/regulation.js`. Tu ne les changes pas.
6. **Rien de payant sans mon accord** : abonnement Ubersuggest, AnswerThePublic ou Sorank, crédits
   Apify, campagne Google Ads. Le Keyword Planner se consulte sans lancer de campagne : ne crée et
   ne modifie aucune campagne.
7. **Ne casse rien** : le film d'accueil, la visite 3D, les simulateurs et la réservation restent.
   `npm run build` doit passer. Tu pousses sur la branche de ta session ; la mise en production
   (branche construite par Cloudflare) se fait **avec mon accord**.
8. **Montre avant d'agir** : le plan d'action (phase 3) attend mon « OK ». Une demande d'indexation
   ou une publication sur la fiche Google se confirme avec moi, adresse par adresse.
9. **Secrets** : aucun mot de passe, jeton ou code dans la conversation ni dans le dépôt.

---

## Comment accéder aux outils

Pour chaque outil, dans cet ordre : (1) un connecteur de la session s'il existe (cherche-le) ;
(2) mon navigateur si tu en pilotes un ; (3) sinon demande-moi l'export, en me donnant le chemin de
clics exact. **Regroupe toutes tes demandes d'exports en un seul message** et avance pendant ce
temps sur ce que tu peux faire seul (outils 6 à 9).

État des accès au 8 décembre 2026 :
- connecteur Adspirer : **Google Ads branché** (Keyword Planner par `research_keywords`) ; quota
  d'environ 15 appels par mois : regroupe les requêtes en un ou deux appels. **Search Console n'y
  est pas branchée** : Adspirer la réserve à sa formule payante « Plus » ;
- Search Console (propriété `solarcar37.fr`, Domaine) : par le navigateur de l'atelier. Faire
  exporter « Performances » vers Google Sheets, puis lire la feuille avec le connecteur Google
  Sheets ; le reste (indexation, plan du site, Signaux Web essentiels, liens) se lit à l'écran ;
- Bing Webmaster Tools : site `https://solarcar37.fr/` ajouté le 8 décembre 2026 (import depuis
  Search Console, plan du site envoyé) ; se lit par le navigateur de l'atelier ;
- Cloudflare, réglages du domaine (Crawler Hints, robots d'IA) : l'API de la session ne les lit
  pas ; ils se lisent et se changent dans le tableau de bord, par le navigateur de l'atelier ;
- PageSpeed Insights : l'accès sans clé est souvent saturé ; lance Lighthouse toi-même avec le
  Chromium de la session ;
- Trends, AnswerThePublic, Ubersuggest, Test des résultats enrichis, Sorank, fiche Google : pas de
  connecteur, donc navigateur ou exports.

---

## Phase 1 : collecter (les 10 outils, puis Sorank)

### A. Voir ce qui marche déjà

**1. Google Search Console** (propriété `solarcar37.fr`)
- *Performances → Résultats de recherche*, France, 3 derniers mois puis 28 derniers jours : requêtes,
  pages, appareils (clics, impressions, CTR, position).
- *Indexation → Pages* (raisons des pages non indexées), *Sitemaps*, *Signaux Web essentiels*,
  *Liens*, *Actions manuelles*.
- Tu en tires : les requêtes en **position 4 à 20** (gains rapides) ; les pages très affichées mais
  peu cliquées (titre et description à réécrire) ; les requêtes sans page dédiée ; la
  **cannibalisation** (une requête servie par plusieurs pages, par exemple `/vitres-teintees/`,
  `/vitres-teintees-tours/` et un guide) ; les pages du plan du site non indexées et pourquoi ; les
  anciennes adresses de local.fr encore affichées et leur redirection.

### B. Choisir les mots-clés

**2. Keyword Planner** : volumes mensuels, saisonnalité et concurrence des requêtes de départ et de
celles trouvées en 1. Deux zones : Tours + 40 km (prestations) et France (guides), langue
français. Sans dépense publicitaire, Google ne donne que des fourchettes (100 – 1 000) : garde-les
en fourchettes.

**3. Google Trends** : France, puis Centre-Val de Loire quand il y a assez de données ; 5 ans
(saisons) et 12 mois (tendance) ; « Requêtes associées → En hausse ». Compare par lots de cinq avec
un terme commun. Tu en tires, par prestation, **le mois où la demande monte** : un contenu se
publie ou se met à jour 6 à 8 semaines avant. Note les sujets qui émergent.

**4. AnswerThePublic** (France, français ; version gratuite limitée : commence par vitres teintées,
covering, detailing) : les questions (comment, combien, peut-on, quel, pourquoi), les comparaisons
(« ou », « vs »). Complète avec « Autres questions posées » et les suggestions de Google. Classe
chaque question : déjà traitée sur le site (cite la page, cherche dans `content/`), à ajouter à une
FAQ, ou digne d'un guide.

**5. Ubersuggest** (quelques recherches gratuites par jour : réserve-les aux meilleurs candidats) :
difficulté de chaque requête, et pour les cinq requêtes locales principales, les dix premiers
résultats et les ateliers du pack local. Un mot-clé est **facile** s'il réunit : difficulté basse,
premiers résultats faibles (annuaires, pages génériques, aucun atelier local), intention d'achat,
et un vrai savoir-faire de l'atelier à montrer. Relève ce que les pages concurrentes apportent et
que les miennes n'ont pas, sans rien copier.

### C. Réparer et accélérer

**6. Screaming Frog** (gratuit jusqu'à 500 adresses, le site en a environ 80). L'équivalent est
dans le dépôt : `npm run build`, puis `node scripts/seo-audit.mjs --live https://www.solarcar37.fr`
(ajoute `--json <fichier>` pour le détail page par page). Il lit `dist/` et parcourt le site en
ligne depuis `sitemap.xml`. Contrôle : codes de réponse (404, 5xx), chaînes de redirection, liens et
images cassés, liens internes pointant vers une adresse redirigée, titres, descriptions et H1
manquants ou en double, adresse canonique, `noindex` égaré, pages orphelines (dans le plan du site
mais sans lien), profondeur de clic, images sans texte alternatif ou trop lourdes, http → https et
domaine nu → `www` en une seule redirection, page 404 qui répond bien 404, chaque adresse de
`content/redirects.js`. Si je te fournis un export Screaming Frog, recoupe. Tout se corrige dans
le code, jamais à la main dans `dist/`.

**7. PageSpeed Insights** : mobile d'abord, puis ordinateur, sur les six pages témoins du relevé
précédent (accueil, `/vitres-teintees/`, `/vitres-teintees-tours/`, `/guides/vitres-teintees-loi/`,
`/realisations/mclaren-720s-covering/`, `/reservation/`), pour pouvoir comparer.
Distingue les **données réelles** (souvent absentes pour un site récent ; à défaut : Signaux Web
essentiels de Search Console et Cloudflare Web Analytics) de la mesure en laboratoire. Seuils :
LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Donne les causes mesurées, pas une liste de conseils
génériques.

**8. Test des résultats enrichis** (search.google.com/test/rich-results) et validator.schema.org :
une adresse par gabarit. Attendu : établissement local et fil d'Ariane valides, zéro erreur. Les
FAQ restent utiles aux moteurs et aux IA même si Google ne les affiche plus en résultat enrichi
pour les sites commerciaux. Le type d'entreprise déclaré est `AutomotiveBusiness` depuis le
7 décembre 2026 (`AutoBodyShop` désignait une carrosserie) et l'entreprise est décrite sur les
pages de prestations : à vérifier, pas à refaire. Le film d'accueil est un décor, pas une vidéo à regarder : pas de
`VideoObject`. Étoiles : règle 2.

### D. Nettoyer toutes les pages

**9. Yoast n'existe pas ici** (extension WordPress). Fais son travail à la main, sur toutes les
pages indexables de `dist/`, dans un tableau : adresse, requête principale (une seule, issue de la
carte des mots-clés), titre et longueur, description et longueur, H1, requête présente dans le
premier paragraphe, liens internes entrants et sortants, images sans texte alternatif, verdict.
Repères : titre unique, 60 caractères environ (70 au plus), requête et lieu au début, marque à la
fin ; description de 140 à 160 caractères avec un bénéfice, un vrai prix et une invitation à
agir ; un seul H1 ; intertitres qui répondent à une question ; maillage prestation ↔ guides ↔
réalisations ↔ communes avec des ancres descriptives.

### E. Premier dans ma ville

**10. Fiche Google.** Google classe la carte sur trois critères : pertinence, distance, notoriété.
L'atelier est à Vouvray : pour « … Tours », la distance joue contre moi et aucun réglage ne la
change. Ce qui compense : la pertinence (catégories, services, description) et la notoriété (avis,
liens, site). Audite et compare avec les trois ateliers du pack local sur « vitres teintées
Tours » : catégorie principale et secondaires, services et prix (identiques au site), description,
horaires et jours fériés, lien du site (`?utm_source=fiche-google`), lien de rendez-vous
(`/reservation/`), nombre d'avis, note, **rythme des nouveaux avis**, avis sans réponse, photos,
publications, questions-réponses. Puis les citations : Apple Business Connect, Bing Places,
PagesJaunes, annuaires locaux, cartes d'installateurs des marques partenaires
(`docs/SEO-LOCAL.md`, sections 3 et 4), toujours avec la même identité. Dans les statistiques de la
fiche, relève appels, itinéraires et clics vers le site.

### F. Être cité par ChatGPT, Claude et Gemini

**11. Sorank** (outil tiers payant qui interroge les IA chaque jour et relève qui est cité ; vérifie
avec moi l'offre et les moteurs inclus avant tout abonnement). Sorank **mesure**, il ne fait pas
citer. Son rôle ici :
- saisir 20 à 30 questions de vrais clients (« où faire teinter ses vitres près de Tours »,
  « prix covering voiture Tours », « vitres teintées à l'avant, que dit la loi », « meilleur
  atelier detailing Indre-et-Loire »…), tirées des outils 1 et 4 ;
- relever pour chacune : suis-je cité, quels concurrents, **quelles pages servent de source**.
  Sans Sorank : pose toi-même ces questions aux trois assistants et note le résultat, daté.

Ce qui fait citer, à vérifier puis à travailler :
- **être lisible par leurs robots** : `robots.txt` ouvert (c'est le cas) et, dans Cloudflare
  (Sécurité → Bots), l'option qui bloque les robots d'IA désactivée. Test du 6 décembre 2026 : les
  agents GPTBot, OAI-SearchBot, ClaudeBot et PerplexityBot reçoivent bien la page. Confirmé dans
  le tableau de bord le 8 décembre 2026 : tous les robots d'IA sur « Allow », AI Labyrinth
  désactivé, « Bot Preference Sync » désactivé (le `robots.txt` reste celui du site) ;
- **être dans Bing** (Copilot et une partie des réponses de ChatGPT s'y appuient) : Bing Webmaster
  Tools, plan du site envoyé, option Crawler Hints de Cloudflare (IndexNow). Fait le 8 décembre
  2026 ;
- **des réponses qu'on peut citer** : en tête de chaque page et de chaque guide, la réponse en deux
  ou trois phrases avec des faits (prix, durée, règle légale et sa source, date de mise à jour),
  des tableaux, des questions en intertitres ;
- **une identité claire** : qui, où, depuis quand, SIRET, marques posées, réalisations datées ;
- **être cité ailleurs** : avis Google, annuaires, sites des marques, presse et clubs locaux. Les
  IA reprennent ce que d'autres sites disent de l'atelier ;
- `llms.txt` : produit au build depuis le 7 décembre 2026 (`scripts/render.mjs`). Effet non
  démontré : vérifie seulement qu'il est à jour, sans le survendre.

---

## Phase 2 : la carte des mots-clés

Un seul tableau, écrit dans `docs/SEO-SUIVI.md` : requête | volume et zone (outil 2) | saison et
tendance (3) | difficulté (5) | intention (achat, comparaison, information) | position et clics
actuels (1) | page cible (existante, ou « à créer ») | action. Une requête = une page cible.
Classe par priorité : intention d'achat locale d'abord, puis gains rapides (positions 4 à 20),
puis sujets en hausse, puis le reste.

## Phase 3 : le plan d'action (puis attends mon « OK »)

Une liste courte, dans cet ordre, chaque ligne avec : quoi, où (fichier, page ou outil), la donnée
qui le justifie, l'effort, qui le fait (toi dans le code, moi hors du site).

1. **Cassé** : indexation, erreurs, redirections, liens (outils 1 et 6).
2. **Gains rapides** : titres, descriptions et contenus des pages en position 4 à 20 (1 et 9).
3. **Vitesse** : ce que les mesures désignent (7).
4. **Contenus manquants** : pages et guides pour les mots-clés faciles sans page cible (2 à 5),
   avec un calendrier calé sur les saisons.
5. **Local** : fiche Google, avis, citations (10).
6. **IA** : accès des robots, Bing, réponses citables, liste de questions suivies (11).

Ajoute les objectifs chiffrés à 3 mois et à 6 mois, et ce que tu écartes et pourquoi.

## Phase 4 : appliquer

Après mon accord : modifie `content/` et les gabarits, `npm run build`, refais le contrôle de
l'outil 6 sur `dist/` (zéro lien cassé, un H1, titres uniques), revérifie les données structurées
des gabarits touchés, commite avec `content/lastmod.json`, pousse. Après la mise en production :
renvoie le plan du site, et propose-moi la liste des adresses dont demander l'indexation. Pour ce
qui se fait hors du site (fiche Google, annuaires, Sorank), donne-moi les étapes prêtes à suivre
ou un prompt pour mon navigateur, sur le modèle de `docs/fiche-google/PROMPT-CLAUDE-NAVIGATEUR.md`.

## Phase 5 : suivi (à chaque relance, une fois par mois)

Ajoute un relevé daté dans `docs/SEO-SUIVI.md` : positions et clics des requêtes de la carte,
pages indexées, Signaux Web essentiels, appels, itinéraires et clics de la fiche Google, nombre
d'avis et note, questions où une IA cite l'atelier (sur le total suivi). Compare au relevé
précédent, dis ce qui a marché, ce qui n'a pas bougé, et les trois actions du mois.

---

## Bilan attendu à la fin de chaque passage

- ce que tu as mesuré, outil par outil, avec la date, et ce que tu n'as **pas** pu mesurer ;
- les cinq constats qui comptent le plus ;
- ce qui est fait dans le code (et s'il est en production ou seulement sur la branche) ;
- ce qui m'attend, par ordre d'importance, avec le temps que ça prend ;
- les objectifs et où on en est.
