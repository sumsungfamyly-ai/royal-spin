import {BBS} from '../lib/shapes51.js';
// Сборка интерфейса.
//   src/base/app.base.js, app.base.css  — основа приложения (готовая сборка версий до v36, исходники старых слоёв утеряны, поэтому она хранится как есть)
//   src/js/v40.js, src/css/v40.css      — новый слой (Апгрейдер, Онлайн-арена, загрузка); дальше правь его или добавляй свои слои в списки JS_LAYERS / CSS_LAYERS
//   src/index.html                      — шаблон страницы
// Результат: public/app.js, public/app.css, public/index.html, lib/version.js
// Запуск: npm install --no-save esbuild && npm run build:assets
// v45: js/v45lib.js (графика игр: карты, кубики, слоты, рулетка, колесо, плинко, монета, курица), js/v45.js (одиночные Блэкджек, Хай-Лоу, Кости, исправление слотов), css/v45.css
// v44: слой js/v44.js (слоты, карты Дурака, выбор режима) и css/v44.css; дуэли по очереди с ботом в js/v43pv.js и lib/pv.js
// v43: слои js/v43*.js (вызовы, дуэли пополам, шахматы, револьвер, монетка, рефералка, фокус) и css/v43.css
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let esbuild;
try { esbuild = require('esbuild'); } catch { try { esbuild = require('/opt/npm-tools/node_modules/esbuild'); } catch { esbuild = require('/opt/amazon/genesis1p-tools/nodejs/lib/node_modules/tsx/node_modules/esbuild'); } }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(root, 'src'), PUB = path.join(root, 'public');
const JS_LAYERS = ['js/club.js','js/v40.js', 'js/v41.js','js/chess42.js','js/v42.js','js/v43.js','js/v45lib.js','js/v43pv.js','js/coin50.js','js/v43games.js','js/v43chess.js','js/v43ui.js','js/v44.js','js/v45.js','js/v46.js','js/mines51.js','js/actor49.js','js/die49.js'], CSS_LAYERS = ['css/v40.css', 'css/v41.css','css/v42.css','css/v43.css','css/v44.css','css/v45.css','css/v46.css','css/v48.css','css/v49.css','css/v50.css','css/v51.css','css/club.css'];
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const h8 = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);

const cssOut = rd('base/app.base.css') + '\n' + esbuild.transformSync(CSS_LAYERS.map(rd).join('\n'), { loader: 'css', minify: true, target: ['chrome87', 'safari14'], legalComments: 'none' }).code;
const layers = esbuild.transformSync(JS_LAYERS.map(rd).join('\n;\n'), { minify: true, target: 'es2020', legalComments: 'none' }).code;

// Версия серверной части: хеш api/*.js и lib/*.js (кроме lib/version.js). Сервер отдаёт её в каждом ответе,
// приложение знает, какую версию ждёт: так видно, если файлы загружены в репозиторий не все.
const backend = [...fs.readdirSync(path.join(root, 'api')).map(f => 'api/' + f), ...fs.readdirSync(path.join(root, 'lib')).filter(f => f !== 'version.js').map(f => 'lib/' + f)].sort();
const apiBuild = h8(backend.map(f => f + '\n' + fs.readFileSync(path.join(root, f), 'utf8')).join('\n'));
const {royalSpin:{release}}=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const verFile = path.join(root, 'lib/version.js'), verSrc = `// Создаётся скриптом scripts/build.mjs, руками не править\nexport const RELEASE = '${release}';\nexport const BUILD = '${apiBuild}';\n`;
if (!fs.existsSync(verFile) || fs.readFileSync(verFile, 'utf8') !== verSrc) fs.writeFileSync(verFile, verSrc);

const solo48 = esbuild.buildSync({entryPoints:[path.join(SRC,'js/v48.mjs')], bundle:true, write:false,format:'iife',target:'es2020',minify:true}).outputFiles[0].text;
const jsFinal = `window.__RELEASE="${release}";window.__EXPECT="${apiBuild}";window.__blocks51=${JSON.stringify(BBS)};` + rd('base/app.base.js') + '\n;' + layers + '\n;' + solo48 + '\n;' + esbuild.transformSync(rd('js/guide49.js'),{minify:true,target:'es2020'}).code;
for (const f of fs.readdirSync(PUB)) if (/^app\.[0-9a-f]{8}\.(css|js)$/.test(f)) fs.unlinkSync(path.join(PUB, f));   // старые копии с хешем в имени
fs.writeFileSync(path.join(PUB, 'app.css'), cssOut); fs.writeFileSync(path.join(PUB, 'app.js'), jsFinal);
const html = rd('index.html').replaceAll('{{RELEASE}}',release).replace('{{CSS_V}}', h8(cssOut)).replace('{{JS_V}}', h8(jsFinal));
fs.writeFileSync(path.join(PUB, 'index.html'), html);
const size = s => `${(Buffer.byteLength(s) / 1024).toFixed(1)} КБ (gzip ${(zlib.gzipSync(s).length / 1024).toFixed(1)}, brotli ${(zlib.brotliCompressSync(s).length / 1024).toFixed(1)})`;
console.log(`css -> app.css?v=${h8(cssOut)}  ${size(cssOut)}\njs  -> app.js?v=${h8(jsFinal)}  ${size(jsFinal)}\nindex.html: ${size(html)}\nсерверная сборка: ${apiBuild}`);
