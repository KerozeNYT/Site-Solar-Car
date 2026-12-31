/**
 * Live Google reviews: up to 5 reviews of the Google profile (as many as Google returns),
 * newest first, fetched on every visit from Google's Places API. Configured in content/site.js
 * (business.google.placeId / mapsApiKey). Reviews are shown as Google gives them, with the
 * author's name and Google's attribution; nothing is stored by the site.
 *
 * The profile is asked straight at Google's Place Details address: one answer of about 10 KB,
 * with the same key and the same fields as before, and still one request per page. The Maps
 * JavaScript library (340 KB of script, most of the blocking time of the town pages) is only
 * loaded if that address refuses.
 */
function loadMaps(key) {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cb = `__gm${Date.now()}`;
    window[cb] = () => resolve();
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=fr&region=FR&callback=${cb}`;
    s.async = true;
    s.onerror = reject;
    document.head.append(s);
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const stars = (n) => {
  const r = Math.round((n || 0) * 2) / 2;
  return `<span class="stars" role="img" aria-label="${String(r).replace('.', ',')} sur 5">${[1, 2, 3, 4, 5]
    .map((i) => `<i class="${r >= i ? 'on' : r >= i - 0.5 ? 'half' : ''}"></i>`)
    .join('')}</span>`;
};

const FIELDS = 'displayName,rating,userRatingCount,reviews,googleMapsUri';
/** Place Details (New), read as the pages use it (the names the Maps library gives) */
async function placeDirect(key, id) {
  const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=fr&regionCode=FR&fields=${FIELDS}&key=${encodeURIComponent(key)}`);
  if (!r.ok) throw new Error(`places ${r.status}`);
  const p = await r.json();
  return {
    rating: p.rating,
    userRatingCount: p.userRatingCount,
    googleMapsURI: p.googleMapsUri,
    reviews: (p.reviews || []).map((v) => ({
      rating: v.rating,
      text: v.text?.text || v.originalText?.text || '',
      publishTime: v.publishTime,
      relativePublishTimeDescription: v.relativePublishTimeDescription,
      authorAttribution: { displayName: v.authorAttribution?.displayName, uri: v.authorAttribution?.uri, photoURI: v.authorAttribution?.photoUri },
    })),
  };
}
async function placeLibrary(key, id) {
  await loadMaps(key);
  const { Place } = await window.google.maps.importLibrary('places');
  const place = new Place({ id, requestedLanguage: 'fr' });
  await place.fetchFields({ fields: ['displayName', 'rating', 'userRatingCount', 'reviews', 'googleMapsURI'] });
  return place;
}

/** the Google profile (rating, count, reviews), asked once per page: the rating line at the top
 *  of a page and the reviews further down share the same request */
let asked = null;
function placeData(key, id) {
  asked ||= placeDirect(key, id).catch(() => placeLibrary(key, id));
  return asked;
}

/**
 * The rating line at the top of a page (`[data-rating]`, 5 December 2026): Google's own rating and
 * number of reviews, as Google gives them at the visit; the link « Voir nos avis Google » stays as
 * it is if Google does not answer.
 */
export async function showRating(links) {
  const first = links[0];
  const place = await placeData(first.dataset.key, first.dataset.place);
  const count = place.userRatingCount || 0;
  if (!place.rating || !count) return;
  const score = place.rating.toFixed(1).replace('.', ',');
  for (const a of links) {
    // the stars are drawn only (aria-hidden): the name read aloud starts with the words shown,
    // « 5,0 305 avis Google », then says what the figure is (WCAG 2.5.3, label in name). The
    // spaces between the parts matter: without them the text shown reads « 5,0305 avis Google »
    // for the tools (axe « label-content-name-mismatch », Kerozia, 16 December 2026); the link is
    // a flex box, so they change nothing on screen
    a.innerHTML = `<strong>${score}</strong> ${stars(place.rating).replace('role="img"', 'aria-hidden="true"')} <span>${count} avis Google</span>`;
    a.setAttribute('aria-label', `${score} ${count} avis Google, note de ${score} sur 5`);
    a.classList.add('is-live');
  }
}

export async function showReviews(section) {
  const list = section.querySelector('[data-reviews-list]');
  const place = await placeData(section.dataset.key, section.dataset.place);
  const reviews = [...(place.reviews || [])].sort((a, b) => new Date(b.publishTime || 0) - new Date(a.publishTime || 0)).slice(0, 5);
  if (!reviews.length) return;
  const count = place.userRatingCount || 0;
  const cards = reviews
    .map((r) => {
      const a = r.authorAttribution || {};
      const name = esc(a.displayName || 'Client Google');
      const text = esc(r.text || r.originalText || '');
      return `<li class="review-card">
      <div class="review-card__head">
        ${a.photoURI ? `<img src="${esc(a.photoURI)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" data-initial="${name.charAt(0)}">` : `<span class="review-card__initial" aria-hidden="true">${name.charAt(0)}</span>`}
        <div><strong>${a.uri ? `<a href="${esc(a.uri)}" target="_blank" rel="noopener">${name}</a>` : name}</strong><small>${esc(r.relativePublishTimeDescription || '')}</small></div>
      </div>
      ${stars(r.rating)}
      ${text ? `<p>${text}</p>` : ''}
    </li>`;
    })
    .join('');
  list.innerHTML = `
    <div class="reviews__summary">
      ${place.rating ? `<strong class="reviews__score">${String(place.rating.toFixed(1)).replace('.', ',')}</strong>${stars(place.rating)}` : ''}
      <span>${count} avis sur Google</span>
      ${place.googleMapsURI ? `<a href="${esc(place.googleMapsURI)}" target="_blank" rel="noopener">Voir tous les avis</a>` : ''}
      <span class="reviews__arrows"><button type="button" data-to="-1" aria-label="Avis précédents">←</button><button type="button" data-to="1" aria-label="Avis suivants">→</button></span>
    </div>
    <ul class="reviews__track" aria-label="Avis Google de nos clients" tabindex="0">${cards}</ul>
    <p class="reviews__attribution">Avis fournis par Google</p>`;
  // an author photo that does not load (blocked, removed): the initial instead
  for (const img of list.querySelectorAll('.review-card__head img')) {
    img.addEventListener('error', () => {
      const span = document.createElement('span');
      span.className = 'review-card__initial';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = img.dataset.initial;
      img.replaceWith(span);
    }, { once: true });
  }
  // the two arrows of a computer
  const track = list.querySelector('.reviews__track');
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  for (const b of list.querySelectorAll('[data-to]')) b.addEventListener('click', () => track.scrollBy({ left: b.dataset.to * track.clientWidth * 0.7, behavior: smooth }));
  section.querySelector('[data-reviews-title]')?.removeAttribute('hidden');
  list.hidden = false;
}
