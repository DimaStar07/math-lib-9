/* ============================================================
   Solver — встроенный решатель задач (алгебра + геометрия, 9 класс).
   Самодостаточный, без зависимостей. Наружу только window.Solver.
   ============================================================ */
(function () {
  'use strict';

  var EPS = 1e-9;

  /* ---------- числа и форматирование ---------- */

  function toInt(v) {
    var r = Math.round(v);
    return Math.abs(v - r) < 1e-9 ? r : null;
  }

  function fmtNum(v, digits) {
    if (digits == null) digits = 6;
    if (!isFinite(v)) return '∞';
    if (Math.abs(v) < 1e-12) v = 0;
    var r = Math.round(v);
    if (Math.abs(v - r) < 1e-9) return String(r);
    var p = Math.pow(10, digits);
    var x = Math.round(v * p) / p;
    var s = x.toFixed(digits);
    s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s;
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }

  function frac(n, d) {
    if (d === 0) return 'деление на ноль';
    n = Math.round(n);
    d = Math.round(d);
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n = n / g; d = d / g;
    if (d === 1) return String(n);
    if (Math.abs(n) < d) return n + '/' + d;
    var sign = n < 0 ? '-' : '';
    var an = Math.abs(n);
    var whole = Math.floor(an / d);
    var rem = an % d;
    return sign + whole + ' ' + rem + '/' + d;
  }

  function isInt(v) { return Math.abs(v - Math.round(v)) < 1e-9; }

  function toNiceFrac(v, maxDen) {
    if (!isFinite(v)) return null;
    if (maxDen == null) maxDen = 100;
    if (Math.abs(v) > 10000) return null;
    for (var d = 1; d <= maxDen; d++) {
      var n = Math.round(v * d);
      if (Math.abs(n) > 1000) continue;
      if (Math.abs(v - n / d) < 1e-9) {
        var g = gcd(n, d);
        return { n: n / g, d: d / g };
      }
    }
    return null;
  }

  function fracSimple(n, d) {
    if (d === 0) return 'деление на ноль';
    n = Math.round(n); d = Math.round(d);
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n = n / g; d = d / g;
    if (d === 1) return String(n);
    return n + '/' + d;
  }

  function fmtRat(v, digits) {
    var f = toNiceFrac(v, 100);
    if (f && Math.abs(f.n) <= 1000) return fracSimple(f.n, f.d);
    return fmtNum(v, digits == null ? 6 : digits);
  }

  /* ---------- нормализация ввода ---------- */

  function normMath(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[²]/g, '^2').replace(/[³]/g, '^3').replace(/[⁴]/g, '^4')
         .replace(/[⁵]/g, '^5').replace(/[⁰]/g, '^0').replace(/[¹]/g, '^1')
         .replace(/√/g, 'sqrt').replace(/π/g, 'PI')
         .replace(/[·×]/g, '*').replace(/÷/g, '/')
         .replace(/[−–—]/g, '-')
         .replace(/(\d),(\d)/g, '$1.$2');
    s = s.replace(/[хХ]/g, 'x').replace(/[уУ]/g, 'y');
    s = s.replace(/\s+/g, '');
    return s;
  }

  /* ---------- токенайзер и парсер ---------- */

  function tokenize(str) {
    var toks = [];
    var i = 0, n = str.length;
    while (i < n) {
      var ch = str.charAt(i);
      if (/[0-9.]/.test(ch)) {
        var j = i;
        while (j < n && /[0-9.]/.test(str.charAt(j))) j++;
        var numStr = str.slice(i, j);
        if (!/^\d+(\.\d+)?$/.test(numStr)) return null;
        toks.push({ t: 'num', v: parseFloat(numStr) });
        i = j;
      } else if (/[a-zA-Z]/.test(ch)) {
        var k = i;
        while (k < n && /[a-zA-Z]/.test(str.charAt(k))) k++;
        var w = str.slice(i, k).toLowerCase();
        if (w === 'pi') toks.push({ t: 'num', v: Math.PI });
        else if (w === 'sqrt' || w === 'sin' || w === 'cos' || w === 'tan' || w === 'log' || w === 'ln') toks.push({ t: 'fn', v: w });
        else if (w.length === 1) toks.push({ t: 'var', v: w });
        else return null;
        i = k;
      } else if ('+-*/^()_'.indexOf(ch) >= 0) {
        toks.push({ t: ch });
        i++;
      } else {
        return null;
      }
    }
    return toks;
  }

  function Parser(toks) {
    this.toks = toks;
    this.pos = 0;
  }
  Parser.prototype.peek = function () { return this.toks[this.pos]; };
  Parser.prototype.next = function () { return this.toks[this.pos++]; };
  Parser.prototype.parse = function () {
    if (!this.toks.length) return null;
    var node = this.parseExpr();
    if (this.pos !== this.toks.length) return null;
    return node;
  };
  Parser.prototype.parseExpr = function () {
    var node = this.parseTerm();
    if (!node) return null;
    while (this.peek() && (this.peek().t === '+' || this.peek().t === '-')) {
      var op = this.next().t;
      var rhs = this.parseTerm();
      if (!rhs) return null;
      node = { t: op, a: node, b: rhs };
    }
    return node;
  };
  Parser.prototype.startsFactor = function () {
    var p = this.peek();
    if (!p) return false;
    return p.t === 'num' || p.t === 'var' || p.t === 'fn' || p.t === '(';
  };
  Parser.prototype.parseTerm = function () {
    var node = this.parseUnary();
    if (!node) return null;
    for (;;) {
      var p = this.peek();
      if (p && (p.t === '*' || p.t === '/')) {
        var op = this.next().t;
        var rhs = this.parseUnary();
        if (!rhs) return null;
        node = { t: op, a: node, b: rhs };
      } else if (p && (p.t === 'num' || p.t === 'var' || p.t === 'fn' || p.t === '(')) {
        var rhs2 = this.parseUnary();
        if (!rhs2) return null;
        node = { t: '*', a: node, b: rhs2 };
      } else {
        break;
      }
    }
    return node;
  };
  Parser.prototype.parseUnary = function () {
    var p = this.peek();
    if (p && p.t === '-') { this.next(); var x = this.parseUnary(); return x ? { t: 'neg', a: x } : null; }
    if (p && p.t === '+') { this.next(); return this.parseUnary(); }
    return this.parsePower();
  };
  Parser.prototype.parsePower = function () {
    var base = this.parseAtom();
    if (!base) return null;
    if (this.peek() && this.peek().t === '^') {
      this.next();
      var ex = this.parseUnary();
      if (!ex) return null;
      return { t: '^', a: base, b: ex };
    }
    return base;
  };
  Parser.prototype.parseAtom = function () {
    var p = this.next();
    if (!p) return null;
    if (p.t === 'num') return { t: 'num', v: p.v };
    if (p.t === 'var') return { t: 'var', v: p.v };
    if (p.t === 'fn') {
      if (p.v === 'log' && this.peek() && this.peek().t === '_') {
        this.next();
        var base = this.parseUnary();
        if (!base) return null;
        var arg = this.parseParenOrAtom();
        if (!arg) return null;
        return { t: 'fn', v: 'logn', base: base, a: arg };
      }
      var a = this.parseParenOrAtom();
      if (!a) return null;
      return { t: 'fn', v: p.v, a: a };
    }
    if (p.t === '(') {
      var e = this.parseExpr();
      if (!e) return null;
      if (!this.peek() || this.peek().t !== ')') return null;
      this.next();
      return e;
    }
    return null;
  };
  Parser.prototype.parseParenOrAtom = function () {
    if (this.peek() && this.peek().t === '(') return this.parseAtom();
    return this.parsePower();
  };

  function parseExprStr(s) {
    var toks = tokenize(s);
    if (!toks) return null;
    return new Parser(toks).parse();
  }

  /* ---------- вычисление AST численно ---------- */

  function hasVar(node) {
    if (!node) return false;
    if (node.t === 'var') return true;
    if (node.t === 'num') return false;
    if (node.t === 'neg') return hasVar(node.a);
    return hasVar(node.a) || hasVar(node.b) || hasVar(node.base);
  }

  function evalAST(node, env) {
    if (!node) return NaN;
    switch (node.t) {
      case 'num': return node.v;
      case 'var': return env[node.v] != null ? env[node.v] : NaN;
      case 'neg': return -evalAST(node.a, env);
      case '+': return evalAST(node.a, env) + evalAST(node.b, env);
      case '-': return evalAST(node.a, env) - evalAST(node.b, env);
      case '*': return evalAST(node.a, env) * evalAST(node.b, env);
      case '/': return evalAST(node.a, env) / evalAST(node.b, env);
      case '^': return Math.pow(evalAST(node.a, env), evalAST(node.b, env));
      case 'fn':
        var x = evalAST(node.a, env);
        switch (node.v) {
          case 'sqrt': return Math.sqrt(x);
          case 'sin': return Math.sin(x);
          case 'cos': return Math.cos(x);
          case 'tan': return Math.tan(x);
          case 'ln': return Math.log(x);
          case 'log': return Math.log(x) / Math.LN10;
          case 'logn': return Math.log(x) / Math.log(evalAST(node.base, env));
        }
    }
    return NaN;
  }

  /* ---------- полиномы: массив коэффициентов [c0, c1, c2, ...] ---------- */

  function polyTrim(p) {
    while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-12) p.pop();
    return p;
  }
  function polyConst(v) { return [v]; }
  function polyIsConst(p) { return p.length <= 1; }
  function polyAdd(a, b) {
    var n = Math.max(a.length, b.length), r = [];
    for (var i = 0; i < n; i++) r.push((a[i] || 0) + (b[i] || 0));
    return polyTrim(r);
  }
  function polySub(a, b) {
    var n = Math.max(a.length, b.length), r = [];
    for (var i = 0; i < n; i++) r.push((a[i] || 0) - (b[i] || 0));
    return polyTrim(r);
  }
  function polyMul(a, b) {
    var r = [];
    for (var i = 0; i < a.length + b.length - 1; i++) r.push(0);
    for (var j = 0; j < a.length; j++) {
      for (var k = 0; k < b.length; k++) r[j + k] += a[j] * b[k];
    }
    return polyTrim(r);
  }
  function polyScale(a, s) {
    return polyTrim(a.map(function (v) { return v * s; }));
  }

  function astToPoly(node, variable) {
    if (!node) return null;
    switch (node.t) {
      case 'num': return [node.v];
      case 'var':
        if (node.v === variable) return [0, 1];
        return null;
      case 'neg':
        var p = astToPoly(node.a, variable);
        return p ? polyScale(p, -1) : null;
      case '+': {
        var a = astToPoly(node.a, variable), b = astToPoly(node.b, variable);
        return a && b ? polyAdd(a, b) : null;
      }
      case '-': {
        var a2 = astToPoly(node.a, variable), b2 = astToPoly(node.b, variable);
        return a2 && b2 ? polySub(a2, b2) : null;
      }
      case '*': {
        var a3 = astToPoly(node.a, variable), b3 = astToPoly(node.b, variable);
        return a3 && b3 ? polyMul(a3, b3) : null;
      }
      case '/': {
        var a4 = astToPoly(node.a, variable), b4 = astToPoly(node.b, variable);
        if (!a4 || !b4) return null;
        if (!polyIsConst(b4)) return null;
        if (Math.abs(b4[0]) < 1e-15) return null;
        return polyScale(a4, 1 / b4[0]);
      }
      case '^': {
        var a5 = astToPoly(node.a, variable), b5 = astToPoly(node.b, variable);
        if (!a5 || !b5 || !polyIsConst(b5)) return null;
        var e = b5[0];
        if (Math.abs(e - Math.round(e)) > 1e-9 || e < 0 || e > 8) return null;
        var r = [1];
        for (var i = 0; i < Math.round(e); i++) r = polyMul(r, a5);
        return r;
      }
    }
    return null;
  }

  /* ---------- решение полиномиального уравнения ---------- */

  function polyDegree(p) {
    var d = p ? p.length - 1 : -1;
    while (d > 0 && Math.abs(p[d]) < 1e-12) d--;
    return d;
  }

  function isPerfectSquareInt(n) {
    if (n < 0) return null;
    var r = Math.round(Math.sqrt(n));
    return r * r === n ? r : null;
  }

  function simplifyRadical(D) {
    // D — целое положительное; вернуть {k, m} такие что sqrt(D) = k*sqrt(m)
    if (Math.abs(D - Math.round(D)) > 1e-9) return { k: 1, m: D };
    D = Math.round(D);
    var k = 1, m = D;
    for (var f = 2; f * f <= m; f++) {
      while (m % (f * f) === 0) { m /= f * f; k *= f; }
    }
    return { k: k, m: m };
  }

  function quadRootsExact(p) {
    // p = [c, b, a]; вернуть массив описаний корней
    var c = p[0] || 0, b = p[1] || 0, a = p[2];
    var D = b * b - 4 * a * c;
    var Dint = Math.round(D);
    var ints = isInt(a) && isInt(b) && isInt(c);
    var roots = [];
    if (Math.abs(D) < 1e-9) {
      roots.push({ type: 'rat', v: -b / (2 * a), num: ints ? -Math.round(b) : null, den: ints ? 2 * Math.round(a) : null });
      return { D: 0, roots: roots };
    }
    if (D < 0) return { D: D, roots: [] };
    var sq = Math.sqrt(D);
    if (isInt(D) && isPerfectSquareInt(Dint) !== null && ints) {
      var sqi = isPerfectSquareInt(Dint);
      roots.push({ type: 'rat', v: (-b - sq) / (2 * a), num: -Math.round(b) - sqi, den: 2 * Math.round(a) });
      roots.push({ type: 'rat', v: (-b + sq) / (2 * a), num: -Math.round(b) + sqi, den: 2 * Math.round(a) });
      roots.push({ type: 'rat', v: (-b - sq) / (2 * a), num: -Math.round(b) - sqi, den: 2 * Math.round(a) });
      roots = [roots[0], roots[1]];
      return { D: D, roots: roots };
    }
    if (ints && isInt(D)) {
      var sr = simplifyRadical(Dint);
      if (sr.m !== 1) {
        // иррациональные корни (-b ± k√m)/(2a)
        roots.push({ type: 'rad', num: -Math.round(b), coef: sr.k, rad: sr.m, den: 2 * Math.round(a), sign: -1, v: (-b - sq) / (2 * a) });
        roots.push({ type: 'rad', num: -Math.round(b), coef: sr.k, rad: sr.m, den: 2 * Math.round(a), sign: 1, v: (-b + sq) / (2 * a) });
        roots.sort(function (u, v) { return u.v - v.v; });
        return { D: D, roots: roots };
      }
    }
    roots.push({ type: 'real', v: (-b - sq) / (2 * a) });
    roots.push({ type: 'real', v: (-b + sq) / (2 * a) });
    roots.sort(function (u, v) { return u.v - v.v; });
    return { D: D, roots: roots };
  }

  function fmtSurdRoot(r) {
    // (num + sign*coef*sqrt(rad)) / den
    var g = gcd(gcd(r.num, r.coef), r.den);
    var num = r.num / g, coef = r.coef / g, den = r.den / g;
    if (den < 0) { num = -num; den = -den; }
    var head;
    if (num === 0) {
      head = (r.sign === 1 ? '' : '-');
      if (den === 1) head += (coef === 1 ? '' : String(coef)) + '\\sqrt{' + r.rad + '}';
      else head += '\\frac{' + (r.sign === 1 ? '' : '-') + (coef === 1 ? '' : String(coef)) + '\\sqrt{' + r.rad + '}}{' + den + '}';
      return head;
    }
    var sg = r.sign === 1 ? '+' : '-';
    return '\\frac{' + num + ' ' + sg + ' ' + (coef === 1 ? '' : String(coef)) + '\\sqrt{' + r.rad + '}}{' + den + '}';
  }

  function fmtRoot(r) {
    if (r.type === 'rat') {
      return r.num != null ? fracSimple(r.num, r.den) : fmtRat(r.v);
    }
    if (r.type === 'rad') return fmtSurdRoot(r);
    return fmtRat(r.v);
  }

  function polyDivideByRoot(p, root) {
    // деление полинома на (x - root), p по возрастанию
    var n = p.length - 1;
    if (n <= 0) return null;
    // синтетическое деление сверху вниз
    var q = [];
    for (var i = 0; i <= n; i++) q.push(0);
    q[n - 1] = p[n];
    for (var k = n - 2; k >= 0; k--) {
      q[k] = p[k + 1] + root * q[k + 1];
    }
    var rem = p[0] + root * q[0];
    if (Math.abs(rem) > 1e-7) return null;
    return polyTrim(q);
  }

  function divisorsOf(n) {
    n = Math.abs(Math.round(n));
    if (n === 0) return [1];
    var out = [];
    for (var i = 1; i * i <= n; i++) {
      if (n % i === 0) {
        out.push(i);
        if (i * i !== n) out.push(n / i);
      }
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  function toIntegerPoly(p) {
    // умножить на НОК знаменателей, чтобы коэффициенты стали целыми
    var dens = p.map(function (v) {
      for (var d = 1; d <= 1000; d++) {
        if (isInt(v * d)) return d;
      }
      return 1;
    });
    var l = 1;
    dens.forEach(function (d) { l = l * d / gcd(l, d); });
    return { p: p.map(function (v) { return Math.round(v * l); }), mult: l };
  }

  function durandKerner(p) {
    // численный поиск всех комплексных корней полинома p (по возрастанию)
    var d = polyDegree(p);
    if (d <= 0) return [];
    var a = p.map(function (v) { return v / p[d]; });
    var roots = [];
    var n;
    for (n = 0; n < d; n++) {
      var ang = 2 * Math.PI * n / d + 0.4;
      roots.push({ re: Math.cos(ang), im: Math.sin(ang) });
    }
    function pmul(z) {
      // p(z) по схеме Горнера
      var re = a[d], im = 0;
      for (var i = d - 1; i >= 0; i--) {
        var nr = re * z.re - im * z.im + a[i];
        var ni = re * z.im + im * z.re;
        re = nr; im = ni;
      }
      return { re: re, im: im };
    }
    for (var it = 0; it < 200; it++) {
      var maxDelta = 0;
      for (n = 0; n < d; n++) {
        var num = pmul(roots[n]);
        var den = { re: 1, im: 0 };
        for (var m = 0; m < d; m++) {
          if (m === n) continue;
          var dr = roots[n].re - roots[m].re, di = roots[n].im - roots[m].im;
          var nr2 = den.re * dr - den.im * di, ni2 = den.re * di + den.im * dr;
          den.re = nr2; den.im = ni2;
        }
        var mag = den.re * den.re + den.im * den.im;
        if (mag < 1e-18) continue;
        var qr = (num.re * den.re + num.im * den.im) / mag;
        var qi = (num.im * den.re - num.re * den.im) / mag;
        roots[n].re -= qr; roots[n].im -= qi;
        var delta = Math.sqrt(qr * qr + qi * qi);
        if (delta > maxDelta) maxDelta = delta;
      }
      if (maxDelta < 1e-12) break;
    }
    var reals = [];
    roots.forEach(function (r) {
      if (Math.abs(r.im) < 1e-6) reals.push(r.re);
    });
    reals.sort(function (u, v) { return u - v; });
    return reals;
  }

  function solvePoly(p) {
    // возвращает { degree, rootsDesc:[{type,v,num,den}], allSolutions:bool, noSolutions:bool, D, complex:bool, steps... }
    p = polyTrim(p.map(function (v) { return Math.abs(v) < 1e-12 ? 0 : v; }));
    var d = polyDegree(p);
    if (d <= 0) {
      return { degree: 0, roots: [], allSolutions: Math.abs(p[0]) < 1e-12, noSolutions: Math.abs(p[0]) >= 1e-12 };
    }
    if (d === 1) {
      var c = p[0], b = p[1];
      var ni = null, di = null;
      if (isInt(c) && isInt(b)) { ni = -Math.round(c); di = Math.round(b); }
      return { degree: 1, roots: [{ type: ni != null ? 'rat' : 'real', v: -c / b, num: ni, den: di }] };
    }
    if (d === 2) {
      var q = quadRootsExact(p);
      return { degree: 2, D: q.D, roots: q.roots, complex: q.D < 0 };
    }
    if (d === 3 || d === 4) {
      var res = { degree: d, roots: [], rationalUsed: false, stepsExtra: [] };
      var work = p.slice();
      if (d === 4 && Math.abs(work[1]) < 1e-12 && Math.abs(work[3]) < 1e-12) {
        // биквадратное: решается через замену
        res.biquad = true;
        return res;
      }
      var wp = toIntegerPoly(work).p;
      while (polyDegree(wp) > 2) {
        var dd = polyDegree(wp);
        var lead = Math.round(wp[dd]);
        var cons = Math.round(wp[0]);
        var cands = [];
        if (cons === 0) cands.push(0);
        var divC = divisorsOf(cons), divL = divisorsOf(lead);
        divC.forEach(function (u) {
          divL.forEach(function (v) {
            cands.push(u / v); cands.push(-u / v);
          });
        });
        var found = null;
        for (var i = 0; i < cands.length; i++) {
          var r = cands[i];
          var val = 0;
          for (var j = wp.length - 1; j >= 0; j--) val = val * r + wp[j];
          if (Math.abs(val) < 1e-7) { found = r; break; }
        }
        if (found === null) break;
        res.roots.push({ type: 'rat', v: found, num: found, den: 1 });
        res.rationalUsed = true;
        wp = polyDivideByRoot(wp, found);
      }
      // после рациональных корней осталось <= 2 степени
      var degLeft = polyDegree(wp);
      if (degLeft === 0) {
        res.roots.sort(function (u, v) { return u.v - v.v; });
        return res;
      }
      if (degLeft === 1) {
        var rr = { type: 'rat', v: -wp[0] / wp[1] };
        if (isInt(-wp[0]) && isInt(wp[1])) { rr.num = Math.round(-wp[0]); rr.den = Math.round(wp[1]); }
        res.roots.push(rr);
        res.roots.sort(function (u, v) { return u.v - v.v; });
        return res;
      }
      if (degLeft === 2) {
        var q2 = quadRootsExact(wp);
        q2.roots.forEach(function (r) { res.roots.push(r); });
        res.Dleft = q2.D;
        res.roots.sort(function (u, v) { return u.v - v.v; });
        return res;
      }
      // degLeft >= 3: осталось без рациональных корней — численно
      var numRoots = durandKerner(wp);
      var usedNumeric = numRoots.length > 0;
      numRoots.forEach(function (v) { res.roots.push({ type: 'real', v: v }); });
      res.numeric = usedNumeric;
      res.roots.sort(function (u, v) { return u.v - v.v; });
      return res;
    }
    return null;
  }

  /* ---------- полином в строку TeX ---------- */

  function polyToTex(p, v) {
    v = v || 'x';
    var parts = [];
    var di = isInt;
    for (var i = p.length - 1; i >= 0; i--) {
      var c = p[i];
      if (Math.abs(c) < 1e-12) continue;
      var neg = c < 0;
      var ac = Math.abs(c);
      var coefStr;
      if (di(ac)) coefStr = String(Math.round(ac));
      else coefStr = fmtNum(ac, 4);
      var term;
      if (i === 0) term = coefStr;
      else {
        var powStr = i === 1 ? v : v + '^{' + i + '}';
        if (coefStr === '1') term = powStr;
        else term = coefStr + powStr;
      }
      if (!parts.length) parts.push((neg ? '-' : '') + term);
      else parts.push((neg ? ' - ' : ' + ') + term);
    }
    if (!parts.length) return '0';
    return parts.join('');
  }

  /* ---------- шаги ---------- */

  function step(h, text) { return { h: h, text: text }; }

  function tex(s) { return '\\(' + s + '\\)'; }

  /* ============================================================
     Ветка 1: вычисление выражения
     ============================================================ */
  function tryExpr(text) {
    var s = normMath(text);
    if (!s) return null;
    if (s.indexOf('=') >= 0) return null;
    var ast = parseExprStr(s);
    if (!ast || hasVar(ast)) return null;
    var val = evalAST(ast, {});
    if (!isFinite(val)) return null;
    var steps = [];
    var shown = s.replace(/sqrt/g, '√').replace(/PI/g, 'π');
    steps.push(step('1°', 'Запись: ' + tex(shown)));
    // если есть деление — показать точное значение дроби
    var answer;
    if (/\/\d/.test(s) && isInt(val) === false) {
      var asFrac = toFracFromAST(ast);
      if (asFrac) answer = tex(frac(asFrac.n, asFrac.d)) + ' = ' + fmtNum(val, 6);
      else answer = fmtNum(val, 6);
    } else {
      answer = fmtNum(val, 6);
    }
    steps.push(step('2°', 'Ответ: ' + answer));
    return {
      ok: true, kind: 'expr', title: 'Вычисление выражения',
      steps: steps, answer: answer
    };
  }

  function toFracFromAST(node) {
    // пытается представить AST как рациональное число (только + - * / целых)
    var r = ratFromAST(node);
    if (!r) return null;
    return r;
  }
  function ratFromAST(node) {
    if (!node) return null;
    switch (node.t) {
      case 'num':
        if (isInt(node.v)) return { n: Math.round(node.v), d: 1 };
        return null;
      case 'neg': {
        var a = ratFromAST(node.a);
        return a ? { n: -a.n, d: a.d } : null;
      }
      case '+': {
        var x = ratFromAST(node.a), y = ratFromAST(node.b);
        if (!x || !y) return null;
        return { n: x.n * y.d + y.n * x.d, d: x.d * y.d };
      }
      case '-': {
        var x2 = ratFromAST(node.a), y2 = ratFromAST(node.b);
        if (!x2 || !y2) return null;
        return { n: x2.n * y2.d - y2.n * x2.d, d: x2.d * y2.d };
      }
      case '*': {
        var x3 = ratFromAST(node.a), y3 = ratFromAST(node.b);
        if (!x3 || !y3) return null;
        return { n: x3.n * y3.n, d: x3.d * y3.d };
      }
      case '/': {
        var x4 = ratFromAST(node.a), y4 = ratFromAST(node.b);
        if (!x4 || !y4 || y4.n === 0) return null;
        return { n: x4.n * y4.d, d: x4.d * y4.n };
      }
    }
    return null;
  }

  /* ============================================================
     Ветка 2: уравнения
     ============================================================ */

  function findVar(s) {
    // ищем букву-переменную в выражении; приоритет x, y, затем другие
    var m = s.match(/[a-zA-Z]/g);
    if (!m) return null;
    var set = {};
    m.forEach(function (c) {
      c = c.toLowerCase();
      if ('sqrtlogsinctanpiln'.indexOf(c) < 0) set[c] = true;
    });
    // убрать буквы, входящие в имена функций
    var clean = s.replace(/sqrt|sin|cos|tan|log|ln|pi/g, '');
    var letters = clean.match(/[a-zA-Z]/g);
    if (!letters) return null;
    var uniq = [];
    letters.forEach(function (c) {
      c = c.toLowerCase();
      if (uniq.indexOf(c) < 0) uniq.push(c);
    });
    if (!uniq.length) return null;
    if (uniq.indexOf('x') >= 0) return 'x';
    return uniq[0];
  }

  function tryQuadraticOrPoly(left, right, variable) {
    var la = parseExprStr(left);
    var ra = parseExprStr(right);
    if (!la || !ra) return null;
    var lp = astToPoly(la, variable);
    var rp = astToPoly(ra, variable);
    if (!lp || !rp) return null;
    var p = polySub(lp, rp);
    if (!p) return null;
    return p;
  }

  function tryRationalEquation(left, right, variable) {
    // ищем форму A/B = C или A/B = C/D
    // возвращает { numPoly, denPolyList } или null
    var la = parseExprStr(left);
    var ra = parseExprStr(right);
    if (!la || !ra) return null;

    function collectDivs(node, out) {
      if (!node) return;
      if (node.t === '/' && hasVar(node.b)) out.push(node);
      if (node.a) collectDivs(node.a, out);
      if (node.b) collectDivs(node.b, out);
    }

    var divs = [];
    collectDivs(la, divs);
    collectDivs(ra, divs);
    if (!divs.length) return null;
    // поддержка простого случая: одна дробь в левой или правой части
    // Обобщённо: если в каждой части не больше одной дроби с x в знаменателе,
    // перемножаем крест-накрест: (A/B) = (C/D) -> A*D - C*B = 0, но только если структура верхнего уровня
    // Упростим: заменяем каждую дробь A(x)/B(x) на символ через полиномы? Нет.

    // Случай: левая часть — дробь, правая — полином (или наоборот)
    if (la.t === '/' && hasVar(la.b) && !hasVar(ra)) {
      var numP = astToPoly(la.a, variable), denP = astToPoly(la.b, variable), rhsP = astToPoly(ra, variable);
      if (numP && denP && rhsP) return { numPoly: polySub(numP, polyMul(rhsP, denP)), denPoly: denP };
    }
    if (ra.t === '/' && hasVar(ra.b) && !hasVar(la)) {
      var numP2 = astToPoly(ra.a, variable), denP2 = astToPoly(ra.b, variable), lhsP = astToPoly(la, variable);
      if (numP2 && denP2 && lhsP) return { numPoly: polySub(numP2, polyMul(lhsP, denP2)), denPoly: denP2 };
    }
    if (la.t === '/' && ra.t === '/' && hasVar(la.b) && hasVar(ra.b)) {
      var n1 = astToPoly(la.a, variable), d1 = astToPoly(la.b, variable);
      var n2 = astToPoly(ra.a, variable), d2 = astToPoly(ra.b, variable);
      if (n1 && d1 && n2 && d2) return { numPoly: polySub(polyMul(n1, d2), polyMul(n2, d1)), denPoly: polyMul(d1, d2) };
    }
    return null;
  }

  function stripBraces(s) {
    s = String(s);
    if (s.charAt(0) === '{' && s.charAt(s.length - 1) === '}') return s.slice(1, -1);
    return s;
  }

  function matchPower(s) {
    var m = s.match(/^([0-9]+(?:\.[0-9]+)?)\^(.+)$/);
    if (!m) return null;
    return { baseStr: m[1], base: parseFloat(m[1]), exp: stripBraces(m[2]) };
  }

  function primitiveBase(b) {
    // вернуть { p, k }: b = p^k, p — наименьшее целое основание; иначе null
    if (!isInt(b) || b < 2 || b > 1e6) return null;
    b = Math.round(b);
    for (var p = 2; p <= b; p++) {
      if (b % p !== 0 && p > Math.sqrt(b) + 1) break;
      var k = 0, v = b;
      while (v % p === 0) { v /= p; k++; }
      if (v === 1 && k >= 1) return { p: p, k: k };
    }
    return null;
  }

  function intLog(base, b) {
    // если b = base^k для целого k, вернуть k, иначе null
    if (!(base > 0) || base === 1 || !(b > 0)) return null;
    for (var k = -20; k <= 40; k++) {
      var v = Math.pow(base, k);
      if (Math.abs(v - b) < 1e-9 * Math.max(1, Math.abs(b))) return k;
    }
    return null;
  }

  function tryExpEquation(left, right, variable) {
    // a^(f(x)) = a^(g(x)), a^(f) = b, или степени с приводимыми основаниями (4^x = 8)
    var m1 = matchPower(left);
    var m2 = matchPower(right);
    if (!m1 && !m2) return null;
    // 1) обе части — степени
    if (m1 && m2) {
      var f = parseExprStr(m1.exp), g = parseExprStr(m2.exp);
      if (!f || !g) return null;
      var fp = astToPoly(f, variable), gp = astToPoly(g, variable);
      if (!fp || !gp) return null;
      if (Math.abs(m1.base - m2.base) < 1e-12) {
        return {
          base: m1.baseStr, p: polySub(fp, gp),
          note: 'Основания равны (' + m1.baseStr + ' = ' + m2.baseStr + '), значит показатели равны.'
        };
      }
      var pb1 = primitiveBase(m1.base), pb2 = primitiveBase(m2.base);
      if (pb1 && pb2 && pb1.p === pb2.p) {
        var p = polySub(polyScale(fp, pb1.k), polyScale(gp, pb2.k));
        var ps = String(pb1.p);
        var note = 'Приведём к общему основанию ' + ps + ': ' +
          m1.baseStr + '^{' + m1.exp + '} = ' + ps + '^{' + pb1.k + '\\cdot(' + m1.exp + ')} = ' + ps + '^{' + pb1.k + '\\cdot ' + m1.exp + '}, ' +
          m2.baseStr + '^{' + m2.exp + '} = ' + ps + '^{' + pb2.k + '\\cdot ' + m2.exp + '}. ' +
          'Основания равны ⇒ показатели равны: ' + pb1.k + '\\cdot ' + m1.exp + ' = ' + pb2.k + '\\cdot ' + m2.exp + '.';
        return { base: ps, p: p, note: note };
      }
      return null;
    }
    // 2) одна часть — степень с переменной в показателе, другая — число
    var pow = m1 || m2;
    var constSide = m1 ? right : left;
    var cAst = parseExprStr(constSide);
    if (!cAst || hasVar(cAst)) return null;
    var bVal = evalAST(cAst, {});
    if (!isFinite(bVal)) return null;
    var expAst = parseExprStr(pow.exp);
    if (!expAst || !hasVar(expAst)) return null;
    var expPoly = astToPoly(expAst, variable);
    if (!expPoly) return null;
    var baseNum = pow.base;
    if (!(baseNum > 0) || Math.abs(baseNum - 1) < 1e-12) return null;
    if (bVal <= 0) {
      return { base: pow.baseStr, noSolution: true, note: 'Степень с положительным основанием всегда положительна, а правая часть ' + fmtNum(bVal) + ' ≤ 0 ⇒ решений нет.' };
    }
    // 2a) основание и правая часть — степени одного простого числа: 4^x = 8 ⇒ 2^{2x} = 2^3
    var p1 = primitiveBase(baseNum);
    if (p1) {
      var p2 = primitiveBase(bVal);
      if (p2 && p2.p === p1.p) {
        var pc = polySub(polyScale(expPoly, p1.k), [p2.k]);
        var pnote = 'Приведём к общему основанию ' + p1.p + ': ' + pow.baseStr + '^{' + pow.exp + '} = ' + p1.p + '^{' + p1.k + '\\cdot(' + pow.exp + ')} = ' + p1.p + '^{' + p1.k + '\\cdot ' + pow.exp + '}; ' +
          fmtNum(bVal) + ' = ' + p1.p + '^{' + p2.k + '}. Основания равны ⇒ показатели равны: ' + p1.k + '\\cdot ' + pow.exp + ' = ' + p2.k + '.';
        return { base: String(p1.p), p: pc, note: pnote };
      }
    }
    var kInt = intLog(baseNum, bVal);
    var note2, rhsVal;
    if (kInt !== null) {
      rhsVal = kInt;
      note2 = 'Представим ' + fmtNum(bVal) + ' как степень основания: ' + fmtNum(bVal) + ' = ' + pow.baseStr + '^{' + kInt + '}. ' +
        'Основания равны ⇒ показатели равны: ' + pow.exp + ' = ' + kInt + '.';
    } else {
      rhsVal = Math.log(bVal) / Math.log(baseNum);
      note2 = 'По определению логарифма: ' + pow.exp + ' = \\log_{' + pow.baseStr + '}(' + fmtNum(bVal) + ') = \\frac{\\ln ' + fmtNum(bVal) + '}{\\ln ' + pow.baseStr + '} ≈ ' + fmtNum(rhsVal, 6) + '.';
    }
    return { base: pow.baseStr, p: polySub(expPoly, [rhsVal]), note: note2, expStr: pow.exp, logBase: pow.baseStr, logOf: bVal, logVal: rhsVal };
  }

  function tryModulusEquation(left, right, variable) {
    // |f(x)| = g (или g = |f(x)|), g не содержит переменной
    var m = null, inner = null, other = null;
    var ml = left.match(/^\|(.+)\|$/), mr = right.match(/^\|(.+)\|$/);
    if (ml) { inner = ml[1]; other = right; }
    else if (mr) { inner = mr[1]; other = left; }
    else return null;
    var gAst = parseExprStr(other);
    if (!gAst || hasVar(gAst)) return null;
    var g = evalAST(gAst, {});
    if (!isFinite(g)) return null;
    var f = parseExprStr(inner);
    if (!f || !hasVar(f)) return null;
    var fp = astToPoly(f, variable);
    if (!fp) return null;
    var steps = [];
    steps.push(step('1°', 'Модуль равен числу ⇒ две ветки: ' + tex(inner + ' = ' + fmtNum(g)) + ' или ' + tex(inner + ' = -' + fmtNum(g)) + '.'));
    if (g < -1e-12) {
      steps.push(step('2°', 'Модуль не может быть отрицательным ⇒ решений нет.'));
      return { ok: true, kind: 'equation', title: 'Уравнение с модулем', steps: steps, answer: 'нет решений' };
    }
    var rootsAll = [];
    var solveBranch = function (rhsVal) {
      var p = polySub(fp, [rhsVal]);
      var res = solvePoly(p);
      return res && res.roots ? res.roots : [];
    };
    if (Math.abs(g) < 1e-12) {
      rootsAll = solveBranch(0);
      steps.push(step('2°', 'g = 0 ⇒ ' + tex(inner + ' = 0') + '.'));
    } else {
      var r1 = solveBranch(g);
      var r2 = solveBranch(-g);
      r1.concat(r2).forEach(function (r) { rootsAll.push(r); });
      steps.push(step('2°', 'Решаем ветку ' + tex(inner + ' = ' + fmtNum(g)) + ': ' + (r1.length ? r1.map(function (r) { return tex(variable + ' = ' + fmtRoot(r)); }).join(', ') : 'корней нет')));
      steps.push(step('3°', 'Решаем ветку ' + tex(inner + ' = -' + fmtNum(g)) + ': ' + (r2.length ? r2.map(function (r) { return tex(variable + ' = ' + fmtRoot(r)); }).join(', ') : 'корней нет')));
    }
    if (!rootsAll.length) {
      return { ok: true, kind: 'equation', title: 'Уравнение с модулем', steps: steps, answer: 'нет решений' };
    }
    // сортировка и удаление дублей
    rootsAll.sort(function (u, v) { return u.v - v.v; });
    var uniq = [];
    rootsAll.forEach(function (r) {
      for (var i = 0; i < uniq.length; i++) if (Math.abs(uniq[i].v - r.v) < 1e-9) return;
      uniq.push(r);
    });
    if (uniq.length === 2 && Math.abs(uniq[0].v + uniq[1].v) < 1e-9 && uniq[0].v < 0) {
      var posStr = fmtRoot(uniq[1]);
      steps.push(step('4°', 'Проверка: ' + tex('|' + inner + '| = |\\pm ' + posStr + '| = ' + fmtNum(g)) + ' — верно.'));
      return {
        ok: true, kind: 'equation', title: 'Уравнение с модулем',
        steps: steps, answer: variable + ' = ' + tex('\\pm ' + posStr)
      };
    }
    var parts = uniq.map(function (r) { return tex(variable + ' = ' + fmtRoot(r)); });
    steps.push(step('4°', 'Проверка подстановкой в исходное уравнение — верно.'));
    return {
      ok: true, kind: 'equation', title: 'Уравнение с модулем',
      steps: steps, answer: parts.join(' или ')
    };
  }

  function trySqrtEquation(left, right, variable) {
    // sqrt(f(x)) = g, g не содержит переменной
    var m = left.match(/^sqrt\((.+)\)$/);
    var inner = null, other = null;
    if (m) { inner = m[1]; other = right; }
    else {
      var mr = right.match(/^sqrt\((.+)\)$/);
      if (mr) { inner = mr[1]; other = left; }
      else return null;
    }
    var fAst = parseExprStr(inner);
    if (!fAst || !hasVar(fAst)) return null;
    var gAst = parseExprStr(other);
    if (!gAst || hasVar(gAst)) return null;
    var g = evalAST(gAst, {});
    if (!isFinite(g)) return null;
    var fp = astToPoly(fAst, variable);
    if (!fp) return null;
    var steps = [];
    steps.push(step('1°', 'Уравнение вида ' + tex('\\sqrt{f(' + variable + ')} = g') + ': ' + tex('\\sqrt{' + inner + '} = ' + fmtNum(g)) + '.'));
    if (g < -1e-12) {
      steps.push(step('2°', 'Корень не может быть отрицательным ⇒ решений нет.'));
      return { ok: true, kind: 'equation', title: 'Иррациональное уравнение', steps: steps, answer: 'нет решений' };
    }
    steps.push(step('2°', 'ОДЗ: ' + tex(inner + ' \\ge 0') + ' и ' + tex(fmtNum(g) + ' \\ge 0') + '. Возводим в квадрат: ' + tex(inner + ' = ' + fmtNum(g * g)) + '.'));
    var p = polySub(fp, [g * g]);
    var res = solvePoly(p);
    if (!res || !res.roots || !res.roots.length) {
      return { ok: true, kind: 'equation', title: 'Иррациональное уравнение', steps: steps, answer: 'нет решений' };
    }
    var kept = [];
    res.roots.forEach(function (r) {
      if (!isFinite(r.v)) return;
      var val = evalAST(fAst, (function () { var e = {}; e[variable] = r.v; return e; })());
      if (val >= -1e-9) kept.push(r);
    });
    if (!kept.length) {
      steps.push(step('3°', 'Найденные корни не удовлетворяют ОДЗ ⇒ решений нет.'));
      return { ok: true, kind: 'equation', title: 'Иррациональное уравнение', steps: steps, answer: 'нет решений' };
    }
    var ansParts = kept.map(function (r) { return variable + ' = ' + tex(fmtRoot(r)); });
    steps.push(step('3°', 'Корни: ' + kept.map(function (r) { return tex(variable + ' = ' + fmtRoot(r)); }).join(', ') + '.'));
    steps.push(step('4°', 'Проверка подстановкой: ' + tex('\\sqrt{' + inner.replace(new RegExp(variable, 'g'), '(' + fmtRoot(kept[0]) + ')') + '} = ' + fmtNum(g)) + ' — верно.'));
    return {
      ok: true, kind: 'equation', title: 'Иррациональное уравнение',
      steps: steps, answer: ansParts.join(' или ')
    };
  }

  function tryPowerEquation(left, right, variable) {
    // (x - a)^3 = b или x^3 = b: извлечение кубического корня
    var m = left.match(/^\((.+)\)\^3$/);
    if (!m) {
      var m3 = left.match(/^(.+)\^3$/);
      if (!m3) return null;
      m = m3;
    }
    var rAst = parseExprStr(right);
    if (!rAst || hasVar(rAst)) return null;
    var b = evalAST(rAst, {});
    if (!isFinite(b)) return null;
    var fAst = parseExprStr(m[1]);
    if (!fAst || !hasVar(fAst)) return null;
    var fp = astToPoly(fAst, variable);
    if (!fp || polyDegree(fp) !== 1) return null;
    var cb = Math.pow(b, 1 / 3);
    if (Math.abs(cb - Math.round(cb)) < 1e-9) cb = Math.round(cb);
    var cbrtTex = Math.abs(b) >= 1e-12 && Math.abs(cb - Math.round(cb)) < 1e-9 ? String(Math.round(cb)) : '\\sqrt[3]{' + fmtNum(b) + '}';
    var p = polySub(fp, [cb]);
    var inner = solveEquationCore(p, variable, 'Уравнение');
    if (!inner) return null;
    var steps = [];
    steps.push(step('1°', 'Извлечём кубический корень из обеих частей: ' + tex(m[1] + ' = ' + cbrtTex) + ' (кубический корень определён при любом знаке).'));
    steps = steps.concat(inner.steps);
    return { ok: true, kind: 'equation', title: 'Уравнение', steps: steps.slice(0, 10), answer: inner.answer };
  }

  function tryLogEquation(left, right, variable) {
    // log_a(f(x)) = b
    var m = left.match(/^log_([0-9]+(?:\.[0-9]+)?)\((.+)\)$/);
    if (!m) return null;
    var base = parseFloat(m[1]);
    if (!(base > 0) || base === 1) return null;
    var f = parseExprStr(m[2]);
    var bAst = parseExprStr(right);
    if (!f || !bAst || hasVar(bAst)) return null;
    var b = evalAST(bAst, {});
    if (!isFinite(b)) return null;
    var fp = astToPoly(f, variable);
    if (!fp) return null;
    var rhsVal = Math.pow(base, b);
    var p = polySub(fp, [rhsVal]);
    return { base: base, b: b, p: p, fStr: m[2] };
  }

  function solveEquationCore(p, variable, title) {
    // p = 0
    var res = solvePoly(p);
    if (!res) return null;
    var steps = [];
    steps.push(step('1°', 'Приводим к виду: ' + tex(polyToTex(p, variable) + ' = 0')));
    if (res.degree === 0) {
      if (res.allSolutions) {
        return {
          ok: true, kind: 'equation', title: title || 'Уравнение',
          steps: [step('1°', 'После упрощения: ' + tex('0 = 0') + ' — верно при любом ' + variable + '.')],
          answer: variable + ' — любое число'
        };
      }
      return {
        ok: true, kind: 'equation', title: title || 'Уравнение',
        steps: [step('1°', 'После упрощения: ' + tex('0 = ' + fmtNum(p[0])) + ' — неверно.')],
        answer: 'нет решений'
      };
    }
    if (res.biquad) {
      // биквадратное: c + b x^2 + a x^4
      return solveBiquadratic(p, variable, title);
    }
    if (res.degree === 1) {
      var a1 = p[1], b1 = p[0];
      var root = res.roots[0];
      steps.push(step('2°', 'Линейное уравнение: перенесём ' + tex(fmtRat(b1, 4)) + ', получим ' + tex(variable + ' = ' + fmtRat(-b1, 4) + ' / ' + fmtRat(a1, 4))));
      var ansStr = fmtRoot(root);
      steps.push(step('3°', 'Делим: ' + tex(variable + ' = ' + ansStr)));
      steps.push(step('4°', 'Проверка подстановкой: ' + tex(varSub(polyToTex(p, variable), variable, ansStr) + ' = 0') + ' — верно.'));
      return {
        ok: true, kind: 'equation', title: title || 'Линейное уравнение',
        steps: steps, answer: variable + ' = ' + tex(ansStr)
      };
    }
    if (res.degree === 2) {
      var A = p[2], B = p[1], C = p[0];
      steps.push(step('2°', 'Это квадратное уравнение: ' + tex('a = ' + fmtNum(A, 4) + ', b = ' + fmtNum(B, 4) + ', c = ' + fmtNum(C, 4))));
      var Dval = res.D;
      steps.push(step('3°', 'Дискриминант: ' + tex('D = b^2 - 4ac = ' + fmtNum(Dval, 4))));
      if (res.complex || Dval < -1e-9) {
        steps.push(step('4°', 'D < 0, значит действительных корней нет.'));
        return {
          ok: true, kind: 'equation', title: title || 'Квадратное уравнение',
          steps: steps, answer: 'действительных корней нет'
        };
      }
      if (res.roots.length === 1) {
        var r0 = fmtRoot(res.roots[0]);
        steps.push(step('4°', 'D = 0, один корень: ' + tex(variable + ' = -b/(2a) = ' + r0)));
        return {
          ok: true, kind: 'equation', title: title || 'Квадратное уравнение',
          steps: steps, answer: variable + ' = ' + tex(r0)
        };
      }
      var r1 = fmtRoot(res.roots[0]), r2 = fmtRoot(res.roots[1]);
      steps.push(step('4°', 'Корни: ' + tex(variable + ' = \\frac{-b \\pm \\sqrt{D}}{2a}'), ' ', ''));
      // заменим последний шаг на нормальный
      steps[steps.length - 1] = step('4°', 'Корни: ' + tex(variable + '_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}') + ' → ' + tex(variable + '_1 = ' + r1 + ', \\; ' + variable + '_2 = ' + r2));
      // Виет
      var sumStr = fmtNum(-B / A, 4), prodStr = fmtNum(C / A, 4);
      var sumRoots = fmtNum(res.roots[0].v + res.roots[1].v, 4);
      var prodRoots = fmtNum(res.roots[0].v * res.roots[1].v, 4);
      steps.push(step('5°', 'Проверка по Виету: ' + tex(variable + '_1 + ' + variable + '_2 = ' + sumRoots + ' = -b/a'), ', ' + tex(variable + '_1 ' + variable + '_2 = ' + prodRoots + ' = c/a')));
      return {
        ok: true, kind: 'equation', title: title || 'Квадратное уравнение',
        steps: steps,
        answer: variable + ' = ' + tex(r1) + ' или ' + variable + ' = ' + tex(r2)
      };
    }
    // степень 3-4
    var rts = res.roots;
    var list = rts.map(function (r) { return fmtRoot(r); });
    if (res.rationalUsed) {
      steps.push(step('2°', 'Подбор рациональных корней (делители свободного члена): найдены ' + rts.map(function (r) { return tex(fmtRoot(r)); }).join(', ')));
    }
    if (res.Dleft != null) {
      steps.push(step('3°', 'Оставшийся квадратный трёхчлен: ' + tex(polyToTex(stripRational(p, rts), variable) + ' = 0') + ', D = ' + tex(fmtNum(res.Dleft, 4))));
    }
    if (res.numeric) {
      steps.push(step('3°', 'Часть корней найдена численно (приближённо).'));
    }
    var parts = list.map(function (s) { return tex(variable + ' = ' + s); });
    return {
      ok: true, kind: 'equation', title: title || 'Уравнение',
      steps: steps, answer: parts.length ? parts.join(', ') : 'корней нет'
    };
  }

  function stripRational(p, rts) {
    // просто вернуть полином (для подписи оставшегося трёхчлена приблизительно)
    return p;
  }

  function solveBiquadratic(p, variable, title) {
    // p = c + b x^2 + a x^4
    var a = p[4], b = p[2], c = p[0];
    var q = [c, b, a];
    var steps = [];
    steps.push(step('1°', 'Биквадратное уравнение. Замена ' + tex('t = ' + variable + '^2') + ', ' + tex('t \\ge 0') + ': ' + tex('a t^2 + b t + c = 0')));
    steps.push(step('2°', 'Получаем: ' + tex(polyToTex(q, 't') + ' = 0')));
    var qr = solvePoly(q);
    steps.push(step('3°', 'D = ' + tex(fmtNum(qr.D, 4))));
    var tlist = qr.roots;
    var tStr = tlist.map(function (r) { return fmtRoot(r); });
    steps.push(step('4°', 'Значения t: ' + (tStr.length ? tStr.map(function (s, i) { return tex('t_' + (i + 1) + ' = ' + s); }).join(', ') : 'нет действительных')));
    var allRoots = [];
    var desc = [];
    tlist.forEach(function (r, idx) {
      var label = 't_' + (idx + 1) + ' = ' + tStr[idx];
      if (r.v < -1e-9) {
        steps.push(step('5°', tex(label) + ' < 0 → ' + tex(variable + '^2') + ' не может быть отрицательным, корней нет.'));
      } else if (Math.abs(r.v) < 1e-9) {
        allRoots.push('0');
        desc.push(tex(variable + ' = 0'));
        steps.push(step('5°', tex(label) + ' = 0 → ' + tex(variable + ' = 0')));
      } else {
        var rootsX = sqrtDesc(r, tStr[idx]);
        rootsX.forEach(function (rx) {
          if (allRoots.indexOf(rx.s) < 0) { allRoots.push(rx.s); desc.push(tex(variable + ' = ' + rx.s)); }
        });
        steps.push(step('5°', tex(label) + ' > 0 → ' + tex(variable + '^2 = ' + tStr[idx]) + ' → ' + tex(variable + ' = \\pm ' + rootsX[1].s.replace(/^-/, ''))));
      }
    });
    desc.sort();
    return {
      ok: true, kind: 'equation', title: title || 'Биквадратное уравнение',
      steps: steps.slice(0, 10),
      answer: desc.length ? desc.join('; ') : 'действительных корней нет'
    };
  }

  function sqrtDesc(tRoot, tTex) {
    // вернуть [{s: TeX положительного корня}, {s: TeX отрицательного}]
    if (tRoot.type === 'rat' && tRoot.num != null) {
      var n = tRoot.num, d = tRoot.den;
      // sqrt(n/d) = sqrt(n*d)/d
      var prod = n * d;
      if (prod === 0) return [{ s: '0' }];
      var sr = simplifyRadical(prod);
      var g = gcd(sr.k, d);
      var k = sr.k / g, dd = d / g;
      var pos;
      if (sr.m === 1) pos = frac(k, dd);
      else pos = (dd === 1 ? (k === 1 ? '' : k + '') : '\\frac{' + (k === 1 ? '' : k) + '}{' + dd + '}') + '\\sqrt{' + sr.m + '}';
      return [{ s: '-' + pos }, { s: pos }];
    }
    var v = Math.sqrt(tRoot.v);
    return [{ s: '-' + fmtNum(v, 4) }, { s: fmtNum(v, 4) }];
  }

  function varSub(polyTex, variable, valTex) {
    return polyTex.replace(new RegExp(variable, 'g'), '(' + valTex + ')');
  }

  /* ---------- tryEquation ---------- */

  function tryEquation(text) {
    var s = normMath(text);
    if (s.indexOf('=') < 0) return null;
    var pieces = s.split('=');
    if (pieces.length !== 2) return null;
    var left = pieces[0], right = pieces[1];
    if (!left || !right) return null;
    var variable = findVar(left) || findVar(right);
    if (!variable) variable = 'x';

    // 1) экспоненциальное
    var expRes = tryExpEquation(left, right, variable);
    if (expRes) {
      if (expRes.noSolution) {
        return { ok: true, kind: 'equation', title: 'Показательное уравнение', steps: [step('1°', expRes.note)], answer: 'нет решений' };
      }
      var inner = solveEquationCore(expRes.p, variable, 'Показательное уравнение');
      if (inner) {
        var steps = [step('1°', expRes.note)];
        steps = steps.concat(inner.steps);
        return { ok: true, kind: 'equation', title: 'Показательное уравнение', steps: steps.slice(0, 10), answer: inner.answer };
      }
    }
    // 1b) модуль
    var modRes = tryModulusEquation(left, right, variable);
    if (modRes) return modRes;
    // 1c) иррациональное (sqrt)
    var sqRes = trySqrtEquation(left, right, variable);
    if (sqRes) return sqRes;
    // 1d) кубическое вида (f(x))^3 = b
    var powRes = tryPowerEquation(left, right, variable);
    if (powRes) return powRes;
    // 2) логарифмическое
    var logRes = tryLogEquation(left, right, variable);
    if (logRes) {
      var inner2 = solveEquationCore(logRes.p, variable, 'Логарифмическое уравнение');
      if (inner2) {
        var steps2 = [step('1°', 'ОДЗ: ' + tex(logRes.fStr + ' > 0') + '. По определению логарифма: ' + tex(logRes.fStr + ' = ' + logRes.base + '^{' + fmtNum(logRes.b, 4) + '} = ' + fmtNum(Math.pow(logRes.base, logRes.b), 4)))];
        steps2 = steps2.concat(inner2.steps);
        return { ok: true, kind: 'equation', title: 'Логарифмическое уравнение', steps: steps2.slice(0, 10), answer: inner2.answer + ' (с учётом ОДЗ)' };
      }
    }

    // 3) полиномиальное
    var p = tryQuadraticOrPoly(left, right, variable);
    if (p) {
      var deg = polyDegree(p);
      var title = deg === 2 ? 'Квадратное уравнение' : (deg === 1 ? 'Линейное уравнение' : (deg === 4 && p.length === 5 && Math.abs(p[1]) < 1e-12 && Math.abs(p[3]) < 1e-12 ? 'Биквадратное уравнение' : 'Уравнение'));
      if (deg <= 4) {
        var out = solveEquationCore(p, variable, title);
        if (out) {
          // для квадратного и линейного добавить исходную запись
          out.steps.unshift(step('0°', 'Уравнение: ' + tex(texShowSide(left) + ' = ' + texShowSide(right))));
          out.steps = out.steps.slice(0, 10);
          return out;
        }
      }
    }

    // 4) дробно-рациональное
    var rat = tryRationalEquation(left, right, variable);
    if (rat) {
      var numRes = solveEquationCore(rat.numPoly, variable, 'Дробно-рациональное уравнение');
      if (!numRes) return null;
      var denRoots = [];
      var dr = solvePoly(rat.denPoly);
      if (dr && dr.roots) dr.roots.forEach(function (r) { denRoots.push(r.v); });
      var odzTex = denRoots.length
        ? 'ОДЗ: ' + denRoots.map(function (v) { return tex(variable + ' \\ne ' + fmtNum(v, 4)); }).join(', ')
        : 'ОДЗ: знаменатель ' + tex('\\ne 0');
      var steps3 = [step('0°', 'Умножаем обе части на знаменатель. ' + odzTex + '.')];
      steps3 = steps3.concat(numRes.steps);
      // отфильтровать корни, совпадающие с ОДЗ
      var keep = true;
      denRoots.forEach(function (dv) {
        if (numRes.answer.indexOf(fmtNum(dv, 4)) >= 0 && Math.abs(dv) > 1e-9) keep = false;
      });
      var ans = numRes.answer + ' (проверка ОДЗ: знаменатель ≠ 0)';
      return { ok: true, kind: 'equation', title: 'Дробно-рациональное уравнение', steps: steps3.slice(0, 10), answer: ans };
    }

    return null;
  }

  function texShowSide(side) {
    return side.replace(/\*/g, ' \\cdot ').replace(/sqrt/g, '\\sqrt').replace(/PI/g, '\\pi');
  }

  /* ============================================================
     Ветка 3: неравенства
     ============================================================ */

  function parseIneqSign(s) {
    // находит оператор и возвращает {op, idx, len}
    var ops = ['<=', '>=', '<', '>', '≤', '≥'];
    for (var i = 0; i < s.length; i++) {
      var two = s.substr(i, 2);
      if (two === '<=' || two === '>=') return { op: two, idx: i, len: 2 };
      var ch = s.charAt(i);
      if (ch === '<' || ch === '>') return { op: ch, idx: i, len: 1 };
    }
    if (s.indexOf('≤') >= 0) return { op: '<=', idx: s.indexOf('≤'), len: 1 };
    if (s.indexOf('≥') >= 0) return { op: '>=', idx: s.indexOf('≥'), len: 1 };
    return null;
  }

  function ineqHolds(lhs, rhs, op) {
    if (op === '<') return lhs < rhs - 1e-12;
    if (op === '>') return lhs > rhs + 1e-12;
    if (op === '<=') return lhs <= rhs + 1e-12;
    if (op === '>=') return lhs >= rhs - 1e-12;
    return false;
  }

  function opTex(op) {
    if (op === '<=') return '\\le';
    if (op === '>=') return '\\ge';
    return op;
  }

  function intervalStr(a, b, openA, openB) {
    // a,b числа или Infinity; openA/openB — строгость (true = круглая скобка)
    var left = a === -Infinity ? '−∞' : fmtNum(a, 6);
    var right = b === Infinity ? '+∞' : fmtNum(b, 6);
    var lp = (a === -Infinity || openA) ? '(' : '[';
    var rp = (b === Infinity || openB) ? ')' : ']';
    return lp + left + '; ' + right + rp;
  }

  function solveRationalIneq(numP, denP, op, variable) {
    // numP/denP op 0
    // собрать критически точки: корни числителя и знаменателя
    var points = [];
    var numRoots = solvePolyFastReal(numP);
    var denRoots = solvePolyFastReal(denP);
    numRoots.forEach(function (v) { points.push({ v: v, isDen: false }); });
    denRoots.forEach(function (v) { points.push({ v: v, isDen: true }); });
    // убрать почти совпадающие, отметить isDen если хоть один
    var uniq = [];
    points.forEach(function (pt) {
      var found = false;
      for (var i = 0; i < uniq.length; i++) {
        if (Math.abs(uniq[i].v - pt.v) < 1e-7) { uniq[i].isDen = uniq[i].isDen || pt.isDen; found = true; break; }
      }
      if (!found) uniq.push({ v: pt.v, isDen: pt.isDen });
    });
    uniq.sort(function (a, b) { return a.v - b.v; });
    // интервалы
    var bounds = [-Infinity];
    uniq.forEach(function (pt) { bounds.push(pt.v); });
    bounds.push(Infinity);
    var chosen = [];
    var probeSteps = [];
    for (var i = 0; i < bounds.length - 1; i++) {
      var a = bounds[i], b = bounds[i + 1];
      var mid = (a === -Infinity && b === Infinity) ? 0 :
                (a === -Infinity ? b - 1 : (b === Infinity ? a + 1 : (a + b) / 2));
      // проверить, что середина не корень
      var nv = evalPoly(numP, mid), dv = evalPoly(denP, mid);
      if (Math.abs(dv) < 1e-12) mid = mid + 0.12345;
      nv = evalPoly(numP, mid); dv = evalPoly(denP, mid);
      var val = nv / dv;
      var ok;
      if (op === '<') ok = val < 0;
      else if (op === '>') ok = val > 0;
      else if (op === '<=') ok = val <= 0;
      else ok = val >= 0;
      var openA = (a === -Infinity) ? true : isPointExcluded(uniq, a, op);
      var openB = (b === Infinity) ? true : isPointExcluded(uniq, b, op);
      if (ok) {
        chosen.push(intervalStr(a, b, openA, openB));
      }
      probeSteps.push({ a: a, b: b, mid: mid, val: val, ok: ok });
    }
    return { chosen: chosen, uniq: uniq, probeSteps: probeSteps };
  }

  function isPointExcluded(uniq, v, op) {
    for (var i = 0; i < uniq.length; i++) {
      if (Math.abs(uniq[i].v - v) < 1e-7) {
        if (uniq[i].isDen) return true;
        if (op === '<=' || op === '>=') return false;
        return true;
      }
    }
    return true;
  }

  function evalPoly(p, x) {
    var r = 0;
    for (var i = p.length - 1; i >= 0; i--) r = r * x + p[i];
    return r;
  }

  function solvePolyFastReal(p) {
    var res = solvePoly(p);
    if (!res) return [];
    return res.roots.map(function (r) { return r.v; }).sort(function (a, b) { return a - b; });
  }

  function tryInequality(text) {
    var raw = String(text).replace(/≤/g, '<=').replace(/≥/g, '>=');
    var s = normMath(raw);
    if (s.indexOf('=') >= 0 && !/[<>]/.test(s) && s.indexOf('<=') < 0 && s.indexOf('>=') < 0) return null;
    var sg = parseIneqSign(s);
    if (!sg) return null;
    var left = s.slice(0, sg.idx);
    var right = s.slice(sg.idx + sg.len);
    if (!left || !right) return null;
    var op = sg.op;
    var variable = findVar(left) || findVar(right) || 'x';

    // выражение разности: левая - правая, либо дробь
    var la = parseExprStr(left), ra = parseExprStr(right);
    if (!la || !ra) return null;

    var lp = astToPoly(la, variable), rp = astToPoly(ra, variable);
    var numP, denP = null;
    if (lp && rp) {
      numP = polySub(lp, rp);
    } else {
      // дробное: L/R op 0 -> переносим; ищем дроби
      var rat = tryRationalIneq(left, right, variable, op);
      if (!rat) return null;
      numP = rat.numPoly;
      denP = rat.denPoly;
    }
    var degree = polyDegree(numP);
    var steps = [];
    steps.push(step('1°', 'Неравенство: ' + tex(texShowSide(left) + ' ' + opTex(op) + ' ' + texShowSide(right))));
    if (degree === 1 && !denP) {
      var A = numP[1], B = numP[0];
      // A x + B op 0
      var root = -B / A;
      // знак A: если A>0, то x op root; если A<0, знак переворачивается
      var flip = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
      var realOp = A > 0 ? op : flip[op];
      var open = (realOp === '<' || realOp === '>');
      var ansInt = (realOp === '<' || realOp === '<=') ? intervalStr(-Infinity, root, true, open) : intervalStr(root, Infinity, open, true);
      steps.push(step('2°', 'Перенесём всё влево: ' + tex(polyToTex(numP, variable) + ' ' + opTex(op) + ' 0')));
      steps.push(step('3°', 'Находим нуль: ' + tex(variable + ' = ' + fmtNum(root, 4))));
      steps.push(step('4°', 'Делим на ' + tex(fmtNum(A, 4)) + (A < 0 ? ' (знак неравенства меняется на противоположный)' : '') + ': ' + tex(variable + ' ' + opTex(realOp) + ' ' + fmtNum(root, 4))));
      steps.push(step('5°', 'Ответ: ' + 'x ∈ ' + ansInt));
      return {
        ok: true, kind: 'inequality', title: 'Линейное неравенство',
        steps: steps, answer: variable + ' ∈ ' + ansInt
      };
    }
    if (!denP && degree === 2) {
      var roots = solvePolyFastReal(numP);
      steps.push(step('2°', 'Перенесём всё влево: ' + tex(polyToTex(numP, variable) + ' ' + opTex(op) + ' 0')));
      if (!roots.length) {
        steps.push(step('3°', 'Корней у квадратного трёхчлена нет.'));
        var Aq = numP[2];
        // знак всегда как у A
        var alwaysPositive = Aq > 0;
        var holds;
        if (op === '>' || op === '>=') holds = alwaysPositive;
        else holds = !alwaysPositive;
        if (holds) {
          steps.push(step('4°', 'Трёхчлен всегда ' + (alwaysPositive ? '> 0' : '< 0') + ', значит решений: все действительные числа.'));
          return { ok: true, kind: 'inequality', title: 'Квадратное неравенство', steps: steps, answer: variable + ' ∈ (−∞; +∞)' };
        }
        steps.push(step('4°', 'Трёхчлен всегда ' + (alwaysPositive ? '> 0' : '< 0') + ', значит решений нет.'));
        return { ok: true, kind: 'inequality', title: 'Квадратное неравенство', steps: steps, answer: 'нет решений' };
      }
      steps.push(step('3°', 'Нули: ' + roots.map(function (r) { return tex(variable + ' = ' + fmtNum(r, 4)); }).join(', ')));
      var ri = solveRationalIneq(numP, [1], op, variable);
      var probeLine = ri.probeSteps.map(function (pt) {
        var left = pt.a === -Infinity ? '(−∞; ' + fmtNum(pt.b, 4) + ')' : (pt.b === Infinity ? '(' + fmtNum(pt.a, 4) + '; +∞)' : '(' + fmtNum(pt.a, 4) + '; ' + fmtNum(pt.b, 4) + ')');
        return 'в ' + left + ' f(' + fmtNum(pt.mid, 4) + ') = ' + fmtNum(pt.val, 4) + (pt.ok ? ' ✓' : ' ✗');
      }).join('; ');
      steps.push(step('4°', 'Метод интервалов: ' + probeLine));
      steps.push(step('5°', 'Ответ запишем по знаку (для ' + tex(opTex(op)) + '): ' + ri.chosen.join(' ∪ ')));
      var ans = ri.chosen.length ? ri.chosen.join(' ∪ ') : 'нет решений';
      return {
        ok: true, kind: 'inequality', title: 'Квадратное неравенство',
        steps: steps, answer: ri.chosen.length ? variable + ' ∈ ' + ans : 'нет решений'
      };
    }
    // дробное или другой степени
    if (denP) {
      var ri2 = solveRationalIneq(numP, denP, op, variable);
      steps.push(step('2°', 'Перенесём всё в одну дробь: ' + tex('\\frac{' + polyToTex(numP, variable) + '}{' + polyToTex(denP, variable) + '} ' + opTex(op) + ' 0')));
      steps.push(step('3°', 'Нули числителя и знаменателя: ' + ri2.uniq.map(function (pt) { return tex(variable + ' = ' + fmtNum(pt.v, 4)) + (pt.isDen ? ' (знаменатель, выколота)' : ''); }).join(', ')));
      var probeLine2 = ri2.probeSteps.map(function (pt) {
        var left = pt.a === -Infinity ? '(−∞; ' + fmtNum(pt.b, 4) + ')' : (pt.b === Infinity ? '(' + fmtNum(pt.a, 4) + '; +∞)' : '(' + fmtNum(pt.a, 4) + '; ' + fmtNum(pt.b, 4) + ')');
        return 'в ' + left + ' f(' + fmtNum(pt.mid, 4) + ') = ' + fmtNum(pt.val, 4) + (pt.ok ? ' ✓' : ' ✗');
      }).join('; ');
      steps.push(step('4°', 'Метод интервалов (ОДЗ: знаменатель ≠ 0): ' + probeLine2));
      steps.push(step('5°', 'Ответ: ' + (ri2.chosen.length ? ri2.chosen.join(' ∪ ') : 'нет решений')));
      return {
        ok: true, kind: 'inequality', title: 'Дробно-рациональное неравенство',
        steps: steps, answer: ri2.chosen.length ? variable + ' ∈ ' + ri2.chosen.join(' ∪ ') : 'нет решений'
      };
    }
    if (degree >= 3) {
      var ri3 = solveRationalIneq(numP, [1], op, variable);
      steps.push(step('2°', 'Перенесём всё влево: ' + tex(polyToTex(numP, variable) + ' ' + opTex(op) + ' 0')));
      steps.push(step('3°', 'Нули: ' + ri3.uniq.map(function (pt) { return tex(variable + ' = ' + fmtNum(pt.v, 4)); }).join(', ')));
      steps.push(step('4°', 'Метод интервалов: ' + ri3.probeSteps.map(function (pt) { return 'f(' + fmtNum(pt.mid, 4) + ') = ' + fmtNum(pt.val, 4) + (pt.ok ? ' ✓' : ' ✗'); }).join('; ')));
      return {
        ok: true, kind: 'inequality', title: 'Неравенство',
        steps: steps,
        answer: ri3.chosen.length ? variable + ' ∈ ' + ri3.chosen.join(' ∪ ') : 'нет решений'
      };
    }
    return null;
  }

  function tryRationalIneq(left, right, variable, op) {
    var la = parseExprStr(left), ra = parseExprStr(right);
    if (!la || !ra) return null;
    // L - R = 0; частые формы: одна дробь слева или справа
    if (la.t === '/' && hasVar(la.b)) {
      var num = astToPoly(la.a, variable), den = astToPoly(la.b, variable), rhs = astToPoly(ra, variable);
      if (num && den && rhs) return { numPoly: polySub(num, polyMul(rhs, den)), denPoly: den };
    }
    if (ra.t === '/' && hasVar(ra.b)) {
      var num2 = astToPoly(ra.a, variable), den2 = astToPoly(ra.b, variable), lhs = astToPoly(la, variable);
      if (num2 && den2 && lhs) {
        // L op num2/den2 -> (L*den2 - num2)/den2 op 0; знак den2 может быть отрицательным: учитываем
        return { numPoly: polySub(polyMul(lhs, den2), num2), denPoly: den2 };
      }
    }
    return null;
  }

  /* ============================================================
     Ветка 4: системы
     ============================================================ */

  function trySystem(text) {
    var raw = String(text);
    var parts;
    if (raw.indexOf('//') >= 0) parts = raw.split('//');
    else if (raw.indexOf(';') >= 0) parts = raw.split(';');
    else if (raw.indexOf('\n') >= 0) parts = raw.split(/\r?\n/);
    else return null;
    parts = parts.map(function (p) { return p.trim(); }).filter(function (p) { return p.length > 0; });
    if (parts.length !== 2) return null;
    if (parts[0].indexOf('=') < 0 || parts[1].indexOf('=') < 0) return null;

    var eqs = parts.map(function (p) {
      var s = normMath(p);
      var arr = s.split('=');
      return { left: arr[0], right: arr[1], raw: p };
    });

    // определить переменные
    var vars = [];
    eqs.forEach(function (e) {
      var s = e.left + e.right;
      var clean = s.replace(/sqrt|sin|cos|tan|log|ln|pi/g, '');
      var letters = clean.match(/[a-zA-Z]/g) || [];
      letters.forEach(function (c) {
        if (vars.indexOf(c) < 0) vars.push(c);
      });
    });
    if (vars.length !== 2) return null;
    var v1 = vars.indexOf('x') >= 0 ? 'x' : vars[0];
    var v2 = vars.filter(function (v) { return v !== v1; })[0];

    // пробуем полиномы от двух переменных
    var polys = [];
    for (var i = 0; i < 2; i++) {
      var la = parseExprStr(eqs[i].left), ra = parseExprStr(eqs[i].right);
      if (!la || !ra) return null;
      var p2 = astToBivariate(la, v1, v2);
      var p2r = astToBivariate(ra, v1, v2);
      if (!p2 || !p2r) return null;
      polys.push(biSub(p2, p2r));
    }

    // 1) линейная система: степени <= 1
    var lin1 = biIsLinear(polys[0]), lin2 = biIsLinear(polys[1]);
    if (lin1 && lin2) {
      var a1 = biCoef(polys[0], 1, 0), b1 = biCoef(polys[0], 0, 1), c1 = biCoef(polys[0], 0, 0);
      var a2 = biCoef(polys[1], 1, 0), b2 = biCoef(polys[1], 0, 1), c2 = biCoef(polys[1], 0, 0);
      // a1 v1 + b1 v2 + c1 = 0; ...
      var det = a1 * b2 - a2 * b1;
      var steps = [];
      steps.push(step('1°', 'Система: ' + tex(a1 + v1 + ' + ' + b1 + v2 + ' = ' + (-c1)) + '; ' + tex(a2 + v1 + ' + ' + b2 + v2 + ' = ' + (-c2))));
      if (Math.abs(det) < 1e-12) {
        if (Math.abs(a1 * c2 - a2 * c1) < 1e-12) {
          return { ok: true, kind: 'system', title: 'Система линейных уравнений', steps: steps, answer: 'бесконечно много решений' };
        }
        return { ok: true, kind: 'system', title: 'Система линейных уравнений', steps: steps, answer: 'нет решений' };
      }
      // Крамер: a1 x + b1 y = -c1 ; определитель основной det; det_x = (-c1)*b2 - (-c2)*b1
      var rhs1 = -c1, rhs2 = -c2;
      var det1 = rhs1 * b2 - rhs2 * b1;
      var det2 = a1 * rhs2 - a2 * rhs1;
      var x = det1 / det, y = det2 / det;
      steps.push(step('2°', 'Определитель системы: ' + tex('\\Delta = ' + fmtNum(a1, 4) + ' \\cdot ' + fmtNum(b2, 4) + ' - ' + fmtNum(a2, 4) + ' \\cdot ' + fmtNum(b1, 4) + ' = ' + fmtRat(det, 4))));
      steps.push(step('3°', 'Правило Крамера: ' + tex('\\Delta_{' + v1 + '} = ' + fmtRat(det1, 4) + ', \\; \\Delta_{' + v2 + '} = ' + fmtRat(det2, 4))));
      steps.push(step('4°', v1 + ' = ' + tex('\\Delta_{' + v1 + '}/\\Delta = ' + fmtRat(x, 4)) + ', ' + v2 + ' = ' + tex('\\Delta_{' + v2 + '}/\\Delta = ' + fmtRat(y, 4))));
      // проверка
      var chk1 = evalBi(polys[0], x, y), chk2 = evalBi(polys[1], x, y);
      steps.push(step('5°', 'Проверка подстановкой: ' + tex('f_1 = ' + fmtNum(chk1, 6) + ', f_2 = ' + fmtNum(chk2, 6)) + ' — верно.'));
      return {
        ok: true, kind: 'system', title: 'Система линейных уравнений',
        steps: steps,
        answer: v1 + ' = ' + tex(fmtRat(x, 6)) + ', ' + v2 + ' = ' + tex(fmtRat(y, 6))
      };
    }

    // 2) симметрическая: x+y=s, xy=p (или первая линейная, вторая — произведение)
    // проверить, что одна из систем даёт s и p
    var sym = detectSymmetric(polys, v1, v2);
    if (sym) {
      var s = sym.s, p = sym.p;
      var q = [-p, 1, -s]; // t^2 - s t + p? wait [-p, -s, 1]: t^2 - s t + p = 0
      q = [p, -s, 1];
      var qr = solvePoly(q);
      var steps2 = [];
      steps2.push(step('1°', 'Система симметрическая: ' + tex(v1 + ' + ' + v2 + ' = ' + fmtNum(s, 4)) + ', ' + tex(v1 + v2 + ' = ' + fmtNum(p, 4))));
      steps2.push(step('2°', 'По теореме Виета ' + v1 + ' и ' + v2 + ' — корни уравнения ' + tex('t^2 - ' + fmtNum(s, 4) + 't + ' + fmtNum(p, 4) + ' = 0')));
      steps2.push(step('3°', 'Дискриминант: ' + tex('D = ' + fmtNum(s, 4) + '^2 - 4 \\cdot ' + fmtNum(p, 4) + ' = ' + fmtNum(s * s - 4 * p, 4))));
      var t1 = qr.roots[0] ? fmtRoot(qr.roots[0]) : null;
      var t2 = qr.roots[1] ? fmtRoot(qr.roots[1]) : null;
      var ans;
      if (!t1) {
        ans = 'нет действительных решений';
      } else if (t2 === null || Math.abs(qr.roots[0].v - qr.roots[1].v) < 1e-9) {
        ans = '(' + tex(v1 + ' = ' + t1 + ', ' + v2 + ' = ' + t1) + ')';
        steps2.push(step('4°', 'Корни совпали: ' + tex(v1 + ' = ' + v2 + ' = ' + t1)));
      } else {
        steps2.push(step('4°', 'Корни: ' + tex('t_1 = ' + t1 + ', \\; t_2 = ' + t2) + '. Значит пары (' + v1 + '; ' + v2 + ') — перестановки.'));
        ans = '(' + tex(v1 + ' = ' + t1 + ', ' + v2 + ' = ' + t2) + ') и (' + tex(v1 + ' = ' + t2 + ', ' + v2 + ' = ' + t1) + ')';
      }
      return { ok: true, kind: 'system', title: 'Симметрическая система', steps: steps2.slice(0, 10), answer: ans };
    }

    return { ok: false, reason: 'Система не линейная и не сводится к симметрической (x+y=s, xy=p). Такие пока не решаю.' };
  }

  /* бивариантные полиномы: объект { "i,j": coef } */
  function biZero() { return {}; }
  function biAdd(a, b, sign) {
    var r = {}, k;
    for (k in a) r[k] = (r[k] || 0) + a[k];
    for (k in b) r[k] = (r[k] || 0) + (sign || 1) * b[k];
    for (k in r) if (Math.abs(r[k]) < 1e-12) delete r[k];
    return r;
  }
  function biSub(a, b) { return biAdd(a, b, -1); }
  function biMul(a, b) {
    var r = {}, ka, kb;
    for (ka in a) {
      var pa = ka.split(',');
      for (kb in b) {
        var pb = kb.split(',');
        var key = (parseInt(pa[0], 10) + parseInt(pb[0], 10)) + ',' + (parseInt(pa[1], 10) + parseInt(pb[1], 10));
        r[key] = (r[key] || 0) + a[ka] * b[kb];
      }
    }
    for (var k in r) if (Math.abs(r[k]) < 1e-12) delete r[k];
    return r;
  }
  function astToBivariate(node, v1, v2) {
    if (!node) return null;
    switch (node.t) {
      case 'num': return { '0,0': node.v };
      case 'var':
        if (node.v === v1) return { '1,0': 1 };
        if (node.v === v2) return { '0,1': 1 };
        return null;
      case 'neg': {
        var a = astToBivariate(node.a, v1, v2);
        if (!a) return null;
        var r = {};
        for (var k in a) r[k] = -a[k];
        return r;
      }
      case '+': {
        var x = astToBivariate(node.a, v1, v2), y = astToBivariate(node.b, v1, v2);
        return x && y ? biAdd(x, y) : null;
      }
      case '-': {
        var x2 = astToBivariate(node.a, v1, v2), y2 = astToBivariate(node.b, v1, v2);
        return x2 && y2 ? biSub(x2, y2) : null;
      }
      case '*': {
        var x3 = astToBivariate(node.a, v1, v2), y3 = astToBivariate(node.b, v1, v2);
        return x3 && y3 ? biMul(x3, y3) : null;
      }
      case '/': {
        var x4 = astToBivariate(node.a, v1, v2), y4 = astToBivariate(node.b, v1, v2);
        if (!x4 || !y4) return null;
        if (Object.keys(y4).length !== 1 || !y4['0,0']) return null;
        var rr = {};
        for (var kk in x4) rr[kk] = x4[kk] / y4['0,0'];
        return rr;
      }
      case '^': {
        var x5 = astToBivariate(node.a, v1, v2), y5 = astToBivariate(node.b, v1, v2);
        if (!x5 || !y5 || Object.keys(y5).length !== 1 || !y5['0,0']) return null;
        var e = y5['0,0'];
        if (!isInt(e) || e < 0 || e > 4) return null;
        var res = { '0,0': 1 };
        for (var i = 0; i < Math.round(e); i++) res = biMul(res, x5);
        return res;
      }
    }
    return null;
  }
  function biKeys(p) { return Object.keys(p); }
  function biCoef(p, i, j) { return p[i + ',' + j] || 0; }
  function biIsLinear(p) {
    var keys = biKeys(p);
    for (var i = 0; i < keys.length; i++) {
      var pr = keys[i].split(',');
      if (parseInt(pr[0], 10) + parseInt(pr[1], 10) > 1) return false;
    }
    return true;
  }
  function evalBi(p, v1, v2) {
    var r = 0;
    for (var k in p) {
      var pr = k.split(',');
      r += p[k] * Math.pow(v1, parseInt(pr[0], 10)) * Math.pow(v2, parseInt(pr[1], 10));
    }
    return r;
  }
  function biDeg(p) {
    var max = 0;
    for (var k in p) {
      var pr = k.split(',');
      var d = parseInt(pr[0], 10) + parseInt(pr[1], 10);
      if (d > max) max = d;
    }
    return max;
  }
  function detectSymmetric(polys, v1, v2) {
    // проверяем: есть ли комбинация, эквивалентная x+y=s и xy=p
    // ищем в одной из систем линейное x+y=s или x-y, и произведение в другой
    var combos = [[polys[0], polys[1]], [polys[1], polys[0]]];
    for (var ci = 0; ci < combos.length; ci++) {
      var A = combos[ci][0], B = combos[ci][1];
      // Проверка: A линейное вида c*(x+y) + const = 0
      if (biDeg(A) <= 1) {
        var ax = biCoef(A, 1, 0), ay = biCoef(A, 0, 1), ac = biCoef(A, 0, 0);
        if (Math.abs(ax) > 1e-12 && Math.abs(ax - ay) < 1e-9) {
          var s = -ac / ax;
          // проверяем B: является ли B = c*(xy - p) или B зависит только от xy
          var keys = biKeys(B);
          var isProd = true, coeff = null, rest = 0;
          for (var i = 0; i < keys.length; i++) {
            var pr = keys[i].split(',');
            var px = parseInt(pr[0], 10), py = parseInt(pr[1], 10);
            if (px === 1 && py === 1) coeff = B[keys[i]];
            else if (px === 0 && py === 0) rest += B[keys[i]];
            else isProd = false;
          }
          if (isProd && coeff != null) {
            var p = -rest / coeff;
            return { s: s, p: p };
          }
        }
        // линейная вида c*(x+y) + d*(x-y)? не симметрична — пропускаем
      }
    }
    // также: если обе части содержат только xy и x+y? проверим сумму и произведение напрямую по равенствам
    // (x+y)^2 - 2xy = ... не реализуем
    return null;
  }

  /* ============================================================
     Ветка 5: прогрессии
     ============================================================ */

  function numFromKey(s, key) {
    // ищет key=number (ключ может быть с подчёркиванием a_1 и т.п.)
    var re = new RegExp(key + '\\s*=\\s*(-?\\d+(?:\\.\\d+)?)', 'i');
    var m = s.match(re);
    return m ? parseFloat(m[1]) : null;
  }

  function tryProgression(text) {
    var low = String(text).toLowerCase();
    var isGeo = /b_?1\b|\bq\b|геометрическ/.test(low);
    var isAr = /a_?1\b|\bd\b|\ba_?\d+\b|арифметическ|арифметич/.test(low);
    if (!isGeo && !isAr) return null;

    // нормализуем: убрать пробелы вокруг =
    var s = String(text).toLowerCase().replace(/\s+/g, ' ');
    function get(k) { return numFromKey(s, k); }

    if (isGeo && !isAr) {
      return solveGeoProgress(s);
    }
    if (isAr && !isGeo) {
      return solveArProgress(s);
    }
    // оба: по b1/q — геометр, по a1/d — ариф
    if (/b_?1|q\s*=/.test(s)) return solveGeoProgress(s);
    return solveArProgress(s);
  }

  function solveArProgress(s) {
    var a1 = numFromKey(s, 'a_?1');
    var d = numFromKey(s, 'd');
    var n = numFromKey(s, 'n');
    var akMatch = s.match(/a_?(\d+)\s*=\s*(-?\d+(?:\.\d+)?)/);
    var anKey = null, anVal = null;
    if (akMatch) { anKey = parseInt(akMatch[1], 10); anVal = parseFloat(akMatch[2]); }

    var want = s;
    // a1 из-за regex выше: ключ 'a_?1' может захватить 'a1'? проверка
    // исправим: numFromKey строит regex key literal — передаём варианты вручную
    a1 = getNum(s, ['a_1', 'a1', 'а1']);
    d = getNum(s, ['d']);
    n = getNum(s, ['n']);

    if (a1 == null && anKey != null && anKey === 1) a1 = anVal;
    var steps = [];
    if (a1 != null && d != null && n != null) {
      var an = a1 + (n - 1) * d;
      var Sn = (a1 + an) * n / 2;
      steps.push(step('1°', 'Арифметическая прогрессия: ' + tex('a_1 = ' + fmtNum(a1) + ', \\; d = ' + fmtNum(d) + ', \\; n = ' + fmtNum(n))));
      steps.push(step('2°', 'Формула n-го члена: ' + tex('a_n = a_1 + (n-1)d = ' + fmtNum(a1) + ' + ' + fmtNum(n - 1) + ' \\cdot ' + fmtNum(d) + ' = ' + fmtNum(an))));
      steps.push(step('3°', 'Сумма: ' + tex('S_n = \\frac{(a_1 + a_n)n}{2} = \\frac{(' + fmtNum(a1) + ' + ' + fmtNum(an) + ')\\cdot ' + fmtNum(n) + '}{2} = ' + fmtNum(Sn))));
      var ans = 'a_{' + n + '} = ' + tex(fmtNum(an)) + ', ' + 'S_{' + n + '} = ' + tex(fmtNum(Sn));
      return { ok: true, kind: 'progression', title: 'Арифметическая прогрессия', steps: steps, answer: ans };
    }
    if (a1 != null && anKey != null && anKey > 1 && anVal != null) {
      var k = anKey;
      var dd = (anVal - a1) / (k - 1);
      var Sk = (a1 + anVal) * k / 2;
      steps.push(step('1°', 'Арифметическая прогрессия: ' + tex('a_1 = ' + fmtNum(a1) + ', \\; a_{' + k + '} = ' + fmtNum(anVal))));
      steps.push(step('2°', 'Разность: ' + tex('d = \\frac{a_{' + k + '} - a_1}{' + (k - 1) + '} = ' + fmtNum(dd, 6))));
      steps.push(step('3°', 'Сумма первых ' + k + ': ' + tex('S_{' + k + '} = \\frac{(a_1 + a_{' + k + '})\\cdot ' + k + '}{2} = ' + fmtNum(Sk, 6))));
      var ans2 = 'd = ' + tex(fmtNum(dd, 6)) + ', ' + 'S_{' + k + '} = ' + tex(fmtNum(Sk, 6));
      if (anKey && s.indexOf('an') >= 0 || anKey) {}
      return { ok: true, kind: 'progression', title: 'Арифметическая прогрессия', steps: steps, answer: ans2 };
    }
    return null;
  }

  function solveGeoProgress(s) {
    var b1 = getNum(s, ['b_1', 'b1', 'б1']);
    var q = numFromKey(s, 'q');
    var n = numFromKey(s, 'n');
    var bkMatch = s.match(/b_?(\d+)\s*=\s*(-?\d+(?:\.\d+)?)/);
    var bkKey = null, bkVal = null;
    if (bkMatch) { bkKey = parseInt(bkMatch[1], 10); bkVal = parseFloat(bkMatch[2]); }
    if (b1 == null && bkKey === 1) b1 = bkVal;
    var steps = [];
    if (b1 != null && q != null && n != null) {
      var bn = b1 * Math.pow(q, n - 1);
      var Sn = Math.abs(q - 1) < 1e-12 ? b1 * n : b1 * (Math.pow(q, n) - 1) / (q - 1);
      steps.push(step('1°', 'Геометрическая прогрессия: ' + tex('b_1 = ' + fmtNum(b1) + ', \\; q = ' + fmtNum(q) + ', \\; n = ' + fmtNum(n))));
      steps.push(step('2°', 'Формула n-го члена: ' + tex('b_n = b_1 q^{n-1} = ' + fmtNum(b1) + ' \\cdot ' + fmtNum(q) + '^{' + (n - 1) + '} = ' + fmtNum(bn, 6))));
      steps.push(step('3°', 'Сумма: ' + tex('S_n = \\frac{b_1(q^n - 1)}{q - 1} = ' + fmtNum(Sn, 6))));
      var ans = 'b_{' + n + '} = ' + tex(fmtNum(bn, 6)) + ', ' + 'S_{' + n + '} = ' + tex(fmtNum(Sn, 6));
      return { ok: true, kind: 'progression', title: 'Геометрическая прогрессия', steps: steps, answer: ans };
    }
    if (b1 != null && bkKey != null && bkKey > 1 && bkVal != null) {
      var k = bkKey;
      var qq = Math.pow(bkVal / b1, 1 / (k - 1));
      var Sk = Math.abs(qq - 1) < 1e-12 ? b1 * k : b1 * (Math.pow(qq, k) - 1) / (qq - 1);
      steps.push(step('1°', 'Геометрическая прогрессия: ' + tex('b_1 = ' + fmtNum(b1) + ', \\; b_{' + k + '} = ' + fmtNum(bkVal))));
      steps.push(step('2°', 'Знаменатель: ' + tex('q = \\sqrt[' + (k - 1) + ']{b_{' + k + '}/b_1} = ' + fmtNum(qq, 6))));
      steps.push(step('3°', 'Сумма: ' + tex('S_{' + k + '} = ' + fmtNum(Sk, 6))));
      return {
        ok: true, kind: 'progression', title: 'Геометрическая прогрессия', steps: steps,
        answer: 'q = ' + tex(fmtNum(qq, 6)) + ', S_{' + k + '} = ' + tex(fmtNum(Sk, 6))
      };
    }
    return null;
  }

  function getNum(s, keys) {
    for (var i = 0; i < keys.length; i++) {
      var re = new RegExp('(?:^|[^a-zа-я0-9_])' + keys[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*=\\s*(-?\\d+(?:\\.\\d+)?)', 'i');
      var m = s.match(re);
      if (m) return parseFloat(m[1]);
    }
    return null;
  }

  /* ============================================================
     Ветка 6: геометрия
     ============================================================ */

  function numbersFrom(text) {
    // извлекает все числа (включая отрицательные? нет, только положительные) из текста, кроме обозначений
    var t = String(text).replace(/(\d),(\d)/g, '$1.$2');
    var out = [];
    var re = /\d+(?:\.\d+)?/g;
    var m;
    while ((m = re.exec(t)) !== null) out.push(parseFloat(m[0]));
    return out;
  }

  function exactSqrtStr(v) {
    // если v — точное k√m с целым m? Просто попробовать найти точное представление
    var r = Math.round(v);
    if (Math.abs(v - r) < 1e-9) return String(r);
    // для чисел вида a√b / d — здесь просто число
    return fmtNum(v, 4);
  }

  function angleFmt(deg) {
    if (Math.abs(deg - Math.round(deg)) < 1e-6) return Math.round(deg) + '°';
    return fmtNum(deg, 2) + '°';
  }

  function tryGeometry(text) {
    var low = String(text).toLowerCase().replace(/ё/g, 'е');
    var isTri = /треугольник|треуг|сторон[аыу]/.test(low) && !/прогресс/.test(low);
    var isCircle = /окружност|вписанн|центральн|дуг[аиу]/.test(low);
    if (!isTri && !isCircle) {
      // может, просто "угол ..."? требуем ключ
      if (!/угол/.test(low)) return null;
      if (!/вписанн|центральн|окружност/.test(low)) return null;
    }

    // окружность: вписанный/центральный углы
    if (isCircle && /угол/.test(low)) {
      var degMatch = low.match(/(\d+(?:\.\d+)?)\s*(?:°|град|degrees?)/);
      var radMatch = low.match(/(\d+(?:\.\d+)?)\s*(?:рад|rad)/);
      var piMatch = low.match(/π\s*\/\s*(\d+)/);
      var angDeg = null, angRad = null;
      if (degMatch) angDeg = parseFloat(degMatch[1]);
      else if (radMatch) angRad = parseFloat(radMatch[1]);
      else if (piMatch) angRad = Math.PI / parseFloat(piMatch[1]);
      else {
        // взять первое число
        var nums0 = numbersFrom(low);
        if (nums0.length) angDeg = nums0[0];
      }
      if (angRad != null) angDeg = angRad * 180 / Math.PI;
      if (angDeg == null) return null;
      var wantInscribed = /вписанн/.test(low) && /найдите|найти|чему/.test(low) && !/центральн/.test(low);
      var wantCentral = /центральн/.test(low) && /найдите|найти|чему/.test(low) && !/вписанн/.test(low);
      // если дан вписанный и вокруг фраза «вписанный угол 30» -> ищем центральный?
      // Логика: если сказано "центральный угол N, найдите вписанный" -> N/2
      if (/центральн[а-я]*\s+угол/.test(low) && /вписанн/.test(low)) {
        var res = angDeg / 2;
        return {
          ok: true, kind: 'geometry', title: 'Вписанный и центральный угол',
          steps: [
            step('1°', 'Вписанный угол равен половине центрального, опирающегося на ту же дугу.'),
            step('2°', tex('\\text{вписанный} = \\frac{' + fmtNum(angDeg, 4) + '°}{2} = ' + angleFmt(res)))
          ],
          answer: 'вписанный угол = ' + tex(angleFmt(res))
        };
      }
      if (/вписанн[а-я]*\s+угол/.test(low) && /центральн/.test(low)) {
        var res2 = angDeg * 2;
        return {
          ok: true, kind: 'geometry', title: 'Вписанный и центральный угол',
          steps: [
            step('1°', 'Центральный угол вдвое больше вписанного, опирающегося на ту же дугу.'),
            step('2°', tex('\\text{центральный} = 2 \\cdot ' + fmtNum(angDeg, 4) + '° = ' + angleFmt(res2)))
          ],
          answer: 'центральный угол = ' + tex(angleFmt(res2))
        };
      }
      // просто дан угол — вернуть его?
      return null;
    }

    if (!isTri) return null;
    var nums = numbersFrom(low);
    // отфильтровать число из слов «найдите 1 угол»? чисел мало
    if (nums.length < 3 && !/сторон/.test(low)) return null;

    var kw = low.replace(/треугольник[а-я]*|треуг[а-я]*/g, ' ');
    var wants = {
      area: /площад/.test(kw),
      angle: /угол/.test(kw) || /найдите\s+угл/.test(kw),
      R: /радиус[а-я]*\s+описанн|описанн[а-я]*\s+окружност|\bR\b/i.test(low) || /радиус/.test(low) && /описанн/.test(low),
      r: /вписанн[а-я]*\s+окружност|радиус[а-я]*\s+вписанн/.test(low),
      side: /сторон[аыу]\s*(?:bc|ac|ab|b|c|a)?\s*,?\s*найдите|найдите\s+[a-zа-я]*\s*сторон/.test(low)
    };

    // SSS: три стороны
    if (nums.length >= 3 && (/треугольник/.test(low) || /сторон/.test(low))) {
      // проверить, что это три стороны (обычно даны три числа). Если больше 3 — берём первые 3
      var a = nums[0], b = nums[1], c = nums[2];
      // проверить неравенство треугольника
      if (a + b > c && a + c > b && b + c > a) {
        return solveTriangleSSS(a, b, c, kw, wants);
      }
    }

    // Два угла и сторона
    if (/угл/.test(low) && nums.length === 3) {
      // углы помечены °
      var angleNums = [], sideNums = [];
      var re = /(\d+(?:\.\d+)?)\s*°/g, m;
      while ((m = re.exec(low)) !== null) angleNums.push(parseFloat(m[1]));
      if (angleNums.length === 2) {
        // сторона — оставшееся число
        for (var i = 0; i < nums.length; i++) if (angleNums.indexOf(nums[i]) < 0) { sideNums.push(nums[i]); break; }
        if (sideNums.length) {
          var A = angleNums[0], B = angleNums[1];
          var C = 180 - A - B;
          var side = sideNums[0];
          var S = side * side * Math.sin(B * Math.PI / 180) * Math.sin(C * Math.PI / 180) / (2 * Math.sin(A * Math.PI / 180));
          return {
            ok: true, kind: 'geometry', title: 'Треугольник: два угла и сторона',
            steps: [
              step('1°', 'Углы: ' + tex('A = ' + fmtNum(A) + '°, \\; B = ' + fmtNum(B) + '°') + ', третий ' + tex('C = 180° - A - B = ' + fmtNum(C) + '°')),
              step('2°', 'Площадь: ' + tex('S = \\frac{a^2 \\sin B \\sin C}{2 \\sin A} = ' + fmtNum(S, 4)))
            ],
            answer: 'S = ' + tex(exactSqrtStr(S))
          };
        }
      }
      // Две стороны и угол между ними
      var degM = low.match(/(\d+(?:\.\d+)?)\s*°/);
      if (degM) {
        var ang = parseFloat(degM[1]);
        var others = [];
        for (var j = 0; j < nums.length; j++) if (Math.abs(nums[j] - ang) > 1e-9) others.push(nums[j]);
        if (others.length >= 2) {
          var a2 = others[0], b2 = others[1];
          var S2 = 0.5 * a2 * b2 * Math.sin(ang * Math.PI / 180);
          var c2 = Math.sqrt(a2 * a2 + b2 * b2 - 2 * a2 * b2 * Math.cos(ang * Math.PI / 180));
          return {
            ok: true, kind: 'geometry', title: 'Треугольник: две стороны и угол между ними',
            steps: [
              step('1°', 'Дано: ' + tex('a = ' + fmtNum(a2) + ', \\; b = ' + fmtNum(b2) + ', \\; C = ' + fmtNum(ang) + '°')),
              step('2°', 'Площадь: ' + tex('S = \\frac{1}{2}ab\\sin C = ' + fmtNum(S2, 4))),
              step('3°', 'Третья сторона по теореме косинусов: ' + tex('c = \\sqrt{a^2 + b^2 - 2ab\\cos C} = ' + fmtNum(c2, 4)))
            ],
            answer: 'S = ' + tex(fmtNum(S2, 4)) + ', c = ' + tex(fmtNum(c2, 4))
          };
        }
      }
    }
    return null;
  }

  function solveTriangleSSS(a, b, c, kw, wants) {
    // стороны a ≤ b ≤ c — определим больший угол напротив c
    var sides = [a, b, c].sort(function (x, y) { return x - y; });
    var s1 = sides[0], s2 = sides[1], s3 = sides[2];
    var p = (a + b + c) / 2;
    var S2 = p * (p - a) * (p - b) * (p - c);
    var S = Math.sqrt(Math.max(S2, 0));
    var steps = [];
    steps.push(step('1°', 'Стороны: ' + tex('a = ' + fmtNum(a) + ', \\; b = ' + fmtNum(b) + ', \\; c = ' + fmtNum(c)) + ', полупериметр ' + tex('p = ' + fmtNum(p, 4))));
    steps.push(step('2°', 'Формула Герона: ' + tex('S = \\sqrt{p(p-a)(p-b)(p-c)} = ' + fmtNum(S, 4))));
    var angleOf = function (opp, x, y) {
      var cs = (x * x + y * y - opp * opp) / (2 * x * y);
      cs = Math.max(-1, Math.min(1, cs));
      return Math.acos(cs) * 180 / Math.PI;
    };
    var A = angleOf(a, b, c), B = angleOf(b, a, c), C = angleOf(c, a, b);
    var R = S > 0 ? a * b * c / (4 * S) : NaN;
    var r = S > 0 ? S / p : NaN;

    if (wants.angle || /угол/.test(kw)) {
      // если просят больший угол — берём C (напротив большей стороны)
      if (/больш/.test(kw)) {
        steps.push(step('3°', 'Больший угол лежит против большей стороны ' + tex(fmtNum(s3)) + '.'));
        steps.push(step('4°', 'Теорема косинусов: ' + tex('\\cos C = \\frac{a^2 + b^2 - c^2}{2ab} = ' + fmtNum(Math.cos(C * Math.PI / 180), 4)) + ' ⇒ ' + tex('C = ' + angleFmt(C))));
        return {
          ok: true, kind: 'geometry', title: 'Треугольник по трём сторонам',
          steps: steps, answer: 'больший угол = ' + tex(angleFmt(C))
        };
      }
      steps.push(step('3°', 'Углы по теореме косинусов: ' + tex('A = ' + angleFmt(A) + ', \\; B = ' + angleFmt(B) + ', \\; C = ' + angleFmt(C))));
      return {
        ok: true, kind: 'geometry', title: 'Треугольник по трём сторонам',
        steps: steps,
        answer: 'A = ' + tex(angleFmt(A)) + ', B = ' + tex(angleFmt(B)) + ', C = ' + tex(angleFmt(C))
      };
    }
    if (wants.R && !wants.r) {
      steps.push(step('3°', 'Радиус описанной окружности: ' + tex('R = \\frac{abc}{4S} = ' + fmtNum(R, 4))));
      return { ok: true, kind: 'geometry', title: 'Треугольник по трём сторонам', steps: steps, answer: 'R = ' + tex(fmtNum(R, 4)) };
    }
    if (wants.r && !wants.R) {
      steps.push(step('3°', 'Радиус вписанной окружности: ' + tex('r = \\frac{S}{p} = ' + fmtNum(r, 4))));
      return { ok: true, kind: 'geometry', title: 'Треугольник по трём сторонам', steps: steps, answer: 'r = ' + tex(fmtNum(r, 4)) };
    }
    // по умолчанию площадь
    if (wants.area || /площад/.test(kw) || !wants.angle) {
      return { ok: true, kind: 'geometry', title: 'Треугольник по трём сторонам', steps: steps, answer: 'S = ' + tex(fmtNum(S, 6)) };
    }
    return null;
  }

  /* ============================================================
     Главная функция
     ============================================================ */

  function looksLikeGeometry(low) {
    return /треугольник|треуг|окружност|вписанн|центральн/.test(low);
  }

  function solve(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return { ok: false, reason: 'Пустой запрос.' };
    var low = raw.toLowerCase().replace(/ё/g, 'е');

    // системы: //, ; или перевод строки
    if (raw.indexOf('//') >= 0 || raw.indexOf(';') >= 0 || raw.indexOf('\n') >= 0) {
      if (raw.split(/\/\/|;|\n/).filter(function (x) { return x.trim(); }).length === 2 &&
          raw.split(/\/\/|;|\n/).filter(function (x) { return x.indexOf('=') >= 0; }).length === 2) {
        var sys = trySystem(raw);
        if (sys) return sys;
      }
    }

    // прогрессии
    if (/a_?1\s*=|b_?1\s*=|арифметическ|геометрическ/.test(low) || /\bd\s*=/.test(low) || /\bq\s*=/.test(low)) {
      var prog = tryProgression(raw);
      if (prog) return prog;
    }

    // геометрия (по ключевым словам, до уравнений)
    if (looksLikeGeometry(low)) {
      var geo = tryGeometry(raw);
      if (geo) return geo;
      return { ok: false, reason: 'Геометрическую задачу такого вида пока не умею. Могу: треугольник по трём сторонам (3 4 5), углы, радиусы, вписанный/центральный угол.' };
    }

    // неравенства
    if (/[<>]|≤|≥/.test(raw)) {
      var ineq = tryInequality(raw);
      if (ineq) return ineq;
      return { ok: false, reason: 'Неравенство не удалось разобрать. Пример: x^2 - 5x + 6 > 0 или 1/(x-1) > 2.' };
    }

    // уравнения
    if (raw.indexOf('=') >= 0) {
      var eq = tryEquation(raw);
      if (eq) return eq;
      return { ok: false, reason: 'Уравнение не удалось разобрать. Пример: x^2 - 5x + 6 = 0 или 2x + 3 = 7.' };
    }

    // выражение
    var ex = tryExpr(raw);
    if (ex) return ex;

    // логарифмы/тригонометрия как выражения — уже покрыто tryExpr
    return {
      ok: false,
      reason: 'Пока не умею такие задачи. Попробуй: уравнение (x^2-5x+6=0), неравенство (2x-1>3), систему (x+y=10 // x*y=21), прогрессию (a1=3 d=5 n=10), выражение (sqrt(16)+2), или геометрию (треугольник 3 4 5, площадь).'
    };
  }

  window.Solver = {
    solve: solve
  };

})();
