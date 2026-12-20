'use strict';
(() => {
  // ================= Konstanten =================
  const W = 256, H = 224;
  const STEP = 1000 / 60.0988; // NTSC-NES Bildrate
  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const $ = (id) => document.getElementById(id);

  const WHITE = '#FCFCFC', RED = '#F83800', ORANGE = '#FCA044', GRAY = '#7C7C7C', BLACK = '#000000';

  // Farbpaletten je Level (Level mod 10): [Farbe 1, Farbe 2]
  const PAL = [
    ['#0058F8', '#3CBCFC'], ['#00A800', '#B8F818'], ['#D800CC', '#F878F8'],
    ['#0058F8', '#58D854'], ['#E40058', '#58F898'], ['#58F898', '#6888FC'],
    ['#F83800', '#7C7C7C'], ['#6844FC', '#A80020'], ['#0058F8', '#F83800'],
    ['#F83800', '#FCA044'],
  ];

  // Nintendo Rotation System – Offsets [Zeile, Spalte] relativ zum Drehpunkt.
  // Reihenfolge je Teil = Rotation im Uhrzeigersinn (A-Knopf).
  // style: 0 = weiß mit Rand (T,O,I), 1 = Farbe 1 (J,S), 2 = Farbe 2 (Z,L)
  const PIECES = [
    { n: 'T', style: 0, spawn: 2, rots: [
      [[-1, 0], [0, -1], [0, 0], [0, 1]], [[-1, 0], [0, 0], [0, 1], [1, 0]],
      [[0, -1], [0, 0], [0, 1], [1, 0]], [[-1, 0], [0, -1], [0, 0], [1, 0]]] },
    { n: 'J', style: 1, spawn: 3, rots: [
      [[-1, 0], [0, 0], [1, -1], [1, 0]], [[-1, -1], [0, -1], [0, 0], [0, 1]],
      [[-1, 0], [-1, 1], [0, 0], [1, 0]], [[0, -1], [0, 0], [0, 1], [1, 1]]] },
    { n: 'Z', style: 2, spawn: 0, rots: [
      [[0, -1], [0, 0], [1, 0], [1, 1]], [[-1, 1], [0, 0], [0, 1], [1, 0]]] },
    { n: 'O', style: 0, spawn: 0, rots: [
      [[0, -1], [0, 0], [1, -1], [1, 0]]] },
    { n: 'S', style: 1, spawn: 0, rots: [
      [[0, 0], [0, 1], [1, -1], [1, 0]], [[-1, 0], [0, 0], [0, 1], [1, 1]]] },
    { n: 'L', style: 2, spawn: 1, rots: [
      [[-1, 0], [0, 0], [1, 0], [1, 1]], [[0, -1], [0, 0], [0, 1], [1, -1]],
      [[-1, -1], [-1, 0], [0, 0], [1, 0]], [[-1, 1], [0, -1], [0, 0], [0, 1]]] },
    { n: 'I', style: 0, spawn: 1, rots: [
      [[-2, 0], [-1, 0], [0, 0], [1, 0]], [[0, -2], [0, -1], [0, 0], [0, 1]]] },
  ];

  // Frames pro Zeile (NTSC)
  const GRAVITY = [48, 43, 38, 33, 28, 23, 18, 13, 8, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3,
    2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  const gravity = (lv) => (lv < 29 ? GRAVITY[lv] : 1);
  const LINE_SCORE = [0, 40, 100, 300, 1200];
  const DAS_DELAY = 16, DAS_REPEAT = 6;

  // ================= Schrift (5x7, fett gezeichnet) =================
  const FONT = {
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31],
    '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
    '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
    '9': [14, 17, 17, 15, 1, 2, 12],
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
    D: [28, 18, 17, 17, 17, 18, 28], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
    G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
    J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
    S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
    V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    '-': [0, 0, 0, 31, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], '!': [4, 4, 4, 4, 4, 0, 4],
    ':': [0, 12, 12, 0, 12, 12, 0], "'": [4, 4, 8, 0, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16],
    '+': [0, 4, 4, 31, 4, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0], '?': [14, 17, 1, 2, 4, 0, 4],
    ' ': [0, 0, 0, 0, 0, 0, 0],
  };

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const glyphs = new Map();
  function glyph(ch, col) {
    const key = ch + col;
    let c = glyphs.get(key);
    if (!c) {
      c = mk(8, 8);
      const g = c.getContext('2d');
      g.fillStyle = col;
      const rows = FONT[ch] || FONT[' '];
      for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (rows[y] & (16 >> x)) g.fillRect(x, y, 2, 1);
      glyphs.set(key, c);
    }
    return c;
  }
  function text(s, x, y, col = WHITE) {
    s = String(s).toUpperCase();
    for (let i = 0; i < s.length; i++) if (s[i] !== ' ') ctx.drawImage(glyph(s[i], col), x + i * 8, y);
  }
  const textC = (s, y, col) => text(s, Math.round((W - String(s).length * 8 + 2) / 2), y, col);
  const pad = (n, l) => String(n).padStart(l, '0');

  // ================= Blöcke =================
  const tiles = new Map();
  function tile(type, lv, size) {
    const st = PIECES[type].style, pi = ((lv % 10) + 10) % 10, p = PAL[pi];
    const key = st + '|' + pi + '|' + size;
    let c = tiles.get(key);
    if (c) return c;
    c = mk(size, size);
    const g = c.getContext('2d'), s = size - 1;
    if (st === 0) {
      g.fillStyle = p[0]; g.fillRect(0, 0, s, s);
      g.fillStyle = WHITE; g.fillRect(1, 1, s - 2, s - 2); g.fillRect(0, 0, 1, 1);
    } else {
      g.fillStyle = st === 1 ? p[0] : p[1]; g.fillRect(0, 0, s, s);
      g.fillStyle = WHITE; g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 2, 1); g.fillRect(1, 2, 1, 1);
    }
    tiles.set(key, c);
    return c;
  }

  function drawPieceCentered(t, rot, cx, cy, size, lv) {
    const cs = PIECES[t].rots[rot];
    let minR = 9, maxR = -9, minC = 9, maxC = -9;
    for (const [r, c] of cs) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
    const x0 = Math.round(cx - ((maxC - minC + 1) * size) / 2), y0 = Math.round(cy - ((maxR - minR + 1) * size) / 2);
    const img = tile(t, lv, size);
    for (const [r, c] of cs) ctx.drawImage(img, x0 + (c - minC) * size, y0 + (r - minR) * size);
  }

  // Hintergrund (Ziegelmuster wie im A-Type)
  const bg = mk(W, H);
  (() => {
    const g = bg.getContext('2d');
    g.fillStyle = '#404040'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) {
      g.fillStyle = '#262626'; g.fillRect(0, y + 7, W, 1);
      g.fillStyle = '#585858'; g.fillRect(0, y, W, 1);
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = off; x < W; x += 16) { g.fillStyle = '#262626'; g.fillRect(x + 15, y, 1, 7); g.fillStyle = '#585858'; g.fillRect(x, y, 1, 7); }
    }
  })();

  function box(x, y, w, h) {
    ctx.fillStyle = WHITE; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = GRAY; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = BLACK; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  }

  // ================= Speicher =================
  const store = {
    get(k, d) { try { const v = localStorage.getItem('nestetris.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('nestetris.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
  };
  let scores = store.get('scores', null);
  if (!Array.isArray(scores) || scores.length !== 3) scores = [0, 1, 2].map(() => ({ name: '------', score: 0, level: 0 }));
  let musicOn = store.get('music', true);
  let ctrlMode = store.get('ctrl', 'nes') === 'touch' ? 'touch' : 'nes';
  let lastName = store.get('lastName', '');
  const randId = () => Math.random().toString(36).slice(2, 10);

  // ================= Hinweise (Toast) =================
  const toastEl = $('toast'), toastQ = [];
  let toastBusy = false;
  function toast(msg, bottom) { toastQ.push([msg, !!bottom]); if (!toastBusy) nextToast(); }
  function nextToast() {
    const m = toastQ.shift();
    if (!m) { toastEl.hidden = true; toastBusy = false; return; }
    toastBusy = true;
    toastEl.hidden = true; void toastEl.offsetWidth;
    toastEl.textContent = m[0]; toastEl.classList.toggle('bottom', m[1]); toastEl.hidden = false;
    setTimeout(nextToast, 5000);
  }

  // ================= Online-Bestenliste =================
  // Gemeinsame Liste über textdb.online (kostenlos, ohne Anmeldung).
  // Nur einfache GET-Anfragen → kein CORS-Preflight; offline bleibt alles lokal.
  const Online = (() => {
    const KEY = 'nestetris-lr42-world-v1';
    const URL_GET = 'https://textdb.online/' + KEY;
    const URL_SET = 'https://textdb.online/update/?key=' + KEY + '&value=';
    let dev = store.get('dev', '');
    if (!dev) { dev = randId(); store.set('dev', dev); }
    let list = null, busy = false, again = false, last = 0;
    let pending = store.get('pending', []);
    if (!Array.isArray(pending)) pending = [];

    const clean = (arr) => (Array.isArray(arr) ? arr : [])
      .filter((e) => e && typeof e.id === 'string' && Number.isFinite(+e.s))
      .map((e) => ({
        id: e.id.slice(0, 16),
        n: String(e.n || '').toUpperCase().replace(/[^A-Z0-9 .!?-]/g, '').slice(0, 6).trim() || '------',
        s: Math.max(0, Math.min(999999, Math.floor(+e.s))),
        l: Math.max(0, Math.min(99, Math.floor(+e.l) || 0)),
        d: String(e.d || '').slice(0, 12),
        t: +e.t || 0,
      }))
      .sort((a, b) => b.s - a.s || a.t - b.t)
      .slice(0, 10);

    async function load() {
      const r = await fetch(URL_GET + '?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = (await r.text()).trim();
      try { return clean(JSON.parse(t)); } catch { return []; }
    }
    async function save(arr) {
      const r = await fetch(URL_SET + encodeURIComponent(JSON.stringify(arr)), { cache: 'no-store' });
      const j = await r.json();
      if (!j || j.status !== 1) throw new Error('save failed');
    }
    // Meldung, wenn jemand anderes neu in die Top 3 eingezogen ist
    function notify(nl) {
      const top = nl.slice(0, 3), seen = store.get('seen', null);
      if (Array.isArray(seen)) {
        top.forEach((e, i) => {
          if (!seen.includes(e.id) && e.d !== dev) toast(`🏆 ${e.n} hat Platz ${i + 1} geknackt! (${e.s} Punkte)`);
        });
      }
      store.set('seen', top.map((e) => e.id));
    }
    async function refresh(force) {
      if (busy) { again = again || !!force; return; }
      if (!force && Date.now() - last < 20000) return;
      busy = true; last = Date.now();
      try {
        let nl = await load();
        if (pending.length) {
          const ids = new Set(nl.map((e) => e.id));
          const sent = pending.slice();
          nl = clean([...nl, ...sent.filter((e) => !ids.has(e.id))]);
          await save(nl);
          pending = pending.filter((e) => !sent.includes(e));
          store.set('pending', pending);
        }
        notify(nl);
        list = nl;
      } catch { /* offline – später erneut */ }
      busy = false;
      if (again) { again = false; refresh(true); }
    }
    function submit(name, s, l) {
      const e = { id: randId(), n: name, s, l, d: dev, t: Date.now() };
      pending.push(e);
      store.set('pending', pending);
      if (list) list = clean([...list, e]);
      refresh(true);
    }
    return { refresh, submit, get list() { return list; }, get dev() { return dev; } };
  })();

  // Angezeigte Top 3: online, sonst lokal
  function top3() {
    if (!Online.list) return scores;
    const l = Online.list.slice(0, 3).map((e) => ({ name: e.n, score: e.s, level: e.l }));
    while (l.length < 3) l.push({ name: '------', score: 0, level: 0 });
    return l;
  }

  // ================= Audio =================
  const Snd = (() => {
    let ac = null, out, music, waves = {}, noiseBuf;
    let timer = null, step = 0, nextT = 0, fast = false;
    const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function unlock() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        out = ac.createGain(); out.gain.value = 0.4; out.connect(ac.destination);
        music = ac.createGain(); music.gain.value = 0.8; music.connect(out);
        const pulse = (d) => {
          const n = 48, re = new Float32Array(n), im = new Float32Array(n);
          for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d);
          return ac.createPeriodicWave(re, im);
        };
        waves.p12 = pulse(0.125); waves.p25 = pulse(0.25); waves.p50 = pulse(0.5);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(out); s.start(0);
      }
      if (ac.state !== 'running') ac.resume();
    }

    function osc(wave, f0, t, dur, vol, f1, dest) {
      const o = ac.createOscillator(), g = ac.createGain();
      if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave);
      o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.setValueAtTime(vol, t + dur * 0.75);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g); g.connect(dest || out);
      o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(t, dur, vol, freq) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq || 1000;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }

    const SFX = {
      move: (t) => osc(waves.p50, 1400, t, 0.025, 0.08),
      rotate: (t) => osc(waves.p25, 420, t, 0.07, 0.12, 1100),
      lock: (t) => { noise(t, 0.09, 0.5, 300); osc('triangle', 180, t, 0.07, 0.3, 60); },
      select: (t) => osc(waves.p50, 990, t, 0.06, 0.1),
      menu: (t) => { osc(waves.p25, 660, t, 0.05, 0.1); osc(waves.p25, 990, t + 0.05, 0.08, 0.1); },
      pause: (t) => { osc(waves.p50, 1320, t, 0.06, 0.1); osc(waves.p50, 990, t + 0.07, 0.06, 0.1); },
      clear: (t) => { for (let i = 0; i < 8; i++) osc(waves.p25, 500 + i * 120, t + i * 0.035, 0.05, 0.1); noise(t, 0.3, 0.2, 3000); },
      tetris: (t) => {
        for (let i = 0; i < 16; i++) osc(waves.p50, (i % 2 ? 900 : 600) + i * 60, t + i * 0.035, 0.045, 0.1);
        noise(t, 0.5, 0.3, 2500);
      },
      level: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => osc(waves.p25, f, t + i * 0.06, 0.08, 0.12)),
      gameover: (t) => { noise(t, 0.8, 0.5, 400); for (let i = 0; i < 6; i++) osc(waves.p50, 600 - i * 80, t + i * 0.12, 0.12, 0.1); },
      tick: (t) => osc(waves.p12, 1760, t, 0.03, 0.08),
    };

    // Korobeiniki (russisches Volkslied, gemeinfrei) – eigenes Arrangement.
    // [MIDI-Note | null, Länge in Achteln]
    const A = [
      [76, 2], [71, 1], [72, 1], [74, 2], [72, 1], [71, 1],
      [69, 2], [69, 1], [72, 1], [76, 2], [74, 1], [72, 1],
      [71, 3], [72, 1], [74, 2], [76, 2],
      [72, 2], [69, 2], [69, 2], [null, 2],
      [null, 1], [74, 2], [77, 1], [81, 2], [79, 1], [77, 1],
      [76, 3], [72, 1], [76, 2], [74, 1], [72, 1],
      [71, 2], [71, 1], [72, 1], [74, 2], [76, 2],
      [72, 2], [69, 2], [69, 2], [null, 2],
    ];
    const B = [
      [76, 4], [72, 4], [74, 4], [71, 4], [72, 4], [69, 4], [68, 4], [71, 4],
      [76, 4], [72, 4], [74, 4], [71, 4], [72, 2], [76, 2], [81, 4], [80, 8],
    ];
    const melody = [...A, ...A, ...B];
    const roots = [40, 45, 40, 45, 38, 36, 40, 45, 40, 45, 40, 45, 38, 36, 40, 45, 45, 44, 45, 40, 45, 44, 45, 40];
    const TOTAL = roots.length * 8;
    const melEv = new Array(TOTAL).fill(null), bassEv = new Array(TOTAL).fill(null);
    let p = 0;
    for (const [m, l] of melody) { if (m) melEv[p] = [m, l]; p += l; }
    roots.forEach((r, i) => { for (let k = 0; k < 8; k++) bassEv[i * 8 + k] = [k % 2 ? r + 12 : r, 1]; });

    function schedule() {
      if (!ac) return;
      const len = fast ? 0.105 : 0.145;
      if (nextT < ac.currentTime) nextT = ac.currentTime + 0.02;
      while (nextT < ac.currentTime + 0.15) {
        const m = melEv[step], b = bassEv[step];
        if (m) osc(waves.p25, mf(m[0]), nextT, m[1] * len * 0.92, 0.075, 0, music);
        if (b) osc('triangle', mf(b[0]), nextT, len * 0.85, 0.22, 0, music);
        nextT += len;
        step = (step + 1) % TOTAL;
      }
    }

    return {
      unlock,
      sfx(name) { if (ac && ac.state === 'running' && SFX[name]) SFX[name](ac.currentTime + 0.005); },
      startMusic() { if (!ac) return; this.stopMusic(); step = 0; nextT = ac.currentTime + 0.05; schedule(); timer = setInterval(schedule, 25); },
      resumeMusic() { if (!ac || timer) return; nextT = ac.currentTime + 0.05; schedule(); timer = setInterval(schedule, 25); },
      stopMusic() { if (timer) clearInterval(timer); timer = null; },
      setFast(f) { fast = f; },
    };
  })();

  // ================= Eingabe =================
  const BTNS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
  const keyHeld = {}, touchHeld = {}, padHeld = {}, latch = {}, held = {}, prevHeld = {}, pressed = {};
  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    KeyX: 'a', KeyK: 'a', KeyZ: 'b', KeyY: 'b', KeyJ: 'b',
    Enter: 'start', KeyP: 'start', Space: 'select', ShiftLeft: 'select', ShiftRight: 'select', Tab: 'select',
  };
  addEventListener('keydown', (e) => {
    const b = KEYMAP[e.code];
    if (!b) return;
    e.preventDefault();
    Snd.unlock();
    if (!keyHeld[b]) latch[b] = true;
    keyHeld[b] = true;
    updateCtlVisual();
  });
  addEventListener('keyup', (e) => { const b = KEYMAP[e.code]; if (b) { keyHeld[b] = false; updateCtlVisual(); } });
  addEventListener('blur', () => { for (const b of BTNS) { keyHeld[b] = touchHeld[b] = false; } updateCtlVisual(); });

  function pollPad() {
    for (const b of BTNS) padHeld[b] = false;
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp) continue;
      const B = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      padHeld.a = padHeld.a || B(1) || B(3);
      padHeld.b = padHeld.b || B(0) || B(2);
      padHeld.select = padHeld.select || B(8);
      padHeld.start = padHeld.start || B(9);
      padHeld.up = padHeld.up || B(12) || ay < -0.6;
      padHeld.down = padHeld.down || B(13) || ay > 0.6;
      padHeld.left = padHeld.left || B(14) || ax < -0.6;
      padHeld.right = padHeld.right || B(15) || ax > 0.6;
    }
  }

  function pollInput() {
    pollPad();
    for (const b of BTNS) {
      const h = !!(keyHeld[b] || touchHeld[b] || padHeld[b] || latch[b] || gestHeld[b]);
      pressed[b] = h && !prevHeld[b];
      held[b] = h;
      prevHeld[b] = h;
      latch[b] = false;
    }
  }

  // Touch-Controller: Treffertest über alle aktiven Finger (Daumen darf gleiten)
  const ctl = { dpad: $('dpad'), a: $('btnA'), b: $('btnB'), start: $('btnStart'), select: $('btnSelect'), pause: $('btnPause') };
  const arms = { up: $('dUp'), down: $('dDown'), left: $('dLeft'), right: $('dRight') };
  function hit(el, x, y, m) {
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    return x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m ? r : null;
  }
  const dist = (x, y, r) => Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));

  function pointsToButtons(points) {
    const next = {};
    for (const [x, y] of points) {
      let r;
      if ((r = hit(ctl.dpad, x, y, 28))) {
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), dead = r.width * 0.1;
        if (Math.abs(dx) > dead || Math.abs(dy) > dead) {
          if (Math.abs(dy) > Math.abs(dx) * 1.15) next[dy > 0 ? 'down' : 'up'] = true;
          else next[dx > 0 ? 'right' : 'left'] = true;
        }
        continue;
      }
      const ra = hit(ctl.a, x, y, 20), rb = hit(ctl.b, x, y, 20);
      if (ra && rb) { next[dist(x, y, ra) < dist(x, y, rb) ? 'a' : 'b'] = true; continue; }
      if (ra) { next.a = true; continue; }
      if (rb) { next.b = true; continue; }
      if (hit(ctl.start, x, y, 14) || hit(ctl.pause, x, y, 10)) { next.start = true; continue; }
      if (hit(ctl.select, x, y, 14)) { next.select = true; continue; }
      if (hit(canvas, x, y, 0) && (mode === 'title' || (mode === 'play' && phase === 'dead'))) next.start = true;
    }
    for (const b of BTNS) {
      if (next[b] && !touchHeld[b]) { latch[b] = true; if (navigator.vibrate) navigator.vibrate(8); }
      touchHeld[b] = !!next[b];
    }
    updateCtlVisual();
  }

  // ---------- Touch-Steuerung (Wischen/Tippen) & Antippen des Bildschirms ----------
  const gest = new Map(), taps = new Map(), gestHeld = {};
  let gq = [], pieceNo = 0;
  const touchPlay = () => ctrlMode === 'touch' && mode === 'play' && phase !== 'dead' && !paused;
  const onPills = (x, y) => !!(hit(ctl.start, x, y, 14) || hit(ctl.select, x, y, 14) || hit(ctl.pause, x, y, 10));
  function cellPx() {
    const r = canvas.getBoundingClientRect();
    return Math.max(16, Math.min(32, (8 * r.width) / canvas.width));
  }
  function queue(a, bound) { gq.push({ a, pid: bound ? (phase === 'active' ? pieceNo : -1) : null, t: performance.now() }); }

  function pointer(kind, id, x, y, now) {
    if (kind === 'start') {
      taps.set(id, { x, y, t: now, mode, moved: false });
      if (touchPlay() && !onPills(x, y)) gest.set(id, { x0: x, y0: y, ax: x, t0: now, axis: null, soft: false, locked: false, hist: [[now, y]] });
      return;
    }
    const tp = taps.get(id), g = gest.get(id);
    if (tp && Math.hypot(x - tp.x, y - tp.y) > 12) tp.moved = true;
    if (g) {
      const step = cellPx(), dx = x - g.x0, dy = y - g.y0;
      if (!g.axis && Math.hypot(dx, dy) > 10) g.axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      if (g.axis === 'h') {
        let d = x - g.ax;
        while (Math.abs(d) >= step) { const sg = Math.sign(d); queue(sg > 0 ? 'R' : 'L', true); g.ax += sg * step; d = x - g.ax; }
      } else if (g.axis === 'v') g.soft = dy > step;
      g.hist.push([now, y]);
      while (g.hist.length > 2 && now - g.hist[0][0] > 100) g.hist.shift();
    }
    if (kind === 'end') {
      if (g) {
        const step = cellPx(), dy = y - g.y0;
        if (!g.axis) { if (now - g.t0 < 400) queue('CW'); }
        else if (g.axis === 'v') {
          const [t1, y1] = g.hist[0], v = (y - y1) / Math.max(1, now - t1);
          if (dy > step * 2 && v > 0.6 && !g.locked) queue('HARD');
          else if (dy < -step * 2) queue('CCW');
        }
        gest.delete(id);
      } else if (tp && !tp.moved && now - tp.t < 400 && tp.mode === mode) canvasTap(x, y);
      taps.delete(id);
    }
    gestHeld.down = [...gest.values()].some((q) => q.soft);
  }

  const hint = $('installHint');
  function onTouch(e) {
    if (hint && !hint.hidden && e.type === 'touchend' && e.target.closest && e.target.closest('#installHint')) {
      hint.hidden = true; store.set('hintDone', true);
    }
    e.preventDefault();
    Snd.unlock();
    const kind = e.type === 'touchstart' ? 'start' : e.type === 'touchmove' ? 'move' : 'end';
    const now = performance.now();
    for (const t of e.changedTouches) pointer(e.type === 'touchcancel' ? 'cancel' : kind, t.identifier, t.clientX, t.clientY, now);
    if (e.type === 'touchcancel') for (const t of e.changedTouches) { gest.delete(t.identifier); taps.delete(t.identifier); }
    pointsToButtons([...e.touches].filter((t) => !gest.has(t.identifier)).map((t) => [t.clientX, t.clientY]));
  }
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(ev, onTouch, { passive: false });

  // Maus (Desktop-Test)
  let mouseDown = false;
  const mousePts = (e) => (gest.has('m') ? [] : [[e.clientX, e.clientY]]);
  addEventListener('mousedown', (e) => {
    if (hint && !hint.hidden && e.target.closest('#installHint')) { hint.hidden = true; store.set('hintDone', true); }
    mouseDown = true; Snd.unlock();
    pointer('start', 'm', e.clientX, e.clientY, performance.now());
    pointsToButtons(mousePts(e));
  });
  addEventListener('mousemove', (e) => {
    if (!mouseDown) return;
    pointer('move', 'm', e.clientX, e.clientY, performance.now());
    pointsToButtons(mousePts(e));
  });
  addEventListener('mouseup', (e) => {
    mouseDown = false;
    pointer('end', 'm', e.clientX, e.clientY, performance.now());
    pointsToButtons([]);
  });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  function updateCtlVisual() {
    const on = (b) => !!(touchHeld[b] || keyHeld[b]);
    for (const d in arms) arms[d].classList.toggle('on', on(d));
    ctl.a.classList.toggle('on', on('a'));
    ctl.b.classList.toggle('on', on('b'));
    ctl.start.classList.toggle('on', on('start'));
    ctl.pause.classList.toggle('on', on('start'));
    ctl.select.classList.toggle('on', on('select'));
  }

  // ================= Spielzustand =================
  let mode = 'title'; // title | menu | play | entry
  let frame = 0;
  let board, cur, nextT, level, startLevel, lines, score, stats;
  let phase = 'active'; // active | clear | are | dead
  let timer = 0, fallTimer = 0, das = 0, softActive = false, softCounter = 0, softRows = 0;
  let clearRows = [], areAfter = 10, paused = false, showNext = true, curtain = 0;
  let menuSel = 0, lvSel = 0, entry = null, vrep = 0;

  const rnd = (n) => Math.floor(Math.random() * n);
  // NES-Zufallsgenerator: 8 Möglichkeiten, bei "7" oder Wiederholung einmal neu würfeln
  function roll(prev) {
    let r = rnd(8);
    if (r === 7 || r === prev) r = rnd(7);
    return r;
  }

  const cells = (p) => PIECES[p.t].rots[p.r].map(([r, c]) => [p.y + r, p.x + c]);
  function fits(p) {
    for (const [y, x] of cells(p)) {
      if (x < 0 || x > 9 || y > 19) return false;
      if (y >= 0 && board[y][x] >= 0) return false;
    }
    return true;
  }

  function transitionLines(s) { return Math.min(s * 10 + 10, Math.max(100, s * 10 - 50)); }
  function calcLevel() {
    const t = transitionLines(startLevel);
    return lines < t ? startLevel : startLevel + 1 + Math.floor((lines - t) / 10);
  }

  function newGame(lv) {
    board = Array.from({ length: 20 }, () => Array(10).fill(-1));
    startLevel = level = lv; lines = 0; score = 0; stats = [0, 0, 0, 0, 0, 0, 0];
    paused = false; das = 0; curtain = 0; clearRows = [];
    nextT = roll(-1);
    mode = 'play';
    Snd.setFast(false);
    if (musicOn) Snd.startMusic();
    if (ctrlMode === 'touch' && !store.get('touchHelpDone', false)) {
      store.set('touchHelpDone', true);
      toast('Wischen ←→ bewegen · Tippen drehen · Wischen ↑ andersrum · Ziehen ↓ schneller · schnell ↓ fallen lassen · II = Pause', true);
    }
    spawn();
  }

  function spawn() {
    const t = nextT;
    cur = { t, r: PIECES[t].spawn, x: 5, y: 0 };
    pieceNo++;
    stats[t]++;
    nextT = roll(t);
    fallTimer = 0; softActive = false; softCounter = 0; softRows = 0;
    phase = 'active';
    if (!fits(cur)) gameOver();
  }

  function move(d) {
    const p = { ...cur, x: cur.x + d };
    if (!fits(p)) return false;
    cur = p; Snd.sfx('move');
    return true;
  }
  function rotate(d) {
    const n = PIECES[cur.t].rots.length;
    const p = { ...cur, r: (cur.r + d + n) % n };
    if (n > 1 && fits(p)) { cur = p; Snd.sfx('rotate'); }
  }
  function drop(soft) {
    const p = { ...cur, y: cur.y + 1 };
    if (fits(p)) { cur = p; fallTimer = 0; if (soft) softRows++; }
    else lock();
  }

  function hardDrop() {
    let n = 0;
    while (fits({ ...cur, y: cur.y + 1 })) { cur = { ...cur, y: cur.y + 1 }; n++; }
    softRows += n;
    lock();
  }

  function lock() {
    for (const g of gest.values()) if (g.soft) g.locked = true;
    let out = false;
    for (const [y, x] of cells(cur)) { if (y < 0) out = true; else board[y][x] = cur.t; }
    score += softRows; softRows = 0; softActive = false;
    const h = 19 - cur.y;
    areAfter = Math.min(18, 10 + 2 * Math.floor((h + 2) / 4));
    cur = null;
    if (out) { gameOver(); return; }
    clearRows = [];
    for (let y = 0; y < 20; y++) if (board[y].every((v) => v >= 0)) clearRows.push(y);
    if (clearRows.length) { phase = 'clear'; timer = 0; Snd.sfx(clearRows.length === 4 ? 'tetris' : 'clear'); }
    else { phase = 'are'; timer = areAfter; Snd.sfx('lock'); }
    updateDanger();
  }

  function finishClear() {
    for (const y of clearRows) { board.splice(y, 1); board.unshift(Array(10).fill(-1)); }
    const n = clearRows.length;
    lines += n;
    score += LINE_SCORE[n] * (level + 1);
    const nl = calcLevel();
    if (nl > level) { level = nl; Snd.sfx('level'); }
    clearRows = [];
    phase = 'are'; timer = areAfter;
    updateDanger();
  }

  function updateDanger() {
    let top = 20;
    for (let y = 0; y < 20; y++) if (board[y].some((v) => v >= 0)) { top = y; break; }
    Snd.setFast(top < 6);
  }

  function gameOver() {
    phase = 'dead'; timer = 0; curtain = 0;
    Snd.stopMusic(); Snd.sfx('gameover');
  }

  function endGame() {
    const list = top3().map((e) => ({ ...e }));
    const rank = list.findIndex((e) => score > e.score);
    if (rank >= 0) {
      list.splice(rank, 0, { name: '', score, level });
      list.length = 3;
      entry = { rank, list, name: lastName.padEnd(6, ' ').slice(0, 6).split(''), cur: 0 };
      mode = 'entry';
      Snd.sfx('level');
    } else {
      saveLocal(lastName);
      mode = 'menu';
      Online.refresh(true);
    }
  }

  function saveLocal(name) {
    const r = scores.findIndex((e) => score > e.score);
    if (r < 0) return;
    scores.splice(r, 0, { name: name || '------', score, level });
    scores.length = 3;
    store.set('scores', scores);
  }

  function confirmEntry() {
    const name = entry.name.join('').trim() || '------';
    if (name !== '------') { lastName = name; store.set('lastName', name); }
    saveLocal(name);
    if (score > 0) Online.submit(name, score, level);
    entry = null; mode = 'menu'; Snd.sfx('menu');
  }

  function askName() {
    const v = prompt('Dein Name (max. 6 Zeichen):', entry.name.join('').trim());
    if (v == null || !entry) return;
    const n = v.toUpperCase().replace(/[^A-Z0-9 .!?-]/g, '').slice(0, 6);
    entry.name = n.padEnd(6, ' ').split('');
    confirmEntry();
  }

  function toggleSetting(i) {
    if (i === 10) { musicOn = !musicOn; store.set('music', musicOn); }
    else { ctrlMode = ctrlMode === 'nes' ? 'touch' : 'nes'; store.set('ctrl', ctrlMode); }
    Snd.sfx('select');
  }

  // Antippen des Bildschirms (Menü, Namenseingabe, Pause)
  const LV_Y = 38, LV_DY = 18, SET_Y = 172;
  function canvasTap(cx, cy) {
    if (!hit(canvas, cx, cy, 0) || onPills(cx, cy)) return;
    const r = canvas.getBoundingClientRect();
    const x = view.x + ((cx - r.left) / r.width) * view.w, y = view.y + ((cy - r.top) / r.height) * view.h;
    if (mode === 'play' && paused) { latch.start = true; return; }
    if (mode === 'entry') { askName(); return; }
    if (mode !== 'menu') return;
    for (let i = 0; i < 10; i++) {
      const bx = 80 + (i % 5) * 20 + 4, by = LV_Y + Math.floor(i / 5) * LV_DY + 3;
      if (Math.abs(x - bx) <= 10 && Math.abs(y - by) <= 9) {
        if (menuSel === i) { Snd.sfx('menu'); newGame(i); }
        else { menuSel = lvSel = i; Snd.sfx('select'); }
        return;
      }
    }
    if (x >= 24 && x <= 232) {
      if (y >= SET_Y - 4 && y < SET_Y + 8) { menuSel = 10; toggleSetting(10); }
      else if (y >= SET_Y + 8 && y < SET_Y + 20) { menuSel = 11; toggleSetting(11); }
    }
  }

  // ================= Update =================
  function updatePlay() {
    if (phase === 'dead') {
      timer++;
      if (curtain < 20 && timer % 4 === 0) curtain++;
      if (curtain >= 20 && timer > 100 && pressed.start) endGame();
      return;
    }
    if (pressed.start) {
      paused = !paused;
      Snd.sfx('pause');
      if (paused) Snd.stopMusic(); else if (musicOn) Snd.resumeMusic();
      return;
    }
    if (paused) return;
    if (pressed.select) showNext = !showNext;

    // Touch-Gesten: Bewegungen gelten nur für das aktuelle Teil, Drehen/Fallenlassen kurz vorgemerkt
    if (gq.length) {
      const now = performance.now();
      gq = gq.filter((q) => (q.pid === null ? now - q.t < 250 : q.pid === pieceNo && phase === 'active'));
    }
    if (phase === 'clear') { if (++timer >= 20) finishClear(); return; }
    if (phase === 'are') { if (--timer <= 0) spawn(); return; }
    if (gq.length && cur) {
      const qs = gq; gq = [];
      for (const q of qs) {
        if (q.a === 'L' || q.a === 'R') move(q.a === 'R' ? 1 : -1);
        else if (q.a === 'CW') rotate(1);
        else if (q.a === 'CCW') rotate(-1);
        else if (q.a === 'HARD') { hardDrop(); return; }
      }
    }

    // 1) Seitwärts (DAS) – ignoriert, solange "unten" gedrückt ist
    if (!held.down) {
      if (pressed.right || pressed.left) {
        das = 0;
        if (!move(pressed.right ? 1 : -1)) das = DAS_DELAY;
      } else if (held.right || held.left) {
        if (++das >= DAS_DELAY) das = move(held.right ? 1 : -1) ? DAS_DELAY - DAS_REPEAT : DAS_DELAY;
      }
    }
    // 2) Drehen
    if (pressed.a) rotate(1);
    else if (pressed.b) rotate(-1);
    if (!cur) return;
    // 3) Fallen
    const lr = held.left || held.right;
    if (pressed.down && !lr) { softActive = true; softCounter = 1; }
    if (softActive && (!held.down || lr)) { softActive = false; softRows = 0; }
    if (softActive && ++softCounter >= 2) { softCounter = 0; drop(true); return; }
    if (++fallTimer >= gravity(level)) drop(false);
  }

  function updateMenu() {
    if (menuSel < 10) {
      if (pressed.left && menuSel % 5 > 0) { menuSel--; Snd.sfx('select'); }
      if (pressed.right && menuSel % 5 < 4) { menuSel++; Snd.sfx('select'); }
      if (pressed.up && menuSel >= 5) { menuSel -= 5; Snd.sfx('select'); }
      if (pressed.down) { menuSel = menuSel < 5 ? menuSel + 5 : 10; Snd.sfx('select'); }
      if (menuSel < 10) lvSel = menuSel;
    } else {
      if (pressed.up) { menuSel = menuSel === 10 ? lvSel : 10; Snd.sfx('select'); }
      else if (pressed.down && menuSel === 10) { menuSel = 11; Snd.sfx('select'); }
      else if (pressed.left || pressed.right || pressed.a) toggleSetting(menuSel);
    }
    if (pressed.select) toggleSetting(10);
    if (pressed.b) { mode = 'title'; Snd.sfx('select'); }
    if (pressed.start) { Snd.sfx('menu'); newGame(lvSel + (held.a ? 10 : 0)); }
  }

  const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.!?';
  function updateEntry() {
    const e = entry;
    let d = 0;
    if (pressed.up) { d = 1; vrep = 0; } else if (pressed.down) { d = -1; vrep = 0; }
    else if (held.up || held.down) { if (++vrep >= DAS_DELAY) { vrep = DAS_DELAY - DAS_REPEAT; d = held.up ? 1 : -1; } }
    if (d) {
      const i = CHARS.indexOf(e.name[e.cur]);
      e.name[e.cur] = CHARS[(i + d + CHARS.length) % CHARS.length];
      Snd.sfx('tick');
    }
    if ((pressed.right || pressed.a) && e.cur < 5) { e.cur++; Snd.sfx('select'); }
    if ((pressed.left || pressed.b) && e.cur > 0) { e.cur--; Snd.sfx('select'); }
    if (pressed.start) confirmEntry();
  }

  function update() {
    pollInput();
    frame++;
    if (mode === 'title') { if (pressed.start) { mode = 'menu'; Snd.sfx('menu'); Online.refresh(); } }
    else if (mode === 'menu') updateMenu();
    else if (mode === 'play') updatePlay();
    else if (mode === 'entry') updateEntry();
  }

  // ================= Zeichnen =================
  const PF_X = 96, PF_Y = 48;

  function renderPlay() {
    const tetrisFlash = phase === 'clear' && clearRows.length === 4 && Math.floor(timer / 4) % 2 === 0;
    if (tetrisFlash) { ctx.fillStyle = WHITE; ctx.fillRect(0, 0, W, H); } else ctx.drawImage(bg, 0, 0);

    const full = view.x <= 2, compact = isCompact();
    if (full) { box(12, 16, 72, 24); text('A-TYPE', 25, 24); }
    if (compact) {
      // Kompakte Leiste über dem Spielfeld (Touch-Steuerung im Hochformat)
      box(92, 10, 88, 32);
      text(pad(Math.min(score, 999999), 6), 97, 16);
      text('LV' + pad(level, 2), 97, 28);
      text('L', 144, 28, GRAY); text(pad(Math.min(lines, 999), 3), 152, 28);
    } else {
      box(92, 16, 88, 24); text('LINES-' + pad(Math.min(lines, 999), 3), 101, 24);
      box(184, 16, 68, 64);
      text('TOP', 192, 24); text(pad(Math.min(Math.max(top3()[0].score, scores[0].score, 0), 999999), 6), 192, 34);
      text('SCORE', 192, 52); text(pad(Math.min(score, 999999), 6), 192, 62);
      box(184, 94, 52, 52); text('NEXT', 194, 100);
      box(184, 156, 52, 38); text('LEVEL', 191, 163); text(pad(level, 2), 203, 177);
    }

    if (full) box(2, 52, 88, 164), text('STATISTICS', 7, 59);
    for (let i = 0; full && i < 7; i++) {
      const cy = 80 + i * 19;
      drawPieceCentered(i, PIECES[i].spawn, 28, cy, 6, level);
      text(pad(Math.min(stats[i], 999), 3), 52, cy - 3, RED);
    }

    box(92, 44, 88, 168);
    if (paused) {
      text('PAUSE', 116, 124);
    } else {
      const step = Math.min(5, Math.floor(timer / 4) + 1);
      for (let y = 0; y < 20; y++) {
        const clearing = phase === 'clear' && clearRows.includes(y);
        for (let x = 0; x < 10; x++) {
          const v = board[y][x];
          if (v < 0) continue;
          if (clearing && x >= 5 - step && x < 5 + step) continue;
          ctx.drawImage(tile(v, level, 8), PF_X + x * 8, PF_Y + y * 8);
        }
      }
      if (ctrlMode === 'touch' && cur && phase === 'active') {
        let g = cur;
        while (fits({ ...g, y: g.y + 1 })) g = { ...g, y: g.y + 1 };
        if (g.y > cur.y) drawGhost(cells(g));
      }
      if (cur && (phase === 'active' || phase === 'dead')) {
        const img = tile(cur.t, level, 8);
        for (const [y, x] of cells(cur)) if (y >= 0) ctx.drawImage(img, PF_X + x * 8, PF_Y + y * 8);
      }
      if (phase === 'dead') {
        for (let y = 0; y < curtain; y++) {
          ctx.fillStyle = GRAY; ctx.fillRect(PF_X, PF_Y + y * 8, 80, 8);
          ctx.fillStyle = WHITE; ctx.fillRect(PF_X, PF_Y + y * 8 + 1, 80, 2);
          ctx.fillStyle = '#3C3C3C'; ctx.fillRect(PF_X, PF_Y + y * 8 + 6, 80, 2);
        }
        if (curtain >= 20 && timer > 100) {
          ctx.fillStyle = BLACK; ctx.fillRect(PF_X + 4, 104, 72, 48);
          text('GAME', 120, 112); text('OVER', 120, 124);
          if (frame % 60 < 40) text('START', 116, 138, ORANGE);
        }
      }
    }
    if (showNext && !paused && nextT != null) {
      if (compact) drawPieceCentered(nextT, PIECES[nextT].spawn, 164, 20, 4, level);
      else drawPieceCentered(nextT, PIECES[nextT].spawn, 210, 126, 8, level);
    }
  }

  // Umriss des Teils an der Landeposition (nur Touch-Steuerung)
  function drawGhost(cs) {
    const set = new Set(cs.map(([y, x]) => y * 16 + x));
    const has = (y, x) => set.has(y * 16 + x);
    ctx.fillStyle = 'rgba(252,252,252,0.8)';
    for (const [y, x] of cs) {
      if (y < 0) continue;
      const px = PF_X + x * 8, py = PF_Y + y * 8;
      if (!has(y - 1, x)) ctx.fillRect(px, py, 8, 1);
      if (!has(y + 1, x)) ctx.fillRect(px, py + 7, 8, 1);
      if (!has(y, x - 1)) ctx.fillRect(px, py, 1, 8);
      if (!has(y, x + 1)) ctx.fillRect(px + 7, py, 1, 8);
    }
  }

  function renderTitle() {
    ctx.fillStyle = BLACK; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0, W, 16, 0, 0, W, 16);
    ctx.drawImage(bg, 0, H - 16, W, 16, 0, H - 16, W, 16);
    const word = 'TETRIS', bs = 6, x0 = Math.round((W - (word.length * 6 - 1) * bs) / 2);
    for (let i = 0; i < word.length; i++) {
      const rows = FONT[word[i]], t = [0, 1, 2, 3, 4, 5][i];
      const img = tile(t, i * 3 + 1, bs);
      for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (rows[y] & (16 >> x)) ctx.drawImage(img, x0 + (i * 6 + x) * bs, 44 + y * bs);
    }
    textC('NES STYLE', 104, ORANGE);
    if (frame % 64 < 44) textC('PUSH START', 140);
    textC('FAN TRIBUTE', 184, GRAY);
  }

  function scoreTable(list, y, highlight) {
    textC(Online.list ? 'ONLINE TOP 3' : 'TOP 3  OFFLINE', y, ORANGE);
    for (let i = 0; i < 3; i++) {
      const s = list[i], ry = y + 14 + i * 14;
      text(String(i + 1), 36, ry, RED);
      if (highlight === i) {
        for (let c = 0; c < 6; c++) {
          const ch = entry.name[c];
          if (c === entry.cur && frame % 32 < 16) { ctx.fillStyle = ORANGE; ctx.fillRect(52 + c * 8 - 1, ry - 1, 8, 9); }
          text(ch === ' ' && c !== entry.cur ? '-' : ch, 52 + c * 8, ry);
        }
      } else text(s.name.padEnd(6, ' '), 52, ry);
      text(pad(s.score, 6), 116, ry);
      text(pad(s.level, 2), 180, ry);
    }
  }

  function renderMenu() {
    ctx.drawImage(bg, 0, 0);
    box(60, 14, 136, 76);
    textC('LEVEL', 22);
    for (let i = 0; i < 10; i++) {
      const x = 80 + (i % 5) * 20, y = LV_Y + Math.floor(i / 5) * LV_DY;
      if (i === lvSel && (menuSel >= 10 || frame % 16 < 10)) { ctx.fillStyle = ORANGE; ctx.fillRect(x - 4, y - 4, 14, 15); }
      text(String(i), x, y);
    }
    textC('A+START  +10', 74, GRAY);
    box(24, 94, 208, 66);
    scoreTable(top3(), 102, -1);
    box(24, 164, 208, 48);
    const row = (i, label, val, y) => {
      const col = menuSel === i && frame % 32 < 20 ? ORANGE : WHITE;
      text(label, 40, y, col); text(val, 160, y, col);
    };
    row(10, 'MUSIC', musicOn ? 'ON' : 'OFF', SET_Y);
    row(11, 'CONTROL', ctrlMode === 'touch' ? 'TOUCH' : 'NES', SET_Y + 12);
    textC('TAP OR SELECT', SET_Y + 26, GRAY);
  }

  function renderEntry() {
    ctx.fillStyle = BLACK; ctx.fillRect(0, 0, W, H);
    textC('CONGRATULATIONS', 20, ORANGE);
    textC('YOU ARE A', 40); textC('TETRIS MASTER.', 52);
    textC('PLEASE ENTER YOUR NAME', 72);
    box(24, 92, 208, 66);
    scoreTable(entry.list, 100, entry.rank);
    textC('UP/DOWN: LETTER', 168, GRAY);
    textC('START: OK', 180, GRAY);
    textC('TAP: KEYBOARD', 192, GRAY);
  }

  let bgPat = null;
  function render() {
    syncLayout();
    applyView();
    ctx.setTransform(1, 0, 0, 1, -view.x, -view.y);
    if (!bgPat) bgPat = ctx.createPattern(bg, 'repeat');
    ctx.fillStyle = bgPat; ctx.fillRect(view.x, view.y, view.w, view.h);
    if (mode === 'title') renderTitle();
    else if (mode === 'menu') renderMenu();
    else if (mode === 'play') renderPlay();
    else if (mode === 'entry') renderEntry();
  }

  // ================= Hauptschleife =================
  let last = performance.now(), acc = 0;
  function loop(t) {
    acc += Math.min(250, t - last);
    last = t;
    while (acc >= STEP) { update(); acc -= STEP; }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (mode === 'play' && !paused && phase !== 'dead') paused = true;
      Snd.stopMusic();
    }
  });

  // ================= Layout =================
  // Sichtbarer Ausschnitt des 256x224-Bildes. Hochformat im Spiel: Zoom auf Spielfeld + rechte Spalte.
  let view = { x: 0, y: 12, w: 256, h: 204 }, elW = 256, elH = 204, portrait = true, layoutKey = '';
  function applyView() {
    const [cx, cy, cw, ch] = isCompact() ? [90, 9, 92, 205] : portrait && mode === 'play' ? [88, 12, 168, 204] : [0, 12, 256, 204];
    const s = Math.min(elW / cw, elH / ch);
    const w = Math.max(1, Math.round(elW / s)), h = Math.max(1, Math.round(elH / s));
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; ctx.imageSmoothingEnabled = false; bgPat = null; }
    view = { x: Math.round(cx + (cw - w) / 2), y: Math.round(cy + (ch - h) / 2), w, h };
  }
  function isCompact() { return portrait && mode === 'play' && ctrlMode === 'touch'; }
  function syncLayout() {
    const key = ctrlMode + (mode === 'play');
    if (key === layoutKey) return;
    layoutKey = key;
    document.body.classList.toggle('touch', ctrlMode === 'touch');
    document.body.classList.toggle('playing', mode === 'play');
    fit();
  }
  function fit() {
    const app = $('app'), cs = getComputedStyle(app);
    const aw = app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const touchPlay = ctrlMode === 'touch' && mode === 'play';
    const metaH = $('meta').offsetHeight;
    portrait = aw <= ah;
    if (portrait) {
      if (touchPlay) { elW = Math.floor(aw); elH = Math.floor(ah); }
      else {
        const s = Math.min(aw / 168, (ah * 0.64) / 204);
        elW = Math.floor(aw); elH = Math.floor(204 * s);
      }
    } else {
      const side = touchPlay ? 40 : Math.min(190, aw * 0.22);
      const s = Math.min((aw - 2 * side) / 256, (ah - (touchPlay ? 0 : metaH + 6)) / 204);
      elW = Math.floor(256 * s); elH = Math.floor(204 * s);
    }
    canvas.style.width = elW + 'px';
    canvas.style.height = elH + 'px';
    applyView();
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 200));
  fit();

  // iOS-Hinweis zur Installation
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (hint && isIOS && !standalone && !store.get('hintDone', false)) hint.hidden = false;

  // Online-Liste regelmäßig aktualisieren (nicht während des Spiels)
  Online.refresh(true);
  setInterval(() => { if (!document.hidden && mode !== 'play') Online.refresh(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Online.refresh(true); });

  window.__nes = {
    get state() { return { mode, phase, level, lines, score, board, cur, nextT, paused, ctrlMode, view, online: Online.list }; },
    newGame, setCtrl(m) { ctrlMode = m; store.set('ctrl', m); },
    gameOver() { gameOver(); }, setScore(v) { score = v; }, endGame,
  };
})();
