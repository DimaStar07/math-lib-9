/* ============================================================
   Мат-библиотека: роутер, поиск, рендер теории/задач, модели.
   ============================================================ */
(function () {
  'use strict';

  var ALG = window.ALG || { topics: [], tasks: [] };
  var GEO = window.GEO || { topics: [], tasks: [] };
  var PROTASOV = window.PROTASOV_TASKS || [];
  var MODELS = window.MODELS || [];
  var FORMULAS = window.FORMULAS || [];

  var TOPICS = ALG.topics.concat(GEO.topics);
  var TASKS = ALG.tasks.concat(GEO.tasks).concat(PROTASOV);
  var BYID = {};
  TOPICS.forEach(function (t) { BYID[t.id] = t; });
  TASKS.forEach(function (t) { BYID[t.id] = t; });
  var MODEL_BY_ID = {};
  MODELS.forEach(function (m) { MODEL_BY_ID[m.id] = m; });

  var app = document.getElementById('app');
  var activeModels = [];

  /* ---------- утилиты ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function inlineMd(s) {
    var t = esc(s);
    t = t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    t = t.replace(/(^|[^*])\*(?!\*)([^*]+?)\*(?!\*)/g, '$1<i>$2</i>');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    return t;
  }
  function stripTex(s) {
    return String(s || '')
      .replace(/\\\(|\\\)|\\\[|\\\]/g, ' ')
      .replace(/\\[a-zA-Z]+/g, ' ')
      .replace(/[{}$^_]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function norm(s) {
    return stripTex(s).toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[^a-zа-я0-9]+/gi, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  var STOP = ('и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь эту сказать всех никогда сегодня можно при наконец два об другой хоть после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им более всегда конечно всю между это найти найдите сколькими способами сколько чему равна равен равна равно ответ решение задача').split(/\s+/);
  var SYN = {
    'уравнен': 'уравнение уравнени', 'корн': 'корень корни', 'функц': 'функция график',
    'окружност': 'окружность круг', 'касательн': 'касательная', 'треугольник': 'треугольник',
    'подоб': 'подобие подобные', 'вероятност': 'вероятность', 'комбинатор': 'комбинаторика',
    'степен': 'степень', 'прогресс': 'прогрессия', 'площад': 'площадь', 'вектор': 'вектор',
    'квадрат': 'квадратный квадрат', 'параметр': 'параметр', 'график': 'график',
    'симметр': 'симметрия', 'поворот': 'поворот', 'угол': 'угол', 'вписан': 'вписанный',
    'делит': 'делимость', 'остат': 'остаток', 'перебор': 'перебор', 'сочетан': 'сочетание'
  };
  function stem(w) {
    if (w.length < 4) return w;
    var out = w;
    out = out.replace(/(иями|ями|ами|ией|ей|ой|ий|ый|ый|ых|их|ых|ым|им|ом|ем|ах|ях|ов|ев|ую|юю|ая|яя|ое|ее|ые|ие|ть|ти|чь|ся|сь|а|я|о|е|у|ю|ы|и|ь|й)$/, '');
    return out.length >= 3 ? out : w;
  }
  function tokens(s) {
    var ns = norm(s);
    var raw = ns.split(' ').filter(Boolean);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var w = raw[i];
      if (STOP.indexOf(w) >= 0) continue;
      if (w.length < 2 && !/[0-9]/.test(w)) continue;
      out.push(w);
      var st = stem(w);
      if (st !== w) out.push(st);
      for (var key in SYN) {
        if (w.indexOf(key) === 0) out.push(SYN[key]);
      }
    }
    return out;
  }

  /* ---------- рендер текста с TeX ---------- */
  function rich(s) {
    // экранируем только вне \( \) и \[ \]
    return String(s || '').split(/(\\\(.*?\\\)|\\\[.*?\\\])/g).map(function (part) {
      if (/^\\\(|^\\\[/.test(part)) return part;
      return inlineMd(part);
    }).join('');
  }
  function blockHtml(b) {
    if (typeof b === 'string') return '<p>' + rich(b) + '</p>';
    if (b.type === 'h') return '<h3>' + rich(b.text) + '</h3>';
    if (b.type === 'formula') return '<div class="formula">' + (b.tex || rich(b.text)) + '</div>';
    if (b.type === 'note') return '<div class="note">' + rich(b.text) + '</div>';
    if (b.type === 'warn') return '<div class="note warn">' + rich(b.text) + '</div>';
    if (b.type === 'ul' || b.type === 'ol') {
      return '<' + b.type + '>' + (b.items || []).map(function (it) { return '<li>' + rich(it) + '</li>'; }).join('') + '</' + b.type + '>';
    }
    if (b.type === 'html') return b.html;
    return '<p>' + rich(b.text || '') + '</p>';
  }
  var mjPending = false;
  function typeset() {
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise().catch(function () {});
      return;
    }
    if (mjPending) return;
    mjPending = true;
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (window.MathJax && window.MathJax.typesetPromise) {
        clearInterval(t); mjPending = false;
        window.MathJax.typesetPromise().catch(function () {});
      } else if (tries > 150) { clearInterval(t); mjPending = false; }
    }, 100);
  }

  /* ---------- модели ---------- */
  function mountModels() {
    activeModels = [];
    var nodes = app.querySelectorAll('canvas[data-model]');
    for (var i = 0; i < nodes.length; i++) (function (cv) {
      var m = MODEL_BY_ID[cv.getAttribute('data-model')];
      if (!m) return;
      var host = cv.closest('.task, .model-card') || cv.parentNode;
      var chk = host.querySelector('.m-checks');
      var inst = window.Geo.mount(cv, m, {
        onChecks: function (vals) {
          if (!chk) return;
          var ok = vals.every(function (v) { return isFinite(v.val) && Math.abs(v.val) < 1e-3; });
          chk.innerHTML = '<span class="badge ' + (ok ? '' : '') + '" style="' + (ok ? 'background:var(--ok-soft);color:var(--ok);border-color:#bfe3d1' : 'background:#fdecec;color:#b91c1c;border-color:#f5c2c2') + '">' +
            (ok ? '✓ ' : '✗ ') + vals.map(function (v) { return esc(v.name) + ' = ' + (isFinite(v.val) ? Number(v.val).toFixed(4) : '—'); }).join(' · ') + '</span>';
        }
      });
      activeModels.push(inst);
    })(nodes[i]);
  }
  function modelCard(m, mini) {
    return '<div class="model-card">' +
      '<div class="m-head"><h3>' + esc(m.title || m.id) + '</h3><span class="badge">' + (m.kind === '3d' ? '3D' : '2D') + '</span></div>' +
      (m.hint ? '<p class="small muted" style="margin:0 16px 8px">' + rich(m.hint) + '</p>' : '') +
      '<div class="figure" style="border-radius:0;border-left:0;border-right:0;border-bottom:0;margin:0">' +
      '<canvas data-model="' + esc(m.id) + '"></canvas></div>' +
      '<div style="padding:8px 14px" class="m-checks small muted">проверка: …</div>' +
      '</div>';
  }

  /* ---------- карточка задачи ---------- */
  function tagsHtml(t) {
    return (t.tags || []).map(function (x) { return '<span class="badge">' + esc(x) + '</span>'; }).join('');
  }
  function taskCard(t, opts) {
    opts = opts || {};
    var kindCls = t.kind === 'geometry' ? 'geo' : 'alg';
    var topic = t.topicId && BYID[t.topicId];
    var html = '<div class="task" id="task-' + esc(t.id) + '">' +
      '<div class="t-head">' +
      '<span class="t-num">' + esc(t.num || '') + '</span>' +
      '<span class="t-title">' + rich(t.title || '') + '</span>' +
      '<span class="t-tags"><span class="badge ' + kindCls + '">' + (t.kind === 'geometry' ? 'геометрия' : 'алгебра') + '</span>' + tagsHtml(t) + '</span>' +
      '</div>' +
      '<div class="t-body">' + rich(t.body) + '</div>' +
      (t.figure ? '<div class="figure"><canvas data-model="' + esc(t.figure) + '"></canvas><div style="padding:6px 12px" class="m-checks small muted">проверка: …</div></div>' : '') +
      (t.figure === undefined && t.tags && t.tags.indexOf('модель') >= 0 && false ? '' : '') +
      '<div class="t-tools">' +
      '<button data-act="sol" data-task="' + esc(t.id) + '">Показать решение</button>' +
      (t.answer ? '<button data-act="ans" data-task="' + esc(t.id) + '">Только ответ</button>' : '') +
      (window.Bookmarks && window.Bookmarks.taskTools ? window.Bookmarks.taskTools(t.id) : '') +
      (topic && !opts.noTopic ? '<a class="small" style="align-self:center" href="#/topic/' + esc(topic.id) + '">тема: ' + esc(topic.title) + '</a>' : '') +
      '<a class="small" style="align-self:center;margin-left:auto" href="#/task/' + esc(t.id) + '">ссылка</a>' +
      '</div>' +
      '<div class="solution" data-sol="' + esc(t.id) + '" hidden></div>' +
      '</div>';
    return html;
  }
  function solutionHtml(t, onlyAnswer) {
    if (onlyAnswer) {
      return t.answer ? '<div class="answer"><b>Ответ:</b> ' + rich(t.answer) + '</div>' : '<p>Нет ответа.</p>';
    }
    var h = '';
    if (t.given) h += '<div class="step"><b>Дано:</b> ' + rich(t.given) + '</div>';
    if (t.find) h += '<div class="step"><b>Найти:</b> ' + rich(t.find) + '</div>';
    if (t.idea) h += '<div class="step"><b>Идея.</b> ' + rich(t.idea) + '</div>';
    (t.steps || []).forEach(function (s) {
      if (typeof s === 'string') h += '<div class="step">' + rich(s) + '</div>';
      else h += '<div class="step">' + (s.h ? '<b>' + rich(s.h) + '</b> ' : '') + rich(s.text || '') + '</div>';
    });
    if (t.answer) h += '<div class="answer"><b>Ответ:</b> ' + rich(t.answer) + '</div>';
    return h;
  }

  /* ---------- поиск ---------- */
  function scoreItem(item, qTok, qNorm) {
    var fields = {
      title: norm(item.title || item.name || ''),
      body: norm((item.body || '') + ' ' + (item.summary || '') + ' ' + (item.lead || '') + ' ' + (item.theoryText || '')),
      tags: norm((item.tags || []).join(' ') + ' ' + (item.keywords || []).join(' ') + ' ' + (item.topicTitle || ''))
    };
    var score = 0, hit = 0;
    for (var i = 0; i < qTok.length; i++) {
      var w = qTok[i];
      var s = 0;
      if (fields.title.indexOf(w) >= 0) s += 6;
      if (fields.tags.indexOf(w) >= 0) s += 4;
      if (fields.body.indexOf(w) >= 0) s += 2;
      if (s > 0) { hit++; score += s; }
    }
    if (qTok.length && hit === 0) return 0;
    // фраза целиком
    if (qNorm.length > 4 && (fields.title.indexOf(qNorm) >= 0 || fields.body.indexOf(qNorm) >= 0)) score += 8;
    // числа из запроса (например, коэффициенты уравнения)
    var nums = (qNorm.match(/[0-9]+/g) || []);
    var bodyNums = (fields.body + ' ' + fields.title);
    var numHit = 0;
    for (var j = 0; j < nums.length; j++) if (nums[j].length > 0 && bodyNums.indexOf(nums[j]) >= 0) numHit++;
    if (nums.length >= 2 && numHit >= 2) score += 5 * numHit;
    if (qTok.length) score += (hit / qTok.length) * 5;
    return score;
  }
  function searchAll(q) {
    var qTok = tokens(q), qNorm = norm(q);
    if (!qTok.length) return [];
    var res = [];
    TASKS.forEach(function (t) {
      var s = scoreItem(t, qTok, qNorm);
      if (s > 0) res.push({ kind: 'task', item: t, score: s + 2 });
    });
    TOPICS.forEach(function (t) {
      var s = scoreItem(t, qTok, qNorm);
      if (s > 0) res.push({ kind: 'topic', item: t, score: s });
    });
    MODELS.forEach(function (m) {
      var s = scoreItem({ title: m.title, body: (m.hint || ''), tags: ['модель', m.kind === '3d' ? '3d' : '2d'] }, qTok, qNorm);
      if (s > 0) res.push({ kind: 'model', item: m, score: s });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res;
  }
  function snippet(text, q) {
    var plain = stripTex(text);
    var words = norm(q).split(' ').filter(function (w) { return w.length > 2; });
    var idx = -1;
    for (var i = 0; i < words.length; i++) {
      var w = words[i].replace(/[её]/g, 'е');
      var pos = plain.toLowerCase().replace(/ё/g, 'е').indexOf(w.slice(0, Math.max(3, w.length - 2)));
      if (pos >= 0) { idx = pos; break; }
    }
    var start = idx > 60 ? idx - 60 : 0;
    var s = plain.slice(start, start + 220);
    return (start > 0 ? '…' : '') + esc(s) + (plain.length > start + 220 ? '…' : '');
  }

  /* ---------- страницы ---------- */
  var EXAMPLES = [
    'квадратное уравнение с параметром',
    'вероятность что друзья в одной группе',
    'поворот на 60 градусов',
    'вписанный угол окружность',
    'степень с рациональным показателем',
    'шары и перегородки',
    'объём пирамиды 3d'
  ];
  function pageHome() {
    var q = sessionStorage.getItem('mlq') || '';
    var stats = TASKS.length + ' задач · ' + TOPICS.length + ' тем · ' + MODELS.length + ' живых моделей · ' + FORMULAS.length + ' формул';
    return '<section class="hero">' +
      '<h1>Алгебра и геометрия <span class="grad">9 класса</span></h1>' +
      '<p class="sub">Вся теория, задачи и полные решения с проверенной математикой. Ищи по формулировке или формуле — найдутся похожие задачи, тема и разбор.</p>' +
      '<div class="searchbox">' +
      '<input id="q" type="search" placeholder="Например: уравнение x² − 5x + 6 = 0 или «вероятность, что окажутся в одной группе»" value="' + esc(q) + '" autocomplete="off">' +
      '<button class="go" id="qgo">Найти</button>' +
      '</div>' +
      '<div class="hints">' + EXAMPLES.map(function (e) { return '<button data-ex="' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>' +
      '<div class="search-res" id="res"></div>' +
      '</section>' +
      '<div class="tiles">' +
      '<a class="tile" href="#/algebra"><div class="t-ic">📐</div><h3>Алгебра</h3><p>Степени и корни, функции, квадратичная функция, уравнения, параметры, комбинаторика, вероятность.</p><span class="cnt">' + ALG.topics.length + ' тем · ' + ALG.tasks.length + ' задач</span></a>' +
      '<a class="tile" href="#/geometry"><div class="t-ic">△</div><h3>Геометрия</h3><p>Окружность, треугольники, движения, площади, координаты и векторы, стереометрия с 3D-моделями.</p><span class="cnt">' + GEO.topics.length + ' тем · ' + GEO.tasks.length + ' задач</span></a>' +
      '<a class="tile" href="#/formulas"><div class="t-ic">ƒ</div><h3>Формулы и калькуляторы</h3><p>Формулы с объяснением «почему так» и живым калькулятором.</p><span class="cnt">' + FORMULAS.length + ' формул</span></a>' +
      '<a class="tile" href="#/models"><div class="t-ic">✦</div><h3>Живые модели</h3><p>Чертежи, которые можно тянуть мышкой: теорема остаётся верной, проверка числом на экране.</p><span class="cnt">' + MODELS.length + ' моделей</span></a>' +
      '<a class="tile" href="#/solve"><div class="t-ic">⚡</div><h3>Решатель</h3><p>Вставь условие — уравнение, неравенство, система, прогрессия или геометрия — и получи решение по шагам прямо в браузере.</p><span class="cnt">офлайн, без ключей</span></a>' +
      '</div>' +
      '<p class="small muted" style="text-align:center;margin-top:12px">' + esc(stats) + '</p>';
  }
  function bindHome() {
    var inp = document.getElementById('q');
    var res = document.getElementById('res');
    if (!inp) return;
    function run() {
      var q = inp.value.trim();
      sessionStorage.setItem('mlq', q);
      try { history.replaceState(null, '', q ? '#/s/' + encodeURIComponent(q) : '#/'); } catch (e) {}
      if (!q) { res.innerHTML = ''; return; }
      var list = searchAll(q);
      if (!list.length) {
        res.innerHTML = '<p class="muted">Ничего не нашлось. Попробуй другие слова или <a href="#/algebra">посмотри темы алгебры</a>.</p>';
        return;
      }
      res.innerHTML = list.slice(0, 14).map(function (r) {
        if (r.kind === 'task') {
          var t = r.item, topic = t.topicId && BYID[t.topicId];
          return '<a class="sres" href="#/task/' + esc(t.id) + '">' +
            '<div class="s-t">' + esc(t.num || '') + ' ' + rich(t.title || '') + '</div>' +
            '<div class="s-b">' + snippet(t.body, q) + '</div>' +
            '<div class="s-m">' + (t.kind === 'geometry' ? 'геометрия' : 'алгебра') + (topic ? ' · ' + esc(topic.title) : '') + ' · задача с решением</div></a>';
        }
        if (r.kind === 'topic') {
          var tp = r.item;
          return '<a class="sres" href="#/topic/' + esc(tp.id) + '">' +
            '<div class="s-t">📖 Тема: ' + esc(tp.title) + '</div>' +
            '<div class="s-b">' + snippet((tp.summary || '') + ' ' + (tp.theoryText || ''), q) + '</div>' +
            '<div class="s-m">' + (tp.kind === 'geometry' ? 'геометрия' : 'алгебра') + ' · теория и задачи</div></a>';
        }
        return '<a class="sres" href="#/models">' +
          '<div class="s-t">✦ Модель: ' + esc(r.item.title) + '</div>' +
          '<div class="s-b">' + snippet(r.item.hint || '', q) + '</div>' +
          '<div class="s-m">интерактивный чертёж</div></a>';
      }).join('');
    }
    var timer = null;
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 160); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); run(); } });
    document.getElementById('qgo').addEventListener('click', run);
    app.querySelectorAll('[data-ex]').forEach(function (b) {
      b.addEventListener('click', function () { inp.value = b.getAttribute('data-ex'); run(); inp.focus(); });
    });
    if (inp.value) run();
  }

  function pageKind(kind) {
    var D = kind === 'geometry' ? GEO : ALG;
    var label = kind === 'geometry' ? 'Геометрия' : 'Алгебра';
    var icon = kind === 'geometry' ? '△' : '📐';
    return '<div class="crumbs"><a href="#/">Поиск</a> · ' + label + '</div>' +
      '<h2 class="sect">' + icon + ' ' + label + ' · 9 класс</h2>' +
      '<div class="topic-grid">' + D.topics.map(function (t) {
        var ttasks = TASKS.filter(function (x) { return x.topicId === t.id; });
        var cnt = ttasks.length;
        var pr = (window.Bookmarks && window.Bookmarks.topicProgress) ? window.Bookmarks.topicProgress(t.id, ttasks) : null;
        return '<a class="topic-card" href="#/topic/' + esc(t.id) + '" style="color:inherit;text-decoration:none">' +
          '<h3>' + esc(t.title) + '</h3>' +
          '<p>' + rich(t.summary || '') + '</p>' +
          '<div class="meta"><span class="badge ' + (kind === 'geometry' ? 'geo' : 'alg') + '">' + cnt + ' задач</span>' + (t.formulas || []).slice(0, 3).map(function (f) { return '<span class="badge">' + esc(f.name) + '</span>'; }).join('') + '</div>' +
          (pr && pr.total ? '<div class="t-prog"><div class="prog"><i style="width:' + pr.pct + '%"></i></div><span class="small muted">' + pr.done + '/' + pr.total + '</span></div>' : '') +
          '</a>';
      }).join('') + '</div>';
  }

  function pageTopic(id) {
    var t = BYID[id];
    if (!t) return '<p>Тема не найдена. <a href="#/">На главную</a></p>';
    var kind = t.kind === 'geometry' ? 'geometry' : 'algebra';
    var tasks = TASKS.filter(function (x) { return x.topicId === t.id; });
    var blocks = (t.theory || []).map(blockHtml).join('');
    return '<div class="crumbs"><a href="#/">Поиск</a> · <a href="#/' + kind + '">' + (kind === 'geometry' ? 'Геометрия' : 'Алгебра') + '</a> · ' + esc(t.title) + '</div>' +
      '<article class="theory">' +
      '<h2>' + esc(t.title) + '</h2>' +
      (t.summary ? '<p class="lead">' + rich(t.summary) + '</p>' : '') +
      blocks +
      '</article>' +
      (tasks.length ? '<h2 class="sect">Задачи по теме <span class="muted small" style="font-weight:400">(' + tasks.length + ')</span></h2>' +
        (function () {
          var pr = (window.Bookmarks && window.Bookmarks.topicProgress) ? window.Bookmarks.topicProgress(t.id, tasks) : null;
          if (!pr || !pr.total) return '';
          return '<div class="t-prog"><div class="prog"><i style="width:' + pr.pct + '%"></i></div><span class="small muted">' + pr.done + '/' + pr.total + '</span></div>';
        })() +
        tasks.map(function (x) { return taskCard(x, { noTopic: true }); }).join('') : '');
  }

  function pageTask(id) {
    var t = BYID[id];
    if (!t) return '<p>Задача не найдена. <a href="#/">На главную</a></p>';
    var topic = t.topicId && BYID[t.topicId];
    var similar = [];
    if (t.tags && t.tags.length) {
      TASKS.forEach(function (x) {
        if (x.id === t.id) return;
        var common = (x.tags || []).filter(function (g) { return t.tags.indexOf(g) >= 0; }).length;
        if (common) similar.push({ t: x, c: common + (x.topicId === t.topicId ? 1 : 0) });
      });
      similar.sort(function (a, b) { return b.c - a.c; });
    }
    return '<div class="crumbs"><a href="#/">Поиск</a> · <a href="#/' + (t.kind === 'geometry' ? 'geometry' : 'algebra') + '">' + (t.kind === 'geometry' ? 'Геометрия' : 'Алгебра') + '</a>' + (topic ? ' · <a href="#/topic/' + esc(topic.id) + '">' + esc(topic.title) + '</a>' : '') + '</div>' +
      taskCard(t) +
      (topic ? '<h2 class="sect">Тема задачи</h2><article class="theory"><h2 style="font-size:20px"><a href="#/topic/' + esc(topic.id) + '">' + esc(topic.title) + '</a></h2>' + (topic.theory || []).slice(0, 4).map(blockHtml).join('') + '<p><a href="#/topic/' + esc(topic.id) + '">Вся тема и задачи →</a></p></article>' : '') +
      (similar.length ? '<h2 class="sect">Похожие задачи</h2>' + similar.slice(0, 5).map(function (s) {
        return '<a class="sres" href="#/task/' + esc(s.t.id) + '" style="display:block;margin-bottom:10px">' +
          '<div class="s-t">' + esc(s.t.num || '') + ' ' + rich(s.t.title || '') + '</div>' +
          '<div class="s-b">' + esc(stripTex(s.t.body).slice(0, 220)) + '</div></a>';
      }).join('') : '');
  }

  function pageFormulas() {
    var banks = [];
    FORMULAS.forEach(function (f) { if (banks.indexOf(f.bank) < 0) banks.push(f.bank); });
    return '<div class="crumbs"><a href="#/">Поиск</a> · Формулы</div>' +
      '<h2 class="sect">ƒ Формулы и калькуляторы</h2>' +
      '<div class="filters">' + banks.map(function (b, i) { return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-bank="' + esc(b) + '">' + esc(b) + '</button>'; }).join('') + '<button class="chip" data-bank="">все</button></div>' +
      '<div id="flist">' + FORMULAS.map(formulaCard).join('') + '</div>';
  }
  function formulaCard(f) {
    var h = '<div class="formula-card" data-bank="' + esc(f.bank) + '">' +
      '<h3>' + esc(f.name) + ' <span class="muted small" style="font-weight:400">· ' + esc(f.bank) + '</span></h3>' +
      '<div class="tex">\\(' + f.tex + '\\)</div>' +
      (f.why ? '<div class="why">' + rich(f.why) + '</div>' : '') +
      (f.math ? '<div class="why small muted" style="margin-top:4px">' + rich(f.math) + '</div>' : '');
    if (f.vars && f.vars.length) {
      h += '<div class="calc">' + f.vars.map(function (v) {
        return '<label>' + esc((f.labels && f.labels[v]) || v) + ' <input type="number" step="any" data-var="' + esc(v) + '" value="' + (f.init && f.init[v] != null ? f.init[v] : 1) + '"></label>';
      }).join('') + '<div class="res" data-res>—</div><span class="small muted">' + esc(f.resUnit || '') + '</span></div>';
    }
    return h + '</div>';
  }
  function bindFormulas() {
    app.querySelectorAll('.calc').forEach(function (c) {
      var card = c.closest('.formula-card');
      var f = FORMULAS.filter(function (x) { return x.name === card.querySelector('h3').firstChild.textContent.trim(); })[0];
      if (!f) return;
      var res = c.querySelector('[data-res]');
      function calc() {
        var v = {};
        c.querySelectorAll('input').forEach(function (i) { v[i.getAttribute('data-var')] = parseFloat(i.value); });
        try { var r = f.calc(v); res.textContent = (typeof r === 'number' && isFinite(r)) ? Number(r.toPrecision(8)) : r; }
        catch (e) { res.textContent = '—'; }
      }
      c.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', calc); });
      calc();
    });
    app.querySelectorAll('[data-bank]').forEach(function (b) {
      if (b.tagName !== 'BUTTON') return;
      b.addEventListener('click', function () {
        app.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        var bank = b.getAttribute('data-bank');
        app.querySelectorAll('.formula-card').forEach(function (c) {
          c.style.display = (!bank || c.getAttribute('data-bank') === bank) ? '' : 'none';
        });
      });
    });
  }

  function pageModels() {
    return '<div class="crumbs"><a href="#/">Поиск</a> · Модели</div>' +
      '<h2 class="sect">✦ Живые модели</h2>' +
      '<p class="muted">Тяни точки мышкой — чертёж перестраивается, а утверждение остаётся верным. Внизу каждой модели — числовая проверка: она должна быть ≈ 0.</p>' +
      '<div class="topic-grid" style="grid-template-columns:repeat(auto-fill,minmax(360px,1fr));margin-top:16px">' +
      MODELS.map(function (m) { return modelCard(m); }).join('') + '</div>';
  }

  /* ---------- решатель ---------- */
  var SOLVE_EXAMPLES = [
    'x^2 - 5x + 6 = 0',
    '2x + 3 = 7',
    'x^2 - 5x + 6 > 0',
    '2x + y = 7 // x - y = 2',
    'a1=3, d=5, n=10',
    'треугольник 3 4 5, площадь',
    'sqrt(16) + 5',
    'x^4 - 5x^2 + 4 = 0'
  ];
  var KIND_LABEL = {
    equation: 'уравнение', inequality: 'неравенство', system: 'система',
    expr: 'выражение', geometry: 'геометрия', progression: 'прогрессия', word: 'задача'
  };
  function pageSolve() {
    var q = sessionStorage.getItem('mlsolve') || '';
    return '<div class="crumbs"><a href="#/">Поиск</a> · Решатель</div>' +
      '<section class="solve-hero">' +
      '<h1>Решатель задач</h1>' +
      '<p class="sub">Вставь условие — решатель разберёт его по шагам. Уравнения, неравенства, системы, прогрессии, выражения и простая геометрия. Работает офлайн, прямо в браузере.</p>' +
      '<div class="solve-box">' +
      '<textarea id="sq" placeholder="Например: x^2 - 5x + 6 = 0  или  2x + y = 7 // x - y = 2" spellcheck="false">' + esc(q) + '</textarea>' +
      '<div class="solve-actions">' +
      '<button class="go" id="sgo">Решить</button>' +
      '<span class="small muted">или <kbd>Ctrl</kbd>+<kbd>Enter</kbd></span>' +
      '</div>' +
      '</div>' +
      '<div class="solve-ex">' + SOLVE_EXAMPLES.map(function (e) { return '<button data-se="' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>' +
      '<div class="solve-res" id="sres"></div>' +
      '<p class="solve-cap">Пока решатель справляется с типовыми задачами 9 класса. Сложные олимпиадные задачи и задачи «на логику» — не его уровень: для них ищи похожие в библиотеке.</p>' +
      '</section>';
  }
  function solveResultHtml(res, input) {
    if (!res || !res.ok) {
      var reason = (res && res.reason) || 'Не удалось распознать задачу.';
      return '<div class="solve-err"><b>Не решено.</b> ' + rich(reason) + '</div>';
    }
    var h = '<div class="task">' +
      '<div class="t-head">' +
      '<span class="t-num">Решение</span>' +
      '<span class="t-title">' + rich(res.title || 'Задача') + '</span>' +
      '<span class="t-tags"><span class="badge kind-badge">' + esc(KIND_LABEL[res.kind] || res.kind) + '</span></span>' +
      '</div>' +
      '<div class="t-body"><b>Условие:</b> ' + rich(input) + '</div>';
    (res.steps || []).forEach(function (s) {
      if (typeof s === 'string') h += '<div class="solution"><div class="step">' + rich(s) + '</div></div>';
      else h += '<div class="solution"><div class="step">' + (s.h ? '<b>' + rich(s.h) + '</b> ' : '') + rich(s.text || '') + '</div></div>';
    });
    if (res.answer) h += '<div class="solution"><div class="answer"><b>Ответ:</b> ' + rich(res.answer) + '</div></div>';
    h += '<div class="t-tools"><a class="small" style="align-self:center" href="#/algebra">Похожее — в алгебре</a>' +
      '<a class="small" style="align-self:center" href="#/geometry">Похожее — в геометрии</a></div>';
    return h + '</div>';
  }
  function bindSolve() {
    var ta = document.getElementById('sq');
    var res = document.getElementById('sres');
    if (!ta) return;
    function run() {
      var q = ta.value.trim();
      sessionStorage.setItem('mlsolve', q);
      if (!q) { res.innerHTML = ''; return; }
      if (!window.Solver || !window.Solver.solve) {
        res.innerHTML = '<div class="solve-err">Решатель ещё загружается. Обнови страницу.</div>';
        return;
      }
      var out;
      try { out = window.Solver.solve(q); }
      catch (e) { out = { ok: false, reason: 'Внутренняя ошибка решателя: ' + (e && e.message ? e.message : e) }; }
      res.innerHTML = solveResultHtml(out, q);
      typeset();
    }
    document.getElementById('sgo').addEventListener('click', run);
    ta.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    });
    app.querySelectorAll('[data-se]').forEach(function (b) {
      b.addEventListener('click', function () { ta.value = b.getAttribute('data-se'); run(); ta.focus(); });
    });
    if (ta.value) run();
  }

  /* ---------- роутер ---------- */
  var activeRoute = 'home';
  function setNav(r) {
    activeRoute = r;
    document.querySelectorAll('#nav a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-r') === r);
    });
  }
  function render() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    var page = parts[0] || '';
    var html = '';
    if (page === 's') {
      try { sessionStorage.setItem('mlq', decodeURIComponent(parts.slice(1).join('/'))); } catch (e) {}
      page = ''; h = '';
    }
    if (page === '' || page === 'home') { setNav('home'); html = pageHome(); }
    else if (page === 'algebra') { setNav('algebra'); html = pageKind('algebra'); }
    else if (page === 'geometry') { setNav('geometry'); html = pageKind('geometry'); }
    else if (page === 'topic') { var t = BYID[parts[1]]; setNav(t && t.kind === 'geometry' ? 'geometry' : 'algebra'); html = pageTopic(parts[1]); }
    else if (page === 'task') { var t2 = BYID[parts[1]]; setNav(t2 && t2.kind === 'geometry' ? 'geometry' : 'algebra'); html = pageTask(parts[1]); }
    else if (page === 'formulas') { setNav('formulas'); html = pageFormulas(); }
    else if (page === 'models') { setNav('models'); html = pageModels(); }
    else if (page === 'solve') { setNav('solve'); html = pageSolve(); }
    else if (page === 'section') {
      var sid = parts[1];
      setNav(sid === 'geometry' ? 'geometry' : (sid === 'formulas' ? 'formulas' : (sid === 'models' ? 'models' : (sid === 'solve' ? 'solve' : 'algebra'))));
      html = window.Extra && window.Extra.pages && window.Extra.pages.section ? window.Extra.pages.section(sid) : '';
      if (!html) { setNav('home'); html = '<p>Раздел не найден. <a href="#/">На главную</a></p>'; }
    }
    else if (page === 'about') { setNav('home'); html = window.Extra && window.Extra.pages ? window.Extra.pages.about() : '<p>Страница не найдена.</p>'; }
    else if (page === 'how') { setNav('home'); html = window.Extra && window.Extra.pages ? window.Extra.pages.how() : '<p>Страница не найдена.</p>'; }
    else { setNav('home'); html = '<p>Страница не найдена. <a href="#/">На главную</a></p>'; }
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (page === '' || page === 'home') bindHome();
    if (page === 'formulas') bindFormulas();
    if (page === 'solve') bindSolve();
    mountModels();
    typeset();
    if (window.Bookmarks) {
      if (window.Bookmarks.renderAll) window.Bookmarks.renderAll();
      if (window.Bookmarks.renderBar) window.Bookmarks.renderBar();
    }
    if (window.Extra && window.Extra.bindPage) window.Extra.bindPage(page, parts);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    // чужие кнопки (bm/st) обрабатывает bookmarks.js, «наверх» — extra.js
    if (act !== 'sol' && act !== 'ans') return;
    var id = b.getAttribute('data-task');
    var t = BYID[id];
    if (!t) return;
    var box = document.querySelector('[data-sol="' + id + '"]');
    if (!box) return;
    var open = !box.hidden && box.getAttribute('data-mode') === act;
    if (open) { box.hidden = true; box.setAttribute('data-mode', ''); b.classList.remove('on'); }
    else {
      box.innerHTML = solutionHtml(t, act === 'ans');
      box.setAttribute('data-mode', act);
      box.hidden = false;
      b.parentNode.querySelectorAll('button[data-act="sol"],button[data-act="ans"]').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      typeset();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) {
      var q = document.getElementById('q');
      if (q) { e.preventDefault(); q.focus(); }
      else { e.preventDefault(); location.hash = '#/'; setTimeout(function () { var q2 = document.getElementById('q'); if (q2) q2.focus(); }, 60); }
    }
    if (e.key === 'Escape' && document.activeElement && document.activeElement.id === 'q') document.activeElement.blur();
  });

  window.addEventListener('hashchange', render);
  render();
})();
