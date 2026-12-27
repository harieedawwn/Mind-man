// One self-contained file: dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const o = { bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' }, legalComments: 'none' };
const js = (await build({ ...o, entryPoints: ['src/main.js'], format: 'iife', target: 'es2020' })).outputFiles[0].text;
const css = (await build({ ...o, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', html);
console.log('dist/index.html', Math.round(html.length / 1024), 'KB');
