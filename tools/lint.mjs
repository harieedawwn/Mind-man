// The rules of docs/spec/architecture.md that a machine can check. node tools/lint.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const MAX_LINES = 300;
const PAGE_MB = 4;
/** Who may import whom. A file directly in src/ connects the parts and may import anything. */
const MAY = {
  content: ['content'],
  core: ['content', 'core'],
  guards: ['content', 'core', 'guards'],
  tools: ['content', 'core', 'tools'],
  growth: ['content', 'core', 'tools', 'growth'],
  actors: ['actors', 'three'],
  view: ['content', 'core', 'growth', 'actors', 'view', 'three'],
  ui: ['content', 'core', 'growth', 'ui'],
  audio: ['content', 'core', 'audio'],
  dev: ['content', 'core', 'growth', 'actors', 'view', 'ui', 'audio', 'dev', 'three'],
};
const RULES = ['content', 'core', 'guards', 'tools', 'growth']; // must run without a browser and give the same bits everywhere
const problems = [];
const say = (file, line, what) => problems.push(`${file}${line ? `:${line}` : ''}  ${what}`);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

function checkImports(file, area, text) {
  for (const m of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+'([^']+)'|^import\s+'([^']+)'|import\('([^']+)'\)/gm)) {
    const from = m[1] || m[2] || m[3];
    const to = from.startsWith('.') ? path.relative('src', path.join(path.dirname(file), from)).split(path.sep) : [from.split('/')[0]];
    const line = text.slice(0, m.index).split('\n').length;
    if (to[0] === '..') say(file, line, `imports from outside src: ${from}`);
    else if (area && !MAY[area]?.includes(to[0])) say(file, line, `${area} may not import ${from}`);
    if (from.startsWith('.') && !existsSync(path.join(path.dirname(file), from))) say(file, line, `no such file: ${from}`);
  }
}
function checkRules(file, line, n) {
  const code = line.replace(/\/\/.*$/, '').replace(/^\s*\/?\*.*$/, '');
  if (/\b(Date|performance|document|window|localStorage|navigator|setTimeout|requestAnimationFrame)\b\s*[.(]/.test(code))
    say(file, n, 'the rules may not use the clock or the page');
  const maths = /Math\.(random|sin|cos|tan|asin|acos|atan2?|exp|log\w*|pow|hypot|cbrt|sinh|cosh|tanh)\b/.exec(code);
  if (maths) say(file, n, `${maths[0]} differs between browsers or runs: use core/math.js or core/rng.js`);
  if (/\*\*/.test(code) && !file.endsWith('replay.js')) say(file, n, '** differs between browsers: use core/math.js');
  if (file.endsWith('core/move.js')) return;
  const writes = /(\.|\[')(x|y)('\])?\s*([-+*/]?=(?!=)|\+\+|--)/.test(code) || /Object\.assign\([^)]*[{,]\s*(x|y)\s*[:,}]/.test(code);
  if (writes) say(file, n, 'only core/move.js may write a position: use moveBody or placeSafe');
}
for (const file of walk('src').filter((f) => /\.(js|css)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  const lines = text.trimEnd().split('\n');
  const parts = path.relative('src', file).split(path.sep);
  const area = parts.length > 1 ? parts[0] : null;
  if (lines.length > MAX_LINES && file.endsWith('.js')) say(file, 0, `${lines.length} lines, the limit is ${MAX_LINES}: split it`);
  if (!file.endsWith('.js')) continue;
  if (!/^\/\/ \S/.test(lines[0])) say(file, 1, 'the first line must be a comment that says what the file is for');
  if (area && !MAY[area]) say(file, 0, `unknown area ${area}: add it to tools/lint.mjs and docs/spec/architecture.md`);
  checkImports(file, area, text);
  if (RULES.includes(area)) lines.forEach((l, i) => checkRules(file, l, i + 1));
}
for (const file of walk('test').filter((f) => f.endsWith('.js'))) {
  const n = readFileSync(file, 'utf8').split('\n').length;
  if (n > MAX_LINES) say(file, 0, `${n} lines, the limit is ${MAX_LINES}`);
}
if (existsSync('dist/index.html')) {
  const size = statSync('dist/index.html').size;
  if (size > PAGE_MB * 1024 * 1024) say('dist/index.html', 0, `${(size / 1048576).toFixed(1)} MB, the limit is ${PAGE_MB}`);
  else
    console.log(
      `page ${(size / 1024).toFixed(0)} KB, ${(gzipSync(readFileSync('dist/index.html')).length / 1024).toFixed(0)} KB over the wire`,
    );
}
for (const p of problems) console.log(`FAIL ${p}`);
console.log(problems.length ? `${problems.length} problems` : 'ok  imports, positions, determinism, sizes');
process.exitCode = problems.length ? 1 : 0;
