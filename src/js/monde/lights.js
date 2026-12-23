/*
 * The workshop's lighting: how much of each circuit (hexagons, violet frame, chevrons and
 * spotlights, daylight through the door), and the camera's settings that go with it.
 */
const base = { hex: 1, vio: 1, ins: 0, day: 0.3, hemi: 0.78, exposure: 1.25, bloom: 0.26, vignette: 0.3, sat: 1.05, ca: 0, dust: 0.1, wet: 0, rain: 0, envI: 1.35, neutral: 0.72 };
const mk = (o) => ({ ...base, ...o });
export const LIGHTS = {
  // the hexagons and the violet frame, as when you come in (the look of the home film)
  atelier: mk({}),
  // the end of the home film, exactly (content/film.js, 46 s)
  film: mk({ hex: 1.05, vio: 1.1, day: 0.2 }),
  // everything on: to work
  travail: mk({ vio: 0.7, ins: 1, day: 0.3, exposure: 1.12 }),
  // the inspection light: only the chevrons and spotlights, everything else low
  inspection: mk({ hex: 0.3, vio: 0.55, ins: 1, day: 0.05 }),
  // the door wide open
  jour: mk({ hex: 0.35, vio: 0.4, day: 1.4, exposure: 1.18 }),
  // dusk: the violet frame alone, for the lights of the car
  sombre: mk({ hex: 0.12, vio: 1.25, day: 0.01, exposure: 1.6, bloom: 0.5, hemi: 0.5 }),
  phares: mk({ hex: 0.3, vio: 1.1, day: 0.05, exposure: 1.45, hemi: 0.85 }),
  // inside the car at night
  habitacle: mk({ hex: 0.2, vio: 0.7, day: 0.01, exposure: 2.3, bloom: 0.56, hemi: 3.4, envI: 0.7, neutral: 0.22 }),
  // calm, behind long texts and forms
  lecture: mk({ hex: 0.34, vio: 0.8, day: 0.04, exposure: 1.05, hemi: 0.6, bloom: 0.34, vignette: 0.45 }),
  // the photos of the real jobs, lit in front of a quieter room
  galerie: mk({ hex: 0.3, vio: 1.15, ins: 0.12, day: 0.06, exposure: 1.2, hemi: 0.6, bloom: 0.4 }),
  violet: mk({ hex: 0.04, vio: 1.5, day: 0.01, exposure: 1.5, bloom: 0.55, hemi: 0.45 }),
  eteint: mk({ hex: 0, vio: 0, ins: 0, day: 0.02, exposure: 1.3 }),
};
export const KEYS = Object.keys(base);
