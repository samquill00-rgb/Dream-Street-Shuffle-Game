/* The walk to Waterloo, stage: Charing Cross. In through a shop off the forecourt (the fridge of canned cocktails on the right),
   out of its far door onto the concourse, across to the side way out for the bridge. Today's station, not 1973: Sam's ruling, 2026-11-26.
   Built without photographs; no shop or railway names are shown. Frame: the walk heads -z first, x to the right. */
window.WW_buildChx = function (kit) {
  'use strict';
  var cv = kit.cv, tex = kit.tex, rnd = kit.rnd;
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0c0c);
  scene.fog = new THREE.FogExp2(0x17161a, 0.0045);


  /* 2026-11-27, the relight. A surface takes the stage's lamps; a thing that gives light (a lamp, a screen, a lit sign) or lies over
     the picture (a glow, a pool, glass) is drawn as it is. A painted picture with lit windows in it (a house front, a train's side,
     a departure board) is both: it takes the light and keeps some of its own, LITK of it. o.lit forces that; o.flat forces unlit. */
  var LITK = 0.45;
  function pictureIsLit(t) {
    var c = t.image; if (!c || !c.getContext) return false; if (c._litv != null) return c._litv;
    var s = document.createElement('canvas'); s.width = s.height = 24; var g = s.getContext('2d'); g.drawImage(c, 0, 0, 24, 24);
    var d = g.getImageData(0, 0, 24, 24).data, dark = 0, bright = 0;
    for (var i = 0; i < d.length; i += 4) { var m = Math.max(d[i], d[i + 1], d[i + 2]); if (d[i + 3] < 200) continue; if (m < 44) dark++; else if (m > 188) bright++; }
    return (c._litv = dark > 100 && bright > 12);
  }
  function basic(o) {
    var lit = o.lit, flat = o.flat; if (lit != null || flat != null) { o = Object.assign({}, o); delete o.lit; delete o.flat; }
    if (flat || o.transparent || o.blending || o.alphaTest) return new THREE.MeshBasicMaterial(o);
    var p = { roughness: 0.86, metalness: 0.0 }; for (var k in o) p[k] = o[k];
    if (o.map) { if (lit || (lit == null && pictureIsLit(o.map))) { p.emissiveMap = o.map; p.emissive = new THREE.Color(o.color == null ? 0xffffff : o.color); p.emissiveIntensity = LITK; } return new THREE.MeshStandardMaterial(p); }
    var c = new THREE.Color(o.color == null ? 0xffffff : o.color), mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
    if (lit || (lit == null && (mx > 0.9 || (mx > 0.72 && (mx - mn) / mx > 0.6)))) return new THREE.MeshBasicMaterial(o);
    if (mx < 0.12) { p.roughness = 0.55; p.metalness = 0.35; } /* iron, black paint */
    return new THREE.MeshStandardMaterial(p);
  }

  function box(w, h, d, mat, x, y, z, parent) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  function plane(w, h, mat, x, y, z, ry, rx, parent) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; (parent || scene).add(m); return m; }
  function glow(x, y, z, size, color, op) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.glowTex, color: color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false }));
    s.position.set(x, y, z); s.scale.set(size, size, 1); scene.add(s); return s;
  }
  function rep(t, rx, ry) { var c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); return c; }

  /* ---------- measurements ---------- */
  var SHOP_HW = 3.6, SHOP_Z0 = -2, SHOP_Z1 = -16.5, SHOP_H = 3.1;
  var HALL_HW = 34, HALL_Z0 = SHOP_Z1, GATES_Z = -50, HALL_H = 11, EXIT_Z = -46.5, EXIT_W = 4.2; /* the door straight to the bridge, left of the platforms (Sam, 2026-11-26) */

  /* ---------- textures ---------- */
  var tile = tex(kit.soiled(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#9a958b'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) { var v = 150 + Math.floor(rnd() * 22); g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 12) + ')'; g.fillRect(c * 64 + 1, r * 64 + 1, 62, 62); }
    for (var i = 0; i < 1600; i++) { g.fillStyle = 'rgba(60,56,50,' + rnd() * 0.08 + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }), 'floor', 0.3), true);
  var vinyl = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#6f7074'; g.fillRect(0, 0, w, h); for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '30,30,34' : '170,170,176') + ',' + rnd() * 0.12 + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }), true);
  var brick = tex(kit.soiled(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#3a3128'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 16; r++) for (var c = 0; c < 9; c++) { var a = 0.75 + rnd() * 0.3; g.fillStyle = 'rgb(' + Math.floor(150 * a) + ',' + Math.floor(118 * a) + ',' + Math.floor(72 * a) + ')'; g.fillRect(c * 32 - (r % 2) * 16 + 1, r * 16 + 1, 30, 14); }
    for (var i = 0; i < 700; i++) { g.fillStyle = 'rgba(20,16,12,' + rnd() * 0.2 + ')'; g.fillRect(rnd() * w, rnd() * h, 3, 6 + rnd() * 16); }
  }), 'wall', 1), true);
  var stone = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#2b2824'; g.fillRect(0, 0, w, h); g.fillStyle = '#353129'; for (var r = 0; r < 4; r++) for (var c = 0; c < 2; c++) g.fillRect(c * 64 + (r % 2) * 32 - 32 + 1, r * 32 + 1, 62, 30); g.fillRect(97, 33, 30, 30); }), true);
  function shelfTex() {
    return tex(cv(512, 256, function (g, w, h) {
      g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, w, h);
      var cols = ['#c8372d', '#e0b02c', '#2c6fb0', '#2f8f5a', '#e8e4da', '#7a3f8f', '#e07a2c', '#1f2a44', '#d94f86', '#3aa6a0', '#5a3a22'];
      for (var r = 0; r < 5; r++) {
        var y = r * 51 + 6, x = 4;
        while (x < w - 6) { var bw = 8 + Math.floor(rnd() * 22), bh = 26 + Math.floor(rnd() * 16), run = 1 + Math.floor(rnd() * 4), col = cols[Math.floor(rnd() * cols.length)];
          for (var k = 0; k < run && x < w - 6; k++) { g.fillStyle = col; g.fillRect(x, y + 44 - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y + 44 - bh + 4, bw - 4, 5); x += bw + 1; } x += 2; }
        g.fillStyle = '#8d8a84'; g.fillRect(0, y + 44, w, 5); g.fillStyle = '#f4f2ea'; g.fillRect(0, y + 45, w, 2);
      }
    }), true);
  }
  var fridge = tex(cv(512, 512, function (g, w, h) { /* the chiller: four shelves of cans under a white strip */
    g.fillStyle = '#eef3f6'; g.fillRect(0, 0, w, h);
    var cans = [['#d9a23a', '#7a4a12'], ['#e86a6a', '#7a1f2a'], ['#3aa6a0', '#0f4a4a'], ['#e7d24a', '#6a5a10'], ['#e58ab8', '#7a2a55'], ['#c9ccd2', '#4a4e58'], ['#8fbf4a', '#2f5a1a'], ['#f08a3a', '#7a3a10']];
    for (var r = 0; r < 4; r++) {
      var y = r * 124 + 22, x = 10, kind = cans[Math.floor(rnd() * cans.length)], left = 0;
      g.fillStyle = '#cfd6da'; g.fillRect(0, y + 92, w, 10); g.fillStyle = '#ffffff'; g.fillRect(0, r * 124, w, 9);
      while (x < w - 30) {
        if (left <= 0) { kind = cans[Math.floor(rnd() * cans.length)]; left = 3 + Math.floor(rnd() * 5); }
        g.fillStyle = kind[0]; g.fillRect(x, y + 14, 26, 78); g.fillStyle = kind[1]; g.fillRect(x, y + 42, 26, 22);
        g.fillStyle = '#d7dadd'; g.fillRect(x + 2, y + 8, 22, 7); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x + 4, y + 16, 4, 74);
        x += 29; left--;
      }
    }
  }));
  var board = tex(cv(2048, 512, function (g, w, h) { /* the departures: amber rows, nothing to read. 2026-11-27 overnight: in dot-matrix LEDs over a faint dark grid */
    g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h); g.fillStyle = '#141519'; for (var gy = 0; gy < h; gy += 4) for (var gx = 0; gx < w; gx += 4) g.fillRect(gx, gy, 3, 3);
    function dots(x, y, wd, rows, col) { g.fillStyle = col; for (var xx = x; xx < x + wd; xx += 4) for (var k = 0; k < rows; k++) if (rnd() < 0.9) g.fillRect(Math.floor(xx / 4) * 4, Math.floor((y + k * 4) / 4) * 4, 3, 3); }
    for (var c = 0; c < 8; c++) {
      var x0 = c * 256 + 12; dots(x0, 16, 120 + rnd() * 80, 5, '#f3efe2');
      for (var r = 0; r < 11; r++) { var col = r === 0 ? '#ffc04a' : 'rgba(255,176,48,' + (0.6 + rnd() * 0.4) + ')', x = x0; while (x < x0 + 200) { var bw = 12 + rnd() * 52; if (rnd() < 0.85) dots(x, 64 + r * 38, Math.min(bw, x0 + 224 - x), 5, col); x += bw + 10; } }
      g.fillStyle = '#1b1d22'; g.fillRect(c * 256 + 250, 0, 6, h);
    }
  }));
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
  function frontTex(warm) { /* a lit shop front seen from the hall: glass, mullions, a blur of stock, a blank fascia */
    return tex(cv(512, 256, function (g, w, h) { paintShop(g, w, h, warm, 52, 128); }));
  }
  var truss = tex(cv(256, 128, function (g, w, h) {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#d9dbd8'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(0, 6); g.lineTo(w, 6); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, h - 6); g.lineTo(w / 2, 6); g.lineTo(w, h - 6); g.moveTo(0, 0); g.lineTo(0, h); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  }), true);

  /* ---------- outside: the forecourt and the station front ---------- */
  var paving = rep(stone, 30, 12); plane(90, 30, basic({ map: paving, color: 0x8a8478 }), 0, 0, 12, 0, -Math.PI / 2);
  var facade = rep(stone, 34, 8);
  [[-HALL_HW, -SHOP_HW], [SHOP_HW, HALL_HW]].forEach(function (r) { plane(r[1] - r[0], 16, basic({ map: facade }), (r[0] + r[1]) / 2, 8, SHOP_Z0, 0); });
  plane(SHOP_HW * 2, 16 - SHOP_H, basic({ map: facade }), 0, SHOP_H + (16 - SHOP_H) / 2, SHOP_Z0, 0);
  /* 2026-11-27 overnight: the front's tall windows are glazed, in a stone surround with a sill, a few lit; not black voids */
  var frontWin = function (on) { return tex(cv(128, 220, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); if (on) { gr.addColorStop(0, '#f0d49a'); gr.addColorStop(1, '#a87a40'); } else { gr.addColorStop(0, '#15130f'); gr.addColorStop(0.65, '#262119'); gr.addColorStop(1, '#3e352a'); } g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var sh2 = g.createLinearGradient(0, h, w, 0); sh2.addColorStop(0.35, 'rgba(255,236,210,0)'); sh2.addColorStop(0.5, 'rgba(255,236,210,' + (on ? 0.05 : 0.09) + ')'); sh2.addColorStop(0.65, 'rgba(255,236,210,0)'); g.fillStyle = sh2; g.fillRect(0, 0, w, h);
      g.fillStyle = on ? 'rgba(70,46,22,.9)' : 'rgba(120,108,90,.85)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); g.fillRect(w / 2 - 3, 0, 6, h); for (var y = 44; y < h; y += 44) g.fillRect(0, y, w, 3); })); };
  var surM = basic({ color: 0x7c7264, roughness: 0.9 });
  for (var fx = -27; fx <= 27; fx += 9) { if (Math.abs(fx) < 5) continue; var lit = Math.abs(fx) === 9 || fx === 27; plane(3.2, 5.5, basic({ map: frontWin(lit), color: 0xd8d0c4, flat: lit }), fx, 6.5, SHOP_Z0 + 0.03, 0); box(3.7, 0.28, 0.3, surM, fx, 9.39, SHOP_Z0 + 0.1); box(3.6, 0.18, 0.4, surM, fx, 3.66, SHOP_Z0 + 0.15); box(0.25, 5.8, 0.24, surM, fx - 1.72, 6.5, SHOP_Z0 + 0.08); box(0.25, 5.8, 0.24, surM, fx + 1.72, 6.5, SHOP_Z0 + 0.08); glow(fx, 3.2, SHOP_Z0 + 0.6, 4.5, 0xffb060, 0.35); }

  /* 2026-11-27 overnight (Sam: "make it all up to the same level"): shelves and the chiller in the round, not painted on a plane.
     Stock is instanced: runs of one colour like a real facing, packs, tins and bottles, each a little different in size and shade. */
  var STOCK = [0xc8372d, 0xe0b02c, 0x2c6fb0, 0x2f8f5a, 0xe8e4da, 0x7a3f8f, 0xe07a2c, 0x1f2a44, 0xd94f86, 0x3aa6a0, 0x5a3a22];
  function instances(list, geo, mat) {
    if (!list.length) return null; var m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(function (q, i) { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.ry || 0, 0); o.scale.set(q.sx, q.sy, q.sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex(q.c).multiplyScalar(q.k || 1)); });
    m.userData.keepBox = true; scene.add(m); return m;
  }
  var PACK_T = null, TIN_T = null;
  function stockShelf(xf, dir, zc, len, H, rows, depth, fascia) {
    var board = basic({ color: 0xb8b6b0 }), lip = basic({ color: 0xdcdad4 }), up = basic({ color: 0x3a3c40 }), packs = [], tins = [], bandsS = [], gap = (H - 0.14) / rows;
    for (var r = 0; r < rows; r++) {
      var y = 0.12 + r * gap, z = zc - len / 2 + 0.03, col = 0, left = 0, w = 0.1, hgt = 0.2, round = false;
      box(depth, 0.025, len, board, xf - dir * depth / 2, y, zc); box(0.012, 0.05, len, lip, xf + dir * 0.006, y + 0.012, zc);
      while (z < zc + len / 2 - 0.06) {
        if (left <= 0) { col = STOCK[Math.floor(rnd() * STOCK.length)]; left = 2 + Math.floor(rnd() * 6); round = rnd() < 0.3; w = round ? 0.06 + rnd() * 0.04 : 0.05 + rnd() * 0.09; hgt = Math.min(gap - 0.08, (round ? 0.11 : 0.09) + rnd() * 0.16); var tone = rnd() < 0.5 ? (rnd() < 0.6 ? 0xeeeae0 : 0x1a1a1c) : 0; }
        var d = depth * (0.62 + rnd() * 0.25), k = 0.86 + rnd() * 0.22, sh = 1 - rnd() * 0.06;
        if (round) for (var dd = 0; dd < 2; dd++) tins.push({ x: xf - dir * (0.05 + dd * 0.11), y: y + 0.0125 + hgt * sh / 2, z: z + w / 2, sx: w, sy: hgt * sh, sz: w, c: col, k: k });
        else { packs.push({ x: xf - dir * (depth / 2 + 0.01), y: y + 0.0125 + hgt * sh / 2, z: z + w / 2, sx: d, sy: hgt * sh, sz: w, c: col, k: k }); if (tone) bandsS.push({ x: xf - dir * (depth / 2 + 0.01), y: y + 0.0125 + hgt * sh * 0.58, z: z + w / 2, sx: d + 0.004, sy: hgt * sh * 0.28, sz: w + 0.004, c: tone, k: 0.9 + rnd() * 0.1 }); }
        z += w + 0.006; left--;
      }
    }
    for (var u = zc - len / 2; u <= zc + len / 2 + 0.01; u += 1.0) box(depth + 0.02, H, 0.03, up, xf - dir * depth / 2, H / 2, u);
    if (fascia) box(0.04, 0.26, len, basic({ color: fascia }), xf + dir * 0.02, H + 0.16, zc);
    /* 2026-11-27 overnight: printed packs and labelled tins, not flat blocks. A grey print the stock's own colour multiplies: shaded edges, a pale top, a label panel, a dark foot. Shapes only, no words */
    if (!PACK_T) {
      PACK_T = tex(cv(64, 96, function (g, w, h) { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 10); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, h - 9, w, 9);
        g.fillStyle = '#fbfbfb'; g.fillRect(9, 24, w - 18, 36); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(14, 31, w - 34, 5); g.fillRect(14, 41, w - 26, 3); g.fillRect(14, 48, w - 40, 3); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(w - 16, 70, 7, 0, 7); g.fill();
        var e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,.3)'); e.addColorStop(0.12, 'rgba(0,0,0,0)'); e.addColorStop(0.88, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }));
      TIN_T = tex(cv(64, 64, function (g, w, h) { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8ccd0'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 6, w, 2); g.fillStyle = '#f8f8f8'; g.fillRect(0, 20, w, 22); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 20, w, 2); g.fillRect(0, 40, w, 2); g.fillStyle = 'rgba(0,0,0,.22)'; for (var i = 0; i < 4; i++) g.fillRect(4 + i * 16, 27, 7, 7); }));
    }
    var unit = new THREE.BoxGeometry(1, 1, 1); instances(packs, unit, basic({ map: PACK_T, color: 0xffffff, lit: false, roughness: 0.6 })); instances(bandsS, unit, basic({ color: 0xffffff, lit: false, roughness: 0.5 }));
    instances(tins, new THREE.CylinderGeometry(0.5, 0.5, 1, 14), basic({ map: TIN_T, color: 0xffffff, lit: false, roughness: 0.35, metalness: 0.2 }));
  }
  function offerTex(col) { return tex(cv(128, 72, function (g, w, h) { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 8, w, 8); g.fillStyle = '#fff6e0'; g.beginPath(); for (var i = 0; i < 24; i++) { var a = i / 24 * 6.283, r = i % 2 ? 18 : 28; g.lineTo(88 + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.fill(); g.fillStyle = col; g.beginPath(); g.arc(88, 34, 12, 0, 7); g.fill(); g.fillStyle = '#fff6e0'; g.fillRect(10, 14, 44, 9); g.fillRect(10, 30, 30, 6); g.fillRect(10, 42, 38, 6); }), false); }

  /* ---------- the shop ---------- */
  (function () {
    plane(SHOP_HW * 2, SHOP_Z0 - SHOP_Z1, basic({ map: rep(vinyl, 5, 10), color: 0xd8d8dc }), 0, 0.01, (SHOP_Z0 + SHOP_Z1) / 2, 0, -Math.PI / 2);
    var grid = tex(cv(64, 64, function (g, w, h) { g.fillStyle = '#c2c2bc'; g.fillRect(0, 0, w, h); g.fillStyle = '#d2d2cc'; g.fillRect(2, 2, w - 4, h - 4); for (var i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,90,86,.25)'; g.fillRect(rnd() * w, rnd() * h, 1, 1); } }), true);
    plane(SHOP_HW * 2, SHOP_Z0 - SHOP_Z1, basic({ map: rep(grid, 12, 24), color: 0xb8b8b4 }), 0, SHOP_H, (SHOP_Z0 + SHOP_Z1) / 2, 0, Math.PI / 2);
    var len = SHOP_Z0 - SHOP_Z1, zc = (SHOP_Z0 + SHOP_Z1) / 2, wall = basic({ color: 0xbdbbb4 });
    plane(len, SHOP_H, wall, -SHOP_HW, SHOP_H / 2, zc, Math.PI / 2); plane(len, SHOP_H, wall, SHOP_HW, SHOP_H / 2, zc, -Math.PI / 2);
    [-1, 1].forEach(function (sd) { box(0.03, 0.14, len, basic({ color: 0x2a2c30, roughness: 0.6 }), sd * (SHOP_HW - 0.02), 0.07, zc); box(0.03, 0.34, len, basic({ color: 0x1f5a3a, roughness: 0.5 }), sd * (SHOP_HW - 0.02), SHOP_H - 0.3, zc); box(0.05, 0.04, len, basic({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.6 }), sd * (SHOP_HW - 0.03), SHOP_H - 0.5, zc); }); /* 2026-11-27 overnight: a dark skirting, a green band under the ceiling and a steel trim on the shop's walls */
    /* glass front and back, a doorway in each */
    var glass = basic({ color: 0xbfd0d6, transparent: true, opacity: 0.16, side: THREE.DoubleSide }), frame = basic({ color: 0x1c1e22 });
    [SHOP_Z0, SHOP_Z1].forEach(function (z) {
      [-1, 1].forEach(function (sd) { plane(SHOP_HW - 1.1, SHOP_H, glass, sd * (1.1 + (SHOP_HW - 1.1) / 2), SHOP_H / 2, z, 0); box(0.09, SHOP_H, 0.09, frame, sd * 1.1, SHOP_H / 2, z); box(0.09, SHOP_H, 0.09, frame, sd * SHOP_HW, SHOP_H / 2, z); });
      box(SHOP_HW * 2, 0.5, 0.12, frame, 0, SHOP_H - 0.25, z);
    });
    /* shelving down the left, and past the fridge on the right */
    box(0.04, 2.4, len - 1.5, basic({ color: 0x8f8d88 }), -SHOP_HW + 0.02, 1.2, zc); stockShelf(-SHOP_HW + 0.34, 1, zc, len - 1.5, 2.3, 5, 0.3, 0x1f5a3a);
    box(0.04, 2.4, 4.2, basic({ color: 0x8f8d88 }), SHOP_HW - 0.02, 1.2, -4.6); stockShelf(SHOP_HW - 0.34, -1, -4.6, 4.2, 2.3, 5, 0.3, 0x1f5a3a);
    /* the chiller, with its cans */
    /* the chiller, opened up: plinth, canopy, lit back, four shelves of cans three deep behind three glass doors */
    var fz = -9.4, fx = SHOP_HW - 0.35, fdark = basic({ color: 0x2a2d32 }), steelF = basic({ color: 0xaeb3b8, roughness: 0.35, metalness: 0.5 });
    box(0.66, 0.22, 3.6, fdark, fx, 0.11, fz); box(0.7, 0.3, 3.6, fdark, fx, 2.25, fz); [-1, 1].forEach(function (sd) { box(0.62, 2.1, 0.05, fdark, fx, 1.17, fz + sd * 1.78); });
    box(0.04, 1.9, 3.52, basic({ color: 0x7c868e, flat: true }), SHOP_HW - 0.03, 1.2, fz);
    var CANS = [[0xd9a23a, 0x7a4a12], [0xe86a6a, 0x7a1f2a], [0x3aa6a0, 0x0f4a4a], [0xe7d24a, 0x6a5a10], [0xe58ab8, 0x7a2a55], [0xc9ccd2, 0x4a4e58], [0x8fbf4a, 0x2f5a1a], [0xf08a3a, 0x7a3a10]], bodies = [], bands = [], lids = [];
    [0.3, 0.78, 1.26, 1.74].forEach(function (sy) {
      box(0.56, 0.02, 3.5, basic({ color: 0x9aa2a8 }), fx + 0.02, sy, fz); box(0.012, 0.04, 3.5, basic({ color: 0xe6ecef, flat: true }), SHOP_HW - 0.66, sy + 0.01, fz);
      var kind = CANS[0], left = 0;
      for (var cz = fz - 1.7; cz < fz + 1.7; cz += 0.064) {
        if (left <= 0) { kind = CANS[Math.floor(rnd() * CANS.length)]; left = 3 + Math.floor(rnd() * 5); } left--;
        for (var dpt = 0; dpt < 3; dpt++) { if (dpt === 0 && rnd() < 0.08) continue; var cx = SHOP_HW - 0.6 + dpt * 0.075, jy = sy + 0.01 + 0.067;
          bodies.push({ x: cx, y: jy, z: cz, sx: 0.058, sy: 0.134, sz: 0.058, c: kind[0], k: 0.92 + rnd() * 0.1 }); bands.push({ x: cx, y: jy - 0.005, z: cz, sx: 0.0595, sy: 0.044, sz: 0.0595, c: kind[1] }); lids.push({ x: cx, y: jy + 0.07, z: cz, sx: 0.052, sy: 0.006, sz: 0.052, c: 0xc8ccd0 }); }
      }
    });
    var cylG = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
    instances(bodies, cylG, basic({ color: 0xffffff, lit: false, roughness: 0.3 })); instances(bands, cylG, basic({ color: 0xffffff, lit: false, roughness: 0.35 })); instances(lids, cylG, basic({ color: 0xffffff, lit: false, roughness: 0.25, metalness: 0.4 }));
    [-1.75, -0.58, 0.58, 1.75].forEach(function (dz) { box(0.05, 2.0, 0.05, fdark, SHOP_HW - 0.72, 1.2, fz + dz); box(0.008, 1.84, 0.012, basic({ color: 0xeaf6ff, flat: true }), SHOP_HW - 0.68, 1.2, fz + dz + (dz < 0 ? 0.04 : -0.04)); });
    box(0.05, 0.06, 3.6, fdark, SHOP_HW - 0.72, 0.24, fz); box(0.05, 0.06, 3.6, fdark, SHOP_HW - 0.72, 2.14, fz);
    [-1.16, 0, 1.16].forEach(function (dz) { box(0.03, 0.85, 0.025, steelF, SHOP_HW - 0.78, 1.25, fz + dz + 0.48); });
    var fglass = plane(3.5, 1.9, basic({ color: 0xdfeef6, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }), SHOP_HW - 0.73, 1.2, fz, -Math.PI / 2); fglass.renderOrder = 2;
    for (var rf = 0; rf < 3; rf++) { var st2 = plane(0.18, 2.2, basic({ color: 0xffffff, transparent: true, opacity: 0.025, blending: THREE.AdditiveBlending, depthWrite: false }), SHOP_HW - 0.735, 1.2, fz - 1.2 + rf * 1.16, -Math.PI / 2); st2.rotation.z = 0.5; st2.renderOrder = 3; }
    box(0.5, 0.12, 3.6, basic({ color: 0xc8ccd0 }), SHOP_HW - 0.5, 2.36, -9.4);
    glow(SHOP_HW - 1.0, 1.4, -9.4, 5, 0xdff2ff, 0.15);
    /* the till by the far door */
    box(0.9, 0.86, 2.5, basic({ color: 0x3a3f46 }), SHOP_HW - 0.6, 0.55, -14.2); box(0.8, 0.12, 2.4, basic({ color: 0x111215 }), SHOP_HW - 0.55, 0.06, -14.2); box(1.14, 0.05, 2.74, basic({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.4 }), SHOP_HW - 0.62, 1.0, -14.2); for (var rb2 = 0; rb2 < 10; rb2++) box(0.02, 0.7, 0.05, basic({ color: 0x4a5058 }), SHOP_HW - 1.06, 0.55, -15.3 + rb2 * 0.25); /* 2026-11-27 overnight: the till's counter has a lip, a dark kick and a ribbed front */
    box(0.3, 0.32, 0.36, basic({ color: 0x16181c }), SHOP_HW - 0.6, 1.2, -14.4); plane(0.26, 0.2, basic({ color: 0x7fd6ff }), SHOP_HW - 0.76, 1.22, -14.4, -Math.PI / 2);
    /* a middle gondola, low, on the left of the way through */
    box(0.1, 1.35, 6.5, basic({ color: 0x9a9892 }), -1.55, 0.68, -8.5); box(0.82, 0.06, 6.52, basic({ color: 0x3a3c40 }), -1.55, 1.38, -8.5); box(0.82, 0.12, 6.52, basic({ color: 0x2a2c30 }), -1.55, 0.06, -8.5);
    stockShelf(-1.15, 1, -8.5, 6.5, 1.32, 3, 0.36); stockShelf(-1.95, -1, -8.5, 6.5, 1.32, 3, 0.36);
    for (var z = -3.6; z > SHOP_Z1; z -= 2.6) { box(0.16, 0.05, 1.5, basic({ color: 0xffffff }), 0.3, SHOP_H - 0.04, z); glow(0.3, SHOP_H - 0.2, z, 1.4, 0xf4f8ff, 0.12); }
    glow(0, 1.6, SHOP_Z0 + 0.4, 9, 0xeaf2ff, 0.3);
  })();

  /* ---------- the concourse ---------- */
  var people = [];
  (function () {
    var depth = HALL_Z0 - GATES_Z, zc = (HALL_Z0 + GATES_Z) / 2;
    plane(HALL_HW * 2, depth + 70, basic({ map: rep(tile, 34, 52), color: 0x908c84, roughness: 0.38 }), 0, 0, zc - 35, 0, -Math.PI / 2);
    /* the floor's shine under the roof lights */
    var shine = tex(cv(64, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    /* south wall: the row of shop fronts either side of ours */
    var k = 0;
    for (var x = -HALL_HW; x < HALL_HW; x += 7.6) {
      var x1 = Math.min(HALL_HW, x + 7.6), mid = (x + x1) / 2;
      if (Math.abs(mid) < SHOP_HW + 0.5) { k++; continue; }
      plane(x1 - x, 4.2, basic({ map: frontTex(k % 2 === 0) }), mid, 2.1, HALL_Z0 + 0.02, Math.PI); k++;
    }
    plane(HALL_HW * 2, HALL_H - 4.2, basic({ map: rep(brick, 22, 2.4) }), 0, 4.2 + (HALL_H - 4.2) / 2, HALL_Z0 + 0.02, Math.PI);
    box(SHOP_HW * 2 + 1, 1.1, 0.2, basic({ color: 0x1b2430 }), 0, 3.65, HALL_Z0 - 0.05);
    /* side walls: stock brick, round-headed recesses; the way out for the bridge in the west one */
    var sideLen = depth + 70, sz = HALL_Z0 - sideLen / 2;
    plane(sideLen, HALL_H, basic({ map: rep(brick, 36, 3.6) }), HALL_HW, HALL_H / 2, sz, -Math.PI / 2);
    var a = HALL_Z0 - (EXIT_Z + EXIT_W / 2), b = sideLen - a - EXIT_W;
    plane(a, HALL_H, basic({ map: rep(brick, a / 3, 3.6) }), -HALL_HW, HALL_H / 2, HALL_Z0 - a / 2, Math.PI / 2);
    plane(b, HALL_H, basic({ map: rep(brick, b / 3, 3.6) }), -HALL_HW, HALL_H / 2, EXIT_Z - EXIT_W / 2 - b / 2, Math.PI / 2);
    plane(EXIT_W, HALL_H - 4.6, basic({ map: rep(brick, 1.5, 2) }), -HALL_HW, 4.6 + (HALL_H - 4.6) / 2, EXIT_Z, Math.PI / 2);
    box(0.5, 4.6, 0.4, basic({ color: 0x8a8272, roughness: 0.85 }), -HALL_HW + 0.1, 2.3, EXIT_Z + EXIT_W / 2); box(0.5, 4.6, 0.4, basic({ color: 0x8a8272, roughness: 0.85 }), -HALL_HW + 0.1, 2.3, EXIT_Z - EXIT_W / 2);
    box(0.5, 0.45, EXIT_W + 0.4, basic({ color: 0x8a8272, roughness: 0.85 }), -HALL_HW + 0.1, 4.8, EXIT_Z);
    box(0.12, 0.6, 3.2, basic({ color: 0x0a2a5c }), -HALL_HW + 0.4, 5.6, EXIT_Z); /* the blue way-out board, left blank */
    plane(6, 5, basic({ color: 0x0a0a0c }), -HALL_HW - 3, 2.4, EXIT_Z, Math.PI / 2); /* the dark beyond the arch */
    var bayStone = basic({ color: 0x7c7264, roughness: 0.9 }), bayTex = tex(cv(128, 256, function (g, w, h) { var rg = g.createLinearGradient(0, 0, 0, h); rg.addColorStop(0, '#120f0c'); rg.addColorStop(0.6, '#221d17'); rg.addColorStop(1, '#3a3228'); g.fillStyle = rg; g.fillRect(0, 0, w, h); var sh2 = g.createLinearGradient(0, h, w, 0); sh2.addColorStop(0.3, 'rgba(255,240,215,0)'); sh2.addColorStop(0.45, 'rgba(255,240,215,.1)'); sh2.addColorStop(0.55, 'rgba(255,240,215,0)'); g.fillStyle = sh2; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,134,110,.75)'; g.lineWidth = 4; /* 2026-11-27 overnight: the glass gives back a little of the hall, lighter low down, with a sheen across it */ for (var x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = 0; y <= h; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (var i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,200,130,' + (rnd() * 0.12) + ')'; g.fillRect(Math.floor(rnd() * 4) * 32 + 2, Math.floor(rnd() * 6) * 42 + 2, 28, 38); } }));
    [-1, 1].forEach(function (sd) { for (var z = HALL_Z0 - 6; z > GATES_Z - 60; z -= 8) { if (sd < 0 && Math.abs(z - EXIT_Z) < 6) continue; plane(3.4, 6.2, basic({ map: bayTex, color: 0x9a8a78 }), sd * (HALL_HW - 0.03), 4.3, z, -sd * Math.PI / 2); var ix = sd * (HALL_HW - 0.12); box(0.28, 6.6, 0.4, bayStone, ix, 4.3, z - 1.9); box(0.28, 6.6, 0.4, bayStone, ix, 4.3, z + 1.9); box(0.32, 0.5, 4.3, bayStone, ix, 7.65, z); box(0.36, 0.22, 4.2, bayStone, ix, 1.1, z); } });
    /* the roof: white trusses, night glass, rows of lights */
    var roofG = tex(cv(128, 128, function (g, w, h) { g.fillStyle = '#0c0f14'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 64) { var gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#1a1f28'); gr.addColorStop(0.5, '#0a0c10'); gr.addColorStop(1, '#161a22'); g.fillStyle = gr; g.fillRect(0, y, w, 64); } g.fillStyle = '#2c2f34'; for (var x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h); for (var y2 = 0; y2 < h; y2 += 64) g.fillRect(0, y2, w, 5); }), true);
    plane(HALL_HW * 2, depth + 70, basic({ map: rep(roofG, 22, 40), color: 0xb0b4bc }), 0, HALL_H + 1.4, zc - 35, 0, Math.PI / 2); /* 2026-11-27 overnight: ridge-and-furrow glazing over the trusses, night showing dimly through, not a black void */
    var spansC = []; for (var zt = HALL_Z0 - 2.5; zt > GATES_Z - 66; zt -= 5) spansC.push({ a: [-HALL_HW, HALL_H + 1.25, zt], b: [HALL_HW, HALL_H + 1.25, zt], h: 1.5, n: 40, t: 0.1 });
    kit.truss(scene, spansC, basic({ color: 0xc9ccc8, roughness: 0.5, metalness: 0.3 })); /* 2026-11-27 overnight: girders in the round */
    for (var z = HALL_Z0 - 2.5; z > GATES_Z - 66; z -= 5) {
      if (z > GATES_Z - 4) for (var x2 = -HALL_HW + 5.5; x2 < HALL_HW; x2 += 9) {
        box(1.3, 0.1, 0.5, basic({ color: 0xffffff }), x2, HALL_H - 0.3, z + 2.5); glow(x2, HALL_H - 0.6, z + 2.5, 5, 0xf2f6ff, 0.55);
        var s = plane(3.5, 7, basic({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), x2, 0.02, z + 2.5, 0, -Math.PI / 2); s.renderOrder = 1;
      }
    }
    var colM = basic({ color: 0xc9ccc8, roughness: 0.55, metalness: 0.2 }), colD = basic({ color: 0x8a8e90, roughness: 0.6 }), shaft = new THREE.CylinderGeometry(0.17, 0.2, HALL_H + 1, 16), capG = new THREE.CylinderGeometry(0.42, 0.2, 0.55, 16), baseG = new THREE.CylinderGeometry(0.3, 0.34, 0.5, 16);
    for (var cx = -HALL_HW + 11; cx < HALL_HW; cx += 11.4) for (var cz = HALL_Z0 - 9; cz > GATES_Z - 60; cz -= 16) { var sm = new THREE.Mesh(shaft, colM); sm.position.set(cx, (HALL_H + 1) / 2, cz); scene.add(sm); var cp = new THREE.Mesh(capG, colD); cp.position.set(cx, HALL_H + 0.25, cz); scene.add(cp); var bs = new THREE.Mesh(baseG, colD); bs.position.set(cx, 0.25, cz); scene.add(bs); box(1.4, 0.18, 0.18, colD, cx, HALL_H + 0.55, cz); }
    /* the gate line, the board over it, the platforms and trains beyond */
    var gateSh = new THREE.Shape(); gateSh.moveTo(-0.75, 0); gateSh.lineTo(0.75, 0); gateSh.lineTo(0.75, 0.95); gateSh.quadraticCurveTo(0.75, 1.1, 0.55, 1.1); gateSh.lineTo(-0.55, 1.1); gateSh.quadraticCurveTo(-0.75, 1.1, -0.75, 0.9); gateSh.closePath();
    var gateGeo = new THREE.ExtrudeGeometry(gateSh, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 }); gateGeo.translate(0, 0, -0.12); gateGeo.rotateY(Math.PI / 2);
    var gateMat = basic({ color: 0x9a9fa6, roughness: 0.35, metalness: 0.45 }), paddle = basic({ color: 0x7fa8bc, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
    for (var gx = -24; gx <= 27; gx += 1.5) {
      var gm = new THREE.Mesh(gateGeo, gateMat); gm.position.set(gx, 0, GATES_Z); scene.add(gm); box(0.3, 0.05, 0.36, basic({ color: rnd() < 0.8 ? 0x35d06a : 0xe8452c }), gx, 1.1, GATES_Z + 0.5); box(0.22, 0.02, 0.22, basic({ color: 0x1a1c20 }), gx, 1.12, GATES_Z + 0.1);
      if (gx < 27) [-1, 1].forEach(function (sd) { var pd = box(0.55, 0.62, 0.025, paddle, gx + 0.17 + 0.3, 0.72, GATES_Z + sd * 0.012); pd.rotation.y = sd * 0.06; });
      if (Math.abs(gx % 9) < 0.1) box(0.2, 2.4, 0.2, basic({ color: 0x5a5f66 }), gx, 1.2, GATES_Z);
    }
    plane(44, 3.6, basic({ map: board }), 0, 5.9, GATES_Z + 1.2, 0); box(44.4, 3.9, 0.3, basic({ color: 0x15171b }), 0, 5.9, GATES_Z + 1.0);
    [-19, 19].forEach(function (x3) { box(0.3, 4.1, 0.3, basic({ color: 0x2a2d32 }), x3, 2.05, GATES_Z + 1.0); });
    var trainMat = basic({ map: (function () { var c = cv(1024, 128, function (g, w, h) { g.fillStyle = '#d3d6d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#26303f'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#b9bdc0'; g.fillRect(0, 0, w, 10); g.fillStyle = '#1a1c20'; g.fillRect(20, 30, w - 40, 44); for (var i = 0; i < 12; i++) { g.fillStyle = rnd() < 0.85 ? '#f0dfa6' : '#d9c888'; g.fillRect(34 + i * 81, 34, 68, 36); } [250, 760].forEach(function (x) { g.fillStyle = '#c9ccce'; g.fillRect(x, 16, 74, 92); g.fillStyle = '#e0b01c'; g.fillRect(x, 16, 3, 92); g.fillRect(x + 71, 16, 3, 92); g.fillRect(x + 35, 16, 4, 92); g.fillStyle = '#f0dfa6'; g.fillRect(x + 8, 30, 22, 38); g.fillRect(x + 44, 30, 22, 38); }); }); return tex(kit.soiled(c, 'wall', 0.5), true); })(), roughness: 0.42, metalness: 0.12 });
    for (var p = 0; p < 6; p++) {
      var px = -25 + p * 10;
      box(1.5, 0.75, 0.1, basic({ color: 0x0a2a5c }), px, 3.55, GATES_Z + 0.4); /* platform plates, numberless */
      box(4.2, 1.0, 62, basic({ color: 0x7c7a74 }), px, 0.5, GATES_Z - 36); box(4.3, 0.04, 62, basic({ color: 0x5e5c57, roughness: 0.75 }), px, 1.02, GATES_Z - 36); [-1, 1].forEach(function (sd) { box(0.14, 0.01, 62, basic({ color: 0xc9b23a }), px + sd * 1.7, 1.045, GATES_Z - 36); box(0.18, 0.08, 62, basic({ color: 0xc8c4b8, roughness: 0.6 }), px + sd * 2.1, 1.0, GATES_Z - 36); }); /* 2026-11-27 overnight: a grey deck with yellow lines and a pale coping, not a yellow slab */
      if (p % 2 === 0 || p === 3) {
        var tx = px + 4.9; /* 2026-11-27 overnight: shaped cars, a driving cab at the buffers */
        for (var tc = 0; tc < 3; tc++) kit.car(scene, tx, 0.93, GATES_Z - 9.6 - 9.7 - tc * 19.7, 19.4, { side: trainMat, roof: basic({ color: 0x55585c, roughness: 0.7 }), end: basic({ color: 0x1a1b1e }), dark: basic({ color: 0x141416 }), cab: basic({ color: 0xe6c21c, roughness: 0.5 }), glass: basic({ color: 0x0b0d12, roughness: 0.15, metalness: 0.3 }) }, tc === 0 ? { cab: 1 } : null);
        glow(tx - 0.85, 1.93, GATES_Z - 8.95, 1.6, 0xffffff, 0.9); glow(tx + 0.85, 1.93, GATES_Z - 8.95, 1.6, 0xffffff, 0.9);
      }
    }
    /* a clock, and benches */
    /* 2026-11-27 overnight: a round two-faced clock with ticks, hands and a rim; slatted benches on iron ends */
    var dialT = tex(cv(256, 256, function (g, w, h) { g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#16181c'; g.lineCap = 'round'; for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2, r0 = i % 5 ? 108 : 90; g.lineWidth = i % 5 ? 2 : 8; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke(); } g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 48, 128 + 34); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 30, 128 - 92); g.stroke(); g.strokeStyle = '#c0281e'; g.lineWidth = 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 100, 128 + 20); g.stroke(); }));
    var clock = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.26, 40), basic({ color: 0x15171b, roughness: 0.4, metalness: 0.5 })); clock.rotation.x = Math.PI / 2; clock.position.set(0, 8.4, HALL_Z0 - 14); scene.add(clock);
    [0, Math.PI].forEach(function (ry) { var fc = new THREE.Mesh(new THREE.CircleGeometry(0.66, 40), basic({ map: dialT })); fc.rotation.y = ry; fc.position.set(0, 8.4, HALL_Z0 - 14 + (ry ? -0.135 : 0.135)); scene.add(fc); var rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 40), basic({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.8 })); rim.position.copy(fc.position); scene.add(rim); });
    box(0.05, 1.0, 0.05, basic({ color: 0x2a2c30 }), 0, 9.3, HALL_Z0 - 14);
    var slatW = basic({ color: 0x6a4428, roughness: 0.7 }), bIron = basic({ color: 0x1e2024, roughness: 0.5, metalness: 0.5 });
    [[12, -26], [12, -34], [-9, -44], [22, -42]].forEach(function (q) { for (var k = 0; k < 4; k++) box(3.2, 0.05, 0.12, slatW, q[0], 0.45, q[1] - 0.22 + k * 0.15); for (var k2 = 0; k2 < 3; k2++) { var bs = box(3.2, 0.11, 0.04, slatW, q[0], 0.62 + k2 * 0.15, q[1] + 0.32 + k2 * 0.03); bs.rotation.x = -0.18; } [-1.4, 0, 1.4].forEach(function (ex) { box(0.06, 0.42, 0.06, bIron, q[0] + ex, 0.21, q[1] - 0.24); box(0.06, 0.92, 0.06, bIron, q[0] + ex, 0.46, q[1] + 0.28); box(0.06, 0.05, 0.6, bIron, q[0] + ex, 0.41, q[1] + 0.02); }); });

    /* the crowd */
    for (var i = 0; i < 46; i++) {
      var f = kit.figure({ dim: 0.9 }); scene.add(f.g);
      var still = rnd() < 0.22, ang = rnd() < 0.6 ? (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2;
      people.push({ f: f, g: f.g, x: -HALL_HW + 2 + rnd() * (HALL_HW * 2 - 4), z: GATES_Z + 2.5 + rnd() * (depth - 5), a: ang, v: still ? 0 : 1.0 + rnd() * 0.7 });
    }

    /* ---------- 2026-11-27, detail ---------- */
    var dark = basic({ color: 0x15171b }), steel = basic({ color: 0x8a8f96 });
    /* a coffee stand lit warm, mid-hall; ticket machines by the shops; signs hung over the way; bins; posts and tape before the gates */
    box(5, 2.7, 3.2, basic({ color: 0x2a1c12 }), 15, 1.35, -31); box(5.3, 0.18, 3.5, basic({ color: 0x15100c }), 15, 2.8, -31); plane(4.4, 1.2, basic({ color: 0xf2cf8a }), 15, 1.75, -29.38, 0); box(4.6, 0.1, 0.5, basic({ color: 0x6a4a2c }), 15, 1.1, -29.2); glow(15, 1.9, -29, 7, 0xffc878, 0.4);
    for (var m = 0; m < 4; m++) { box(0.9, 1.9, 0.6, basic({ color: 0x1b2f52 }), 18 + m * 1.2, 0.95, HALL_Z0 - 0.5); plane(0.5, 0.4, basic({ color: 0x8fd0ff }), 18 + m * 1.2, 1.35, HALL_Z0 - 0.82, Math.PI); glow(18 + m * 1.2, 1.35, HALL_Z0 - 1.0, 1.1, 0x8fd0ff, 0.5); }
    [[-10, -27], [6, -38], [-22, -43]].forEach(function (q) { box(3.4, 0.55, 0.1, basic({ color: 0x0a2a5c }), q[0], 4.5, q[1]); box(0.03, HALL_H - 4.8, 0.03, steel, q[0] - 1.5, 4.8 + (HALL_H - 4.8) / 2, q[1]); box(0.03, HALL_H - 4.8, 0.03, steel, q[0] + 1.5, 4.8 + (HALL_H - 4.8) / 2, q[1]); for (var k = 0; k < 3; k++) plane(0.5, 0.12, basic({ color: 0xe8eef6 }), q[0] - 1 + k * 0.9, 4.5, q[1] + 0.06, 0); });
    [[-6, -22], [20, -40], [-28, -30], [8, -47]].forEach(function (q) { /* 2026-11-27 overnight: round bins, a domed steel lid over a dark mouth, as on the concourse, not boxes */ var bn = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.86, 18), dark); bn.position.set(q[0], 0.43, q[1]); scene.add(bn); var mo = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.1, 18), basic({ color: 0x050505 })); mo.position.set(q[0], 0.9, q[1]); scene.add(mo); var ld = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel); ld.scale.y = 0.4; ld.position.set(q[0], 0.95, q[1]); scene.add(ld); var rm = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 6, 24), steel); rm.rotation.x = Math.PI / 2; rm.position.set(q[0], 0.86, q[1]); scene.add(rm); });
    for (var px = -22; px <= 26; px += 4) { box(0.07, 0.95, 0.07, steel, px, 0.48, GATES_Z + 3); if (px < 26) box(4, 0.05, 0.02, basic({ color: 0x0a2a5c }), px + 2, 0.9, GATES_Z + 3); }
    /* the board's amber on the floor beneath it, the shop fronts' light on the floor before them, a dark foot to every wall */
    var smear = tex(cv(64, 64, function (g, w, h) { var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    function pool(x, z, w, d, col, op) { var q = plane(w, d, basic({ map: smear, color: col, transparent: true, opacity: op * 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), x, 0.025, z, 0, -Math.PI / 2); q.renderOrder = 1; }
    pool(0, GATES_Z + 6, 46, 12, 0xffb030, 0.5); pool(0, HALL_Z0 - 3.5, 66, 8, 0xfff0d0, 0.35); pool(15, -27.5, 8, 5, 0xffc878, 0.45);
    var foot = tex(cv(8, 64, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    plane(sideLen, 1.6, basic({ map: foot, transparent: true, depthWrite: false }), HALL_HW - 0.05, 0.8, sz, -Math.PI / 2); plane(sideLen, 1.6, basic({ map: foot, transparent: true, depthWrite: false }), -HALL_HW + 0.05, 0.8, sz, Math.PI / 2);
    box(0.9, 0.34, 0.08, basic({ color: 0x1fa85a }), -HALL_HW + 0.3, 5.0, EXIT_Z); glow(-HALL_HW + 0.5, 5.0, EXIT_Z, 1.6, 0x30ff80, 0.5);
    /* in the shop: self-service tills with lit screens by the far door, baskets by the near one, signs over the aisle, the fridge's cold on the floor */
    for (var t = 0; t < 3; t++) { box(0.6, 1.25, 0.55, basic({ color: 0x3a3f46 }), -SHOP_HW + 0.45, 0.63, -12.6 - t * 1.25); plane(0.34, 0.28, basic({ color: 0x9fe0ff }), -SHOP_HW + 0.76, 1.42, -12.6 - t * 1.25, Math.PI / 2); box(0.06, 0.36, 0.4, dark, -SHOP_HW + 0.72, 1.42, -12.6 - t * 1.25); glow(-SHOP_HW + 0.95, 1.4, -12.6 - t * 1.25, 0.9, 0x9fe0ff, 0.5); }
    for (var b = 0; b < 5; b++) box(0.46, 0.06, 0.32, basic({ color: b % 2 ? 0x1f5a3a : 0x14402a }), 2.6, 0.2 + b * 0.07, -2.9);
    [[-5.2], [-9.4], [-13.2]].forEach(function (q) { box(1.5, 0.34, 0.04, basic({ color: 0x14402a }), 0.2, SHOP_H - 0.5, q[0]); plane(1.0, 0.1, basic({ color: 0xe8eee4 }), 0.2, SHOP_H - 0.5, q[0] + 0.03, 0); });
    pool(1.9, -9.4, 3, 4, 0xd8f0ff, 0.5); pool(0, SHOP_Z0 + 2, 6, 5, 0xeaf2ff, 0.3);
    [SHOP_Z0 - 0.5, SHOP_Z1 + 0.5].forEach(function (z) { [-1.05, 1.05].forEach(function (x) { box(0.06, 1.5, 0.4, basic({ color: 0xe8e8e4 }), x, 0.75, z); glow(x, 1.45, z, 0.4, 0xff3020, 0.7); }); });
  })();

  /* ---------- the way through ---------- */
  var PTS = [[0, 4], [0, SHOP_Z1 - 1.5], [-3, -27], [-24, EXIT_Z + 1.5], [-HALL_HW + 0.5, EXIT_Z]], cum = [0];
  for (var i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
  var LEN = cum[cum.length - 1];
  function at(s) {
    s = Math.max(0, Math.min(LEN, s));
    for (var i = 1; i < cum.length; i++) if (s <= cum[i]) { var t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [PTS[i - 1][0] + (PTS[i][0] - PTS[i - 1][0]) * t, PTS[i - 1][1] + (PTS[i][1] - PTS[i - 1][1]) * t]; }
    return PTS[PTS.length - 1];
  }
  function yawAt(s) { var a = at(s - 1.2), b = at(s + 2.6), dx = b[0] - a[0], dz = b[1] - a[1]; if (s + 2.6 > LEN) { dx = PTS[PTS.length - 1][0] - PTS[PTS.length - 2][0]; dz = PTS[PTS.length - 1][1] - PTS[PTS.length - 2][1]; } return Math.atan2(-dx, -dz); }
  var FRIDGE_S = 4 + 8.6;

  scene.traverse(function (o) { [].concat(o.material || []).forEach(function (m) { if (!m.isMeshStandardMaterial) m.toneMapped = false; }); });
  /* ---------- 2026-11-27, second pass ---------- */
  var FXc = [], dark2 = basic({ color: 0x15171b });
  /* the chiller made a real one: uprights between its doors, handles, a kick plate, price strips along the shelves */
  [-1.7, -0.57, 0.57, 1.7].forEach(function (d) { box(0.06, 2.1, 0.05, dark2, SHOP_HW - 0.69, 1.25, -9.4 + d); }); [-1.1, 0, 1.1].forEach(function (d) { box(0.04, 0.5, 0.03, basic({ color: 0x9a9da0, roughness: 0.4 }), SHOP_HW - 0.66, 1.3, -9.4 + d + 0.45); });
  box(0.04, 0.2, 3.5, basic({ color: 0x2a2d32 }), SHOP_HW - 0.7, 0.2, -9.4); [0.62, 1.1, 1.58, 2.06].forEach(function (y) { box(0.02, 0.035, 3.4, new THREE.MeshBasicMaterial({ color: 0xf2e9c8 }), SHOP_HW - 0.7, y, -9.4); });
  /* offer cards hung over the aisle in loud colours, a stack of crates, a mop bucket, a yellow wet-floor sign */
  [[-6.4, '#e8302c'], [-11.2, '#f0b018']].forEach(function (q) { var oc = box(0.9, 0.5, 0.02, new THREE.MeshBasicMaterial({ color: 0xd8d8d8, map: offerTex(q[1]) }), -1.0, SHOP_H - 0.6, q[0]); oc.userData.keepBox = true; box(0.01, 0.35, 0.01, dark2, -1.3, SHOP_H - 0.18, q[0]); box(0.01, 0.35, 0.01, dark2, -0.7, SHOP_H - 0.18, q[0]); });
  for (var cr = 0; cr < 3; cr++) box(0.6, 0.3, 0.4, basic({ color: [0x1f5a3a, 0x2a4a8a, 0x8a2a20][cr] }), 2.8, 0.15 + cr * 0.3, -5.4);
  [-0.12, 0.12].forEach(function (d) { var wf = box(0.34, 0.62, 0.02, new THREE.MeshStandardMaterial({ color: 0xf0c81e, roughness: 0.6, emissive: new THREE.Color(0xf0c81e), emissiveIntensity: 0.2 }), -6, 0.3, -24 + d); wf.rotation.x = d > 0 ? -0.36 : 0.36; });
  /* in the hall: a flower stall beside the coffee stand, the great clock's lit face, dust in the floods' light */
  var blooms = [0xff3a6a, 0xffc020, 0xff7a20, 0xb040ff, 0xffffff, 0xff5a9a, 0x40a0ff];
  for (var fb = 0; fb < 9; fb++) { var fx2 = 10.4 + (fb % 3) * 0.7, fz2 = -30.4 + Math.floor(fb / 3) * 0.6, fy = 0.35 + Math.floor(fb / 3) * 0.22; var bkt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 8), dark2); bkt.position.set(fx2, fy - 0.1, fz2); scene.add(bkt); for (var bl = 0; bl < 7; bl++) { var fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshStandardMaterial({ color: blooms[(fb + bl) % blooms.length], roughness: 0.8, emissive: new THREE.Color(blooms[(fb + bl) % blooms.length]), emissiveIntensity: 0.3 })); fl.position.set(fx2 + (rnd() - 0.5) * 0.3, fy + 0.25 + rnd() * 0.18, fz2 + (rnd() - 0.5) * 0.3); scene.add(fl); } }
  function motesC(x, y, z, r, h, n) { var a = []; for (var i = 0; i < n; i++) { var ang = rnd() * 6.3, rr = Math.sqrt(rnd()) * r; a.push(Math.cos(ang) * rr, rnd() * h, Math.sin(ang) * rr); } var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); var p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf2f6ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.position.set(x, y, z); scene.add(p); FXc.push(function (dt, t) { p.rotation.y = t * 0.06; }); }
  motesC(-8, 4, -32, 8, 6, 140); motesC(14, 4, -36, 8, 6, 140);
  /* a shop tube that stutters */
  var tiredC = box(0.17, 0.055, 1.5, new THREE.MeshBasicMaterial({ color: 0x2c2e2e }), 0.3, SHOP_H - 0.045, -6.2); tiredC.visible = false;
  var LAMPS = [], lz, lx;
  for (lz = -3.6; lz > SHOP_Z1; lz -= 2.6) LAMPS.push({ x: 0.3, y: SHOP_H - 0.25, z: lz, c: 0xf4f8ff, i: 0.75, d: 9 });
  LAMPS.push({ x: SHOP_HW - 0.85, y: 1.95, z: -9.4, c: 0xe8f4ff, i: 0.55, d: 3.2 }, { x: SHOP_HW - 2.2, y: 1.5, z: -9.4, c: 0xdff2ff, i: 0.6, d: 5 }, { x: 0, y: 2.4, z: SHOP_Z0 + 1.2, c: 0xeaf2ff, i: 1.0, d: 9 }, { x: 15, y: 2.0, z: -28.6, c: 0xffc878, i: 1.2, d: 9 }, { x: 0, y: 4.4, z: GATES_Z + 3.5, c: 0xffb030, i: 1.0, d: 16 });
  for (lz = HALL_Z0 - 2.5; lz > GATES_Z - 4; lz -= 5) for (lx = -HALL_HW + 5.5; lx < HALL_HW; lx += 9) LAMPS.push({ x: lx, y: HALL_H - 0.7, z: lz + 2.5, c: 0xf2f6ff, i: 1.05, d: 26 });
  for (lx = -30; lx <= 30; lx += 7.6) if (Math.abs(lx) > 5) LAMPS.push({ x: lx, y: 2.4, z: HALL_Z0 - 1.4, c: 0xfff0d0, i: 0.9, d: 8 });
  LAMPS.push({ x: 11, y: 2.2, z: -30, c: 0xffd890, i: 1.2, d: 7 });
  LAMPS.push({ x: -11, y: 0.4, z: SHOP_Z0 + 4.5, c: 0xffd6a0, i: 2.6, d: 40 }, { x: 11, y: 0.4, z: SHOP_Z0 + 4.5, c: 0xffd6a0, i: 2.6, d: 40 }); /* 2026-11-27 overnight: floodlights in the forecourt wash the station's stone front, which stood black over the shop */
  var tiredL = LAMPS[1]; tiredL._i = tiredL.i;
  return {
    grade: 'saturate(1.0) sepia(.05) contrast(1.08) brightness(.96)',
    lamps: LAMPS, amb: [0x8a8c96, 0x4a4840, 0.36, 0.14],
    scene: scene, length: LEN, fov: 64, near: 0.1, far: 400, bloom: [0.32, 0.5, 0.86], nearDist: 9, yawMax: 2.3, portal: { w: 4.4, h: 4.6 },
    /* the words of the question are a placeholder for Sam's own */
    prompts: [{ id: 'cans', at: FRIDGE_S, look: -0.95, draft: true, text: 'Canned cocktails for the train?', options: [{ label: 'Buy them', value: true }, { label: 'Walk on', value: false }] }],
    pose: function (s) { var p = at(s); return { x: p[0], y: 1.66, z: p[1], yaw: yawAt(s) }; },
    lat: function (s) { return s < 21.5 ? [-0.7, 1.5] : s > LEN - 7 ? [-1.2, 1.2] : [-5, 5]; }, /* the aisle; the hall; the doorway */
    portalAt: function () { return { x: -HALL_HW + 0.2, y: 2.3, z: EXIT_Z }; },
    portalYaw: Math.PI / 2,
    update: function (dt, t, s, cam) {
      var c = cam || at(s); FXc.forEach(function (f) { f(dt, t); });
      var cyc = (t * 0.8) % 6.7, off = (cyc > 4.9 && cyc < 4.97) || (cyc > 5.1 && cyc < 5.3) || (cyc > 5.6 && cyc < 6.1); tiredC.visible = off; tiredL.i = off ? 0.05 : tiredL._i;
      people.forEach(function (q) {
        q.x += Math.cos(q.a) * q.v * dt; q.z += Math.sin(q.a) * q.v * dt;
        if (q.x < -HALL_HW + 1.5 || q.x > HALL_HW - 1.5) { q.a = Math.PI - q.a; q.x = Math.max(-HALL_HW + 1.5, Math.min(HALL_HW - 1.5, q.x)); }
        if (q.z > HALL_Z0 - 2 || q.z < GATES_Z + 2) { q.a = -q.a; q.z = Math.max(GATES_Z + 2, Math.min(HALL_Z0 - 2, q.z)); }
        var dx = q.x - c[0], dz = q.z - c[1], d = Math.hypot(dx, dz); if (d < 1.3 && d > 0.001) { q.x = c[0] + dx / d * 1.3; q.z = c[1] + dz / d * 1.3; }
        q.g.position.set(q.x, 0, q.z); q.g.rotation.y = -q.a; q.f.step(t, q.v);
      });
    }
  };
};
