/* ==========================================================================
   Deutsch Exam — Timeline engine (déterministe, seekable)
   --------------------------------------------------------------------------
   API :
     const tl = new Timeline({ durationMs, fps: 30 });
     tl.add({ from, to, target, prop, from: value, to: value, ease });
     tl.seek(timeMs);                       // met à jour tous les tracks
     tl.play();  tl.pause();                // preview seulement
     window.__engine = { seek, duration, fps, ready }
   --------------------------------------------------------------------------
   Interpolations supportées :
     - number  (opacity, translate, scale, rotate, filter numeric)
     - color   (hex → hex)
     - string  ('12px' → '48px' — unité conservée)

   L'export MP4 (via puppeteer) appelle seek(frameIndex / fps * 1000).
   ========================================================================== */

(function () {
  'use strict';

  // ---------- Easing helpers ----------
  const EASES = {
    linear: t => t,
    easeOut: t => 1 - Math.pow(1 - t, 3),
    easeIn: t => t * t * t,
    easeInOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    bounceOut: t => {
      // approximation de cubic-bezier(0.175, 0.885, 0.32, 1.275)
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    standard: t => 1 - Math.pow(1 - t, 3), // ease-out cubic
  };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // ---------- Interpolators ----------
  function lerp(a, b, t) { return a + (b - a) * t; }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3
      ? h.split('').map(c => c + c).join('')
      : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const to2 = n => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
    return '#' + to2(r) + to2(g) + to2(b);
  }
  function lerpColor(a, b, t) {
    const [r1, g1, b1] = hexToRgb(a);
    const [r2, g2, b2] = hexToRgb(b);
    return rgbToHex(lerp(r1, r2, t), lerp(g1, g2, t), lerp(b1, b2, t));
  }

  function interp(from, to, t, type) {
    if (type === 'color') return lerpColor(from, to, t);
    if (type === 'number') return lerp(from, to, t);
    if (type === 'unit') {
      // 'from' et 'to' sont des chaînes avec même unité, ex "12px"
      const m1 = String(from).match(/^(-?[\d.]+)(.*)$/);
      const m2 = String(to).match(/^(-?[\d.]+)(.*)$/);
      const v = lerp(parseFloat(m1[1]), parseFloat(m2[1]), t);
      return v.toFixed(3) + (m1[2] || '');
    }
    return t < 0.5 ? from : to;
  }

  // ---------- Track ----------
  // { from, to, target (Element|selector), apply(el, value), fromVal, toVal, type, ease }
  class Track {
    constructor(opts) {
      this.startMs = opts.from;
      this.endMs = opts.to;
      this.target = typeof opts.target === 'string'
        ? document.querySelectorAll(opts.target)
        : (opts.target.length !== undefined ? opts.target : [opts.target]);
      this.apply = opts.apply;
      this.fromVal = opts.fromVal;
      this.toVal = opts.toVal;
      this.type = opts.type || 'number';
      this.ease = EASES[opts.ease] || EASES.standard;
      this.hold = opts.hold || 'end'; // 'end' | 'start' | 'none'
    }

    update(nowMs) {
      const dur = this.endMs - this.startMs;
      let t;
      if (nowMs < this.startMs) {
        if (this.hold === 'start') t = 0;
        else return; // pas encore actif
      } else if (nowMs > this.endMs) {
        if (this.hold === 'end') t = 1;
        else if (this.hold === 'none') return;
        else t = 1;
      } else {
        t = dur > 0 ? (nowMs - this.startMs) / dur : 1;
      }
      const eased = this.ease(clamp(t, 0, 1));
      const value = interp(this.fromVal, this.toVal, eased, this.type);
      for (const el of this.target) {
        // Signature : (el, value, eased, t, nowMs)
        // nowMs permet aux tracks ambient/wave de calculer sin/cos du temps
        this.apply(el, value, eased, t, nowMs);
      }
    }
  }

  // ---------- Timeline ----------
  class Timeline {
    constructor({ durationMs, fps = 30 }) {
      this.duration = durationMs;
      this.fps = fps;
      this.tracks = [];
      this._raf = null;
      this._playingSince = null;
      this._playingFromMs = 0;
      this.currentMs = 0;
    }

    add(opts) { this.tracks.push(new Track(opts)); return this; }

    // Raccourci : anime une propriété CSS (transform partiel via var applyFn)
    tween(fromMs, durMs, target, applyFn, fromVal, toVal, type, ease, hold) {
      return this.add({
        from: fromMs, to: fromMs + durMs, target, apply: applyFn,
        fromVal, toVal, type: type || 'number',
        ease: ease || 'standard',
        hold: hold || 'end',
      });
    }

    seek(ms) {
      this.currentMs = clamp(ms, 0, this.duration);
      // Reset tous les éléments à leur état initial (pour tracks non encore actifs)
      // Nous relancons toutes les tracks dans l'ordre pour que les tracks tardifs écrasent les précédents
      for (const tr of this.tracks) tr.update(this.currentMs);
    }

    play() {
      const start = performance.now() - this._playingFromMs;
      const step = (now) => {
        const t = now - start;
        if (t >= this.duration) {
          this.seek(this.duration);
          this._raf = null;
          return;
        }
        this.seek(t);
        this._raf = requestAnimationFrame(step);
      };
      this._raf = requestAnimationFrame(step);
    }

    pause() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = null;
      this._playingFromMs = this.currentMs;
    }
  }

  // ---------- Apply helpers (setters courants) ----------
  const Apply = {
    opacity: (el, v) => { el.style.opacity = v; },
    // Translations/scale : compose sur transform (on garde uniquement notre transform, pas de mix)
    ty: (el, v) => { el.__ty = v; commitTransform(el); },
    tx: (el, v) => { el.__tx = v; commitTransform(el); },
    scale: (el, v) => { el.__sc = v; commitTransform(el); },
    rotate: (el, v) => { el.__rot = v; commitTransform(el); },
    // Style direct
    css: (prop) => (el, v) => { el.style[prop] = v; },
    // Attribut / classe
    class: (name, on) => (el) => {
      if (on) el.classList.add(name); else el.classList.remove(name);
    },
    // Width en px (barres)
    width: (el, v) => { el.style.width = v; },
    // Slice de texte (typing effect)
    text: (fullText) => (el, v) => {
      const chars = Math.round(v);
      el.textContent = fullText.slice(0, chars);
    },
  };

  function commitTransform(el) {
    const tx = el.__tx || 0;
    const ty = el.__ty || 0;
    const sc = el.__sc == null ? 1 : el.__sc;
    const rot = el.__rot || 0;
    el.style.transform =
      `translate3d(${tx}px, ${ty}px, 0) scale(${sc}) rotate(${rot}deg)`;
  }

  // ---------- Utilitaires DOM ----------
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

  // Prépare un élément pour animation (init opacity/transform à leur valeur "avant")
  function prep(sel, opts) {
    const els = $$(sel);
    for (const el of els) {
      el.classList.add('will-anim');
      if (opts && 'opacity' in opts) el.style.opacity = opts.opacity;
      if (opts && ('tx' in opts || 'ty' in opts || 'scale' in opts || 'rotate' in opts)) {
        el.__tx = opts.tx || 0;
        el.__ty = opts.ty || 0;
        el.__sc = opts.scale == null ? 1 : opts.scale;
        el.__rot = opts.rotate || 0;
        commitTransform(el);
      }
    }
    return els;
  }

  // ==========================================================================
  // Helpers motion pro (v2) — typewriter, sparkles, confetti, meters, etc.
  // Chacun retourne des tracks a ajouter a une Timeline.
  // ==========================================================================

  // Typewriter : remplit le texte char par char de startMs a startMs+dur
  function makeTypewriter(tl, sel, text, startMs, msPerChar = 45) {
    const dur = text.length * msPerChar;
    tl.add({
      from: startMs, to: startMs + dur, target: sel,
      apply: (el, v) => {
        const chars = Math.max(0, Math.min(text.length, Math.floor(v * text.length + 0.001)));
        el.textContent = text.slice(0, chars);
      },
      fromVal: 0, toVal: 1, type: 'number', hold: 'end',
    });
    // Etat initial : vide
    tl.add({
      from: 0, to: startMs - 1, target: sel,
      apply: (el) => { el.textContent = ''; },
      fromVal: 0, toVal: 0, type: 'number', hold: 'none',
    });
    return dur;
  }

  // Count up numerique : from -> to
  function makeCountUp(tl, sel, from, to, startMs, dur = 800, suffix = '') {
    tl.add({
      from: startMs, to: startMs + dur, target: sel,
      apply: (el, v, eased) => {
        const val = Math.round(from + (to - from) * eased);
        el.textContent = val + suffix;
      },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'end',
    });
    // Init : val initial
    tl.add({
      from: 0, to: startMs - 1, target: sel,
      apply: (el) => { el.textContent = from + suffix; },
      fromVal: 0, toVal: 0, type: 'number', hold: 'none',
    });
  }

  // Meter bar : width 0% -> targetPct
  function makeMeterFill(tl, sel, targetPct, startMs, dur = 800) {
    tl.add({
      from: startMs, to: startMs + dur, target: sel,
      apply: (el, v, eased) => {
        el.style.width = (eased * targetPct).toFixed(1) + '%';
      },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'end',
    });
    tl.add({
      from: 0, to: startMs - 1, target: sel,
      apply: (el) => { el.style.width = '0%'; },
      fromVal: 0, toVal: 0, type: 'number', hold: 'none',
    });
  }

  // Cursor blink (typewriter) : ajoute pseudo blink via class toggle
  function makeCursorBlink(tl, sel, startMs, endMs, blinkMs = 500) {
    tl.add({
      from: startMs, to: endMs, target: sel,
      apply: (el, _v, _e, _t, nowMs) => {
        const phase = Math.floor((nowMs - startMs) / blinkMs) % 2;
        el.style.setProperty('--cursor-opacity', phase ? '0' : '1');
      },
      fromVal: 0, toVal: 1, type: 'number', hold: 'end',
    });
  }

  // Sparkle burst : injecte N spans .sparkle dans un container et anime
  // container doit avoir position: relative
  function makeSparkleBurst(tl, containerSel, startMs, count = 5, dur = 700, radius = 80) {
    // On genere les particules au ready via un track d'init
    tl.add({
      from: 0, to: 1, target: containerSel,
      apply: (el) => {
        if (el.dataset.sparklesInit) return;
        el.dataset.sparklesInit = '1';
        for (let i = 0; i < count; i++) {
          const s = document.createElement('span');
          s.className = 'sparkle';
          s.dataset.idx = i;
          s.style.position = 'absolute';
          s.style.top = '50%';
          s.style.left = '50%';
          s.style.width = '18px';
          s.style.height = '18px';
          s.style.background = 'var(--c-primary)';
          s.style.borderRadius = '50%';
          s.style.pointerEvents = 'none';
          s.style.opacity = '0';
          s.style.zIndex = '10';
          el.appendChild(s);
        }
      },
      fromVal: 0, toVal: 0, type: 'number', hold: 'end',
    });
    // Anime chaque particule
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      tl.add({
        from: startMs, to: startMs + dur, target: `${containerSel} .sparkle[data-idx="${i}"]`,
        apply: (el, v, eased) => {
          const opacity = v < 0.4 ? v * 2.5 : (1 - v) * 1.67;
          const scale = 0.3 + eased * 1.2;
          const x = eased * dx;
          const y = eased * dy;
          el.style.opacity = Math.max(0, Math.min(1, opacity));
          el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
        },
        fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'end',
      });
      // Reset apres
      tl.add({
        from: startMs + dur, to: startMs + dur + 1, target: `${containerSel} .sparkle[data-idx="${i}"]`,
        apply: (el) => { el.style.opacity = '0'; },
        fromVal: 0, toVal: 0, type: 'number', hold: 'end',
      });
    }
  }

  // Confetti rain : injecte N particules physiques (gravite + rotation)
  function makeConfettiRain(tl, containerSel, startMs, count = 25, dur = 4000) {
    const colors = ['#FFCC00', '#FF4B4B', '#58CC02', '#1CB0F6', '#FFFFFF'];
    // Init : cree les particules
    tl.add({
      from: 0, to: 1, target: containerSel,
      apply: (el) => {
        if (el.dataset.confettiInit) return;
        el.dataset.confettiInit = '1';
        for (let i = 0; i < count; i++) {
          const c = document.createElement('span');
          c.className = 'confetti-particle';
          c.dataset.idx = i;
          c.style.position = 'absolute';
          c.style.top = '-40px';
          c.style.width = (10 + Math.random() * 8) + 'px';
          c.style.height = (14 + Math.random() * 6) + 'px';
          c.style.background = colors[i % colors.length];
          c.style.borderRadius = i % 3 === 0 ? '50%' : '2px';
          c.style.pointerEvents = 'none';
          c.style.opacity = '0';
          c.style.zIndex = '10';
          c.style.left = (Math.random() * 100) + '%';
          c._delay = Math.random() * dur * 0.3; // stagger apparition
          c._speedY = 400 + Math.random() * 400; // px/s
          c._speedX = (Math.random() - 0.5) * 100; // px/s horizontal
          c._spin = (Math.random() - 0.5) * 720; // deg/s
          el.appendChild(c);
        }
      },
      fromVal: 0, toVal: 0, type: 'number', hold: 'end',
    });
    // Anime toutes ensemble via un seul track
    tl.add({
      from: startMs, to: startMs + dur, target: containerSel,
      apply: (el, _v, _e, _t, nowMs) => {
        const t = (nowMs - startMs) / 1000; // sec depuis debut
        const particles = el.querySelectorAll('.confetti-particle');
        particles.forEach((p) => {
          const localT = t - (p._delay / 1000);
          if (localT < 0) { p.style.opacity = '0'; return; }
          const y = 0.5 * 800 * localT * localT + p._speedY * localT * 0.3; // gravite
          const x = p._speedX * localT;
          const rot = p._spin * localT;
          const opacity = Math.max(0, Math.min(1, localT * 4 - (localT > 3 ? (localT - 3) * 0.5 : 0)));
          p.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
          p.style.opacity = opacity;
        });
      },
      fromVal: 0, toVal: 1, type: 'number', hold: 'end',
    });
  }

  // Emphasize : bump un mot (scale up brief) au moment donne
  function makeEmphasize(tl, sel, atMs, scale = 1.15, dur = 400) {
    tl.add({
      from: atMs, to: atMs + dur / 2, target: sel,
      apply: (el, v) => { el.style.transform = `scale(${1 + (scale - 1) * v})`; el.style.display = 'inline-block'; },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'none',
    });
    tl.add({
      from: atMs + dur / 2, to: atMs + dur, target: sel,
      apply: (el, v) => { el.style.transform = `scale(${scale - (scale - 1) * v})`; },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'end',
    });
  }

  // Wipe transition : bande couleur qui balaye horizontal
  // container plein ecran, on genere une bande via style dynamique
  function makeWipe(tl, sel, startMs, dur = 500, color = '#FFCC00', direction = 'right') {
    tl.add({
      from: 0, to: 1, target: sel,
      apply: (el) => {
        if (el.dataset.wipeInit) return;
        el.dataset.wipeInit = '1';
        el.style.position = 'absolute';
        el.style.inset = '0';
        el.style.pointerEvents = 'none';
        el.style.background = color;
        el.style.zIndex = '99';
        el.style.transformOrigin = direction === 'right' ? 'left center' : 'right center';
        el.style.transform = 'scaleX(0)';
      },
      fromVal: 0, toVal: 0, type: 'number', hold: 'end',
    });
    // Phase 1 : scale X 0 -> 1
    tl.add({
      from: startMs, to: startMs + dur / 2, target: sel,
      apply: (el, v, eased) => {
        el.style.transformOrigin = direction === 'right' ? 'left center' : 'right center';
        el.style.transform = `scaleX(${eased})`;
      },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeInOut', hold: 'none',
    });
    // Phase 2 : origin flip + scale X 1 -> 0
    tl.add({
      from: startMs + dur / 2, to: startMs + dur, target: sel,
      apply: (el, v, eased) => {
        el.style.transformOrigin = direction === 'right' ? 'right center' : 'left center';
        el.style.transform = `scaleX(${1 - eased})`;
      },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeInOut', hold: 'end',
    });
    // Cache apres
    tl.add({
      from: startMs + dur + 1, to: startMs + dur + 2, target: sel,
      apply: (el) => { el.style.transform = 'scaleX(0)'; },
      fromVal: 0, toVal: 0, type: 'number', hold: 'none',
    });
  }

  // Draw stroke : anime stroke-dashoffset d'un SVG path
  function makeDrawStroke(tl, sel, startMs, dur = 500, pathLength = 300) {
    tl.add({
      from: 0, to: startMs - 1, target: sel,
      apply: (el) => {
        el.style.strokeDasharray = pathLength;
        el.style.strokeDashoffset = pathLength;
      },
      fromVal: 0, toVal: 0, type: 'number', hold: 'none',
    });
    tl.add({
      from: startMs, to: startMs + dur, target: sel,
      apply: (el, v, eased) => {
        el.style.strokeDasharray = pathLength;
        el.style.strokeDashoffset = pathLength * (1 - eased);
      },
      fromVal: 0, toVal: 1, type: 'number', ease: 'easeOut', hold: 'end',
    });
  }

  // Shine sweep : gradient blanc en diagonale qui traverse un bouton
  function makeShineSweep(tl, sel, startMs, endMs, period = 2000) {
    // Assure le pseudo container
    tl.add({
      from: 0, to: 1, target: sel,
      apply: (el) => {
        if (el.dataset.shineInit) return;
        el.dataset.shineInit = '1';
        const shine = document.createElement('span');
        shine.className = 'shine-overlay';
        shine.style.position = 'absolute';
        shine.style.inset = '0';
        shine.style.overflow = 'hidden';
        shine.style.borderRadius = 'inherit';
        shine.style.pointerEvents = 'none';
        shine.innerHTML = '<span class="shine-bar" style="position:absolute;top:-50%;left:-50%;width:60%;height:200%;background:linear-gradient(120deg,transparent 40%,rgba(255,255,255,0.6) 50%,transparent 60%);transform:translateX(-200%) rotate(15deg);"></span>';
        el.style.position = 'relative';
        el.style.overflow = 'hidden';
        el.appendChild(shine);
      },
      fromVal: 0, toVal: 0, type: 'number', hold: 'end',
    });
    tl.add({
      from: startMs, to: endMs, target: `${sel} .shine-bar`,
      apply: (el, _v, _e, _t, nowMs) => {
        const cyclePos = ((nowMs - startMs) % period) / period;
        // 0 -> 0.5 : sweep, 0.5 -> 1 : hidden off screen
        const x = cyclePos < 0.5 ? (cyclePos * 2 - 1) * 400 : 400;
        el.style.transform = `translateX(${x}%) rotate(15deg)`;
      },
      fromVal: 0, toVal: 1, type: 'number', hold: 'end',
    });
  }

  // ---------- Debug overlays (safe zone + simu TikTok) ----------
  // Injecte des overlays dans #stage selon ?debug=1 et/ou ?tiktok=1.
  // Actifs meme en mode capture (utile pour tests visuels via render.js --tiktok).
  function injectDebugOverlays() {
    const stage = document.getElementById('stage');
    if (!stage) return;
    const params = new URLSearchParams(window.location.search);
    const showSafe = params.get('debug') === '1' || params.get('both') === '1';
    const showTt = params.get('tiktok') === '1' || params.get('both') === '1';

    if (showSafe) {
      const safe = document.createElement('div');
      safe.className = 'debug-safe';
      safe.innerHTML = `
        <div class="zone-top"></div>
        <div class="zone-right"></div>
        <div class="zone-bottom"></div>
      `;
      stage.appendChild(safe);
    }

    if (showTt) {
      const tt = document.createElement('div');
      tt.className = 'debug-tiktok';
      tt.innerHTML = `
        <div class="tt-status">
          <span>9:41</span>
          <span>◐ 📶 🔋</span>
        </div>
        <div class="tt-tabs">
          <span>Following</span>
          <span class="active">Pour toi</span>
        </div>
        <div class="tt-actions">
          <div class="btn">
            <div class="icon avatar"></div>
          </div>
          <div class="btn">
            <div class="icon">♥</div>
            <div class="lbl">128.5K</div>
          </div>
          <div class="btn">
            <div class="icon">💬</div>
            <div class="lbl">2 340</div>
          </div>
          <div class="btn">
            <div class="icon">☆</div>
            <div class="lbl">Enreg.</div>
          </div>
          <div class="btn">
            <div class="icon">↗</div>
            <div class="lbl">Partager</div>
          </div>
        </div>
        <div class="tt-caption">
          <div class="user">@deutschexam</div>
          <div class="desc">Ton allemand est correct, mais ta réponse rate le sujet ? La checklist qui sauve ton Schreiben ⬇️ #deutschexam #goetheB1</div>
          <div class="music">♪ son original — Deutsch Exam</div>
        </div>
        <div class="tt-progress"></div>
        <div class="tt-nav">
          <div class="item"><div class="icon">⌂</div>Accueil</div>
          <div class="item"><div class="icon">🔍</div>Ami·es</div>
          <div class="item"><div class="icon" style="background:#fff;color:#000;font-weight:900">+</div>&nbsp;</div>
          <div class="item"><div class="icon">✉</div>Boîte</div>
          <div class="item"><div class="icon">☺</div>Profil</div>
        </div>
      `;
      stage.appendChild(tt);
    }
  }

  // ---------- Ready gate (attend fonts + images + user setup) ----------
  async function ready(userInitFn) {
    // Fonts
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    // Images du DOM
    const imgs = $$('img');
    await Promise.all(imgs.map(img => {
      if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
      return new Promise((res) => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }));
    // Init utilisateur
    const tl = await userInitFn();
    // Overlays de debug (preview uniquement)
    injectDebugOverlays();
    // Expose
    window.__engine = {
      seek: (ms) => tl.seek(ms),
      play: () => tl.play(),
      pause: () => tl.pause(),
      duration: tl.duration,
      fps: tl.fps,
      ready: true,
    };
    // Position initiale = frame 0
    tl.seek(0);
    return tl;
  }

  // ---------- Export ----------
  window.DE = {
    Timeline,
    Apply,
    ready,
    prep,
    $, $$,
    EASES,
    // Motion pro helpers v2 (bind Timeline as first arg)
    typewriter: (tl, ...args) => makeTypewriter(tl, ...args),
    countUp: (tl, ...args) => makeCountUp(tl, ...args),
    meterFill: (tl, ...args) => makeMeterFill(tl, ...args),
    cursorBlink: (tl, ...args) => makeCursorBlink(tl, ...args),
    sparkleBurst: (tl, ...args) => makeSparkleBurst(tl, ...args),
    confettiRain: (tl, ...args) => makeConfettiRain(tl, ...args),
    emphasize: (tl, ...args) => makeEmphasize(tl, ...args),
    wipe: (tl, ...args) => makeWipe(tl, ...args),
    drawStroke: (tl, ...args) => makeDrawStroke(tl, ...args),
    shineSweep: (tl, ...args) => makeShineSweep(tl, ...args),
  };
})();
