/**
 * « L'atelier vous suit » : the real-time 3D studio of the home tour, live under every page of
 * the site (src/js/immersion/index.js). The camera travels around the car as the visitor scrolls
 * and goes from page to page (each page has its own track and shows its service on the car); a
 * different car, paint and light are drawn at each visit.
 *
 * enabled:
 *   - 'apercu': only on a device where a page was opened with ?immersion=1 (kept until
 *     ?immersion=0): the preview, invisible to the other visitors
 *   - true: every visitor whose device can draw it (they may switch it off from the dock)
 *   - false: never
 */
export const immersion = {
  enabled: 'apercu',

  // the cars drawn at each visit (ids of content/vehicles.js), never the same twice in a row;
  // heavy: a model of more than 3 MB, not drawn on a phone (the visitor may still ask for it)
  cars: [
    { id: 'coupe', name: 'Porsche 911 GT3 RS', heavy: true },
    { id: 'suv', name: 'BMW X6 M' },
    { id: 'berline', name: 'Audi A5 Sportback' },
    { id: 'break', name: 'Mercedes-AMG CLA 45' },
    { id: 'citadine', name: 'Mercedes-AMG A 45', heavy: true },
  ],

  // paints (the visitor may pick another one from the dock)
  paints: [
    { id: 'nuit', label: 'Bleu nuit', color: '#0c1c44' },
    { id: 'noir', label: 'Noir profond', color: '#0a0a0c' },
    { id: 'nardo', label: 'Gris Nardo', color: '#676b70' },
    { id: 'blanc', label: 'Blanc nacré', color: '#dedcd6' },
    { id: 'rouge', label: 'Rouge course', color: '#7d0c12' },
    { id: 'vert', label: 'Vert anglais', color: '#0d2e20' },
    { id: 'sable', label: 'Sable doré', color: '#9c8250' },
    { id: 'lave', label: 'Orange lave', color: '#b3470c' },
  ],

  // the light of the studio follows the hour in Vouvray: [from hour, id, words, exposure, sky
  // colour of the fill light, its strength]
  moods: [
    { from: 6, id: 'matin', when: 'ce matin', exposure: 1.14, sky: '#cfe2ff', fill: 0.46 },
    { from: 11, id: 'jour', when: 'aujourd’hui', exposure: 1.08, sky: '#e4e9f2', fill: 0.42 },
    { from: 17, id: 'soir', when: 'ce soir', exposure: 1.02, sky: '#ffd6a0', fill: 0.4 },
    { from: 21, id: 'nuit', when: 'cette nuit', exposure: 0.94, sky: '#8ea8ff', fill: 0.3 },
  ],

  /**
   * Camera shots, in metres, written for the Porsche (4.57 m long, nose towards +x, driver's
   * side towards -z) and fitted to the car of the visit by its size: p = camera, l = point looked
   * at, fov = vertical field of view.
   */
  shots: {
    porte: { p: [7.2, 1.25, -0.5], l: [1.0, 0.95, -1.3], fov: 50 },
    avG: { p: [5.1, 1.15, -2.7], l: [0.6, 0.8, -0.2], fov: 42 },
    flancG1: { p: [3.4, 1.25, -2.9], l: [0.4, 1.0, -0.8], fov: 46 },
    flancG2: { p: [0.6, 1.45, -2.9], l: [-0.9, 1.0, -0.5], fov: 44 },
    flancG3: { p: [-2.2, 1.85, -2.6], l: [-1.0, 0.95, -0.2], fov: 44 },
    coinG: { p: [-3.7, 1.3, -1.6], l: [-1.9, 0.85, -0.1], fov: 44 },
    arG: { p: [-3.85, 0.92, -0.8], l: [-2.1, 0.78, 0.0], fov: 38 },
    arD: { p: [-3.7, 0.88, 0.45], l: [-2.1, 0.78, 0.1], fov: 36 },
    coinD: { p: [-3.4, 0.95, 2.6], l: [-1.4, 0.75, 0.8], fov: 44 },
    flancD1: { p: [-2.2, 1.0, 3.0], l: [-1.0, 0.7, 0.6], fov: 44 },
    flancD2: { p: [-0.2, 1.0, 3.1], l: [0.0, 0.65, 0.7], fov: 44 },
    flancD3: { p: [1.8, 1.0, 3.0], l: [1.0, 0.7, 0.7], fov: 46 },
    largeD: { p: [3.0, 1.3, 3.95], l: [0.3, 0.62, 0.5], fov: 40 },
    avD: { p: [5.0, 1.2, 2.8], l: [0.6, 0.75, 0.2], fov: 42 },
    phareA: { p: [3.4, 0.82, -1.65], l: [2.0, 0.66, -0.7], fov: 40 },
    phareB: { p: [3.15, 0.78, -1.15], l: [2.0, 0.66, -0.68], fov: 34 },
    face: { p: [6.2, 1.2, -0.2], l: [0.5, 0.8, 0.0], fov: 46 },
    haut: { p: [4.6, 3.3, 4.3], l: [0.0, 0.5, 0.0], fov: 42 },
    hautG: { p: [-4.4, 3.1, -4.2], l: [0.0, 0.5, 0.0], fov: 42 },
  },

  /**
   * One track a kind of page: the shots the camera goes through from the top of the page to its
   * foot, and what the car shows on the way ([progress 0–1, value] pairs, as content/flight.js):
   * rearVLT / frontVLT (light let through by the glass), tailSmoke, brake, polishX (metres along
   * the car: polished behind it), wrapX (covering laid up to it), stars, headClear, headlights,
   * windowL (driver's window lowered).
   */
  tracks: {
    tint: { shots: ['avG', 'flancG1', 'flancG2', 'flancG3', 'coinG', 'arG'], fx: { rearVLT: [[0, 0.7], [0.1, 0.7], [0.4, 0.2], [1, 0.05]] } },
    tail: { shots: ['coinG', 'arG', 'arD', 'coinD', 'largeD'], fx: { tailSmoke: [[0, 0], [0.12, 0], [0.45, 1]], brake: [[0, 0], [0.5, 0], [0.58, 1], [0.78, 1], [0.88, 0]], rearVLT: [[0, 0.2]] } },
    detailing: { shots: ['coinD', 'flancD1', 'flancD2', 'flancD3', 'avD'], fx: { polishX: [[0, -10], [0.06, -2.6], [0.75, 2.6], [0.85, 10]] } },
    covering: { shots: ['avD', 'largeD', 'flancD2', 'coinD', 'hautG'], fx: { wrapX: [[0, -10], [0.08, -2.6], [0.7, 2.6], [0.8, 10]] } },
    stars: { shots: ['avG', 'flancG1', 'flancG2', 'flancG3', 'hautG'], fx: { stars: [[0, 0], [0.06, 0], [0.3, 1]], windowL: [[0, 0], [0.05, 0], [0.2, 1]], rearVLT: [[0, 0.2]] } },
    headlights: { shots: ['face', 'phareA', 'phareB', 'avG', 'avD'], fx: { headClear: [[0, 0], [0.15, 0], [0.55, 1]], headlights: [[0, 0], [0.6, 0], [0.72, 1]] } },
    atelier: { shots: ['porte', 'haut', 'largeD', 'coinD', 'hautG'], fx: {} },
    rdv: { shots: ['face', 'avD', 'largeD', 'haut'], fx: { headlights: [[0, 1]], rearVLT: [[0, 0.2]] } },
    home: { shots: ['haut', 'avD', 'largeD', 'coinD', 'arG'], fx: {} },
    tour: { shots: ['avD', 'largeD', 'flancD1', 'coinD', 'arG', 'coinG', 'flancG2', 'avG'], fx: {} },
  },

  // the track of each page: the first pattern that matches its path
  pages: [
    [/^\/$/, 'home'],
    [/^\/(vitres-teintees|guides\/(vitres|prix-vitres|choisir-teinte|film-nano))/, 'tint'],
    [/^\/(feux-arriere-teintes|guides\/feux)/, 'tail'],
    [/^\/(detailing-carrosserie|guides\/polissage)/, 'detailing'],
    [/^\/(covering-dechromage|dechromage)/, 'covering'],
    [/^\/(ciel-etoile|guides\/ciel)/, 'stars'],
    [/^\/(renovation-phares|guides\/phares)/, 'headlights'],
    [/^\/(atelier-vouvray|contact|zones-intervention|realisations)/, 'atelier'],
    [/^\/(reservation|devis|carte-cadeau|premium)/, 'rdv'],
  ],
};
