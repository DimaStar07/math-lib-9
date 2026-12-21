/* ============================================================
   Живые модели: 2D (перетаскивание точек) и 3D (вращение).
   build(G) получает API движка и добавляет точки/прямые/линии.
   checks — числовые инварианты, которые должны быть ≈ 0.
   ============================================================ */
window.MODELS = [];
(function () {
  var H = function () { return window.Geo.helpers; };

  function onCircle(p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * 2.5, y: p.y / l * 2.5 }; }

  /* ---------- 2D ---------- */
  window.MODELS.push({
    id: 'inscribed-angle', kind: '2d', title: 'Вписанный угол и центральный', aspect: 0.6,
    hint: 'Точки A, B, C и M можно двигать. Вписанный угол ∠ABC всегда в 2 раза меньше центрального ∠AOC.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0), A = G.P('A', -2.298, 1.928, { drag: 1, snap: onCircle }), C = G.P('C', 2.298, 1.928, { drag: 1, snap: onCircle }), B = G.P('B', -1.928, -2.298, { drag: 1, snap: onCircle });
      G.circle(O, h.dist(O, A), { color: '#1f6feb', width: 2 });
      G.seg(A, B, { color: '#2c3e50' }); G.seg(C, B, { color: '#2c3e50' });
      G.seg(A, O, { color: '#c2410c', dash: 1 }); G.seg(C, O, { color: '#c2410c', dash: 1 });
      G.angle(A, B, C, { color: '#1f2933', r: 26, label: 'β' });
      G.angle(A, O, C, { color: '#c2410c', r: 24, label: '2β' });
      G.note({ x: 0, y: -3.2 }, '∠ABC = ½ ∠AOC', { bg: 1, size: 14 });
      return G;
    },
    checks: [
      { name: '∠AOC − 2∠ABC', fn: function (G) { var h = H(); return h.angleDeg(G.P('A'), G.P('O'), G.P('C')) - 2 * h.angleDeg(G.P('A'), G.P('B'), G.P('C')); } }
    ]
  });

  window.MODELS.push({
    id: 'tangent-chord', kind: '2d', title: 'Угол между касательной и хордой', aspect: 0.58,
    hint: 'Касательная в точке A и хорда AB. Угол между ними равен вписанному углу, опирающемуся на дугу AB.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0, { hideLabel: 1 }), A = G.P('A', 0, -2, { drag: 1, snap: function (p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * 2, y: p.y / l * 2 }; } }), B = G.P('B', 2 * Math.cos(0.35), 2 * Math.sin(0.35), { drag: 1, snap: function (p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * 2, y: p.y / l * 2 }; } }), C = G.P('C', 2 * Math.cos(1.92), 2 * Math.sin(1.92), { drag: 1, snap: function (p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * 2, y: p.y / l * 2 }; } });
      var r = h.dist(O, A);
      var t1 = { x: A.x - (A.y - O.y), y: A.y + (A.x - O.x) };
      var t2 = { x: A.x + (A.y - O.y), y: A.y - (A.x - O.x) };
      G.circle(O, r, { color: '#1f6feb', width: 2 });
      G.line(t1, t2, { color: '#c2410c', width: 2 });
      G.seg(A, B, { color: '#2c3e50', width: 2 });
      G.seg(A, C, { color: '#2c3e50' }); G.seg(B, C, { color: '#2c3e50' });
      // нормаль OA
      var n = { x: O.x - A.x, y: O.y - A.y }, nl = Math.hypot(n.x, n.y);
      var pt = { x: A.x + n.x / nl * r + t1.x - A.x, y: A.y + n.y / nl * r + (t1.y - A.y) + 0 }; // not used
      G.angle(t1, A, B, { color: '#c2410c', r: 30 });
      G.angle(A, C, B, { color: '#1a7f5a', r: 28 });
      G.note({ x: 0, y: -3.0 }, 'угол «касательная–хорда» = вписанный ∠ACB', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '∠(кас, AB) − ∠ACB', fn: function (G) {
        var h = H(), O = G.P('O'), A = G.P('A'), B = G.P('B'), C = G.P('C');
        var t1 = { x: A.x - (A.y - O.y), y: A.y + (A.x - O.x) };
        // угол между прямой касательной и AB = min угла
        var a1 = h.angleDeg(t1, A, B); if (a1 > 90) a1 = 180 - a1;
        var a2 = h.angleDeg(A, C, B);
        return Math.abs(a1 - a2);
      } }
    ]
  });

  window.MODELS.push({
    id: 'rotate-60', kind: '2d', title: 'Поворот на 60° и равносторонний треугольник', aspect: 0.62,
    hint: 'Треугольник ABC вращается вокруг A на 60°. Образ B′; треугольник ABB′ всегда равносторонний.',
    build: function (G) {
      var h = G.helpers;
      var A = G.P('A', 0, 0), B = G.P('B', 2.6, 0.4, { drag: 1 }), C = G.P('C', 1.1, 1.9, { drag: 1 });
      var B1 = G.D({ x: h.rot(B, 60, A).x, y: h.rot(B, 60, A).y, name: "B'" });
      var C1 = G.D({ x: h.rot(C, 60, A).x, y: h.rot(C, 60, A).y, name: "C'" });
      G.poly([A, B, C], { fill: 0.10, fillColor: '#1f6feb', color: '#1f6feb', width: 2 });
      G.poly([A, B1, C1], { fill: 0.10, fillColor: '#c2410c', color: '#c2410c', width: 2 });
      G.seg(A, B, { color: '#2c3e50', width: 2 });
      G.seg(A, B1, { color: '#c2410c', width: 2 });
      G.seg(B, B1, { color: '#1a7f5a', width: 2 });
      G.angle(B, A, B1, { color: '#1a7f5a', r: 26, label: '60°' });
      G.note({ x: 0, y: -1.5 }, 'AB = AB′ = BB′ — равносторонний △ABB′', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '|AB − AB′|', fn: function (G) { var h = H(), A = G.P('A'), B = G.P('B'); return Math.abs(h.dist(A, B) - h.dist(A, h.rot(B, 60, A))); } },
      { name: '|AB − BB′|', fn: function (G) { var h = H(), A = G.P('A'), B = G.P('B'); return Math.abs(h.dist(A, B) - h.dist(B, h.rot(B, 60, A))); } }
    ]
  });

  window.MODELS.push({
    id: 'central-symmetry', kind: '2d', title: 'Центральная симметрия: точка O — середина', aspect: 0.6,
    hint: 'A и B симметричны относительно O, значит O — середина AB. Двигай A и B — середина остаётся точкой O.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0, { drag: 1, color: '#c2410c' }), A = G.P('A', -2.2, 1.0, { drag: 1 }), B = G.D({ x: 2 * O.x - A.x, y: 2 * O.y - A.y, name: 'B', hideLabel: 0 });
      G.seg(A, B, { color: '#1f6feb', width: 2.5 });
      G.seg(O, A, { color: '#7b8794', dash: 1 });
      G.seg(O, B, { color: '#7b8794', dash: 1 });
      G.label(O, 'O', { color: '#c2410c', size: 15 });
      G.note({ x: 0, y: -2.2 }, 'OA = OB, O — середина AB', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '|OA − OB|', fn: function (G) { var h = H(), O = G.P('O'), A = G.P('A'), B = G.P('B'); return Math.abs(h.dist(O, A) - h.dist(O, B)); } },
      { name: 'A, O, B на одной прямой', fn: function (G) { var h = H(), O = G.P('O'), A = G.P('A'), B = G.P('B'); return h.angleDeg(A, O, B) - 180; } }
    ]
  });

  window.MODELS.push({
    id: 'midline', kind: '2d', title: 'Средняя линия треугольника', aspect: 0.6,
    hint: 'M и N — середины сторон AB и AC. MN параллельна BC и в 2 раза короче. Двигай вершины.',
    build: function (G) {
      var h = G.helpers;
      var A = G.P('A', 0, 2, { drag: 1 }), B = G.P('B', -2.8, -1.4, { drag: 1 }), C = G.P('C', 2.6, -1.4, { drag: 1 });
      var M = G.D({ x: h.mid(A, B).x, y: h.mid(A, B).y, name: 'M' }), N = G.D({ x: h.mid(A, C).x, y: h.mid(A, C).y, name: 'N' });
      G.poly([A, B, C], { fill: 0.07, fillColor: '#1f6feb', color: '#2c3e50', width: 1.8 });
      G.seg(M, N, { color: '#c2410c', width: 2.5 });
      G.right(M, B, C, {});
      G.note({ x: 0, y: -2.6 }, 'MN ∥ BC и MN = ½ BC', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '|BC − 2·MN|', fn: function (G) { var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C'); return Math.abs(h.dist(B, C) - 2 * h.dist(h.mid(A, B), h.mid(A, C))); } }
    ]
  });

  window.MODELS.push({
    id: 'thales', kind: '2d', title: 'Теорема Фалеса / подобие', aspect: 0.6,
    hint: 'Прямая, параллельная основанию BC, отсекает подобный треугольник. Двигай точки — отношения сохраняются.',
    build: function (G) {
      var h = G.helpers;
      var A = G.P('A', 0, 2.2, { drag: 1 }), B = G.P('B', -2.6, -1.4, { drag: 1 }), C = G.P('C', 2.8, -1.4, { drag: 1 });
      var k = 0.6;
      var P = G.D({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, name: 'P' });
      var Q = G.D({ x: A.x + (C.x - A.x) * k, y: A.y + (C.y - A.y) * k, name: 'Q' });
      G.poly([A, B, C], { fill: 0.06, fillColor: '#1f6feb', color: '#2c3e50', width: 1.8 });
      G.poly([A, P, Q], { fill: 0.18, fillColor: '#c2410c', color: '#c2410c', width: 2 });
      G.note({ x: 0, y: -2.6 }, '△APQ ~ △ABC, коэффициент подобия = AP/AB', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '|AP/AB − AQ/AC|', fn: function (G) { var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C'); var P = { x: A.x + (B.x - A.x) * 0.6, y: A.y + (B.y - A.y) * 0.6 }, Q = { x: A.x + (C.x - A.x) * 0.6, y: A.y + (C.y - A.y) * 0.6 }; return Math.abs(h.dist(A, P) / h.dist(A, B) - h.dist(A, Q) / h.dist(A, C)); } }
    ]
  });

  window.MODELS.push({
    id: 'pythagoras', kind: '2d', title: 'Теорема Пифагора (квадраты на сторонах)', aspect: 0.72,
    hint: 'Прямоугольный треугольник с катетами a, b и гипотенузой c. Площадь квадрата на c равна сумме площадей квадратов на a и b.',
    build: function (G) {
      var h = G.helpers;
      var A = G.P('A', 0, 0), B = G.P('B', 3.2, 0), C = G.P('C', 0, 2.4, { drag: 1, snap: function (p) { var y = Math.max(0.7, Math.min(4.2, p.y)); return { x: 0, y: y }; } });
      // катет по x фиксирован, C скользит по вертикали — угол A всегда 90°
      var bb = { x: 3.2, y: 0 };
      var a = h.dist(A, C), b = h.dist(A, bb), c = h.dist(bb, C);
      var ac = { x: -C.y / a, y: C.x / a };  // перпендикуляр к AC наружу
      // квадрат на AC (наружу влево)
      var C2 = { x: C.x - (C.y - A.y), y: C.y + (C.x - A.x) };
      var A2 = { x: A.x - (C.y - A.y), y: A.y + (C.x - A.x) };
      G.poly([A, C, C2, A2], { fill: 0.16, fillColor: '#1f6feb', color: '#1f6feb', width: 1.8 });
      // квадрат на AB вниз
      var B2 = { x: bb.x, y: bb.y - b }, A3 = { x: A.x, y: A.y - b };
      G.poly([A, bb, B2, A3], { fill: 0.16, fillColor: '#1a7f5a', color: '#1a7f5a', width: 1.8 });
      // квадрат на BC наружу (перенос на вектор, перпендикулярный BC)
      var vx = C.x - bb.x, vy = C.y - bb.y;
      var n = { x: vy, y: -vx };
      var C3 = { x: C.x + n.x, y: C.y + n.y }, B3 = { x: bb.x + n.x, y: bb.y + n.y };
      G.poly([bb, C, C3, B3], { fill: 0.16, fillColor: '#c2410c', color: '#c2410c', width: 1.8 });
      G.poly([A, bb, C], { fill: 0.09, fillColor: '#1f2933', color: '#1f2933', width: 2.2 });
      G.right(A, bb, C, {});
      G.label({ x: (A.x + C.x) / 2 - 0.9, y: (A.y + C.y) / 2, }, 'b', { color: '#1f6feb', size: 15 });
      G.label({ x: (A.x + bb.x) / 2, y: -0.35 }, 'a', { color: '#1a7f5a', size: 15 });
      G.label({ x: (bb.x + C.x) / 2 + 0.35, y: (bb.y + C.y) / 2 + 0.35 }, 'c', { color: '#c2410c', size: 15 });
      G.note({ x: -0.3, y: 2.35 }, 'b² + a² = c²', { bg: 1, size: 14 });
      return G;
    },
    checks: [
      { name: 'b² + a² − c²', fn: function (G) { var h = H(), A = G.P('A'), C = G.P('C'); var B = { x: 3.2, y: 0 }; var a = h.dist(A, C), b = h.dist(A, B), c = h.dist(B, C); return a * a + b * b - c * c; } }
    ]
  });

  /* ---------- 3D ---------- */
  window.MODELS.push({
    id: 'cube', kind: '3d', title: 'Куб и его диагонали', scale: 130, aspect: 0.68,
    hint: 'Вращай куб мышью. Пространственная диагональ d = a√3, объём V = a³, площадь поверхности S = 6a².',
    build: function (G) {
      var a = 1.5, s = a / 2;
      var v = {};
      var names = { 'A1': [-s, -s, -s], 'B1': [s, -s, -s], 'C1': [s, s, -s], 'D1': [-s, s, -s], 'A': [-s, -s, s], 'B': [s, -s, s], 'C': [s, s, s], 'D': [-s, s, s] };
      for (var k in names) v[k] = G.P(k, names[k][0], names[k][1], names[k][2], { size: 3.5 });
      // грани
      G.face([v.A, v.B, v.C, v.D], { fill: 0.14, color: '#1f6feb', stroke: '#1f6feb', width: 1.6 });
      G.face([v.A1, v.B1, v.C1, v.D1], { fill: 0.10, color: '#1f6feb', stroke: '#1f6feb', width: 1.6 });
      G.face([v.A, v.B, v.B1, v.A1], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([v.D, v.C, v.C1, v.D1], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([v.A, v.D, v.D1, v.A1], { fill: 0.10, color: '#c2410c', stroke: '#c2410c', width: 1.6 });
      G.face([v.B, v.C, v.C1, v.B1], { fill: 0.10, color: '#c2410c', stroke: '#c2410c', width: 1.6 });
      // пространственная диагональ A1C и диагональ основания AC
      G.edge(v.A1, v.C, { color: '#c2410c', width: 3, dash: true });
      G.edge(v.A, v.C, { color: '#1f2933', width: 2 });
      G.edge(v.A1, v.A, { color: '#1f2933', width: 2.4 });
      G.label({ x: -0.1, y: -s, z: s + 0.28 }, 'a', { color: '#c2410c', size: 13 });
      return G;
    }
  });

  window.MODELS.push({
    id: 'pyramid', kind: '3d', title: 'Правильная пирамида: объём V = ⅓ Sосн·h', scale: 105, aspect: 0.68,
    hint: 'Вращай мышью. Высота падает в центр основания. Объём любой пирамиды — треть произведения площади основания на высоту.',
    build: function (G) {
      var s = 1.2, h = 2.0;
      var A = G.P('A', -s, -s, 0, { size: 3.5 }), B = G.P('B', s, -s, 0, { size: 3.5 }), C = G.P('C', s, s, 0, { size: 3.5 }), D = G.P('D', -s, s, 0, { size: 3.5 });
      var S = G.P('S', 0, 0, h, { size: 4, color: '#c2410c' });
      var O = G.P('O', 0, 0, 0, { size: 3, color: '#7b8794' });
      G.face([A, B, C, D], { fill: 0.12, color: '#1f6feb', stroke: '#1f6feb', width: 1.6 });
      G.face([S, A, B], { fill: 0.14, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([S, B, C], { fill: 0.14, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([S, C, D], { fill: 0.14, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([S, D, A], { fill: 0.14, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.edge(S, O, { color: '#c2410c', width: 2.6, dash: true });
      G.edge(S, A, { color: '#2c3e50', width: 2 });
      G.edge(S, B, { color: '#2c3e50', width: 2 });
      G.edge(S, C, { color: '#2c3e50', width: 2 });
      G.edge(S, D, { color: '#2c3e50', width: 2 });
      G.edge(O, A, { color: '#7b8794', width: 1.4, dash: true });
      G.label({ x: 0.16, y: 0, z: h / 2 }, 'h', { color: '#c2410c', size: 13, dx: 12 });
      return G;
    }
  });

  window.MODELS.push({
    id: 'prism', kind: '3d', title: 'Треугольная призма и сечение', scale: 80, aspect: 0.68,
    hint: 'Вращай мышью. Объём призмы V = Sосн · h. Сечение, параллельное основанию, — равный ему треугольник.',
    build: function (G) {
      var h = 2.0, b = 1.5, l = 1.35;
      var A = G.P('A', -b, -l, 0, { size: 3.5 }), B = G.P('B', b, -l, 0, { size: 3.5 }), C = G.P('C', 0, l, 0, { size: 3.5 });
      var A1 = G.P('A1', -b, -l, h, { size: 3.5 }), B1 = G.P('B1', b, -l, h, { size: 3.5 }), C1 = G.P('C1', 0, l, h, { size: 3.5 });
      G.face([A, B, C], { fill: 0.12, color: '#1f6feb', stroke: '#1f6feb', width: 1.6 });
      G.face([A1, B1, C1], { fill: 0.10, color: '#1f6feb', stroke: '#1f6feb', width: 1.6 });
      G.face([A, B, B1, A1], { fill: 0.12, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.6 });
      G.face([B, C, C1, B1], { fill: 0.12, color: '#c2410c', stroke: '#c2410c', width: 1.6 });
      G.face([C, A, A1, C1], { fill: 0.12, color: '#8e44ad', stroke: '#8e44ad', width: 1.6 });
      [[A, A1], [B, B1], [C, C1], [A, B], [B, C], [C, A], [A1, B1], [B1, C1], [C1, A1]].forEach(function (e) { G.edge(e[0], e[1], { color: '#2c3e50', width: 1.8 }); });
      // высота
      var O = { x: 0, y: 0, z: 0 };
      G.label({ x: 0, y: 0, z: h / 2 }, 'h', { color: '#c2410c', size: 13 });
      return G;
    }
  });

  window.MODELS.push({
    id: 'tetra', kind: '3d', title: 'Тетраэдр: V = (1/6)|(a,b,c)|', scale: 115, aspect: 0.68,
    hint: 'Правильный тетраэдр. Все 4 грани — равносторонние треугольники. Объём правильного тетраэдра с ребром a: a³√2 / 12.',
    build: function (G) {
      var s = 1.3, hh = s * Math.sqrt(2 / 3) * 1.25;
      var A = G.P('A', -s, -s * 0.6, 0, { size: 4 }), B = G.P('B', s, -s * 0.6, 0, { size: 4 }), C = G.P('C', 0, s * 1.2, 0, { size: 4 }), D = G.P('D', 0, 0, hh, { size: 4, color: '#c2410c' });
      G.face([A, B, C], { fill: 0.12, color: '#1f6feb', stroke: '#1f6feb', width: 1.7 });
      G.face([D, A, B], { fill: 0.14, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.7 });
      G.face([D, B, C], { fill: 0.14, color: '#c2410c', stroke: '#c2410c', width: 1.7 });
      G.face([D, C, A], { fill: 0.14, color: '#8e44ad', stroke: '#8e44ad', width: 1.7 });
      [[A, B], [B, C], [C, A], [D, A], [D, B], [D, C]].forEach(function (e) { G.edge(e[0], e[1], { color: '#2c3e50', width: 2 }); });
      return G;
    }
  });

  window.MODELS.push({
    id: 'cylinder', kind: '3d', title: 'Цилиндр: V = πR²h', scale: 100, aspect: 0.68,
    hint: 'Вращай мышью. Основания — круги радиуса R, высота h. Боковая поверхность при развёртке — прямоугольник 2πR × h.',
    build: function (G) {
      var R = 1.1, h = 2.0, N = 36, bot = [], top = [];
      for (var i = 0; i < N; i++) {
        var a = i / N * Math.PI * 2;
        bot.push(G.P('', R * Math.cos(a), R * Math.sin(a), 0, { hideLabel: 1, size: 0.01 }));
        top.push(G.P('', R * Math.cos(a), R * Math.sin(a), h, { hideLabel: 1, size: 0.01 }));
      }
      G.face(bot.slice(), { fill: 0.16, color: '#1f6feb', stroke: '#1f6feb', width: 1.2 });
      G.face(top.slice(), { fill: 0.12, color: '#1f6feb', stroke: '#1f6feb', width: 1.2 });
      for (var j = 0; j < N; j++) {
        var k = (j + 1) % N;
        G.face([bot[j], bot[k], top[k], top[j]], { fill: 0.10, color: '#1a7f5a', stroke: null });
        G.edge(bot[j], bot[k], { color: '#1f6feb', width: 1.4 });
        G.edge(top[j], top[k], { color: '#1f6feb', width: 1.4 });
      }
      G.edge(G.P('O', 0, 0, 0, { size: 3 }), G.P('', R, 0, 0, { hideLabel: 1, size: 3 }), { color: '#c2410c', width: 2 });
      G.label({ x: R / 2, y: 0, z: -0.16 }, 'R', { color: '#c2410c', size: 13 });
      G.label({ x: -R - 0.25, y: 0, z: h / 2 }, 'h', { color: '#1f6feb', size: 13 });
      return G;
    }
  });

  window.MODELS.push({
    id: 'pythagoras3d', kind: '3d', title: 'Пространственная теорема Пифагора', scale: 100, aspect: 0.68,
    hint: 'В прямоугольном параллелепипеде d² = a² + b² + c². Вращай мышью — диагональ всегда соединяет противоположные вершины.',
    build: function (G) {
      var a = 2.0, b = 1.4, c = 1.1, x = a / 2, y = b / 2, z = c / 2;
      var A = G.P('A', -x, -y, -z, { size: 3 }), B = G.P('B', x, -y, -z, { size: 3 }), C = G.P('C', x, y, -z, { size: 3 }), D = G.P('D', -x, y, -z, { size: 3 });
      var A1 = G.P('A1', -x, -y, z, { size: 3 }), B1 = G.P('B1', x, -y, z, { size: 3 }), C1 = G.P('C1', x, y, z, { size: 3 }), D1 = G.P('D1', -x, y, z, { size: 3 });
      G.face([A, B, C, D], { fill: 0.10, color: '#1f6feb', stroke: '#1f6feb', width: 1.5 });
      G.face([A1, B1, C1, D1], { fill: 0.10, color: '#1f6feb', stroke: '#1f6feb', width: 1.5 });
      G.face([A, B, B1, A1], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.5 });
      G.face([D, C, C1, D1], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.5 });
      G.face([A, D, D1, A1], { fill: 0.10, color: '#c2410c', stroke: '#c2410c', width: 1.5 });
      G.face([B, C, C1, B1], { fill: 0.10, color: '#c2410c', stroke: '#c2410c', width: 1.5 });
      [[A, B], [B, C], [C, D], [D, A], [A1, B1], [B1, C1], [C1, D1], [D1, A1], [A, A1], [B, B1], [C, C1], [D, D1]].forEach(function (e) { G.edge(e[0], e[1], { color: '#2c3e50', width: 1.6 }); });
      G.edge(A, C1, { color: '#c2410c', width: 3, dash: true });
      G.edge(A, C, { color: '#7b8794', width: 1.6, dash: true });
      return G;
    }
  });

  /* ---------- 2D: «два велосипедиста» и теоремы о кругах ---------- */
  function circInter(c1, r1, c2, r2) {
    var dx = c2.x - c1.x, dy = c2.y - c1.y, d = Math.hypot(dx, dy);
    if (d < 1e-9) return [null, null];
    var a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    var h2 = r1 * r1 - a * a; if (h2 < 0) h2 = 0;
    var h = Math.sqrt(h2);
    var mx = c1.x + a * dx / d, my = c1.y + a * dy / d;
    return [{ x: mx + h * (-dy / d), y: my + h * (dx / d) }, { x: mx - h * (-dy / d), y: my - h * (dx / d) }];
  }
  function lineCircle2(p, q, c, r) {
    var dx = q.x - p.x, dy = q.y - p.y, fx = p.x - c.x, fy = p.y - c.y;
    var A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - r * r;
    var D = B * B - 4 * A * C; if (D < 0) D = 0;
    var sq = Math.sqrt(D);
    return [{ x: p.x + (-B - sq) / (2 * A) * dx, y: p.y + (-B - sq) / (2 * A) * dy }, { x: p.x + (-B + sq) / (2 * A) * dx, y: p.y + (-B + sq) / (2 * A) * dy }];
  }

  window.MODELS.push({
    id: 'bicycle', kind: '2d', title: 'Два велосипедиста: VP₁ = VP₂', aspect: 0.66,
    hint: 'Две окружности пересекаются в A и B. Точка V = O₁ + O₂ − A (четвёртая вершина параллелограмма O₁AO₂V). Двигай A и центры O₁, O₂ и точку T (направление прямой через A): для любых P₁ и P₂ на окружностях всегда VP₁ = VP₂.',
    build: function (G) {
      var h = G.helpers;
      var A = G.P('A', -0.6, 1.7, { drag: 1 }), O1 = G.P('O₁', -2.1, -1.0, { drag: 1 }), O2 = G.P('O₂', 2.2, -0.7, { drag: 1 });
      // B — вторая точка пересечения окружностей (центры O1,O2 и радиусы O1A, O2A)
      var r1 = h.dist(O1, A), r2 = h.dist(O2, A);
      var ints = circInter(O1, r1, O2, r2);
      var B = { x: ints[0].x, y: ints[0].y, name: 'B' };
      if (h.dist(B, A) < 0.05) B = ints[1];
      // выбираем ту из двух, что ниже (отличается от A)
      var Bp = (h.dist(ints[0], A) > h.dist(ints[1], A)) ? ints[0] : ints[1];
      var Bpt = G.D({ x: Bp.x, y: Bp.y, name: 'B' });
      var T = G.P('T', 4.1, 2.5, { drag: 1 });
      var V = G.D({ x: O1.x + O2.x - A.x, y: O1.y + O2.y - A.y, name: 'V', color: '#c2410c' });
      G.circle(O1, r1, { color: '#1f6feb', width: 2 });
      G.circle(O2, r2, { color: '#8e44ad', width: 2 });
      // прямая AT, пересечения с окружностями: вторая точка (не A)
      var q1 = lineCircle2(A, T, O1, r1), q2 = lineCircle2(A, T, O2, r2);
      var P1 = (h.dist(q1[0], A) > h.dist(q1[1], A)) ? q1[0] : q1[1];
      var P2 = (h.dist(q2[0], A) > h.dist(q2[1], A)) ? q2[0] : q2[1];
      var P1pt = G.D({ x: P1.x, y: P1.y, name: 'P₁', color: '#1f6feb' });
      var P2pt = G.D({ x: P2.x, y: P2.y, name: 'P₂', color: '#8e44ad' });
      G.line(A, T, { color: '#7b8794', dash: 1 });
      G.seg(V, P1pt, { color: '#c2410c', width: 2.5 });
      G.seg(V, P2pt, { color: '#1a7f5a', width: 2.5 });
      G.seg(A, O1, { color: '#bdc3c7' }); G.seg(A, O2, { color: '#bdc3c7' });
      G.seg(A, Bpt, { color: '#7b8794', dash: 1 });
      G.note({ x: 0, y: -3.55 }, 'VP₁ = VP₂ при любом положении T', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: '|VP₁ − VP₂|', fn: function (G) {
        var h = H(), A = G.P('A'), O1 = G.P('O₁'), O2 = G.P('O₂'), T = G.P('T');
        var r1 = h.dist(O1, A), r2 = h.dist(O2, A);
        var q1 = lineCircle2(A, T, O1, r1), q2 = lineCircle2(A, T, O2, r2);
        var P1 = (h.dist(q1[0], A) > h.dist(q1[1], A)) ? q1[0] : q1[1];
        var P2 = (h.dist(q2[0], A) > h.dist(q2[1], A)) ? q2[0] : q2[1];
        var V = { x: O1.x + O2.x - A.x, y: O1.y + O2.y - A.y };
        return Math.abs(h.dist(V, P1) - h.dist(V, P2));
      } }
    ]
  });

  window.MODELS.push({
    id: 'butterfly', kind: '2d', title: 'Теорема о бабочке: MK = ML', aspect: 0.62,
    hint: 'M — середина хорды AB. Через M провели хорды PQ и RS. Прямые QS и RP пересекают AB в K и L. Двигай P, R (и A, B) — всегда MK = ML.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0, { hideLabel: 1 });
      var A = G.P('A', -2.7712, -1.6, { drag: 1, snap: onCircle3 }), B = G.P('B', 2.7712, -1.6, { drag: 1, snap: onCircle3 });
      var P = G.P('P', -2.771281, 1.599999, { drag: 1, snap: onCircle3 }), R = G.P('R', 2.451342, -2.056920, { drag: 1, snap: onCircle3 });
      var Rr = Math.hypot(A.x, A.y);
      var M = G.D({ x: h.mid(A, B).x, y: h.mid(A, B).y, name: 'M', color: '#c2410c' });
      // Q — вторая точка прямой MP на окружности; S — второй конец прямой MR
      function other(p, M, rr) { var q = lineCircle2(p, M, O, rr); return (h.dist(q[0], p) > h.dist(q[1], p)) ? q[0] : q[1]; }
      var Q = other(P, M, Rr), S = other(R, M, Rr);
      // K = QS ∩ AB, L = RP ∩ AB
      var K = h.lineIntersect(Q, S, A, B), L = h.lineIntersect(R, P, A, B);
      G.circle(O, Rr, { color: '#1f6feb', width: 2 });
      G.seg(A, B, { color: '#2c3e50', width: 2.4 });
      G.seg(P, Q, { color: '#bdc3c7', width: 1.4 }); G.seg(R, S, { color: '#bdc3c7', width: 1.4 });
      G.seg(Q, S, { color: '#e67e22', width: 2 }); G.seg(R, P, { color: '#16a085', width: 2 });
      G.seg(M, { x: K.x, y: K.y }, { color: '#c2410c', width: 3 });
      G.seg(M, { x: L.x, y: L.y }, { color: '#1a7f5a', width: 3 });
      G.dot({ x: K.x, y: K.y }, { color: '#c2410c' }); G.dot({ x: L.x, y: L.y }, { color: '#1a7f5a' });
      G.dot({ x: Q.x, y: Q.y }, { color: '#7b8794' }); G.dot({ x: S.x, y: S.y }, { color: '#7b8794' });
      G.label({ x: Q.x, y: Q.y + 0.28 }, 'Q', { color: '#7b8794', size: 13 });
      G.label({ x: S.x, y: S.y + 0.28 }, 'S', { color: '#7b8794', size: 13 });
      G.label({ x: K.x, y: K.y + 0.32 }, 'K', { color: '#c2410c', size: 13 });
      G.label({ x: L.x, y: L.y + 0.32 }, 'L', { color: '#1a7f5a', size: 13 });
      G.note({ x: 0, y: -3.4 }, 'MK = ML', { bg: 1, size: 14 });
      return G;
    },
    checks: [
      { name: '|MK − ML|', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), P = G.P('P'), R = G.P('R');
        var rr = Math.hypot(A.x, A.y), O = { x: 0, y: 0 }, M = h.mid(A, B);
        function other(p, m) { var q = lineCircle2(p, m, O, rr); return (h.dist(q[0], p) > h.dist(q[1], p)) ? q[0] : q[1]; }
        var Q = other(P, M), S = other(R, M);
        var K = h.lineIntersect(Q, S, A, B), L = h.lineIntersect(R, P, A, B);
        return Math.abs(h.dist(M, K) - h.dist(M, L));
      } }
    ]
  });
  function onCircle3(p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * 3.2, y: p.y / l * 3.2 }; }

  window.MODELS.push({
    id: 'secants', kind: '2d', title: 'Секущие из одной точки: PA·PB = PC·PD', aspect: 0.62,
    hint: 'Из точки P вне окружности проведены две секущие. Произведение PA·PB равно PC·PD. Двигай P и направление секущих.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0, { hideLabel: 1 }), A = G.P('A', 3.4, 0, { drag: 1 }), P = G.P('P', 5.2, 0, { drag: 1 });
      var T1 = G.P('T₁', -4.0, 3.0, { drag: 1 }), T2 = G.P('T₂', -1.0, -4.0, { drag: 1 });
      var r = h.dist(O, A);
      function far(q, p) { return (h.dist(q[0], p) > h.dist(q[1], p)) ? q[0] : q[1]; }
      function near(q, p) { return (h.dist(q[0], p) < h.dist(q[1], p)) ? q[0] : q[1]; }
      var q1 = lineCircle2(P, T1, O, r), q2 = lineCircle2(P, T2, O, r);
      var A1 = near(q1, P), B1 = far(q1, P), C1 = near(q2, P), D1 = far(q2, P);
      G.circle(O, r, { color: '#1f6feb', width: 2 });
      G.line(P, T1, { color: '#7b8794', dash: 1 }); G.line(P, T2, { color: '#7b8794', dash: 1 });
      G.seg(P, B1, { color: '#c2410c', width: 2 }); G.seg(P, D1, { color: '#1a7f5a', width: 2 });
      [[A1, 'A', '#c2410c'], [B1, 'B', '#c2410c'], [C1, 'C', '#1a7f5a'], [D1, 'D', '#1a7f5a']].forEach(function (it) {
        G.dot({ x: it[0].x, y: it[0].y }, { color: it[2] });
        G.label({ x: it[0].x + (it[0].x > 0 ? 0.28 : -0.28), y: it[0].y + 0.25 }, it[1], { color: it[2], size: 13 });
      });
      G.note({ x: 0, y: -3.4 }, 'PA · PB = PC · PD', { bg: 1, size: 14 });
      return G;
    },
    checks: [
      { name: 'PA·PB − PC·PD', fn: function (G) {
        var h = H(), O = G.P('O'), A = G.P('A'), P = G.P('P'), T1 = G.P('T₁'), T2 = G.P('T₂');
        var r = h.dist(O, A);
        function far(q, p) { return (h.dist(q[0], p) > h.dist(q[1], p)) ? q[0] : q[1]; }
        function near(q, p) { return (h.dist(q[0], p) < h.dist(q[1], p)) ? q[0] : q[1]; }
        var q1 = lineCircle2(P, T1, O, r), q2 = lineCircle2(P, T2, O, r);
        var A1 = near(q1, P), B1 = far(q1, P), C1 = near(q2, P), D1 = far(q2, P);
        return h.dist(P, A1) * h.dist(P, B1) - h.dist(P, C1) * h.dist(P, D1);
      } }
    ]
  });

  window.MODELS.push({
    id: 'pyramid-section', kind: '3d', title: 'Сечение пирамиды плоскостью I', scale: 105, aspect: 0.68,
    hint: 'Правильная четырёхугольная пирамида; секущая плоскость параллельна основанию. Сечение — квадрат, подобный основанию с коэффициентом k = SO′/SO. Вращай мышью.',
    build: function (G) {
      var s = 1.2, h = 2.0, k = 0.55;
      var A = G.P('A', -s, -s, 0, { size: 3.5 }), B = G.P('B', s, -s, 0, { size: 3.5 }), C = G.P('C', s, s, 0, { size: 3.5 }), D = G.P('D', -s, s, 0, { size: 3.5 });
      var S = G.P('S', 0, 0, h, { size: 4, color: '#c2410c' });
      var O = G.P('O', 0, 0, 0, { size: 3, color: '#7b8794' });
      G.face([A, B, C, D], { fill: 0.10, color: '#1f6feb', stroke: '#1f6feb', width: 1.5 });
      G.face([S, A, B], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.4 });
      G.face([S, B, C], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.4 });
      G.face([S, C, D], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.4 });
      G.face([S, D, A], { fill: 0.10, color: '#1a7f5a', stroke: '#1a7f5a', width: 1.4 });
      var A1 = G.P('A₁', -s * k, -s * k, h * k, { size: 3 }), B1 = G.P('B₁', s * k, -s * k, h * k, { size: 3 }), C1 = G.P('C₁', s * k, s * k, h * k, { size: 3 }), D1 = G.P('D₁', -s * k, s * k, h * k, { size: 3 });
      G.face([A1, B1, C1, D1], { fill: 0.45, color: '#c2410c', stroke: '#c2410c', width: 2.2 });
      [A1, B1, C1, D1].forEach(function (P) { G.edge(P, { x: 0, y: 0, z: 0 }, { color: '#bdc3c7', width: 1, dash: true }); });
      G.edge(S, A, { color: '#2c3e50', width: 2 }); G.edge(S, B, { color: '#2c3e50', width: 2 }); G.edge(S, C, { color: '#2c3e50', width: 2 }); G.edge(S, D, { color: '#2c3e50', width: 2 });
      [A, B, C, D].forEach(function (P) { G.edge(P, { x: 0, y: 0, z: 0 }, { color: '#bdc3c7', width: 1 }); });
      return G;
    }
  });

  window.MODELS.push({
    id: 'cone', kind: '3d', title: 'Конус: V = ⅓πR²h', scale: 100, aspect: 0.68,
    hint: 'Вращай мышью. В основании круг радиуса R, вершина на высоте h над центром. V = ⅓πR²h, боковая поверхность πRl, где l = √(R²+h²).',
    build: function (G) {
      var R = 1.15, h = 2.1, N = 36, base = [];
      for (var i = 0; i < N; i++) { var a = i / N * Math.PI * 2; base.push(G.P('', R * Math.cos(a), R * Math.sin(a), 0, { hideLabel: 1, size: 0.01 })); }
      var S = G.P('S', 0, 0, h, { size: 4, color: '#c2410c' });
      var O = G.P('O', 0, 0, 0, { size: 3, color: '#7b8794' });
      G.face(base.slice(), { fill: 0.16, color: '#1f6feb', stroke: '#1f6feb', width: 1.4 });
      for (var j = 0; j < N; j++) {
        var k = (j + 1) % N;
        G.face([S, base[j], base[k]], { fill: 0.12, color: '#1a7f5a', stroke: null });
        G.edge(base[j], base[k], { color: '#1f6feb', width: 1.2 });
      }
      var A = G.P('A', R, 0, 0, { size: 3 });
      G.edge(S, O, { color: '#c2410c', width: 2.2, dash: true });
      G.edge(S, A, { color: '#2c3e50', width: 2 });
      G.edge(O, A, { color: '#7b8794', width: 1.6 });
      G.label({ x: R / 2, y: 0, z: -0.18 }, 'R', { color: '#1f6feb', size: 13 });
      G.label({ x: 0.14, y: 0, z: h / 2 }, 'h', { color: '#c2410c', size: 13, dx: 10 });
      return G;
    }
  });

  /* ---------- 2D: олимпиадная геометрия ---------- */
  // Треугольник-«Donor»: A, B, C перетаскиваемые; все замечательные точки
  // (O, G, H, N, I) и окружности вычисляются из них.
  function triDonor(G, opts) {
    opts = opts || {};
    var h = G.helpers;
    var A = G.P('A', -2.2, -1.4, { drag: 1, color: '#1f2933', size: 4 });
    var B = G.P('B', 2.6, -1.1, { drag: 1, color: '#1f2933', size: 4 });
    var C = G.P('C', 0.4, 2.9, { drag: 1, color: '#1f2933', size: 4 });
    G.seg(A, B, { color: '#2c3e50', width: 2.2 });
    G.seg(B, C, { color: '#2c3e50', width: 2.2 });
    G.seg(C, A, { color: '#2c3e50', width: 2.2 });
    return { h: h, A: A, B: B, C: C };
  }
  function triCenters(h, A, B, C) {
    var O = h.circumcenter(A, B, C);
    var Gp = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
    var Ha = h.perpFoot(A, B, C), Hb = h.perpFoot(B, A, C), Hc = h.perpFoot(C, A, B);
    var l1 = h.lineIntersect(A, { x: A.x + (Ha.x - A.x) * 3, y: A.y + (Ha.y - A.y) * 3 }, B, { x: B.x + (Hb.x - B.x) * 3, y: B.y + (Hb.y - B.y) * 3 });
    var H = l1 || { x: Gp.x, y: Gp.y };
    var N = { x: (O.x + H.x) / 2, y: (O.y + H.y) / 2 };
    var a = h.dist(B, C), b = h.dist(A, C), c = h.dist(A, B);
    var I = { x: (a * A.x + b * B.x + c * C.x) / (a + b + c), y: (a * A.y + b * B.y + c * C.y) / (a + b + c) };
    return { O: O, G: Gp, H: H, N: N, I: I, A: A, feet: [Ha, Hb, Hc], mids: [h.mid(A, B), h.mid(B, C), h.mid(C, A)], a: a, b: b, c: c };
  }

  window.MODELS.push({
    id: 'euler-line', kind: '2d', title: 'Прямая Эйлера: O, G, H на одной прямой', aspect: 0.72,
    hint: 'В любом треугольнике ортоцентр H, центроид G и центр описанной окружности O лежат на одной прямой, причём OG : GH = 1 : 2. Двигай вершины A, B, C — прямая Эйлера всё равно проходит через все три точки.',
    build: function (G) {
      var t = triDonor(G); var h = t.h, A = t.A, B = t.B, C = t.C;
      var k = triCenters(h, A, B, C);
      var O = G.D({ x: k.O.x, y: k.O.y, name: 'O', color: '#1f6feb' });
      var Gp = G.D({ x: k.G.x, y: k.G.y, name: 'G', color: '#1a7f5a' });
      var H = G.D({ x: k.H.x, y: k.H.y, name: 'H', color: '#c2410c' });
      G.circle(O, h.dist(O, A), { color: '#9ec2ff', width: 1.4 });
      G.line(O, H, { color: '#8e44ad', width: 2, dash: 1 });
      G.dot({ x: k.G.x, y: k.G.y }, { color: '#1a7f5a' });
      G.note({ x: 0, y: -3.6 }, 'OG : GH = 1 : 2', { bg: 1, size: 14 });
      return G;
    },
    checks: [
      { name: 'OG : GH − 1/2', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C');
        var k = triCenters(h, A, B, C);
        return h.dist(k.O, k.G) / h.dist(k.G, k.H) - 0.5;
      } },
      { name: 'OGH коллинеарны', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C');
        var k = triCenters(h, A, B, C);
        return (k.G.x - k.O.x) * (k.H.y - k.O.y) - (k.G.y - k.O.y) * (k.H.x - k.O.x);
      } }
    ]
  });

  window.MODELS.push({
    id: 'nine-point', kind: '2d', title: 'Окружность девяти точек', aspect: 0.72,
    hint: 'Окружность с центром в середине N отрезка OH проходит через три основания высот и три середины сторон. Двигай вершины — все девять точек остаются на окружности.',
    build: function (G) {
      var t = triDonor(G); var h = t.h, A = t.A, B = t.B, C = t.C;
      var k = triCenters(h, A, B, C);
      var O = G.D({ x: k.O.x, y: k.O.y, name: 'O', color: '#1f6feb' });
      var H = G.D({ x: k.H.x, y: k.H.y, name: 'H', color: '#c2410c' });
      var N = G.D({ x: k.N.x, y: k.N.y, name: 'N', color: '#8e44ad' });
      var R = h.dist(O, A) / 2;
      G.circle(N, R, { color: '#8e44ad', width: 2.2 });
      k.feet.forEach(function (p) { G.dot({ x: p.x, y: p.y }, { color: '#c2410c' }); });
      k.mids.forEach(function (p) { G.dot({ x: p.x, y: p.y }, { color: '#1a7f5a' }); });
      G.note({ x: 0, y: -3.6 }, '9 точек на одной окружности, R/2', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: 'отклонение 9 точек от N', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C');
        var k = triCenters(h, A, B, C);
        var r = h.dist(k.O, k.A) / 2;
        var all = k.feet.concat(k.mids);
        var mx = 0;
        all.forEach(function (p) { var d = Math.abs(h.dist(k.N, p) - r); if (d > mx) mx = d; });
        return mx;
      } }
    ]
  });

  window.MODELS.push({
    id: 'napoleon', kind: '2d', title: 'Теорема Наполеона: равносторонний треугольник центров', aspect: 0.72,
    hint: 'На сторонах треугольника построены равносторонние треугольники (внешние). Их центры C₁, C₂, C3 образуют равносторонний треугольник. Двигай вершины A, B, C.',
    build: function (G) {
      var t = triDonor(G); var h = t.h, A = t.A, B = t.B, C = t.C;
      var Gp = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      function cross(o, p, q) { return (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x); }
      function rot(p, deg, o) { var tt = deg * Math.PI / 180, co = Math.cos(tt), si = Math.sin(tt); var dx = p.x - o.x, dy = p.y - o.y; return { x: o.x + dx * co - dy * si, y: o.y + dx * si + dy * co }; }
      function apexOut(P, Q, third) { var c1 = rot(Q, 60, P), c2 = rot(Q, -60, P); var sT = cross(P, Q, third), s1 = cross(P, Q, c1); return (sT * s1 >= 0) ? c2 : c1; }
      function centroid(P, Q, ap) { return { x: (P.x + Q.x + ap.x) / 3, y: (P.y + Q.y + ap.y) / 3 }; }
      var N1 = apexOut(A, B, C), N2 = apexOut(B, C, A), N3 = apexOut(C, A, B);
      var C1 = G.D({ x: centroid(A, B, N1).x, y: centroid(A, B, N1).y, name: 'C₁', color: '#8e44ad' });
      var C2 = G.D({ x: centroid(B, C, N2).x, y: centroid(B, C, N2).y, name: 'C₂', color: '#8e44ad' });
      var C3 = G.D({ x: centroid(C, A, N3).x, y: centroid(C, A, N3).y, name: 'C₃', color: '#8e44ad' });
      G.seg(C1, C2, { color: '#8e44ad', width: 2.4 });
      G.seg(C2, C3, { color: '#8e44ad', width: 2.4 });
      G.seg(C3, C1, { color: '#8e44ad', width: 2.4 });
      G.note({ x: 0, y: -3.6 }, '△C₁C₂C₃ равносторонний', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: 'разброс сторон △C₁C₂C₃', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C');
        function cross(o, p, q) { return (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x); }
        function rot(p, deg, o) { var tt = deg * Math.PI / 180, co = Math.cos(tt), si = Math.sin(tt); var dx = p.x - o.x, dy = p.y - o.y; return { x: o.x + dx * co - dy * si, y: o.y + dx * si + dy * co }; }
        function apexOut(P, Q, third) { var c1 = rot(Q, 60, P), c2 = rot(Q, -60, P); var sT = cross(P, Q, third), s1 = cross(P, Q, c1); return (sT * s1 >= 0) ? c2 : c1; }
        function centroid(P, Q, ap) { return { x: (P.x + Q.x + ap.x) / 3, y: (P.y + Q.y + ap.y) / 3 }; }
        var C1 = centroid(A, B, apexOut(A, B, C)), C2 = centroid(B, C, apexOut(B, C, A)), C3 = centroid(C, A, apexOut(C, A, B));
        var s = [h.dist(C1, C2), h.dist(C2, C3), h.dist(C3, C1)];
        return Math.max.apply(null, s) - Math.min.apply(null, s);
      } }
    ]
  });

  window.MODELS.push({
    id: 'ptolemy', kind: '2d', title: 'Теорема Птолемея: AC·BD = AB·CD + BC·AD', aspect: 0.66,
    hint: 'Для вписанного четырёхугольника ABCD произведение диагоналей равно сумме произведений противоположных сторон. Двигай вершины по окружности.',
    build: function (G) {
      var h = G.helpers;
      var O = G.P('O', 0, 0, { hideLabel: 1 });
      var R = 3.0;
      function snapO(p) { var l = Math.hypot(p.x, p.y) || 1; return { x: p.x / l * R, y: p.y / l * R }; }
      var A = G.P('A', -2.82, -1.03, { drag: 1, snap: snapO });
      var B = G.P('B', 1.03, -2.82, { drag: 1, snap: snapO });
      var C = G.P('C', 2.82, 1.03, { drag: 1, snap: snapO });
      var D = G.P('D', -1.03, 2.82, { drag: 1, snap: snapO });
      G.circle(O, R, { color: '#1f6feb', width: 2 });
      G.seg(A, B, { color: '#2c3e50', width: 2 }); G.seg(B, C, { color: '#2c3e50', width: 2 });
      G.seg(C, D, { color: '#2c3e50', width: 2 }); G.seg(D, A, { color: '#2c3e50', width: 2 });
      G.seg(A, C, { color: '#c2410c', width: 2.4 }); G.seg(B, D, { color: '#1a7f5a', width: 2.4 });
      G.note({ x: 0, y: -3.5 }, 'AC · BD = AB·CD + BC·AD', { bg: 1, size: 13 });
      return G;
    },
    checks: [
      { name: 'AC·BD − (AB·CD + BC·AD)', fn: function (G) {
        var h = H(), A = G.P('A'), B = G.P('B'), C = G.P('C'), D = G.P('D');
        return h.dist(A, C) * h.dist(B, D) - (h.dist(A, B) * h.dist(C, D) + h.dist(B, C) * h.dist(A, D));
      } }
    ]
  });

  window.MODELS.push({
    id: 'sphere', kind: '3d', title: 'Сфера и сечение: V = ⁴⁄₃πR³', scale: 100, aspect: 0.68,
    hint: 'Сфера радиуса R. Плоскость на расстоянии d от центра рассекает её по окружности радиуса r = √(R²−d²). Вращай мышью.',
    build: function (G) {
      var R = 1.55, d = 0.55, r = Math.sqrt(R * R - d * d);
      var O = G.P('O', 0, 0, 0, { size: 3, color: '#7b8794' });
      var C = G.P('C', 0, 0, d, { size: 3, color: '#c2410c' });
      var A = G.P('A', r, 0, d, { size: 3 });
      var N = 40, mer = 12;
      // меридианы каркаса
      for (var m = 0; m < mer; m++) {
        var phi = m / mer * Math.PI;
        var prev = null;
        for (var t = 0; t <= 32; t++) {
          var th = t / 32 * Math.PI * 2;
          var x = R * Math.sin(th) * Math.cos(phi), y = R * Math.sin(th) * Math.sin(phi), z = R * Math.cos(th);
          var pt = { x: x, y: y, z: z };
          if (prev) G.edge(prev, pt, { color: '#9ec2ff', width: 1 });
          prev = pt;
        }
      }
      // параллели
      for (var li = 1; li < 6; li++) {
        var lat = li / 6 * Math.PI, zz = R * Math.cos(lat), rr = R * Math.sin(lat), prev2 = null;
        for (var q = 0; q <= 40; q++) {
          var a2 = q / 40 * Math.PI * 2;
          var pt2 = { x: rr * Math.cos(a2), y: rr * Math.sin(a2), z: zz };
          if (prev2) G.edge(prev2, pt2, { color: '#9ec2ff', width: 1 });
          prev2 = pt2;
        }
      }
      // сечение
      var sec = [];
      for (var i = 0; i < N; i++) { var a3 = i / N * Math.PI * 2; sec.push({ x: r * Math.cos(a3), y: r * Math.sin(a3), z: d }); }
      for (var i2 = 0; i2 < N; i2++) G.face([{ x: 0, y: 0, z: d }, sec[i2], sec[(i2 + 1) % N]], { fill: 0.30, color: '#c2410c', stroke: null });
      for (var i3 = 0; i3 < N; i3++) G.edge(sec[i3], sec[(i3 + 1) % N], { color: '#c2410c', width: 2 });
      G.edge(O, C, { color: '#c2410c', width: 2.2, dash: true });
      G.edge(C, A, { color: '#1f6feb', width: 2 });
      G.edge(O, A, { color: '#2c3e50', width: 2 });
      G.label({ x: 0.14, y: 0, z: d / 2 }, 'd', { color: '#c2410c', size: 13, dx: 8 });
      G.label({ x: r / 2, y: 0, z: d - 0.16 }, 'r', { color: '#1f6feb', size: 13 });
      return G;
    }
  });
})();
