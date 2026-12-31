/**
 * /simulateur-vitres-teintees/: the tint tool, on the first screen (texts: content/simulateur.js). The scene is
 * the one of /vitres-teintees/ (scenes/teinte.js), its night and its day under two buttons; then the glass that is
 * already dark, multiplied by the film; the visitor's own photo (scenes/photo.js, once it is on); the price per
 * car (sims.js); real cars of the workshop; the law shade by shade; eight answers.
 */
import { breadcrumbLd, ctaBand, esc, faqBlock, faqLd, inline, ld, localBusiness, page, realisationsBlock, rich } from './pages.js';
import { simTintSimple } from './sims.js';
import { photoScene } from './scenes/photo.js';
import { glasses, layer, teinteScene, tintPreload } from './scenes/teinte.js';
import { simulateur as S } from '../../content/simulateur.js';

/** how dark a glass looks on a screen, from the light it lets through (%): see src/styles/scenes/teinte.css */
const dark = (vlt) => (1 - (vlt / 100) ** (1 / 2.2)).toFixed(3);

/** two sheets held against the lit ceiling; where they overlap, what is left of the light */
function factoryBlock(ctx) {
  const F = S.factory;
  const film = ctx.scenes.teinte.first;
  const shades = [...ctx.pricing.tint.shades].sort((a, b) => b - a);
  const say = (key, v) => `<span data-u="${key}">${v}&nbsp;%</span>`;
  const total = Math.round((F.glass * film) / 100);
  return `<section class="section usine" id="vitres-usine" data-usine aria-labelledby="usine-titre" style="--a:${dark(F.glass)};--b:${dark(film)}">
  <div class="container usine__grid">
    <h2 class="giant usine__titre" id="usine-titre">${rich(F.title)}</h2>
    <div class="usine__vue" aria-hidden="true">
      ${layer('salle', '', { avif: true, size: [1920, 1200] })}
      <p class="usine__pane usine__pane--vitre"><b>${say('vitre', F.glass)}</b>${esc(F.glassName)}</p>
      <p class="usine__pane usine__pane--film"><b>${say('film', film)}</b>${esc(F.filmName)}</p>
      <p class="usine__total">${say('total', total)}</p>
    </div>
    <div class="usine__texte">
      <p class="usine__dit" aria-live="polite">Un film ${say('film', film)} sur une vitre qui laisse passer ${say('vitre', F.glass)} de la lumière : il en reste environ <strong>${say('total', total)}</strong>.</p>
      <div class="usine__reglages">
        <label class="usine__curseur">${esc(F.label)} <b>${say('vitre', F.glass)}</b><input class="range" type="range" aria-label="${esc(F.label)}, en %" min="${F.from}" max="${F.to}" step="5" value="${F.glass}"></label>
        <p class="usine__curseur" id="usine-film">${esc(F.filmLabel)}</p>
        ${glasses(shades, { name: 'film', checked: film, labelled: 'usine-film' })}
      </div>
      <p>${inline(F.text)}</p>
      <p>${inline(F.tip)}</p>
    </div>
  </div>
</section>`;
}

function lawBlock() {
  const L = S.law;
  return `<section class="section section--paper" id="loi" aria-labelledby="loi-titre">
  <div class="container container--narrow">
    <h2 id="loi-titre">${rich(L.title)}</h2>
    <p>${esc(L.text)}</p>
    <table class="price-table">
      <caption>${esc(L.caption)}</caption>
      <thead><tr>${L.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${L.rows.map(([film, ...cells]) => `<tr><th scope="row">${esc(film)}</th>${cells.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <p>${inline(L.more)}</p>
  </div>
</section>`;
}

export function simulateurPage(ctx) {
  const b = ctx.business;
  // the words about the visitor's photo are only true once its tool is on
  const withPhoto = !!ctx.scenes.photo?.on;
  const { seo, h1 } = withPhoto ? S.withPhoto : S;
  const faq = S.faq.map((f) => (withPhoto && f.photo) || f);
  const url = b.siteUrl.replace(/\/$/, '') + S.path;
  const online = !!ctx.booking?.bookingRules?.api;
  const head = `<nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/vitres-teintees/">Vitres teintées</a></li><li aria-current="page">${esc(S.crumb)}</li></ol></nav>
      <h1 class="giant" id="teinte-titre">${rich(h1)}</h1>`;
  const cta = `${online ? '<a class="btn btn--primary" href="/reservation/?prestation=vitres&amp;formule=rear" data-teinte-rdv>Prendre RDV</a>' : ''}<a class="btn btn--ghost" href="#votre-prix" data-scroll>Votre prix</a>`;
  const body = `
  ${teinteScene(ctx, { tool: { head, acts: S.acts, cta } })}
  ${factoryBlock(ctx)}
  ${photoScene(ctx)}
  ${simTintSimple(ctx, { id: 'votre-prix', night: false })}
  ${realisationsBlock(ctx, { service: 'vitres-teintees', title: S.realTitle })}
  ${lawBlock()}
  ${faqBlock(faq, S.faqTitle)}
  ${ctaBand(ctx)}`;
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#outil`,
    name: S.name,
    url,
    description: seo.description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    inLanguage: 'fr-FR',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    provider: { '@id': `${b.siteUrl.replace(/\/$/, '')}/#entreprise` },
  };
  const crumbs = [{ name: 'Accueil', path: '/' }, { name: 'Vitres teintées', path: '/vitres-teintees/' }, { name: S.crumb, path: S.path }];
  return page(
    ctx,
    {
      title: seo.title,
      description: seo.description,
      path: S.path,
      bodyClass: 'page-simulateur',
      bar: { book: 'vitres', quote: 'vitres-teintees', what: 'vitres teintées' },
      preload: tintPreload(),
      extra: [ld(localBusiness(ctx)), ld(app), ld(faqLd(faq)), ld(breadcrumbLd(b, crumbs))].join('\n'),
    },
    body
  );
}
