/* ============================================================
   Geo — лёгкий движок живых чертежей (2D и 3D) на Canvas.
   Модель задаётся функцией build(G), которая получает API G.
   Перетаскивание точек -> build перезывается -> инварианты остаются.
   ============================================================ */
(function () {
  'use strict';

  var EPS = 1e-9;

  /* ---------- 2D-геометрия: хелперы ---------- */
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function perpFoot(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    if (L < EPS) return { x: a.x, y: a.y };
    var t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L;
    return { x: a.x + t * dx, y: a.y + t * dy };
  }
  function lineIntersect(a, b, c, d) {
    var x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y, x3 = c.x, y3 = c.y, x4 = d.x, y4 = d.y;
    var den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-12) return null;
    var px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / den;
    var py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / den;
    return { x: px, y: py };
  }
  function circleLine(c, r, a, b) {
    var fx = a.x - c.x, fy = a.y - c.y, dx = b.x - a.x, dy = b.y - a.y;
    var A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - r * r;
    var D = B * B - 4 * A * C;
    if (D < 0) D = 0;
    var sq = Math.sqrt(D);
    return [(-B - sq) / (2 * A), (-B + sq) / (2 * A)].map(function (t) {
      return { x: a.x + t * dx, y: a.y + t * dy };
    });
  }
  function circumcenter(a, b, c) {
    var ax = a.x, ay = a.y, bx = b.x, by = b.y, cx = c.x, cy = c.y;
    var d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-12) return { x: (ax + bx + cx) / 3, y: (ay + by + cy) / 3 };
    var ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    var uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return { x: ux, y: uy };
  }
  function angleDeg(a, b, c) {
    var u = { x: a.x - b.x, y: a.y - b.y }, v = { x: c.x - b.x, y: c.y - b.y };
    var nu = Math.hypot(u.x, u.y), nv = Math.hypot(v.x, v.y);
    if (nu < EPS || nv < EPS) return 0;
    var cs = Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (nu * nv)));
    return Math.acos(cs) * 180 / Math.PI;
  }
  function rot(p, deg, o) {
    o = o || { x: 0, y: 0 };
    var t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = p.x - o.x, dy = p.y - o.y;
    return { x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c };
  }
  function hexToRgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length !== 6) return [31, 111, 235];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* ---------- монтирование 2D ---------- */
  function mount2D(canvas, model, opts) {
    opts = opts || {};
    var state = {};           // перетаскиваемые точки: name -> {x,y}
    var view = { c: null, s: 1 };
    var drag = null, hover = null;
    var ctx = canvas.getContext('2d');

    function build() {
      var G = {
        pts: [], prims: [], labels: [], highlight: [],
        P: function (name, x, y, o) {
          // повторный вызов P('A') без координат возвращает уже созданную точку
          if (x === undefined) {
            for (var q = 0; q < G.pts.length; q++) if (G.pts[q].name === name) return G.pts[q];
            return { x: 0, y: 0, name: name, _isP: true };
          }
          o = o || {};
          var st = state[name];
          var p = { x: st ? st.x : x, y: st ? st.y : y, name: name, drag: !!o.drag, color: o.color || '#1f2933', size: o.size || 4, hideLabel: !!o.hideLabel, _isP: true };
          if (o.drag) { if (!state[name]) state[name] = { x: x, y: y, snap: o.snap || null }; }
          else if (o.snap && state[name]) state[name].snap = o.snap;
          G.pts.push(p);
          return p;
        },
        D: function (p) {
          // производная (неперетаскиваемая) точка; тоже ищется по имени
          if (typeof p === 'string') { for (var q = 0; q < G.pts.length; q++) if (G.pts[q].name === p) return G.pts[q]; }
          var pt = { x: p.x, y: p.y, name: p.name || '', drag: !!p.drag, color: p.color || '#1f2933', size: p.size || 3.5, hideLabel: !!p.hideLabel, _isP: true };
          if (pt.name) G.pts.push(pt);
          return pt;
        },
        mid: function (a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; },
        line: function (a, b, o) { o = o || {}; G.prims.push({ t: 'line', a: a, b: b, o: o }); return { a: a, b: b }; },
        seg: function (a, b, o) { o = o || {}; G.prims.push({ t: 'seg', a: a, b: b, o: o }); return { a: a, b: b }; },
        ray: function (a, b, o) { o = o || {}; G.prims.push({ t: 'ray', a: a, b: b, o: o }); return { a: a, b: b }; },
        poly: function (pts, o) { o = o || {}; G.prims.push({ t: 'poly', pts: pts, o: o }); return pts; },
        circle: function (c, r, o) { o = o || {}; G.prims.push({ t: 'circle', c: c, r: typeof r === 'number' ? r : dist(c, r), o: o }); return { c: c, r: typeof r === 'number' ? r : dist(c, r) }; },
        arc: function (c, r, a1, a2, o) { o = o || {}; G.prims.push({ t: 'arc', c: c, r: r, a1: a1, a2: a2, o: o }); },
        angle: function (a, b, c, o) { o = o || {}; G.prims.push({ t: 'angle', a: a, b: b, c: c, o: o }); },
        dot: function (p, o) { o = o || {}; G.prims.push({ t: 'dot', p: p, o: o }); },
        label: function (p, text, o) { o = o || {}; G.labels.push({ x: p.x, y: p.y, text: text, o: o }); },
        text: function (x, y, text, o) { o = o || {}; G.labels.push({ x: x, y: y, text: text, o: o }); },
        note: function (p, text, o) { o = o || {}; G.labels.push({ x: p.x, y: p.y, text: text, o: o, note: true }); },
        tick: function (p, o) { o = o || {}; G.prims.push({ t: 'tick', p: p, o: o }); },
        right: function (b, a, c, o) { o = o || {}; G.prims.push({ t: 'right', b: b, a: a, c: c, o: o }); },
        setView: function (cx, cy, scale) { view.forced = { cx: cx, cy: cy, s: scale }; }
      };
      G.helpers = { dist: dist, mid: mid, perpFoot: perpFoot, lineIntersect: lineIntersect, circleLine: circleLine, circumcenter: circumcenter, angleDeg: angleDeg, rot: rot };
      model.build(G);
      return G;
    }

    function size() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(240, Math.round(r.width)), h = Math.round(w * (model.aspect || 0.62));
      var dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }

    function computeView(G, w, h) {
      var xs = [], ys = [], i, p;
      function addPoint(p) { if (p && isFinite(p.x) && isFinite(p.y)) { xs.push(p.x); ys.push(p.y); } }
      for (i = 0; i < G.pts.length; i++) addPoint(G.pts[i]);
      for (i = 0; i < G.prims.length; i++) {
        p = G.prims[i];
        if (p.a) addPoint(p.a); if (p.b) addPoint(p.b);
        if (p.c && isFinite(p.c.x) && p.r != null && isFinite(p.r)) { addPoint({ x: p.c.x - p.r, y: p.c.y - p.r }); addPoint({ x: p.c.x + p.r, y: p.c.y + p.r }); }
        if (p.pts) for (var j = 0; j < p.pts.length; j++) addPoint(p.pts[j]);
      }
      if (!xs.length) { xs = [-1, 1]; ys = [-1, 1]; }
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      if (view.forced) return view.forced;
      var spanX = Math.max(x1 - x0, 0.5);
      var spanY = Math.max(y1 - y0, 0.5);
      var pad = model.pad || 36;
      var s = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: s };
    }

    function toScreen(p, v, w, h) {
      return { x: w / 2 + (p.x - v.cx) * v.s, y: h / 2 - (p.y - v.cy) * v.s };
    }
    function toWorld(sx, sy, v, w, h) {
      return { x: v.cx + (sx - w / 2) / v.s, y: v.cy - (sy - h / 2) / v.s };
    }

    function draw() {
      var sz = size(), w = sz.w, h = sz.h;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(0, 0, w, h);
      var G = build();
      var v = computeView(G, w, h);
      view.c = v;

      function stroke(o) {
        ctx.strokeStyle = o.color || '#2c3e50';
        ctx.lineWidth = o.width || 2;
        ctx.setLineDash(o.dash ? [6, 5] : []);
      }
      function textFont(px, weight) { ctx.font = (weight || 600) + ' ' + px + 'px "Segoe UI", Arial, sans-serif'; }

      // сетка при наличии
      if (model.grid) {
        var step = model.gridStep || 1;
        ctx.save(); ctx.strokeStyle = '#e7e2d8'; ctx.lineWidth = 1;
        var gx0 = Math.floor((v.cx - w / 2 / v.s) / step) * step, gx1 = v.cx + w / 2 / v.s;
        var gy0 = Math.floor((v.cy - h / 2 / v.s) / step) * step, gy1 = v.cy + h / 2 / v.s;
        for (var gx = gx0; gx <= gx1; gx += step) {
          var p1 = toScreen({ x: gx, y: gy0 }, v, w, h), p2 = toScreen({ x: gx, y: gy1 }, v, w, h);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
        for (var gy = gy0; gy <= gy1; gy += step) {
          var q1 = toScreen({ x: gx0, y: gy }, v, w, h), q2 = toScreen({ x: gx1, y: gy }, v, w, h);
          ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
        }
        // оси
        ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 1.2;
        var o = toScreen({ x: 0, y: 0 }, v, w, h);
        var ax = toScreen({ x: gx1, y: 0 }, v, w, h), ay = toScreen({ x: 0, y: gy1 }, v, w, h);
        var bx = toScreen({ x: gx0, y: 0 }, v, w, h), by = toScreen({ x: 0, y: gy0 }, v, w, h);
        ctx.beginPath(); ctx.moveTo(bx.x, o.y); ctx.lineTo(ax.x, o.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(o.x, by.y); ctx.lineTo(o.x, ay.y); ctx.stroke();
        ctx.restore();
      }

      // примитивы
      for (var i = 0; i < G.prims.length; i++) {
        var pr = G.prims[i], o2 = pr.o || {};
        ctx.save();
        if (pr.t === 'poly') {
          ctx.beginPath();
          for (var k = 0; k < pr.pts.length; k++) {
            var sp = toScreen(pr.pts[k], v, w, h);
            if (k === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
          }
          ctx.closePath();
          if (o2.fill) {
            var rgb = hexToRgb(o2.fillColor || o2.color || '#1f6feb');
            ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + o2.fill + ')';
            ctx.fill();
          }
          if (o2.color) { ctx.strokeStyle = o2.color; ctx.lineWidth = o2.width || 1.5; ctx.stroke(); }
          ctx.restore(); continue;
        }
        if (pr.t === 'circle') {
          var c = toScreen(pr.c, v, w, h), rr = pr.r * v.s;
          ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(rr, 0.5), 0, Math.PI * 2);
          if (o2.fill) {
            var rgb2 = hexToRgb(o2.fillColor || o2.color || '#1f6feb');
            ctx.fillStyle = 'rgba(' + rgb2[0] + ',' + rgb2[1] + ',' + rgb2[2] + ',' + o2.fill + ')'; ctx.fill();
          }
          stroke(o2); ctx.stroke(); ctx.restore(); continue;
        }
        if (pr.t === 'arc') {
          var ca = toScreen(pr.c, v, w, h);
          ctx.beginPath(); ctx.arc(ca.x, ca.y, pr.r * v.s, -pr.a2 * Math.PI / 180, -pr.a1 * Math.PI / 180);
          stroke(o2); ctx.stroke(); ctx.restore(); continue;
        }
        if (pr.t === 'dot') {
          var dp = toScreen(pr.p, v, w, h);
          ctx.beginPath(); ctx.arc(dp.x, dp.y, o2.size || 5, 0, Math.PI * 2);
          ctx.fillStyle = o2.color || '#1f2933'; ctx.fill(); ctx.restore(); continue;
        }
        if (pr.t === 'angle') {
          var ba = toScreen(pr.b, v, w, h), sa = toScreen(pr.a, v, w, h), sc = toScreen(pr.c, v, w, h);
          var a1 = Math.atan2(sa.y - ba.y, sa.x - ba.x), a2 = Math.atan2(sc.y - ba.y, sc.x - ba.x);
          ctx.beginPath(); ctx.moveTo(ba.x, ba.y); ctx.arc(ba.x, ba.y, o2.r || 34, a1, a2, (a2 - a1 + 2 * Math.PI) % (2 * Math.PI) > Math.PI);
          ctx.strokeStyle = o2.color || '#c2410c'; ctx.lineWidth = 2; ctx.stroke();
          if (o2.label) {
            var am = (a1 + a2) / 2, lx = ba.x + Math.cos(am) * (o2.r || 34) * 1.35, ly = ba.y + Math.sin(am) * (o2.r || 34) * 1.35;
            textFont(12, 600); ctx.fillStyle = o2.color || '#c2410c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o2.label, lx, ly);
          }
          ctx.restore(); continue;
        }
        if (pr.t === 'right') {
          var bb = toScreen(pr.b, v, w, h), aa = toScreen(pr.a, v, w, h), cc = toScreen(pr.c, v, w, h);
          var ub = norm2(aa.x - bb.x, aa.y - bb.y), vc = norm2(cc.x - bb.x, cc.y - bb.y), len = 11;
          ctx.beginPath();
          ctx.moveTo(bb.x + ub.x * len, bb.y + ub.y * len);
          ctx.lineTo(bb.x + ub.x * len + vc.x * len, bb.y + ub.y * len + vc.y * len);
          ctx.lineTo(bb.x + vc.x * len, bb.y + vc.y * len);
          ctx.strokeStyle = o2.color || '#7b8794'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); continue;
        }
        if (pr.t === 'tick') {
          var tp = toScreen(pr.p, v, w, h);
          ctx.beginPath(); ctx.arc(tp.x, tp.y, 4, 0, Math.PI * 2); ctx.fillStyle = o2.color || '#c2410c'; ctx.fill(); ctx.restore(); continue;
        }
        // линии/отрезки/лучи
        var A = toScreen(pr.a, v, w, h), B = toScreen(pr.b, v, w, h);
        var dx = B.x - A.x, dy = B.y - A.y, len2 = Math.hypot(dx, dy) || 1;
        var ux = dx / len2, uy = dy / len2, ext = 2000;
        ctx.beginPath();
        if (pr.t === 'line') { ctx.moveTo(A.x - ux * ext, A.y - uy * ext); ctx.lineTo(B.x + ux * ext, B.y + uy * ext); }
        else if (pr.t === 'ray') { ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + ux * ext, A.y + uy * ext); }
        else { ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); }
        stroke(o2); ctx.stroke(); ctx.restore();
      }

      // точки
      for (var j = 0; j < G.pts.length; j++) {
        var pt = G.pts[j], s = toScreen(pt, v, w, h);
        var rr2 = (drag && drag.name === pt.name) ? (pt.size + 2) : pt.size;
        ctx.beginPath(); ctx.arc(s.x, s.y, rr2, 0, Math.PI * 2);
        ctx.fillStyle = pt.color; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        if (!pt.hideLabel && pt.name) {
          textFont(14, 700);
          ctx.fillStyle = pt.color === '#1f2933' ? '#1f2933' : pt.color;
          ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          var lx2 = s.x + 7, ly2 = s.y - 7;
          // сдвиг если близко к другой точке
          ctx.fillText(pt.name, lx2, ly2);
        }
      }

      // подписи
      for (var m = 0; m < G.labels.length; m++) {
        var lb = G.labels[m], ls = toScreen(lb, v, w, h);
        textFont(lb.o.size || 13, lb.o.weight || 600);
        ctx.fillStyle = lb.o.color || '#4a5563';
        ctx.textAlign = lb.o.align || 'center'; ctx.textBaseline = 'middle';
        if (lb.o.bg) {
          var tw = ctx.measureText(lb.text).width + 12;
          ctx.fillStyle = 'rgba(255,255,255,.88)';
          ctx.fillRect(ls.x - tw / 2, ls.y - 11, tw, 22);
          ctx.fillStyle = lb.o.color || '#4a5563';
        }
        ctx.fillText(lb.text, ls.x, ls.y);
      }

      // диагностика
      if (model.checks && model.checks.length && opts.onChecks) {
        var vals = [];
        for (var cI = 0; cI < model.checks.length; cI++) {
          var ck = model.checks[cI];
          try {
            var val = typeof ck.fn === 'function' ? ck.fn(G) : (function () { return eval(ck.expr); }).call(G);
            vals.push({ name: ck.name, val: val });
          } catch (e) { vals.push({ name: ck.name, val: NaN }); }
        }
        opts.onChecks(vals);
      }
    }

    function norm2(x, y) { var l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }

    function pointer(e) {
      var r = canvas.getBoundingClientRect();
      var t = e.touches ? e.touches[0] : e;
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    function pick(e) {
      var pos = pointer(e), r = canvas.getBoundingClientRect(), w = r.width, h = canvas.height / (window.devicePixelRatio || 1);
      if (!view.c) return null;
      var best = null, bd = 22;
      for (var nm in state) {
        var s = toScreen(state[nm], view.c, w, h);
        var d = Math.hypot(s.x - pos.x, s.y - pos.y);
        if (d < bd) { bd = d; best = nm; }
      }
      return best;
    }
    function down(e) {
      var nm = pick(e);
      if (nm) { drag = { name: nm }; e.preventDefault(); }
      try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function move(e) {
      if (!drag) { canvas.style.cursor = pick(e) ? 'grab' : 'default'; return; }
      var pos = pointer(e), r = canvas.getBoundingClientRect(), w = r.width, h = canvas.height / (window.devicePixelRatio || 1);
      var wp = toWorld(pos.x, pos.y, view.c, w, h);
      if (state[drag.name].snap) wp = state[drag.name].snap(wp) || wp;
      state[drag.name].x = wp.x; state[drag.name].y = wp.y;
      canvas.style.cursor = 'grabbing';
      draw(); e.preventDefault();
    }
    function up() { drag = null; canvas.style.cursor = 'default'; }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', function () { if (!drag) canvas.style.cursor = 'default'; });

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { draw(); });
      ro.observe(canvas);
    } else window.addEventListener('resize', draw);
    draw();
    return { redraw: draw };
  }

  /* ---------- 3D ---------- */
  function mount3D(canvas, model, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    var rot = { yaw: model.yaw != null ? model.yaw : 0.6, pitch: model.pitch != null ? model.pitch : 0.45 };
    var drag = null, last = null;
    var W = 0, H = 0;

    function size() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(240, Math.round(r.width)); H = Math.round(W * (model.aspect || 0.62));
      var dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function project(p) {
      var cy = Math.cos(rot.yaw), sy = Math.sin(rot.yaw);
      var cp = Math.cos(rot.pitch), sp = Math.sin(rot.pitch);
      var x1 = p.x * cy - p.y * sy, y1 = p.x * sy + p.y * cy, z1 = p.z || 0;
      // z направлена вверх, y — вглубь
      var up = z1 * cp - y1 * sp, depth = y1 * cp + z1 * sp;
      var scale = model.scale || 62;
      var f = 8 / (8 + depth);   // лёгкая перспектива
      return { x: W / 2 + x1 * scale * f, y: H / 2 + (model.yShift || 16) - up * scale * f * (model.yStretch || 1), z: depth };
    }
    function draw() {
      size();
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(0, 0, W, H);
      var S = { pts: [], edges: [], faces: [], labels: [] };
      var G = {
        P: function (name, x, y, z, o) { o = o || {}; var p = { name: name, x: x, y: y, z: z || 0, color: o.color || '#1f2933', hideLabel: !!o.hideLabel, size: o.size || 4 }; S.pts.push(p); return p; },
        face: function (pts, o) { o = o || {}; S.faces.push({ pts: pts, o: o }); },
        edge: function (a, b, o) { o = o || {}; S.edges.push({ a: a, b: b, o: o }); },
        label: function (p, text, o) { o = o || {}; S.labels.push({ p: p, text: text, o: o }); },
        seg3: function (a, b, o) { G.edge(a, b, o); }
      };
      model.build(G);

      // проекции и сортировка граней по глубине (рисуем дальние раньше)
      var proj = new Map();
      S.pts.forEach(function (p) { proj.set(p, project(p)); });
      S.faces.forEach(function (f) {
        var zs = f.pts.map(function (p) { return project(p).z; });
        f._z = zs.reduce(function (a, b) { return a + b; }, 0) / zs.length;
      });
      S.faces.slice().sort(function (a, b) { return b._z - a._z; }).forEach(function (f) {
        var o = f.o;
        ctx.beginPath();
        f.pts.forEach(function (p, i) { var q = project(p); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
        ctx.closePath();
        if (o.fill != null) {
          var rgb = hexToRgb(o.color || '#1f6feb');
          ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + o.fill + ')';
          ctx.fill();
        }
        if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.width || 1.4; ctx.stroke(); }
      });
      // рёбра: скрытые — пунктиром, если задано hide
      S.edges.slice().sort(function (a, b) { return (project(b.a).z + project(b.b).z) - (project(a.a).z + project(a.b).z); }).forEach(function (e) {
        var a = project(e.a), b = project(e.b), o = e.o;
        ctx.save();
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = o.color || '#2c3e50'; ctx.lineWidth = o.width || 1.8;
        if (o.dash) ctx.setLineDash(o.dash === true ? [6, 5] : o.dash);
        ctx.stroke(); ctx.restore();
      });
      S.pts.forEach(function (p) {
        var q = project(p);
        ctx.beginPath(); ctx.arc(q.x, q.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke();
        if (!p.hideLabel && p.name) {
          ctx.font = '700 14px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = p.color;
          ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(p.name, q.x + 7, q.y - 6);
        }
      });
      S.labels.forEach(function (l) {
        var q = project(l.p);
        ctx.font = (l.o.weight || 600) + ' ' + (l.o.size || 13) + 'px "Segoe UI",Arial,sans-serif';
        ctx.fillStyle = l.o.color || '#4a5563'; ctx.textAlign = l.o.align || 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(l.text, q.x + (l.o.dx || 0), q.y + (l.o.dy || 0));
      });
      // подсказка вращения
      if (!model.noHint) {
        ctx.font = '12px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#9aa3ad'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText('потяни мышью — поворот 3D', W - 12, H - 8);
      }
    }
    function pt(e) { var r = canvas.getBoundingClientRect(); var t = e.touches ? e.touches[0] : e; return { x: t.clientX - r.left, y: t.clientY - r.top }; }
    canvas.addEventListener('pointerdown', function (e) { drag = true; last = pt(e); try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var p = pt(e), dx = p.x - last.x, dy = p.y - last.y;
      rot.yaw += dx * 0.012; rot.pitch = Math.max(-1.45, Math.min(1.45, rot.pitch + dy * 0.012));
      last = p; draw(); e.preventDefault();
    });
    function up() { drag = null; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { draw(); }); ro.observe(canvas); } else window.addEventListener('resize', draw);
    draw();
    return { redraw: draw };
  }

  window.Geo = {
    mount: function (canvas, model, opts) {
      if (model.kind === '3d') return mount3D(canvas, model, opts);
      return mount2D(canvas, model, opts);
    },
    helpers: { dist: dist, mid: mid, perpFoot: perpFoot, lineIntersect: lineIntersect, circleLine: circleLine, circumcenter: circumcenter, angleDeg: angleDeg, rot: rot }
  };
})();
