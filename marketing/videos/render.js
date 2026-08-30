#!/usr/bin/env node
/**
 * Deutsch Exam — Video renderer
 * ------------------------------------------------------------------
 * Rend une vidéo (MP4 H.264) à partir d'un épisode HTML animé par le
 * moteur `engine/timeline.js`. Puppeteer capture chaque frame en PNG,
 * puis ffmpeg les assemble.
 *
 * Usage :
 *   node render.js <episode-slug> [options]
 *
 * Ex :
 *   node render.js 01-hors-sujet                        # rendu MP4 complet
 *   node render.js 01-hors-sujet --preview              # aperçu navigateur
 *   node render.js 01-hors-sujet --frame 4500           # 1 frame à 4.5s
 *   node render.js 01-hors-sujet --test-frames          # 8 frames clés
 *   node render.js 01-hors-sujet --test-frames --tiktok # frames + overlay TikTok
 *
 * Options :
 *   --fps <n>         override fps (defaut : celui de la timeline JS)
 *   --duration <ms>   override duration (defaut : celui de la timeline)
 *   --keep-frames     ne supprime pas le dossier frames apres export
 *   --preview         lance juste un serveur pour visualiser dans le navigateur
 *   --frame <ms>      capture UNE frame au temps ms → out/frames-test/frame-{ms}.png
 *   --frames <csv>    capture plusieurs frames, ex : --frames 0,4200,7500,11500
 *   --test-frames     capture 8 frames automatiques (une par transition de scène)
 *   --tiktok          ajoute l'overlay UI TikTok (barre droite + caption bas)
 *   --debug           ajoute l'overlay safe-zone (utile pour valider le layout)
 *
 * Sortie : episodes/<slug>/out/<slug>-muet.mp4  (rendu complet)
 *          episodes/<slug>/out/frames-test/*.png  (frames de test)
 * ------------------------------------------------------------------ */

'use strict';

const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const http = require('http');

// Puppeteer optionnel : on l'importe seulement quand on rend.
let puppeteer = null;

// ----------------------------- CLI -----------------------------

const args = process.argv.slice(2);
if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
  console.log(`
Deutsch Exam — Video renderer

Usage :
  node render.js <episode-slug> [options]

Modes principaux :
  --preview          serveur HTTP local, animation joue en boucle
  --frame <ms>       capture 1 frame PNG au temps ms
  --frames <csv>     capture N frames PNG (ex : --frames 0,4200,7500)
  --test-frames      capture 8 frames automatiques aux transitions cles
  (par defaut)       rendu MP4 complet

Options :
  --fps <n>          override fps (defaut : celui de la timeline JS)
  --duration <ms>    override duration
  --keep-frames      conserve le dossier frames apres export
  --tiktok           ajoute l'overlay UI TikTok (test de safe-zone)
  --debug            ajoute l'overlay safe-zone (rectangle magenta)

Exemples :
  node render.js 01-hors-sujet
  node render.js 01-hors-sujet --preview
  node render.js 01-hors-sujet --frame 1500 --tiktok
  node render.js 01-hors-sujet --test-frames --tiktok
`);
  process.exit(0);
}

const slug = args[0];
const opts = {
  fps: null,
  duration: null,
  keepFrames: false,
  preview: false,
  frame: null,          // number (ms)
  frames: null,         // array<number>
  testFrames: false,
  tiktok: false,
  debug: false,
};
for (let i = 1; i < args.length; i++) {
  const a = args[i];
  if (a === '--fps')            opts.fps = Number(args[++i]);
  else if (a === '--duration')  opts.duration = Number(args[++i]);
  else if (a === '--keep-frames') opts.keepFrames = true;
  else if (a === '--preview')   opts.preview = true;
  else if (a === '--frame')     opts.frame = Number(args[++i]);
  else if (a === '--frames')    opts.frames = args[++i].split(',').map(x => Number(x.trim()));
  else if (a === '--test-frames') opts.testFrames = true;
  else if (a === '--tiktok')    opts.tiktok = true;
  else if (a === '--debug')     opts.debug = true;
}

