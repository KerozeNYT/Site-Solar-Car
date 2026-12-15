# Promo pare-brise irisé à 180 € (janvier 2027) : préparée, ÉTEINTE

Demandée le 14 décembre 2026 : « une promo à 180 € le pare-brise irisé pendant le mois de janvier
[…] pour l'instant, poste rien du tout, mais commence à me préparer la chose ». **Rien n'est actif,
rien n'est publié ni programmé.** Prix actuel : 350 € (`content/pricing.js`, `tint.windshield`).

**15 décembre 2026** : l'atelier ne lance pas la promo pour le moment (« pas de promo pour le moment
pour le pare-brise irisé »). Tout reste ici, prêt et éteint, pour plus tard. Ne pas toucher au prix
de 350 € avant une éventuelle promo (règle du prix de référence des 30 jours, plus bas).

## Ce qu'il faut décider

| Question | Proposition |
|---|---|
| Dates | Du **lundi 4 janvier** (réouverture) au **dimanche 31 janvier 2027**. Le bandeau « Bonne année » occupe les jours d'avant (`docs/NOUVEL-AN-2027.md`) : un seul bandeau à la fois. |
| Pour quels rendez-vous | Les réservations **faites** en janvier, pour un rendez-vous en janvier ou en février (pour remplir l'agenda sans engager le printemps). |
| Pare-brise seul en ligne | Aujourd'hui, le pare-brise se réserve en ligne **seulement avec des vitres** ; seul, par téléphone ou devis. Pour une promo sur le pare-brise seul, il faudrait ouvrir sa réservation en ligne seule (2 h, `windshieldMinutes`). À décider. |
| Marge | 180 € pour environ deux heures de pose : donner le coût du film par pare-brise (rouleau entier ÷ nombre de pare-brise) pour vérifier. |

## Comment l'allumer (le jour venu)

Pas de code promo : les codes sont en pourcentage et s'appliqueraient à tout le forfait vitres (la
remise ferait −49 %). Le plus propre est un **prix promotionnel daté** sur le film irisé :

- `content/pricing.js` : `promo: { price: 180, starts: '2027-01-04', ends: '2027-01-31' }` sur le
  film `irise` ; le site (page `/pare-brise-irise/`, simulateur, réservation) affiche « 180 € au lieu
  de 350 € » entre ces dates, et le serveur de réservation compte 180 € (il lit les mêmes prix :
  reconstruire le site et redéployer le serveur).
- Le bandeau : son bouton mène aujourd'hui toujours à la réservation ; pour qu'il mène à la page du
  pare-brise irisé, ajouter un lien au bandeau (petit changement).

Ce mécanisme n'est **pas encore écrit** : il se code en une session, avec ses tests, une fois les
réponses ci-dessus données.

## La loi sur les annonces de prix

Une réduction annoncée (« 180 € au lieu de 350 € ») doit prendre comme prix de référence **le prix
le plus bas pratiqué pendant les 30 jours précédents** (code de la consommation, article
L. 112-1-1). 350 € est le prix affiché depuis la création de l'offre : la référence est bonne, à
condition de ne pas changer ce prix d'ici là.

Et toujours : à l'avant, le pare-brise doit laisser passer au moins 70 % de la lumière, film
compris. La page le dit déjà ; aucun texte de la promo ne doit dire « légal » ou « homologué ».

## Les textes prêts (à ne publier qu'après validation)

**Bandeau** (titre 60 caractères au plus, texte 260 au plus)

- Titre : Pare-brise irisé · 180 €
- Texte : « Tout le mois de janvier, le pare-brise irisé à effet caméléon passe à 180 € au lieu de
  350 €, pose comprise. Bleu-violet, bleu, jaune doré ou rouge. À l'avant, la loi demande 70 % de
  lumière : on vous conseille avant la pose. »
- Bouton : « Voir le pare-brise irisé »

**Post Google (fiche), avec une photo de la BMW M2 grise**

> Janvier à l'atelier : le pare-brise irisé à 180 € au lieu de 350 €, pose comprise, jusqu'au
> 31 janvier. Un film transparent posé à l'intérieur du pare-brise, qui renvoie des reflets
> colorés selon l'angle : bleu-violet, bleu, jaune doré ou rouge. À l'avant, la loi demande 70 % de
> lumière, film compris : on en parle ensemble avant la pose. Atelier SOLAR CAR 37, Vouvray, près
> de Tours. Bouton « En savoir plus » vers solarcar37.fr/pare-brise-irise/

**Reel Instagram / TikTok** (la vidéo « 3 films, 1 M2 » ou une nouvelle pose filmée)

> Pare-brise irisé à 180 € tout le mois de janvier (au lieu de 350 €) 🔵🟣
> Effet caméléon : la couleur change avec l'angle et la lumière.
> 4 couleurs, pose en 2 h à Vouvray, près de Tours.
> À l'avant, 70 % de lumière minimum : on vous conseille avant la pose.
> Infos et rendez-vous : lien en bio · 06 12 04 57 00
> #pareBriseIrise #filmCameleon #vitresTeintees #Tours #Touraine #SolarCar37

## L'« actualité »

Le site n'a pas de rubrique actualités. Proposition : la page `/pare-brise-irise/` porte l'offre
pendant janvier (un encadré en haut, le prix barré), et c'est elle que visent le bandeau, le post
Google et les réseaux. Une rubrique « Actualités » pourra venir plus tard si l'atelier veut publier
régulièrement.
