// The papers of an appointment, as PDF (A4, pdf-lib, the standard fonts), in the look of the quote
// and the partnership file: the check-in when the car is dropped off (« Bon de dépôt » : its
// condition, the photos, the client's signature) and the tint certificate at the end (« Certificat
// de pose » : the shade of each window on a drawing of the car, the film, the lifetime guarantees,
// the care, the law). Made by the worker (booking/atelier.js), sent to the client on demand.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { business as B } from '../content/site.js';
import { bookingRules as R } from '../content/booking.js';
import { tintFilm as F, tint, lights as LIGHTS, headlightFilm as HF } from '../content/pricing.js';
import { glazing, onTypicalGlass } from '../content/regulation.js';
import { plain } from './devis.js';
import { premier } from './cheque.js';

const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const INK = hex('#15130f');
const TEXT = hex('#3b3833');
const DIM = hex('#77736b');
const GOLD = hex('#b8913a');
const GOLD_2 = hex('#e9cd82');
const GOLD_SOFT = hex('#fbf6ea');
const GOLD_LINE = hex('#ecdcb5');
const NIGHT = hex('#0b0c0f');
const PAPER = hex('#f7f4ee');
const RULE = hex('#e6e1d8');
const OK = hex('#2f7d4f');

/** the windows of a car, for the certificate: [key, label, where on the drawing] */
export const WINDOWS = [
  ['pare_brise', 'Pare-brise', 'front'],
  ['avant_g', 'Vitre avant gauche (conducteur)', 'front'],
  ['avant_d', 'Vitre avant droite (passager)', 'front'],
  ['arriere_g', 'Vitre arrière gauche', 'rear'],
  ['arriere_d', 'Vitre arrière droite', 'rear'],
  ['custode_g', 'Custode arrière gauche', 'rear'],
  ['custode_d', 'Custode arrière droite', 'rear'],
  ['lunette', 'Lunette arrière', 'rear'],
];
/** the shades of film, the lightest first */
export const SHADES = ['70', '50', '35', '25', '15', '5'];
/** the windscreen films (content/pricing.js tint.windshield): the athermic (70 %), the tinted
 *  ones, the iridescent; WINDSHIELD_ORDER the order of the list (numbers come first in an object) */
export const WINDSHIELD = { athermique: 'Film athermique 70 %', 50: 'Film teinté 50 %', 35: 'Film teinté 35 %', 25: 'Film teinté 25 %', 15: 'Film teinté 15 %', 5: 'Film teinté 5 %', irise: 'Film irisé' };
export const WINDSHIELD_ORDER = ['athermique', '50', '35', '25', '15', '5', 'irise'];
/** the colours of the iridescent film */
export const IRIS = Object.fromEntries(tint.windshield.colors.map((c) => [c.id, c.label]));
/** the windows as the workshop fits them, by groups: [group, label, windows, at the front] */
export const GROUPS = [
  ['avant', 'Vitres avant', ['avant_g', 'avant_d'], true],
  ['arriere', 'Vitres arrière', ['arriere_g', 'arriere_d'], false],
  ['custodes', 'Custodes', ['custode_g', 'custode_d'], false],
  ['lunette', 'Lunette arrière', ['lunette'], false],
  ['pare_brise', 'Pare-brise', ['pare_brise'], true],
];
const IRIS_VLT = tint.windshield.films.find((f) => f.iridescent)?.vlt || 76;
/** the light a film lets through (%), null when the window is not tinted */
export const vltOf = (key, v) => (!v ? null : v === 'athermique' ? 70 : v === 'irise' ? IRIS_VLT : Number(v) || null);
/** what the check-in looks at: ticked when there is something to note */
export const CHECKS = [
  ['vitres_impacts', 'Vitres : impacts ou éclats'],
  ['vitres_rayures', 'Vitres : rayures'],
  ['joints', 'Joints de vitres abîmés'],
  ['leve_vitres', 'Lève-vitre lent ou défaillant'],
  ['pare_brise', 'Pare-brise : impact ou fissure'],
  ['optiques_rayures', 'Optiques : rayures ou fissures'],
  ['optiques_jaunes', 'Optiques : jaunies ou opaques'],
  ['carrosserie', 'Carrosserie : rayures ou bosses visibles'],
  ['interieur', 'Intérieur : garnitures fragiles ou abîmées'],
];

const dayFr = (ms) => premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: R.timeZone }).format(new Date(ms)));
const timeFr = (ms) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: R.timeZone }).format(new Date(ms)).replace(':', ' h ');
const dataUrlBytes = (u) => {
  const m = String(u || '').match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
  return m ? Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)) : null;
};

