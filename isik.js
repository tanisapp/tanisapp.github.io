/* Önizleme "Masa ve Işık", the light half. After the plan card turns over, masa.js darkens the table ("dusk"); a warm
   light leaks out from under it and splits in two: a rose one that settles bottom left ("sen") and a wine one top right
   ("o"). Scrolling on, they flow toward each other, swirl once and meet in the middle as one warm light, with the
   closing in front of it. Behind them, huge faint serif words in turn: sen · o · ortası · olur.
   Bare WebGL (one full-screen triangle, a small warped-noise shader). Without WebGL the same lights are soft CSS
   gradients moved by transform. Runs only on top of Masa's html.is-3d (so never with reduced motion or without 3D).
   Nothing is stored or sent. */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

  const run = $('[data-run]');
  const lrun = $('[data-light]');
  const canvas = $('[data-canvas]');
  const sky = $('[data-sky]');
  const header = $('[data-top]');
  const close = $('[data-close]');
  if (!run || !lrun || !canvas || !close) return;
  const stageEl = $('.l-stage', lrun);
  const words = $$('[data-word]', lrun);
  const ticks = $$('[data-tick]', lrun);
  const ticker = $('.l-ticker', lrun);
  const glows = { sen: $('.l-glow--sen', sky || undefined), o: $('.l-glow--o', sky || undefined), one: $('.l-glow--one', sky || undefined) };
  const metas = $$('meta[name="theme-color"]');
  const metaDefaults = metas.map((m) => m.getAttribute('content'));

  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const COARSE = matchMedia('(pointer: coarse)').matches;
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  /* ---------- tuning ---------- */
  const NIGHT = '#120A0D';
  const COLORS = {
    bg: NIGHT,
    sen: '#FF8FA6', // gül
    o: '#9A1238', // bordo, lit from within
    one: '#FFA176', // the warm light they make
  };
  // the room on its way down: it starts as the page itself (no seam when the canvas comes up), passes a warm rose-brown
  // about as dark as the dimmed table (so the table never stands as a pale slab on the night) and ends in the night.
  // On a dark page it only deepens: it must not brighten on the way to night.
  const ROOM = {
    light: [rgb('#FBF3F4'), rgb('#9C6468')],
    dark: [rgb('#1C1114'), rgb('#170D10')],
  };
  const NIGHT_RGB = rgb(COLORS.bg);
  const SMOOTH_S = 0.11; // same inertia as the table
  const SCALE_START = COARSE ? 0.4 : 0.55; // buffer scale in CSS px: the light is soft, a small buffer upscales cleanly
  const SCALE_FLOOR = 0.26;
  const FRAME_MS_COARSE = 30; // while scrolling on a phone
  const IDLE_FRAME_MS = 50; // the slow breathing when nothing scrolls: 20 frames a second is plenty for it
  const IDLE_STOP_MS = 15000; // and after a while without scrolling it holds still (scrolling wakes it)
  const SLOW_FRAME_MS = 26;
  const SLOW_OVER_CADENCE = 1.5; // a frame is slow against the device's own rate (a 30 fps phone is not a slow GPU)
  const BUFFER_KEEP = 0.15; // a phone's toolbar changes the height a little: keep the buffer, CSS stretches it
  // the header turns to light ink (over its own dark fade) as soon as the room is clearly going down: mid-tone grounds
  // read badly with either ink, so it does not wait for the room to be dark
  const HEAD_TONE_LUM = 0.45;
  const LIGHT_AFTER_MS = 1600; // after the first paint and the table's entrance (masa.js INTRO_MS)
  const LIGHT_IDLE_MS = 1500;
  const GLOW_BOX = 60 / 110; // the CSS glows are drawn in a 60vmax box and scaled up (110vmax look, smaller layers)
  // light positions in screen units, (0,0) bottom left, (1,1) top right
  const UNDER = { sen: [0.45, 0.36], o: [0.55, 0.4] }; // under the sinking table
  const CORNER = { sen: [0.15, 0.16], o: [0.85, 0.84] };
  const MID = [0.5, 0.5];
  const CLOSE_DROP = 0.12; // with the closing in front, the met light settles a little lower than the words
  /* the light run, in screens (1 screen = 100lvh = the stage's own height): each word holds for a screen, with a short
     cross-fade between two, then the closing. The thresholds below (lt = share of the light run, 0..1) come from it */
  const LIGHT_STOPS = [
    ['sen', 1.0], ['toO', 0.4], ['o', 1.0], ['toOrtasi', 0.4], ['ortasi', 1.0], ['toOlur', 0.4], ['olur', 1.0],
    ['toClose', 0.5], ['close', 1.0],
  ];
  const LIGHT_SCREENS = LIGHT_STOPS.reduce((sum, [, len]) => sum + len, 0);
  const ls = (screens) => screens / LIGHT_SCREENS; // a length in screens as a share of the light run
  const LSTOP = Object.fromEntries(LIGHT_STOPS.map(([name, len], i) => {
    const from = LIGHT_STOPS.slice(0, i).reduce((sum, [, l]) => sum + l, 0);
    return [name, [ls(from), ls(from + len)]];
  }));
  // a word fades in over the move before its stop and out over the move after it (screens from the move's ends)
  const WORD_IN = { first: ls(0.134), after: ls(0.07), before: ls(0.03) };
  const WORD_OUT = { after: ls(0.04), before: ls(0.06) };
  const wordIn = (move, stop) => (move ? [LSTOP[move][0] + WORD_IN.after, LSTOP[stop][0] - WORD_IN.before] : [0, WORD_IN.first]);
  const wordOut = (stop, move) => [LSTOP[stop][1] + WORD_OUT.after, LSTOP[move][1] - WORD_OUT.before];
  // the big words: fade in [a, b], fade out [c, d]; which light each one rides
  const WORDS = {
    sen: { in: wordIn(null, 'sen'), out: wordOut('sen', 'toO'), ride: 'sen' },
    o: { in: wordIn('toO', 'o'), out: wordOut('o', 'toOrtasi'), ride: 'o' },
    ortasi: { in: wordIn('toOrtasi', 'ortasi'), out: wordOut('ortasi', 'toOlur'), ride: 'mid' },
    olur: { in: wordIn('toOlur', 'olur'), out: [2, 2], ride: 'mid', rest: 0 }, // gives way to the closing
  };
  const APPROACH = [0.02, 0.6]; // the two lights travel to the middle (they meet just before "olur")
  const MERGE = [0.5, 0.7]; // and become one, with the scroll
  const CLOSE = [LSTOP.olur[1] + ls(0.03), LSTOP.close[0]]; // the closing comes up in front, whole by its stop

  /* ---------- small maths ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const mix2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const mix3 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)];
  const smooth = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };
  const span = (t, a, b) => smooth((t - a) / (b - a));
  const inOut = (u) => { const x = clamp(u); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const r2 = (v) => Math.round(v * 100) / 100;
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const css = (c) => `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)})`;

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

  const roomPair = () => (darkQuery.matches ? ROOM.dark : ROOM.light);
  // the room colour over the dusk: page, then the warm middle, then night
  const roomAt = (pre) => {
    const [page, mid] = roomPair();
    const u = smooth(pre / 0.85);
    return u < 0.5 ? mix3(page, mid, u * 2) : mix3(mid, NIGHT_RGB, (u - 0.5) * 2);
  };

  /* ---------- the state of the lights for a point in the run ----------
     pre: 0..1 over Masa's dusk (the table darkens); lt: 0..1 over the light run's sticky screen */
  const lightState = (pre, lt) => {
    const birth = smooth(pre / 0.5);
    const split = inOut((pre - 0.28) / 0.72);
    let sen = mix2(UNDER.sen, CORNER.sen, split);
    let o = mix2(UNDER.o, CORNER.o, split);
    let radius = lerp(0.12, 0.3, split);
    const closeIn = span(lt, CLOSE[0], CLOSE[1]);
    // the closing sits in front of the light: it settles, spreads a little and sinks below the words
    const power = birth * lerp(0.75, 1, split) * (1 - closeIn * 0.4);
    const ap = inOut((lt - APPROACH[0]) / (APPROACH[1] - APPROACH[0]));
    const drop = closeIn * CLOSE_DROP;
    if (lt > 0) {
      // they come together on a slight curve, so they swirl once around each other before meeting
      const swirl = Math.sin(Math.PI * ap) * 0.09;
      sen = mix2(CORNER.sen, MID, ap);
      o = mix2(CORNER.o, MID, ap);
      sen = [sen[0] - swirl, sen[1] + swirl - drop];
      o = [o[0] + swirl, o[1] - swirl - drop];
      radius = lerp(0.3, 0.24, ap);
    }
    const merge = span(lt, MERGE[0], MERGE[1]);
    return {
      sen, o, radius, power, merge, closeIn,
      one: [MID[0], MID[1] - drop],
      oneRadius: lerp(0.22, 0.4, merge) + closeIn * 0.1,
      onePower: merge * (1 - closeIn * 0.4),
      // the canvas comes up while it is still the page colour, so its arrival has no edge; the colour does the dusk
      sky: smooth(pre / 0.3),
      bg: roomAt(pre),
    };
  };

  /* ---------- the light: one full-screen triangle, warped noise around two soft lights ---------- */
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = [
    // phones may run mediump as 16-bit floats; the noise and the time need more where the device has it
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 r,oc;uniform float t,rad,mg,orad,opw;uniform vec3 A,B,bg,ca,cb,cw;',
    // a hash with small multipliers: no overflow, even at 16 bits
    'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
    'float fb(vec2 p){float v=0.,w=.5;mat2 R=mat2(1.6,1.2,-1.2,1.6);',
    ' for(int i=0;i<4;i++){v+=w*n(p);p=R*p;w*=.5;}return v;}',
    'float glow(vec2 w,vec2 c,float k,float s){vec2 d=w-vec2(c.x*k,c.y);return exp(-dot(d,d)/(s*s));}',
    'void main(){',
    ' vec2 u=gl_FragCoord.xy/r;float k=r.x/r.y;vec2 p=vec2(u.x*k,u.y);',
    ' float T=t*.05;',
    /* the room's air: a slow warp, so the lights have smoky, moving edges */
    ' vec2 q=vec2(fb(p*1.5+vec2(0.,-T*1.2)),fb(p*1.5+vec2(5.2,1.3+T)));',
    ' vec2 w=p+(q-.5)*.26;',
    ' float v=fb(w*2.1+q*1.4+vec2(T*.4,-T*1.6));',
    ' float tex=.62+.76*v;',
    ' float ga=glow(w,A.xy,k,rad)*A.z*tex;',
    ' float gb=glow(w,B.xy,k,rad)*B.z*tex;',
    ' float meet=sqrt(ga*gb);',
    ' float gw=glow(w,oc,k,orad)*opw*(.8+.4*v);',
    ' float keep=1.-.72*mg;',
    ' vec3 L=ca*ga*keep+cb*gb*1.25*keep+cw*(meet*1.05+gw*.95);',
    ' vec3 col=bg+(1.-exp(-L*1.15))*(1.-bg);',
    /* a little vignette and grain, so the night is not flat */
    ' vec2 e=u-.5;col*=1.-dot(e,e)*.55;',
    ' col+=(h(mod(gl_FragCoord.xy,512.)+fract(t*.37)*61.)-.5)*.02;',
    ' gl_FragColor=vec4(col,1.);',
    '}',
  ].join('\n');

  const createLight = (cv) => {
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    // without highp the time is kept small, or the slow drift would move in steps after a few minutes
    const timeOf = hp && hp.precision > 0 ? (s) => s : (s) => s % 256;
    const shader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(sh)}`);
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`program: ${gl.getProgramInfoLog(prog)}`);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['r', 'oc', 't', 'rad', 'mg', 'orad', 'opw', 'A', 'B', 'bg', 'ca', 'cb', 'cw'].forEach((name) => { U[name] = gl.getUniformLocation(prog, name); });
    gl.uniform3fv(U.ca, rgb(COLORS.sen));
    gl.uniform3fv(U.cb, rgb(COLORS.o));
    gl.uniform3fv(U.cw, rgb(COLORS.one));

    let scale = SCALE_START;
    // a new buffer size clears the drawing: the caller draws again at once
    const resize = () => {
      const w = Math.max(1, Math.ceil(innerWidth * scale));
      const h = Math.max(1, Math.ceil(innerHeight * scale));
      const keep = COARSE && cv.width === w && cv.height > 1 && Math.abs(h - cv.height) / cv.height < BUFFER_KEEP;
      if (!keep && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, cv.width, cv.height);
    };
    resize();

    const draw = (time, s) => {
      gl.uniform2f(U.r, cv.width, cv.height);
      gl.uniform2f(U.oc, s.one[0], s.one[1]);
      gl.uniform1f(U.t, timeOf(time));
      gl.uniform1f(U.rad, s.radius);
      gl.uniform1f(U.mg, s.merge);
      gl.uniform1f(U.orad, s.oneRadius);
      gl.uniform1f(U.opw, s.onePower);
      gl.uniform3fv(U.bg, s.bg);
      gl.uniform3f(U.A, s.sen[0], s.sen[1], s.power);
      gl.uniform3f(U.B, s.o[0], s.o[1], s.power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // one hidden draw now, so the GPU finishes its shader work here and not at the start of the dusk
    draw(0, lightState(0, 0));

    return {
      resize,
      draw,
      // called when frames run slow: draw fewer pixels
      lower: () => {
        if (scale <= SCALE_FLOOR) return false;
        scale = Math.max(SCALE_FLOOR, scale * 0.75);
        resize();
        return true;
      },
    };
  };

  /* ---------- the scene ---------- */
  const view = { vw: 0, vh: 0, fit: 1, duskStart: 0, lStart: 0, lEnd: 1, wordW: {} };
  const fresh = () => ({ y: 0, ty: 0, last: 0, tone: '', night: false, canvasOn: false, skyOn: false, closeOn: false, tick: -1, words: {}, frames: 0, slow: 0, lastDraw: 0, still: 0, state: null, dusk: -1 });
  const live = fresh();
  const cadence = []; // rAF intervals before the light is on: the device's own frame rate
  let light = null;
  let noGl = false;
  let enabled = false;
  let raf = 0;
  let idle = 0;
  let soon = null;
  let born = 0;

  const docTop = (el) => el.getBoundingClientRect().top + scrollY;

  const measure = () => {
    view.vw = innerWidth;
    // the sticky stage's own height, the same one masa.js uses (innerHeight moves with a phone's toolbar)
    view.vh = (stageEl && stageEl.clientHeight) || innerHeight;
    // light sizes are in screen heights: on a tall phone screen they would fill the width, so they shrink there
    view.fit = clamp((view.vw / view.vh) * 1.35, 0.62, 1);
    const share = clamp(parseFloat(run.getAttribute('data-share')) || 1, 0.5, 1);
    const runTop = docTop(run);
    const runSpan = Math.max(1, run.offsetHeight - view.vh);
    view.duskStart = runTop + runSpan * share;
    view.lStart = docTop(lrun);
    view.lEnd = view.lStart + Math.max(1, lrun.offsetHeight - view.vh);
    words.forEach((el) => { view.wordW[el.getAttribute('data-word')] = el.offsetWidth; });
    if (light) light.resize();
  };

  const progress = (y) => ({
    pre: clamp((y - view.duskStart) / Math.max(1, view.lStart - view.duskStart)),
    lt: clamp((y - view.lStart) / Math.max(1, view.lEnd - view.lStart)),
  });

  const slowMs = () => {
    if (cadence.length < 10) return SLOW_FRAME_MS;
    const sorted = [...cadence].sort((a, b) => a - b);
    return Math.max(SLOW_FRAME_MS, sorted[sorted.length >> 1] * SLOW_OVER_CADENCE);
  };

  // screen offset (px from the centre) for a light position, pulled toward the middle and kept on screen
  const wordOffset = (name, pos) => {
    const pull = 0.62;
    let dx = (pos[0] - 0.5) * view.vw * pull;
    let dy = (0.5 - pos[1]) * view.vh * pull;
    const room = Math.max(0, view.vw / 2 - (view.wordW[name] || 0) / 2 - 16);
    dx = clamp(dx, -room, room);
    dy = clamp(dy, -view.vh * 0.3, view.vh * 0.3);
    return [dx, dy];
  };

  const paintWords = (s, lt) => {
    let current = -1;
    words.forEach((el, i) => {
      const name = el.getAttribute('data-word');
      const w = WORDS[name];
      if (!w) return;
      const fin = span(lt, w.in[0], w.in[1]);
      const fout = span(lt, w.out[0], w.out[1]);
      let op = fin * (1 - fout);
      if ('rest' in w) op *= 1 - span(lt, CLOSE[0], CLOSE[1]) * (1 - w.rest);
      if (lt <= 0) op = 0;
      if (fin > 0.5 && fout < 0.5) current = i;
      const pos = w.ride === 'mid' ? MID : s[w.ride];
      const [dx, dy] = wordOffset(name, pos);
      // each word arrives a little large and out of focus, and leaves drifting on
      const sc = 1.08 - fin * 0.08 + fout * 0.06;
      const drift = (fout - (1 - fin)) * 30;
      const blur = Math.round((1 - fin) * 14 + fout * 10); // whole pixels: fewer filter changes on a huge text layer
      const prev = live.words[name] || {};
      const next = { op: r2(op), tf: `translate(-50%, -50%) translate3d(${r2(dx)}px, ${r2(dy - drift)}px, 0) scale(${r2(sc * 1000) / 1000})`, blur: op > 0 ? blur : 0 };
      if (next.op !== prev.op) el.style.opacity = String(next.op);
      if (next.op > 0 && next.tf !== prev.tf) el.style.transform = next.tf;
      if (next.blur !== prev.blur) el.style.filter = next.blur > 0 ? `blur(${next.blur}px)` : '';
      live.words[name] = next;
    });
    if (lt > CLOSE[0]) current = 3;
    if (current !== live.tick) {
      live.tick = current;
      ticks.forEach((li, i) => li.toggleAttribute('data-on', i === current));
    }
    put(ticker, 'opacity', String(r2(span(lt, 0, 0.05) * (1 - span(lt, CLOSE[0] - 0.04, CLOSE[0] + 0.04)))));
  };

  const paintClose = (s) => {
    const c = s.closeIn;
    put(close, 'opacity', String(r2(c)));
    put(close, 'transform', `translate3d(0, ${r2((1 - c) * 28)}px, 0) scale(${r2((0.97 + c * 0.03) * 1000) / 1000})`);
    const on = c > 0.5;
    if (on !== live.closeOn) {
      live.closeOn = on;
      close.toggleAttribute('data-on', on);
      // the closing has its own button: the header's one steps aside (masa.css), out of sight and out of the tab order
      root.toggleAttribute('data-close', on);
    }
  };

  // without WebGL: three soft gradients, moved and scaled with transform
  const paintSky = (s) => {
    if (!sky) return;
    put(sky, 'opacity', String(r2(s.sky)));
    put(sky, 'backgroundColor', css(s.bg));
    const place = (el, pos, scale, op) => {
      if (!el) return;
      const x = (pos[0] - 0.5) * view.vw;
      const y = (0.5 - pos[1]) * view.vh;
      put(el, 'transform', `translate3d(${r2(x)}px, ${r2(y)}px, 0) scale(${r2((scale / GLOW_BOX) * 1000) / 1000})`);
      put(el, 'opacity', String(r2(op)));
    };
    const keep = 1 - 0.72 * s.merge;
    place(glows.sen, s.sen, s.radius / 0.3 * 0.9, s.power * keep);
    place(glows.o, s.o, s.radius / 0.3 * 0.9, s.power * keep);
    place(glows.one, s.one, s.oneRadius / 0.3 * 0.9, s.onePower);
  };

  const setTone = (s, pre, lt) => {
    // the header's own day ground fades with the room, so no pale strip stays at the top of a dark screen
    const dusk = r2(s.sky);
    if (header && dusk !== live.dusk) { live.dusk = dusk; header.style.setProperty('--l-dusk', String(dusk)); }
    const [page] = roomPair();
    const behind = lum(mix3(page, s.bg, s.sky));
    const tone = pre > 0.02 && behind < HEAD_TONE_LUM ? 'night' : 'day';
    if (tone !== live.tone) {
      live.tone = tone;
      if (header) { if (tone === 'night') header.setAttribute('data-tone', 'night'); else header.removeAttribute('data-tone'); }
      metas.forEach((m, i) => m.setAttribute('content', tone === 'night' ? NIGHT : metaDefaults[i]));
    }
    const night = lt > 0;
    if (night !== live.night) { live.night = night; root.toggleAttribute('data-night', night); }
  };

  const drawNow = (now, s) => {
    light.draw((now - born) / 1000, s);
    live.lastDraw = now;
  };

  const frame = (now) => {
    raf = 0;
    if (!enabled) return;
    const dt = Math.min(0.05, (now - (live.last || now)) / 1000);
    live.last = now;
    live.y += (live.ty - live.y) * (1 - Math.exp(-dt / SMOOTH_S));
    if (Math.abs(live.ty - live.y) < 0.5) live.y = live.ty;
    const moving = live.y !== live.ty;
    // the light is set up only when the dusk is near (or at idle time, whichever comes first)
    if (!light && !noGl && live.y > view.duskStart - view.vh * 1.5) startLight();
    const { pre, lt } = progress(live.y);
    const base = lightState(pre, lt);
    const s = { ...base, radius: base.radius * view.fit, oneRadius: base.oneRadius * view.fit };
    live.state = s;
    setTone(s, pre, lt);

    const lit = s.sky > 0.001;
    if (!lit && moving && dt > 0 && cadence.length < 40) cadence.push(dt * 1000);
    if (light) {
      if (lit !== live.canvasOn) { live.canvasOn = lit; canvas.toggleAttribute('data-on', lit); }
      put(canvas, 'opacity', String(r2(s.sky)));
      // (the idle timer itself sets the pace; the small margin keeps a slightly early frame from skipping its draw)
      const gap = moving ? (COARSE ? FRAME_MS_COARSE : 0) : IDLE_FRAME_MS - 10;
      if (lit && now - live.lastDraw >= gap) {
        // a slow device gets a smaller buffer, judged while scrolling, against its own frame rate; the smaller
        // buffer is set before this frame's draw, so no frame is shown empty
        if (moving) {
          live.frames += 1;
          if (dt * 1000 > slowMs()) live.slow += 1;
          if (live.frames >= 90) { if (live.slow > 45) light.lower(); live.frames = 0; live.slow = 0; }
        }
        drawNow(now, s);
      }
    } else if (noGl && sky) {
      if (lit !== live.skyOn) { live.skyOn = lit; sky.toggleAttribute('data-on', lit); }
      if (lit) paintSky(s);
    }
    paintWords(s, lt);
    paintClose(s);

    // scrolling runs every frame; the light alone breathes slowly, and holds still after a while without scrolling
    if (moving) {
      live.still = 0;
      raf = requestAnimationFrame(frame);
      return;
    }
    if (!live.still) live.still = now;
    if (lit && light && !document.hidden && now - live.still < IDLE_STOP_MS) {
      idle = setTimeout(() => { idle = 0; if (!raf) raf = requestAnimationFrame(frame); }, IDLE_FRAME_MS);
    } else {
      live.last = 0;
    }
  };
  const wake = () => {
    if (!enabled) return;
    if (idle) { clearTimeout(idle); idle = 0; }
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const onScroll = () => { live.ty = scrollY; wake(); };
  const onResize = () => {
    if (!enabled) return;
    measure();
    live.ty = scrollY;
    live.still = 0;
    // a resized buffer is empty until drawn: draw it in this same frame
    if (light && live.canvasOn && live.state) drawNow(performance.now(), live.state);
    wake();
  };
  const onVisible = () => { if (!document.hidden) { live.still = 0; wake(); } };
  // keyboard: the closing is always in the page; tabbing into it brings its moment on screen
  const onFocus = () => {
    if (!enabled || live.closeOn) return;
    scrollTo(0, Math.ceil(view.lEnd));
    // land there at once, as onHash does: the scene does not play through in half a second
    live.ty = scrollY;
    live.y = live.ty;
    dispatchEvent(new Event('masa-jump'));
    wake();
  };
  // a link to the closing (#l-title) lands where the closing is shown, not on an empty stretch of the run
  const hashTarget = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    return Boolean(el) && lrun.contains(el);
  };
  const onHash = () => {
    if (!enabled || !hashTarget()) return;
    startLight();
    measure();
    scrollTo(0, Math.ceil(view.lEnd));
    // land there at once: no glide through the whole run, here or on the table (masa.js listens for this)
    live.ty = scrollY;
    live.y = live.ty;
    dispatchEvent(new Event('masa-jump'));
    wake();
  };
  const useSky = () => {
    light = null;
    noGl = true;
    root.classList.add('no-gl');
    canvas.removeAttribute('data-on');
    live.canvasOn = false;
    live.skyOn = false;
  };
  const onLost = (e) => {
    e.preventDefault(); // lets the browser give the context back (onRestored)
    useSky();
    wake();
  };
  // the system can take the GPU back (a phone app in the background) and return it: the light comes back too
  const onRestored = () => {
    if (!enabled) return;
    noGl = false;
    root.classList.remove('no-gl');
    if (sky) { sky.removeAttribute('data-on'); sky.style.opacity = ''; }
    written = new WeakMap();
    live.skyOn = false;
    startLight();
    measure();
    live.still = 0;
    wake();
  };

  const startLight = () => {
    if (light || noGl) return;
    try {
      light = createLight(canvas);
    } catch (err) {
      light = null;
      if (window.console) console.warn('Işık: WebGL açılamadı, düz renk geçişi kullanılıyor.', err);
    }
    if (!light) useSky();
  };
  // set the light up after the first paint and the table's entrance, when the page is idle; scrolling near the dusk
  // (or a link to the closing) does it at once
  const startSoon = () => {
    if (soon || light || noGl) return;
    const job = { off: false };
    soon = job;
    const go = () => { if (job.off) return; soon = null; if (enabled) startLight(); };
    const whenIdle = () => {
      if (job.off) return;
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: LIGHT_IDLE_MS });
      else go();
    };
    requestAnimationFrame(() => setTimeout(whenIdle, LIGHT_AFTER_MS));
  };
  const cancelSoon = () => {
    if (soon) soon.off = true;
    soon = null;
  };

  const styled = () => [canvas, sky, close, ticker, ...words, ...Object.values(glows)].filter(Boolean);

  const enable = () => {
    if (enabled) return;
    enabled = true;
    // the light run's length comes from LIGHT_STOPS (isik.css falls back to the same length)
    root.style.setProperty('--l-run-h', String(Math.round((LIGHT_SCREENS + 1) * 1000) / 1000));
    root.classList.add('is-light');
    measure();
    live.ty = scrollY;
    live.y = live.ty;
    live.last = 0;
    born = performance.now();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize, { passive: true });
    addEventListener('load', onResize, { passive: true });
    addEventListener('load', onHash);
    addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onVisible);
    close.addEventListener('focusin', onFocus);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    startSoon();
    wake();
  };

  const disable = () => {
    if (!enabled) return;
    enabled = false;
    if (raf) cancelAnimationFrame(raf);
    if (idle) clearTimeout(idle);
    raf = 0;
    idle = 0;
    cancelSoon();
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    removeEventListener('load', onResize);
    removeEventListener('load', onHash);
    removeEventListener('hashchange', onHash);
    document.removeEventListener('visibilitychange', onVisible);
    close.removeEventListener('focusin', onFocus);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    root.classList.remove('is-light');
    root.removeAttribute('data-night');
    root.removeAttribute('data-close');
    styled().forEach((el) => { el.style.transform = ''; el.style.opacity = ''; el.style.filter = ''; el.style.backgroundColor = ''; el.removeAttribute('data-on'); });
    written = new WeakMap();
    ticks.forEach((li) => li.removeAttribute('data-on'));
    if (header) { header.removeAttribute('data-tone'); header.style.removeProperty('--l-dusk'); }
    metas.forEach((m, i) => m.setAttribute('content', metaDefaults[i]));
    Object.assign(live, fresh());
  };

  // the light half only plays on top of the table scene; masa.js decides that first (it runs before this file)
  const choose = () => { if (root.classList.contains('is-3d') && !reduceQuery.matches) enable(); else disable(); };

  // in calm mode the closing is the still night the stylesheet draws; the header follows it when it is on screen
  if (header && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (enabled) return;
      if (entry.isIntersecting && entry.boundingClientRect.top < 80) header.setAttribute('data-tone', 'night');
      else header.removeAttribute('data-tone');
    }, { rootMargin: '0px 0px -92% 0px' }).observe(lrun);
  }

  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', choose);
  else if (reduceQuery.addListener) reduceQuery.addListener(choose);
  choose();
})();
