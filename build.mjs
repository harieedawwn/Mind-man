// One self-contained file: dist/index.html. Sounds, music and lab/ are copied beside it.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

function commit() {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}
const common = { bundle: true, minify: true, write: false, legalComments: 'none' };
const bundle = async (entry, more) => (await build({ ...common, ...more, entryPoints: [entry] })).outputFiles[0].text;
const js = await bundle('src/main.js', {
  format: 'iife',
  target: 'es2020',
  loader: { '.json': 'json', '.css': 'text' },
  define: { __BUILD__: JSON.stringify(commit()) },
});
const css = await bundle('src/ui/style.css', { loader: { '.woff2': 'dataurl' } });
const html = readFileSync('src/ui/page.html', 'utf8')
  .replace(/\/\*CSS\*\//, () => css)
  .replace(/\/\*JS\*\//, () => js.replace(/<\/script/gi, '<\\/script'));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
for (const [from, to] of [
  ['lab', 'dist/lab'],
  ['assets/sfx', 'dist/sfx'],
  ['assets/music', 'dist/music'],
])
  if (existsSync(from)) cpSync(from, to, { recursive: true });
// A lab page that needs the game's own code has a page.js, bundled in place.
for (const name of existsSync('lab') ? readdirSync('lab') : []) {
  const entry = `lab/${name}/page.js`;
  if (existsSync(entry))
    writeFileSync(`dist/${entry}`, await bundle(entry, { format: 'esm', target: 'es2020', loader: { '.json': 'json' } }));
}
for (const f of ['app.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png']) cpSync(`assets/icon/${f}`, `dist/${f}`);
console.log('dist/index.html', Math.round(html.length / 1024), 'KB');
