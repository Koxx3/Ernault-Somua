// Divise par deux le poids des GLB (meshopt), sans toucher à la géométrie ni aux nœuds. À relancer après chaque export Blender.
// npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer ; node compresse-modeles.mjs a.glb b.glb
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { renameSync, statSync } from 'node:fs';

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
for (const file of process.argv.slice(2)) {
  const doc = await io.read(file);
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { console.log(file, 'déjà compressé'); continue; }
  const before = statSync(file).size;
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|COLOR|TEXCOORD)/, quantizeNormal: 10, quantizeColor: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(`${file}.tmp.glb`, doc);
  renameSync(`${file}.tmp.glb`, file);
  console.log(file, (before / 1e6).toFixed(1), '→', (statSync(file).size / 1e6).toFixed(1), 'Mo');
}
