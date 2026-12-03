/* Önizleme "Masa ve Işık", the table half: the Masa scene as it was (the table turns to face you, the paper objects
   settle, the camera visits each one, the plan card turns over to "Kabul edildi"), played over the first share of a
   longer run. In the rest of the run, "dusk", the table tilts back, sinks and goes dark while isik.js lights the room
   behind it. Plain CSS 3D, no library. Without this script, or with reduced motion, the page stays the calm flat board. */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

  const run = $('[data-run]');
  const stage = $('[data-stage]');
  const rig = $('[data-rig]');
  const hero = $('[data-hero]');
  const pill = $('[data-pill]');
  const flip = $('[data-flip]');
  const bar = $('[data-progress]');
  const barWrap = bar && bar.parentElement;
  const viewEl = $('[data-view]');
  const stepsEl = $('[data-steps]');
  const steps = $$('[data-steps] li');
  const nav = pill && pill.parentElement;
  const heroButton = hero && $('.m-btn', hero);
  if (!run || !stage || !rig || !hero || !flip) return;

  // iOS Safari shows :active (the buttons' press) only on a page that listens for touches
  document.addEventListener('touchstart', () => {}, { passive: true });

  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const can3d = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transform-style', 'preserve-3d');

  /* ---------- the still life ---------- */
  const TABLE_W = 1100;
  const TABLE_H = 700;
  const INTRO_MS = 1400;
  const SMOOTH_S = 0.11; // scroll inertia: the table is heavy
  const POINTER_DEG = { x: 3.2, y: 2.4 };

  // [x, y, rotation°, resting z] on the table, from its centre; s = scattered (first screen), c = composed (overhead)
  const LAYOUT = {
    note:   { s: [-300, -30, 13, 2],  c: [-285, -40, 7, 2] },
    answer: { s: [-400, -95, -15, 6], c: [-330, -150, -3, 6] },
    match:  { s: [-110, 235, 11, 4],  c: [-345, 178, 2, 4] },
    ilk:    { s: [395, 215, 14, 4],   c: [345, 168, 3, 4] },
    plan:   { s: [120, 100, -11, 8],  c: [20, 65, -1.5, 8] },
    tea:    { s: [300, -205, 0, 1],   c: [352, -172, 0, 1] },
    cup:    { s: [-35, -250, 0, 1],   c: [40, -238, 0, 1] },
  };
  const ORDER = ['answer', 'note', 'match', 'ilk', 'plan', 'cup', 'tea'];
  const SETTLE_DELAY = { answer: 0, note: 0, match: 1, ilk: 2, plan: 3, cup: 4, tea: 5 };

  /* ---------- the run, in screens (1 screen = 100lvh = the stage's own height) ----------
     The one table the scene is timed by: each stop holds still long enough to read, with a short move between two.
     Every threshold below is derived from it (t = share of the scene, 0..1). */
  const MASA_STOPS = [
    ['hero', 0.8], ['toAnswer', 0.4], ['answer', 1.1], ['toMatch', 0.4], ['match', 1.0], ['toIlk', 0.4], ['ilk', 1.0],
    ['toPlan', 0.4], ['plan', 0.8], ['flip', 0.4], ['kabul', 1.1], ['exit', 0.2],
  ];
  const DUSK_SCREENS = 0.6; // after the scene: the table goes dark while isik.js lights the room
  const SCENE_SCREENS = MASA_STOPS.reduce((sum, [, len]) => sum + len, 0);
  const RUN_SPAN_SCREENS = SCENE_SCREENS + DUSK_SCREENS; // the run scrolls this far; it is one screen taller
  // the scene plays over SHARE of the run, the rest is dusk (isik.js reads it from data-share)
  const SHARE = SCENE_SCREENS / RUN_SPAN_SCREENS;
  const sc = (screens) => screens / SCENE_SCREENS; // a length in screens as a share of the scene
  const STOP = Object.fromEntries(MASA_STOPS.map(([name, len], i) => {
    const from = MASA_STOPS.slice(0, i).reduce((sum, [, l]) => sum + l, 0);
    return [name, [sc(from), sc(from + len)]];
  }));
  const middle = (name) => (STOP[name][0] + STOP[name][1]) / 2;
  // the paper objects settle into place over the first half of the answer stop: start, stagger per SETTLE_DELAY, length
  const SETTLE = { from: sc(0.16), delay: sc(0.06), len: sc(1.28) };
  // when each object is lifted toward the camera: [from, to, height px], a little wider than its stop
  const SPOT_PAD = sc(0.16);
  const spotOf = (first, last, height) => [STOP[first][0] - SPOT_PAD, STOP[last][1] + SPOT_PAD, height];
  const SPOT = { answer: spotOf('answer', 'answer', 80), note: spotOf('answer', 'answer', 58), match: spotOf('match', 'match', 80), ilk: spotOf('ilk', 'ilk', 70), plan: spotOf('plan', 'kabul', 46) };
  // the note slides out from under the answer while it is lifted
  const NOTE_OUT = [STOP.answer[0] + sc(0.08), STOP.toMatch[1] - sc(0.08)];
  const LIKE_AT = STOP.answer[0] + sc(0.3); // the heart fills a third of a screen into the answer
  const STEP_AT = ['toAnswer', 'toMatch', 'toIlk', 'toPlan'].map(middle);
  const HERO_FADE = sc(0.32); // the first screen's words fade once the hero stop is over
  const PILL_AT = STOP.hero[1] + HERO_FADE / 2; // the header button takes over from the first button mid-fade
  // the plan card turns over in time, not with the scroll: crossing into the flip stop plays it whole
  const FLIP_AT = STOP.flip[0];
  const FLIP_MS = 700;
  // dusk: the table tilts back (deg), shrinks (share of zoom), sinks (share of the screen) and goes dark, in step with
  // the room (isik.js): it dims over darkTo of the dusk and fades between fadeFrom and fadeTo, so it never stands
  // bright on a room that is already night
  const DUSK = { tilt: 30, shrink: 0.24, sink: 0.07, dim: 0.8, darkTo: 0.68, fadeFrom: 0.22, fadeTo: 0.75, desat: 0.2 };
  // portrait tablets get the phone camera: sized by the width, the table would leave a third of the screen empty there
  const NARROW_W = 720;
  const NARROW_ASPECT = 0.85;
  const BAR_FROM = STOP.hero[1]; // the progress line shows once the scene has started, not across the first screen's table

  /* ---------- small maths ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };
  const inOut = (u) => { const x = clamp(u); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const outCubic = (u) => 1 - Math.pow(1 - clamp(u), 3);
  const windowed = (t, a, b, ramp = 0.05) => smooth((t - a) / ramp) * (1 - smooth((t - (b - ramp)) / ramp));
  const r2 = (v) => Math.round(v * 100) / 100;

  // inline styles are written only when their value changes
  let written = new WeakMap();
  const put = (el, prop, value) => {
    if (!el) return;
    let seen = written.get(el);
    if (!seen) { seen = {}; written.set(el, seen); }
    if (seen[prop] === value) return;
    seen[prop] = value;
    el.style[prop] = value;
  };

  /* ---------- vessels: rings stacked in depth read as glass and ceramic from any angle ---------- */
  const ring = (cls, d, z, extra = '') => {
    const el = document.createElement('div');
    el.className = `m-ring m-ring--${cls}`;
    el.style.width = `${d}px`;
    el.style.height = `${d}px`;
    el.style.transform = `translate(-50%, -50%) ${extra}translateZ(${z}px)`;
    return el;
  };
  // ince belli: wide foot, narrow waist, flared lip
  const TULIP = [[0, 50], [12, 55], [28, 47], [44, 39], [56, 43], [70, 53], [84, 63], [92, 69]];
  const tulipAt = (z) => {
    for (let i = 1; i < TULIP.length; i += 1) {
      const [z1, d1] = TULIP[i];
      const [z0, d0] = TULIP[i - 1];
      if (z <= z1) return lerp(d0, d1, (z - z0) / (z1 - z0));
    }
    return TULIP[TULIP.length - 1][1];
  };
  const TEA_LEVEL = 66;
  const buildTea = (host) => {
    const frag = document.createDocumentFragment();
    frag.append(ring('base', 46, 2));
    // the empty glass above the tea is stacked twice as close, so its faint rings merge into one wall
    for (let z = 5; z <= 90; z += z < TEA_LEVEL ? 3.5 : 1.75) {
      if (Math.abs(z - TEA_LEVEL) < 1.8) continue;
      frag.append(ring(z < TEA_LEVEL ? 'tea' : 'glass', r2(tulipAt(z)), z));
    }
    frag.append(ring('teatop', r2(tulipAt(TEA_LEVEL) - 3), TEA_LEVEL));
    frag.append(ring('rim', 69, 92));
    host.append(frag);
  };
  const buildCup = (host) => {
    const frag = document.createDocumentFragment();
    for (let z = 2; z <= 44; z += 3) frag.append(ring('cer', r2(lerp(70, 88, z / 44)), z));
    for (let z = 14; z <= 36; z += 3) frag.append(ring('handle', 0, z, 'translateX(52px) '));
    frag.append(ring('coffee', 78, 46));
    frag.append(ring('rim', 88, 48));
    host.append(frag);
    $$('.m-ring--handle', host).forEach((el) => { el.style.width = '28px'; el.style.height = '13px'; });
  };

  /* ---------- state ---------- */
  const objs = {};
  const shadows = {};
  ORDER.forEach((name) => {
    objs[name] = $(`[data-obj="${name}"]`);
    shadows[name] = $(`[data-shadow="${name}"]`);
  });
  if (ORDER.some((name) => !objs[name])) return;
  const answerEl = objs.answer;
  const sizes = {};
  const view = { vw: 0, vh: 0, vis: 0, narrow: false, runTop: 0, runSpan: 1, keys: [] };
  const live = { t: 0, target: 0, flip: 0, flipTo: 0, mx: 0, my: 0, tmx: 0, tmy: 0, liked: false, flipping: false, dusk: 0, step: -1, pill: false, heroGone: false, heroFading: false, last: 0, crowded: false, bar: false };
  let enabled = false;
  let built = false;
  let probe = null;
  let introStart = 0;
  let raf = 0;

  // the stage is the large viewport; a phone's toolbar may cover its foot. A hidden 100svh box tells how much is
  // always visible (it does not change while the toolbar slides)
  const visibleHeight = () => {
    if (!probe) {
      probe = document.createElement('div');
      probe.className = 'm-probe';
      probe.setAttribute('aria-hidden', 'true');
      document.body.append(probe);
    }
    return Math.min(view.vh, probe.offsetHeight || view.vh);
  };

  const measure = () => {
    view.vw = stage.clientWidth || innerWidth;
    view.vh = stage.clientHeight || innerHeight;
    view.vis = visibleHeight();
    view.narrow = view.vw < NARROW_W || view.vw / view.vh < NARROW_ASPECT;
    const rect = run.getBoundingClientRect();
    view.runTop = rect.top + scrollY;
    view.runSpan = Math.max(1, run.offsetHeight - view.vh);
    view.heroBottom = hero.offsetTop + hero.offsetHeight;
    ORDER.forEach((name) => {
      const el = objs[name];
      sizes[name] = { w: el.offsetWidth, h: el.offsetHeight };
      const sh = shadows[name];
      if (sh) { sh.style.width = `${sizes[name].w}px`; sh.style.height = `${sizes[name].h}px`; }
    });
    view.keys = cameraKeys();
    // where the step label sits, to keep it off a card that passes under it
    view.label = stepsEl ? stepsEl.getBoundingClientRect() : null;
  };

  /* camera: tilt and turn of the table, the point it centres on, zoom, and a screen offset */
  const cameraKeys = () => {
    const { vw, vh, vis, narrow } = view;
    const head = narrow ? 64 : 84;
    const overview = Math.min((vw * 0.92) / 1150, ((vh - head) * 0.86) / 760);
    const fit = (name, k = 1) => {
      const { w, h } = sizes[name];
      const z = narrow ? Math.min((vw * 0.8) / w, (vh * 0.44) / h) : Math.min((vw * 0.3) / w, (vh * 0.4) / h);
      return clamp(z * k, 0.5, narrow ? 1.1 : 1.25);
    };
    // first screen: the table enters from the side, with the plan card (and its button) whole on screen. On a phone it
    // is placed in the visible part (vis): as on a screen vis tall, moved up by half the part a toolbar may cover
    const hero = narrow
      ? { tilt: 64, spin: -13, f: [50, 10], zoom: 0.56 * clamp(vw / 390, 0.82, 1.2), ox: 0,
        oy: Math.max(vis * (vw / vis > 0.6 ? 0.2 : 0.3), view.heroBottom - vis * 0.5 + 130) - (vh - vis) / 2 }
      : { tilt: 62, spin: -14, f: [-40, 0], zoom: overview * 0.96, ox: vw * 0.17, oy: vh * 0.17 };
    const end = narrow
      ? { tilt: 7, spin: 0, f: 'plan', zoom: fit('plan', 0.92), ox: 0, oy: -vh * 0.03 }
      : { tilt: 7, spin: 0, f: [0, 0], zoom: overview * 1.04, ox: 0, oy: vh * 0.02 };
    const dy = narrow ? -vh * 0.04 : 0;
    // the camera holds on each stop (only a slight tilt and zoom inside it) and moves between stops
    return [
      { t: 0, ...hero },
      { t: STOP.answer[0], tilt: 40, spin: -6, f: 'answer', zoom: fit('answer'), ox: 0, oy: dy },
      { t: STOP.answer[1], tilt: 34, spin: -4, f: 'answer', zoom: fit('answer', 1.05), ox: 0, oy: dy },
      { t: STOP.match[0], tilt: 30, spin: -2, f: 'match', zoom: fit('match', 0.9), ox: 0, oy: dy },
      { t: STOP.match[1], tilt: 28, spin: -1, f: 'match', zoom: fit('match', 0.95), ox: 0, oy: dy },
      { t: STOP.ilk[0], tilt: 24, spin: 2, f: 'ilk', zoom: fit('ilk', 0.95), ox: 0, oy: dy },
      { t: STOP.ilk[1], tilt: 22, spin: 1.5, f: 'ilk', zoom: fit('ilk'), ox: 0, oy: dy },
      { t: STOP.plan[0], tilt: 15, spin: 0, f: 'plan', zoom: fit('plan', 0.92), ox: 0, oy: dy },
      { t: STOP.kabul[1], tilt: 11, spin: 0, f: 'plan', zoom: fit('plan', 0.92), ox: 0, oy: dy },
      { t: 1, ...end },
    ];
  };

  /* ---------- one frame ---------- */
  const objectState = (name, t, intro, turn) => {
    const { s, c } = LAYOUT[name];
    const settle = inOut((t - SETTLE.from - SETTLE_DELAY[name] * SETTLE.delay) / SETTLE.len);
    let x = lerp(s[0], c[0], settle);
    let y = lerp(s[1], c[1], settle);
    const r = lerp(s[2], c[2], settle);
    let lift = Math.sin(Math.PI * settle) * 34;
    const spot = SPOT[name];
    if (spot) lift += windowed(t, spot[0], spot[1]) * spot[2];
    if (name === 'note') {
      const out = windowed(t, NOTE_OUT[0], NOTE_OUT[1], 0.06);
      x += out * 58;
      y += out * 30;
    }
    if (name === 'plan') lift += Math.sin(Math.PI * turn) * 110;
    const drop = 1 - outCubic((intro - SETTLE_DELAY[name] * 0.06) / 0.7);
    lift += drop * 260;
    return { x, y, r, z: c[3] + lift, lift };
  };

  const camera = (t, pos) => {
    const keys = view.keys;
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i += 1;
    const a = keys[i];
    const b = keys[i + 1];
    const u = inOut((t - a.t) / (b.t - a.t));
    const focus = (k) => (typeof k.f === 'string' ? [pos[k.f].x, pos[k.f].y] : k.f);
    const fa = focus(a);
    const fb = focus(b);
    return {
      tilt: lerp(a.tilt, b.tilt, u), spin: lerp(a.spin, b.spin, u), zoom: lerp(a.zoom, b.zoom, u),
      ox: lerp(a.ox, b.ox, u), oy: lerp(a.oy, b.oy, u), fx: lerp(fa[0], fb[0], u), fy: lerp(fa[1], fb[1], u),
    };
  };

  const paint = (raw, intro, flipped) => {
    const t = clamp(raw / SHARE);
    const dusk = SHARE < 1 ? clamp((raw - SHARE) / (1 - SHARE)) : 0;
    const dk = inOut(dusk);
    const turn = inOut(flipped);
    const pos = {};
    ORDER.forEach((name) => { pos[name] = objectState(name, t, intro, turn); });

    const cam = camera(t, pos);
    const tilt = cam.tilt + (1 - outCubic(intro)) * 14 + live.my + dk * DUSK.tilt;
    const zoom = cam.zoom * (1 - dk * DUSK.shrink);
    const oy = cam.oy + dk * view.vh * DUSK.sink;
    put(rig, 'transform', `translate3d(${r2(cam.ox)}px, ${r2(oy)}px, 0) scale(${r2(zoom * 1000) / 1000}) rotateY(${r2(live.mx)}deg) rotateX(${r2(tilt)}deg) rotateZ(${r2(cam.spin)}deg) translate(${r2(-cam.fx)}px, ${r2(-cam.fy)}px)`);

    ORDER.forEach((name) => {
      const p = pos[name];
      const cx = p.x + TABLE_W / 2;
      const cy = p.y + TABLE_H / 2;
      put(objs[name], 'transform', `translate3d(${r2(cx)}px, ${r2(cy)}px, ${r2(p.z)}px) rotateZ(${r2(p.r)}deg) translate(-50%, -50%)`);
      const sh = shadows[name];
      if (!sh) return;
      const vessel = name === 'tea' || name === 'cup';
      const reach = p.lift + (vessel ? 46 : 3);
      const spread = 1 + reach / 520;
      put(sh, 'transform', `translate3d(${r2(cx + reach * 0.34)}px, ${r2(cy + reach * 0.46)}px, 0.5px) rotateZ(${r2(p.r)}deg) translate(-50%, -50%) scale(${r2(spread * 100) / 100})`);
      put(sh, 'opacity', String(r2(clamp(0.62 - p.lift / 300, 0.14, 0.62))));
    });

    put(flip, 'transform', `rotateY(${r2(-turn * 180)}deg)`);
    // while the card stands on its edge, the vessels go flat so the card's plane cannot cut through their rings
    const flipping = turn > 0.001 && turn < 0.999;
    if (flipping !== live.flipping) {
      live.flipping = flipping;
      objs.tea.toggleAttribute('data-flat', flipping);
      objs.cup.toggleAttribute('data-flat', flipping);
    }

    const fade = smooth((t - STOP.hero[1]) / HERO_FADE);
    put(hero, 'opacity', String(r2(1 - fade)));
    put(hero, 'transform', `translate3d(0, ${r2(-fade * 70 + (1 - outCubic(intro * 1.6)) * 14)}px, 0)`);
    const fading = fade > 0.5;
    if (fading !== live.heroFading) { live.heroFading = fading; hero.toggleAttribute('data-fading', fading); }
    const gone = fade > 0.98;
    if (gone !== live.heroGone) { live.heroGone = gone; hero.toggleAttribute('data-gone', gone); }

    const liked = t > LIKE_AT;
    if (liked !== live.liked) { live.liked = liked; answerEl.toggleAttribute('data-liked', liked); }

    paintDusk(dusk, dk);

    let step = -1;
    STEP_AT.forEach((at, i) => { if (t >= at) step = i; });
    if (dusk > 0.04) step = -1;
    if (step !== live.step) {
      live.step = step;
      steps.forEach((li, i) => li.toggleAttribute('data-on', i === step));
    }
    setCrowded(step >= 0 && crowdedLabel(step));
    put(bar, 'transform', `scaleX(${r2(t)})`);
    const barOn = t > BAR_FROM && !live.crowded;
    if (barWrap && barOn !== live.bar) { live.bar = barOn; barWrap.toggleAttribute('data-on', barOn); }
    setPill(t > PILL_AT);
  };

  // a card passing under the step label (on a phone, the next card below the one in focus) hides the label and the
  // progress line for that moment, so they never sit on top of it
  const FOCUS = ['answer', 'match', 'ilk', 'plan'];
  const crowdedLabel = (step) => {
    const box = view.label;
    if (!box) return false;
    return ORDER.some((name) => {
      if (name === FOCUS[step] || name === 'note') return false;
      const r = objs[name].getBoundingClientRect();
      return r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < view.vh;
    });
  };
  const setCrowded = (on) => {
    if (on === live.crowded) return;
    live.crowded = on;
    stage.toggleAttribute('data-crowded', on);
  };

  // the table goes dark and fades with the room; the light behind it (isik.js) is what is left
  const paintDusk = (dusk, dk) => {
    if (!viewEl) return;
    if (dusk <= 0) {
      if (live.dusk !== 0) {
        [viewEl, barWrap].forEach((el) => { if (el) { el.style.opacity = ''; el.style.filter = ''; } });
        written.delete(viewEl);
        if (barWrap) written.delete(barWrap);
      }
      live.dusk = 0;
      return;
    }
    live.dusk = dusk;
    const dim = 1 - smooth(dusk / DUSK.darkTo) * DUSK.dim;
    put(viewEl, 'filter', `brightness(${r2(dim)}) saturate(${r2(1 - dk * DUSK.desat)})`);
    put(viewEl, 'opacity', String(r2(1 - smooth((dusk - DUSK.fadeFrom) / (DUSK.fadeTo - DUSK.fadeFrom)))));
    put(barWrap, 'opacity', String(r2(1 - smooth(dusk / 0.3))));
  };

  const setPill = (on) => {
    if (!pill || on === live.pill) return;
    live.pill = on;
    // the pill sits at the right edge out of the flow; the link beside it slides over to make room
    if (nav) {
      if (on) nav.style.setProperty('--pill-w', `${pill.offsetWidth}px`);
      nav.toggleAttribute('data-pill', on);
    }
    pill.toggleAttribute('data-on', on);
    pill.tabIndex = on ? 0 : -1;
    if (on) pill.removeAttribute('aria-hidden'); else pill.setAttribute('aria-hidden', 'true');
  };

  const readScroll = () => clamp((scrollY - view.runTop) / view.runSpan);
  const flipTarget = () => (clamp(live.t / SHARE) >= FLIP_AT ? 1 : 0);

  const frame = (now) => {
    raf = 0;
    if (!enabled) return;
    const dt = Math.min(0.05, (now - (live.last || now)) / 1000);
    live.last = now;
    const k = 1 - Math.exp(-dt / SMOOTH_S);
    live.t += (live.target - live.t) * k;
    live.mx += (live.tmx - live.mx) * k * 0.8;
    live.my += (live.tmy - live.my) * k * 0.8;
    if (Math.abs(live.target - live.t) < 0.0002) live.t = live.target;
    // the card turns at a steady pace toward its side of the flip stop, whatever the scroll does meanwhile
    live.flipTo = flipTarget();
    const turnStep = (dt * 1000) / FLIP_MS;
    live.flip = live.flipTo > live.flip ? Math.min(live.flipTo, live.flip + turnStep) : Math.max(live.flipTo, live.flip - turnStep);
    const intro = clamp((now - introStart) / INTRO_MS);
    paint(live.t, intro, live.flip);
    const moving = live.t !== live.target || live.flip !== live.flipTo || Math.abs(live.tmx - live.mx) > 0.01 || Math.abs(live.tmy - live.my) > 0.01 || intro < 1;
    if (moving) raf = requestAnimationFrame(frame);
    else live.last = 0;
  };
  const wake = () => { if (enabled && !raf) raf = requestAnimationFrame(frame); };

  /* ---------- input ---------- */
  const onScroll = () => { live.target = readScroll(); wake(); };
  const onResize = () => { if (!enabled) return; measure(); live.target = readScroll(); wake(); };
  // isik.js asks for this after a jump to the closing (#l-title): no glide through the whole scene
  const onJump = () => {
    if (!enabled) return;
    measure();
    live.target = readScroll();
    live.t = live.target;
    live.flipTo = flipTarget();
    live.flip = live.flipTo;
    wake();
  };
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return;
    live.tmx = ((e.clientX / view.vw) - 0.5) * 2 * POINTER_DEG.x;
    live.tmy = ((e.clientY / view.vh) - 0.5) * 2 * POINTER_DEG.y;
    wake();
  };
  const onLeave = (e) => { if (e.relatedTarget) return; live.tmx = 0; live.tmy = 0; wake(); };
  // the first screen's words stay in the page for keyboards and readers once faded; focus in them brings them back
  const onHeroFocus = () => {
    if (!enabled || !(live.heroFading || live.heroGone)) return;
    scrollTo(0, 0);
    dispatchEvent(new Event('masa-jump'));
  };

  /* ---------- modes ---------- */
  const styled = () => [rig, hero, flip, bar, ...ORDER.map((n) => objs[n]), ...ORDER.map((n) => shadows[n])].filter(Boolean);

  const enable = () => {
    if (enabled) return;
    enabled = true;
    if (!built) { buildTea(objs.tea); buildCup(objs.cup); built = true; }
    // the run's length comes from the stop table (masa.css falls back to the same length; isik.js reads the share)
    root.style.setProperty('--m-run-h', String(Math.round((RUN_SPAN_SCREENS + 1) * 1000) / 1000));
    run.setAttribute('data-share', String(SHARE));
    root.classList.add('is-3d');
    measure();
    live.target = readScroll();
    live.t = live.target;
    live.flipTo = flipTarget();
    live.flip = live.flipTo;
    live.last = 0;
    introStart = performance.now();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize, { passive: true });
    addEventListener('masa-jump', onJump);
    addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('mouseout', onLeave, { passive: true });
    hero.addEventListener('focusin', onHeroFocus);
    wake();
  };

  const disable = () => {
    if (!enabled) return;
    enabled = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    removeEventListener('masa-jump', onJump);
    removeEventListener('pointermove', onPointer);
    document.removeEventListener('mouseout', onLeave);
    hero.removeEventListener('focusin', onHeroFocus);
    root.classList.remove('is-3d');
    styled().forEach((el) => { el.style.transform = ''; el.style.opacity = ''; });
    [viewEl, barWrap].forEach((el) => { if (el) { el.style.opacity = ''; el.style.filter = ''; } });
    written = new WeakMap();
    if (barWrap) barWrap.removeAttribute('data-on');
    stage.removeAttribute('data-crowded');
    live.bar = false;
    live.crowded = false;
    live.dusk = 0;
    hero.removeAttribute('data-gone');
    hero.removeAttribute('data-fading');
    live.heroGone = false;
    live.heroFading = false;
    setPill(Boolean(heroButton) && heroButton.getBoundingClientRect().bottom < 0);
  };

  const choose = () => { if (can3d && !reduceQuery.matches) enable(); else disable(); };

  // calm mode: the header button appears once the first button has scrolled away
  if (heroButton && pill && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (enabled) return;
      setPill(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(heroButton);
  }

  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', choose);
  else if (reduceQuery.addListener) reduceQuery.addListener(choose);
  choose();
})();
