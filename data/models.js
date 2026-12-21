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
})();
