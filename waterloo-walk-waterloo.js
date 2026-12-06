/* The walk to Waterloo, the stages after the bridge: the tunnel under the railway, York Road to the Victory Arch,
   the Waterloo concourse, platform 3, and the train pulling out. Built from Sam's photographs of 26 November 2026
   (IMG_2591 to IMG_2596). Today's London. No company names are shown. Each stage: the walk heads -z first, x to the right. */
window.WW_buildWaterloo = function (kit) {
  'use strict';
  var cv = kit.cv, tex = kit.tex, rnd = kit.rnd, scene = null;


  /* 2026-11-27, the relight. A surface takes the stage's lamps; a thing that gives light (a lamp, a screen, a lit sign) or lies over
     the picture (a glow, a pool, glass) is drawn as it is. A painted picture with lit windows in it (a house front, a train's side,
     a departure board) is both: it takes the light and keeps some of its own, LITK of it. o.lit forces that; o.flat forces unlit. */
  var LITK = 0.45, FLAT_ALL = false; /* FLAT_ALL: everything made while it is set is drawn unlit (the world past a train's windows) */
  function pictureIsLit(t) {
    var c = t.image; if (!c || !c.getContext) return false; if (c._litv != null) return c._litv;
    var s = document.createElement('canvas'); s.width = s.height = 24; var g = s.getContext('2d'); g.drawImage(c, 0, 0, 24, 24);
    var d = g.getImageData(0, 0, 24, 24).data, dark = 0, bright = 0;
    for (var i = 0; i < d.length; i += 4) { var m = Math.max(d[i], d[i + 1], d[i + 2]); if (d[i + 3] < 200) continue; if (m < 44) dark++; else if (m > 188) bright++; }
    return (c._litv = dark > 100 && bright > 12);
  }
  function basic(o) {
    var lit = o.lit, flat = o.flat; if (lit != null || flat != null) { o = Object.assign({}, o); delete o.lit; delete o.flat; }
    if (FLAT_ALL && !o.transparent && !o.blending) { o = Object.assign({}, o); o.color = new THREE.Color(o.color == null ? 0xffffff : o.color).multiplyScalar(0.5); } /* seen through glass at night: held down */
    if (FLAT_ALL || flat || o.transparent || o.blending || o.alphaTest) return new THREE.MeshBasicMaterial(o);
    var p = { roughness: 0.86, metalness: 0.0 }; for (var k in o) p[k] = o[k];
    if (o.map) { if (lit || (lit == null && pictureIsLit(o.map))) { p.emissiveMap = o.map; p.emissive = new THREE.Color(o.color == null ? 0xffffff : o.color); p.emissiveIntensity = LITK; } return new THREE.MeshStandardMaterial(p); }
    var c = new THREE.Color(o.color == null ? 0xffffff : o.color), mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
    if (lit || (lit == null && (mx > 0.9 || (mx > 0.72 && (mx - mn) / mx > 0.6)))) return new THREE.MeshBasicMaterial(o);
    if (mx < 0.12) { p.roughness = 0.55; p.metalness = 0.35; } /* iron, black paint */
    return new THREE.MeshStandardMaterial(p);
  }

  function box(w, h, d, mat, x, y, z, parent) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  /* 2026-12-06 (Sam, of the bus on the Strand: "that's really blocky and bad, can we round the edhges?"): a box with its edges and corners rounded to radius r (rb at the foot, if it
     should be tighter there). A box cut eight by eight on each face, its cuts gathered into the corners, each point then drawn in to the rounded form; normals follow the curve, and the
     picture on each face keeps its proportions. Takes one material or the six of a box */
  function rbox(w, h, d, r, mat, x, y, z, parent, rb) {
    var n = 8, k = 3, g = new THREE.BoxGeometry(w, h, d, n, n, n), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, S = [w, h, d], i, a;
    if (rb == null) rb = r;
    function f(t, size) { var q = Math.round(t * n), e = r / size; return q <= k ? q / k * e : q >= n - k ? 1 - (n - q) / k * e : e + (q - k) / (n - 2 * k) * (1 - 2 * e); }
    for (i = 0; i < P.count; i++) {
      var p = [P.getX(i), P.getY(i), P.getZ(i)], ua = Math.abs(N.getX(i)) > 0.5 ? 2 : 0, va = Math.abs(N.getY(i)) > 0.5 ? 2 : 1;
      for (a = 0; a < 3; a++) p[a] = (f(p[a] / S[a] + 0.5, S[a]) - 0.5) * S[a];
      T.setXY(i, f(T.getX(i), S[ua]), f(T.getY(i), S[va]));
      var ix = Math.max(-w / 2 + r, Math.min(w / 2 - r, p[0])), iy = Math.max(-h / 2 + rb, Math.min(h / 2 - r, p[1])), iz = Math.max(-d / 2 + r, Math.min(d / 2 - r, p[2]));
      var dx = p[0] - ix, dy = p[1] - iy, dz = p[2] - iz, ry = dy < 0 ? rb : r, sy = dy * r / ry, l = Math.hypot(dx, sy, dz) || 1;
      P.setXYZ(i, ix + dx / l * r, iy + sy / l * ry, iz + dz / l * r); N.setXYZ(i, dx / l, sy / l, dz / l);
    }
    var m = new THREE.Mesh(g, mat); m.position.set(x, y, z); (parent || scene).add(m); return m;
  }
  function plane(w, h, mat, x, y, z, ry, rx, parent) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; (parent || scene).add(m); return m; }
  function glow(x, y, z, size, color, op, parent) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.glowTex, color: color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false }));
    s.position.set(x, y, z); s.scale.set(size, size, 1); (parent || scene).add(s); return s;
  }
  function rep(t, rx, ry) { var c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); return c; }
  function untone(sc) { sc.traverse(function (o) { [].concat(o.material || []).forEach(function (m) { if (!m.isMeshStandardMaterial) m.toneMapped = false; }); }); }
  function pathOf(PTS) {
    var cum = [0]; for (var i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
    var LEN = cum[cum.length - 1], n = PTS.length;
    function at(s) { s = Math.max(0, Math.min(LEN, s)); for (var i = 1; i < n; i++) if (s <= cum[i]) { var t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [PTS[i - 1][0] + (PTS[i][0] - PTS[i - 1][0]) * t, PTS[i - 1][1] + (PTS[i][1] - PTS[i - 1][1]) * t]; } return PTS[n - 1]; }
    function yaw(s) { var a = at(s - 1.2), b = at(s + 2.6), dx = b[0] - a[0], dz = b[1] - a[1]; if (s + 2.6 > LEN) { dx = PTS[n - 1][0] - PTS[n - 2][0]; dz = PTS[n - 1][1] - PTS[n - 2][1]; } return Math.atan2(-dx, -dz); }
    return { len: LEN, at: at, yaw: yaw };
  }
  var HAIR = [0x15110e, 0x2a1c12, 0x6a5a48, 0x0c0c0e, 0x8a8478]; /* the heads over the seat backs on the train */
  /* passers-by (the page's shared figure). Each walks a heading inside a box of floor and turns at its edges */
  function crowd(n, b, opts) {
    opts = opts || {}; var list = [];
    for (var i = 0; i < n; i++) {
      var f = kit.figure({ dim: opts.dim, tint: opts.tint, shadow: opts.shadow }); scene.add(f.g);
      var a = opts.along ? (rnd() < (opts.towards == null ? 0.5 : opts.towards) ? Math.PI / 2 : -Math.PI / 2) + (rnd() - 0.5) * 0.12 : rnd() * Math.PI * 2;
      list.push({ f: f, g: f.g, x: b[0] + rnd() * (b[1] - b[0]), z: b[2] + rnd() * (b[3] - b[2]), a: a, v: rnd() < (opts.still || 0) ? 0 : 1.0 + rnd() * 0.7 });
    }
    return function (dt, t, c) {
      list.forEach(function (q) {
        q.x += Math.cos(q.a) * q.v * dt; q.z += Math.sin(q.a) * q.v * dt;
        if (q.x < b[0] || q.x > b[1]) { q.a = Math.PI - q.a; q.x = Math.max(b[0], Math.min(b[1], q.x)); }
        if (q.z < b[2]) { if (opts.along) q.z = b[3]; else { q.a = -q.a; q.z = b[2]; } }
        if (q.z > b[3]) { if (opts.along) q.z = b[2]; else { q.a = -q.a; q.z = b[3]; } }
        var dx = q.x - c[0], dz = q.z - c[1], d = Math.hypot(dx, dz); if (d < 1.2 && d > 0.001) { q.x = c[0] + dx / d * 1.2; q.z = c[1] + dz / d * 1.2; }
        q.g.position.set(q.x, opts.y || 0, q.z); q.g.rotation.y = -q.a; q.f.step(t, q.v);
      });
    };
  }
  /* 2026-11-27, the graphics pass: small makers for the detail */
  function cyl(r0, r1, h, mat, x, y, z, parent, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 8), mat); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  var smear = tex(cv(64, 64, function (g, w, h) { var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
  var footT = tex(cv(8, 64, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
  /* a pool of light lying on the ground; a streak of it on something wet; the dark at the foot of a wall */
  function pool(x, z, w, d, col, op, parent) { var q = plane(w, d, basic({ map: smear, color: col, transparent: true, opacity: op * 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), x, 0.025, z, 0, -Math.PI / 2, parent); q.renderOrder = 1; return q; }
  function streak(x, z, w, len, col, op, parent) { var q = plane(w, len, basic({ map: shine, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }), x, 0.02, z, 0, -Math.PI / 2, parent); q.renderOrder = 1; return q; }

  /* 2026-11-27, the second pass: things that move in the night, shared by the stages. No rain anywhere (Sam's rule) */
  var FX = [], EXTRA = [];
  /* dust turning in a lamp's shaft */
  function motes(x, y, z, r, h, n, col) {
    var a = []; for (var i = 0; i < n; i++) { var ang = rnd() * 6.3, rr = Math.sqrt(rnd()) * r; a.push(Math.cos(ang) * rr, rnd() * h, Math.sin(ang) * rr); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    var p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.position.set(x, y, z); scene.add(p);
    FX.push(function (dt, t) { p.rotation.y = t * 0.07; p.position.y = y + Math.sin(t * 0.31 + x) * 0.14; });
  }
  var GRATE_T = null;
  function paintShop(g, w, h, warm, fas, mull) { /* 2026-11-27 overnight: a shop's inside seen through its glass, not a wash of coloured squares: lights, shelf runs of stock, gondolas, a counter, a floor that catches the light. Shapes only, no words */
    var top = fas, fl = top + (h - top) * 0.72, gr = g.createLinearGradient(0, top, 0, fl); gr.addColorStop(0, warm ? '#f4e6c4' : '#eef4f6'); gr.addColorStop(1, warm ? '#cdb488' : '#b8c6cc'); g.fillStyle = gr; g.fillRect(0, top, w, fl - top);
    g.fillStyle = 'rgba(255,255,255,.9)'; for (var lx = w * 0.04; lx < w; lx += w * 0.16) g.fillRect(lx, top + 3, w * 0.09, Math.max(2, h * 0.012));
    var rows = 4, sh0 = top + (fl - top) * 0.22, sh1 = fl - (fl - top) * 0.06, step = (sh1 - sh0) / rows;
    for (var r = 0; r < rows; r++) { var y = sh0 + r * step, x = 0; while (x < w) { var run = w * (0.02 + rnd() * 0.06); g.fillStyle = 'hsl(' + Math.floor(rnd() * 360) + ',' + (35 + rnd() * 30) + '%,' + (40 + rnd() * 25) + '%)'; g.fillRect(x, y + step * 0.18, run - 1, step * 0.62); x += run; } g.fillStyle = warm ? '#e8dcc0' : '#dfe6ea'; g.fillRect(0, y + step * 0.8, w, Math.max(2, step * 0.12)); }
    var fg = g.createLinearGradient(0, fl, 0, h); fg.addColorStop(0, warm ? '#9a8462' : '#8a989e'); fg.addColorStop(1, warm ? '#5a4a36' : '#4a565c'); g.fillStyle = fg; g.fillRect(0, fl, w, h - fl);
    for (var k = 0; k < 2; k++) { var gx = w * (0.15 + k * 0.42 + rnd() * 0.1), gw = w * 0.2, gt = fl - (h - top) * 0.24; g.fillStyle = warm ? '#3a3026' : '#2c3236'; g.fillRect(gx, gt, gw, fl - gt + (h - fl) * 0.4); for (var b = 0; b < 3; b++) { var bx = gx + 2; while (bx < gx + gw - 3) { var bw = gw * (0.06 + rnd() * 0.1); g.fillStyle = 'hsl(' + Math.floor(rnd() * 360) + ',40%,' + (38 + rnd() * 20) + '%)'; g.fillRect(bx, gt + 3 + b * (fl - gt) / 3.3, bw - 1, (fl - gt) / 5); bx += bw; } } }
    if (rnd() < 0.7) { var cx = w * (rnd() < 0.5 ? 0.02 : 0.74); g.fillStyle = warm ? '#2a2018' : '#20262a'; g.fillRect(cx, fl - (h - top) * 0.14, w * 0.22, (h - top) * 0.2); g.fillStyle = warm ? '#d8c49a' : '#c8d2d6'; g.fillRect(cx, fl - (h - top) * 0.15, w * 0.22, 2); g.fillStyle = '#111'; g.fillRect(cx + w * 0.04, fl - (h - top) * 0.22, w * 0.03, (h - top) * 0.07); }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.35, top); g.lineTo(w * 0.45, top); g.lineTo(w * 0.2, h); g.fill();
    g.fillStyle = '#15171b'; for (var mx = 0; mx <= w; mx += mull) g.fillRect(mx - 3, top, 6, h - top); g.fillStyle = warm ? '#2a1f18' : '#1b2430'; g.fillRect(0, 0, w, fas); g.fillStyle = 'rgba(255,255,255,.72)'; g.fillRect(w / 2 - w * 0.14, fas * 0.38, w * 0.28, fas * 0.24); }
  /* steam off a grating in the pavement */
  function steam(x, z, k) {
    /* 2026-11-27 overnight: an iron grating, a frame and bars with the dark between, not a black slab */
    if (!GRATE_T) GRATE_T = tex(cv(128, 84, function (g, w, h) { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a6862'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, 7, h); g.fillRect(w - 7, 0, 7, h); g.fillStyle = '#4e4c47'; for (var bx = 13; bx < w - 8; bx += 9) g.fillRect(bx, 7, 4, h - 14); g.fillRect(7, h / 2 - 2, w - 14, 4); g.fillStyle = 'rgba(160,140,110,.25)'; for (var i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 2, 1); }));
    box(0.7, 0.02, 0.45, basic({ map: GRATE_T, color: 0xb0aca4, lit: false, roughness: 0.55, metalness: 0.4 }), x, 0.012, z); var list = [];
    for (var i = 0; i < 8; i++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.glowTex, color: 0xc8c2b8, transparent: true, opacity: 0, depthWrite: false })); scene.add(sp); list.push(sp); }
    FX.push(function (dt, t) { list.forEach(function (sp, i) { var p = ((t * 0.13) + i / 8) % 1; sp.position.set(x + Math.sin(p * 5 + i) * 0.3 * p, 0.15 + p * 3.4, z + Math.cos(p * 4 + i * 2) * 0.25 * p); var sc = 0.6 + p * 2.6; sp.scale.set(sc, sc, 1); sp.material.opacity = (k || 0.2) * Math.sin(p * Math.PI); }); });
  }
  /* standing water: a dark patch with the nearest lamp lying in it */
  function puddle(x, z, w, d, col) { var q = plane(w, d, new THREE.MeshBasicMaterial({ map: smear, color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false }), x, 0.013, z, 0, -Math.PI / 2); q.renderOrder = 1; pool(x, z, w * 0.7, d * 0.7, col || 0xffc070, 0.9); }
  /* a lamp that cannot hold its light: steady for a few seconds, then a stutter */
  function tiredLamp(L) {
    if (!L) return; L._i = L.i; var tg = glow(L.x, L.y, L.z, 2.2, L.c, 0.5);
    FX.push(function (dt, t) { var cyc = (t * 0.8 + L.x * 0.37) % 6.7, off = (cyc > 4.9 && cyc < 4.97) || (cyc > 5.1 && cyc < 5.3) || (cyc > 5.6 && cyc < 6.1); L.i = off ? L._i * 0.06 : L._i; tg.visible = !off; });
  }
  /* a vehicle's headlamps as real light on the road and on whoever it passes */
  function headlight(group, front) { var l = new THREE.PointLight(0xfff0d0, 1.5, 13, 2); l.position.set(0, 1.0, front); group.add(l); }
  /* the town out of focus */
  function bokeh(n, x0, x1, y0, y1, z0, z1) { var hues = [0xffa040, 0xffc070, 0xff5030, 0x40c0ff, 0xb060ff, 0xfff0d0, 0x40ffb0]; for (var i = 0; i < n; i++) glow(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), z0 + rnd() * (z1 - z0), 4 + rnd() * 9, hues[Math.floor(rnd() * hues.length)], 0.08 + rnd() * 0.1); }
  /* a neon sign: a shape in tube, never a word. It lights what is near it */
  function neon(x, y, z, ry, col, kind) {
    var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    var m = new THREE.MeshBasicMaterial({ color: col }); m.toneMapped = false;
    function bar(w, h, px, py, rz) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.035), m); b.position.set(px, py, 0); b.rotation.z = rz || 0; g.add(b); }
    if (kind === 'ring') { var r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 28), m); g.add(r); bar(0.34, 0.035, 0, 0, 0.6); }
    else if (kind === 'arrow') { bar(0.8, 0.04, 0, 0); bar(0.3, 0.04, 0.3, 0.09, -0.7); bar(0.3, 0.04, 0.3, -0.09, 0.7); }
    else { bar(0.04, 0.5, -0.15, 0.2, 0.6); bar(0.04, 0.5, 0.15, 0.2, -0.6); bar(0.5, 0.04, 0, 0.41); bar(0.04, 0.34, 0, -0.16); bar(0.3, 0.04, 0, -0.33); } /* a cocktail glass */
    var ox = Math.sin(ry) * 0.45, oz = Math.cos(ry) * 0.45; glow(x + ox * 0.3, y, z + oz * 0.3, 2.6, col, 0.5); EXTRA.push({ x: x + ox, y: y, z: z + oz, c: col, i: 1.1, d: 6.5 });
  }
  function foot(x, z, len, ry, h) { return plane(len, h || 1.5, basic({ map: footT, transparent: true, depthWrite: false }), x, (h || 1.5) / 2, z, ry); }

  /* ---------- shared textures ---------- */
  var slabs = tex(kit.soiled(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#2c2a28'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) { var v = 120 + Math.floor(rnd() * 26); g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 8) + ')'; g.fillRect(((c * 86 + (r % 2) * 43) % w) + 1, r * 64 + 1, 84, 62); }
    for (var i = 0; i < 2200; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.6 ? '20,18,16' : '200,196,188') + ',' + rnd() * 0.09 + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }), 'floor', 1), true);
  var tile = tex(kit.soiled(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#a39f96'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) { var v = 172 + Math.floor(rnd() * 18); g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 9) + ')'; g.fillRect(c * 64 + 1, r * 64 + 1, 62, 62); }
  }), 'floor', 0.25), true);
  var winTex = tex(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) { var l = rnd(); g.fillStyle = l < 0.12 ? '#c9a460' : l < 0.2 ? '#aeb6bc' : '#15171b'; g.fillRect(c * 32 + 4, r * 32 + 6, 24, 20); }
  }), true);
  var lattice = tex(cv(256, 128, function (g, w, h) {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#c9cbc6'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 6); g.lineTo(w, 6); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, h - 6); g.lineTo(w / 4, 6); g.lineTo(w / 2, h - 6); g.lineTo(w * 3 / 4, 6); g.lineTo(w, h - 6); g.moveTo(0, 0); g.lineTo(0, h); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  }), true);
  var shine = tex(cv(64, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
  function boardTex(cols) {
    /* 2026-11-27 overnight: a dot-matrix board, each bar made of lit LEDs over a faint grid of dark ones; shapes only, nothing to read */
    return tex(cv(256 * cols, 512, function (g, w, h) {
      g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h); g.fillStyle = '#141519'; for (var gy = 0; gy < h; gy += 4) for (var gx = 0; gx < w; gx += 4) g.fillRect(gx, gy, 3, 3);
      function dots(x, y, wd, rows, col) { g.fillStyle = col; for (var xx = x; xx < x + wd; xx += 4) for (var k = 0; k < rows; k++) if (rnd() < 0.9) g.fillRect(Math.floor(xx / 4) * 4, Math.floor((y + k * 4) / 4) * 4, 3, 3); }
      for (var c = 0; c < cols; c++) {
        var x0 = c * 256 + 12; dots(x0, 16, 120 + rnd() * 80, 5, '#f3efe2');
        for (var r = 0; r < 11; r++) { var col = 'rgba(255,176,48,' + (0.6 + rnd() * 0.4) + ')', x = x0; while (x < x0 + 200) { var bw = 12 + rnd() * 52; if (rnd() < 0.85) dots(x, 64 + r * 38, Math.min(bw, x0 + 224 - x), 5, col); x += bw + 10; } }
        g.fillStyle = '#1b1d22'; g.fillRect(c * 256 + 250, 0, 6, h);
      }
    }));
  }
  function trainSide() { /* one 20 m car: pale body, dark skirt, a lit window band, two pairs of doors */
    return tex(cv(2048, 256, function (g, w, h) { g.scale(2, 2); w = 1024; h = 128; /* 2026-11-27 overnight: drawn at twice the size, with a carriage inside each window */
      g.fillStyle = '#d3d6d8'; g.fillRect(0, 0, w, h); var sk = g.createLinearGradient(0, h - 30, 0, h); sk.addColorStop(0, 'rgba(0,0,0,0)'); sk.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = sk; g.fillRect(0, h - 30, w, 8); g.fillStyle = '#26303f'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#b9bdc0'; g.fillRect(0, 0, w, 10); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 10, w, 1);
      g.fillStyle = 'rgba(60,66,72,.35)'; for (var sx = 0; sx < w; sx += 128) g.fillRect(sx, 10, 0.6, h - 32);
      g.fillStyle = '#1a1c20'; g.fillRect(20, 30, w - 40, 44);
      function inside(x, y, ww, hh, warm) { var gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, warm ? '#fff2c4' : '#f4e8b8'); gr.addColorStop(0.5, '#e8d498'); gr.addColorStop(1, '#bfae7a'); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
        g.fillStyle = 'rgba(255,255,250,.95)'; g.fillRect(x, y + 1.5, ww, 1.6); g.fillStyle = 'rgba(120,110,90,.35)'; g.fillRect(x, y + 6, ww, 0.6);
        for (var k = 0; k < ww - 6; k += 11) { g.fillStyle = '#6a7690'; g.beginPath(); g.moveTo(x + k + 1, y + hh); g.lineTo(x + k + 1, y + hh - 9); g.quadraticCurveTo(x + k + 1, y + hh - 12, x + k + 4, y + hh - 12); g.lineTo(x + k + 7, y + hh - 12); g.quadraticCurveTo(x + k + 10, y + hh - 12, x + k + 10, y + hh - 9); g.lineTo(x + k + 10, y + hh); g.fill(); g.fillStyle = '#8a3040'; g.fillRect(x + k + 3, y + hh - 11.5, 5, 2); }
        if (rnd() < 0.45) { var hx = x + 6 + rnd() * (ww - 12); g.fillStyle = 'rgba(40,32,26,.85)'; g.beginPath(); g.ellipse(hx, y + hh - 15, 3.2, 3.8, 0, 0, 7); g.fill(); g.fillRect(hx - 5, y + hh - 12, 10, 4); }
        if (rnd() < 0.25) { g.fillStyle = 'rgba(200,160,30,.8)'; g.fillRect(x + 4 + rnd() * (ww - 8), y + 3, 1.2, hh - 3); } }
      for (var i = 0; i < 12; i++) inside(34 + i * 81, 34, 68, 36, rnd() < 0.85);
      [250, 760].forEach(function (x) { g.fillStyle = '#c9ccce'; g.fillRect(x, 16, 74, 92); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 1, 16, 1, 92); g.fillRect(x + 74, 16, 1, 92); g.fillStyle = '#e0b01c'; g.fillRect(x, 16, 3, 92); g.fillRect(x + 71, 16, 3, 92); g.fillRect(x + 35, 16, 4, 92); inside(x + 8, 30, 22, 38, true); inside(x + 44, 30, 22, 38, true); });
    }), true);
  }

  /* 2026-11-27 overnight: a car's body as a shape, not a box. The section has a skirt, a side that swells a little and draws in, a cantrail and a
     rounded roof; it is swept along the car. Group 0 (skirt and side) takes the trainSide picture laid as on the old box; group 1 is the roof. */
  /* 2026-11-27 overnight: a draped figure turned on a lathe (stone groups on the arch; no faces), and a road car as a side profile with its glass */
  function figure(h, mat, x, y, z, lean) {
    var P = [[0.62, 0], [0.66, 0.08], [0.56, 0.2], [0.5, 0.6], [0.44, 1.2], [0.38, 1.8], [0.31, 2.15], [0.4, 2.42], [0.37, 2.62], [0.17, 2.74], [0.14, 2.84], [0.18, 2.98], [0.16, 3.12], [0.05, 3.2], [0, 3.21]].map(function (q) { return new THREE.Vector2(q[0] * h / 3.2, q[1] * h / 3.2); });
    var gp = new THREE.Group(), body = new THREE.Mesh(new THREE.LatheGeometry(P, 22), mat); gp.add(body);
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * h / 3.2, 0.12 * h / 3.2, h * 0.38, 7), mat); arm.position.set(0.36 * h / 3.2, h * 0.68, 0.1 * h / 3.2); arm.rotation.z = -0.5 - (lean || 0); gp.add(arm);
    var fold = new THREE.Mesh(new THREE.ConeGeometry(0.42 * h / 3.2, h * 0.5, 9, 1, true), mat); fold.position.set(-0.22 * h / 3.2, h * 0.3, 0.12 * h / 3.2); fold.rotation.z = 0.12; gp.add(fold);
    gp.position.set(x, y, z); gp.rotation.z = (lean || 0) * 0.3; scene.add(gp); return gp;
  }
  function carShell(taxi, paint, parent) {
    var L = taxi ? [[-2.1, 0.28], [2.05, 0.28], [2.12, 0.6], [2.02, 0.86], [1.0, 0.95], [0.62, 1.58], [-1.25, 1.62], [-1.9, 1.25], [-2.12, 0.95], [-2.16, 0.5]]
                 : [[-2.1, 0.28], [2.08, 0.28], [2.14, 0.55], [2.02, 0.8], [1.05, 0.86], [0.5, 1.33], [-0.9, 1.37], [-1.62, 0.95], [-2.1, 0.88], [-2.16, 0.5]];
    var G = taxi ? [[0.92, 0.98], [0.58, 1.5], [-1.18, 1.53], [-1.78, 1.12], [-1.8, 0.98]] : [[0.98, 0.9], [0.48, 1.28], [-0.86, 1.31], [-1.5, 0.94]];
    function ex(pts, depth, bev) { var sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(function (q) { sh.lineTo(q[0], q[1]); }); sh.closePath(); var g = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -depth / 2); g.rotateY(Math.PI / 2); return g; }
    var b = new THREE.Mesh(ex(L, 1.62, 0.08), basic({ color: paint, roughness: 0.32, metalness: 0.25 })); parent.add(b);
    var gl = new THREE.Mesh(ex(G, 1.84, 0), basic({ color: 0x0b0d12, roughness: 0.12, metalness: 0.4 })); parent.add(gl);
    return b;
  }
  function car(x, z, len, sideMat, roofMat, endMat, parent, o) { return kit.car(parent || scene, x, 0, z, len, { side: sideMat, roof: roofMat, end: endMat, dark: basic({ color: 0x141416 }), cab: basic({ color: 0xe6c21c }), glass: basic({ color: 0x0b0d12, roughness: 0.15, metalness: 0.3 }) }, o); }

  /* ================= the tunnel under the railway (IMG_2591) ================= */
  function buildTunnel() {
    LITK = 0.4; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x09090b); scene.fog = new THREE.FogExp2(0x121214, 0.007);
    var HW = 4.7, Z0 = 4, Z1 = -48, LEN = Z0 - Z1, zc = (Z0 + Z1) / 2, H = 5.3;
    plane(HW * 2 + 12, LEN + 40, basic({ map: rep(slabs, 9, 34), color: 0xb9b4ac }), 0, 0, zc, 0, -Math.PI / 2);
    for (var z = Z0 - 4; z > Z1; z -= 9) { var s = plane(5, 8, basic({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 1.6, 0.02, z, 0, -Math.PI / 2); s.renderOrder = 1; }
    /* the bridge deck overhead: riveted plates, a cross girder every metre and a half, two long ones */
    var plate = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#9d988a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3ae9f'; g.fillRect(3, 3, w - 6, h - 6); g.fillStyle = '#7d786c'; for (var i = 8; i < w; i += 12) { g.fillRect(i, 6, 3, 3); g.fillRect(i, h - 9, 3, 3); g.fillRect(6, i, 3, 3); g.fillRect(w - 9, i, 3, 3); } }), true);
    plane(HW * 2, LEN, basic({ map: rep(plate, 6, 34), color: 0xb0aa9c }), 0, H, zc, 0, Math.PI / 2);
    /* 2026-11-27 overnight: the girders are I-sections, a web between two flanges, not solid bars */
    function iShape(bf, d, tf, tw) { var q = new THREE.Shape(), a2 = bf / 2, w2 = tw / 2; q.moveTo(-a2, 0); q.lineTo(a2, 0); q.lineTo(a2, tf); q.lineTo(w2, tf); q.lineTo(w2, d - tf); q.lineTo(a2, d - tf); q.lineTo(a2, d); q.lineTo(-a2, d); q.lineTo(-a2, d - tf); q.lineTo(-w2, d - tf); q.lineTo(-w2, tf); q.lineTo(-a2, tf); q.closePath(); return q; }
    var crossG = new THREE.ExtrudeGeometry(iShape(0.24, 0.62, 0.04, 0.03), { depth: HW * 2, bevelEnabled: false }); crossG.rotateY(Math.PI / 2); crossG.translate(-HW, 0, 0);
    var girderM = basic({ color: 0xa39d8e, roughness: 0.7, metalness: 0.15 }); kit.wear && kit.wear(girderM, 1.4);
    var nB = Math.floor(LEN / 1.5), beams = new THREE.InstancedMesh(crossG, girderM, nB), o = new THREE.Object3D();
    for (var i = 0; i < nB; i++) { o.position.set(0, H - 0.62, Z0 - 0.8 - i * 1.5); o.updateMatrix(); beams.setMatrixAt(i, o.matrix); } beams.userData.keepBox = true; scene.add(beams);
    var longG = new THREE.ExtrudeGeometry(iShape(0.42, 0.95, 0.05, 0.04), { depth: LEN, bevelEnabled: false }); longG.translate(0, 0, -LEN / 2);
    [-1.7, 1.7].forEach(function (x) { var lg = new THREE.Mesh(longG, basic({ color: 0x8e897b, roughness: 0.7, metalness: 0.15 })); lg.position.set(x, H - 0.95, zc); lg.userData.keepBox = true; scene.add(lg); });
    /* right: white glazed brick with great black letters; left: a pale hoarding covered in colour. Shapes only, nothing to read */
    var glazed = tex(cv(2048, 512, function (g, w, h) {
      g.fillStyle = '#c9c7c0'; g.fillRect(0, 0, w, h);
      for (var r = 0; r < 26; r++) for (var c = 0; c < 52; c++) { var v = 205 + Math.floor(rnd() * 30); g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 6) + ')'; g.fillRect(c * 40 - (r % 2) * 20 + 1, r * 20 + 1, 38, 18); }
      g.strokeStyle = '#0d0d0f'; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.lineWidth = 46;
      var x = 140; while (x < w - 200) { /* block letterforms from straight strokes */
        var lw = 110 + rnd() * 60, top = 120, bot = 440, k = Math.floor(rnd() * 5); g.beginPath();
        if (k === 0) { g.moveTo(x, bot); g.lineTo(x + lw / 2, top); g.lineTo(x + lw, bot); g.moveTo(x + lw * 0.2, 320); g.lineTo(x + lw * 0.8, 320); }
        else if (k === 1) { g.moveTo(x, top); g.lineTo(x, bot); g.moveTo(x + lw, top); g.lineTo(x, 290); g.lineTo(x + lw, bot); }
        else if (k === 2) { g.moveTo(x + lw, top); g.lineTo(x, top); g.lineTo(x, bot); g.lineTo(x + lw, bot); g.moveTo(x, 280); g.lineTo(x + lw * 0.7, 280); }
        else if (k === 3) { g.moveTo(x + lw, top + 20); g.lineTo(x, top + 20); g.lineTo(x, 280); g.lineTo(x + lw, 280); g.lineTo(x + lw, bot - 20); g.lineTo(x, bot - 20); }
        else { g.moveTo(x, top); g.lineTo(x + lw / 2, bot); g.lineTo(x + lw, top); }
        g.stroke(); x += lw + 70;
      }
      for (var d = 0; d < 46; d++) { g.fillStyle = 'rgba(190,28,34,.9)'; g.beginPath(); g.arc(rnd() * w, 280 + rnd() * 220, 10 + rnd() * 16, 0, 7); g.fill(); }
    }));
    plane(LEN, H, basic({ map: glazed, color: 0xb4b2ac, lit: false, roughness: 0.6 }), HW, H / 2, zc, -Math.PI / 2);
    var sprayed = tex(cv(2048, 512, function (g, w, h) {
      g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, w, h);
      var cols = ['#e2542c', '#f0c22c', '#2c8fd0', '#3aa86a', '#d94f96', '#7a4fc0', '#101012', '#f2f0e8', '#28c0b8'];
      for (var i = 0; i < 260; i++) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.globalAlpha = 0.55 + rnd() * 0.45; var x = rnd() * w, y = 150 + rnd() * 360, r = 14 + rnd() * 60; g.beginPath(); g.ellipse(x, y, r * (0.7 + rnd()), r * (0.5 + rnd() * 0.6), rnd() * 3, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      for (var j = 0; j < 150; j++) { g.strokeStyle = cols[Math.floor(rnd() * cols.length)]; g.lineWidth = 3 + rnd() * 9; g.beginPath(); var x2 = rnd() * w, y2 = 160 + rnd() * 330; g.moveTo(x2, y2); for (var k = 0; k < 5; k++) { x2 += (rnd() - 0.3) * 70; y2 += (rnd() - 0.5) * 80; g.lineTo(x2, y2); } g.stroke(); }
    }));
    plane(LEN, H, basic({ map: sprayed, color: 0xc4c2bc }), -HW, H / 2, zc, Math.PI / 2);
    /* wall lamps down the right, one strong one near the mouth */
    for (var lz = Z0 - 6; lz > Z1; lz -= 9) { box(0.18, 0.22, 0.34, basic({ color: 0xfff4dc }), HW - 0.12, 3.5, lz); glow(HW - 0.3, 3.5, lz, 3.4, 0xfff0d0, 0.7); }
    glow(HW - 0.5, 4.3, Z0 - 9, 3.6, 0xfff6e8, 0.5); /* 2026-11-27 overnight: the flood was a white blot on the tiles */
    /* the cafe's pen on the left: a patterned fence, tables behind it */
    var fence = tex(cv(256, 128, function (g, w, h) { g.fillStyle = '#16161a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2542c'; g.beginPath(); g.moveTo(0, h); g.lineTo(64, 20); g.lineTo(128, h); g.fill(); g.fillStyle = '#eceae2'; g.beginPath(); g.moveTo(128, h); g.lineTo(192, 20); g.lineTo(256, h); g.fill(); g.strokeStyle = '#eceae2'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }), true);
    plane(15, 1.05, basic({ map: rep(fence, 6, 1), side: THREE.DoubleSide }), -2.1, 0.55, -19.5, Math.PI / 2);
    var fenceIron = basic({ color: 0x1a1a1c, roughness: 0.5, metalness: 0.5 }); box(0.05, 0.05, 15.1, fenceIron, -2.1, 1.09, -19.5); box(0.04, 0.04, 15.1, fenceIron, -2.1, 0.03, -19.5); for (var fp = -12; fp >= -27; fp -= 2.5) { box(0.05, 1.12, 0.05, fenceIron, -2.1, 0.56, fp); box(0.4, 0.04, 0.12, fenceIron, -2.1, 0.02, fp); } /* 2026-11-27 overnight: the pen's panels in a frame, posts and feet; round cafe tables on a pedestal */
    for (var tz = -13.5; tz > -26; tz -= 2.4) { cyl(0.36, 0.36, 0.04, basic({ color: 0x4a3626, roughness: 0.5 }), -3.3, 0.76, tz, null, 20); cyl(0.035, 0.035, 0.72, fenceIron, -3.3, 0.38, tz, null, 10); cyl(0.24, 0.26, 0.04, fenceIron, -3.3, 0.02, tz, null, 16); box(0.4, 0.45, 0.4, basic({ color: 0x1c1c1e }), -3.3, 0.22, tz + 0.85); }
    /* the far mouth: night, and a doorway lit purple */
    plane(40, 14, basic({ color: 0x0b0b0e }), 0, 7, Z1 - 16, 0); glow(-2.6, 2.4, Z1 - 12, 7, 0x9a4cff, 0.8); box(2.2, 3.2, 0.2, basic({ color: 0x5a2c9a }), -2.6, 1.6, Z1 - 12.5);
    /* ---------- 2026-11-27, detail ---------- */
    /* conduit and pipe along both walls under the girders; the lamps' housings and their light down the brick */
    [[HW - 0.1, 4.55, 0.07], [HW - 0.1, 4.35, 0.05], [HW - 0.22, 4.7, 0.1], [-HW + 0.1, 4.6, 0.06], [-HW + 0.1, 4.42, 0.09]].forEach(function (q) { var c = cyl(q[2], q[2], LEN, basic({ color: 0x4a4944 }), q[0], q[1], zc, scene, 6); c.rotation.x = Math.PI / 2; });
    for (var cz2 = Z0 - 3; cz2 > Z1; cz2 -= 4.5) { box(0.16, 0.26, 0.06, basic({ color: 0x3a3936 }), HW - 0.1, 4.5, cz2); box(0.16, 0.26, 0.06, basic({ color: 0x3a3936 }), -HW + 0.1, 4.5, cz2 - 2); }
    for (var lz3 = Z0 - 6; lz3 > Z1; lz3 -= 9) { box(0.3, 0.08, 0.5, basic({ color: 0x2a2a2c }), HW - 0.16, 3.68, lz3); kit.cone(scene, HW - 0.5, 3.5, lz3, 3.5, 2.6, 0xfff0d0, 0.14); pool(HW - 1.6, lz3, 6, 7, 0xfff0d0, 0.45); }
    foot(HW - 0.03, zc, LEN, -Math.PI / 2, 1.4); foot(-HW + 0.03, zc, LEN, Math.PI / 2, 1.4);
    /* a drain down the middle and the wet that lies along it */
    plane(0.3, LEN, basic({ color: 0x0c0c0d }), -0.4, 0.006, zc, 0, -Math.PI / 2); streak(-0.4, zc, 1.6, LEN, 0xd8dce8, 0.3);
    /* the cafe: chairs, shut parasols, a string of bulbs over the pen, its lit hatch in the hoarding */
    /* 2026-11-27 overnight: bistro chairs, a round seat, four legs and a bent back, instead of two boxes */
    (function () { var seats = [], legsL = [], backs = [], o2 = new THREE.Object3D(), chM = basic({ color: 0x1a1a1c, roughness: 0.45, metalness: 0.4 });
      for (var tz2 = -13.5; tz2 > -26; tz2 -= 2.4) [-0.7, 0.7].forEach(function (d) { var cx = -3.3 + d * 0.1, cz = tz2 + d, face = d < 0 ? 0 : Math.PI; seats.push([cx, 0.46, cz, face]); [[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]].forEach(function (l) { legsL.push([cx + l[0], 0.225, cz + l[1], 0]); }); backs.push([cx, 0.66, cz + (d < 0 ? -0.17 : 0.17), face]); });
      function put(geo, list) { var m = new THREE.InstancedMesh(geo, chM, list.length); list.forEach(function (q, i) { o2.position.set(q[0], q[1], q[2]); o2.rotation.set(0, q[3], 0); o2.updateMatrix(); m.setMatrixAt(i, o2.matrix); }); m.userData.keepBox = true; m.castShadow = true; scene.add(m); }
      put(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 16), seats); put(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 5), legsL);
      var bk = new THREE.TorusGeometry(0.17, 0.016, 5, 14, Math.PI); put(bk, backs); }());
    /* 2026-11-27 overnight: a round table between each pair of chairs; the parasols furled in folds with a strap, a finial and a weighted base, not cones; the bulbs hang on a wire */
    (function () { var tops = [], posts = [], feet = [], o3 = new THREE.Object3D(), tM = basic({ color: 0x1a1a1c, lit: false, roughness: 0.4, metalness: 0.5 }), topM = basic({ color: 0x3a3836, lit: false, roughness: 0.35, metalness: 0.3 });
      for (var tz2 = -13.5; tz2 > -26; tz2 -= 2.4) { var cx = -3.3; tops.push([cx, 0.73, tz2]); posts.push([cx, 0.37, tz2]); feet.push([cx, 0.02, tz2]); }
      function put(geo, m, list) { var im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(function (q, i) { o3.position.set(q[0], q[1], q[2]); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); im.userData.keepBox = true; scene.add(im); }
      put(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), topM, tops); put(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), tM, posts); put(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 14), tM, feet); }());
    var furlG = new THREE.LatheGeometry([[0.01, 0], [0.05, 0.05], [0.11, 0.35], [0.12, 0.6], [0.09, 0.95], [0.05, 1.3], [0.02, 1.5], [0.01, 1.55]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 8);
    [-15.5, -22].forEach(function (z) { cyl(0.025, 0.025, 2.5, basic({ color: 0x8a8f96, lit: false, metalness: 0.6, roughness: 0.4 }), -2.7, 1.25, z); var par = new THREE.Mesh(furlG, basic({ color: 0x3a1c1e, lit: false, roughness: 0.85 })); par.position.set(-2.7, 1.0, z); par.rotation.y = rnd() * 3; scene.add(par); cyl(0.125, 0.125, 0.05, basic({ color: 0x1a1a1c, lit: false }), -2.7, 1.62, z, null, 10); var fin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), basic({ color: 0xa8844a, lit: false, metalness: 0.7, roughness: 0.4 })); fin.position.set(-2.7, 2.58, z); scene.add(fin); box(0.5, 0.12, 0.5, basic({ color: 0x2a2a2c, lit: false }), -2.7, 0.06, z); });
    var bulbs = []; for (var bz2 = -12.4; bz2 > -27; bz2 -= 0.7) bulbs.push(-2.2 - Math.abs(Math.sin(bz2 * 0.9)) * 0.9, 2.5 - Math.abs(Math.sin(bz2 * 1.5)) * 0.25, bz2);
    var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3)); scene.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffd9a0, size: 4, sizeAttenuation: false, fog: false })));
    var wire = []; for (var wk = 0; wk + 5 < bulbs.length; wk += 3) wire.push(bulbs[wk], bulbs[wk + 1] + 0.04, bulbs[wk + 2], bulbs[wk + 3], bulbs[wk + 4] + 0.04, bulbs[wk + 5]); var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x0c0c0c })));
    glow(-2.7, 2.3, -19.5, 9, 0xffc878, 0.22); pool(-2.9, -19.5, 4, 15, 0xffc878, 0.4);
    /* 2026-11-27 overnight: through the hatch, the cafe's inside: a warm back wall, a shelf of cups, a dark machine with a chrome face, a pendant lamp, the counter's edge. Not a white blot */
    var hatchT = tex(cv(384, 208, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a4a2c'); gr.addColorStop(0.45, '#b88a52'); gr.addColorStop(1, '#8a6238'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var lp = g.createRadialGradient(150, 30, 4, 150, 40, 170); lp.addColorStop(0, 'rgba(255,228,170,.85)'); lp.addColorStop(1, 'rgba(255,228,170,0)'); g.fillStyle = lp; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1c12'; g.fillRect(148, 0, 3, 22); g.fillStyle = '#fff0c8'; g.beginPath(); g.ellipse(150, 26, 16, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#4a3220'; g.fillRect(16, 74, 140, 6); g.fillRect(16, 112, 140, 6); for (var i = 0; i < 9; i++) { g.fillStyle = i % 3 ? '#efe6d6' : '#c8bca8'; g.fillRect(22 + i * 15, 60, 10, 14); g.fillRect(22 + i * 15, 98, 10, 14); }
      g.fillStyle = '#1a1614'; g.fillRect(212, 64, 112, 92); g.fillStyle = '#8a8a86'; g.fillRect(220, 72, 96, 22); g.fillStyle = '#c8c8c2'; g.fillRect(222, 74, 92, 4); g.fillStyle = '#0c0a0a'; g.fillRect(232, 112, 14, 24); g.fillRect(290, 112, 14, 24); g.fillStyle = '#e8e0d0'; g.fillRect(234, 140, 10, 9); g.fillRect(292, 140, 10, 9);
      g.fillStyle = '#d0b48a'; g.fillRect(340, 90, 30, 64); g.fillStyle = '#3a2618'; g.fillRect(0, h - 36, w, 36); g.fillStyle = '#c89a62'; g.fillRect(0, h - 38, w, 4); }));
    plane(2.4, 1.3, basic({ map: hatchT, color: 0xd8d0c4, flat: true }), -HW + 0.04, 1.75, -19.5, Math.PI / 2); box(0.3, 0.08, 2.6, basic({ color: 0x3a2a1c }), -HW + 0.18, 1.08, -19.5); glow(-HW + 0.5, 1.8, -19.5, 3.5, 0xffc878, 0.4);
    /* pasted bills on the hoarding near the mouth; a bike locked to the fence; litter */
    for (var pb = 0; pb < 7; pb++) plane(0.6, 0.84, basic({ color: [0xd8d0b8, 0xc83a2a, 0x2a4a8a, 0xe0b02c, 0x1a1a1c][pb % 5] }), -HW + 0.035, 1.5 + (pb % 2) * 0.1, Z0 - 2.4 - pb * 0.72, Math.PI / 2);
    [[0.34, -31], [0.34, -32.05]].forEach(function (q) { var wh = new THREE.Mesh(new THREE.TorusGeometry(q[0], 0.025, 5, 16), basic({ color: 0x0c0c0e })); wh.position.set(-2.0, 0.36, q[1]); wh.rotation.y = Math.PI / 2; scene.add(wh); }); box(0.03, 0.03, 1.1, basic({ color: 0x6a1c1c }), -2.0, 0.66, -31.5); box(0.03, 0.5, 0.03, basic({ color: 0x6a1c1c }), -2.0, 0.6, -31.2);
    for (var lt = 0; lt < 14; lt++) box(0.08 + rnd() * 0.12, 0.02, 0.06 + rnd() * 0.1, basic({ color: [0xb8b4a8, 0x8a2a20, 0x3a5a8a][lt % 3] }), -4 + rnd() * 8, 0.012, Z0 - rnd() * LEN).rotation.y = rnd() * 3;
    /* beyond the far mouth: the street's lamps and lights, not a flat dark */
    for (var fm = 0; fm < 12; fm++) glow(-9 + rnd() * 18, 1 + rnd() * 7, Z1 - 6 - rnd() * 9, 1.5 + rnd() * 3, [0xffae3a, 0xffae3a, 0xff2a1a, 0xfff0d2, 0x9a4cff][fm % 5], 0.7);
    var P = pathOf([[0.9, Z0 - 1], [0.9, Z1 + 2]]), people = crowd(18, [-1.4, 3.6, Z1, Z0], { along: true, towards: 0.3, dim: 0.72 });
    /* ---------- 2026-11-27, second pass ---------- */
    [Z0 - 6, Z0 - 15, Z0 - 24].forEach(function (lz) { motes(HW - 1.3, 0.6, lz, 1.3, 2.9, 70, 0xfff0d0); });
    steam(-0.9, -31, 0.22); steam(2.6, -9, 0.14);
    neon(-HW + 0.07, 2.95, -19.5, Math.PI / 2, 0xff3a9a, 'glass'); neon(-HW + 0.07, 2.95, -17.2, Math.PI / 2, 0x40d8ff, 'ring'); neon(HW - 0.07, 2.4, -40, -Math.PI / 2, 0xffb030, 'arrow');
    puddle(1.8, -12, 2.6, 1.6, 0xfff0d0); puddle(-0.2, -27, 3.2, 1.8, 0xff3a9a); puddle(2.9, -36, 2.2, 1.4, 0xfff0d0); puddle(0.4, -43, 3, 1.6, 0x9a4cff);
    bokeh(18, -14, 14, 0.5, 9, Z1 - 30, Z1 - 12);
    /* a strip of old posters peeling, a locked roller shutter with a tag sprayed across it, cable trays overhead */
    /* 2026-11-27 overnight: the shutters drawn as pressed slats, each lit on its crown and dark in its groove, grime rising from the foot, a sprayed tag of loops (no letters); a roller hood above, guide rails either side */
    for (var sh = 0; sh < 3; sh++) {
      var shT = tex(cv(256, 256, function (g, w, h) { g.fillStyle = '#585c60'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 10) { var gr = g.createLinearGradient(0, y, 0, y + 10); gr.addColorStop(0, '#7a7e82'); gr.addColorStop(0.35, '#62666a'); gr.addColorStop(0.8, '#3c3f42'); gr.addColorStop(1, '#222426'); g.fillStyle = gr; g.fillRect(0, y, w, 10); }
        for (var k = 0; k < 900; k++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '20,18,14' : '140,110,70') + ',' + (0.04 + rnd() * 0.08) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); }
        var dg = g.createLinearGradient(0, h, 0, h * 0.55); dg.addColorStop(0, 'rgba(24,20,14,0.75)'); dg.addColorStop(1, 'rgba(24,20,14,0)'); g.fillStyle = dg; g.fillRect(0, h * 0.55, w, h * 0.45);
        for (var r = 0; r < 4; r++) { var rx = rnd() * w, ry = h * (0.3 + rnd() * 0.5); g.fillStyle = 'rgba(' + (120 + (rnd() * 60 | 0)) + ',60,30,0.35)'; g.fillRect(rx, ry, 2, 6 + rnd() * 30); }
        if (sh === 1) { g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#d23a7a'; g.beginPath(); g.moveTo(30, 150); g.bezierCurveTo(60, 60, 110, 200, 140, 110); g.bezierCurveTo(165, 40, 200, 190, 230, 100); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#f2f2f0'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#1a1a1c'; g.beginPath(); g.arc(80, 120, 22, 0.3, 5.6); g.stroke(); g.beginPath(); g.arc(190, 140, 16, 2.5, 8.2); g.stroke(); }
      }));
      box(0.06, 2.4, 2.6, basic({ map: shT, lit: false, roughness: 0.55, metalness: 0.25 }), HW - 0.04, 1.25, -28 - sh * 2.8);
      box(0.32, 0.36, 2.7, basic({ color: 0x3e4144, lit: false, roughness: 0.6, metalness: 0.3 }), HW - 0.16, 2.62, -28 - sh * 2.8);
      [-1.33, 1.33].forEach(function (d) { box(0.1, 2.5, 0.08, basic({ color: 0x2c2e30, lit: false, roughness: 0.5, metalness: 0.4 }), HW - 0.08, 1.25, -28 - sh * 2.8 + d); });
      box(0.12, 0.05, 2.6, basic({ color: 0x1c1d1e, lit: false }), HW - 0.09, 0.06, -28 - sh * 2.8);
    }
    [[-1.9, 4.9], [1.9, 4.95]].forEach(function (q) { box(0.3, 0.04, LEN, basic({ color: 0x3a3b3c }), q[0], q[1], zc); for (var tz3 = Z0 - 1; tz3 > Z1; tz3 -= 2.2) box(0.02, 0.4, 0.02, basic({ color: 0x3a3b3c }), q[0], q[1] + 0.2, tz3); });
    /* the tunnel's lamps */ var LAMPS = [], lq; for (lq = Z0 - 6; lq > Z1; lq -= 9) LAMPS.push({ x: HW - 1.5, y: 3.3, z: lq, c: 0xfff0d0, i: 1.05, d: 15 }); /* 2026-11-27 overnight: eased so the glazed wall keeps its tiles by the lamps */
    LAMPS.push({ x: HW - 0.6, y: 4.3, z: Z0 - 9, c: 0xfff6e8, i: 0.8, d: 12 }, { x: -2.7, y: 2.4, z: -16, c: 0xffc878, i: 1.2, d: 9 }, { x: -2.7, y: 2.4, z: -23, c: 0xffc878, i: 1.2, d: 9 }, { x: -2.6, y: 2.6, z: Z1 - 10, c: 0x9a4cff, i: 1.4, d: 14 });
    var AMB = [0x4a4a52, 0x2a2826, 0.42, 0.16];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; tiredLamp(LAMPS[Math.min(LAMPS.length - 1, 2)]); untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(1.0) sepia(.08) contrast(1.08) brightness(.96)', scene: scene, length: P.len, fov: 62, near: 0.1, far: 200, bloom: [0.4, 0.5, 0.82], nearDist: 10, yawMax: 2.3, portal: { w: 6.4, h: 4.6 },
      pose: function (s) { var p = P.at(s); return { x: p[0], y: 1.66, z: p[1], yaw: P.yaw(s) }; },
      portalAt: function (s) { return { x: 0.4, y: 2.3, z: Z1 + 1.4 }; },
      lat: function () { return [-2.5, 3.2]; }, /* the fence to the glazed wall */
      update: function (dt, t, s, cam) { people(dt, t, cam || P.at(s)); myFX.forEach(function (f) { f(dt, t); }); } };
  }

  /* ================= York Road, to the Victory Arch (IMG_2592) ================= */
  function buildArch() {
    LITK = 0.5; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x0d0b09); scene.fog = new THREE.FogExp2(0x1a140e, 0.0042);
    var ARCH_X = 2.5, FACE_Z = -66; /* the front is built square at the pavement's end, then turned and set where the map has it */
    /* 2026-11-29 (Sam: "the angle of approach is totally wrong. You approach the steps at an angle from the north and the steps aren't directly in front of you"):
       on the map the Victory Arch steps face north onto Cab Road, and you come along from York Road heading east-south-east, so the front stands
       ahead to the right, turned some sixty degrees from you, its long west wing running away to the left (IMG_2592). The path bends round onto the steps. */
    var AX = 12, AZ = -63, AROT = -1.05, AC = Math.cos(AROT), AS = Math.sin(AROT), NX = AS, NZ = AC, UX = AC, UZ = -AS;
    function T(x, z) { var dx = x - ARCH_X, dz = z - FACE_Z; return [AX + dx * AC + dz * AS, AZ - dx * AS + dz * AC]; }
    var frontG = new THREE.Group(); frontG.rotation.y = AROT; frontG.position.set(AX - (ARCH_X * AC + FACE_Z * AS), 0, AZ - (-ARCH_X * AS + FACE_Z * AC));
    function gather(m) { scene.children.slice(m).forEach(function (o) { frontG.add(o); }); }
    plane(260, 200, basic({ color: 0x0c0c0d }), 0, -0.02, -30, 0, -Math.PI / 2); /* the road */
    plane(15, 90, basic({ map: rep(slabs, 6, 34), color: 0xd0a868 }), 3.5, 0, -22, 0, -Math.PI / 2); /* pavement under sodium lamps */
    plane(60, 14, basic({ map: rep(slabs, 22, 5), color: 0xcaa468 }), ARCH_X, 0.005, FACE_Z + 7, 0, -Math.PI / 2, frontG);
    box(0.25, 0.14, 76, basic({ color: 0x6a6258 }), -4.1, 0.05, -22);
    for (var m = 10; m > -52; m -= 6) plane(0.14, 2.6, basic({ color: 0x8a8a84 }), -8.6, 0.0, m, 0, -Math.PI / 2);
    /* the glass block on the right, and lit towers behind the station */
    var tw = winTex.clone(); tw.needsUpdate = true; tw.repeat.set(5, 9);
    box(34, 70, 46, basic({ map: tw }), 29, 35, -14); box(34.2, 4.4, 46.2, basic({ color: 0x0c0d0f }), 29, 2.2, -14);
    /* 2026-11-27 overnight: the block has floor slabs proud of the glass, fins down its street face, a crown, and a lit lobby at its foot */
    (function () { var dum = new THREE.Object3D(), slabM = basic({ color: 0x2a2c30, roughness: 0.6, metalness: 0.3 }), finM = basic({ color: 0x24272b, roughness: 0.4, metalness: 0.5 }), lobbyT = tex(cv(512, 192, function (g, w, h) { /* 2026-11-27 overnight: a lobby, not a gradient with blocks: lit ceiling, panelled back wall, a desk, a plant, two chairs, a floor that gives the lights back */
        g.fillStyle = '#c8b898'; g.fillRect(0, 0, w, 34); g.fillStyle = 'rgba(255,250,232,.95)'; for (var i = 0; i < 7; i++) g.fillRect(18 + i * 72, 12, 44, 6);
        var wl = g.createLinearGradient(0, 34, 0, 140); wl.addColorStop(0, '#a89474'); wl.addColorStop(1, '#7a6a52'); g.fillStyle = wl; g.fillRect(0, 34, w, 106); g.fillStyle = 'rgba(40,30,20,.35)'; for (var px = 0; px < w; px += 64) g.fillRect(px, 34, 2, 106);
        var lp = g.createRadialGradient(w / 2, 60, 6, w / 2, 60, 150); lp.addColorStop(0, 'rgba(255,236,200,.5)'); lp.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = lp; g.fillRect(0, 34, w, 106);
        var fl = g.createLinearGradient(0, 140, 0, h); fl.addColorStop(0, '#6a5a44'); fl.addColorStop(1, '#3a3026'); g.fillStyle = fl; g.fillRect(0, 140, w, h - 140); g.fillStyle = 'rgba(255,240,210,.18)'; for (var r = 0; r < 7; r++) g.fillRect(18 + r * 72, 150, 44, 34);
        g.fillStyle = '#2a2018'; g.fillRect(190, 104, 150, 44); g.fillStyle = '#d8c8a0'; g.fillRect(186, 100, 158, 6); g.fillStyle = 'rgba(255,230,180,.35)'; g.fillRect(196, 112, 138, 3);
        g.fillStyle = '#3a2c20'; g.fillRect(64, 132, 20, 18); g.fillStyle = '#26361e'; g.beginPath(); g.arc(74, 112, 22, 0, 7); g.arc(62, 98, 14, 0, 7); g.arc(86, 96, 15, 0, 7); g.fill();
        g.fillStyle = '#4a3a2c'; g.fillRect(400, 120, 34, 26); g.fillRect(444, 120, 34, 26); g.fillStyle = '#5a4836'; g.fillRect(398, 104, 6, 42); g.fillRect(442, 104, 6, 42); }));
      var slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(34.6, 0.28, 46.6), slabM, 19); for (var fl = 0; fl < 19; fl++) { dum.position.set(29, 4.4 + fl * 3.5, -14); dum.updateMatrix(); slabs.setMatrixAt(fl, dum.matrix); } slabs.userData.keepBox = true; scene.add(slabs);
      var fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 66, 0.12), finM, 21); for (var fn = 0; fn < 21; fn++) { dum.position.set(11.75, 37.4, -36.5 + fn * 2.25); dum.updateMatrix(); fins.setMatrixAt(fn, dum.matrix); } fins.userData.keepBox = true; scene.add(fins);
      box(35, 1.6, 47, slabM, 29, 70.8, -14); box(33.4, 0.5, 45.4, finM, 29, 71.85, -14);
      [-30, -18, -6, 6].forEach(function (lz, li) { plane(9, 3.4, basic({ map: lobbyT, color: [0x8a9cb0, 0xb09a68, 0x7aa0a0, 0xa08aa8][li], flat: true }), 11.8, 2.0, lz, -Math.PI / 2); }); for (var lm = 0; lm < 18; lm++) box(0.14, 3.6, 0.14, finM, 11.7, 2.0, -34.6 + lm * 2.65); box(0.6, 0.3, 46.4, finM, 11.6, 3.85, -14); /* the four lobbies that were built inside the block's base now stand in its glass */
      glow(10.6, 2.2, -14, 9, 0xffdca8, 0.25); pool(9.4, -14, 5, 20, 0xffdca8, 0.35); EXTRA.push({ x: 10.4, y: 2.4, z: -14, c: 0xffdca8, i: 0.5, d: 8 }); })();
    [[-70, -60, 24, 52], [-44, -120, 22, 64], [40, -130, 30, 80], [-100, -30, 26, 40], [-58, 10, 30, 36]].forEach(function (b) { var t = winTex.clone(); t.needsUpdate = true; t.repeat.set(b[2] / 9, b[3] / 9); box(b[2], b[3], b[2], basic({ map: t, fog: false, color: 0xc8c8c8 }), b[0], b[3] / 2, b[1]); });
    /* the station front: white stone, floodlit, the great arch lit from within */
    var mark1 = scene.children.length;
    var front = tex(cv(1024, 512, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b9b3a2'); gr.addColorStop(1, '#e6e0cf'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(70,64,52,.5)'; for (var y = 150; y < h; y += 30) g.fillRect(0, y, w, 2); g.fillStyle = '#8f8876'; g.fillRect(0, 96, w, 16); g.fillRect(0, 130, w, 6);
      for (var x = 40; x < w; x += 92) { if (Math.abs(x - w / 2) < 150) continue; /* 2026-11-27 overnight: sash windows, lit or giving back the street, with bars, a head and a sill, not black slots */
        [170, 330].forEach(function (wy, row) { var on = rnd() < (row ? 0.3 : 0.5), wg = g.createLinearGradient(0, wy, 0, wy + 110);
          if (on) { wg.addColorStop(0, '#f6d898'); wg.addColorStop(1, '#b8823c'); } else { wg.addColorStop(0, '#1a1814'); wg.addColorStop(0.7, '#2e2a22'); wg.addColorStop(1, '#4a4236'); }
          g.fillStyle = '#6a6252'; g.fillRect(x - 5, wy - 9, 54, 8); g.fillRect(x - 4, wy + 110, 52, 7); g.fillStyle = '#1a1712'; g.fillRect(x, wy, 44, 110); g.fillStyle = wg; g.fillRect(x + 3, wy + 3, 38, 104);
          if (on && rnd() < 0.5) { g.fillStyle = 'rgba(120,80,40,.55)'; g.fillRect(x + 3, wy + 3, 38, 30 + rnd() * 40); }
          g.fillStyle = on ? 'rgba(60,40,20,.85)' : 'rgba(90,82,70,.9)'; g.fillRect(x + 20, wy + 3, 3, 104); g.fillRect(x + 3, wy + 54, 38, 4); g.fillRect(x + 3, wy + 28, 38, 2); g.fillRect(x + 3, wy + 80, 38, 2); }); }
      g.fillStyle = '#f2ead6'; g.beginPath(); g.moveTo(w / 2 - 128, h); g.lineTo(w / 2 - 128, 250); g.arc(w / 2, 250, 128, Math.PI, 0); g.lineTo(w / 2 + 128, h); g.fill();
      var ag = g.createRadialGradient(w / 2, 400, 10, w / 2, 330, 200); ag.addColorStop(0, '#fff3c4'); ag.addColorStop(0.6, '#e2c060'); ag.addColorStop(1, '#8a6a22');
      g.fillStyle = ag; g.beginPath(); g.moveTo(w / 2 - 98, h); g.lineTo(w / 2 - 98, 256); g.arc(w / 2, 256, 98, Math.PI, 0); g.lineTo(w / 2 + 98, h); g.fill();
      g.fillStyle = '#a79f8c'; [w / 2 - 190, w / 2 + 150].forEach(function (x2) { g.fillRect(x2, 150, 40, 300); g.fillRect(x2 - 10, 300, 60, 24); }); /* piers and their sculpture blocks */
      g.fillStyle = '#cfc8b4'; g.beginPath(); g.moveTo(w / 2 - 110, 96); g.lineTo(w / 2, 30); g.lineTo(w / 2 + 110, 96); g.fill();
    }));
    plane(64, 32, basic({ map: front, fog: false, color: 0x8f8a80 }), ARCH_X, 16, FACE_Z, 0);
    box(0.08, 7, 0.08, basic({ color: 0x8a8a86 }), ARCH_X - 4, 35, FACE_Z - 0.5); plane(2.6, 1.5, basic({ color: 0x9a1c24, side: THREE.DoubleSide }), ARCH_X - 2.6, 37.4, FACE_Z - 0.5, 0);
    glow(ARCH_X, 7, FACE_Z + 1.5, 18, 0xffe2a0, 0.2);
    /* 2026-11-27 overnight: the steps are solid stone to the ground, laid in lengths with joints, worn pale down the middle where the feet go and grimed at the ends; each tread's nose stands a little proud with its shadow under it */
    var treadT = tex(cv(512, 64, function (g, w, h) { g.fillStyle = '#b4ad9a'; g.fillRect(0, 0, w, h); var wr = g.createLinearGradient(0, 0, w, 0); wr.addColorStop(0, 'rgba(40,34,26,0.35)'); wr.addColorStop(0.18, 'rgba(40,34,26,0)'); wr.addColorStop(0.35, 'rgba(255,250,236,0.12)'); wr.addColorStop(0.65, 'rgba(255,250,236,0.12)'); wr.addColorStop(0.82, 'rgba(40,34,26,0)'); wr.addColorStop(1, 'rgba(40,34,26,0.35)'); g.fillStyle = wr; g.fillRect(0, 0, w, h);
      for (var k = 0; k < 700; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,52,40,' + (0.05 + rnd() * 0.12) + ')' : 'rgba(240,234,220,' + (0.05 + rnd() * 0.1) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
      g.fillStyle = 'rgba(50,44,34,0.55)'; for (var jx = 40 + rnd() * 30; jx < w; jx += 70 + rnd() * 40) g.fillRect(jx, 0, 1.5, h); }));
    var treadM = basic({ map: treadT, lit: false, roughness: 0.85 }), noseM = basic({ color: 0xc8c1ae, lit: false, roughness: 0.8 }), shadM = basic({ color: 0x2a261e, flat: true });
    for (var st = 0; st < 6; st++) { var th = 0.17 * (st + 1), tz = FACE_Z + 5.2 - st * 0.5; box(15, th, 0.5, treadM, ARCH_X, th / 2, tz); box(15.02, 0.05, 0.06, noseM, ARCH_X, th - 0.025, tz + 0.27); box(15, 0.018, 0.01, shadM, ARCH_X, th - 0.06, tz + 0.255); }
    box(15, 1.02, 2.4, basic({ color: 0xb5ae9c }), ARCH_X, 0.51, FACE_Z + 1.2);
    gather(mark1);
    /* street lamps, twin heads, sodium; the lights at the crossing */
    [[-3.4, 4], [-3.4, -14], [-3.4, -32], [10.5, -4], [10.5, -24], [-3.4, -50], [-22, -44], [-22, -20], [10.5, -46]].forEach(function (p) {
      cyl(0.07, 0.11, 9.5, basic({ color: 0x1a1a1c, roughness: 0.5, metalness: 0.4 }), p[0], 4.75, p[1], null, 12); cyl(0.17, 0.19, 0.9, basic({ color: 0x1a1a1c, roughness: 0.5, metalness: 0.4 }), p[0], 0.45, p[1], null, 12); box(1.6, 0.1, 0.1, basic({ color: 0x1a1a1c }), p[0], 9.5, p[1]); [-0.8, 0.8].forEach(function (hx) { var hd = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.22, 14), basic({ color: 0x15151a, roughness: 0.5, metalness: 0.4 })); hd.position.set(p[0] + hx, 9.42, p[1]); scene.add(hd); }); /* 2026-11-27 overnight: turned posts with a base, and lantern heads */
      glow(p[0] - 0.8, 9.4, p[1], 7, 0xffae3a, 0.95); glow(p[0] + 0.8, 9.4, p[1], 7, 0xffae3a, 0.95);
    });
    [[-4.6, -40, 0xff2a1a], [-13.4, -40, 0xff2a1a], [-4.6, -6, 0x2aff7a]].forEach(function (p) { box(0.1, 3.2, 0.1, basic({ color: 0x151517 }), p[0], 1.6, p[1]); box(0.26, 0.8, 0.22, basic({ color: 0x0c0c0e }), p[0], 3.3, p[1]); glow(p[0], 3.4, p[1] + 0.15, 1.4, p[2], 1); });
    /* traffic */
    var cars = [];
    for (var c = 0; c < 7; c++) {
      var g = new THREE.Group(), dir = c % 2 ? 1 : -1, taxi = rnd() < 0.5;
      carShell(taxi, taxi ? 0x0c0c0e : [0x5a1418, 0x1a2230, 0x3a3a3c][c % 3], g); /* 2026-11-27 overnight: shaped, not two boxes */
      glow(-0.6, 0.75, -2.15, 1.5, 0xfff6d8, 1, g); glow(0.6, 0.75, -2.15, 1.5, 0xfff6d8, 1, g); glow(-0.6, 0.8, 2.15, 1.3, 0xff2010, 1, g); glow(0.6, 0.8, 2.15, 1.3, 0xff2010, 1, g);
      g.rotation.y = dir > 0 ? Math.PI : 0; scene.add(g); cars.push({ g: g, dir: dir, x: dir > 0 ? -6.6 : -11, z: -60 + rnd() * 90, v: 5 + rnd() * 4 });
    }
    /* ---------- 2026-11-27, detail ---------- */
    /* the front in relief: piers standing proud, a cornice, the sculpture groups, bracket lamps by the arch, brass rails up the steps */
    var mark2 = scene.children.length, stoneL = basic({ color: 0x8f8a7c }), stoneD = basic({ color: 0x6a665c });
    [-9.6, -6.6, 6.6, 9.6, -20, 20, -28, 28].forEach(function (dx) { box(1.4, 22, 0.9, stoneL, ARCH_X + dx, 11, FACE_Z + 0.45); box(1.8, 0.6, 1.2, stoneD, ARCH_X + dx, 22.3, FACE_Z + 0.5); box(1.8, 1.2, 1.2, stoneD, ARCH_X + dx, 0.6, FACE_Z + 0.5); });
    box(64, 0.9, 1.3, stoneD, ARCH_X, 23.4, FACE_Z + 0.55); box(64, 0.5, 0.9, stoneL, ARCH_X, 8.6, FACE_Z + 0.4); box(20, 1.2, 1.5, stoneL, ARCH_X, 25.2, FACE_Z + 0.6);
    [-8.1, 8.1].forEach(function (dx) { box(2.6, 3.2, 1.6, stoneL, ARCH_X + dx, 12.6, FACE_Z + 0.9); figure(3.4, stoneL, ARCH_X + dx - 0.5, 14.2, FACE_Z + 0.9, 0.2); figure(2.6, stoneL, ARCH_X + dx + 0.7, 14.2, FACE_Z + 1.1, -0.35); box(0.5, 0.06, 1.2, iron2(), ARCH_X + dx * 0.72, 5.2, FACE_Z + 1.0); glow(ARCH_X + dx * 0.72, 4.9, FACE_Z + 1.6, 3.4, 0xffe2a8, 0.8); kit.cone(scene, ARCH_X + dx * 0.72, 4.9, FACE_Z + 1.6, 4.9, 2.6, 0xffe2a8, 0.12); });
    box(5.2, 1.0, 2.2, stoneD, ARCH_X, 26.3, FACE_Z + 0.6); figure(4.6, stoneL, ARCH_X, 26.8, FACE_Z + 0.6, 0.1); figure(3.0, stoneL, ARCH_X - 1.6, 26.8, FACE_Z + 0.9, 0.4); figure(3.0, stoneL, ARCH_X + 1.6, 26.8, FACE_Z + 0.9, -0.4);
    /* 2026-11-27 overnight: the arch itself in the round. An archivolt and jambs stand proud, a keystone at the crown; behind the face a vault
       runs back three metres, lit warm from within, so the opening has depth and the portal sits inside it */
    var AR = 6.1, SPR = 16, stoneM = basic({ color: 0xa49e8e, roughness: 0.9 }), soff = basic({ color: 0x9a7e4c, roughness: 0.85, side: THREE.BackSide });
    var volt = new THREE.Mesh(new THREE.TorusGeometry(AR + 0.35, 0.42, 8, 40, Math.PI), stoneM); volt.position.set(ARCH_X, SPR, FACE_Z + 0.55); scene.add(volt);
    var volt2 = new THREE.Mesh(new THREE.TorusGeometry(AR + 1.15, 0.22, 6, 40, Math.PI), stoneM); volt2.position.set(ARCH_X, SPR, FACE_Z + 0.4); scene.add(volt2);
    [-1, 1].forEach(function (sd) { box(0.85, SPR - 1.0, 0.9, stoneM, ARCH_X + sd * (AR + 0.35), 1.0 + (SPR - 1.0) / 2, FACE_Z + 0.5); box(1.4, 0.55, 1.2, stoneD, ARCH_X + sd * (AR + 0.4), SPR, FACE_Z + 0.6); });
    var key = box(1.2, 1.9, 1.2, stoneM, ARCH_X, SPR + AR + 0.55, FACE_Z + 0.7); key.scale.x = 1;
    var vault = new THREE.Mesh(new THREE.CylinderGeometry(AR, AR, 3.2, 32, 1, true, -Math.PI / 2, Math.PI), soff); vault.rotation.x = Math.PI / 2; vault.position.set(ARCH_X, SPR, FACE_Z - 1.55); scene.add(vault);
    [-1, 1].forEach(function (sd) { plane(3.2, SPR - 1.0, basic({ color: 0xc8a868, roughness: 0.85 }), ARCH_X + sd * AR, 1.0 + (SPR - 1.0) / 2, FACE_Z - 1.55, -sd * Math.PI / 2); });
    for (var cf = 0; cf < 9; cf++) { var a9 = Math.PI * (cf + 0.5) / 9; var rib = box(0.25, 0.25, 3.2, basic({ color: 0x9a8058 }), ARCH_X + Math.cos(a9) * (AR - 0.1), SPR + Math.sin(a9) * (AR - 0.1), FACE_Z - 1.55); rib.rotation.z = a9; }
    plane(AR * 2, SPR + AR, new THREE.MeshBasicMaterial({ color: 0x3a2a14 }), ARCH_X, (SPR + AR) / 2, FACE_Z - 3.12, 0);
    var vq = T(ARCH_X, FACE_Z - 1.8); EXTRA.push({ x: vq[0], y: 11, z: vq[1], c: 0xffd890, i: 0.8, d: 10 });
    function iron2() { return basic({ color: 0x151517 }); }
    [-5.5, 0, 5.5].forEach(function (dx) { var r = box(0.05, 0.05, 3.4, basic({ color: 0x8a6a2a }), ARCH_X + dx, 1.55, FACE_Z + 3.9); r.rotation.x = -0.32; cyl(0.03, 0.03, 1.0, basic({ color: 0x8a6a2a }), ARCH_X + dx, 0.5, FACE_Z + 5.4); cyl(0.03, 0.03, 1.0, basic({ color: 0x8a6a2a }), ARCH_X + dx, 1.5, FACE_Z + 2.4); });
    gather(mark2); scene.add(frontG);
    /* floodlit along its length, as in the photograph: seen side-on, the west wing is far from every lamp the walk lights, and went black */
    frontG.traverse(function (o) { var m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || m.emissiveMap || m.emissive.getHex()) return; if (m.map) { m.emissiveMap = m.map; m.emissive.copy(m.color); m.emissiveIntensity = 0.32; } else m.emissive.copy(m.color).multiplyScalar(0.24); });
    /* the lamps' light in the air and on the stones; the front's light spilled down the steps; the road's shine */
    [[-3.4, 4], [-3.4, -14], [-3.4, -32], [10.5, -4], [10.5, -24], [-3.4, -50]].forEach(function (p) { kit.cone(scene, p[0], 9.3, p[1], 9.3, 5.2, 0xffae3a, 0.12); pool(p[0] + 1.5, p[1], 11, 11, 0xffa030, 0.5); streak(p[0] - 5, p[1], 4, 16, 0xffa030, 0.4); });
    pool(ARCH_X, FACE_Z + 7, 22, 16, 0xffe6b0, 0.55, frontG); streak(-8.8, -22, 5, 80, 0xffb060, 0.14);
    foot(11.72, -14, 46, -Math.PI / 2, 1.2);
    /* bollards on the kerb, a stand of hire bikes, a lit way-finding post, bins */
    for (var bz3 = 10; bz3 > -56; bz3 -= 3.8) { cyl(0.07, 0.085, 1.0, iron2(), -3.7, 0.5, bz3); }
    /* 2026-11-27 overnight: hire bikes in their docks, each with spoked wheels on hubs, a stepped-through frame, saddle, bars and a front carrier, not two rings and a bar */
    var tyreG = new THREE.TorusGeometry(0.31, 0.028, 6, 22), spokeG = new THREE.CylinderGeometry(0.004, 0.004, 0.6, 3), tubeG = new THREE.CylinderGeometry(0.022, 0.022, 1, 6), tyreM = basic({ color: 0x0c0c0e, lit: false, roughness: 0.9 }), spokeM = basic({ color: 0x8a8f96, lit: false, metalness: 0.6, roughness: 0.4 }), frameM = basic({ color: 0x8a1418, lit: false, roughness: 0.45, metalness: 0.2 }), dockM = basic({ color: 0x3a3d42, lit: false, roughness: 0.5, metalness: 0.5 });
    function tube(par, a, b, m, r) { var d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0), t = new THREE.Mesh(tubeG, m); t.scale.set(r || 1, d.length(), r || 1); t.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); t.rotation.z = Math.atan2(d.y, d.x) - Math.PI / 2; par.add(t); return t; }
    var bike0 = new THREE.Group(); [[-0.5, 0.34], [0.45, 0.34]].forEach(function (c) { var w = new THREE.Mesh(tyreG, tyreM); w.position.set(c[0], c[1], 0); bike0.add(w); for (var k = 0; k < 6; k++) { var sp = new THREE.Mesh(spokeG, spokeM); sp.position.set(c[0], c[1], 0); sp.rotation.z = k * Math.PI / 6; bike0.add(sp); } var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 8), spokeM); hub.rotation.x = Math.PI / 2; hub.position.set(c[0], c[1], 0); bike0.add(hub); });
    tube(bike0, [-0.5, 0.34], [-0.12, 0.36], frameM, 1.2); tube(bike0, [-0.12, 0.36], [-0.2, 0.86], frameM, 1.3); tube(bike0, [-0.12, 0.36], [0.33, 0.78], frameM, 1.6); tube(bike0, [-0.5, 0.34], [-0.2, 0.8], frameM, 0.9); tube(bike0, [0.33, 0.78], [0.45, 0.34], spokeM, 0.9); tube(bike0, [0.33, 0.78], [0.28, 1.0], spokeM, 0.9);
    var bar = new THREE.Mesh(tubeG, spokeM); bar.scale.set(0.9, 0.52, 0.9); bar.rotation.x = Math.PI / 2; bar.position.set(0.26, 1.0, 0); bike0.add(bar); var sad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 5), tyreM); sad.scale.set(1.3, 0.3, 0.6); sad.position.set(-0.22, 0.9, 0); bike0.add(sad);
    var carrier = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.34), frameM); carrier.position.set(0.5, 0.84, 0); carrier.userData.keepBox = true; bike0.add(carrier);
    for (var bk = 0; bk < 7; bk++) { var bx = 9.4, bzz = 2 - bk * 0.85; box(0.1, 0.62, 0.16, dockM, bx, 0.31, bzz); box(0.14, 0.08, 0.2, basic({ color: bk === 4 ? 0xe8452c : 0x35d06a, flat: true }), bx, 0.58, bzz); if (bk === 5) continue; var bc = bike0.clone(); bc.position.set(bx - 1.12, 0, bzz); scene.add(bc); }
    /* the way-finding post: a slim rounded slab with a yellow crown and a lit panel of map shapes (no words) */
    var wfT = tex(cv(128, 256, function (g, w, h) { g.fillStyle = '#e8eef4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8d2dc'; g.lineWidth = 6; for (var k = 0; k < 9; k++) { g.beginPath(); g.moveTo(rnd() * w, 0); g.lineTo(rnd() * w, h); g.stroke(); g.beginPath(); g.moveTo(0, rnd() * h); g.lineTo(w, rnd() * h); g.stroke(); } g.fillStyle = '#b8d8b0'; g.fillRect(70, 30, 40, 50); g.fillStyle = '#9cc0e0'; g.fillRect(0, 170, w, 22); g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(64, 128, 7, 0, 7); g.fill(); g.strokeStyle = '#2a3a5a'; g.lineWidth = 2; g.beginPath(); g.arc(64, 128, 34, 0, 7); g.stroke(); }));
    box(0.5, 2.6, 0.16, basic({ color: 0x23262b, lit: false, roughness: 0.5, metalness: 0.3 }), 6.5, 1.3, -28); box(0.52, 0.2, 0.18, basic({ color: 0xf2c94c, lit: false }), 6.5, 2.5, -28); plane(0.42, 1.2, basic({ map: wfT, flat: true, color: 0xd8e4f0 }), 6.5, 1.55, -27.915, 0); plane(0.42, 1.2, basic({ map: wfT, flat: true, color: 0xd8e4f0 }), 6.5, 1.55, -28.085, Math.PI); glow(6.5, 1.6, -27.6, 2.0, 0xcfe0f4, 0.35);
    /* bins: round, black with a gold band, a domed lid and a slot */
    [[7.8, -8], [-2.6, -40]].forEach(function (q) { cyl(0.27, 0.24, 0.92, basic({ color: 0x111316, lit: false, roughness: 0.45, metalness: 0.4 }), q[0], 0.46, q[1], null, 20); cyl(0.275, 0.275, 0.07, basic({ color: 0xa8844a, lit: false, roughness: 0.4, metalness: 0.7 }), q[0], 0.78, q[1], null, 20); var dm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), basic({ color: 0x111316, lit: false, roughness: 0.45, metalness: 0.4 })); dm.scale.y = 0.45; dm.position.set(q[0], 0.92, q[1]); scene.add(dm); box(0.3, 0.06, 0.1, basic({ color: 0x050505, flat: true }), q[0], 0.86, q[1] + 0.24); });
    /* the cars' wheels and their lights on the road */
    cars.forEach(function (c) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var wh = cyl(0.36, 0.36, 0.24, basic({ color: 0x08080a }), q[0] * 0.82, 0.36, q[1] * 1.3, c.g, 12); wh.rotation.z = Math.PI / 2; }); streak(0, -6.6, 2.2, 9, 0xfff2d0, 0.5, c.g); streak(0, 5.6, 2.0, 7, 0xff2010, 0.45, c.g); });
    /* the railway on its viaduct beyond the road, a lit train drawn across it */
    box(160, 1.4, 6, basic({ color: 0x0e0e10 }), -86, 9, -84); /* ends short of the station's west wing */ for (var ar = -140; ar < 0; ar += 14) box(2.4, 8.4, 6, basic({ color: 0x15130f }), ar, 4.2, -84);
    var tsd = trainSide(), vt = new THREE.Group(); vt.position.set(-70, 9.7, -84); vt.rotation.y = Math.PI / 2; scene.add(vt); for (var vc = 0; vc < 3; vc++) car(0, -21 + vc * 21, 20.4, basic({ map: tsd, color: 0xa0a0a0 }), basic({ color: 0x3a3c40 }), basic({ color: 0x111214 }), vt);
    /* along the pavement, then a bend (a curve from the pavement's line to the steps' line) to the foot of the steps, and straight up them,
       between the middle brass rail and the right-hand one (the portal is wide enough to take you there) */
    var LN = 2.75, PP = [[2.5, 12], [2.5, -34]], FT = [AX + NX * 9 + UX * LN, AZ + NZ * 9 + UZ * LN], tq = (2.5 - FT[0]) / NX, BC = [2.5, FT[1] + NZ * tq];
    for (var bq = 1; bq <= 12; bq++) { var u3 = bq / 12, a3 = (1 - u3) * (1 - u3), b3 = 2 * u3 * (1 - u3), c3 = u3 * u3; PP.push([a3 * 2.5 + b3 * BC[0] + c3 * FT[0], a3 * -34 + b3 * BC[1] + c3 * FT[1]]); }
    PP.push([AX + NX * 0.6 + UX * LN, AZ + NZ * 0.6 + UZ * LN]);
    var P = pathOf(PP), people = crowd(40, [-3, 8.5, -56, 14], { along: true, towards: 0.75, dim: 0.68, tint: 0xffd2a0 });
    function rise(x, z) { var dx = x - AX, dz = z - AZ, dd = dx * NX + dz * NZ; if (Math.abs(dx * UX + dz * UZ) > 8) return 0; return Math.max(0, Math.min(1.02, (5.4 - dd) / 3 * 1.02)); }
    /* ---------- 2026-11-27, second pass ---------- */
    headlight(cars[0].g, -2.6); headlight(cars[2].g, -2.6);
    steam(5.2, -17, 0.2); steam(-1.0, -43, 0.16);
    neon(11.92, 3.0, -8, -Math.PI / 2, 0x40c8ff, 'ring'); neon(11.92, 3.0, -21, -Math.PI / 2, 0xff5a3a, 'arrow'); neon(11.92, 3.0, 2, -Math.PI / 2, 0xff3a9a, 'glass');
    motes(-2.6, 1, -14, 2.2, 7.6, 80, 0xffae3a); motes(9.6, 1, -24, 2.2, 7.6, 80, 0xffae3a);
    puddle(1.0, -6, 3.4, 2, 0xffae3a); puddle(6, -20, 3, 1.8, 0x40c8ff); puddle(-1.5, -36, 3.6, 2, 0xffae3a); puddle(4, -47, 4, 2.2, 0xffe6b0); puddle(-9, -12, 5, 2.4, 0xffae3a);
    bokeh(40, -140, -20, 4, 60, -160, -70); bokeh(20, 30, 120, 10, 70, -160, -80);
    /* the ground floor of the glass block: lit lobbies behind glass, a revolving door, planters */
    [-30, -18, -6, 6].forEach(function (z, i) { box(0.08, 3.8, 0.12, basic({ color: 0x101214 }), 11.72, 1.9, z - 4.6); glow(11.2, 2.4, z, 5, [0x9ac0ff, 0xffd090, 0x90ffe0, 0xe0a0ff][i], 0.16); });
    /* 2026-11-27 overnight: the planters are troughs with a lipped rim and soil, planted with a low clipped shrub of small leaves (one cloud of leaf sprites), not five balls */
    var leafT = tex(cv(32, 32, function (g, w, h) { for (var k = 0; k < 9; k++) { g.fillStyle = 'rgba(' + (60 + rnd() * 50 | 0) + ',' + (90 + rnd() * 60 | 0) + ',' + (40 + rnd() * 30 | 0) + ',1)'; g.beginPath(); g.ellipse(6 + rnd() * 20, 6 + rnd() * 20, 3 + rnd() * 3, 1.6 + rnd() * 1.5, rnd() * 3.2, 0, 7); g.fill(); } })), shrubPos = [];
    [[10.9, -12], [10.9, -24], [10.9, 0]].forEach(function (q) { box(1.2, 0.56, 0.6, basic({ color: 0x3a3c40, lit: false, roughness: 0.8 }), q[0], 0.28, q[1]); box(1.28, 0.06, 0.68, basic({ color: 0x4a4c50, lit: false, roughness: 0.7 }), q[0], 0.58, q[1]); plane(1.1, 0.5, basic({ color: 0x14100c, flat: true }), q[0], 0.6, q[1], 0, -Math.PI / 2);
      for (var b = 0; b < 240; b++) { var u = rnd() * 2 - 1, v = rnd() * 2 - 1, hgt = Math.sqrt(Math.max(0, 1 - u * u * 0.7 - v * v * 0.7)); shrubPos.push(q[0] + u * 0.56, 0.68 + hgt * (0.34 + rnd() * 0.12), q[1] + v * 0.28); } });
    var shrub = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(shrubPos, 3)), new THREE.PointsMaterial({ map: leafT, size: 0.2, color: 0x4a5a3a, alphaTest: 0.5, transparent: false })); scene.add(shrub);
    /* the arch's lamps */ var LAMPS = []; [[-3.4, 4], [-3.4, -14], [-3.4, -32], [10.5, -4], [10.5, -24], [-3.4, -50], [-22, -44], [-22, -20], [10.5, -46]].forEach(function (p) { LAMPS.push({ x: p[0], y: 9.2, z: p[1], c: 0xffae3a, i: 2.4, d: 30 }); });
    var lq0 = T(ARCH_X, FACE_Z + 3), lq1 = T(ARCH_X - 5.8, FACE_Z + 1.8), lq2 = T(ARCH_X + 5.8, FACE_Z + 1.8), lq3 = T(ARCH_X, FACE_Z + 9);
    LAMPS.push({ x: lq0[0], y: 6, z: lq0[1], c: 0xffe2a0, i: 1.7, d: 34 }, { x: lq1[0], y: 4.9, z: lq1[1], c: 0xffe2a8, i: 1.3, d: 11 }, { x: lq2[0], y: 4.9, z: lq2[1], c: 0xffe2a8, i: 1.3, d: 11 }, { x: 6.5, y: 1.7, z: -27.4, c: 0xcfe0f4, i: 0.9, d: 6 }, { x: lq3[0], y: 14, z: lq3[1], c: 0xffe6c0, i: 1.6, d: 40 });
    var AMB = [0x2c2e3c, 0x1c160e, 0.4, 0.13];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; tiredLamp(LAMPS[Math.min(LAMPS.length - 1, 2)]); untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(1.02) sepia(.14) contrast(1.08) brightness(.96)', scene: scene, length: P.len, fov: 62, near: 0.15, far: 900, bloom: [0.4, 0.5, 0.88], nearDist: 12, yawMax: 2.3, portal: { w: 9.5, h: 10 },
      pose: function (s) { var p = P.at(s); return { x: p[0], y: 1.66 + rise(p[0], p[1]), z: p[1], yaw: P.yaw(s) }; },
      portalAt: function () { return { x: AX + NX * 0.15, y: 5.6, z: AZ + NZ * 0.15 }; },
      lat: function (s) { return s > P.len - 14 ? [-3.5, 3.5] : [-5.2, 6.6]; }, /* kerb to the glass block; then the steps */
      update: function (dt, t, s, cam) {
        people(dt, t, cam || P.at(s)); myFX.forEach(function (f) { f(dt, t); });
        cars.forEach(function (c) { c.z += c.dir * c.v * dt; if (c.z > 40) c.z = -70; if (c.z < -70) c.z = 40; c.g.position.set(c.x, 0, c.z); });
      } };
  }

  /* ================= the Waterloo concourse (IMG_2593) ================= */
  function buildConcourse() {
    LITK = 0.4; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x0c0d10); scene.fog = new THREE.FogExp2(0x16171b, 0.003);
    var HW = 56, Z0 = 2, Z1 = -36, H = 17, zc = (Z0 + Z1) / 2, depth = Z0 - Z1, GATE_X = 16;
    plane(HW * 2, depth + 80, basic({ map: rep(tile, 56, 60), color: 0x8e8a82, roughness: 0.38 }), 0, 0, zc - 40, 0, -Math.PI / 2);
    /* the roof: ridge and furrow glass on deep lattice girders, white floods beneath */
    var glazing = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#0d1014'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8f9498'; g.lineWidth = 2; for (var i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }), true);
    plane(HW * 2, depth + 80, basic({ map: rep(glazing, 40, 30) }), 0, H + 2, zc - 40, 0, Math.PI / 2);
    var spansW = [];
    for (var x = -HW + 4; x < HW; x += 8) {
      spansW.push({ a: [x, H + 1.7, zc - 40 + (depth + 80) / 2], b: [x, H + 1.7, zc - 40 - (depth + 80) / 2], h: 2.6, n: Math.round((depth + 80) / 2.2), t: 0.14 });
      for (var z = Z0 - 6; z > Z1 + 2; z -= 10) { box(0.6, 0.12, 1.2, basic({ color: 0xffffff }), x + 4, H - 1.2, z); glow(x + 4, H - 1.5, z, 6, 0xf2f6ff, 0.6); var s = plane(4, 8, basic({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), x + 4, 0.02, z, 0, -Math.PI / 2); s.renderOrder = 1; }
    }
    for (var z2 = Z0 - 8; z2 > Z1 - 76; z2 -= 12) spansW.push({ a: [-HW, H + 0.7, z2], b: [HW, H + 0.7, z2], h: 1.8, n: Math.round(HW * 2 / 1.6), t: 0.11 });
    kit.truss(scene, spansW, basic({ color: 0xd0d2d0, roughness: 0.5, metalness: 0.3 })); /* 2026-11-27 overnight: girders in the round */
    /* behind you: the stone wall, shops at floor level, a balcony of more above */
    var stoneT = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#b5ad9a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c6bfac'; for (var r = 0; r < 4; r++) for (var c = 0; c < 2; c++) g.fillRect(((c * 64 + (r % 2) * 32) % w) + 1, r * 32 + 1, 62, 30); }), true);
    plane(HW * 2, H + 2, basic({ map: rep(stoneT, 40, 6) }), 0, (H + 2) / 2, Z0, Math.PI);
    function shopFront(warm) { return tex(cv(512, 256, function (g, w, h) { paintShop(g, w, h, warm, 48, 256); g.fillStyle = '#15171b'; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); })); }
    for (var sx = -HW + 5; sx < HW - 5; sx += 9.2) { if (Math.abs(sx + 4.6 + 30) < 6) continue; plane(8.6, 4.2, basic({ map: shopFront(rnd() < 0.5) }), sx + 4.6, 2.1, Z0 - 0.05, Math.PI); plane(8.6, 3.4, basic({ map: shopFront(rnd() < 0.5) }), sx + 4.6, 7.4, Z0 - 0.06, Math.PI); }
    box(HW * 2, 0.4, 3.2, basic({ color: 0x8f897a }), 0, 5.3, Z0 - 1.6); plane(HW * 2, 1.1, basic({ color: 0xbfd0d6, transparent: true, opacity: 0.2, side: THREE.DoubleSide }), 0, 6.05, Z0 - 3.2, 0); box(HW * 2, 0.06, 0.06, basic({ color: 0x9aa0a6 }), 0, 6.62, Z0 - 3.2);
    plane(9, 5, basic({ color: 0x08080a }), -30, 2.5, Z0 - 0.04, Math.PI); /* the way in from the arch */
    [-HW, HW].forEach(function (wx) { plane(depth + 80, H + 2, basic({ map: rep(stoneT, 36, 6), color: 0xd0d0d0 }), wx, (H + 2) / 2, zc - 40, wx < 0 ? Math.PI / 2 : -Math.PI / 2); });
    /* 2026-11-27 overnight: the side walls are pilasters with tall glazed bays between, night blue through iron glazing bars, not a plain plane */
    (function () { var dum = new THREE.Object3D(), bayG = tex(cv(128, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1424'); gr.addColorStop(1, '#1a2230'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3e44'; for (var x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h); for (var y = 0; y <= h; y += 40) g.fillRect(0, y - 2, w, 4); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(0, h - 8, w, 8); g.fillStyle = 'rgba(255,220,160,.5)'; for (var k = 0; k < 6; k++) g.fillRect(8 + Math.floor(rnd() * 3) * 40, 60 + Math.floor(rnd() * 4) * 40, 28, 4); }));
      var zs = []; for (var bz = Z0 - 5; bz > Z1 - 60; bz -= 8) zs.push(bz);
      var pil = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, H + 2, 1.0), basic({ color: 0x8a8272, roughness: 0.85 }), zs.length * 2), pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 9.5), basic({ map: bayG, color: 0xd0d0d0 }), zs.length * 2), sill = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.35, 6.4), basic({ color: 0x7a7264, roughness: 0.85 }), zs.length * 4), k2 = 0, k3 = 0;
      [-HW, HW].forEach(function (wx) { var sg = wx < 0 ? 1 : -1; zs.forEach(function (bz) { dum.rotation.set(0, 0, 0); dum.position.set(wx + sg * 0.5, (H + 2) / 2, bz - 4); dum.updateMatrix(); pil.setMatrixAt(k2, dum.matrix); dum.position.set(wx + sg * 0.04, 8.6, bz); dum.rotation.y = sg * Math.PI / 2; dum.updateMatrix(); pane.setMatrixAt(k2, dum.matrix); k2++; dum.rotation.set(0, 0, 0); [3.7, 13.5].forEach(function (yy) { dum.position.set(wx + sg * 0.25, yy, bz); dum.updateMatrix(); sill.setMatrixAt(k3++, dum.matrix); }); }); });
      [pil, pane, sill].forEach(function (m) { m.userData.keepBox = true; scene.add(m); }); })();
    /* the gate line and the boards over it; platforms and trains beyond */
    kit.gateLine(scene, -HW + 4, HW - 4, Z1, 1.5); /* 2026-11-27 overnight: shaped gates with paddles */
    [-36, 0, 36].forEach(function (bx) { plane(32, 3.4, basic({ map: boardTex(8) }), bx, 6.1, Z1 + 1.3, 0); box(32.4, 3.7, 0.3, basic({ color: 0x15171b }), bx, 6.1, Z1 + 1.1); });
    var plate3 = tex(cv(128, 64, function (g, w, h) { g.fillStyle = '#0a2a5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 46px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', w / 2, h / 2 + 2); }));
    for (var p = 0; p < 11; p++) {
      var px = -HW + 8 + p * 10;
      box(1.6, 0.8, 0.1, basic(Math.abs(px - GATE_X) < 5 ? { map: plate3 } : { color: 0x0a2a5c }), Math.abs(px - GATE_X) < 5 ? GATE_X : px, 3.7, Z1 + 0.4);
      box(0.4, H + 1, 0.4, basic({ color: 0xc9ccc8 }), px + 5, (H + 1) / 2, Z1 - 1.2);
      box(4.4, 1.0, 70, basic({ color: 0x5c5a55 }), px, 0.5, Z1 - 40); box(4.5, 0.04, 70, basic({ color: 0x55534e, roughness: 0.75 }), px, 1.02, Z1 - 40); [-1, 1].forEach(function (sd) { box(0.14, 0.01, 70, basic({ color: 0xc9b23a }), px + sd * 1.75, 1.045, Z1 - 40); box(0.18, 0.08, 70, basic({ color: 0xc8c4b8, roughness: 0.6 }), px + sd * 2.16, 1.0, Z1 - 40); }); /* 2026-11-27 overnight: decks with yellow lines and a coping */
      if (p % 2 === 0) { var tx = px + 5; var ts = trainSide(), tsm = basic({ map: ts, roughness: 0.42, metalness: 0.12 }); for (var tc = 0; tc < 3; tc++) kit.car(scene, tx, 0.93, Z1 - 10.6 - 9.85 - tc * 19.9, 19.7, { side: tsm, roof: basic({ color: 0x55585c, roughness: 0.7 }), end: basic({ color: 0x1a1b1e }), dark: basic({ color: 0x141416 }), cab: basic({ color: 0xe6c21c, roughness: 0.5 }), glass: basic({ color: 0x0b0d12, roughness: 0.15, metalness: 0.3 }) }, tc === 0 ? { cab: 1 } : null); glow(tx - 0.85, 1.93, Z1 - 9.95, 1.6, 0xffffff, 0.9); glow(tx + 0.85, 1.93, Z1 - 9.95, 1.6, 0xffffff, 0.9); /* 2026-11-27 overnight: shaped cars */ }
    }
    /* way-finding posts, benches, the hanging clock, a bronze on a plinth */
    var totemT = tex(cv(128, 192, function (g, w, h) { g.fillStyle = '#2a6fd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f6fa'; g.fillRect(6, 44, w - 12, h - 50); g.strokeStyle = '#f4f6fa'; g.lineWidth = 5; [[22, 22, 0], [64, 22, -1.57], [106, 22, 3.14]].forEach(function (a) { g.save(); g.translate(a[0], a[1]); g.rotate(a[2]); g.beginPath(); g.moveTo(-10, 0); g.lineTo(8, 0); g.moveTo(2, -7); g.lineTo(10, 0); g.lineTo(2, 7); g.stroke(); g.restore(); });
      g.fillStyle = '#d4dbe6'; for (var k = 0; k < 7; k++) g.fillRect(12 + rnd() * 70, 52 + rnd() * 110, 14 + rnd() * 26, 8 + rnd() * 18); g.strokeStyle = '#9aa8bc'; g.lineWidth = 3; for (var t = 0; t < 5; t++) { g.beginPath(); g.moveTo(10, 60 + t * 24); g.lineTo(w - 10, 60 + t * 24); g.stroke(); } g.fillStyle = '#f2c94c'; g.fillRect(16, 168, w - 32, 6); g.fillStyle = '#e8452c'; g.beginPath(); g.arc(70, 118, 6, 0, 7); g.fill(); }));
    [[-18, -12], [6, -9], [24, -20], [-36, -22], [40, -10]].forEach(function (q) { box(1.1, 3.5, 0.24, basic({ color: 0xe4e4e0, lit: false, roughness: 0.35, metalness: 0.1 }), q[0], 1.75, q[1]); box(1.0, 0.08, 0.2, basic({ color: 0x2a2c30 }), q[0], 0.04, q[1]); /* 2026-11-27 overnight: the totems take the light, not glow flat white */ box(1.12, 0.5, 0.26, basic({ color: 0x5a2c8a }), q[0], 3.3, q[1]); box(0.86, 1.28, 0.262, basic({ color: 0x1a1c20, lit: false }), q[0], 1.6, q[1]); [0.132, -0.132].forEach(function (f) { plane(0.8, 1.2, basic({ map: totemT, flat: true, color: 0xe8eef6 }), q[0], 1.6, q[1] + f, f > 0 ? 0 : Math.PI); }); box(1.0, 0.03, 0.25, basic({ color: 0xb8b8b4, lit: false }), q[0], 2.32, q[1]); box(1.0, 0.03, 0.25, basic({ color: 0xb8b8b4, lit: false }), q[0], 0.9, q[1]); }); /* 2026-11-27 overnight: each totem's panel is a lit map in a dark frame on both faces, arrows above it, a station plan of shapes (no words), with seams across the body */
    /* 2026-11-27 overnight: slatted benches on iron ends, a turned bronze on a moulded plinth, the four-faced clock with its gilt rims */
    var slatM = basic({ color: 0x6a4428, roughness: 0.7 }), benchIron = basic({ color: 0x1e2024, roughness: 0.5, metalness: 0.5 });
    [[-8, -20], [0, -26], [30, -14], [-26, -14], [44, -24]].forEach(function (q) { for (var k = 0; k < 4; k++) box(3.4, 0.05, 0.13, slatM, q[0], 0.45, q[1] - 0.24 + k * 0.16); for (var k2 = 0; k2 < 3; k2++) { var bs = box(3.4, 0.12, 0.04, slatM, q[0], 0.62 + k2 * 0.16, q[1] + 0.34 + k2 * 0.03); bs.rotation.x = -0.18; } [-1.5, 0, 1.5].forEach(function (ex) { box(0.06, 0.42, 0.06, benchIron, q[0] + ex, 0.21, q[1] - 0.26); box(0.06, 0.95, 0.06, benchIron, q[0] + ex, 0.47, q[1] + 0.3); box(0.06, 0.05, 0.64, benchIron, q[0] + ex, 0.41, q[1] + 0.02); }); });
    box(0.06, 5.5, 0.06, basic({ color: 0x2a2c30 }), 0, H - 3.4, -17);
    var dial = tex(cv(256, 256, function (g, w, h) { g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1814'; g.lineCap = 'round'; for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2, r0 = i % 5 ? 108 : 92; g.lineWidth = i % 5 ? 2 : 7; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke(); } g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 52, 128 - 30); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 14, 128 - 96); g.stroke(); g.fillStyle = '#1a1814'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill(); }));
    var clk = new THREE.Group(), gilt = basic({ color: 0xb08a3a, roughness: 0.35, metalness: 0.7 }), cIron = basic({ color: 0x2a2620, roughness: 0.5, metalness: 0.4 });
    var cCase = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 1.7, 4, 1), cIron); cCase.rotation.y = Math.PI / 4; cCase.userData.keepBox = true; clk.add(cCase);
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(function (ry) { var f = new THREE.Group(); f.rotation.y = ry; var face = new THREE.Mesh(new THREE.CircleGeometry(0.66, 40), basic({ map: dial, color: 0xf6f2e4 })); face.position.z = 0.6; f.add(face); var rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 40), gilt); rim.position.z = 0.6; f.add(rim); clk.add(f); });
    var cDome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cIron); cDome.position.y = 0.85; clk.add(cDome); var cFin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), gilt); cFin.position.y = 1.55; clk.add(cFin); var cDrop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 12), gilt); cDrop.position.y = -1.15; cDrop.rotation.x = Math.PI; clk.add(cDrop);
    [0.85, -0.85].forEach(function (yy) { var band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 6, 4), gilt); band.rotation.x = Math.PI / 2; band.rotation.z = Math.PI / 4; band.position.y = yy; clk.add(band); });
    clk.position.set(0, H - 7, -17); scene.add(clk);
    var plin = basic({ color: 0x8a8478, roughness: 0.8 }), bronze = basic({ color: 0x7a5c36, roughness: 0.48, metalness: 0.3 }); kit.wear && kit.wear(bronze, 1.3); /* 2026-11-27 overnight: with nothing to mirror, full metal drew it black; now the lamp shows its form */
    box(2.0, 0.24, 2.0, plin, -10, 0.12, -12); box(1.5, 1.0, 1.5, plin, -10, 0.74, -12); box(1.76, 0.16, 1.76, plin, -10, 1.32, -12); box(1.6, 0.06, 1.6, plin, -10, 1.43, -12);
    figure(2.5, bronze, -10, 1.46, -12, 0.15); EXTRA.push({ x: -10, y: 5.2, z: -10.5, c: 0xffe6c0, i: 0.6, d: 6 });
    /* ---------- 2026-11-27, detail ---------- */
    /* great lit hoardings over the balcony, their colour on the floor; shop pods in the hall; bins; signs hung from the roof */
    function hoarding(seed) { return tex(cv(256, 128, function (g, w, h) { var hue = Math.floor(rnd() * 360), gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'hsl(' + hue + ',55%,42%)'); gr.addColorStop(1, 'hsl(' + ((hue + 50) % 360) + ',60%,22%)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (var i = 0; i < 5; i++) { g.fillStyle = 'hsla(' + ((hue + 180 + i * 20) % 360) + ',50%,70%,.35)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 14 + rnd() * 40, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(18, h - 30, 90, 8); g.fillRect(18, h - 18, 54, 5); })); }
    [-38, -14, 10, 34].forEach(function (hx, i) { plane(18, 6, basic({ map: hoarding(i), color: 0xb8b8b8, flat: true }), hx, 12.6, Z0 - 0.16, Math.PI); box(18.4, 6.4, 0.2, basic({ color: 0x101214 }), hx, 12.6, Z0 - 0.02); /* 2026-11-27 overnight: the picture sat inside its frame box and never showed; brought in front of it */ pool(hx, Z0 - 9, 16, 12, [0xff7ab0, 0x7ab0ff, 0xffc070, 0x8affc0][i], 0.22); });
    /* 2026-11-27 overnight: the pods have rounded corners, a counter round a glazed band, stock on lit shelves inside, an overhanging fascia with a light strip under it */
    function rslab(w, d, r, h, mat, x, y, z) { var sh = new THREE.Shape(), hw = w / 2, hd = d / 2; sh.moveTo(-hw + r, -hd); sh.lineTo(hw - r, -hd); sh.quadraticCurveTo(hw, -hd, hw, -hd + r); sh.lineTo(hw, hd - r); sh.quadraticCurveTo(hw, hd, hw - r, hd); sh.lineTo(-hw + r, hd); sh.quadraticCurveTo(-hw, hd, -hw, hd - r); sh.lineTo(-hw, -hd + r); sh.quadraticCurveTo(-hw, -hd, -hw + r, -hd); var g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); var m = new THREE.Mesh(g, mat); m.position.set(x, y, z); scene.add(m); return m; }
    /* 2026-11-27 overnight: the stock on shelves against a dark back, each shelf lit from above: bottles with shoulders and caps, packs with a label band, magazines standing tilted; a shelf lip with price tabs. Shapes and colour only */
    var stockT = tex(cv(512, 256, function (g, w, h) { g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h); for (var r = 0; r < 4; r++) { var y0 = r * 64, base = y0 + 56; var lg = g.createLinearGradient(0, y0, 0, base); lg.addColorStop(0, 'rgba(255,236,190,0.35)'); lg.addColorStop(1, 'rgba(255,236,190,0.04)'); g.fillStyle = lg; g.fillRect(0, y0, w, 56); var x = 3;
      while (x < w - 4) { var kind = rnd(), hue = Math.floor(rnd() * 360), col = 'hsl(' + hue + ',' + (45 + rnd() * 40) + '%,' + (38 + rnd() * 26) + '%)', run = 2 + (rnd() * 5 | 0);
        for (var n = 0; n < run && x < w - 4; n++) { if (kind < 0.35) { var bw = 9, bh = 34 + rnd() * 6; g.fillStyle = col; g.fillRect(x, base - bh + 10, bw, bh - 10); g.beginPath(); g.moveTo(x, base - bh + 10); g.quadraticCurveTo(x + bw / 2, base - bh - 2, x + bw, base - bh + 10); g.fill(); g.fillRect(x + 3, base - bh - 4, 3, 6); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + 1, base - bh * 0.55, bw - 2, 7); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 1, base - bh + 12, 2, bh - 16); x += bw + 2; }
          else if (kind < 0.75) { var pw = 16 + rnd() * 10, ph = 22 + rnd() * 16; g.fillStyle = col; g.fillRect(x, base - ph, pw, ph); g.fillStyle = 'hsl(' + ((hue + 160) % 360) + ',60%,80%)'; g.fillRect(x + 2, base - ph * 0.62, pw - 4, ph * 0.24); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + pw - 3, base - ph, 3, ph); x += pw + 1; }
          else { var mw = 22, mh = 44; g.save(); g.translate(x + mw / 2, base); g.rotate(-0.06 + rnd() * 0.12); g.fillStyle = col; g.fillRect(-mw / 2, -mh, mw, mh); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(-mw / 2 + 2, -mh + 3, mw - 4, 6); g.fillStyle = 'hsl(' + ((hue + 90) % 360) + ',50%,55%)'; g.fillRect(-mw / 2 + 3, -mh + 14, mw - 6, 18); g.restore(); x += mw + 1; } } x += 3 + rnd() * 6; }
      g.fillStyle = '#d8cdb6'; g.fillRect(0, base, w, 4); g.fillStyle = '#5a4a36'; g.fillRect(0, base + 4, w, 4); g.fillStyle = '#f4f2ea'; for (var t = 6; t < w; t += 34 + rnd() * 20) g.fillRect(t, base + 1, 9, 6); } }));
    var podDark = basic({ color: 0x1c1e22, roughness: 0.45, metalness: 0.3 }), podTop = basic({ color: 0x101214, roughness: 0.5 }), podWood = basic({ color: 0x6a4a2c, roughness: 0.55 });
    [[-12, -22], [28, -26], [-40, -14]].forEach(function (q) { rslab(5, 3.4, 0.6, 0.95, podDark, q[0], 0, q[1]); rslab(5.24, 3.64, 0.7, 0.07, podWood, q[0], 0.95, q[1]); var core = box(3.6, 1.2, 2.0, basic({ map: stockT, color: 0xf2dca8, flat: true }), q[0], 1.62, q[1]); core.userData.keepBox = true; rslab(4.9, 3.3, 0.55, 1.2, basic({ color: 0xd8e4ea, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false }), q[0], 1.02, q[1]); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { cyl(0.05, 0.05, 1.2, podDark, q[0] + c[0] * 2.25, 1.62, q[1] + c[1] * 1.45); }); rslab(5.6, 4.0, 0.8, 0.5, podTop, q[0], 2.22, q[1]); rslab(5.36, 3.76, 0.7, 0.03, basic({ color: 0xffe6b0, flat: true }), q[0], 2.2, q[1]); rslab(5.0, 3.4, 0.6, 0.12, podTop, q[0], 2.72, q[1]); glow(q[0], 1.9, q[1] + 2.2, 6, 0xffd890, 0.35); pool(q[0], q[1] + 3.4, 7, 4, 0xffd890, 0.4); pool(q[0], q[1] - 3.4, 7, 4, 0xffd890, 0.4); });
    [[-22, -18], [4, -14], [34, -20], [18, -8], [-44, -26]].forEach(function (q) { cyl(0.27, 0.25, 0.95, basic({ color: 0x15171b, roughness: 0.4, metalness: 0.5 }), q[0], 0.48, q[1], null, 20); cyl(0.3, 0.3, 0.06, basic({ color: 0x8a8f96, roughness: 0.3, metalness: 0.8 }), q[0], 0.97, q[1], null, 20); }); /* 2026-11-27 overnight: round bins with steel rims */
    [[-30, -14], [-4, -20], [GATE_X, -26], [40, -22]].forEach(function (q) { box(4, 0.6, 0.1, basic({ color: 0x0a2a5c }), q[0], 5.0, q[1]); for (var k = 0; k < 4; k++) plane(0.5, 0.14, basic({ color: 0xe8eef6 }), q[0] - 1.4 + k * 0.9, 5.0, q[1] + 0.06, 0); box(0.03, H - 5.3, 0.03, basic({ color: 0x8a8f96 }), q[0] - 1.8, 5.3 + (H - 5.3) / 2, q[1]); box(0.03, H - 5.3, 0.03, basic({ color: 0x8a8f96 }), q[0] + 1.8, 5.3 + (H - 5.3) / 2, q[1]); });
    /* the boards' amber on the floor; the dark at the foot of the walls; rope posts before the gates */
    pool(0, Z1 + 6, 100, 12, 0xffb030, 0.4); foot(0, Z0 - 0.1, HW * 2, Math.PI, 1.8);
    for (var rp = -HW + 6; rp < HW - 6; rp += 5) { if (Math.abs(rp - GATE_X) < 5) continue; cyl(0.04, 0.05, 0.95, basic({ color: 0x8a8f96 }), rp, 0.48, Z1 + 3.2); }
    var P = pathOf([[-30, 0.5], [-30, -8], [GATE_X - 6, -26], [GATE_X, Z1 + 0.8]]), people = crowd(78, [-HW + 2, HW - 2, Z1 + 2, Z0 - 4], { still: 0.2, dim: 0.9 });
    /* ---------- 2026-11-27, second pass ---------- */
    /* a flower stall by one of the pods: buckets of colour under a warm lamp; two yellow wet-floor signs; a cleaner's cart */
    var blooms = [0xff3a6a, 0xffc020, 0xff7a20, 0xb040ff, 0xffffff, 0xff5a9a, 0x40a0ff];
    /* 2026-11-27 overnight: the stall is a stepped wooden stand; galvanised buckets on it, each a bunch of stems with small heads and leaves, not a clump of balls */
    (function () { var standM = basic({ color: 0x5a3e26, roughness: 0.7 }); for (var st = 0; st < 3; st++) box(2.3, 0.12 + st * 0.22, 0.6, standM, -14.9, (0.12 + st * 0.22) / 2, -18.2 + st * 0.6);
      var N = 9 * 14, dum = new THREE.Object3D(), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0x302020 }), N), stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4), basic({ color: 0x2a5a2a, roughness: 0.8 }), N), leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.16), new THREE.MeshStandardMaterial({ color: 0x2f6a30, roughness: 0.8, side: THREE.DoubleSide }), N), k = 0, col = new THREE.Color();
      for (var fb = 0; fb < 9; fb++) { var fx2 = -15.6 + (fb % 3) * 0.7, fz2 = -18.2 + Math.floor(fb / 3) * 0.6, fy = 0.12 + Math.floor(fb / 3) * 0.22; cyl(0.17, 0.13, 0.36, basic({ color: 0x7a8088, roughness: 0.45, metalness: 0.25 }), fx2, fy + 0.18, fz2, null, 16); cyl(0.175, 0.175, 0.02, basic({ color: 0x9aa0a8, roughness: 0.4, metalness: 0.3 }), fx2, fy + 0.36, fz2, null, 16);
        var hue = blooms[fb % blooms.length]; for (var bl = 0; bl < 14; bl++, k++) { var a = rnd() * 6.283, r = rnd() * 0.1, tx = Math.cos(a) * r, tz = Math.sin(a) * r, h = 0.5 + rnd() * 0.15; dum.position.set(fx2 + tx * 1.6, fy + 0.2 + h / 2, fz2 + tz * 1.6); dum.rotation.set(tz * 2.2, 0, -tx * 2.2); dum.scale.set(1, h / 0.5, 1); dum.updateMatrix(); stems.setMatrixAt(k, dum.matrix); dum.position.set(fx2 + tx * 2.6, fy + 0.2 + h, fz2 + tz * 2.6); dum.scale.setScalar(0.8 + rnd() * 0.5); dum.updateMatrix(); heads.setMatrixAt(k, dum.matrix); col.setHex(rnd() < 0.8 ? hue : blooms[Math.floor(rnd() * blooms.length)]); heads.setColorAt(k, col); dum.position.set(fx2 + tx * 2, fy + 0.2 + h * 0.6, fz2 + tz * 2); dum.rotation.set(0, a, 0.6); dum.scale.setScalar(1); dum.updateMatrix(); leaves.setMatrixAt(k, dum.matrix); } }
      [heads, stems, leaves].forEach(function (m) { m.userData.keepBox = true; scene.add(m); }); })();
    EXTRA.push({ x: -15, y: 2.2, z: -17.6, c: 0xffd890, i: 1.3, d: 7 }); glow(-15, 2.3, -17.6, 3, 0xffd890, 0.4);
    [[2, -15], [-34, -27]].forEach(function (q) { [-0.12, 0.12].forEach(function (d) { var wf = box(0.34, 0.62, 0.02, new THREE.MeshStandardMaterial({ color: 0xf0c81e, roughness: 0.6, emissive: new THREE.Color(0xf0c81e), emissiveIntensity: 0.2 }), q[0], 0.3, q[1] + d); wf.rotation.x = d > 0 ? -0.36 : 0.36; }); });
    /* 2026-11-27 overnight: the cleaner's cart as a cart: a blue moulded body with two shelves on four castors, a hoop with a black sack, a yellow bucket with its wringer, a mop stood in it, spray bottles on top */
    (function () { var cx = 36, cz = -12, blue = basic({ color: 0x2a4a8a, lit: false, roughness: 0.5 }), steel = basic({ color: 0x8a8f96, lit: false, roughness: 0.35, metalness: 0.7 }), yel = basic({ color: 0xf0c81e, lit: false, roughness: 0.5 }), blk = basic({ color: 0x0a0a0c, lit: false, roughness: 0.35, metalness: 0.1 });
      [0.12, 0.5, 0.9].forEach(function (y) { box(0.56, 0.05, 0.9, blue, cx, y, cz); }); [[-0.26, -0.43], [0.26, -0.43], [-0.26, 0.43], [0.26, 0.43]].forEach(function (c) { box(0.05, 0.9, 0.05, blue, cx + c[0], 0.5, cz + c[1]); cyl(0.045, 0.045, 0.04, blk, cx + c[0], 0.045, cz + c[1], null, 10).rotation.x = Math.PI / 2; });
      box(0.5, 0.3, 0.8, basic({ color: 0x1d3566, lit: false }), cx, 0.3, cz); var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 20), steel); hoop.rotation.x = Math.PI / 2; hoop.position.set(cx, 0.95, cz - 0.7); scene.add(hoop); box(0.02, 0.85, 0.02, steel, cx, 0.5, cz - 0.48);
      var sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), blk); sack.scale.set(1, 1.9, 1); sack.position.set(cx, 0.55, cz - 0.7); scene.add(sack);
      cyl(0.18, 0.15, 0.28, yel, cx, 0.14, cz + 0.72, null, 14); box(0.18, 0.2, 0.22, yel, cx, 0.38, cz + 0.66); cyl(0.012, 0.012, 1.3, steel, cx + 0.05, 0.8, cz + 0.76).rotation.z = 0.1; var mop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), basic({ color: 0xc8c4b8, lit: false, roughness: 1 })); mop.scale.y = 0.6; mop.position.set(cx - 0.01, 0.22, cz + 0.74); scene.add(mop);
      [[0.12, -0.15, 0x3aa0e0], [0.12, 0.05, 0x6ad060], [-0.1, 0.2, 0xe05a8a]].forEach(function (b) { cyl(0.04, 0.045, 0.2, basic({ color: b[2], lit: false, roughness: 0.4 }), cx + b[0], 1.03, cz + b[1], null, 10); box(0.04, 0.06, 0.02, blk, cx + b[0], 1.16, cz + b[1]); }); })();
    neon(-12, 3.3, -20.2, 0, 0xff3a9a, 'glass'); neon(28, 3.3, -24.2, 0, 0x40d8ff, 'ring'); neon(-40, 3.3, -12.2, 0, 0xffb030, 'arrow');
    /* the hoardings' colour drawn out long across the polished floor; dust high in the floods' light */
    [-38, -14, 10, 34].forEach(function (hx, i) { streak(hx, Z0 - 12, 12, 22, [0xff7ab0, 0x7ab0ff, 0xffc070, 0x8affc0][i], 0.2); });
    motes(-10, 6, -16, 9, 9, 160, 0xf2f6ff); motes(20, 6, -18, 9, 9, 160, 0xf2f6ff);
    /* the concourse's lamps */ var LAMPS = [], lx2, lz2; for (lx2 = -HW + 4; lx2 < HW; lx2 += 8) for (lz2 = Z0 - 6; lz2 > Z1 + 2; lz2 -= 10) LAMPS.push({ x: lx2 + 4, y: H - 1.6, z: lz2, c: 0xf2f6ff, i: 1.1, d: 32 });
    [[-12, -22], [28, -26], [-40, -14]].forEach(function (q) { LAMPS.push({ x: q[0], y: 2, z: q[1] + 2.4, c: 0xffd890, i: 1.1, d: 8 }, { x: q[0], y: 2, z: q[1] - 2.4, c: 0xffd890, i: 1.1, d: 8 }); });
    for (lx2 = -44; lx2 <= 44; lx2 += 11) LAMPS.push({ x: lx2, y: 4.6, z: Z1 + 4, c: 0xffb030, i: 0.9, d: 14 });
    var AMB = [0x8c8e98, 0x4c4a44, 0.34, 0.13];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; tiredLamp(LAMPS[Math.min(LAMPS.length - 1, 2)]); untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(.98) sepia(.05) contrast(1.08) brightness(.96)', scene: scene, length: P.len, fov: 66, near: 0.15, far: 500, bloom: [0.32, 0.5, 0.86], nearDist: 9, yawMax: 2.3, portal: { w: 5.4, h: 4.4 },
      pose: function (s) { var p = P.at(s); return { x: p[0], y: 1.66, z: p[1], yaw: P.yaw(s) }; },
      portalAt: function () { return { x: GATE_X, y: 2.2, z: Z1 + 0.2 }; },
      lat: function (s) { return s < 6 ? [-2, 2] : s > P.len - 6 ? [-1.6, 1.6] : [-7, 7]; },
      update: function (dt, t, s, cam) { people(dt, t, cam || P.at(s)); myFX.forEach(function (f) { f(dt, t); }); } };
  }

  /* ================= platform 3 (IMG_2594) ================= */
  function buildPlatform() {
    LITK = 0.45; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x090a0c); scene.fog = new THREE.FogExp2(0x101114, 0.006);
    var DOOR_Z = -31, PW = 3.6;
    /* 2026-11-27 overnight: the platform is laid in slabs, each its own shade, with gum, stains and worn paths */
    var conc = tex(kit.soiled(cv(512, 512, function (g, w, h) { g.fillStyle = '#6e6c66'; g.fillRect(0, 0, w, h); for (var sy = 0; sy < 4; sy++) for (var sx = 0; sx < 3; sx++) { var v = 96 + Math.floor(rnd() * 26); g.fillStyle = 'rgb(' + v + ',' + (v - 2) + ',' + (v - 7) + ')'; g.fillRect(sx * 171 + 2, sy * 128 + 2, 167, 124); } for (var i = 0; i < 9000; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '30,30,30' : '200,198,190') + ',' + rnd() * 0.12 + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } for (var gm = 0; gm < 40; gm++) { g.fillStyle = 'rgba(30,30,28,' + (0.25 + rnd() * 0.4) + ')'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 3, 0, 7); g.fill(); } }), 'floor', 0.9), true);
    plane(PW * 2, 120, basic({ map: rep(conc, 2.4, 40), roughness: 0.7 }), 0, 0, -50, 0, -Math.PI / 2);
    var blister = tex(cv(64, 64, function (g, w, h) { g.fillStyle = '#b8a77a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,60,40,.55)'; for (var y = 4; y < h; y += 10) for (var x = (y / 10) % 2 ? 9 : 4; x < w; x += 10) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } g.fillStyle = 'rgba(60,55,45,.3)'; g.fillRect(0, 0, w, 1); }), true);
    [-1, 1].forEach(function (sd) { plane(0.4, 120, basic({ map: rep(blister, 1, 300), roughness: 0.8 }), sd * (PW - 1.18), 0.003, -50, 0, -Math.PI / 2); });
    [-1, 1].forEach(function (sd) { plane(0.42, 120, basic({ color: 0xc9b23a }), sd * (PW - 0.75), 0.004, -50, 0, -Math.PI / 2); plane(0.1, 120, basic({ color: 0xe8e4d8 }), sd * (PW - 0.12), 0.004, -50, 0, -Math.PI / 2); box(0.3, 1.1, 120, basic({ color: 0x4a4944 }), sd * (PW + 0.15), -0.55, -50); });
    plane(60, 140, basic({ color: 0x0d0d0e }), 0, -1.1, -50, 0, -Math.PI / 2);
    for (var hz = 2; hz > -100; hz -= 9) { var s = plane(3.5, 6, basic({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0.8, 0.01, hz, 0, -Math.PI / 2); s.renderOrder = 1; }
    /* the train on the left, its doors open by you; another across the track on the right */
    var side = trainSide(), body = basic({ color: 0xc9ccce }), sideM = basic({ map: side, roughness: 0.42, metalness: 0.15 }), sideM2 = basic({ map: side, color: 0xa8b4c4, roughness: 0.45, metalness: 0.15 }), roofM = basic({ color: 0x55585c, roughness: 0.7 }), endM = basic({ color: 0x1a1b1e });
    for (var c = 0; c < 6; c++) {
      var z = 2 - c * 20.3 - 10;
      car(-PW - 1.75, z, 20, sideM, roofM, endM); car(PW + 5.2, z - 6, 20, sideM2, roofM, endM); /* 2026-11-27 overnight: shaped bodies, not boxes */
    }
    box(0.1, 2.05, 1.5, basic({ color: 0x8a8068 }), -PW - 1.0, 1.2, DOOR_Z); glow(-PW - 0.2, 1.3, DOOR_Z, 2.2, 0xfff0c8, 0.1); /* 2026-11-27 overnight: the doorway is a recess, its leaves slid into their pockets */
    [-1, 1].forEach(function (sd) { box(0.5, 2.1, 0.06, basic({ color: 0x15161a }), -PW - 0.55, 1.22, DOOR_Z + sd * 0.78); }); box(0.5, 0.08, 1.62, basic({ color: 0x15161a }), -PW - 0.55, 2.28, DOOR_Z);
    [-1, 1].forEach(function (sd) { box(0.05, 2.05, 0.06, basic({ color: 0xe0b01c }), -PW - 0.39, 1.2, DOOR_Z + sd * 0.8); }); /* 2026-11-27 overnight: the leaves are in their pockets, out of sight; only the yellow edges show */
    plane(1.5, 1.0, basic({ color: 0xd9d4c6 }), -PW - 0.2, 0.004, DOOR_Z, 0, -Math.PI / 2);
    /* 2026-11-27 overnight: the car's shell is solid, so the vestibule modelled behind it never showed; the doorway shows it painted, in one-point view: the far door and its window, a lit ceiling strip, yellow poles, seat backs at the edges, a floor catching the light */
    var vest = tex(cv(192, 256, function (g, w, h) { var bx0 = 60, bx1 = 132, by0 = 78, by1 = 196;
      g.fillStyle = '#d8dcd8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#eef0ea'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(bx1, by0); g.lineTo(bx0, by0); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(80, 0); g.lineTo(112, 0); g.lineTo(100, by0); g.lineTo(92, by0); g.fill();
      var fg = g.createLinearGradient(0, by1, 0, h); fg.addColorStop(0, '#5a6274'); fg.addColorStop(1, '#3a4252'); g.fillStyle = fg; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(bx1, by1); g.lineTo(bx0, by1); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(70, h); g.lineTo(122, h); g.lineTo(100, by1); g.lineTo(92, by1); g.fill();
      g.fillStyle = '#b8bcb8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(bx0, by0); g.lineTo(bx0, by1); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(bx1, by0); g.lineTo(bx1, by1); g.lineTo(w, h); g.fill();
      g.fillStyle = '#c4c8c6'; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0); g.fillStyle = '#e0b01c'; g.fillRect(bx0 + 4, by0 + 4, 3, by1 - by0 - 4); g.fillRect(bx1 - 7, by0 + 4, 3, by1 - by0 - 4); g.fillRect(94, by0 + 4, 3, by1 - by0 - 4);
      g.fillStyle = '#141a22'; g.fillRect(bx0 + 12, by0 + 18, 24, 40); g.fillRect(bx1 - 36, by0 + 18, 24, 40); g.fillStyle = 'rgba(255,220,160,.35)'; g.fillRect(bx0 + 16, by0 + 30, 4, 4); g.fillRect(bx1 - 24, by0 + 40, 3, 3);
      g.fillStyle = '#2a3a6a'; g.beginPath(); g.moveTo(0, 120); g.lineTo(26, 128); g.lineTo(26, 200); g.lineTo(0, 214); g.fill(); g.beginPath(); g.moveTo(w, 120); g.lineTo(w - 26, 128); g.lineTo(w - 26, 200); g.lineTo(w, 214); g.fill(); g.fillStyle = '#b0242c'; g.fillRect(4, 118, 18, 8); g.fillRect(w - 22, 118, 18, 8);
      g.fillStyle = '#e0b01c'; g.fillRect(34, 0, 5, h); g.fillRect(w - 39, 0, 5, h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(35, 0, 1.5, h); g.fillRect(w - 38, 0, 1.5, h); }));
    plane(1.5, 2.05, basic({ map: vest, color: 0xe8e8e8, flat: true }), -PW - 0.302, 1.2, DOOR_Z, Math.PI / 2);
    /* the roof and its columns; lamps; the indicator with its amber rows; the blue 3 */
    plane(40, 130, basic({ color: 0x15161a }), 0, 10.6, -50, 0, Math.PI / 2);
    /* 2026-11-27 overnight: the canopy is ridge and furrow, glass in iron glazing bars, sooted; the night shows dimly through it */
    var canopy = tex(kit.soiled(cv(256, 256, function (g, w, h) { g.fillStyle = '#1c2230'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 64) { var gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#2c3444'); gr.addColorStop(0.5, '#141a24'); gr.addColorStop(1, '#262e3c'); g.fillStyle = gr; g.fillRect(0, y, w, 64); } g.fillStyle = '#3a3c40'; for (var x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); for (var y2 = 0; y2 < h; y2 += 64) { g.fillRect(0, y2, w, 6); g.fillRect(0, y2 + 31, w, 2); } }), 'soot', 0.7), true);
    [-1, 1].forEach(function (sd) { for (var rz = 0; rz < 3; rz++) { var cp = plane(10, 130, basic({ map: rep(canopy, 4, 52), color: 0x9098a8, roughness: 0.62, metalness: 0.0, side: THREE.DoubleSide }), 0.6 + sd * 2.4 + (rz - 1) * 9.8, 9.0, -50, 0, Math.PI / 2); cp.rotation.y = sd * 0.32; } });
    for (var rb = -12; rb <= 14; rb += 4.9) box(0.12, 0.22, 130, basic({ color: 0x2e3034 }), rb, 8.0, -50);
    var spansP = []; for (var tz = 0; tz > -110; tz -= 6) spansP.push({ a: [-11, 7.25, tz], b: [15, 7.25, tz], h: 1.5, n: 18, t: 0.1 }); kit.truss(scene, spansP, basic({ color: 0x9a9c98, roughness: 0.55, metalness: 0.3 })); /* 2026-11-27 overnight: girders in the round */
    var colBaseG = new THREE.LatheGeometry([[0, 0], [0.35, 0], [0.35, 0.09], [0.32, 0.11], [0.31, 0.15], [0.335, 0.19], [0.33, 0.23], [0.29, 0.27], [0.275, 0.3], [0.275, 1.02], [0.29, 1.06], [0.3, 1.12], [0.28, 1.16], [0.22, 1.2], [0.17, 1.24], [0, 1.24]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 20);
    var colBaseM = basic({ color: 0x55585c, lit: false, roughness: 0.5, metalness: 0.45, map: tex(cv(64, 128, function (g, w, h) { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); for (var k = 0; k < 260; k++) { var y = h - Math.pow(rnd(), 2.2) * h * 0.7; g.fillStyle = rnd() < 0.6 ? 'rgba(40,36,30,' + (0.1 + rnd() * 0.25) + ')' : 'rgba(255,255,255,' + (0.1 + rnd() * 0.2) + ')'; g.fillRect(rnd() * w, y, 1 + rnd() * 5, 1 + rnd() * 2); } var gr = g.createLinearGradient(0, h, 0, h * 0.6); gr.addColorStop(0, 'rgba(30,26,20,0.45)'); gr.addColorStop(1, 'rgba(30,26,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); })) });
    colBaseM.map.wrapS = THREE.RepeatWrapping; colBaseM.map.repeat.set(3, 1); colBaseM.map.flipY = true;
    for (var cz = -4; cz > -100; cz -= 12) { cyl(0.16, 0.16, 7, basic({ color: 0xa8a69c, roughness: 0.6, metalness: 0.3 }), PW - 1.5, 3.5, cz, null, 16); var cb = new THREE.Mesh(colBaseG, colBaseM); cb.position.set(PW - 1.5, 0, cz); scene.add(cb); /* 2026-11-27 overnight: a turned cast base, plinth, roll and collar, scuffed by feet, not a can */ cyl(0.26, 0.16, 0.3, basic({ color: 0xa8a69c, roughness: 0.6, metalness: 0.3 }), PW - 1.5, 6.85, cz, null, 16); /* 2026-11-27 overnight: round columns with a cast base and a flared head */ box(0.9, 0.12, 0.3, basic({ color: 0xffffff }), 0.6, 5.6, cz + 5); glow(0.6, 5.4, cz + 5, 4.5, 0xf4f6ff, 0.7); }
    var ind = tex(cv(512, 512, function (g, w, h) { g.fillStyle = '#08090b'; g.fillRect(0, 0, w, h); g.fillStyle = '#141519'; for (var gy = 0; gy < h; gy += 4) for (var gx = 0; gx < w; gx += 4) g.fillRect(gx, gy, 3, 3); function dots(x, y, wd, rows) { g.fillStyle = '#ffb030'; for (var xx = x; xx < x + wd; xx += 4) for (var k = 0; k < rows; k++) if (rnd() < 0.9) g.fillRect(Math.floor(xx / 4) * 4, Math.floor((y + k * 4) / 4) * 4, 3, 3); } dots(28, 32, 140, 10); dots(320, 32, 160, 10); for (var r = 0; r < 7; r++) { var x = 28; while (x < 460) { var bw = 20 + rnd() * 80; if (rnd() < 0.8) dots(x, 112 + r * 52, Math.min(bw, 480 - x), 6); x += bw + 16; } } })); /* 2026-11-27 overnight: dot-matrix like the hall's boards */
    box(1.3, 1.3, 0.2, basic({ color: 0x111214 }), 1.4, 4.4, -9); plane(1.2, 1.2, basic({ map: ind }), 1.4, 4.4, -8.89, 0); box(0.05, 2.4, 0.05, basic({ color: 0x2a2c30 }), 1.4, 6.2, -9);
    var p3 = tex(cv(64, 64, function (g, w, h) { g.fillStyle = '#0a2a5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 48px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', w / 2, h / 2 + 3); }));
    [-14, -40].forEach(function (z3) { box(0.5, 0.5, 0.06, basic({ map: p3 }), PW - 1.5, 3.2, z3 + 0.2); });
    plane(40, 12, basic({ color: 0x0a0a0c }), 0, 4, -112, 0); glow(-9, 3, -110, 3, 0xff2a1a, 0.9); glow(6, 3.4, -110, 3, 0x2aff7a, 0.7);
    /* ---------- 2026-11-27, detail ---------- */
    /* through the open door: the vestibule's floor, a yellow pole, seat backs, the far door's window */
    box(2.6, 0.06, 1.5, basic({ color: 0x2a3040 }), -PW - 1.75, 0.2, DOOR_Z); cyl(0.025, 0.025, 2.0, basic({ color: 0xe0b01c }), -PW - 1.2, 1.2, DOOR_Z); cyl(0.025, 0.025, 2.0, basic({ color: 0xe0b01c }), -PW - 2.3, 1.2, DOOR_Z);
    [-1, 1].forEach(function (sd) { box(0.5, 0.9, 0.1, basic({ color: 0x2a3a6a }), -PW - 1.2, 0.9, DOOR_Z + sd * 0.9); box(0.5, 0.9, 0.1, basic({ color: 0x2a3a6a }), -PW - 2.3, 0.9, DOOR_Z + sd * 0.9); });
    plane(1.1, 0.9, basic({ color: 0x15202c }), -PW - 3.1, 1.5, DOOR_Z, Math.PI / 2); box(0.2, 0.04, 1.5, basic({ color: 0xffffff }), -PW - 1.75, 2.2, DOOR_Z); pool(-PW + 0.6, DOOR_Z, 3.5, 3, 0xfff0c8, 0.6);
    /* gaps and bellows between the cars; the lamps' light down through the air and on the platform; wet shine along the edge */
    for (var gc = 0; gc < 6; gc++) { box(2.5, 2.3, 0.34, basic({ color: 0x0c0c0e }), -PW - 1.75, 1.35, 2 - gc * 20.3 - 20.15); box(2.5, 2.3, 0.34, basic({ color: 0x0c0c0e }), PW + 5.2, 1.35, 2 - gc * 20.3 - 26.15); }
    for (var cz3 = -4; cz3 > -100; cz3 -= 12) { kit.cone(scene, 0.6, 5.5, cz3 + 5, 5.5, 3.6, 0xf4f6ff, 0.10); pool(0.6, cz3 + 5, 7, 8, 0xf4f6ff, 0.35); }
    streak(-PW + 0.6, -50, 1.4, 120, 0xfff0d0, 0.35); streak(PW - 0.5, -50, 1.2, 120, 0xdfe8ff, 0.2);
    /* benches, a help point with its blue lamp, a hung sign, conduit along the roof, the brackets on the columns */
    var pbM = basic({ color: 0x4a5058, roughness: 0.4, metalness: 0.6 }), pbD = basic({ color: 0x23262b, roughness: 0.5, metalness: 0.5 }); [-18, -52].forEach(function (z) { for (var st2 = 0; st2 < 3; st2++) { var sz = z + 1.9 + st2 * 0.7; for (var sl = 0; sl < 5; sl++) box(0.08, 0.03, 0.58, pbM, PW - 1.68 + sl * 0.09, 0.47, sz); for (var bl2 = 0; bl2 < 5; bl2++) { var bk2 = box(0.025, 0.07, 0.58, pbM, PW - 1.24 + bl2 * 0.012, 0.58 + bl2 * 0.09, sz); bk2.rotation.z = 0.14; } if (st2 < 2) box(0.44, 0.04, 0.05, pbD, PW - 1.48, 0.64, sz + 0.35); } [z + 1.6, z + 3.6].forEach(function (lz) { box(0.06, 0.46, 0.06, pbD, PW - 1.66, 0.23, lz); box(0.06, 0.46, 0.06, pbD, PW - 1.3, 0.23, lz); box(0.42, 0.05, 0.06, pbD, PW - 1.48, 0.45, lz); }); }); /* 2026-11-27 overnight: three metal-slatted seats with armrests between, not two slabs */
    box(0.3, 1.7, 0.2, basic({ color: 0xe8e8e4 }), PW - 1.5, 0.85, -22.5); glow(PW - 1.5, 1.8, -22.5, 1.1, 0x3a8cff, 0.9);
    box(2.2, 0.5, 0.08, basic({ color: 0x0a2a5c }), 0.6, 3.6, -20); plane(1.2, 0.12, basic({ color: 0xe8eef6 }), 0.4, 3.6, -19.95, 0); box(0.03, 3, 0.03, basic({ color: 0x8a8f96 }), -0.3, 5.3, -20); box(0.03, 3, 0.03, basic({ color: 0x8a8f96 }), 1.5, 5.3, -20);
    [[-1.2, 6.9], [2.2, 6.95], [2.5, 6.8]].forEach(function (q) { box(0.07, 0.07, 120, basic({ color: 0x2c2e32 }), q[0], q[1], -50); });
    for (var cz4 = -4; cz4 > -100; cz4 -= 12) { var brk = box(0.08, 0.08, 1.6, basic({ color: 0xa8a69c }), PW - 1.5, 6.1, cz4); brk.rotation.y = Math.PI / 2; brk.rotation.z = 0.6; }
    for (var sg = 0; sg < 5; sg++) glow(-12 + sg * 6 + rnd() * 2, 2.5 + rnd() * 2, -108, 2, sg % 2 ? 0xff2a1a : 0xffb030, 0.8);
    var P = pathOf([[0.8, 4], [0.8, DOOR_Z + 3.2], [-1.6, DOOR_Z], [-PW - 0.1, DOOR_Z]]), people = crowd(9, [-1.6, 2.4, -90, 2], { along: true, towards: 0.7, dim: 0.85 });
    /* ---------- 2026-11-27, second pass ---------- */
    [-4, -16, -28].forEach(function (cz5) { motes(0.6, 0.8, cz5 + 5, 1.6, 4.4, 70, 0xf4f6ff); });
    steam(-PW + 0.3, DOOR_Z - 9, 0.16); steam(-PW + 0.3, DOOR_Z + 12, 0.12);
    puddle(1.2, -12, 2.4, 1.4, 0xf4f6ff); puddle(-1.6, -22, 2, 1.2, 0xfff0c8); puddle(0.4, -44, 3, 1.6, 0xf4f6ff); puddle(-2.2, -6, 1.8, 1.1, 0xf0dfa6);
    bokeh(26, -40, 40, 1, 16, -150, -112);
    /* hazard chevrons at the open door; a red fire point; a lit timetable case; a bin with a yellow lid; the far signals */
    var haz = tex(cv(64, 16, function (g, w, h) { g.fillStyle = '#e0b01c'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; for (var i = -16; i < w; i += 16) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 8, h); g.lineTo(i + 16, 0); g.lineTo(i + 8, 0); g.fill(); } }), true);
    plane(1.5, 0.14, basic({ map: rep(haz, 3, 1) }), -PW + 0.1, 0.008, DOOR_Z, 0, -Math.PI / 2).rotation.z = Math.PI / 2;
    /* 2026-11-27 overnight: the fire point is a red cabinet with a white plate and a window, an extinguisher on a bracket beside it; the timetable case is framed on a post with a printed sheet of ruled columns behind its glass (no words) */
    var fireM = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.45, emissive: new THREE.Color(0xc81e1e), emissiveIntensity: 0.2 });
    box(0.3, 0.5, 0.2, fireM, PW - 1.5, 1.4, -34.2); box(0.08, 1.9, 0.08, basic({ color: 0x2a2c30, lit: false, metalness: 0.5, roughness: 0.4 }), PW - 1.5, 0.95, -34.34); box(0.3, 0.04, 0.3, basic({ color: 0x2a2c30, lit: false }), PW - 1.5, 0.02, -34.34); /* on its own post, not hung on the air */ plane(0.2, 0.08, basic({ color: 0xf2f2ee, flat: true }), PW - 1.5, 1.56, -34.095, 0); plane(0.16, 0.2, basic({ color: 0x3a0808, flat: true }), PW - 1.5, 1.34, -34.095, 0);
    cyl(0.07, 0.07, 0.42, fireM, PW - 1.5, 0.52, -34.15, null, 14); var exTop = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), fireM); exTop.position.set(PW - 1.5, 0.73, -34.15); scene.add(exTop); box(0.03, 0.07, 0.12, basic({ color: 0x1a1a1c, lit: false }), PW - 1.5, 0.8, -34.15); box(0.16, 0.04, 0.03, basic({ color: 0x1a1a1c, lit: false }), PW - 1.5, 0.84, -34.12); cyl(0.012, 0.012, 0.3, basic({ color: 0x0a0a0a, lit: false }), PW - 1.43, 0.62, -34.1, null, 5).rotation.z = 0.25; box(0.06, 0.03, 0.16, basic({ color: 0x2a2c30, lit: false, metalness: 0.5 }), PW - 1.5, 0.5, -34.26);
    var ttT = tex(cv(256, 192, function (g, w, h) { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c3a7a'; g.fillRect(0, 0, w, 26); g.fillStyle = '#f2c94c'; g.fillRect(8, 8, 26, 10); for (var c = 0; c < 4; c++) { var x0 = 8 + c * 62; g.fillStyle = '#c8d0dc'; g.fillRect(x0, 34, 56, 8); for (var r = 0; r < 22; r++) { g.fillStyle = r % 2 ? '#e8ecf2' : '#f4f6f8'; g.fillRect(x0, 46 + r * 6.4, 56, 6.4); g.fillStyle = '#3a4250'; g.fillRect(x0 + 2, 48 + r * 6.4, 10 + rnd() * 6, 2); g.fillRect(x0 + 20, 48 + r * 6.4, 14 + rnd() * 18, 2); } } g.strokeStyle = '#9aa4b4'; g.lineWidth = 1; for (var c2 = 1; c2 < 4; c2++) { g.beginPath(); g.moveTo(8 + c2 * 62 - 3, 34); g.lineTo(8 + c2 * 62 - 3, h - 4); g.stroke(); } }));
    box(0.12, 1.0, 1.4, basic({ color: 0x15171b, lit: false, roughness: 0.4, metalness: 0.4 }), PW - 1.5, 1.6, -45.9); /* turned to face the way its sheet does */ plane(1.25, 0.85, new THREE.MeshBasicMaterial({ map: ttT, color: 0xd8e4f0 }), PW - 1.57, 1.6, -45.9, -Math.PI / 2); plane(1.25, 0.85, basic({ color: 0xcfe0f4, transparent: true, opacity: 0.08, depthWrite: false }), PW - 1.575, 1.6, -45.9, -Math.PI / 2); box(0.08, 1.1, 0.08, basic({ color: 0x15171b, lit: false, metalness: 0.4 }), PW - 1.5, 0.55, -45.9); EXTRA.push({ x: PW - 2.1, y: 1.6, z: -45.9, c: 0xcfe0f4, i: 0.9, d: 5 });
    cyl(0.27, 0.25, 0.9, basic({ color: 0x2a2c30, roughness: 0.45, metalness: 0.4 }), PW - 1.5, 0.45, -11, null, 20); cyl(0.29, 0.29, 0.08, new THREE.MeshStandardMaterial({ color: 0xe0b01c, roughness: 0.6 }), PW - 1.5, 0.94, -11, null, 20); var bdome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0b01c, roughness: 0.6 })); bdome.scale.y = 0.4; bdome.position.set(PW - 1.5, 0.98, -11); scene.add(bdome); /* 2026-11-27 overnight: a round bin with a domed lid */
    [[-9, 0xff2a1a], [-5.5, 0xffb030], [6, 0x30ff60], [9.5, 0xff2a1a]].forEach(function (q) { box(0.12, 4.2, 0.12, basic({ color: 0x101214 }), q[0], 2.1, -104); box(0.4, 1.0, 0.3, basic({ color: 0x0a0a0c }), q[0], 4.4, -104); glow(q[0], 4.5, -103.7, 1.6, q[1], 1); });
    /* the platform's lamps */ var LAMPS = [], lq2; for (lq2 = -4; lq2 > -100; lq2 -= 12) LAMPS.push({ x: 0.6, y: 5.4, z: lq2 + 5, c: 0xf4f6ff, i: 2.0, d: 17 });
    LAMPS.push({ x: -PW - 1.6, y: 1.9, z: DOOR_Z, c: 0xfff0c8, i: 1.1, d: 6 }); for (lq2 = -8; lq2 > -100; lq2 -= 10) LAMPS.push({ x: -PW - 0.3, y: 2.2, z: lq2, c: 0xf0dfa6, i: 0.7, d: 6 });
    var AMB = [0x3c3e48, 0x2a2a2e, 0.42, 0.15];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; tiredLamp(LAMPS[Math.min(LAMPS.length - 1, 2)]); untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(1.0) sepia(.05) contrast(1.1) brightness(.95)', scene: scene, length: P.len, fov: 64, near: 0.1, far: 300, bloom: [0.36, 0.5, 0.84], nearDist: 5, yawMax: 2.3, portal: { w: 1.9, h: 2.5 },
      pose: function (s) { var p = P.at(s); return { x: p[0], y: 1.66, z: p[1], yaw: P.yaw(s) }; },
      portalAt: function () { return { x: -PW - 0.25, y: 1.3, z: DOOR_Z }; },
      lat: function (s) { return s > P.len - 6.5 ? [-0.4, 0.4] : [-3.5, 0.9]; }, /* yellow line to the columns; then the doorway */
      update: function (dt, t, s, cam) { people(dt, t, cam || P.at(s)); myFX.forEach(function (f) { f(dt, t); }); } };
  }

  /* ================= the train out (IMG_2595, IMG_2596): you sit; it leaves ================= */
  function buildTrain() {
    LITK = 0.5; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x07080a); scene.fog = new THREE.FogExp2(0x0b0c0f, 0.0035);
    var HW = 1.36, SEAT_X = 0.94, EYE = 1.24, PITCH = 0.84, SCREEN_Z = -8.9, NEXT_Z = -11.6;
    /* ---------- the carriage: it stays still; the world outside moves. Rebuilt 2026-11-27 from IMG_2595 and IMG_2596 ---------- */
    function inst(geo, mat, list, cast) { /* many of one part */
      var m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
      list.forEach(function (q, i) { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3] || 0, q[4] || 0, q[5] || 0); o.scale.set(q[6] || 1, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.castShadow = !!cast; m.receiveShadow = true; scene.add(m); return m;
    }
    function rounded(w, h, r, x0, y0) { var sh = new THREE.Shape(), x = (x0 || 0) - w / 2, y = (y0 || 0); sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; }
    var EX = { bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 };
    /* the moulded shell of a seat back, as it faces the row behind: widest at the shoulder, drawn in below, a cap across the top */
    var shellS = new THREE.Shape(); shellS.moveTo(-0.185, 0.36); shellS.lineTo(0.185, 0.36); shellS.quadraticCurveTo(0.25, 0.78, 0.236, 1.04); shellS.quadraticCurveTo(0.232, 1.15, 0.2, 1.155); shellS.lineTo(-0.2, 1.155); shellS.quadraticCurveTo(-0.232, 1.15, -0.236, 1.04); shellS.quadraticCurveTo(-0.25, 0.78, -0.185, 0.36);
    var shellG = new THREE.ExtrudeGeometry(shellS, Object.assign({ depth: 0.05 }, EX));
    var panelS = new THREE.Shape(); panelS.moveTo(-0.15, 0.4); panelS.lineTo(0.15, 0.4); panelS.quadraticCurveTo(0.208, 0.78, 0.196, 1.02); panelS.quadraticCurveTo(0.192, 1.1, 0.165, 1.105); panelS.lineTo(-0.165, 1.105); panelS.quadraticCurveTo(-0.192, 1.1, -0.196, 1.02); panelS.quadraticCurveTo(-0.208, 0.78, -0.15, 0.4);
    var panelG = new THREE.ExtrudeGeometry(panelS, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 8 });
    var capG = new THREE.ExtrudeGeometry(rounded(0.46, 0.085, 0.03, 0, 1.15), Object.assign({ depth: 0.075 }, EX));
    var restG = new THREE.ExtrudeGeometry(rounded(0.4, 0.66, 0.09, 0, 0.5), Object.assign({ depth: 0.05 }, EX));   /* the cushion you lean on */
    var headG = new THREE.ExtrudeGeometry(rounded(0.3, 0.17, 0.05, 0, 0.98), Object.assign({ depth: 0.064 }, EX)); /* its head pad */
    var panG = new THREE.ExtrudeGeometry(rounded(0.44, 0.1, 0.04, 0, 0.4), Object.assign({ depth: 0.42 }, EX));    /* the cushion you sit on */
    var legG = new THREE.BoxGeometry(0.1, 0.4, 0.3), armG = new THREE.BoxGeometry(0.045, 0.045, 0.3), loopG = new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI);
    var cloth = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#2444b0'; g.fillRect(0, 0, w, h); for (var i = 0; i < 900; i++) { g.fillStyle = ['rgba(240,170,30,.6)', 'rgba(16,26,90,.7)', 'rgba(90,130,230,.6)', 'rgba(200,50,60,.5)'][i % 4]; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 1 + rnd() * 2); } for (var y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, w, 1); } }), true);
    cloth.repeat.set(3, 3);
    /* 2026-11-27 overnight: moulded plastic is stippled and scuffed, not a flat colour. One grain, tiled every 16cm on the shells (their UVs are in metres) */
    var stip = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); for (var i = 0; i < 2600; i++) { var v = rnd() < 0.5 ? 255 : 170; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.08 + rnd() * 0.12) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd()); } for (var j = 0; j < 7; j++) { g.strokeStyle = 'rgba(70,70,70,' + (0.05 + rnd() * 0.08) + ')'; g.lineWidth = 0.6; g.beginPath(); var x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 50, y + (rnd() - 0.5) * 14); g.stroke(); } }), true);
    var stipS = stip.clone(); stipS.needsUpdate = true; stipS.repeat.set(6, 6);
    var shellM = basic({ lit: false, map: stipS, color: 0x7e8286, roughness: 0.6 }), panelM = basic({ lit: false, map: stipS, color: 0x8a8e92, roughness: 0.66 }), capM = basic({ lit: false, map: stipS, color: 0x92969a, roughness: 0.55 });
    var clothM = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.95, emissiveMap: cloth, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.22 }), padM = new THREE.MeshStandardMaterial({ color: 0xb0242c, roughness: 0.95, emissive: new THREE.Color(0xb0242c), emissiveIntensity: 0.18 }), darkM = basic({ color: 0x22252b, roughness: 0.7 }), loopM = new THREE.MeshStandardMaterial({ color: 0x2850d0, roughness: 0.45, emissive: new THREE.Color(0x2850d0), emissiveIntensity: 0.25 }); /* the cloth, the head pads and the handles keep a little of their own colour in the dim */
    var rows = [], k, zb;
    for (k = -2; k <= 9; k++) rows.push(0.3 - PITCH * k);
    for (k = 0; k <= 12; k++) rows.push(NEXT_Z - 0.6 - PITCH * k);
    var XS = [-SEAT_X, -SEAT_X + 0.49, SEAT_X - 0.49, SEAT_X], shells = [], caps = [], rests = [], pans = [], legs = [], arms = [], loops = [];
    rows.forEach(function (z) { XS.forEach(function (x, i) {
      shells.push([x, 0, z]); caps.push([x, 0, z - 0.012]); rests.push([x, 0, z - 0.062]); pans.push([x, 0, z - 0.44]); legs.push([x + (i < 2 ? 0.14 : -0.14), 0.2, z - 0.2]);
      arms.push([x - 0.235, 0.62, z - 0.2]); if (i === 0 || i === 3) arms.push([x + 0.235, 0.62, z - 0.2]); else arms.push([x + 0.235, 0.62, z - 0.2]);
      if (i === 1 || i === 2) loops.push([x + (i === 1 ? 0.2 : -0.2), 1.235, z + 0.04, 0, Math.PI / 2, 0]);
    }); });
    inst(shellG, shellM, shells, true); inst(panelG, panelM, shells.map(function (q) { return [q[0], q[1], q[2] + 0.06]; })); inst(capG, capM, caps, true);
    inst(restG, clothM, rests); inst(headG, padM, rests.map(function (q) { return [q[0], q[1], q[2] - 0.016]; })); inst(panG, clothM, pans); inst(legG, darkM, legs); inst(armG, darkM, arms); inst(loopG, loopM, loops);
    /* floor: a dark speckled carpet, a paler aisle, a yellow tread at the doors */
    var carpet = tex(cv(64, 64, function (g, w, h) { g.fillStyle = '#1e2433'; g.fillRect(0, 0, w, h); for (var i = 0; i < 500; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '10,12,18' : '70,80,110') + ',' + rnd() * 0.5 + ')'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } }), true);
    plane(HW * 2, 40, basic({ map: rep(carpet, 4, 58) }), 0, 0, -10, 0, -Math.PI / 2); plane(0.52, 40, basic({ color: 0x3a4154 }), 0, 0.003, -10, 0, -Math.PI / 2);
    plane(HW * 2, NEXT_Z - SCREEN_Z, basic({ color: 0x4a4e58 }), 0, 0.004, (SCREEN_Z + NEXT_Z) / 2, 0, Math.PI / 2 * -1);
    [-1, 1].forEach(function (sd) { plane(0.12, 1.5, basic({ color: 0xd9b21c }), sd * (HW - 0.07), 0.006, (SCREEN_Z + NEXT_Z) / 2, 0, -Math.PI / 2); });
    /* the sides: a panel to the sill, a band of windows with rounded corners in dark rubber, a cove up to the ceiling; glass with a little shine */
    var BAY = 1.68, wallW = tex(cv(512, 320, function (g, w, h) {
      g.fillStyle = '#b9bcbe'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
      function rr(x, y, ww, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + ww - r, y); g.quadraticCurveTo(x + ww, y, x + ww, y + r); g.lineTo(x + ww, y + hh - r); g.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); g.lineTo(x + r, y + hh); g.quadraticCurveTo(x, y + hh, x, y + hh - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
      g.fillStyle = '#9da0a3'; rr(30, 14, w - 60, h - 30, 50); g.fill(); g.fillStyle = '#17181b'; rr(40, 24, w - 80, h - 50, 44); g.fill();
      g.globalCompositeOperation = 'destination-out'; rr(50, 34, w - 100, h - 70, 36); g.fill(); g.globalCompositeOperation = 'source-over';
    }), true);
    var shineG = tex(cv(256, 128, function (g, w, h) { g.clearRect(0, 0, w, h); for (var i = 0; i < 9; i++) { var x = rnd() * w, gr = g.createLinearGradient(x, 0, x + 60, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + (0.1 + rnd() * 0.2) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 20, 0, 90, h); } }), true);
    var LEN = 40, ZC = -10, stipW = stip.clone(); stipW.needsUpdate = true; stipW.repeat.set(LEN / 0.3, 2.5); var panelWall = basic({ lit: false, map: stipW, color: 0x8c8f92, roughness: 0.65 });
    [-1, 1].forEach(function (sd) {
      var ry = sd > 0 ? -Math.PI / 2 : Math.PI / 2, x = sd * HW;
      plane(LEN, 0.8, panelWall, x, 0.4, ZC, ry); box(0.07, 0.035, LEN, basic({ color: 0x8f9396 }), x - sd * 0.035, 0.81, ZC); box(0.03, 0.12, LEN, basic({ color: 0x2a2d33 }), x - sd * 0.015, 0.06, ZC);
      var wt = wallW.clone(); wt.needsUpdate = true; wt.repeat.set(LEN / BAY, 1); wt.offset.x = 0.35;
      var band = plane(LEN, 0.98, new THREE.MeshStandardMaterial({ map: wt, color: 0xc4c4c4, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.65 }), x, 0.8 + 0.49, ZC, ry); band.receiveShadow = true;
      var cove = plane(LEN, 0.5, panelWall, x - sd * 0.12, 1.99, ZC, ry); cove.rotation.order = 'YXZ'; cove.rotation.x = 0.5;
      var sg = shineG.clone(); sg.needsUpdate = true; sg.repeat.set(LEN / 3.4, 1);
      plane(LEN, 0.98, new THREE.MeshBasicMaterial({ map: sg, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), x + sd * 0.012, 1.29, ZC, ry);
      /* the rack: a smoked shelf on brackets with a bright front rail */
      plane(LEN, 0.3, new THREE.MeshBasicMaterial({ color: 0x8fa2ac, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), x - sd * 0.17, 1.84, ZC, 0, -Math.PI / 2);
      var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, LEN, 6), basic({ color: 0xa8acb0, roughness: 0.35, metalness: 0.2 })); rail.rotation.x = Math.PI / 2; rail.position.set(x - sd * 0.32, 1.86, ZC); scene.add(rail);
      for (var bz = 9; bz > -30; bz -= BAY) box(0.3, 0.02, 0.03, basic({ color: 0x9a9da0 }), x - sd * 0.16, 1.835, bz);
    });
    /* the ceiling: a pale centre, two long lights, grilles */
    plane(1.9, LEN, basic({ color: 0x9a9c9c, roughness: 0.75 }), 0, 2.2, ZC, 0, Math.PI / 2);
    [-0.44, 0.44].forEach(function (x) { for (var lz = 9; lz > -30; lz -= 2.4) box(0.11, 0.02, 2.2, basic({ color: 0xffffff }), x, 2.19, lz); });
    for (var vz = 8.4; vz > -30; vz -= 1.2) box(0.34, 0.008, 0.46, basic({ color: 0x9a9d9f }), 0, 2.196, vz);
    /* the screens and yellow poles by the doors ahead, the vestibule, its doors, and the next saloon beyond */
    [-1, 1].forEach(function (sd) {
      plane(HW - 0.56, 1.75, new THREE.MeshBasicMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), sd * (0.56 + (HW - 0.56) / 2), 1.0, SCREEN_Z, 0);
      plane(HW - 0.56, 1.75, new THREE.MeshBasicMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), sd * (0.56 + (HW - 0.56) / 2), 1.0, NEXT_Z, 0);
      [SCREEN_Z, NEXT_Z].forEach(function (z) { var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.15, 8), basic({ color: 0xc9a416, roughness: 0.4, metalness: 0.3 })); pole.position.set(sd * 0.55, 1.1, z); pole.castShadow = true; scene.add(pole); box(HW - 0.56, 0.04, 0.03, basic({ color: 0x8f9396 }), sd * (0.56 + (HW - 0.56) / 2), 1.88, z); box(HW - 0.56, 0.3, 0.04, basic({ color: 0x8f9396 }), sd * (0.56 + (HW - 0.56) / 2), 0.15, z); });
      /* a door each side of the vestibule: two leaves, a dark window in each, yellow at the meeting edge */
      [-0.36, 0.36].forEach(function (dz) { var zc2 = (SCREEN_Z + NEXT_Z) / 2 + dz; box(0.04, 1.95, 0.68, basic({ color: 0xc2c5c7, roughness: 0.5 }), sd * (HW - 0.02), 1.0, zc2); plane(0.36, 0.7, basic({ color: 0x0c1016 }), sd * (HW - 0.045), 1.4, zc2, sd > 0 ? -Math.PI / 2 : Math.PI / 2); });
      box(0.045, 1.95, 0.05, basic({ color: 0xc9a416 }), sd * (HW - 0.025), 1.0, (SCREEN_Z + NEXT_Z) / 2);
    });
    /* a notice on the pillar by your window, as in the photograph: a white card, a green band, a red box. No words */
    var card = tex(cv(128, 180, function (g, w, h) { g.fillStyle = '#eceee8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f8f4a'; g.fillRect(8, 26, w - 16, 20); g.fillStyle = '#c9c9c4'; for (var i = 0; i < 7; i++) g.fillRect(10, 58 + i * 11, 60 + rnd() * 40, 5); g.fillStyle = '#b8261c'; g.fillRect(12, 140, 50, 20); g.fillStyle = '#3a3a3a'; g.fillRect(8, 8, 70, 10); }));
    plane(0.2, 0.28, basic({ map: card }), HW - 0.006, 1.42, -2.0, -Math.PI / 2);
    /* people in the seats ahead: a head and shoulders over the shell */
    var COATC = [0x4a1f3a, 0x1b2233, 0x23201d, 0x2a3a34, 0x6a5a48, 0x15161a], SK = [0x7a5c48, 0x94765e, 0x5a3e30];
    var hairG = new THREE.SphereGeometry(0.108, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), earG = new THREE.SphereGeometry(0.022, 6, 5); earG.scale(0.5, 1.3, 1);
    var hairT = tex(cv(128, 64, function (g, w, h) { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (var k = 0; k < 520; k++) { var x = rnd() * w, y = rnd() * h; g.strokeStyle = rnd() < 0.5 ? 'rgba(20,20,20,' + (0.2 + rnd() * 0.35) + ')' : 'rgba(255,255,255,' + (0.12 + rnd() * 0.2) + ')'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2 + rnd() * 3, y + 4, x + rnd() * 3, y + 7 + rnd() * 8); g.stroke(); } }));
    rows.forEach(function (z, ri) { if (ri < 5) return; XS.forEach(function (x) { if (rnd() > 0.42) return; /* nobody in the two rows in front of you */
      var hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), basic({ color: SK[Math.floor(rnd() * 3)] })); hd.position.set(x + (rnd() - 0.5) * 0.08, 1.3 + rnd() * 0.05, z - 0.19); hd.scale.y = 1.15; hd.castShadow = true; scene.add(hd);
      var hr = new THREE.Mesh(hairG, basic({ map: hairT, color: [0x2a2420, 0x3a2c20, 0x1c1a1a, 0x4a3828, 0x6a5a44, 0x8a8680][Math.floor(rnd() * 6)], lit: false, roughness: 0.75 })); hr.position.copy(hd.position); hr.position.y += 0.012; hr.rotation.x = 0.5; hr.rotation.y = rnd() * 6.28; hr.scale.y = 1.15; scene.add(hr); /* 2026-11-27 overnight: hair with strands and a crown whorl, darker, ears either side, a neck into a collar; not a bare ball */
      [-1, 1].forEach(function (sd) { var ear = new THREE.Mesh(earG, hd.material); ear.position.set(hd.position.x + sd * 0.098, hd.position.y - 0.01, hd.position.z + 0.005); scene.add(ear); });
      cyl(0.045, 0.05, 0.14, hd.material, hd.position.x, hd.position.y - 0.15, hd.position.z + 0.01, null, 8); var col = cyl(0.075, 0.085, 0.06, basic({ color: COATC[Math.floor(rnd() * COATC.length)], lit: false }), hd.position.x, hd.position.y - 0.215, hd.position.z + 0.01, null, 10);
      var shd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), basic({ color: COATC[Math.floor(rnd() * COATC.length)] })); shd.position.set(hd.position.x, 1.08, z - 0.17); shd.scale.set(1.05, 0.5, 0.6); scene.add(shd);
    }); });
    /* the tray folded down from the seat in front, and the cans if you bought them */
    var tray = new THREE.Group(); tray.position.set(SEAT_X, 0.79, 0.3 - PITCH + 0.2); scene.add(tray);
    var tr = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(0.36, 0.24, 0.03, 0, -0.12), { depth: 0.014, bevelEnabled: false }), basic({ color: 0x8a8e94, roughness: 0.5 })); tr.rotation.x = -Math.PI / 2; tr.receiveShadow = true; tray.add(tr);
    [[-0.07, 0xffb41e, 0x0f8f86], [0.05, 0xff4f9e, 0x5a1ec8]].forEach(function (c) { /* a gold can with a teal band, a pink one with a violet band */
      var can = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.125, 16), new THREE.MeshStandardMaterial({ color: c[1], roughness: 0.3, metalness: 0.15, emissive: new THREE.Color(c[1]), emissiveIntensity: 0.3 })); can.position.set(c[0], 0.078, 0.01); can.castShadow = true; tray.add(can);
      var band = new THREE.Mesh(new THREE.CylinderGeometry(0.0305, 0.0305, 0.04, 16), new THREE.MeshStandardMaterial({ color: c[2], roughness: 0.4, metalness: 0.15, emissive: new THREE.Color(c[2]), emissiveIntensity: 0.35 })); band.position.set(c[0], 0.068, 0.01); tray.add(band);
      var top = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.008, 16), new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.3, metalness: 0.25 })); top.position.set(c[0], 0.144, 0.01); tray.add(top);
    });

    /* ---------- 2026-11-27, second pass: the night train. Burial's look, without rain (Sam's rule): your own carriage hung in the dark
       glass, grime and breath on the panes, a tube that cannot hold its light, lamps going by across the seats ---------- */
    /* the carriage in the window: its lights, seat tops and far windows drawn again beyond the glass, faintly. Nobody is in it */
    var ghostM = new THREE.MeshBasicMaterial({ color: 0xcfe0d8, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    var ghostD = new THREE.MeshBasicMaterial({ color: 0x8a9aa0, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    [1, -1].forEach(function (sd) {
      function mx(x) { return sd * (2 * HW) - x; }
      [-0.44, 0.44].forEach(function (x) { for (var gz = 9; gz > -26; gz -= 2.4) box(0.11, 0.02, 2.2, ghostM, mx(x), 2.19, gz); });
      rows.forEach(function (z) { XS.forEach(function (x) { box(0.44, 0.1, 0.08, ghostD, mx(x), 1.19, z); }); });
    });
    /* the glass itself: dirt gathered at the edges, the smear of a sleeve, breath low down. No drops */
    var grime = tex(cv(512, 256, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      var e = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); e.addColorStop(0, 'rgba(150,160,150,0)'); e.addColorStop(1, 'rgba(150,160,150,.42)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
      var b = g.createLinearGradient(0, h * 0.62, 0, h); b.addColorStop(0, 'rgba(190,200,196,0)'); b.addColorStop(1, 'rgba(190,200,196,.34)'); g.fillStyle = b; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 46; i++) { var x = rnd() * w, y = rnd() * h * 0.5, l = 40 + rnd() * 150, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(170,180,172,0)'); gr.addColorStop(0.4, 'rgba(170,180,172,' + (0.05 + rnd() * 0.1) + ')'); gr.addColorStop(1, 'rgba(170,180,172,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + rnd() * 9, l); }
      for (var s = 0; s < 5; s++) { g.save(); g.translate(60 + rnd() * (w - 120), 60 + rnd() * (h - 120)); g.rotate(rnd() * 3); var sm = g.createRadialGradient(0, 0, 0, 0, 0, 60); sm.addColorStop(0, 'rgba(200,206,200,.16)'); sm.addColorStop(1, 'rgba(200,206,200,0)'); g.fillStyle = sm; g.scale(2.2, 0.5); g.fillRect(-60, -60, 120, 120); g.restore(); }
    }), true);
    [-1, 1].forEach(function (sd) { var gt = grime.clone(); gt.needsUpdate = true; gt.repeat.set(LEN / BAY, 1); gt.offset.x = 0.35; plane(LEN, 0.98, new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false }), sd * (HW + 0.006), 1.29, ZC, sd > 0 ? -Math.PI / 2 : Math.PI / 2); });
    /* a tube up ahead that keeps dropping out; a sodium lamp's light crossing the seats as each one goes by; a train's windows flickering past on the other side */
    var tiredCover = box(0.115, 0.022, 2.2, new THREE.MeshBasicMaterial({ color: 0x2c2e2e }), 0.44, 2.186, -3.0); tiredCover.visible = false;
    var sweepR = new THREE.PointLight(0xff9428, 0, 9.5, 2), sweepL = new THREE.PointLight(0xfff0c8, 0, 8, 2); scene.add(sweepR); scene.add(sweepL);
    /* more of the carriage: a dot-matrix sign hung at the doors, its amber on the ceiling; a camera's dome; the alarm and the door buttons; cards in the coves; heater grilles; coat hooks */
    var dots = tex(cv(512, 64, function (g, w, h) { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); for (var x = 6; x < w; x += 6) for (var y = 8; y < h - 6; y += 6) { var on = Math.sin(x * 0.11) * Math.cos(x * 0.031 + y * 0.4) > 0.2 && (x % 96) > 18; g.fillStyle = on ? '#ffb030' : '#1c1408'; g.fillRect(x, y, 3.5, 3.5); } }), true);
    dots.repeat.set(0.5, 1);
    box(0.74, 0.16, 0.07, basic({ color: 0x101214 }), 0, 2.02, SCREEN_Z + 0.2); plane(0.68, 0.11, new THREE.MeshBasicMaterial({ map: dots }), 0, 2.02, SCREEN_Z + 0.24, 0); glow(0, 2.02, SCREEN_Z + 0.34, 0.9, 0xffa030, 0.35);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), basic({ color: 0x0c0d0f, roughness: 0.2 })); dome.position.set(-0.2, 2.2, SCREEN_Z + 0.7); scene.add(dome);
    [-1, 1].forEach(function (sd) {
      box(0.03, 0.16, 0.12, basic({ color: 0x9a1c18 }), sd * (HW - 0.03), 1.5, SCREEN_Z - 0.35); box(0.03, 0.09, 0.09, new THREE.MeshBasicMaterial({ color: 0x38d070 }), sd * (HW - 0.035), 1.18, (SCREEN_Z + NEXT_Z) / 2 + 0.78); glow(sd * (HW - 0.08), 1.18, (SCREEN_Z + NEXT_Z) / 2 + 0.78, 0.35, 0x38ff80, 0.55);
      for (var cz = 6.4; cz > -30; cz -= BAY * 2) { if (cz < SCREEN_Z + 0.6 && cz > NEXT_Z - 0.6) continue; var cd = plane(0.62, 0.2, basic({ color: [0x6a7a8a, 0x8a7a5a, 0x5a6a5a, 0x7a5a5a][Math.abs(Math.round(cz)) % 4], roughness: 0.8 }), sd * (HW - 0.135), 1.99, cz, sd > 0 ? -Math.PI / 2 : Math.PI / 2); cd.rotation.order = 'YXZ'; cd.rotation.x = 0.5; plane(0.3, 0.02, basic({ color: 0xcfd2d4 }), sd * (HW - 0.15), 1.96, cz, sd > 0 ? -Math.PI / 2 : Math.PI / 2).rotation.order = 'YXZ'; }
      for (var hz = 8; hz > -30; hz -= 0.09) { if (Math.round(hz * 10) % 17 === 0) continue; }
      for (var gz2 = 7.5; gz2 > -30; gz2 -= BAY) box(0.02, 0.07, 1.1, basic({ color: 0x1a1c20 }), sd * (HW - 0.012), 0.2, gz2);
      for (var hk = 7.9; hk > -30; hk -= BAY) box(0.03, 0.03, 0.02, basic({ color: 0x8f9396 }), sd * (HW - 0.02), 1.72, hk);
    });
    /* what is left behind in a late carriage: a folded paper on a seat, a paper cup on the floor, a can on its side */
    var paper = tex(cv(128, 96, function (g, w, h) { g.fillStyle = '#c9c6ba'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.fillRect(6, 6, 70, 12); g.fillStyle = '#7a7a76'; for (var i = 0; i < 9; i++) g.fillRect(6, 26 + i * 7, 50 + rnd() * 60, 3); g.fillStyle = '#5a5e62'; g.fillRect(84, 24, 36, 30); }));
    var pp = plane(0.3, 0.22, basic({ map: paper }), -SEAT_X + 0.49, 0.512, 0.3 - PITCH - 0.24, 0, -Math.PI / 2); pp.rotation.z = 0.3;
    var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.11, 12), basic({ color: 0xb8b2a4 })); cup.position.set(0.18, 0.055, -1.9); cup.castShadow = true; scene.add(cup);
    var lid = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 12), basic({ color: 0x2a2a2c })); lid.position.set(0.18, 0.116, -1.9); scene.add(lid);
    var fallen = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.125, 12), new THREE.MeshStandardMaterial({ color: 0x2ea8d8, roughness: 0.4, metalness: 0.15, emissive: new THREE.Color(0x2ea8d8), emissiveIntensity: 0.2 })); fallen.rotation.z = Math.PI / 2; fallen.rotation.y = 0.5; fallen.position.set(-0.1, 0.03, -4.3); fallen.castShadow = true; scene.add(fallen);
    /* two of the people ahead have a phone's light on them; one sleeps against the glass */
    glow(-SEAT_X + 0.49, 1.02, 0.3 - PITCH * 4 - 0.34, 0.55, 0xa8c8ff, 0.55); glow(SEAT_X - 0.49, 1.02, 0.3 - PITCH * 6 - 0.34, 0.55, 0xa8c8ff, 0.5);
    var sl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), basic({ color: 0x15110e })); sl.position.set(-HW + 0.2, 1.22, 0.3 - PITCH * 2 - 0.2); sl.scale.y = 1.15; sl.rotation.z = 0.5; sl.castShadow = true; scene.add(sl);
    var slb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), basic({ color: 0x1b2233 })); slb.position.set(-HW + 0.33, 1.02, 0.3 - PITCH * 2 - 0.17); slb.scale.set(1.05, 0.5, 0.6); slb.rotation.z = 0.25; scene.add(slb);
    /* outside: the platform and the train across it slide away; then the lights of the town. Painted, not lit: the carriage's lamps do not reach it */
    FLAT_ALL = true;
    var world = new THREE.Group(); scene.add(world);
    var conc = basic({ color: 0x6c6a64 });
    box(5.2, 0.3, 150, conc, HW + 0.25 + 2.6, -1.1, -45, world); plane(0.4, 150, basic({ color: 0xc9b23a }), HW + 1.0, -0.94, -45, 0, -Math.PI / 2, world);
    plane(4.6, 150, basic({ map: rep(slabs, 3, 90), color: 0x8a8880 }), HW + 3.1, -0.945, -45, 0, -Math.PI / 2, world); plane(0.5, 150, basic({ color: 0x9a9480 }), HW + 1.5, -0.943, -45, 0, -Math.PI / 2, world); /* 2026-11-27 overnight: paving and a tactile strip on the platform outside, round columns */
    var colM = basic({ color: 0xa8a69c });
    for (var cz = 8; cz > -118; cz -= 12) { cyl(0.17, 0.17, 6, colM, HW + 3.4, 2, cz, world, 14); cyl(0.3, 0.3, 0.6, basic({ color: 0x3a3a3c }), HW + 3.4, -0.65, cz, world, 14); cyl(0.24, 0.17, 0.25, colM, HW + 3.4, 4.9, cz, world, 14); glow(HW + 2.4, 3.9, cz + 5, 3.6, 0xf4f6ff, 0.75, world); box(0.9, 0.1, 0.3, basic({ color: 0xffffff }), HW + 2.4, 4.1, cz + 5, world); }
    var side = trainSide();
    function wcar(x, z, tint) { return kit.car(world, x, -1.1, z, 19.9, { side: basic({ map: side, color: tint }), roof: basic({ color: 0x55585c }), end: basic({ color: 0x1a1b1e }), dark: basic({ color: 0x141416 }), cab: basic({ color: 0xe6c21c }), glass: basic({ color: 0x0b0d12 }) }); } /* 2026-11-27 overnight: shaped cars past the window too */
    for (var c = 0; c < 5; c++) wcar(HW + 8.6, 10 - c * 20.3 - 10, 0xffffff);
    plane(40, 150, basic({ color: 0x15161a }), 6, 4.9, -45, 0, Math.PI / 2, world);
    for (var c2 = 0; c2 < 5; c2++) wcar(-HW - 2.2, 10 - c2 * 20 - 10, 0x8a94a4);
    box(3.5, 0.3, 150, conc, -HW - 5.6, -1.1, -45, world);
    /* past the platform ends: two long fields of lights that take turns */
    var fields = [];
    for (var f = 0; f < 2; f++) {
      var G = new THREE.Group(); world.add(G); fields.push(G);
      var cols = [0xffb060, 0xffc98a, 0xfff0d2, 0xff9a48, 0xfff0d2, 0xb04cff, 0x30e0d8, 0xff4a3a, 0x4a7cff];
      for (var i = 0; i < 150; i++) { var sd = rnd() < 0.5 ? -1 : 1, dist = 9 + Math.pow(rnd(), 2) * 260; glow(sd * dist, -1 + rnd() * (4 + dist * 0.12), -rnd() * 700, 1.5 + dist * 0.03, cols[Math.floor(rnd() * cols.length)], 0.9, G); }
      for (var b = 0; b < 16; b++) { var sd2 = rnd() < 0.5 ? -1 : 1, d2 = 26 + rnd() * 160, w = 14 + rnd() * 26, h = 12 + rnd() * 60, t = winTex.clone(); t.needsUpdate = true; t.repeat.set(w / 9, h / 9); box(w, h, w, basic({ map: t }), sd2 * (d2 + w / 2), h / 2 - 3, -rnd() * 700, G); }
      for (var m = 0; m < 24; m++) { box(0.2, 5, 0.2, basic({ color: 0x2a2c30 }), HW + 4.5, 1.5, -m * 29, G); }
      /* gantries with their signals, the dark flank of a viaduct wall, lit windows close by the line, a station's lit canopy going past */
      for (var gz = 0; gz < 10; gz++) { var z0 = -30 - gz * 68; box(0.3, 7, 0.3, basic({ color: 0x1c1e22 }), -HW - 6, 2.5, z0, G); box(0.3, 7, 0.3, basic({ color: 0x1c1e22 }), HW + 12, 2.5, z0, G); box(18 + HW * 2, 0.3, 0.3, basic({ color: 0x1c1e22 }), 3, 6, z0, G); glow(HW + 2 + (gz % 3) * 3, 5.4, z0, 1.2, gz % 2 ? 0xff2a1a : 0x30ff60, 0.9, G); glow(-HW - 3, 5.4, z0, 1.2, 0xffb030, 0.9, G); }
      box(0.6, 3, 700, basic({ color: 0x0e0d0c }), HW + 14, 0.2, -350, G); box(0.6, 3, 700, basic({ color: 0x0e0d0c }), -HW - 9, 0.2, -350, G);
      for (var nb = 0; nb < 14; nb++) { var sdn = nb % 2 ? 1 : -1, t3 = winTex.clone(); t3.needsUpdate = true; t3.repeat.set(2, 1.4); box(18, 12, 1, basic({ map: t3, color: 0xd8c8a8 }), sdn * (18 + rnd() * 6), 5, -40 - nb * 48, G).rotation.y = Math.PI / 2; }
      box(4, 0.3, 60, basic({ color: 0x15161a }), HW + 3.6, 3.6, -420, G); box(4.5, 0.3, 60, basic({ color: 0x6c6a64 }), HW + 3.6, -1.1, -420, G); for (var pl = 0; pl < 6; pl++) glow(HW + 3.2, 3.2, -394 - pl * 10, 3, 0xf4f6ff, 0.8, G);
    }

    /* ---------- 2026-11-27, second pass, outside: the town out of focus, rails catching the light, a train going the other way ---------- */
    fields.forEach(function (G) {
      var hues = [0xffa040, 0xffc070, 0xff5030, 0x40c0ff, 0xb060ff, 0xfff0d0, 0x40ffb0];
      for (var bk = 0; bk < 70; bk++) { var sdb = rnd() < 0.5 ? -1 : 1, db = 30 + rnd() * 220; glow(sdb * db, 1 + rnd() * (6 + db * 0.16), -rnd() * 700, 5 + db * 0.07 + rnd() * 6, hues[Math.floor(rnd() * hues.length)], 0.10 + rnd() * 0.10, G); }
      for (var tb = 0; tb < 5; tb++) { var sdt = tb % 2 ? 1 : -1, wt2 = winTex.clone(); wt2.needsUpdate = true; wt2.repeat.set(2.2, 6); var tw2 = box(20, 62 + rnd() * 30, 16, basic({ map: wt2, color: 0xffffff }), sdt * (70 + rnd() * 60), 28, -60 - tb * 130, G); glow(tw2.position.x, tw2.position.y + 34, tw2.position.z, 5, 0xff2a1a, 0.9, G); }
      [HW + 0.75, HW + 2.2, -HW - 2.45, -HW - 3.9].forEach(function (rx) { box(0.07, 0.02, 700, basic({ color: 0xb8bcc4 }), rx, -1.5, -350, G); });
      box(3.2, 0.1, 700, basic({ color: 0x15130f }), -HW - 3.2, -1.62, -350, G); box(3.2, 0.1, 700, basic({ color: 0x15130f }), HW + 1.5, -1.62, -350, G);
    });
    var passer = new THREE.Group(), pSide = trainSide(); world.parent.add(passer);
    var pMats = { side: basic({ map: pSide, color: 0xffffff }), roof: basic({ color: 0x55585c }), end: basic({ color: 0x1a1b1e }), dark: basic({ color: 0x141416 }), cab: basic({ color: 0xe6c21c }), glass: basic({ color: 0x0b0d12 }) }; for (var pc = 0; pc < 8; pc++) kit.car(passer, -HW - 3.2, -1.1, -pc * 20.3, 19.9, pMats, pc === 0 ? { cab: 1 } : pc === 7 ? { cab: -1 } : null); /* 2026-11-27 overnight: the passing train is shaped cars with a cab at each end, not boxes */
    passer.visible = false;
    var gone = 0, v = 0, FIELD = 700, START = 110, tired = null;
    FLAT_ALL = false;
    /* the train's lamps */ var LAMPS = [], lq3; for (lq3 = 8; lq3 > -30; lq3 -= 2.1) LAMPS.push({ x: (Math.round(lq3 / 2.1) % 2 ? 0.44 : -0.44), y: 2.08, z: lq3, c: 0xe2f2e6, i: 0.74, d: 5.4 }); /* a cold, slightly green tube light */
    tired = LAMPS.reduce(function (a, b) { return Math.hypot(b.x - 0.44, b.z + 3.0) < Math.hypot(a.x - 0.44, a.z + 3.0) ? b : a; });
    var AMB = [0x6c7880, 0x2c3038, 0.22, 0.08];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(1.08) sepia(.06) contrast(1.1) brightness(.95)' /* 2026-11-27 (Sam: "Put some colour back"): colder light, but the colours hold */, scene: scene, ride: true, length: 34, moveAt: 4 /* the second the train starts to move (update's s < 4) */, fov: 68, near: 0.05, far: 900, bloom: [0.4, 0.55, 0.82], nearDist: 4, yawMax: 2.2, portal: null,
      pose: function () { return { x: SEAT_X - 0.06, y: EYE, z: -0.04, yaw: -0.5 }; },
      reset: function () { gone = 0; v = 0; },
      update: function (dt, t, s) {
        tray.visible = kit.choices.cans === true; /* the tray is down only when there is something to put on it */
        var target = s < 4 ? 0 : Math.min(24, (s - 4) * 1.15); v += (target - v) * Math.min(1, dt * 1.5); gone += v * dt;
        world.position.z = gone;
        /* the tube that drops out: steady for a few seconds, then a stutter */
        var cyc = (t * 0.9) % 7.3, off = (cyc > 5.2 && cyc < 5.28) || (cyc > 5.4 && cyc < 5.55) || (cyc > 5.9 && cyc < 6.45) || (cyc > 6.6 && cyc < 6.66);
        tiredCover.visible = off; if (tired) tired.i = off ? 0.05 : 0.74;
        /* a lamp every thirty metres on your side: its light enters ahead, crosses the seats and leaves behind you */
        var k1 = (gone % 30) / 30, on1 = Math.min(1, v / 3);
        sweepR.position.set(HW + 1.6, 2.4, -13 + k1 * 24); sweepR.intensity = 2.7 * on1 * Math.sin(Math.PI * k1);
        /* the other train: twice on the way out it comes through on the next line, its windows strobing down the carriage */
        var pt = (s > 13 && s < 19) ? (s - 13) / 6 : (s > 26 && s < 32) ? (s - 26) / 6 : -1;
        passer.visible = pt >= 0; if (pt >= 0) passer.position.z = -150 + pt * 470;
        sweepL.position.set(-HW - 1.4, 1.6, -6 + Math.sin(t * 23) * 5); sweepL.intensity = pt >= 0 ? 1.5 * (0.55 + 0.45 * Math.sin(t * 41)) * Math.sin(Math.PI * pt) : 0;
        dots.offset.x = (t * 0.07) % 1;
        /* each field sits ahead of the platform's end and steps forward once it has gone by */
        fields.forEach(function (G, i) { var base = -START - i * FIELD, pass = Math.floor(Math.max(0, gone + base + FIELD + 60) / (FIELD * 2)); G.position.z = base - pass * FIELD * 2; });
        scene.rotation.z = Math.sin(t * 1.7) * 0.0025 * Math.min(1, v / 8); scene.position.y = Math.sin(t * 9.1) * 0.0025 * Math.min(1, v / 8);
      } };
  }


  /* ================= the Strand, to the front of Charing Cross (no photographs; built from knowledge of the place) =================
     Out of St Martin's Lane you come down the station side of the Strand, buses and cabs on your right, and turn in through the
     forecourt gates past the Eleanor Cross to the doors under the canopy. */
  function buildStrand() {
    LITK = 0.5; scene = new THREE.Scene(); FX = []; EXTRA = []; scene.background = new THREE.Color(0x0c0b0a); scene.fog = new THREE.FogExp2(0x17130f, 0.0045);
    var GATE_Z = -30, FRONT_X = -30, DOOR_Z = -44;
    plane(240, 260, basic({ color: 0x0b0b0c }), 0, -0.02, -40, 0, -Math.PI / 2); /* the roadway */
    plane(6.4, 150, basic({ map: rep(slabs, 3, 60), color: 0xcdb48a }), -0.2, 0, -45, 0, -Math.PI / 2); /* your pavement */
    plane(4, 150, basic({ map: rep(slabs, 2, 60), color: 0x8f8572 }), 19, 0, -45, 0, -Math.PI / 2); /* the far one */
    box(0.25, 0.14, 150, basic({ color: 0x6a6258 }), 3.1, 0.05, -45);
    for (var m = 20; m > -120; m -= 6) plane(0.14, 2.6, basic({ color: 0x8a8a84 }), 10, 0.0, m, 0, -Math.PI / 2);
    plane(1.2, 150, basic({ color: 0x7a1a14 }), 4.4, 0.001, -45, 0, -Math.PI / 2); /* the red of the bus lane */
    /* 2026-12-06 (Sam, after the graphics check of the walk: "Yes, do it"): the Strand's fronts were one small picture of flat walls, bare panes and blurred blocks of colour, drawn out
       over forty metres. Now each shop on your side has its own front, painted at a scale to be passed at arm's length: pilasters, a lettered fascia, glazing, a door with its fanlight,
       a stall riser, and its trade in the window. The far side shows the same shops and four more as a strip. The floors above are brick and stucco with sashes, sills, lintels,
       cornices, chimneys and rooms lit behind curtains and blinds, the roofline rising and falling from house to house */
    var SHOPS = [
      { name: 'BOOKS', paint: '#16302a', ink: '#d8b060', kind: 'books' }, { name: 'WINE BAR', paint: '#3a1418', ink: '#e8d8b0', kind: 'bar' },
      { name: 'CHEMIST', paint: '#d9d2bc', ink: '#1c3a2c', kind: 'chemist' }, { name: 'TAILOR', paint: '#14182a', ink: '#d8b060', kind: 'tailor' },
      { name: 'NEWS & TOBACCO', paint: '#6a1216', ink: '#f0e6c8', kind: 'news' }, { name: 'RECORDS', paint: '#101012', ink: '#e8e2d0', kind: 'records' },
      { name: 'CAMERAS', paint: '#2a2a2e', ink: '#f0e6c8', kind: 'cameras' }, { name: 'SHOE REPAIRS & KEYS CUT', paint: '#2a2416', ink: '#e0c070', kind: 'shoes' },
      { name: 'STAMPS & COINS', paint: '#1a2430', ink: '#d8b060', kind: 'stamps' }, { name: '', paint: '#2c2c2e', ink: '#8a8a84', kind: 'shut' },
      { name: 'CAFE', paint: '#1f2a22', ink: '#f0e6c8', kind: 'cafe' }, { name: 'TO LET', paint: '#3a3630', ink: '#b8b0a0', kind: 'empty' }];
    function shopFront(sp, W, H) {
      return cv(W, H, function (g, w, h) {
        g.scale(w / 440, h / 470); /* drawn in centimetres: a front is 4.4 m wide and 4.7 m high */
        function R(x, y, ww, hh, f) { g.fillStyle = f; g.fillRect(x, y, ww, hh); }
        function disc(x, y, r, f) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
        function hue(hh, s, l, a) { return 'hsla(' + Math.floor(hh) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }
        function lamp(x, y, r, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,236,190,' + a + ')'); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
        var k = sp.kind, shut = k === 'shut', stone = '#5a5245', WARM = ['#7a5c30', '#c9a260', '#6a5230'], COOL = ['#8e9a96', '#cdd6d0', '#77807a'], DIM = ['#15130f', '#2a251c', '#141210'];
        var air = k === 'chemist' ? COOL : k === 'empty' ? DIM : k === 'bar' ? ['#3a2414', '#7a5028', '#2a1a10'] : WARM;
        R(0, 0, 440, 470, sp.paint);
        /* the cornice over the fascia; the fascia board, ruled and lettered */
        R(0, 0, 440, 20, '#3a342c'); R(0, 16, 440, 4, 'rgba(0,0,0,.45)'); R(22, 24, 396, 66, sp.paint); R(22, 24, 396, 3, 'rgba(255,255,255,.10)');
        g.strokeStyle = sp.ink; g.globalAlpha = 0.5; g.lineWidth = 1.2; g.strokeRect(29, 31, 382, 52); g.globalAlpha = 1;
        if (sp.name) {
          var size = 36, gap = 5, tw; g.textBaseline = 'middle'; g.textAlign = 'left';
          do { g.font = '600 ' + size + 'px Georgia, "Times New Roman", serif'; tw = 0; for (var i = 0; i < sp.name.length; i++) tw += g.measureText(sp.name[i]).width + gap; size -= 2; } while (tw > 350 && size > 12);
          var tx = 220 - (tw - gap) / 2; g.fillStyle = 'rgba(0,0,0,.5)'; for (var pass = 0; pass < 2; pass++) { var cx = tx; for (i = 0; i < sp.name.length; i++) { g.fillText(sp.name[i], cx + (pass ? 0 : 1.4), 58 + (pass ? 0 : 1.6)); cx += g.measureText(sp.name[i]).width + gap; } g.fillStyle = sp.ink; }
        }
        R(22, 90, 396, 6, 'rgba(0,0,0,.5)');
        /* the pilasters, with their brackets and plinths */
        [0, 418].forEach(function (x) { R(x, 0, 22, 470, stone); R(x + 5, 112, 12, 318, 'rgba(0,0,0,.16)'); R(x + 6, 113, 10, 316, 'rgba(255,255,255,.05)'); R(x, 22, 22, 72, '#6c6353'); R(x + 3, 30, 16, 56, 'rgba(0,0,0,.2)'); R(x, 92, 22, 5, 'rgba(0,0,0,.4)'); R(x, 436, 22, 34, '#454036'); R(x + (x ? 0 : 20), 0, 2, 470, 'rgba(0,0,0,.35)'); });
        /* a pane of glass, the room behind it, and what the room holds */
        function pane(x, y, ww, hh, fill) {
          g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip();
          var q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, air[0]); q.addColorStop(0.45, air[1]); q.addColorStop(1, air[2]); g.fillStyle = q; g.fillRect(x, y, ww, hh);
          if (fill) fill(x, y, ww, hh);
          q = g.createLinearGradient(x, y, x + ww, y + hh); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.42, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(210,225,255,.07)'); q.addColorStop(0.58, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, y, ww, hh);
          q = g.createLinearGradient(0, y, 0, y + 46); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, ww, 46);
          g.restore(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.strokeRect(x, y, ww, hh); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, ww + 5, hh + 5);
        }
        function shelves(x, y, ww, n, step, back, each) { for (var s = 0; s < n; s++) { var sy = y + s * step; R(x, sy, ww, step - 3, back); each(x, sy, ww, step - 3, s); R(x, sy + step - 3, ww, 3, 'rgba(20,14,8,.9)'); } }
        function books(x, y, ww, hh) { for (var bx = x + 1; bx < x + ww - 3;) { var bw = 2.5 + rnd() * 5, bh = hh * (0.62 + rnd() * 0.36); if (rnd() < 0.06) { bx += 6 + rnd() * 8; continue; } R(bx, y + hh - bh, bw, bh, hue(rnd() * 360, 20 + rnd() * 35, 22 + rnd() * 30)); if (rnd() < 0.4) R(bx + 0.6, y + hh - bh + bh * 0.2, bw - 1.2, 2, 'rgba(240,220,160,.55)'); bx += bw + 0.5; } }
        function bottles(x, y, ww, hh, cols) { for (var bx = x + 3; bx < x + ww - 6; bx += 6 + rnd() * 4) { var bh = hh * (0.5 + rnd() * 0.4), c = cols[Math.floor(rnd() * cols.length)]; R(bx, y + hh - bh, 4.6, bh, c); R(bx + 1.4, y + hh - bh - 5, 1.8, 6, c); R(bx + 0.7, y + hh - bh + 2, 1, bh - 4, 'rgba(255,255,255,.22)'); if (rnd() < 0.6) R(bx, y + hh - bh * 0.55, 4.6, bh * 0.28, 'rgba(240,232,210,.8)'); } }
        function boxes(x, y, ww, hh) { for (var bx = x + 2; bx < x + ww - 8;) { var bw = 6 + rnd() * 9, bh = hh * (0.4 + rnd() * 0.5); R(bx, y + hh - bh, bw, bh, hue(rnd() * 360, 14 + rnd() * 30, 62 + rnd() * 24)); R(bx + 1, y + hh - bh + 2, bw - 2, 2.4, hue(rnd() * 360, 50, 36)); bx += bw + 1 + (rnd() < 0.2 ? 6 : 0); } }
        function figure(x, y, s, coat) { /* a tailor's form: shoulders, waist, a pole and a foot, and no head */
          g.fillStyle = coat; g.beginPath(); g.moveTo(x - 20 * s, y + 8 * s); g.quadraticCurveTo(x - 20 * s, y, x - 8 * s, y - 3 * s); g.lineTo(x + 8 * s, y - 3 * s); g.quadraticCurveTo(x + 20 * s, y, x + 20 * s, y + 8 * s); g.lineTo(x + 16 * s, y + 62 * s); g.lineTo(x - 16 * s, y + 62 * s); g.closePath(); g.fill();
          g.fillStyle = '#e6e0d0'; g.beginPath(); g.moveTo(x - 6 * s, y - 3 * s); g.lineTo(x + 6 * s, y - 3 * s); g.lineTo(x, y + 26 * s); g.fill(); g.fillStyle = '#5a1a20'; g.beginPath(); g.moveTo(x - 1.6 * s, y); g.lineTo(x + 1.6 * s, y); g.lineTo(x + 2.2 * s, y + 20 * s); g.lineTo(x, y + 25 * s); g.lineTo(x - 2.2 * s, y + 20 * s); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 7 * s, y - 3 * s); g.lineTo(x, y + 28 * s); g.lineTo(x + 7 * s, y - 3 * s); g.moveTo(x, y + 28 * s); g.lineTo(x, y + 62 * s); g.stroke(); disc(x + 3 * s, y + 36 * s, 1.1, '#1a1410'); disc(x + 3 * s, y + 46 * s, 1.1, '#1a1410');
          R(x - 1.5, y + 62 * s, 3, 40 * s, '#3a2a1a'); R(x - 12 * s, y + 100 * s, 24 * s, 4, '#3a2a1a'); disc(x, y - 5 * s, 3.4 * s, '#b89a6a');
        }
        function stock(x, y, ww, hh) {
          var by = y + hh, i, j, q;
          if (k === 'books') { shelves(x + 6, y + 46, ww - 12, 4, 38, '#2a1c10', books); R(x, by - 78, ww, 78, '#3a2a18'); R(x, by - 80, ww, 4, '#5a4226'); for (i = 0; i < 6; i++) { q = x + 10 + i * (ww - 20) / 6; R(q, by - 116, 24, 34, hue(rnd() * 360, 30, 30 + rnd() * 20)); R(q + 3, by - 110, 18, 3, 'rgba(240,225,180,.7)'); R(q + 3, by - 104, 12, 2, 'rgba(240,225,180,.5)'); R(q + 6, by - 96, 12, 10, 'rgba(240,225,180,.18)'); } for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) R(x + 24 + i * 48 + rnd() * 3, by - 84 - j * 4, 26, 3.4, hue(rnd() * 360, 30, 34)); }
          else if (k === 'bar' || k === 'cafe') {
            R(x, y + 60, ww, 96, k === 'bar' ? '#2a1810' : '#4a3a26'); if (k === 'bar') { R(x + 8, y + 70, ww - 16, 32, '#e0b060'); bottles(x + 8, y + 70, ww - 16, 32, ['#1c3a20', '#6a3a14', '#2a2018', '#7a5a1c', '#3a4a5a']); R(x + 8, y + 110, ww - 16, 32, '#c89040'); bottles(x + 8, y + 110, ww - 16, 32, ['#1c3a20', '#6a3a14', '#7a5a1c', '#d8d0c0']); }
            else { for (i = 0; i < 3; i++) { R(x + 12 + i * 64, y + 66, 54, 70, '#15130f'); for (j = 0; j < 7; j++) R(x + 17 + i * 64, y + 74 + j * 8, 18 + rnd() * 24, 1.6, 'rgba(240,235,220,.7)'); } }
            R(x, by - 108, ww, 108, k === 'bar' ? '#2e1c12' : '#3a3026'); R(x, by - 112, ww, 6, '#8a6a3a'); for (i = 0; i < 5; i++) R(x + 8 + i * ww / 5, by - 100, ww / 5 - 10, 88, 'rgba(0,0,0,.18)');
            if (k === 'cafe') { R(x + 16, by - 146, 84, 34, 'rgba(200,220,220,.35)'); for (i = 0; i < 5; i++) { disc(x + 26 + i * 16, by - 120, 5, hue(20 + rnd() * 30, 50, 46)); R(x + 21 + i * 16, by - 116, 10, 2, '#e8e0d0'); } R(x + 126, by - 150, 30, 38, '#2a2a2c'); R(x + 130, by - 146, 22, 10, '#8a8a8a'); disc(x + 141, by - 124, 3, '#c8a050'); }
            for (i = 0; i < 4; i++) { q = x + 26 + i * (ww - 40) / 3.4; R(q - 0.5, y, 1, 54 + (i % 2) * 12, '#0c0a08'); g.fillStyle = k === 'bar' ? '#7a2a1a' : '#d8d0c0'; g.beginPath(); g.moveTo(q - 9, y + 66 + (i % 2) * 12); g.lineTo(q + 9, y + 66 + (i % 2) * 12); g.lineTo(q + 4, y + 54 + (i % 2) * 12); g.lineTo(q - 4, y + 54 + (i % 2) * 12); g.fill(); lamp(q, y + 70 + (i % 2) * 12, 46, 0.5); }
            for (i = 0; i < 4; i++) { q = x + 22 + i * (ww - 34) / 3.5; R(q - 8, by - 52, 16, 4, '#15100c'); R(q - 1, by - 48, 2, 48, '#15100c'); R(q - 7, by - 16, 14, 1.6, '#15100c'); }
          }
          else if (k === 'chemist') { shelves(x + 6, y + 50, ww - 12, 4, 34, '#e4e8e0', function (sx, sy, sw, sh, s) { if (s % 2) bottles(sx, sy, sw, sh, ['#6a3a14', '#2a4a6a', '#e8e4d8', '#3a6a4a']); else boxes(sx, sy, sw, sh); }); R(x, by - 96, ww, 96, '#b8c0b8'); R(x, by - 98, ww, 4, '#e8ece4');
            [[0.2, '#a02018'], [0.5, '#1c7a3a'], [0.8, '#1c3a8a']].forEach(function (c) { q = x + ww * c[0]; g.fillStyle = c[1]; g.beginPath(); g.moveTo(q - 5, by - 150); g.lineTo(q + 5, by - 150); g.lineTo(q + 5, by - 138); g.bezierCurveTo(q + 26, by - 128, q + 22, by - 100, q + 10, by - 98); g.lineTo(q - 10, by - 98); g.bezierCurveTo(q - 22, by - 100, q - 26, by - 128, q - 5, by - 138); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(q - 8, by - 120, 3, 9, 0.3, 0, Math.PI * 2); g.fill(); R(q - 6, by - 156, 12, 6, '#c8b070'); }); }
          else if (k === 'tailor') { for (i = 0; i < 14; i++) R(x + i * ww / 14, y, ww / 14 - 1.5, hh, i % 2 ? 'rgba(60,20,24,.75)' : 'rgba(84,30,32,.75)'); R(x, by - 60, ww, 60, '#2a2018'); R(x, by - 62, ww, 4, '#6a5030'); figure(x + ww * 0.2, by - 190, 1.25, '#1a2030'); figure(x + ww * 0.5, by - 200, 1.3, '#3a3a3c'); figure(x + ww * 0.8, by - 190, 1.25, '#4a3a26'); for (i = 0; i < 5; i++) { R(x + ww - 62, by - 66 - i * 9, 50, 8, hue(rnd() * 360, 24, 26 + rnd() * 16)); disc(x + ww - 62, by - 62 - i * 9, 4, 'rgba(230,220,200,.5)'); } lamp(x + ww * 0.5, y + 40, 150, 0.35); }
          else if (k === 'news') { for (j = 0; j < 5; j++) for (i = 0; i < 11; i++) { q = hue(rnd() * 360, 26 + rnd() * 24, 26 + rnd() * 20); R(x + 6 + i * 18, y + 48 + j * 30, 15.5, 24, q); R(x + 7.5 + i * 18, y + 50 + j * 30, 12.5, 4, 'rgba(250,245,230,.85)'); R(x + 9 + i * 18, y + 58 + j * 30, 9, 10, 'rgba(20,16,12,.3)'); } R(x, by - 88, ww, 88, '#4a3020'); R(x, by - 90, ww, 4, '#7a5a34'); for (i = 0; i < 7; i++) { q = x + 16 + i * 27; R(q - 8, by - 122, 16, 32, 'rgba(210,225,225,.35)'); R(q - 8, by - 110, 16, 20, hue(rnd() * 360, 55, 46, 0.8)); R(q - 6, by - 127, 12, 6, '#8a1a1a'); } for (i = 0; i < 3; i++) R(x + 14 + i * 66, by - 76, 44, 58, i === 1 ? '#e8e0c8' : '#d8d0b8'), R(x + 18 + i * 66, by - 70, 36, 8, '#1a1612'), R(x + 18 + i * 66, by - 56, 30, 3, '#3a342c'), R(x + 18 + i * 66, by - 48, 34, 3, '#3a342c'); }
          else if (k === 'records') { for (j = 0; j < 3; j++) for (i = 0; i < 6; i++) { var sx = x + 8 + i * 33, sy = y + 48 + j * 36, hh2 = rnd() * 360; R(sx, sy, 30, 30, hue(hh2, 22 + rnd() * 28, 16 + rnd() * 20)); q = rnd(); if (q < 0.35) disc(sx + 15, sy + 15, 9, hue(hh2 + 150, 36, 44)); else if (q < 0.6) { R(sx + 3, sy + 18, 24, 3, hue(hh2 + 180, 26, 62)); R(sx + 3, sy + 23, 16, 2, hue(hh2 + 180, 26, 62)); } else for (var st = 0; st < 4; st++) R(sx, sy + 4 + st * 7, 30, 3, hue(hh2 + 40 * st, 34, 40, 0.7)); }
            R(x, by - 110, ww, 110, '#1c1814'); for (i = 0; i < 3; i++) { R(x + 8 + i * 66, by - 128, 60, 34, '#3a2a1a'); for (j = 0; j < 22; j++) R(x + 11 + i * 66 + j * 2.5, by - 140 + rnd() * 5, 1.6, 18, hue(rnd() * 360, 30, 30 + rnd() * 30)); } disc(x + ww * 0.52, by - 46, 30, '#0a0a0a'); for (i = 0; i < 4; i++) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x + ww * 0.52, by - 46, 13 + i * 4.5, 0, Math.PI * 2); g.stroke(); } disc(x + ww * 0.52, by - 46, 9, '#b8401c'); disc(x + ww * 0.52, by - 46, 1.4, '#0a0a0a'); }
          else if (k === 'cameras') { for (j = 0; j < 4; j++) { var gy = y + 76 + j * 40; R(x + 4, gy, ww - 8, 2, 'rgba(210,235,240,.7)'); for (i = 0; i < 7; i++) { q = x + 12 + i * 28; if (rnd() < 0.7) { R(q, gy - 14, 20, 14, '#121214'); R(q + 1, gy - 17, 18, 4, '#9a9a98'); disc(q + 10, gy - 7, 5.4, '#2a2a2e'); disc(q + 10, gy - 7, 3, '#101830'); disc(q + 8.8, gy - 8.2, 0.9, 'rgba(255,255,255,.6)'); } else { R(q + 3, gy - 20, 12, 20, '#161618'); R(q + 3, gy - 16, 12, 2, '#8a8a88'); R(q + 3, gy - 8, 12, 1.4, '#a02018'); } } } R(x, by - 40, ww, 40, '#2a2a2c'); g.strokeStyle = '#0c0c0e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + ww - 30, by - 150); g.lineTo(x + ww - 48, by - 40); g.moveTo(x + ww - 30, by - 150); g.lineTo(x + ww - 12, by - 40); g.moveTo(x + ww - 30, by - 150); g.lineTo(x + ww - 30, by - 40); g.stroke(); R(x + ww - 40, by - 164, 20, 14, '#121214'); disc(x + ww - 30, by - 157, 5, '#2a2a2e'); }
          else if (k === 'shoes') { shelves(x + 6, y + 50, ww * 0.55, 5, 30, '#3a2c1c', function (sx, sy, sw, sh) { for (var q2 = sx + 6; q2 < sx + sw - 20; q2 += 24) { var c = rnd() < 0.5 ? '#1a1410' : hue(24, 40, 22 + rnd() * 14); g.fillStyle = c; g.beginPath(); g.ellipse(q2 + 9, sy + sh - 5, 10, 5, 0, 0, Math.PI * 2); g.fill(); R(q2, sy + sh - 14, 8, 10, c); R(q2 - 1, sy + sh - 2, 21, 2, '#0a0806'); } });
            R(x + ww * 0.62, y + 50, ww * 0.34, 120, '#5a4630'); for (j = 0; j < 8; j++) for (i = 0; i < 9; i++) { q = x + ww * 0.62 + 6 + i * 7; disc(q, y + 58 + j * 14, 1.8, '#c8a850'); R(q - 0.6, y + 59 + j * 14, 1.2, 7, '#c8a850'); } R(x, by - 86, ww, 86, '#2e2418'); R(x, by - 88, ww, 4, '#6a5030'); R(x + ww * 0.64, by - 126, 40, 40, '#3a3a3c'); disc(x + ww * 0.64 + 12, by - 106, 9, '#8a8a88'); disc(x + ww * 0.64 + 12, by - 106, 2, '#1a1a1a'); R(x + ww * 0.64 + 24, by - 120, 12, 6, '#a02018'); }
          else if (k === 'stamps') { for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) { var fx = x + 10 + i * 49, fy = y + 50 + j * 46; R(fx, fy, 42, 38, '#3a2a14'); R(fx + 3, fy + 3, 36, 32, '#e8e0c8'); for (var a = 0; a < 3; a++) for (var b = 0; b < 4; b++) R(fx + 6 + b * 8, fy + 6 + a * 9, 6.4, 7.4, hue(rnd() * 360, 40, 40 + rnd() * 20)); } R(x, by - 90, ww, 90, '#22303e'); R(x, by - 92, ww, 4, '#5a4226'); for (i = 0; i < 3; i++) { R(x + 12 + i * 64, by - 80, 54, 30, '#141c26'); for (j = 0; j < 10; j++) disc(x + 20 + i * 64 + (j % 5) * 9.5, by - 72 + Math.floor(j / 5) * 13, 3.6, j % 3 ? '#c8a850' : '#b8b8b8'); } }
          else if (k === 'empty') { g.strokeStyle = 'rgba(230,230,225,.10)'; g.lineWidth = 10; for (i = 0; i < 9; i++) { g.beginPath(); g.arc(x + rnd() * ww, y + rnd() * hh, 30 + rnd() * 50, rnd() * 6, rnd() * 6 + 2.4); g.stroke(); } R(x + ww * 0.5 - 40, y + 110, 80, 54, '#d8d0b8'); R(x + ww * 0.5 - 40, y + 110, 80, 14, '#8a1a1a'); g.fillStyle = '#1a1612'; g.font = '700 20px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TO LET', x + ww * 0.5, y + 142); R(x + 30, by - 30, 60, 30, '#2a2620'); R(x + 120, by - 18, 50, 18, '#24201a'); }
        }
        function slats(x, y, ww, hh) { R(x, y, ww, hh, '#56585c'); for (var sy = y; sy < y + hh; sy += 6) { R(x, sy, ww, 1.6, 'rgba(0,0,0,.4)'); R(x, sy + 1.6, ww, 1.2, 'rgba(255,255,255,.07)'); } R(x, y + hh - 12, ww, 12, '#3a3c40'); R(x + ww / 2 - 6, y + hh - 11, 12, 9, '#1a1a1c'); for (var n = 0; n < 5; n++) R(x + rnd() * ww, y + rnd() * hh * 0.5, 2 + rnd() * 3, 40 + rnd() * 80, 'rgba(0,0,0,.10)'); }
        /* the window with its transom lights, the stall riser under it; the side light the same */
        [[34, 206], [362, 50]].forEach(function (q, n) {
          if (shut) { slats(q[0] - 4, 104, q[1] + 8, 362); return; }
          pane(q[0], 108, q[1], 36, null); for (var t = 1; t < (n ? 2 : 5); t++) R(q[0] + t * q[1] / (n ? 2 : 5) - 1, 108, 2, 36, sp.paint);
          pane(q[0], 150, q[1], 248, n ? function (x, y, ww, hh) { if (k === 'chemist') { R(x + ww / 2 - 5, y + 60, 10, 34, '#28b060'); R(x + ww / 2 - 17, y + 72, 34, 10, '#28b060'); } else if (k !== 'empty') { R(x, y + hh - 70, ww, 70, 'rgba(30,22,14,.8)'); R(x + 8, y + hh - 110, ww - 16, 40, 'rgba(20,16,12,.55)'); } } : stock);
          if (!n && k !== 'tailor') R(q[0] + q[1] / 2 - 1.2, 150, 2.4, 248, sp.paint);
          R(q[0] - 4, 402, q[1] + 8, 60, 'rgba(0,0,0,.22)'); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; for (var u = 0; u < (n ? 1 : 3); u++) g.strokeRect(q[0] + 4 + u * q[1] / (n ? 1 : 3), 410, q[1] / (n ? 1 : 3) - 8, 44);
        });
        /* the door: a fanlight over it, glazed above and panelled below, a brass handle and a kick plate, on a stone step */
        R(250, 104, 100, 366, 'rgba(0,0,0,.35)');
        if (shut) slats(252, 104, 96, 362);
        else {
          pane(256, 110, 88, 44, null); R(256, 160, 88, 302, sp.paint); R(256, 160, 2, 302, 'rgba(255,255,255,.10)'); pane(266, 172, 68, 150, function (x, y, ww, hh) { if (k !== 'empty') { R(x + ww / 2 - 13, y + 46, 26, 16, '#e8e0c8'); R(x + ww / 2 - 9, y + 52, 18, 2.4, '#3a2a1a'); g.strokeStyle = '#2a2018'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + ww / 2 - 10, y + 46); g.lineTo(x + ww / 2, y + 34); g.lineTo(x + ww / 2 + 10, y + 46); g.stroke(); } });
          g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.4; g.strokeRect(266, 336, 68, 96); g.strokeStyle = 'rgba(255,255,255,.08)'; g.strokeRect(269, 339, 62, 90); R(258, 440, 84, 20, '#8a7240'); R(258, 440, 84, 2, 'rgba(255,255,255,.2)'); R(262, 300, 4, 34, '#c8a850'); disc(264, 296, 3, '#c8a850'); R(300, 352, 22, 5, '#8a7240');
        }
        R(250, 462, 100, 8, '#6a6354'); R(22, 462, 228, 8, '#2a2824'); R(350, 462, 68, 8, '#2a2824');
        /* the awning's shadow, and the street's grime at the foot */
        var sh = g.createLinearGradient(0, 96, 0, 150); sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(22, 96, 396, 54);
        sh = g.createLinearGradient(0, 430, 0, 470); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = sh; g.fillRect(0, 430, 440, 40);
      });
    }
    var fronts = SHOPS.map(function (sp, i) { return shopFront(sp, i < 8 ? 1024 : 384, i < 8 ? 1024 : 512); });
    var strip = tex(cv(4096, 512, function (g, w, h) { [8, 0, 9, 4, 10, 3, 2, 11, 5, 1, 6, 7].forEach(function (n, i) { g.drawImage(fronts[n], Math.round(i * w / 12), 0, Math.round((i + 1) * w / 12) - Math.round(i * w / 12), h); }); }), true);
    var above = tex(cv(2048, 1024, function (g, w, h) {
      g.scale(w / 3520, h / 1725); /* eight houses of 4.4 m, 17.25 m of wall over the shops */
      function R(x, y, ww, hh, f) { g.fillStyle = f; g.fillRect(x, y, ww, hh); }
      function rgb(c, m) { return 'rgb(' + Math.round(c[0] * m) + ',' + Math.round(c[1] * m) + ',' + Math.round(c[2] * m) + ')'; }
      R(0, 0, 3520, 1725, '#0c0b0a');
      var KIND = [0, 1, 2, 0, 1, 0, 2, 1], TOP = [170, 60, 250, 120, 170, 330, 80, 210], ROWS = [[1435, 190], [1075, 180], [735, 160], [435, 130]];
      for (var c = 0; c < 8; c++) {
        var x = c * 440, kd = KIND[c], top = TOP[c], base = kd === 0 ? [66, 55, 40] : kd === 1 ? [78, 73, 63] : [70, 38, 31], i, y, q;
        R(x, top, 440, 1725 - top, rgb(base, 1));
        if (kd !== 1) { for (y = top; y < 1725; y += 7.5) R(x, y, 440, 1.3, 'rgba(0,0,0,.2)'); for (i = 0; i < 900; i++) R(x + rnd() * 420, top + Math.floor(rnd() * (1725 - top) / 7.5) * 7.5 + 1.3, 21, 6.2, rnd() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,214,160,.06)'); }
        else { for (y = 1300; y < 1725; y += 46) R(x, y, 440, 3, 'rgba(0,0,0,.25)'); for (i = 0; i < 40; i++) R(x + rnd() * 400, top + rnd() * (1700 - top), 30 + rnd() * 60, 40 + rnd() * 160, 'rgba(0,0,0,.04)'); }
        var nw = kd === 1 || c % 3 === 0 ? 3 : 2, ww = nw === 3 ? 96 : 118, gapx = (440 - nw * ww) / (nw + 1);
        ROWS.forEach(function (rw, ri) {
          if (rw[0] < top + 90) return;
          for (var n = 0; n < nw; n++) {
            var wx = x + gapx + n * (ww + gapx), wy = rw[0], wh = rw[1];
            q = g.createLinearGradient(0, wy + wh, 0, wy + wh + 120); q.addColorStop(0, 'rgba(0,0,0,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(wx + 4, wy + wh, ww - 8, 120); /* soot under the sill */
            if (kd === 1) { R(wx - 13, wy - 13, ww + 26, wh + 13, rgb(base, 1.22)); if (ri === 0) { R(wx - 24, wy - 30, ww + 48, 12, rgb(base, 1.32)); R(wx - 24, wy - 18, ww + 48, 5, 'rgba(0,0,0,.35)'); } }
            else { R(wx - 9, wy - 24, ww + 18, 24, kd === 2 ? '#84503c' : '#7a4a36'); for (i = 0; i < 9; i++) R(wx - 9 + i * (ww + 18) / 9, wy - 24, 1.4, 24, 'rgba(0,0,0,.25)'); }
            R(wx - 10, wy + wh, ww + 20, 10, '#8c8472'); R(wx - 10, wy + wh + 10, ww + 20, 5, 'rgba(0,0,0,.45)');
            R(wx, wy, ww, wh, '#090807'); var gx = wx + 7, gy = wy + 7, gw = ww - 14, gh = wh - 14, l = rnd();
            R(wx + 3, wy + 3, ww - 6, wh - 6, '#8d8676');
            if (l < 0.26) { q = g.createLinearGradient(0, gy, 0, gy + gh); q.addColorStop(0, '#e8bc6c'); q.addColorStop(1, '#a8743a'); g.fillStyle = q; g.fillRect(gx, gy, gw, gh); var s = rnd();
              if (s < 0.4) { var dr = ['rgba(110,36,30,.85)', 'rgba(40,60,50,.85)', 'rgba(170,150,110,.8)'][Math.floor(rnd() * 3)]; R(gx, gy, gw * 0.24, gh, dr); R(gx + gw * 0.76, gy, gw * 0.24, gh, dr); for (i = 0; i < 3; i++) { R(gx + gw * 0.06 * (i + 0.6), gy, 1.2, gh, 'rgba(0,0,0,.25)'); R(gx + gw * (0.8 + 0.06 * i), gy, 1.2, gh, 'rgba(0,0,0,.25)'); } }
              else if (s < 0.75) R(gx, gy, gw, gh * (0.25 + rnd() * 0.5), 'rgba(236,220,180,.9)');
              if (rnd() < 0.35) { R(gx + gw * 0.55, gy + gh - 34, 3, 34, '#1a140c'); g.fillStyle = '#f6e0a8'; g.beginPath(); g.moveTo(gx + gw * 0.55 - 12, gy + gh - 34); g.lineTo(gx + gw * 0.55 + 15, gy + gh - 34); g.lineTo(gx + gw * 0.55 + 9, gy + gh - 52); g.lineTo(gx + gw * 0.55 - 6, gy + gh - 52); g.fill(); }
              else if (rnd() < 0.3) { g.fillStyle = '#16241a'; for (i = 0; i < 6; i++) { g.beginPath(); g.ellipse(gx + gw * 0.3 + rnd() * 16, gy + gh - 12 - rnd() * 26, 4, 11, rnd() * 3, 0, Math.PI * 2); g.fill(); } } }
            else if (l < 0.36) { R(gx, gy, gw, gh, '#aab8bc'); for (i = 0; i < 3; i++) R(gx + 6, gy + 10 + i * 13, gw - 12, 3, '#f2f8f8'); for (y = gy + gh * 0.5; y < gy + gh; y += 5) R(gx, y, gw, 1.6, 'rgba(60,70,74,.5)'); }
            else { q = g.createLinearGradient(0, gy, 0, gy + gh); q.addColorStop(0, '#141a22'); q.addColorStop(1, '#070809'); g.fillStyle = q; g.fillRect(gx, gy, gw, gh); if (rnd() < 0.5) R(gx, gy, gw, gh * (0.2 + rnd() * 0.4), 'rgba(70,66,58,.5)'); }
            R(gx, gy + gh / 2 - 2.5, gw, 5, '#8d8676'); R(gx + gw / 2 - 1.5, gy, 3, gh, '#8d8676'); if (kd !== 1 && ri < 2) { R(gx, gy + gh / 4 - 1, gw, 2, '#8d8676'); R(gx, gy + gh * 3 / 4 - 1, gw, 2, '#8d8676'); }
            if (kd === 1 && ri === 0) { R(wx - 12, wy + wh - 52, ww + 24, 3, '#0c0c0c'); for (i = 0; i <= (ww + 24) / 8; i++) R(wx - 12 + i * 8, wy + wh - 52, 1.6, 52, '#0c0c0c'); }
          }
        });
        R(x, 1292, 440, 13, rgb(base, 1.3)); R(x, 1305, 440, 5, 'rgba(0,0,0,.4)');
        R(x, top - 44, 440, 44, rgb(base, 0.8)); R(x - 3, top, 446, 28, rgb(base, 1.4)); R(x, top + 28, 440, 12, 'rgba(0,0,0,.45)'); R(x, top - 48, 440, 6, rgb(base, 1.15));
        [[40, 62], [330, 46]].forEach(function (ch, n) { if ((c + n) % 3 === 0) return; R(x + ch[0], top - 44 - 70, ch[1], 70, rgb([58, 40, 32], 1)); R(x + ch[0] - 3, top - 44 - 74, ch[1] + 6, 7, rgb([70, 50, 40], 1)); for (i = 0; i < Math.floor(ch[1] / 15); i++) R(x + ch[0] + 4 + i * 15, top - 44 - 92, 9, 18, '#5a3424'); });
        R(x + 432, top + 40, 8, 1685 - top, 'rgba(0,0,0,.4)'); R(x, top - 44, 2.5, 1769 - top, 'rgba(0,0,0,.55)'); R(x + 10, top + 40, 7, 1685 - top, '#12110f'); for (y = top + 120; y < 1700; y += 220) R(x + 8, y, 11, 5, '#1c1a17');
      }
    }), true);
    function over(t, len, off) { var q = rep(t, len / 35.2, 1); q.offset.x = off || 0; return q; }
    var wallA = plane(40, 17.25, basic({ map: over(above, 40, -0.8 / 35.2), color: 0xb0b0b0, lit: true }), -3.4, 13.375, -2, Math.PI / 2); wallA.userData.dss = 'strand-above';
    SHOPS.slice(0, 8).forEach(function (sp, i) { var t = tex(fronts[i]), m = plane(4.4, 4.7, basic({ map: t, color: 0xa8a8a8, lit: true }), -3.4, 2.35, 15 - i * 4.4, Math.PI / 2); m.userData.dss = 'shopfront'; });
    var ashlar = tex(cv(256, 256, function (g, w, h) { g.fillStyle = '#5a5245'; g.fillRect(0, 0, w, h); for (var r = 0; r < 8; r++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, r * 32, w, 2); for (var c = 0; c < 3; c++) { g.fillRect(((c * 96 + (r % 2) * 48) % w), r * 32, 2, 32); g.fillStyle = 'rgba(255,255,255,' + (rnd() * 0.05) + ')'; g.fillRect(((c * 96 + (r % 2) * 48) % w) + 2, r * 32 + 2, 94, 30); g.fillStyle = 'rgba(0,0,0,.35)'; } } }), true);
    plane(0.8, 4.7, basic({ map: rep(ashlar, 0.5, 2.6), color: 0x9a9a9a }), -3.4, 2.35, 17.6, Math.PI / 2); plane(4, 4.7, basic({ map: rep(ashlar, 2.4, 2.6), color: 0x9a9a9a }), -3.4, 2.35, -20, Math.PI / 2);
    plane(1.0, 2.5, basic({ color: 0x14100c }), -3.38, 1.25, -21.2, Math.PI / 2); plane(0.8, 1.0, basic({ color: 0x1c1610 }), -3.37, 1.75, -21.2, Math.PI / 2); plane(0.8, 0.9, basic({ color: 0x1c1610 }), -3.37, 0.6, -21.2, Math.PI / 2); box(0.04, 0.04, 0.04, basic({ color: 0xc8a850 }), -3.36, 1.1, -21.55);
    plane(150, 17.25, basic({ map: over(above, 150, 0.25), color: 0xc8c8c8, lit: true }), 21, 13.375, -45, -Math.PI / 2); plane(150, 4.7, basic({ map: rep(strip, 150 / 52.8, 1), color: 0xc8c8c8, lit: true }), 21, 2.35, -45, -Math.PI / 2);
    plane(50, 17.25, basic({ map: over(above, 50, 0.5), lit: true }), -3.4, 13.375, -99, Math.PI / 2); plane(50, 4.7, basic({ map: (function () { var q = rep(strip, 50 / 52.8, 1); q.offset.x = 0.25; return q; })(), lit: true }), -3.4, 2.35, -99, Math.PI / 2);
    /* the forecourt: railings and gate piers along the pavement, setts within */
    var setts = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#1c1a18'; g.fillRect(0, 0, w, h); for (var r = 0; r < 8; r++) for (var c = 0; c < 6; c++) { var v = 62 + Math.floor(rnd() * 26); g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 8) + ')'; g.fillRect(((c * 22 + (r % 2) * 11) % w) + 1, r * 16 + 1, 20, 14); } }), true);
    plane(28, 52, basic({ map: rep(setts, 14, 26), color: 0xd0c0a0 }), -17, 0.004, -48, 0, -Math.PI / 2);
    var stoneM = basic({ color: 0x6a6354 }), iron = basic({ color: 0x141416 });
    [[-22, GATE_Z + 4.5], [GATE_Z - 4.5, -74]].forEach(function (r) { box(0.4, 0.7, r[0] - r[1], stoneM, -3.4, 0.35, (r[0] + r[1]) / 2); box(0.05, 0.05, r[0] - r[1], iron, -3.4, 1.95, (r[0] + r[1]) / 2); box(0.05, 0.05, r[0] - r[1], iron, -3.4, 0.85, (r[0] + r[1]) / 2); for (var z = r[0]; z > r[1]; z -= 0.22) box(0.03, 1.3, 0.03, iron, -3.4, 1.35, z); }); /* open railings: rails and bars, no sheet */
    [-22, GATE_Z + 4.5, GATE_Z - 4.5, -52, -74].forEach(function (z) { box(1.1, 3.4, 1.1, stoneM, -3.4, 1.7, z); box(1.4, 0.3, 1.4, stoneM, -3.4, 3.5, z); box(0.3, 0.5, 0.3, basic({ color: 0xffe9c0 }), -3.4, 4.0, z); glow(-3.4, 4.0, z, 1.5, 0xffd9a0, 0.6); });
    /* the Eleanor Cross: eight-sided, tier on tier, floodlit */
    var cross = new THREE.Group(); cross.position.set(-14, 0, -40); scene.add(cross);
    var lit = basic({ color: 0x968a6e }), shade = basic({ color: 0x6e654f });
    function tier(r0, r1, h, y, mat) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), mat); m.position.y = y + h / 2; cross.add(m); return m; }
    tier(3.4, 3.4, 0.4, 0, shade); tier(2.9, 2.9, 0.4, 0.4, shade); tier(2.2, 2.0, 5.2, 0.8, lit); tier(2.3, 2.3, 0.35, 6.0, shade);
    tier(1.6, 1.4, 5.0, 6.35, lit); tier(1.7, 1.7, 0.3, 11.35, shade); tier(1.05, 0.9, 4.2, 11.65, lit); tier(1.1, 1.1, 0.25, 15.85, shade); tier(0.7, 0.05, 4.6, 16.1, lit);
    box(0.12, 1.1, 0.12, lit, 0, 21.2, 0, cross); box(0.6, 0.12, 0.12, lit, 0, 21.4, 0, cross);
    [[2.2, 6.3], [1.6, 11.6], [1.05, 16.1]].forEach(function (t) { for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2 + Math.PI / 8, pin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 4), lit); pin.position.set(Math.cos(a) * t[0], t[1] + 0.75, Math.sin(a) * t[0]); cross.add(pin); } });
    for (var n = 0; n < 8; n++) { var a2 = n / 8 * Math.PI * 2; plane(0.9, 2.6, basic({ color: 0x4a4234 }), -14 + Math.cos(a2) * 2.12, 3.2, -40 + Math.sin(a2) * 2.12, Math.PI / 2 - a2); }
    glow(-14, 4, -40, 12, 0xffe2a8, 0.28); glow(-14, 12, -40, 9, 0xffe2a8, 0.2);
    /* the station hotel across the back of the forecourt, its glass canopy over the doors */
    var hotel = tex(cv(1024, 512, function (g, w, h) {
      g.fillStyle = '#16181c'; g.fillRect(0, 0, w, 96); g.fillStyle = '#b79f72'; g.fillRect(0, 96, w, h - 96);
      g.fillStyle = '#8d7a56'; [96, 180, 268, 356, 430].forEach(function (y) { g.fillRect(0, y, w, 7); });
      for (var c = 0; c < 17; c++) {
        var x = 18 + c * 59;
        for (var r = 0; r < 4; r++) { var y = 112 + r * 86, l = rnd(); g.fillStyle = l < 0.42 ? '#f0cf86' : l < 0.5 ? '#c9d2d6' : '#17150f'; g.beginPath(); g.moveTo(x, y + 62); g.lineTo(x, y + 14); g.arc(x + 15, y + 14, 15, Math.PI, 0); g.lineTo(x + 30, y + 62); g.fill(); }
        if (c % 2 === 0) { g.fillStyle = '#22252a'; g.fillRect(x - 2, 40, 34, 56); g.fillStyle = rnd() < 0.3 ? '#e6c074' : '#0e0e10'; g.fillRect(x + 6, 52, 18, 30); }
        g.fillStyle = '#f6e6ba'; g.beginPath(); g.moveTo(x - 6, h); g.lineTo(x - 6, 462); g.arc(x + 15, 462, 21, Math.PI, 0); g.lineTo(x + 36, h); g.fill();
      }
    }));
    plane(76, 30, basic({ map: hotel, color: 0xb9b3a6 }), FRONT_X, 15, -48, Math.PI / 2);
    box(4, 30, 76, basic({ color: 0x0d0d0e }), FRONT_X - 2.1, 15, -48);
    box(6.4, 0.16, 26, basic({ color: 0x9fb4bc, transparent: true, opacity: 0.35 }), FRONT_X + 3.2, 5.6, DOOR_Z); box(6.6, 0.3, 0.3, iron, FRONT_X + 3.2, 5.45, DOOR_Z + 13); box(6.6, 0.3, 0.3, iron, FRONT_X + 3.2, 5.45, DOOR_Z - 13); box(0.3, 0.3, 26, iron, FRONT_X + 6.4, 5.45, DOOR_Z);
    for (var cz = DOOR_Z + 9; cz >= DOOR_Z - 9; cz -= 6) { /* none in the doorway's line */ box(0.22, 5.4, 0.22, iron, FRONT_X + 6.3, 2.7, cz); glow(FRONT_X + 3.2, 5.0, cz, 4.2, 0xfff2d6, 0.6); box(0.5, 0.08, 0.5, basic({ color: 0xffffff }), FRONT_X + 3.2, 5.45, cz); }
    plane(5, 4.4, basic({ color: 0xa8976a }), FRONT_X + 0.04, 2.2, DOOR_Z, Math.PI / 2);
    /* cabs waiting in the forecourt */
    [[-8, -56, 0.3], [-9.5, -62, 0.25], [-21, -62, 1.5]].forEach(function (c) { var g = new THREE.Group(); g.position.set(c[0], 0, c[1]); g.rotation.y = c[2]; scene.add(g); rbox(1.8, 1.25, 4.4, 0.3, basic({ color: 0x0b0b0d }), 0, 0.98, 0, g, 0.12); rbox(1.62, 0.72, 2.5, 0.26, basic({ color: 0x15171c }), 0, 1.7, 0.25, g, 0.05); box(0.5, 0.16, 0.16, basic({ color: 0xffb030 }), 0, 2.12, -0.8, g); [-1.45, 1.4].forEach(function (wz) { [-0.8, 0.8].forEach(function (wx) { var wm = cyl(0.34, 0.34, 0.22, basic({ color: 0x0a0a0b }), wx, 0.34, wz, g, 14); wm.rotation.z = Math.PI / 2; }); }); glow(-0.6, 0.8, 2.25, 1.0, 0xff2010, 0.9, g); glow(0.6, 0.8, 2.25, 1.0, 0xff2010, 0.9, g); });
    /* lamps down your kerb; the lights at the gate */
    for (var lz = 8; lz > -110; lz -= 17) { box(0.16, 8.5, 0.16, iron, 2.7, 4.25, lz); box(1.4, 0.1, 0.1, iron, 3.3, 8.5, lz); glow(3.9, 8.4, lz, 7, 0xffd08a, 0.95); }
    [[2.6, GATE_Z + 6, 0x2aff7a], [2.6, GATE_Z - 8, 0xff2a1a]].forEach(function (p) { box(0.1, 3.2, 0.1, iron, p[0], 1.6, p[1]); box(0.26, 0.8, 0.22, basic({ color: 0x0c0c0e }), p[0], 3.3, p[1]); glow(p[0], 3.4, p[1] + 0.15, 1.4, p[2], 1); });
    /* buses and cabs: the near lanes run your way, the far lanes against you */
    var busSide = tex(cv(512, 256, function (g, w, h) {
      g.fillStyle = '#b0181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181c'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#1a1c20'; g.fillRect(10, 22, w - 20, 62); g.fillRect(10, 128, w - 20, 66);
      for (var i = 0; i < 9; i++) { g.fillStyle = '#f2dfa4'; g.fillRect(16 + i * 54, 26, 48, 54); if (i !== 1 && i !== 5) g.fillRect(16 + i * 54, 132, 48, 58); g.fillStyle = 'rgba(40,34,28,.55)'; if (rnd() < 0.6) g.fillRect(26 + i * 54 + rnd() * 20, 50, 13, 30); if (rnd() < 0.5 && i !== 1 && i !== 5) g.fillRect(26 + i * 54 + rnd() * 20, 156, 13, 34); }
      g.fillStyle = '#8f1214'; g.fillRect(70, 128, 48, 100); g.fillRect(286, 128, 48, 100);
    }));
    /* 2026-12-06 (Sam: "you see that buss, that's really blocky and bad, can we round the edhges?"): the buses and cabs were bare boxes with flat panels stuck on the ends. Each body
       is now a rounded form (rbox), the roof's edges and the four corners turned; the front and back are painted (windscreens, the blind, the engine cover) so they curve with the body;
       and both stand on wheels */
    var busFront = tex(cv(256, 432, function (g, w, h) {
      g.fillStyle = '#b0181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181c'; g.fillRect(0, h - 22, w, 22);
      function pane(x0, y0, x1, y1, rr) { g.beginPath(); g.moveTo(x0 + rr, y0); g.lineTo(x1 - rr, y0); g.quadraticCurveTo(x1, y0, x1, y0 + rr); g.lineTo(x1, y1 - rr); g.quadraticCurveTo(x1, y1, x1 - rr, y1); g.lineTo(x0 + rr, y1); g.quadraticCurveTo(x0, y1, x0, y1 - rr); g.lineTo(x0, y0 + rr); g.quadraticCurveTo(x0, y0, x0 + rr, y0); g.fill(); }
      g.fillStyle = '#14161a'; pane(30, 44, w - 30, 150, 16); pane(26, 222, w - 26, 352, 18); /* the upper deck's glass, the driver's windscreen */
      var sk = g.createLinearGradient(0, 44, 0, 150); sk.addColorStop(0, 'rgba(120,130,150,.22)'); sk.addColorStop(1, 'rgba(120,130,150,0)'); g.fillStyle = sk; pane(30, 44, w - 30, 150, 16);
      g.fillStyle = '#0c0d10'; pane(46, 168, w - 46, 206, 6); g.fillStyle = '#ffb030'; g.fillRect(56, 176, 34, 22); for (var q = 0; q < 9; q++) if (q !== 4) g.fillRect(100 + q * 11, 180, 8, 14); /* the blind: a number and a place, too far to read */
      g.fillStyle = '#0c0d10'; g.fillRect(126, 222, 4, 130); g.fillStyle = '#1a1c20'; pane(24, 366, 74, 396, 8); pane(w - 74, 366, w - 24, 396, 8); g.fillStyle = '#e8e2d0'; g.fillRect(104, 374, 48, 16); /* lamp housings, the number plate */
    }));
    var busBack = tex(cv(256, 432, function (g, w, h) {
      g.fillStyle = '#a81618'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181c'; g.fillRect(0, h - 22, w, 22);
      function pane(x0, y0, x1, y1, rr) { g.beginPath(); g.moveTo(x0 + rr, y0); g.lineTo(x1 - rr, y0); g.quadraticCurveTo(x1, y0, x1, y0 + rr); g.lineTo(x1, y1 - rr); g.quadraticCurveTo(x1, y1, x1 - rr, y1); g.lineTo(x0 + rr, y1); g.quadraticCurveTo(x0, y0 + 0, x0, y1 - rr); g.lineTo(x0, y0 + rr); g.quadraticCurveTo(x0, y0, x0 + rr, y0); g.fill(); }
      g.fillStyle = '#14161a'; pane(34, 50, w - 34, 140, 14); pane(40, 232, w - 40, 300, 10); /* the back windows of both decks */
      g.fillStyle = '#0c0d10'; pane(36, 160, 100, 196, 5); g.fillStyle = '#ffb030'; g.fillRect(46, 168, 30, 20); /* the number again */
      g.fillStyle = '#7c1012'; g.fillRect(40, 316, w - 80, 78); g.fillStyle = '#4a0a0c'; for (var q = 0; q < 7; q++) g.fillRect(52, 324 + q * 10, w - 104, 4); /* the engine cover and its slats */
      g.fillStyle = '#1a1c20'; pane(14, 300, 36, 396, 6); pane(w - 36, 300, w - 14, 396, 6); g.fillStyle = '#e8d870'; g.fillRect(104, 398, 48, 12);
    }));
    var traffic = [], tyre = basic({ color: 0x0a0a0b }), wheelG = new THREE.CylinderGeometry(1, 1, 1, 14); wheelG.rotateZ(Math.PI / 2);
    function wheel(rad, wd, x, z, g) { var m = new THREE.Mesh(wheelG, tyre); m.scale.set(wd, rad, rad); m.position.set(x, rad, z); g.add(m); }
    function vehicle(bus, lane, dir, z) {
      var g = new THREE.Group();
      if (bus) {
        rbox(2.55, 4.15, 11, 0.42, [basic({ map: busSide }), basic({ map: busSide }), basic({ color: 0x7a1012 }), basic({ color: 0x111111 }), basic({ map: busBack }), basic({ map: busFront })], 0, 2.4, 0, g, 0.14);
        [-3.7, 3.1, 4.0].forEach(function (wz) { wheel(0.5, 0.3, -1.1, wz, g); wheel(0.5, 0.3, 1.1, wz, g); });
      } else {
        rbox(1.8, 1.25, 4.4, 0.3, basic({ color: 0x0b0b0d }), 0, 0.98, 0, g, 0.12); rbox(1.62, 0.72, 2.5, 0.26, basic({ color: 0x15171c }), 0, 1.7, 0.25, g, 0.05);
        box(0.5, 0.16, 0.16, basic({ color: 0xffb030 }), 0, 2.12, -0.8, g); [-1.45, 1.4].forEach(function (wz) { wheel(0.34, 0.22, -0.8, wz, g); wheel(0.34, 0.22, 0.8, wz, g); });
      }
      var half = bus ? 5.5 : 2.2, hy = bus ? 0.9 : 0.75;
      glow(-0.75, hy, -half - 0.05, 1.7, 0xfff6d8, 1, g); glow(0.75, hy, -half - 0.05, 1.7, 0xfff6d8, 1, g); glow(-0.75, hy + 0.1, half + 0.05, 1.4, 0xff2010, 1, g); glow(0.75, hy + 0.1, half + 0.05, 1.4, 0xff2010, 1, g);
      g.rotation.y = dir < 0 ? 0 : Math.PI; scene.add(g); traffic.push({ g: g, x: lane, dir: dir, z: z, v: (bus ? 4.2 : 6) + rnd() * 2.5 });
    }
    vehicle(true, 4.6, -1, 20); vehicle(false, 7.6, -1, -10); vehicle(true, 4.6, -1, -60); vehicle(false, 7.6, -1, -95);
    vehicle(true, 15.4, 1, -40); vehicle(false, 12.4, 1, -75); vehicle(false, 12.4, 1, 5); vehicle(true, 15.4, 1, -118);
    /* ---------- 2026-11-27, detail ---------- */
    /* awnings and hanging signs on your side; a cornice over the shop fronts on both */
    for (var az = 15; az > -20; az -= 4.4) { var aw = box(1.3, 0.05, 3.7, basic({ color: [0x2a1416, 0x14241c, 0x1a2030, 0x2a2416][Math.floor(rnd() * 4)] }), -2.85, 3.5, az); aw.rotation.z = -0.3; box(0.06, 0.55, 0.8, basic({ color: 0x101214 }), -2.9, 4.7, az + 1.9); box(0.5, 0.04, 0.04, iron, -3.15, 5.0, az + 1.9); }
    box(0.5, 0.35, 40, basic({ color: 0x3a342c }), -3.3, 4.75, -2); box(0.6, 0.4, 150, basic({ color: 0x302b25 }), 20.8, 4.75, -45);
    /* bollards down the kerb, bins, a bus shelter with its lit panel */
    for (var bz = 12; bz > -112; bz -= 3.6) { if (Math.abs(bz - GATE_Z) < 5) continue; cyl(0.07, 0.085, 1.0, iron, 2.75, 0.5, bz); cyl(0.074, 0.074, 0.08, basic({ color: 0xb8b4a8 }), 2.75, 0.86, bz); }
    /* 2026-12-06: the bins were bare black boxes; now a round litter bin, banded in gold, its hood domed over an open mouth */
    [[1.9, 2], [1.9, -18], [-2.4, -76]].forEach(function (q) { var bm = basic({ color: 0x0e1012 }), b0 = cyl(0.27, 0.24, 0.9, bm, q[0], 0.45, q[1], null, 18); b0.userData.dss = 'bin'; cyl(0.275, 0.275, 0.045, basic({ color: 0x8a6a2a }), q[0], 0.7, q[1], null, 18); cyl(0.275, 0.262, 0.03, basic({ color: 0x8a6a2a }), q[0], 0.3, q[1], null, 18); cyl(0.29, 0.29, 0.05, bm, q[0], 0.9, q[1], null, 18);
      cyl(0.2, 0.2, 0.2, basic({ color: 0x030303 }), q[0], 1.0, q[1], null, 12); for (var bp = 0; bp < 4; bp++) cyl(0.022, 0.022, 0.2, bm, q[0] + Math.cos(bp * Math.PI / 2 + 0.78) * 0.25, 1.0, q[1] + Math.sin(bp * Math.PI / 2 + 0.78) * 0.25, null, 6);
      cyl(0.29, 0.29, 0.05, bm, q[0], 1.115, q[1], null, 18); var dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), bm); dome.scale.y = 0.5; dome.position.set(q[0], 1.14, q[1]); scene.add(dome); cyl(0.03, 0.04, 0.05, basic({ color: 0x8a6a2a }), q[0], 1.3, q[1], null, 8); });
    box(0.08, 2.5, 0.08, iron, 2.3, 1.25, -8); box(0.08, 2.5, 0.08, iron, 2.3, 1.25, -13); box(1.5, 0.08, 5.4, basic({ color: 0x1a1c20 }), 1.7, 2.55, -10.5); plane(4.8, 2.1, basic({ color: 0x9fb4bc, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }), 2.3, 1.3, -10.5, Math.PI / 2);
    /* 2026-12-06: the shelter's lit panel was a blank white sheet; now it carries the stop's route diagram on the side you come to, and its timetable on the other */
    var routes = tex(cv(384, 576, function (g, w, h) { g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#a81618'; g.fillRect(0, 0, w, 64); g.fillStyle = '#f4efe2'; g.font = '600 30px Georgia, serif'; g.textBaseline = 'middle'; g.fillText('Night buses', 22, 34); g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
      [['#a81618', [[60, 520], [60, 380], [150, 290], [150, 120]]], ['#1c4a8a', [[330, 520], [330, 420], [190, 290], [190, 110]]], ['#1c7a3a', [[30, 250], [120, 250], [170, 300], [350, 300]]], ['#c88a1c', [[40, 440], [130, 440], [170, 300], [260, 210], [350, 210]]], ['#5a2a6a', [[170, 540], [170, 300], [240, 150], [340, 120]]]].forEach(function (r) { g.strokeStyle = r[0]; g.beginPath(); r[1].forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); r[1].forEach(function (q) { g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.stroke(); g.lineWidth = 7; g.fillStyle = 'rgba(30,28,24,.55)'; g.fillRect(q[0] + 12, q[1] - 12, 30 + rnd() * 30, 3.5); }); });
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(170, 300, 13, 0, 7); g.fill(); g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(170, 300, 6, 0, 7); g.fill(); }));
    var times = tex(cv(384, 576, function (g, w, h) { g.fillStyle = '#dfe6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c2a3a'; g.fillRect(0, 0, w, 56); for (var c = 0; c < 4; c++) { g.fillStyle = '#a81618'; g.fillRect(18 + c * 90, 76, 46, 24); for (var r = 0; r < 26; r++) { g.fillStyle = r % 2 ? 'rgba(30,40,50,.5)' : 'rgba(30,40,50,.7)'; g.fillRect(18 + c * 90, 116 + r * 17, 22, 5); g.fillRect(46 + c * 90, 116 + r * 17, 22 + (r * 7 + c * 3) % 14, 5); } } }));
    plane(1.2, 1.8, new THREE.MeshBasicMaterial({ map: routes, color: 0xb4b0a8 }), 1.1, 1.3, -13.02, 0); plane(1.2, 1.8, new THREE.MeshBasicMaterial({ map: times, color: 0xa8b0b4 }), 1.1, 1.3, -13.06, Math.PI); glow(1.1, 1.3, -13.3, 3.2, 0xdfe8ff, 0.45); box(1.2, 0.08, 0.3, basic({ color: 0x4a3626 }), 1.6, 0.5, -10);
    /* the lamps' light in the air and on the ground; the shop fronts' light on the pavement; the road's wet shine */
    for (var lz2 = 8; lz2 > -110; lz2 -= 17) { kit.cone(scene, 3.9, 8.3, lz2, 8.3, 4.6, 0xffc070, 0.13); pool(3.2, lz2, 9, 9, 0xffb860, 0.5); streak(9, lz2, 4, 18, 0xffb860, 0.5); }
    pool(-1.6, -2, 4, 40, 0xffe2b0, 0.4); pool(18.6, -45, 4, 150, 0xffe2b0, 0.3); streak(13, -45, 5, 150, 0xffd9a0, 0.16);
    pool(-14, -40, 16, 16, 0xffe2a8, 0.45); pool(FRONT_X + 4, DOOR_Z, 9, 24, 0xfff0d0, 0.5);
    foot(-3.35, -2, 40, Math.PI / 2, 1.8); foot(FRONT_X + 0.06, -48, 76, Math.PI / 2, 2.2); foot(20.95, -45, 150, -Math.PI / 2, 1.8);
    /* the hotel's cornices and its mansard, dormers lit here and there; chimneys against the sky */
    [9.2, 14.6, 20.0, 25.6].forEach(function (y) { box(0.6, 0.45, 76, basic({ color: 0x8a7a58 }), FRONT_X + 0.3, y, -48); });
    box(3.4, 6.5, 76, basic({ color: 0x121418 }), FRONT_X - 1.2, 33.2, -48);
    for (var dz = -14; dz > -84; dz -= 6.2) { box(0.5, 2.2, 1.7, basic({ color: 0x1b1e24 }), FRONT_X + 0.6, 32.2, dz); plane(1.1, 1.5, basic({ color: rnd() < 0.3 ? 0xe6c074 : 0x0b0c0e }), FRONT_X + 0.87, 32.1, dz, Math.PI / 2); }
    [-20, -38, -58, -76].forEach(function (z) { box(1.6, 4, 2.6, basic({ color: 0x15130f }), FRONT_X - 1.5, 38.4, z); });
    glow(FRONT_X + 2, 12, -48, 60, 0xffd9a0, 0.10);
    /* the far end of the street: roofs, lit windows, the red of brake lights */
    [[-10, -150, 30, 26], [18, -165, 26, 34], [44, -150, 30, 22], [-40, -160, 26, 30]].forEach(function (b) { var t = winTex.clone(); t.needsUpdate = true; t.repeat.set(b[2] / 9, b[3] / 9); box(b[2], b[3], 12, basic({ map: t, fog: false, color: 0x9a9a9a }), b[0], b[3] / 2, b[1]); });
    for (var f2 = 0; f2 < 16; f2++) glow(5 + rnd() * 11, 0.9 + rnd(), -120 - rnd() * 40, 1.6 + rnd() * 2, rnd() < 0.6 ? 0xff2814 : 0xfff0d0, 0.6);
    /* wheels, and each vehicle's lights on the wet road */
    traffic.forEach(function (v) {
      var long = v.g.children[0].geometry.parameters.depth > 8, half = long ? 5.5 : 2.2;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var wh = cyl(0.48, 0.48, 0.3, basic({ color: 0x08080a }), q[0] * (long ? 1.15 : 0.82), 0.48, q[1] * (half - (long ? 2 : 1.1)), v.g, 12); wh.rotation.z = Math.PI / 2; });
      streak(0, -half - 4.5, 2.2, 9, 0xfff2d0, 0.55, v.g); streak(0, half + 3.5, 2.0, 7, 0xff2010, 0.5, v.g);
    });
    var P = pathOf([[0, 4], [0, GATE_Z + 1], [-9, GATE_Z - 5], [-22, DOOR_Z + 0.5], [FRONT_X + 1.2, DOOR_Z]]);
    var onStreet = crowd(30, [-2.6, 2.4, -110, 14], { along: true, towards: 0.5, dim: 0.7, tint: 0xffdcae }), inYard = crowd(10, [-26, -6, -60, -34], { dim: 0.7, tint: 0xffdcae, still: 0.3 });
    /* ---------- 2026-11-27, second pass ---------- */
    headlight(traffic[0].g, -6.2); headlight(traffic[1].g, -2.6); headlight(traffic[5].g, -2.6);
    steam(1.6, -21, 0.2); steam(-9, -52, 0.16); steam(0.8, -62, 0.14);
    neon(-3.32, 2.7, 9, Math.PI / 2, 0xff3a9a, 'glass'); neon(-3.32, 2.7, -5.5, Math.PI / 2, 0x40c8ff, 'ring'); neon(-3.32, 2.7, -14, Math.PI / 2, 0xffb030, 'arrow');
    neon(20.9, 2.9, -30, -Math.PI / 2, 0x60ff90, 'ring'); neon(20.9, 2.9, -58, -Math.PI / 2, 0xff3a9a, 'glass'); neon(20.9, 2.9, -8, -Math.PI / 2, 0xff5a3a, 'arrow');
    motes(3.4, 1, 8, 2.4, 6.8, 80, 0xffc070); motes(3.4, 1, -26, 2.4, 6.8, 80, 0xffc070);
    puddle(0.6, -4, 3, 1.8, 0xffc070); puddle(-1.2, -16, 2.6, 1.6, 0xff3a9a); puddle(1.6, -27, 3.2, 1.8, 0xffc070); puddle(-12, -34, 5, 2.6, 0xffe2a8); puddle(-20, -47, 5, 2.4, 0xfff0d0); puddle(7.5, -18, 5, 2.4, 0xffd9a0);
    bokeh(40, -30, 50, 2, 40, -220, -120);
    /* shop doorways set back and lit, a cash machine's blue screen, a rank of hire bikes, sandwich boards, a taxi sign's amber */
    box(0.1, 0.6, 0.7, basic({ color: 0x2a2c30 }), -3.3, 1.3, -19.6); plane(0.42, 0.32, new THREE.MeshBasicMaterial({ color: 0x4aa0ff }), -3.24, 1.4, -19.6, Math.PI / 2); EXTRA.push({ x: -2.8, y: 1.4, z: -19.6, c: 0x4aa0ff, i: 0.8, d: 4 });
    for (var bk2 = 0; bk2 < 6; bk2++) { var bzz2 = -84 - bk2 * 0.85; box(0.08, 0.55, 0.3, basic({ color: 0x2a2c30 }), 2.1, 0.28, bzz2); var w3 = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 5, 14), basic({ color: 0x0c0c0e })); w3.position.set(1.5, 0.34, bzz2); scene.add(w3); var w4 = w3.clone(); w4.position.x = 0.55; scene.add(w4); box(1.0, 0.05, 0.05, new THREE.MeshStandardMaterial({ color: 0xb01418, roughness: 0.5, emissive: new THREE.Color(0xb01418), emissiveIntensity: 0.15 }), 1.05, 0.68, bzz2); }
    [[-2.2, 4.5], [-2.2, -9]].forEach(function (q) { [-0.14, 0.14].forEach(function (d) { var sb = box(0.5, 0.85, 0.03, basic({ color: 0x1a1a1c }), q[0], 0.42, q[1] + d); sb.rotation.x = d > 0 ? -0.3 : 0.3; }); });
    /* the strand's lamps */ var LAMPS = [], lq4; for (lq4 = 8; lq4 > -110; lq4 -= 17) LAMPS.push({ x: 3.9, y: 8.2, z: lq4, c: 0xffc070, i: 2.3, d: 28 });
    [-22, GATE_Z + 4.5, GATE_Z - 4.5, -52, -74].forEach(function (z) { LAMPS.push({ x: -3.0, y: 4.1, z: z, c: 0xffd9a0, i: 1.1, d: 10 }); });
    for (lq4 = DOOR_Z + 9; lq4 >= DOOR_Z - 9; lq4 -= 6) LAMPS.push({ x: FRONT_X + 3.2, y: 4.9, z: lq4, c: 0xfff2d6, i: 1.4, d: 15 });
    for (lq4 = 14; lq4 > -20; lq4 -= 6) LAMPS.push({ x: -2.0, y: 2.3, z: lq4, c: 0xffe2b0, i: 1.0, d: 8 });
    LAMPS.push({ x: -10, y: 1.2, z: -37, c: 0xffe2a8, i: 1.8, d: 18 }, { x: -18, y: 1.2, z: -43, c: 0xffe2a8, i: 1.8, d: 18 }, { x: 1.1, y: 1.4, z: -13.6, c: 0xdfe8ff, i: 1.0, d: 6 }, { x: FRONT_X + 6, y: 16, z: -48, c: 0xffd9a0, i: 1.6, d: 44 });
    var AMB = [0x2c2e3c, 0x1c160e, 0.4, 0.13];
    EXTRA.forEach(function (e) { LAMPS.push(e); }); var myFX = FX; tiredLamp(LAMPS[Math.min(LAMPS.length - 1, 2)]); untone(scene);
    return { lamps: LAMPS, amb: AMB, grade: 'saturate(1.02) sepia(.14) contrast(1.08) brightness(.96)', scene: scene, length: P.len, fov: 62, near: 0.15, far: 600, bloom: [0.42, 0.5, 0.86], nearDist: 10, yawMax: 2.3, portal: { w: 5.2, h: 4.6 },
      pose: function (s) { var p = P.at(s); return { x: p[0], y: 1.66, z: p[1], yaw: P.yaw(s) }; },
      portalAt: function () { return { x: FRONT_X + 0.5, y: 2.3, z: DOOR_Z }; },
      lat: function (s) { return s < 30 ? [-2.4, 2.3] : s > P.len - 6 ? [-1.6, 1.6] : [-2.6, 2.6]; }, /* railings to kerb; through the gate; the doors */
      update: function (dt, t, s, cam) {
        var c = cam || P.at(s); onStreet(dt, t, c); inYard(dt, t, c); myFX.forEach(function (f) { f(dt, t); });
        traffic.forEach(function (v) { v.z += v.dir * v.v * dt; if (v.z > 40) v.z = -130; if (v.z < -130) v.z = 40; v.g.position.set(v.x, 0, v.z); });
      } };
  }

  return { strand: buildStrand(), tunnel: buildTunnel(), arch: buildArch(), concourse: buildConcourse(), platform: buildPlatform(), train: buildTrain() };
};
