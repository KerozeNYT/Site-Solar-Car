import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const d = await io.read('/home/user/Site-Solar-Car/public/models/porsche.glb');
for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt|quantiz/i.test(e.extensionName)) {}
await d.transform(dequantize());
try { await d.transform(textureCompress({ encoder: sharp, targetFormat: 'png' })); } catch (e) { console.log('tex', e.message); }
d.getRoot().listExtensionsUsed().filter((e) => /meshopt|quantiz|webp/i.test(e.extensionName)).forEach((e) => e.dispose());
await io.write('porsche.glb', d); console.log('ok');