/** a page maker: the helpers of both papers */
async function sheet(title) {
  const doc = await PDFDocument.create();
  doc.setTitle(plain(title));
  doc.setAuthor(plain(B.name));
  doc.setLanguage('fr-FR');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const oblique = await doc.embedFont(StandardFonts.HelveticaOblique);
  const W = 595.28;
  const H = 841.89;
  const M = 44;
  const k = { doc, font, bold, oblique, W, H, M, pages: [], page: null, y: 0 };
  k.text = (t, x, yy, { size = 10, f = font, color = INK, right = false, center = false, spacing = 0 } = {}) => {
    const s = plain(t);
    if (!s) return;
    const w = f.widthOfTextAtSize(s, size) + spacing * Math.max(0, s.length - 1);
    let cx = right ? x - w : center ? x - w / 2 : x;
    if (!spacing) return k.page.drawText(s, { x: cx, y: yy, size, font: f, color });
    for (const ch of s) {
      k.page.drawText(ch, { x: cx, y: yy, size, font: f, color });
      cx += f.widthOfTextAtSize(ch, size) + spacing;
    }
  };
  k.wrap = (t, size, max, f = font) => {
    const out = [];
    for (const para of plain(t).split('\n')) {
      let line = '';
      for (const word of para.split(/ +/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && f.widthOfTextAtSize(next, size) > max) {
          out.push(line);
          line = word;
        } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  k.para = (t, x, max, { size = 9.5, f = font, color = TEXT, lead = 1.42 } = {}) => {
    for (const l of k.wrap(t, size, max, f)) {
      k.text(l, x, k.y, { size, f, color });
      k.y -= size * lead;
    }
  };
  k.box = (x, yy, w, h, { fill, line, r = 10 } = {}) => {
    const p = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
    k.page.drawSvgPath(p, { x, y: yy + h, color: fill || undefined, borderColor: line || undefined, borderWidth: line ? 0.8 : 0 });
  };
  k.kicker = (t, x = M) => k.text(String(t).toUpperCase(), x, k.y, { size: 7.8, f: bold, color: GOLD, spacing: 1.4 });
  k.bullet = (t, { size = 9.2, x = M, max = W - 2 * M, color = GOLD } = {}) => {
    k.page.drawCircle({ x: x + 3, y: k.y + 3, size: 1.7, color });
    k.para(t, x + 12, max - 12, { size });
    k.y -= 2.5;
  };
  /** a new page: the logo, the title on the right, a gold rule */
  k.newPage = (head, sub) => {
    k.page = doc.addPage([W, H]);
    k.pages.push(k.page);
    k.y = H - M;
    if (k.logo) {
      const s = Math.min(130 / k.logo.width, 40 / k.logo.height);
      k.page.drawImage(k.logo, { x: M, y: k.y - k.logo.height * s, width: k.logo.width * s, height: k.logo.height * s });
    } else k.text(B.name, M, k.y - 24, { size: 18, f: bold });
    k.text(head, W - M, k.y - 16, { size: 18, f: bold, right: true, spacing: 1.2 });
    if (sub) k.text(sub, W - M, k.y - 32, { size: 9.5, color: DIM, right: true });
    k.y -= 56;
    k.page.drawRectangle({ x: M, y: k.y, width: W - 2 * M, height: 1.6, color: GOLD });
    k.y -= 22;
  };
  /** two boxes side by side: [[title, [[text, bold?]…]], …] */
  k.cards = (cols) => {
    const gap = 12;
    const w = (W - 2 * M - gap * (cols.length - 1)) / cols.length;
    const rows = Math.max(...cols.map(([, l]) => l.length));
    const h = 32 + rows * 13;
    cols.forEach(([t, lines], i) => {
      const x = M + i * (w + gap);
      k.box(x, k.y - h, w, h, { fill: PAPER });
      k.text(String(t).toUpperCase(), x + 14, k.y - 17, { size: 7.5, f: bold, color: GOLD, spacing: 1.2 });
      lines.forEach(([l, b], j) => k.text(l, x + 14, k.y - 33 - j * 13, { size: b ? 10.5 : 9, f: b ? bold : font, color: b ? INK : TEXT }));
    });
    k.y -= h + 18;
  };
  k.foot = () =>
    k.pages.forEach((p, i) => {
      k.page = p;
      p.drawLine({ start: { x: M, y: 36 }, end: { x: W - M, y: 36 }, thickness: 0.6, color: RULE });
      k.text(`${B.name} · ${B.legalName} · SIRET ${B.siret} · ${B.address.street}, ${B.address.postalCode} ${B.address.city} · ${B.phone} · ${B.email}`, M, 24, { size: 6.8, color: DIM });
      k.text(`${i + 1}/${k.pages.length}`, W - M, 24, { size: 6.8, color: DIM, right: true });
    });
  return k;
}

const who = (bk) => [bk.first, bk.last].filter(Boolean).join(' ') || 'Client';
const car = (bk, extra = {}) => [[bk.vehicle || extra.vehicle || 'Véhicule', true], extra.plate || bk.plate ? [`Immatriculation : ${extra.plate || bk.plate}`] : null, extra.km ? [`Kilométrage : ${String(extra.km).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} km`] : null].filter(Boolean);
const client = (bk) => [[who(bk), true], bk.phone ? [bk.phone] : null, bk.email ? [bk.email] : null].filter(Boolean);
const services = (bk) => {
  try {
    return JSON.parse(bk.items || '[]').map((i) => i.label);
  } catch {
    return [];
  }
};

/**
 * The check-in (« Bon de dépôt »): bk the booking (with its client), ci { at, km, plate, checks
 * [keys], notes, sign (PNG data URL), signName }, photos [{ bytes, type }], opts.logo (PNG bytes).
 */
export async function depositPdf(bk, ci, photos = [], opts = {}) {
  const k = await sheet(`Bon de dépôt — ${who(bk)}`);
  k.logo = opts.logo ? await k.doc.embedPng(opts.logo).catch(() => null) : null;
  const at = Number(ci.at) || Date.now();
  k.newPage('BON DE DÉPÔT', `État des lieux du véhicule · ${dayFr(at)} à ${timeFr(at)}`);
  k.cards([
    ['Client', client(bk)],
    ['Véhicule', car(bk, ci)],
  ]);
  const work = services(bk);
  if (work.length) {
    k.kicker('Prestations prévues');
    k.y -= 15;
    for (const w of work) k.bullet(w);
    k.y -= 8;
  }
  k.kicker('État constaté au dépôt');
  k.y -= 16;
  const seen = new Set(ci.checks || []);
  const colW = (k.W - 2 * k.M - 16) / 2;
  CHECKS.forEach(([key, label], i) => {
    const x = k.M + (i % 2) * (colW + 16);
    const yy = k.y - Math.floor(i / 2) * 17;
    const on = seen.has(key);
    k.box(x, yy - 3, 11, 11, { line: on ? GOLD : hex('#bdb6a8'), fill: on ? GOLD_SOFT : undefined, r: 2.5 });
    if (on) k.text('x', x + 3, yy - 0.5, { size: 9, f: k.bold, color: GOLD });
    k.text(label, x + 18, yy, { size: 9.2, color: on ? INK : DIM, f: on ? k.bold : k.font });
  });
  k.y -= Math.ceil(CHECKS.length / 2) * 17 + 6;
  if (!seen.size) {
    k.text('Rien à signaler sur les points ci-dessus.', k.M, k.y, { size: 9.2, color: OK, f: k.bold });
    k.y -= 16;
  }
  if (String(ci.notes || '').trim()) {
    k.y -= 4;
    k.kicker('Remarques');
    k.y -= 15;
    k.para(ci.notes, k.M, k.W - 2 * k.M, { size: 9.5 });
    k.y -= 6;
  }
  // the signature
  const sh = 104;
  if (k.y - sh - 8 < 52) k.newPage('BON DE DÉPÔT', who(bk));
  k.y -= 8;
  k.box(k.M, k.y - sh, k.W - 2 * k.M, sh, { line: hex('#cfc8bb'), r: 12 });
  k.text('SIGNATURE DU CLIENT', k.M + 16, k.y - 18, { size: 7.5, f: k.bold, color: GOLD, spacing: 1.2 });
  const lines = k.wrap('Le client reconnaît l’état du véhicule décrit ci-dessus au moment du dépôt. Les objets personnels laissés dans le véhicule restent sous sa responsabilité.', 8.4, 250);
  lines.forEach((l, i) => k.text(l, k.M + 16, k.y - 34 - i * 11, { size: 8.4, color: TEXT }));
  k.text(`${ci.signName || who(bk)} · ${dayFr(at)}`, k.M + 16, k.y - sh + 14, { size: 8.6, f: k.bold });
  const sig = dataUrlBytes(ci.sign);
  if (sig) {
    const img = await k.doc.embedPng(sig).catch(() => null);
    if (img) {
      const s = Math.min(200 / img.width, 80 / img.height);
      k.page.drawImage(img, { x: k.W - k.M - 16 - img.width * s, y: k.y - sh + 10, width: img.width * s, height: img.height * s });
    }
  }
  k.y -= sh + 14;
  // the photos: three a row, as many pages as needed
  const imgs = [];
  for (const p of photos.slice(0, 18)) {
    const img = await (p.type === 'image/png' ? k.doc.embedPng(p.bytes) : k.doc.embedJpg(p.bytes)).catch(() => null);
    if (img) imgs.push(img);
  }
  if (imgs.length) {
    k.y -= 6;
    k.kicker(`Photos au dépôt (${imgs.length})`);
    k.y -= 12;
    const gw = (k.W - 2 * k.M - 2 * 10) / 3;
    const gh = gw * 0.72;
    for (let i = 0; i < imgs.length; i++) {
      if (i % 3 === 0 && k.y - gh < 52) k.newPage('BON DE DÉPÔT', `Photos · ${who(bk)}`);
      const x = k.M + (i % 3) * (gw + 10);
      const img = imgs[i];
      const s = Math.min(gw / img.width, gh / img.height);
      k.box(x, k.y - gh, gw, gh, { fill: hex('#efece6'), r: 6 });
      k.page.drawImage(img, { x: x + (gw - img.width * s) / 2, y: k.y - gh + (gh - img.height * s) / 2, width: img.width * s, height: img.height * s });
      if (i % 3 === 2 || i === imgs.length - 1) k.y -= gh + 10;
    }
  }
  k.foot();
  return k.doc.save();
}

/** the shade of a window, as said on the certificate (the iridescent film with its colour) */
export const shadeText = (key, v, iris) => (!v ? (key === 'pare_brise' ? 'Non teinté' : 'Non teintée') : key === 'pare_brise' ? `${WINDSHIELD[v] || 'Film'}${v === 'irise' && IRIS[iris] ? ` (${IRIS[iris].toLowerCase()})` : ''}` : `${v} %`);
const LABEL = Object.fromEntries(WINDOWS.map(([k, l]) => [k, l]));

/** a measure of the front glazing with its film (%), or null */
export const measureOf = (v) => {
  const t = String(v ?? '').replace(',', '.').replace('%', '').trim();
  const n = Number(t);
  return t !== '' && Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n * 10) / 10 : null;
};

/**
 * The law for the front of this car (the windscreen and the front side windows, R316-3):
 * { none } nothing tinted at the front; else { ok, low (the windows below the threshold), front,
 * measure, open }. A measure of the glazing with its film (a transmission meter), when given, decides
 * with the shades; without it, the shade of the film. `open`: a film at or above the threshold and
 * nothing measured: the glass takes its share of the light too, so nobody can say « conforme ».
 */
export function conformity(cert) {
  const shades = cert?.shades || {};
  const front = ['pare_brise', 'avant_g', 'avant_d'].filter((k) => shades[k]);
  if (!front.length) return { none: true, ok: true, open: false, low: [], front, measure: null };
  const low = front.filter((k) => vltOf(k, shades[k]) < glazing.frontMin);
  const measure = measureOf(cert.measure);
  return { none: false, ok: !low.length && (measure == null || measure >= glazing.frontMin), open: !low.length && measure == null, low, front, measure };
}

/** the windows below the threshold, in words: « vitres avant à 15 % et pare-brise teinté 50 % » */
export function lowText(cert, keys) {
  const s = cert.shades || {};
  const parts = [];
  const av = keys.filter((k) => k.startsWith('avant'));
  if (av.length === 2 && s.avant_g === s.avant_d) parts.push(`vitres avant à ${s.avant_g} %`);
  else for (const k of av) parts.push(`${LABEL[k].toLowerCase()} à ${s[k]} %`);
  if (keys.includes('pare_brise')) parts.push(`pare-brise ${shadeText('pare_brise', s.pare_brise, cert.iris).replace(/^Film /, '').toLowerCase()}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} et ${parts.at(-1)}` : parts[0] || '';
}

/** the groups as said on the certificate: one shade for both sides, else each side */
export function groupRows(cert) {
  const s = cert.shades || {};
  return GROUPS.map(([g, label, keys, front]) => {
    const vals = keys.map((k) => s[k] || '');
    const on = vals.some(Boolean);
    const none = g === 'pare_brise' ? 'Non teinté' : g === 'lunette' ? 'Non teintée' : 'Non teintées';
    const text = !on ? none : vals.every((v) => v === vals[0]) ? shadeText(keys[0], vals[0], cert.iris) : keys.map((k, i) => `${i ? 'D' : 'G'} ${vals[i] ? shadeText(k, vals[i]) : '—'}`).join(' · ');
    return { g, label, keys, on, text, front, v: vals[0] };
  });
}

/** the maker's figures of the shades fitted (the side and rear windows, a tinted windscreen) */
export function specRows(cert) {
  const used = new Set(Object.values(cert.shades || {}).filter((v) => F.specs[v]));
  return SHADES.filter((n) => used.has(n)).map((n) => ({ shade: n, ...F.specs[n] }));
}

/** what the client is told, and declares, when the front is darker than the law allows (signed) */
export const GLAZING_WAIVER = {
  risks: [
    `Depuis le ${glazing.since} (${glazing.decree}, ${glazing.article}), le pare-brise et les vitres latérales avant doivent laisser passer au moins ${glazing.frontMin} % de la lumière, mesurés sur la vitre et son film ensemble.`,
    `En dessous de ce seuil, le conducteur encourt une amende forfaitaire de ${glazing.fine} € (contravention de 4e classe), le retrait de ${glazing.points} points du permis de conduire et l’immobilisation du véhicule jusqu’à sa remise en conformité (dépose du film).`,
    'Au contrôle technique, un vitrage avant trop foncé est une défaillance majeure : une contre-visite est exigée, après la dépose du film.',
    'Un vitrage avant foncé réduit la visibilité, surtout de nuit, sous la pluie et dans les tunnels, et empêche le contact visuel avec les autres usagers (piétons, cyclistes, conducteurs).',
    'En cas d’accident, l’assureur peut invoquer la non-conformité du véhicule : réduction ou refus d’indemnisation, recours contre l’assuré.',
    `Seules dérogations : ${glazing.exemptions}.`,
  ],
  pledge: [
    'Le client déclare avoir été informé de ces règles et de ces risques avant la pose, et demande expressément la pose de ce film, en connaissance de cause.',
    'Il assume seul, comme propriétaire ou utilisateur du véhicule, les amendes, retraits de points, immobilisations, frais de fourrière, de dépose et de remise en conformité, ainsi que toutes les conséquences d’un contrôle, d’un sinistre ou d’un accident liées à ce film, y compris envers son assureur et les tiers.',
    `Il décharge ${B.name} de toute responsabilité à ce titre et renonce à tout recours contre l’atelier pour ces motifs.`,
    'Il s’engage à informer tout conducteur, emprunteur ou acquéreur du véhicule de la présence de ce film et de sa non-conformité.',
    'La dépose du film exigée par les autorités ou pour le contrôle technique n’est pas couverte par la garantie.',
  ],
};

/** the tinted lights (content/pricing.js lights): where, how dark, the film */
export const LIGHT_PLACES = [
  ['avant', 'Feux avant (phares)'],
  ['arriere', 'Feux arrière'],
];
/** the optics a renovation under a clear PPF covers (the certificate of warranty, 11 December 2026) */
export const HEADLIGHT_PLACES = [
  ['avant_g', 'Phare avant gauche'],
  ['avant_d', 'Phare avant droit'],
  ['arriere', 'Feux arrière (les deux)'],
];
export const HEADLIGHT_YEARS = HF.years;
export const LIGHT_SHADES = Object.fromEntries(LIGHTS.shades.map((x) => [String(x.id), x.label]));
export const LIGHT_FILMS = Object.fromEntries(LIGHTS.materials.map((m) => [m.id, m]));
/** tinted lights are never compliant on the road: what the client is told and declares (signed) */
export const LIGHTS_WAIVER = {
  risks: [
    'Les feux d’un véhicule sont des dispositifs homologués (articles R313-1 et suivants du Code de la route) : leur couleur, leur intensité et leur visibilité sont imposées. Un film teinté les modifie : des feux teintés ne sont pas conformes pour circuler sur la voie publique.',
    'Le conducteur s’expose à une contravention et à l’immobilisation du véhicule jusqu’à sa remise en conformité (dépose du film).',
    'Au contrôle technique, des feux dont la couleur ou l’intensité est modifiée sont une défaillance : une contre-visite peut être exigée, après la dépose du film.',
    'Des feux moins lumineux sont moins visibles des autres usagers (freinage, clignotants, feux de position), surtout de nuit et par mauvais temps ; des phares teintés éclairent moins la route. Le risque d’accident augmente.',
    'En cas d’accident, l’assureur peut invoquer la non-conformité du véhicule : réduction ou refus d’indemnisation, recours contre l’assuré.',
  ],
  pledge: [
    'Le client déclare avoir été informé de ces règles et de ces risques avant la pose, et demande expressément la pose de ce film sur ses feux, en connaissance de cause.',
    'Il assume seul, comme propriétaire ou utilisateur du véhicule, les amendes, immobilisations, frais de fourrière, de dépose et de remise en conformité, ainsi que toutes les conséquences d’un contrôle, d’un sinistre ou d’un accident liées à ce film, y compris envers son assureur et les tiers.',
    `Il décharge ${B.name} de toute responsabilité à ce titre et renonce à tout recours contre l’atelier pour ces motifs.`,
    'Il s’engage à informer tout conducteur, emprunteur ou acquéreur du véhicule de la présence de ce film et de sa non-conformité.',
  ],
};
const LIGHTS_CARE = [
  'Pas de nettoyeur haute pression sur les feux pendant 7 jours, puis toujours à plus de 30 cm des bords du film.',
  'Nettoyage à l’eau savonneuse et au chiffon microfibre ; jamais de solvant, de produit abrasif ni de polish sur le film.',
];

const BAD = hex('#b3261e');
const BAD_SOFT = hex('#fcefed');
const BAD_LINE = hex('#f0c9c4');
const OK_SOFT = hex('#edf6f0');
const OK_LINE = hex('#c7e3d1');

/** the client's card as it is now (the appointment's client) */
export const cardOf = (bk) => ({ name: [bk.first, bk.last].filter(Boolean).join(' '), phone: String(bk.phone || ''), email: String(bk.email || '') });

/** the client a certificate is for. What was typed on the form wins only when it differs from the
 *  card at the time it was saved (a deliberate correction); else the card as it is now, so an e-mail
 *  changed on the card afterwards is the one the certificate goes to (10 December 2026). Older
 *  certificates kept no copy of the card: their e-mail and phone follow the card, their name stays. */
export function certClient(bk, cert) {
  const c = cert?.client || {};
  const card = cardOf(bk);
  const then = c.card;
  const pick = (k) => {
    const typed = String(c[k] || '').trim();
    if (!typed || !card[k]) return typed || card[k];
    if (then) return typed === String(then[k] || '').trim() ? card[k] : typed;
    return k === 'name' ? typed : card[k];
  };
  return { name: pick('name'), phone: pick('phone'), email: pick('email') };
}

/** the booking as the certificate says it: the client (see certClient) and the car as corrected on the form */
export function withCert(bk, cert) {
  const c = certClient(bk, cert);
  return {
    ...bk,
    ...(c.name && c.name !== cardOf(bk).name ? { first: c.name, last: '' } : {}),
    phone: c.phone,
    email: c.email,
    vehicle: cert?.vehicle || bk.vehicle,
  };
}

/** a day in Paris, 'YYYY-MM-DD' */
const parisDay = (ms) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: R.timeZone }).format(new Date(ms));
/** the day the film was fitted, as the certificate prints it: « Date de pose » chosen on the form,
 *  else (certificates made before it) the day the certificate was first saved */
export function poseDay(cert) {
  const d = String(cert?.posedOn || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : parisDay(Number(cert?.at) || Date.now());
}
/** the waiver's line under the client's signature: accepted before the fitting; a certificate filled in
 *  after the fitting (its date chosen earlier) does not print a later day */
const ackLine = (cert, at) => (parisDay(cert.ackAt) <= poseDay(cert) ? `Décharge acceptée le ${dayFr(cert.ackAt)}, avant la pose` : `Décharge acceptée avant la pose du ${dayFr(at)}`);

/** the helpers both certificates share: a page break when short of room, a stamp, a signature */
function certTools(k, head, sub) {
  k.need = (h, floor = 50) => {
    if (k.y - h < floor) k.newPage(head, sub);
  };
  /** a coloured box: a title, lines; drawn at k.y, its height returned. `ok`: true (green), false
   *  (red) or null (gold: nothing established) */
  k.stamp = (x, w, ok, title, lines, { size = 8.6 } = {}) => {
    const [soft, line, ink] = ok == null ? [GOLD_SOFT, GOLD_LINE, hex('#8a6512')] : ok ? [OK_SOFT, OK_LINE, OK] : [BAD_SOFT, BAD_LINE, BAD];
    const wrapped = lines.map((l) => k.wrap(l, size, w - 30));
    const h = 40 + wrapped.reduce((a, ls) => a + ls.length * (size + 2.6) + 4, 0);
    k.box(x, k.y - h, w, h, { fill: soft, line, r: 12 });
    k.text(title, x + 15, k.y - 22, { size: 11.5, f: k.bold, color: ink, spacing: 0.8 });
    let yy = k.y - 40;
    for (const ls of wrapped) {
      for (const l of ls) {
        k.text(l, x + 15, yy, { size, color: TEXT });
        yy -= size + 2.6;
      }
      yy -= 4;
    }
    return h;
  };
  /** a signature box: who signs, the date, the drawing (else room to sign on paper) */
  k.sign = async (title, lines, png) => {
    const sh = 88;
    k.need(sh, 42);
    k.box(k.M, k.y - sh, k.W - 2 * k.M, sh, { line: hex('#cfc8bb'), r: 12 });
    k.text(title, k.M + 16, k.y - 18, { size: 7.5, f: k.bold, color: GOLD, spacing: 1.2 });
    lines.forEach((l, i) => k.text(l, k.M + 16, k.y - 36 - i * 15, { size: i ? 8.6 : 11, f: i ? k.font : k.bold, color: i ? DIM : INK }));
    const sig = dataUrlBytes(png);
    const img = sig ? await k.doc.embedPng(sig).catch(() => null) : null;
    if (img) {
      const s = Math.min(190 / img.width, 74 / img.height);
      k.page.drawImage(img, { x: k.W - k.M - 16 - img.width * s, y: k.y - sh + 8, width: img.width * s, height: img.height * s });
    } else k.page.drawLine({ start: { x: k.W - k.M - 210, y: k.y - sh + 22 }, end: { x: k.W - k.M - 16, y: k.y - sh + 22 }, thickness: 0.6, color: RULE });
    k.y -= sh + 16;
  };
  /** a list under its title, on as many pages as it needs (whole: all of it on one page, with
   *  room for what follows it, a signature) */
  k.list = (title, items, { color = GOLD, size = 9, whole = 0 } = {}) => {
    const lines = items.reduce((a, it) => a + k.wrap(it, size, k.W - 2 * k.M - 12).length * size * 1.42 + 2.5, 0);
    k.need(whole ? 21 + lines + whole : 40);
    k.kicker(title);
    k.y -= 15;
    for (const it of items) {
      k.need(k.wrap(it, size, k.W - 2 * k.M - 12).length * size * 1.42 + 6);
      k.bullet(it, { size, color });
    }
    k.y -= 6;
  };
  return k;
}

/** the black box of the film fitted: its name, its lines */
function filmBox(k, title, sub, lines) {
  const feat = lines.map((f) => k.wrap(f, 8.6, k.W - 2 * k.M - 56));
  const fh = 66 + feat.reduce((a, ls) => a + ls.length * 11 + 3, 0) + 6;
  k.box(k.M, k.y - fh, k.W - 2 * k.M, fh, { fill: NIGHT, r: 12 });
  k.text('FILM POSÉ', k.M + 18, k.y - 18, { size: 7.5, f: k.bold, color: GOLD_2, spacing: 1.4 });
  k.text(title, k.M + 18, k.y - 35, { size: 13.5, f: k.bold, color: hex('#f6f2ea') });
  if (sub) k.text(sub, k.M + 18, k.y - 49, { size: 8.6, color: GOLD_2 });
  let fy = k.y - 68;
  for (const ls of feat) {
    k.page.drawCircle({ x: k.M + 22, y: fy + 3, size: 1.6, color: GOLD_2 });
    for (const l of ls) {
      k.text(l, k.M + 30, fy, { size: 8.6, color: hex('#d9d3c5') });
      fy -= 11;
    }
    fy -= 3;
  }
  k.y -= fh + 20;
}

/**
 * The tint certificate (« Certificat de pose »): bk the booking, cert { at, plate, year, vehicle,
 * client { name, phone, email }, shades { window: '5'…'70' | 'athermique' | 'irise' | '' }, iris
 * (the colour of an iridescent windscreen), measure (the front glazing measured with its film, %),
 * notes, ackAt (the client accepted the waiver), clientSign (PNG data URL) }, opts { logo, sign
 * (the workshop's signature, PNG data URL) }. The front below the law: a page of waiver, signed.
 */
export async function certificatePdf(bk0, cert, opts = {}) {
  const bk = withCert(bk0, cert);
  const k = await sheet(`Certificat de pose — ${who(bk)}`);
  k.logo = opts.logo ? await k.doc.embedPng(opts.logo).catch(() => null) : null;
  const at = Date.parse(`${poseDay(cert)}T12:00:00Z`);
  const plate = String(cert.plate || bk.plate || '').toUpperCase();
  const ref = `CP-${poseDay(cert).replace(/-/g, '')}${plate ? `-${plate.replace(/[^A-Z0-9]/g, '')}` : ''}`;
  certTools(k, 'CERTIFICAT DE POSE', `Vitres teintées · Réf. ${ref}`);
  const conf = conformity(cert);
  k.newPage('CERTIFICAT DE POSE', `Vitres teintées · posées le ${dayFr(at)} · Réf. ${ref}`);
  k.cards([
    ['Client', client(bk)],
    ['Véhicule', [[bk.vehicle || 'Véhicule', true], plate ? [`Immatriculation : ${plate}`] : null, cert.year ? [`Année : ${cert.year}`] : null].filter(Boolean)],
  ]);
  filmBox(k, `${F.brand} ${F.product} · ${F.family}`, `${F.name}, ${F.range}`, F.tech);

  // the shades: the drawing of the car on the left, the groups and the law on the right
  k.kicker('Teintes posées');
  k.y -= 14;
  const shades = cert.shades || {};
  const top = k.y;
  const cx = k.M + 92;
  const carW = 128;
  const carH = 250;
  const x0 = cx - carW / 2;
  const y0 = top - carH;
  const fill = (key) => {
    const v = shades[key];
    if (!v) return hex('#dde6ec');
    if (key === 'pare_brise' && v === 'irise') return hex('#b9a6e0');
    if (key === 'pare_brise' && v === 'athermique') return hex('#c9d6de');
    const n = Number(v);
    const g = 0.1 + 0.62 * (n / 100);
    return rgb(g, g, g + 0.02);
  };
  k.box(x0, y0, carW, carH, { fill: hex('#f3f1ec'), line: hex('#bdb6a8'), r: 46 });
  k.box(x0 + 22, y0 + 70, carW - 44, 104, { fill: hex('#e7e3da'), r: 14 });
  const poly = (pts, key) => {
    const [first, ...rest] = pts;
    const d = `M ${first[0]} ${-first[1]} ${rest.map(([a, b]) => `L ${a} ${-b}`).join(' ')} Z`;
    const low = conf.low.includes(key);
    k.page.drawSvgPath(d, { x: 0, y: 0, color: fill(key), borderColor: low ? BAD : hex('#8d877b'), borderWidth: low ? 1.4 : 0.7 });
  };
  const yT = top;
  poly([[x0 + 20, yT - 52], [x0 + carW - 20, yT - 52], [x0 + carW - 30, yT - 72], [x0 + 30, yT - 72]], 'pare_brise');
  poly([[x0 + 30, y0 + 52], [x0 + carW - 30, y0 + 52], [x0 + carW - 22, y0 + 36], [x0 + 22, y0 + 36]], 'lunette');
  const side = (x, y, w, h, key) => poly([[x, y], [x + w, y], [x + w, y - h], [x, y - h]], key);
  side(x0 + 6, yT - 78, 12, 46, 'avant_g');
  side(x0 + carW - 18, yT - 78, 12, 46, 'avant_d');
  side(x0 + 6, yT - 130, 12, 42, 'arriere_g');
  side(x0 + carW - 18, yT - 130, 12, 42, 'arriere_d');
  side(x0 + 8, yT - 176, 10, 18, 'custode_g');
  side(x0 + carW - 18, yT - 176, 10, 18, 'custode_d');
  k.text('AVANT', cx, yT - 14, { size: 7, f: k.bold, color: DIM, center: true, spacing: 1 });
  k.text('ARRIÈRE', cx, y0 - 14, { size: 7, f: k.bold, color: DIM, center: true, spacing: 1 });
  // the groups
  const lx = k.M + 200;
  const lw = k.W - k.M - lx;
  let ly = top - 4;
  for (const r of groupRows(cert)) {
    const low = r.keys.some((x) => conf.low.includes(x));
    k.page.drawRectangle({ x: lx, y: ly - 4, width: 12, height: 12, color: fill(r.keys[0]), borderColor: low ? BAD : hex('#8d877b'), borderWidth: low ? 1.2 : 0.6 });
    k.text(r.label, lx + 20, ly, { size: 9.6, color: r.on ? INK : DIM, f: r.on ? k.bold : k.font });
    k.text(r.text, lx + lw, ly, { size: 9.6, f: k.bold, color: low ? BAD : r.on ? GOLD : DIM, right: true });
    ly -= 8;
    k.page.drawLine({ start: { x: lx, y: ly }, end: { x: lx + lw, y: ly }, thickness: 0.5, color: RULE });
    ly -= 15;
  }
  // the law, as it applies to this car
  k.y = ly - 6;
  const law = `Seuil légal à l’avant (pare-brise et vitres latérales) : ${glazing.frontMin} % de lumière au minimum, vitre et film ensemble, ${glazing.article}.`;
  const pct = (n) => `${String(n).replace('.', ',')} %`;
  const films = conf.front.map((x) => (x === 'pare_brise' ? `pare-brise ${shadeText(x, shades[x], cert.iris).replace(/^Film /, '').toLowerCase()}` : `vitres avant ${shades[x]} %`)).filter((v, i, a) => a.indexOf(v) === i);
  const confLines = conf.none
    ? ['Avant non teinté : pare-brise et vitres avant d’origine.', 'À l’arrière (vitres, custodes, lunette), la teinte est libre : le véhicule est équipé de deux rétroviseurs extérieurs.']
    : conf.ok
      ? conf.measure != null
        ? [`Mesuré sur le véhicule, film posé : ${pct(conf.measure)} de lumière à l’avant.`, law, 'À l’arrière, la teinte est libre.']
        : [`À l’avant : ${films.join(', ')}. Le vitrage n’a pas été mesuré avec son film.`, law, `Le verre d’origine retient déjà une part de la lumière : un film à ${glazing.frontMin} % sur un verre à ${glazing.typicalGlass} % donne environ ${onTypicalGlass(glazing.frontMin)} %. Seule une mesure dit si l’avant est conforme. À l’arrière, la teinte est libre.`, ...(cert.v ? [] : ['Remplace l’exemplaire de même référence qui portait « Conforme » : aucune mesure n’y est enregistrée.'])]
      : [`${lowText(cert, conf.low.length ? conf.low : conf.front).replace(/^./, (c) => c.toUpperCase())}${conf.measure != null ? ` (mesuré : ${pct(conf.measure)})` : ''} : sous le seuil légal.`, law, `Posé à la demande expresse du client${cert.ackAt ? ', qui a accepté la décharge de responsabilité (page 2)' : ' : voir la décharge de responsabilité (page 2)'}.`];
  const sh = k.stamp(lx, lw, conf.open ? null : conf.ok, conf.open ? 'CONFORMITÉ NON MESURÉE' : conf.ok ? 'CONFORME' : 'NON CONFORME POUR LA VOIE PUBLIQUE', confLines, { size: 8.2 });
  k.y = Math.min(k.y - sh, y0 - 26) - 14;
  if (String(cert.notes || '').trim()) {
    k.need(40);
    k.kicker('Remarques');
    k.y -= 14;
    k.para(cert.notes, k.M, k.W - 2 * k.M, { size: 9.2 });
  }

  // the waiver, when the front is below the law: the rules, the risks, what the client declares
  if (!conf.ok) {
    k.newPage('CERTIFICAT DE POSE', `Non-conformité et décharge · Réf. ${ref}`);
    const wh = k.stamp(k.M, k.W - 2 * k.M, false, 'NON CONFORME POUR LA VOIE PUBLIQUE', [`Film posé à la demande expresse du client : ${lowText(cert, conf.low.length ? conf.low : conf.front)}${conf.measure != null ? ` (mesuré, vitre et film ensemble : ${pct(conf.measure)})` : ''}, sur le véhicule ${[bk.vehicle, plate].filter(Boolean).join(', immatriculé ')}.`, law], { size: 9 });
    k.y -= wh + 20;
    k.list('Ce que dit la loi, ce que le client risque', GLAZING_WAIVER.risks, { color: BAD });
    k.list('Déclaration et décharge de responsabilité du client', GLAZING_WAIVER.pledge, { color: INK, whole: 100 });
    await k.sign('LU ET APPROUVÉ — LE CLIENT', [who(bk), cert.ackAt ? ackLine(cert, at) : `Le ${dayFr(at)} · « Lu et approuvé »`, `Réf. ${ref}`], cert.clientSign);
  }

  // the film's figures, the guarantees, the care, the signature
  k.newPage('CERTIFICAT DE POSE', `Fiche technique et garanties · Réf. ${ref}`);
  const rows = specRows(cert);
  if (rows.length) {
    k.kicker(`Fiche technique — ${F.brand} ${F.product}`);
    k.y -= 12;
    const cols = [['Teinte', 58], ['Référence', 66], ['Lumière visible transmise', 112], ['Énergie solaire rejetée (TSER)', 120], ['UV bloqués', 74], ['IR rejetés', 77]];
    const tw = cols.reduce((a, [, w]) => a + w, 0);
    const sx = (k.W - 2 * k.M) / tw;
    const row = (cells, { head = false } = {}) => {
      const h = head ? 26 : 19;
      if (head) k.box(k.M, k.y - h, k.W - 2 * k.M, h, { fill: GOLD_SOFT, r: 6 });
      let x = k.M + 8;
      cells.forEach((c, i) => {
        const w = cols[i][1] * sx;
        const ls = head ? k.wrap(c, 7.2, w - 8, k.bold) : [c];
        ls.slice(0, 2).forEach((l, j) => k.text(l, x, k.y - (head ? 11 + j * 9 - (ls.length > 1 ? 0 : 4) : 13), { size: head ? 7.2 : 9.2, f: head || i === 0 ? k.bold : k.font, color: head ? GOLD : INK }));
        x += w;
      });
      k.y -= h;
      if (!head) k.page.drawLine({ start: { x: k.M, y: k.y }, end: { x: k.W - k.M, y: k.y }, thickness: 0.5, color: RULE });
    };
    row(cols.map(([t]) => t), { head: true });
    for (const r of rows) row([`${r.shade} %`, r.ref, `${r.vlt} %`, `${r.tser} %`, `${r.uv} %`, `${r.ir} %`]);
    k.y -= 12;
    for (const l of k.wrap(F.specsNote, 7.8, k.W - 2 * k.M)) {
      k.text(l, k.M, k.y, { size: 7.8, f: k.oblique, color: DIM });
      k.y -= 10;
    }
    k.y -= 10;
  }
  const gh = 78;
  k.need(gh + 20);
  k.box(k.M, k.y - gh, k.W - 2 * k.M, gh, { fill: GOLD_SOFT, line: GOLD_LINE, r: 14 });
  k.text('GARANTIE À VIE', k.M + 18, k.y - 22, { size: 8, f: k.bold, color: GOLD, spacing: 1.6 });
  k.text('Sur le film et sur la pose', k.M + 18, k.y - 42, { size: 17, f: k.bold });
  const gy = k.y;
  k.y -= 58;
  for (const l of k.wrap(`${F.brand} ${F.product} (${F.name}), posé par ${B.name} à ${B.address.city}.`, 9, k.W - 2 * k.M - 36)) {
    k.text(l, k.M + 18, k.y, { size: 9, color: TEXT });
    k.y -= 11;
  }
  k.y = gy - gh - 22;
  const colW = (k.W - 2 * k.M - 18) / 2;
  const col = (title, items, x, color) => {
    let yy = k.y;
    k.text(title.toUpperCase(), x, yy, { size: 7.8, f: k.bold, color, spacing: 1.2 });
    yy -= 16;
    for (const it of items) {
      k.page.drawCircle({ x: x + 3, y: yy + 3, size: 1.7, color });
      for (const l of k.wrap(it, 9, colW - 14)) {
        k.text(l, x + 12, yy, { size: 9, color: TEXT });
        yy -= 11.6;
      }
      yy -= 3;
    }
    return yy;
  };
  k.need(110);
  const a = col('Le film est garanti contre', F.warranty.film, k.M, GOLD);
  const b = col('La pose est garantie contre', F.warranty.fitting, k.M + colW + 18, GOLD);
  k.y = Math.min(a, b) - 12;
  k.list('Ce que la garantie ne couvre pas', [...F.warranty.excluded, ...(conf.ok ? [] : ['la dépose du film exigée par les autorités ou pour le contrôle technique (vitrage avant non conforme)'])], { color: hex('#a39b8d') });
  k.need(60);
  k.kicker('Conditions');
  k.y -= 15;
  k.para(F.warranty.terms, k.M, k.W - 2 * k.M, { size: 9.2 });
  k.y -= 12;
  k.list('Entretien de vos vitres teintées', F.care, { whole: 92 });
  await k.sign('POSÉ ET CERTIFIÉ PAR', [`${B.owner}, ${B.name}`, `${B.address.street}, ${B.address.postalCode} ${B.address.city} · ${B.phone}`, `Le ${dayFr(at)} · Réf. ${ref}`], opts.sign);
  k.foot();
  return k.doc.save();
}

/**
 * The certificate of tinted lights (« Certificat de pose — feux teintés »): never compliant on the
 * road, the waiver signed by the client. cert { at, plate, year, vehicle, client, places { avant,
 * arriere: '50' | '80' | '' }, film ('covering' | 'ppf'), notes, ackAt, clientSign }, opts { logo,
 * sign }.
 */
export async function lightsCertificatePdf(bk0, cert, opts = {}) {
  const bk = withCert(bk0, cert);
  const k = await sheet(`Certificat de pose feux teintés — ${who(bk)}`);
  k.logo = opts.logo ? await k.doc.embedPng(opts.logo).catch(() => null) : null;
  const at = Date.parse(`${poseDay(cert)}T12:00:00Z`);
  const plate = String(cert.plate || bk.plate || '').toUpperCase();
  const ref = `CF-${poseDay(cert).replace(/-/g, '')}${plate ? `-${plate.replace(/[^A-Z0-9]/g, '')}` : ''}`;
  certTools(k, 'CERTIFICAT DE POSE', `Feux teintés · Réf. ${ref}`);
  k.newPage('CERTIFICAT DE POSE', `Feux teintés · posés le ${dayFr(at)} · Réf. ${ref}`);
  k.cards([
    ['Client', client(bk)],
    ['Véhicule', [[bk.vehicle || 'Véhicule', true], plate ? [`Immatriculation : ${plate}`] : null, cert.year ? [`Année : ${cert.year}`] : null].filter(Boolean)],
  ]);
  const m = LIGHT_FILMS[cert.film] || LIGHT_FILMS.covering;
  filmBox(k, m.label, 'Feux teintés', [m.text, 'Découpé et posé à la forme exacte de chaque optique, sans démontage du feu.']);
  k.kicker('Feux teintés');
  k.y -= 16;
  const places = cert.places || {};
  for (const [key, label] of LIGHT_PLACES) {
    const v = places[key];
    k.text(label, k.M, k.y, { size: 10.5, f: v ? k.bold : k.font, color: v ? INK : DIM });
    k.text(v ? LIGHT_SHADES[v] || `${v} %` : 'Non teintés', k.W - k.M, k.y, { size: 10.5, f: k.bold, color: v ? BAD : DIM, right: true });
    k.y -= 9;
    k.page.drawLine({ start: { x: k.M, y: k.y }, end: { x: k.W - k.M, y: k.y }, thickness: 0.5, color: RULE });
    k.y -= 17;
  }
  k.y -= 4;
  const h = k.stamp(k.M, k.W - 2 * k.M, false, 'NON CONFORME POUR LA VOIE PUBLIQUE', ['Les feux sont des dispositifs homologués : un film en modifie la couleur et l’intensité. Pose réalisée à la demande expresse du client, qui en accepte les conséquences (décharge ci-dessous).'], { size: 9 });
  k.y -= h + 20;
  if (String(cert.notes || '').trim()) {
    k.need(40);
    k.kicker('Remarques');
    k.y -= 14;
    k.para(cert.notes, k.M, k.W - 2 * k.M, { size: 9.2 });
    k.y -= 10;
  }
  k.list('Ce que dit la loi, ce que le client risque', LIGHTS_WAIVER.risks, { color: BAD });
  k.list('Déclaration et décharge de responsabilité du client', LIGHTS_WAIVER.pledge, { color: INK, whole: 100 });
  await k.sign('LU ET APPROUVÉ — LE CLIENT', [who(bk), cert.ackAt ? ackLine(cert, at) : `Le ${dayFr(at)} · « Lu et approuvé »`, `Réf. ${ref}`], cert.clientSign);
  k.list('Entretien de vos feux teintés', LIGHTS_CARE);
  k.y -= 6;
  await k.sign('POSÉ PAR', [`${B.owner}, ${B.name}`, `${B.address.street}, ${B.address.postalCode} ${B.address.city} · ${B.phone}`, `Le ${dayFr(at)} · Réf. ${ref}`], opts.sign);
  k.foot();
  return k.doc.save();
}

/** the last day of the headlights' warranty: the day of fitting, HF.years later ('YYYY-MM-DD') */
export function warrantyEnd(cert) {
  const [y, m, d] = poseDay(cert).split('-').map(Number);
  return new Date(Date.UTC(y + HF.years, m - 1, d, 12)).toISOString().slice(0, 10);
}

/**
 * The certificate of warranty of headlights renovated then protected by a clear PPF (« Certificat
 * de garantie », 11 December 2026): cert { at, posedOn, plate, year, vehicle, client, places
 * { avant_g, avant_d, arriere: true | false }, renov (the optics renovated before the film), ref
 * (the film's make and reference, free), notes }, opts { logo, sign }. The film is guaranteed
 * HF.years years from the day of fitting (content/pricing.js headlightFilm).
 */
export async function headlightsCertificatePdf(bk0, cert, opts = {}) {
  const bk = withCert(bk0, cert);
  const k = await sheet(`Certificat de garantie phares — ${who(bk)}`);
  k.logo = opts.logo ? await k.doc.embedPng(opts.logo).catch(() => null) : null;
  const day = poseDay(cert);
  const at = Date.parse(`${day}T12:00:00Z`);
  const end = Date.parse(`${warrantyEnd(cert)}T12:00:00Z`);
  const plate = String(cert.plate || bk.plate || '').toUpperCase();
  const ref = `GP-${day.replace(/-/g, '')}${plate ? `-${plate.replace(/[^A-Z0-9]/g, '')}` : ''}`;
  const renov = cert.renov !== false;
  const what = renov ? 'Rénovation des phares + film PPF' : 'Film PPF sur les phares';
  certTools(k, 'CERTIFICAT DE GARANTIE', `Phares + film PPF · Réf. ${ref}`);
  k.newPage('CERTIFICAT DE GARANTIE', `Phares + film PPF · posé le ${dayFr(at)} · Réf. ${ref}`);
  k.cards([
    ['Client', client(bk)],
    ['Véhicule', [[bk.vehicle || 'Véhicule', true], plate ? [`Immatriculation : ${plate}`] : null, cert.year ? [`Année : ${cert.year}`] : null].filter(Boolean)],
  ]);
  filmBox(k, HF.label, String(cert.ref || '').trim() || what, [HF.text, ...(renov ? [HF.renovation] : []), 'Découpé et posé à la forme exacte de chaque optique, sans démontage du phare.']);
  k.kicker('Optiques traitées');
  k.y -= 16;
  const places = cert.places || {};
  for (const [key, label] of HEADLIGHT_PLACES) {
    const on = !!places[key];
    k.text(label, k.M, k.y, { size: 10.5, f: on ? k.bold : k.font, color: on ? INK : DIM });
    k.text(on ? (renov ? 'Rénové + film PPF' : 'Film PPF') : '—', k.W - k.M, k.y, { size: 10.5, f: k.bold, color: on ? OK : DIM, right: true });
    k.y -= 9;
    k.page.drawLine({ start: { x: k.M, y: k.y }, end: { x: k.W - k.M, y: k.y }, thickness: 0.5, color: RULE });
    k.y -= 17;
  }
  k.y -= 6;
  const gh = 84;
  k.need(gh + 20);
  k.box(k.M, k.y - gh, k.W - 2 * k.M, gh, { fill: GOLD_SOFT, line: GOLD_LINE, r: 14 });
  k.text(`GARANTIE ${HF.years} ANS`, k.M + 18, k.y - 22, { size: 8, f: k.bold, color: GOLD, spacing: 1.6 });
  k.text('Sur le film de protection', k.M + 18, k.y - 42, { size: 17, f: k.bold });
  k.text(`Valable du ${dayFr(at)} au ${dayFr(end)} inclus.`, k.M + 18, k.y - 62, { size: 10, f: k.bold, color: TEXT });
  k.y -= gh + 22;
  k.list('Le film est garanti contre', HF.warranty.film, { color: GOLD });
  k.list('Ce que la garantie ne couvre pas', HF.warranty.excluded, { color: hex('#a39b8d') });
  k.need(60);
  k.kicker('Conditions');
  k.y -= 15;
  k.para(HF.warranty.terms, k.M, k.W - 2 * k.M, { size: 9.2 });
  k.y -= 12;
  if (String(cert.notes || '').trim()) {
    k.need(40);
    k.kicker('Remarques');
    k.y -= 14;
    k.para(cert.notes, k.M, k.W - 2 * k.M, { size: 9.2 });
    k.y -= 10;
  }
  k.list('Entretien de vos phares', HF.care, { whole: 92 });
  await k.sign('POSÉ ET CERTIFIÉ PAR', [`${B.owner}, ${B.name}`, `${B.address.street}, ${B.address.postalCode} ${B.address.city} · ${B.phone}`, `Le ${dayFr(at)} · Réf. ${ref}`], opts.sign);
  k.foot();
  return k.doc.save();
}
