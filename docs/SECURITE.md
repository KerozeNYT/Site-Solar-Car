# Sécurité du site et des comptes

## Ce que le site fait déjà (dans le code)

| Protection | Où | Effet |
|---|---|---|
| Content-Security-Policy dans chaque page | `scripts/security.mjs` (balise meta, ajoutée par `npm run build`) | Le navigateur refuse tout script, style, image ou connexion qui ne vient pas du site, de Google (avis), du serveur de réservation (réservations, demandes de devis) ou de Cloudflare Web Analytics (statistiques, `docs/STATISTIQUES.md`). Le seul script écrit dans les pages est autorisé par son empreinte. |
| En-têtes HTTP complets | `_headers` (Netlify, Cloudflare Pages) et `.htaccess` (Apache, OVH), écrits par le build de production | HTTPS imposé (HSTS), interdiction d'afficher le site dans un cadre (clickjacking), `nosniff`, `Referrer-Policy`, micro et géolocalisation désactivés, caméra réservée aux pages du site (`camera=(self)`, aucun cadre externe), isolation de la fenêtre (COOP), CSP complète. |
| `/.well-known/security.txt` | build de production | Indique où signaler un problème de sécurité (RFC 9116), valable un an après chaque build. |
| Contenus externes échappés | `src/js/reviews.js`, `src/js/instagram.js` | Un avis ou une légende piégés ne peuvent pas injecter de code. |
| Formulaire | `src/templates/pages.js` | Champ piège anti-robots, aucune donnée stockée sur le site. |
| Photo et caméra du visiteur (essai d'une teinte) | `src/js/scenes/photo/`, `src/js/sim-image.js` | L'image est lue et calculée sur l'appareil, dans un Worker du site : aucune requête ne la transporte. La caméra ne s'allume que sur un bouton et s'éteint dès que la page est cachée ou quittée, et après une minute sans geste. L'image à joindre au devis attend dans le navigateur (IndexedDB) et ne part qu'avec le formulaire ; elle est effacée après l'envoi ou le retrait, et n'est plus reprise après une heure. |
| Photos sans métadonnées | `scripts/photos.mjs` | Ni position GPS ni appareil dans les images publiées ; plaques recouvertes. |
| Dépendances | `package.json` (`overrides`), Dependabot (`.github/dependabot.yml`) | 0 vulnérabilité connue (`npm audit`) ; mises à jour proposées chaque mois. |
| Workflow de publication | `.github/workflows/apercu-pages.yml` | Actions épinglées à un commit précis, identifiants non conservés après le checkout, audit npm à chaque publication. |

Sur l'aperçu GitHub Pages, seule la CSP en balise meta s'applique (GitHub Pages n'accepte pas
d'en-têtes personnalisés). Les autres en-têtes s'activeront sur l'hébergeur de production.

Si le site ajoute un service externe (réservation en ligne, flux Instagram…), le renseigner dans
`content/site.js` suffit : la politique l'autorise automatiquement au build suivant.

## À faire par l'atelier (hors code, par ordre d'importance)

1. **Double authentification (2FA)** sur : le compte GitHub, le compte Google (fiche Google et
   Google Cloud), le compte du registraire du nom de domaine, la boîte `contact@solarcar37.fr`.
   Pour un site statique, la prise de contrôle d'un de ces comptes est le vrai risque.
2. **Nom de domaine** : verrou de transfert activé chez le registraire, renouvellement
   automatique, DNSSEC s'il est proposé.
   **DNSSEC actif depuis le 16 décembre 2026** : clé chez Cloudflare (key tag 2371, algorithme 13,
   flag 257), enregistrement DS publié au registre du .fr par OVH (onglet « Enregistrements DS »
   du domaine). Statut vérifié le même soir par l'API Cloudflare : `active`.
   **Ne jamais désactiver DNSSEC dans Cloudflare ni changer les serveurs DNS du domaine sans
   retirer d'abord le DS chez OVH** (puis attendre 24 à 48 h) : un DS qui ne correspond plus à
   la clé rend le domaine injoignable (site, e-mails, réservation) pour tous les résolveurs qui
   vérifient DNSSEC.
   Validation NIS2 de l'e-mail du titulaire faite le 16 décembre 2026 (aucune opération en
   attente chez OVH).
3. **E-mail du domaine** : enregistrements SPF, DKIM et DMARC (au moins `p=quarantine`) pour
   qu'on ne puisse pas envoyer de faux e-mails « de » `solarcar37.fr`. À vérifier lors de la
   bascule DNS (`docs/MIGRATION-DOMAINE.md`).
   **DMARC en `p=quarantine` depuis le 16 décembre 2026** (accord de l'atelier ; avant : `p=none`).
   Vérifié avant : tous les e-mails envoyés au nom du domaine le mois précédent (réservations,
   devis, rappels, copies) partent par Resend et Gmail les note `dkim=pass` (`d=solarcar37.fr`,
   sélecteur `resend`), `spf=pass` (`rsend.solarcar37.fr`), `dmarc=pass` ; les réponses de
   l'atelier partent de son adresse Gmail, hors de ce domaine ; la boîte OVH (MX Plan) est dans
   le SPF (`include:mx.ovh.com`), Brevo signe avec `brevo1/brevo2._domainkey`. Retour arrière :
   remettre `p=none` dans l'enregistrement TXT `_dmarc` (Cloudflare → DNS).
   **Rapports (`rua`) dans Cloudflare depuis le 16 décembre 2026** (zone solarcar37.fr → Email →
   DMARC Management, activé par l'atelier) : l'adresse de Brevo, reste de local.fr que personne
   ne lisait, est retirée. Enregistrement vérifié le même soir (un seul `_dmarc`) :
   `v=DMARC1; p=quarantine; rua=mailto:…@dmarc-reports.cloudflare.net`. Étape suivante, une fois
   quelques semaines de rapports propres dans ce tableau de bord : `p=reject`.
   Contrôle programmé (17 décembre 2026) : chaque lundi à 9 h 35, Claude relit l'enregistrement
   et les rapports (GraphQL Cloudflare, `dmarcReportsSourcesAdaptiveGroups` : le jeton d'API a
   besoin du droit « Zone · Analytics · Read ») et propose `p=reject` à l'atelier quand il y a au
   moins 3 semaines de rapports, dont une d'activité normale après la réouverture du 4 janvier
   2027, et 100 % des envois légitimes conformes. Rien ne change sans l'accord de l'atelier.
4. **Clé Google Maps** (avis en direct, `content/site.js`, `google.mapsApiKey`) : elle est
   publique par nature, mais doit rester limitée dans
   [Google Cloud → Identifiants](https://console.cloud.google.com/apis/credentials) :
   - restriction « Sites web » : `https://www.solarcar37.fr/*`, `https://solarcar37.fr/*` et,
     tant que l'aperçu sert, `https://kerozenyt.github.io/Site-Solar-Car/*` ;
   - restriction d'API : Maps JavaScript API et Places API (New) uniquement ;
   - quota journalier plafonné et alerte de budget (Facturation → Budgets et alertes).
   Vérifié le 13 novembre 2026 : depuis l'adresse de l'aperçu, les avis se chargent bien
   (note 5,0, 302 avis).
5. **Formulaire de devis** : depuis le 17 novembre 2026, il ne passe plus par FormSubmit mais par
   le serveur de réservation (`docs/RESERVATION.md`, « Demandes de devis ») : champ piège contre
   les robots, contrôle de chaque champ, une même demande envoyée une seule fois, e-mails envoyés
   par reservation@solarcar37.fr. L'alias FormSubmit de contact@solarcar37.fr reste noté dans
   `content/site.js` (`formEndpoint`), au cas où le site devrait se passer du serveur.
6. **Après la mise en ligne** : tester `https://www.solarcar37.fr` sur
   [securityheaders.com](https://securityheaders.com) et
   [MDN HTTP Observatory](https://developer.mozilla.org/fr/observatory). Une fois sûr que tous
   les sous-domaines de `solarcar37.fr` sont en HTTPS, on pourra ajouter `includeSubDomains`
   (et éventuellement `preload`) à HSTS dans `scripts/security.mjs`.