// Construit la query string pour les overlays
function overlayQuery() {
  const p = [];
  if (opts.debug) p.push('debug=1');
  if (opts.tiktok) p.push('tiktok=1');
  return p.length ? '?' + p.join('&') : '';
}

// ----------------------------- Paths -----------------------------

const ROOT = __dirname;
const EPISODE_DIR = path.join(ROOT, 'episodes', slug);
const INDEX_PATH = path.join(EPISODE_DIR, 'index.html');
const OUT_DIR = path.join(EPISODE_DIR, 'out');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const MP4_PATH = path.join(OUT_DIR, `${slug}-muet.mp4`);

if (!fs.existsSync(INDEX_PATH)) {
  console.error(`ERREUR : introuvable ${INDEX_PATH}`);
  console.error(`Verifie que l'episode existe : episodes/${slug}/index.html`);
  process.exit(1);
}

// ----------------------------- HTTP server -----------------------------
//
// Puppeteer file:// gere mal les modules et les fonts locales. On sert donc
// le dossier videos/ via un petit serveur HTTP local.

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

function startServer(rootDir, port = 4123) {
  return new Promise((resolve, reject) => {
    // On sert aussi le parent /docs/marketing/ pour resoudre ../../../assets/*
    const marketingRoot = path.resolve(rootDir, '..');
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url, `http://localhost:${port}`);
        let rel = decodeURIComponent(u.pathname);
        // Mount /videos/... sur rootDir, /assets/... sur marketingRoot/assets
        let filePath;
        if (rel.startsWith('/videos/')) {
          filePath = path.join(rootDir, rel.replace('/videos/', ''));
        } else if (rel.startsWith('/assets/')) {
          filePath = path.join(marketingRoot, rel);
        } else {
          // fallback : sert depuis marketingRoot
          filePath = path.join(marketingRoot, rel);
        }

        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('404 Not Found : ' + filePath);
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 ' + err.message);
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ server, port }));
  });
}

// ----------------------------- Preview mode -----------------------------

async function preview() {
  const { port } = await startServer(ROOT, 4123);
  const q = overlayQuery();
  const url = `http://127.0.0.1:${port}/videos/episodes/${slug}/index.html${q}`;
  console.log(`\nPreview servi sur : ${url}`);
  console.log(`Ouvre cette URL dans un navigateur (Chrome recommande).`);
  console.log(``);
  console.log(`Autres URLs utiles :`);
  console.log(`  Safe zone :   http://127.0.0.1:${port}/videos/episodes/${slug}/index.html?debug=1`);
  console.log(`  Overlay TikTok : http://127.0.0.1:${port}/videos/episodes/${slug}/index.html?tiktok=1`);
  console.log(`  Les deux :    http://127.0.0.1:${port}/videos/episodes/${slug}/index.html?both=1`);
  console.log(`\nCtrl+C pour arreter.\n`);
  // le process reste bloque tant qu'on ne stoppe pas
}

