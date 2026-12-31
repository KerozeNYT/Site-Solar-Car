/**
 * The hexagon ceiling of the workshop seen from below, tilted a little: the top of the picture is
 * nearer. On the ceiling, a position counts in lengths of tube from the middle of the hexagon that
 * stays lit; on the screen, in widths of that hexagon, from the same point. y goes up in both.
 * One geometry for the outline of the page (src/templates/scenes/fin.js) and the drawing (fin.js).
 */
export const TILT = 0.1;
export const FLAT = 0.985;
export const onScreen = (x, y) => {
  const near = (1 - TILT * y) * Math.sqrt(3);
  return [x / near, (FLAT * y) / near];
};
/** the six corners of the hexagon that stays lit */
export const CORNERS = [30, 90, 150, 210, 270, 330].map((a) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]);
