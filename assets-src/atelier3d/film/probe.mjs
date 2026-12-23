import fs from 'node:fs';
const tl = await import('./timeline.js'); const { createPath } = await import('file:///home/user/Site-Solar-Car/src/js/tour/flight.js');
for (const k of ['wide', 'tall']) { const P = createPath(tl[k]), c = {}; for (let f = 612; f <= 740; f += 4) { P.sample(f / 24, c); console.log(k, f, (f/24).toFixed(2), c.pos.toArray().map((v) => v.toFixed(2)).join(' ')); } }