// -------------- Frame(s) test capture --------------
async function captureFrames(timesMs) {
  try { puppeteer = require('puppeteer'); }
  catch { console.error(`\nERREUR : puppeteer manquant. Lance :  npm install\n`); process.exit(1); }

  const outDir = path.join(OUT_DIR, 'frames-test');
  fs.mkdirSync(outDir, { recursive: true });

  const { server, port } = await startServer(ROOT, 4123);
  const q = overlayQuery();
  const url = `http://127.0.0.1:${port}/videos/episodes/${slug}/index.html${q}`;
  console.log(`URL : ${url}`);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-web-security',
      '--font-render-hinting=none',
      '--disable-font-subpixel-positioning',
      '--allow-file-access-from-files',
    ],
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => {
      document.documentElement.classList.add('capture');
    });
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 45000 });
    await page.waitForFunction(() => window.__engine && window.__engine.ready === true, { timeout: 30000 });
    // Attendre le rendu des icones Iconify (web components async)
    await page.waitForFunction(() => {
      const icons = document.querySelectorAll('iconify-icon');
      if (icons.length === 0) return true;
      // Chaque iconify-icon devient un noeud shadowRoot avec un SVG une fois chargee
      return Array.from(icons).every((el) => el.shadowRoot && el.shadowRoot.querySelector('svg'));
    }, { timeout: 20000 }).catch(() => {
      console.warn('  [warn] certaines icones Iconify non chargees dans le delai (continuons)');
    });
    // CRITIQUE : stopper tout autoplay avant les seek (sinon un rAF loop
    // interne appelle seek(t) en boucle et ecrase nos captures)
    await page.evaluate(() => { if (window.__engine.pause) window.__engine.pause(); });

    const meta = await page.evaluate(() => ({ fps: window.__engine.fps, duration: window.__engine.duration }));
    console.log(`Timeline : fps=${meta.fps}, duration=${meta.duration}ms\n`);

    for (const ms of timesMs) {
      const t = Math.max(0, Math.min(meta.duration, ms));
      await page.evaluate((m) => {
        window.__engine.seek(m);
        // Force reflow + 2 rAF + microtask flush pour garantir peinture Chromium
        void document.body.offsetHeight;
        return new Promise((res) => {
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 20)));
        });
      }, t);
      const outPath = path.join(outDir, `frame-${String(t).padStart(6, '0')}ms.png`);
      await page.screenshot({
        path: outPath,
        clip: { x: 0, y: 0, width: 1080, height: 1920 },
        omitBackground: false,
        type: 'png',
      });
      console.log(`  -> ${outPath}`);
    }
    console.log(`\nFrames de test dans : ${outDir}`);
  } finally {
    await browser.close();
    server.close();
  }
}

// Frames automatiques : capture SEULEMENT des etats stables (post-anim), pour un vrai QC visuel.
// Chaque timecode est choisi apres la fin des animations d'entree de son element cle.
const TEST_FRAMES_DEFAULT = [
  3900,   // S1 verdict pop complet + impact ring
  6500,   // S2 3 highlights swept, avant strike
  8000,   // S2 strike progressif termine, avant stamp
  10800,  // S2 stamp HORS SUJET + conclusion visible
  14300,  // S3 3 items visibles + counter
  18100,  // S4 item 1 slide + check green
  21500,  // S4 3 items checked green
  26500,  // S5 CTA visible + pulse
];

// ----------------------------- Render mode -----------------------------

