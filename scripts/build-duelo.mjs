// Arma la página de pruebas del duelo con el motor y la pantalla reales del combate.
// Uso: node scripts/build-duelo.mjs <carpeta de salida>
// La salida no lleva la configuración de Firebase, ni imágenes o audio de terceros.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icon, sprite, SPRITES, GESTOS } from './duelo-arte.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, 'dist-duelo'));
if (OUT === ROOT) throw new Error('La salida no puede ser el repo.');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const write = (file, text) => { const to = path.join(OUT, file); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text); };

// Battle-viewer.html descomprime el combate y le aplica sus parches; aquí se corre lo mismo sin navegador.
async function viewer() {
  const code = [...read('Battle-viewer.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
  let html = '', failure = null;
  const doc = { open() {}, write(text) { html += text; }, close() {}, getElementById: () => null };
  const load = async url => ({ ok: true, text: async () => read(url.split('?')[0]) });
  new Function('window', 'document', 'fetch', 'location', 'console', 'CustomEvent', code)({ addEventListener() {}, parent: null }, doc, load,
    { origin: 'http://duelo', search: '?mode=local' }, { log() {}, warn() {}, error: (...row) => { failure = row; } }, class {});
  for (let i = 0; i < 300 && !html && !failure; i++) await new Promise(done => setTimeout(done, 20));
  if (failure || !html) throw failure?.[1] || new Error('El visor no se armó.');
  return html;
}

const files = JSON.parse(read('pruebas/duelo/archivos.json')), used = new Map();
const source = read('combat/source/combat-v073-live.html') + read('js/status-library.js');
const known = {};
for (const m of source.matchAll(/(\w+):\{name:'[^']*',type:'[^']*',mode:'[^']*',icon:'([^']+)'/g)) known[m[2]] = m[1];
for (const m of (source.match(/SIN_STYLE=\{.*/)?.[0] || '').matchAll(/(\w+):\{label:'\w+',color:'[^']+',url:'([^']+)'/g)) known[m[2]] = m[1];
const same = { hpHealingItem: 'hp', spHealingItem: 'sp', consumableItem: 'items', miscItem: 'items' };
for (const m of (source.match(/COMBAT_ICONS=\{.*/)?.[0] || '').matchAll(/(\w+):'([^']+)'/g)) known[m[2]] = same[m[1]] || m[1];
for (const m of source.matchAll(/\b(SLASH|PIERCE|BLUNT):'(https[^']+)'/g)) known[m[2]] = m[1].toLowerCase();
for (const m of source.matchAll(/(HEAD|TAIL)_SRC = "([^"]+)"/g)) known[m[2]] = `coin_${m[1].toLowerCase()}`;
for (const m of source.matchAll(/stagger-ui-image" src="([^"]+)"/g)) known[m[1]] = 'stagger';
// Los iconos van dentro de cada archivo; la página admite pocos archivos sueltos.
const inline = slug => `data:image/svg+xml,${encodeURIComponent(icon(slug)).replace(/[()']/g, c => `%${c.charCodeAt(0).toString(16)}`)}`;
const REMOTE = /https:\/\/(?:imgur\.com|i\.imgur\.com|limbuscompany\.wiki\.gg)\/[^"'`)\s<>\\]+/g;
const local = text => text.replace(REMOTE, url => { const slug = known[url] || 'otro'; used.set(slug, true); return inline(slug); }).replace(/\?v=[A-Za-z0-9._-]+/g, '')
  .replace(/\{[^{}]*apiKey\s*:[^{}]*\}/g, '{}');

let html = await viewer();
html = html.replace(/<script src="https:\/\/www\.gstatic\.com\/firebasejs[^"]*"><\/script>/g, '')
  .replace(/@import url\('https:\/\/fonts\.cdnfonts\.com[^']*'\);?/g, '')
  .replace(/<(script|link)[^>]+(?:luminous-audio-director|audio-cloud-library|combat-firebase-config)[^>]*>(<\/script>)?/g, '')
  .replace('<head>', '<head>\n<script src="conexion.js"></script>');
if (!html.includes('conexion.js')) html = html.replace(/<!doctype html>/i, '$&\n<script src="conexion.js"></script>');
write('visor.html', local(html));
for (const file of files) write(file, /\.(js|css)$/.test(file) ? local(read(file)) : read(file));
for (const [name, look] of Object.entries(SPRITES)) {
  write(`arte/${name}.svg`, sprite(look));
  for (const pose of GESTOS) write(`arte/${name}-${pose}.svg`, sprite(look, pose));
}
for (const file of ['index.html', 'servidor.js', 'datos.js', 'conexion.js', 'piloto.js', 'mesa.js']) write(file, read(`pruebas/duelo/${file}`));

const all = fs.readdirSync(OUT, { recursive: true, withFileTypes: true }).filter(row => row.isFile()).map(row => path.join(row.parentPath, row.name));
const bad = all.filter(file => /AIzaSy|limbuscompany\.wiki|imgur\.com|firebaseio\.com/.test(fs.readFileSync(file, 'utf8')));
console.log(JSON.stringify({ archivos: all.length, KB: Math.round(all.reduce((sum, file) => sum + fs.statSync(file).size, 0) / 1024), iconos: used.size, conEnlacesExternos: bad.map(file => path.relative(OUT, file)) }));
