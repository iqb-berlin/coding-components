import { resolve } from 'node:path';
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, realpath, symlink, writeFile } from 'node:fs/promises';

const codebook = 'dist/codebook-generator';
const editor = 'dist/ngx-coding-components';
const cjs = './cjs/codebook-generator.cjs';

// Nest/webpack and Jest consumers also need a native CommonJS entry point.
await build({
  entryPoints: ['projects/codebook-generator/generator/public-api.ts'],
  outfile: `${codebook}/${cjs}`, bundle: true, platform: 'node',
  format: 'cjs', target: 'node20', external: ['@iqb/responses', '@iqbspecs/coding-scheme', 'docx', 'cheerio', 'buffer', 'image-size', 'katex'], sourcemap: true
});
await copyFile('LICENSE.md', `${codebook}/LICENSE.md`);
await copyFile('node_modules/mathml2omml/LICENSE', `${codebook}/cjs/mathml2omml.LICENSE`);
await mkdir(`${editor}/cjs`, { recursive: true });
await writeFile(`${editor}/${cjs}`, "module.exports = require('@iqb/codebook-generator');\n");

for (const [directory, primary] of [[codebook, '.'], [editor, './codebook-generator']]) {
  const file = `${directory}/package.json`;
  const manifest = JSON.parse(await readFile(file, 'utf8'));
  const entry = manifest.exports[primary];
  manifest.exports[primary] = { types: entry.types, require: cjs, default: entry.default };
  manifest.exports['./codebook-generator'] = manifest.exports[primary];
  await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

// Local dist consumers resolve the sibling exactly as an installed dependency.
const scope = 'dist/node_modules/@iqb';
const localPackage = `${scope}/codebook-generator`;
await mkdir(scope, { recursive: true });
try {
  await symlink(resolve(codebook), localPackage, 'junction');
} catch (error) {
  if (error.code !== 'EEXIST' || await realpath(localPackage) !== await realpath(codebook)) throw error;
}
