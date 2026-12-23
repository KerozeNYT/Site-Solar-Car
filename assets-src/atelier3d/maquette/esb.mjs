import { build } from '/home/user/Site-Solar-Car/node_modules/esbuild/lib/main.js';
import fs from 'node:fs';
export const SITE = '/home/user/Site-Solar-Car';
export const plugin = {
  name: 'site',
  setup(b) {
    b.onResolve({ filter: /^@site\// }, (a) => ({ path: SITE + a.path.slice(5) }));
    b.onResolve({ filter: /^three(\/|$)/ }, (a) => ({ path: a.path === 'three' ? SITE + '/node_modules/three/build/three.module.js' : SITE + '/node_modules/three/' + a.path.slice(6).replace(/^addons\//, 'examples/jsm/') }));
    b.onLoad({ filter: /plate-art\.js$/ }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8').replace("'/img/brand/", "'img/brand/"), loader: 'js' }));
    b.onLoad({ filter: /tour\/materials\.js$/ }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8').replace('0.0, 1.0) * (1.0 - rinsed);\n          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30', '0.0, 1.0) * (1.0 - rinsed) * (1.0 - polished);\n          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30').replace('glint * 0.9;', 'glint * 5.0;'), loader: 'js' }));
    b.onLoad({ filter: /car-model\.js$/ }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8'), loader: 'js' }));
  },
};
export const bundle = (entry, outfile, opts = {}) => build({ entryPoints: [entry], outfile, bundle: true, format: 'esm', target: 'es2022', plugins: [plugin], loader: { '.glsl': 'text' }, logLevel: 'error', ...opts });