async function render() {
  // Import lazy de puppeteer
  try {
    puppeteer = require('puppeteer');
  } catch (e) {
    console.error(`\nERREUR : puppeteer n'est pas installe.`);
    console.error(`Lance :   npm install\n`);
    process.exit(1);
  }

  // Verifie ffmpeg
  const ffmpegCheck = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (ffmpegCheck.status !== 0) {
    console.error(`\nERREUR : ffmpeg introuvable dans le PATH.`);
    console.error(`Installe-le :`);
    console.error(`  Windows : winget install --id Gyan.FFmpeg`);
    console.error(`  macOS   : brew install ffmpeg`);
    console.error(`  Linux   : sudo apt install ffmpeg\n`);
    process.exit(1);
  }
  console.log(`ffmpeg OK.`);

  // Prepare dossiers
  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (fs.existsSync(FRAMES_DIR)) fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });

  // Lance serveur HTTP local
  const { server, port } = await startServer(ROOT, 4123);
  const q = overlayQuery();
  const url = `http://127.0.0.1:${port}/videos/episodes/${slug}/index.html${q}`;
  console.log(`Serveur local : ${url}`);

  // Lance Chromium via Puppeteer
  console.log(`Lancement Chromium headless...`);
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-web-security',
      '--font-render-hinting=none',
      '--disable-font-subpixel-positioning',
      '--allow-file-access-from-files',
    ],
    defaultViewport: {
      width: 1080,
      height: 1920,
      deviceScaleFactor: 1,
    },
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    // Ajoute la classe .capture avant chargement
    await page.evaluateOnNewDocument(() => {
      document.documentElement.classList.add('capture');
    });

    await page.goto(url, { waitUntil: 'load', timeout: 30000 });

    // Attend que le moteur soit pret
    console.log(`Attente __engine.ready ...`);
    await page.waitForFunction(() => window.__engine && window.__engine.ready === true, { timeout: 30000 });
    // CRITIQUE : stopper tout autoplay avant les seek (sinon un rAF loop interne
    // appelle seek(t) en boucle et ecrase nos captures a chaque frame)
    await page.evaluate(() => { if (window.__engine.pause) window.__engine.pause(); });

    // Recupere fps et duree depuis la page
    const meta = await page.evaluate(() => ({
      fps: window.__engine.fps,
      duration: window.__engine.duration,
    }));

    const fps = opts.fps || meta.fps;
    const duration = opts.duration || meta.duration;
    const totalFrames = Math.round((duration / 1000) * fps);
    console.log(`\nMeta timeline : fps=${meta.fps}, duration=${meta.duration}ms`);
    console.log(`Rendu : fps=${fps}, duration=${duration}ms, frames=${totalFrames}\n`);

    // Capture frame par frame
    const startWall = Date.now();
    for (let i = 0; i < totalFrames; i++) {
      const t = Math.round((i / fps) * 1000);
      await page.evaluate((ms) => window.__engine.seek(ms), t);
      // laisse un microtick pour les animations dependant de raf
      // (notre engine est deterministe donc pas necessaire, mais safety)
      // await page.waitForTimeout(0);
      const framePath = path.join(FRAMES_DIR, `frame-${String(i).padStart(6, '0')}.png`);
      await page.screenshot({
        path: framePath,
        clip: { x: 0, y: 0, width: 1080, height: 1920 },
        omitBackground: false,
        type: 'png',
      });
      if (i % 15 === 0 || i === totalFrames - 1) {
        const pct = ((i + 1) / totalFrames * 100).toFixed(1);
        const eta = i > 0 ? ((Date.now() - startWall) / (i + 1) * (totalFrames - i - 1) / 1000).toFixed(0) : '?';
        process.stdout.write(`  frame ${i + 1}/${totalFrames}  (${pct}%)  ETA ${eta}s\r`);
      }
    }
    process.stdout.write(`\n`);
    console.log(`Capture terminee en ${((Date.now() - startWall) / 1000).toFixed(1)}s.`);

    // ffmpeg assemble
    console.log(`\nAssemblage MP4 (H.264, yuv420p, ${fps} fps)...`);
    const ffmpegArgs = [
      '-y',
      '-framerate', String(fps),
      '-i', path.join(FRAMES_DIR, 'frame-%06d.png'),
      '-c:v', 'libx264',
      '-preset', 'slow',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-r', String(fps),
      MP4_PATH,
    ];
    await runFfmpeg(ffmpegArgs);
    console.log(`\nMP4 genere : ${MP4_PATH}`);
    const size = fs.statSync(MP4_PATH).size;
    console.log(`Taille : ${(size / 1024 / 1024).toFixed(2)} MB`);

    if (!opts.keepFrames) {
      console.log(`Nettoyage des frames...`);
      fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
    } else {
      console.log(`Frames conservees dans : ${FRAMES_DIR}`);
    }

  } finally {
    await browser.close();
    server.close();
  }
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
      // ffmpeg log tout sur stderr, on affiche seulement les lignes utiles
      const line = d.toString().trim().split('\n').pop();
      if (line && (line.startsWith('frame=') || line.startsWith('video:'))) {
        process.stdout.write(`  ${line}\r`);
      }
    });
    proc.on('error', reject);
    proc.on('exit', (code) => {
      if (code === 0) resolve();
      else {
        console.error(`\nffmpeg exit ${code}\n${stderr}`);
        reject(new Error(`ffmpeg exit ${code}`));
      }
    });
  });
}

// ----------------------------- Main -----------------------------

(async () => {
  try {
    if (opts.preview) {
      await preview();
    } else if (opts.testFrames) {
      await captureFrames(TEST_FRAMES_DEFAULT);
    } else if (opts.frames) {
      await captureFrames(opts.frames);
    } else if (opts.frame !== null) {
      await captureFrames([opts.frame]);
    } else {
      await render();
    }
  } catch (err) {
    console.error(`\nERREUR : ${err.message}`);
    console.error(err.stack);
    process.exit(1);
  }
})();
