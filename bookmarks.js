/* ============================================================
   Мат-библиотека: закладки и прогресс решения задач.
   Данные — в localStorage: ml_status = { id: 'done'|'todo' },
   ml_bm = [ id, ... ]. Ключ ml_theme не трогаем.
   Наружу — window.Bookmarks.
   ============================================================ */
(function () {
  'use strict';

  var K_STATUS = 'ml_status';
  var K_BM = 'ml_bm';

  var status = null;   // ленивая загрузка из localStorage
  var bms = null;
  var subs = [];
  var bound = false;
  var libIds = null;

  /* ---------- хранилище ---------- */
  function readJson(key, def) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return def;
      var v = JSON.parse(raw);
      return v == null ? def : v;
    } catch (e) { return def; }
  }
  function writeJson(key, val) {
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function load() {
    if (status === null) {
      var s = readJson(K_STATUS, {});
      status = (s && typeof s === 'object' && !Array.isArray(s)) ? s : {};
    }
    if (bms === null) {
      var b = readJson(K_BM, []);
      bms = Array.isArray(b) ? b : [];
    }
  }
  function save() {
    writeJson(K_STATUS, status || {});
    writeJson(K_BM, bms || []);
  }
  function emit() {
    var c = counts();
    for (var i = 0; i < subs.length; i++) {
      try { subs[i](c); } catch (e) {}
    }
  }

  /* ---------- список задач библиотеки ---------- */
  function libraryIds() {
    if (libIds) return libIds;
    var map = {};
    var A = window.ALG || { tasks: [] };
    var G = window.GEO || { tasks: [] };
    var P = window.PROTASOV_TASKS || [];
    var all = (A.tasks || []).concat(G.tasks || [], P);
    for (var i = 0; i < all.length; i++) {
      if (all[i] && all[i].id != null) map[all[i].id] = true;
    }
    // если данные ещё не загружены — не кэшируем пустой список
    for (var k in map) { if (Object.prototype.hasOwnProperty.call(map, k)) { libIds = map; break; } }
    return map;
  }

  function statusOf(id) {
    load();
    var s = status[id];
    return (s === 'done' || s === 'todo') ? s : 'new';
  }

  /* ---------- публичный API ---------- */
  function get(id) {
    load();
    var s = status[id];
    if (s === 'done' || s === 'todo') return s;
    if (bms.indexOf(id) >= 0) return 'bm';
    return 'new';
  }

  function set(id, st) {
    if (id == null) return;
    load();
    if (st === 'done' || st === 'todo') status[id] = st;
    else if (st === 'bm') { if (bms.indexOf(id) < 0) bms.push(id); }
    else delete status[id];
    save();
    refreshTask(id);
    renderBar();
    emit();
  }

  function isBm(id) {
    load();
    return bms.indexOf(id) >= 0;
  }

  function toggleBm(id) {
    if (id == null) return false;
    load();
    var i = bms.indexOf(id);
    var now;
    if (i >= 0) { bms.splice(i, 1); now = false; }
    else { bms.push(id); now = true; }
    save();
    refreshTask(id);
    renderBar();
    emit();
    return now;
  }

  function counts() {
    load();
    var ids = libraryIds();
    var total = 0, done = 0, todo = 0, bm = 0, id, i;
    for (id in ids) { if (Object.prototype.hasOwnProperty.call(ids, id)) total++; }
    if (total > 0) {
      for (id in status) {
        if (!Object.prototype.hasOwnProperty.call(status, id) || !ids[id]) continue;
        if (status[id] === 'done') done++;
        else if (status[id] === 'todo') todo++;
      }
      for (i = 0; i < bms.length; i++) if (ids[bms[i]]) bm++;
    } else {
      for (id in status) {
        if (!Object.prototype.hasOwnProperty.call(status, id)) continue;
        if (status[id] === 'done') done++;
        else if (status[id] === 'todo') todo++;
      }
      bm = bms.length;
    }
    var pct = total ? Math.round(done * 100 / total) : 0;
    return { total: total, done: done, todo: todo, bm: bm, pct: pct };
  }

  function on(ev, fn) {
    if (ev !== 'change' || typeof fn !== 'function') return function () {};
    subs.push(fn);
    return function () {
      var i = subs.indexOf(fn);
      if (i >= 0) subs.splice(i, 1);
    };
  }

  /* ---------- разметка ---------- */
  function escAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buttonsHtml(id) {
    var st = statusOf(id);
    var bm = isBm(id);
    var a = escAttr(id);
    return '<button type="button" class="bm-btn' + (bm ? ' on' : '') + '" data-act="bm" data-task="' + a + '" title="' + (bm ? 'Убрать из закладок' : 'В закладки') + '">' + (bm ? '★' : '☆') + '</button>' +
      '<button type="button" class="st-btn' + (st === 'new' ? ' on' : '') + '" data-act="st" data-st="new" data-task="' + a + '">○ не решал</button>' +
      '<button type="button" class="st-btn' + (st === 'todo' ? ' on' : '') + '" data-act="st" data-st="todo" data-task="' + a + '">↻ в работе</button>' +
      '<button type="button" class="st-btn' + (st === 'done' ? ' on' : '') + '" data-act="st" data-st="done" data-task="' + a + '">✓ решено</button>';
  }

  // Готовый HTML-блок кнопок для карточки задачи (вставляется в .t-tools).
  function taskTools(id) {
    return '<span class="bm-slot" data-bm-id="' + escAttr(id) + '">' + buttonsHtml(id) + '</span>';
  }

  // Доля решённых среди массива задач темы.
  function topicProgress(topicId, tasks) {
    load();
    var arr = tasks;
    if (!arr || !arr.length) {
      arr = [];
      var A = window.ALG || { tasks: [] };
      var G = window.GEO || { tasks: [] };
      var P = window.PROTASOV_TASKS || [];
      var all = (A.tasks || []).concat(G.tasks || [], P);
      for (var i = 0; i < all.length; i++) {
        if (all[i] && all[i].topicId === topicId) arr.push(all[i]);
      }
    }
    var total = arr.length, done = 0;
    for (var j = 0; j < total; j++) {
      var id = (arr[j] && typeof arr[j] === 'object') ? arr[j].id : arr[j];
      if (status[id] === 'done') done++;
    }
    var pct = total ? Math.round(done * 100 / total) : 0;
    return { done: done, total: total, pct: pct };
  }

  /* ---------- отрисовка ---------- */
  function renderBar() {
    var el = document.getElementById('bm-bar');
    if (!el) return;
    var c = counts();
    el.innerHTML = '<div class="bm-bar-txt">Пройдено ' + c.done + ' из ' + c.total + ' · ' + c.pct + '% · в работе ' + c.todo + ' · в закладках ' + c.bm + '</div>' +
      '<div class="prog"><i style="width:' + c.pct + '%"></i></div>';
  }

  function refreshTask(id) {
    if (typeof document === 'undefined') return;
    var slots = document.querySelectorAll('.bm-slot');
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].getAttribute('data-bm-id') === String(id)) {
        slots[i].innerHTML = buttonsHtml(id);
      }
    }
  }

  function renderAll() {
    if (typeof document === 'undefined') return;
    var slots = document.querySelectorAll('.bm-slot');
    for (var i = 0; i < slots.length; i++) {
      var id = slots[i].getAttribute('data-bm-id');
      if (id != null) slots[i].innerHTML = buttonsHtml(id);
    }
  }

  /* ---------- события ---------- */
  function findAct(node) {
    var el = node;
    while (el && el !== document && el.getAttribute) {
      if (el.getAttribute('data-act')) return el;
      el = el.parentNode;
    }
    return null;
  }

  function onClick(e) {
    var b = findAct(e.target);
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act !== 'bm' && act !== 'st') return;
    var id = b.getAttribute('data-task');
    if (!id) return;
    // свои кнопки — не пускаем в обработчик app.js (sol/ans)
    if (e.stopPropagation) e.stopPropagation();
    if (e.preventDefault) e.preventDefault();
    if (act === 'bm') {
      toggleBm(id);
      return;
    }
    var st = b.getAttribute('data-st') || 'new';
    var cur = statusOf(id);
    if (st === cur) set(id, 'new');
    else set(id, st);
  }

  function init() {
    if (bound) return;
    bound = true;
    if (typeof document !== 'undefined') {
      document.addEventListener('click', onClick, false);
      renderAll();
      renderBar();
    }
  }

  window.Bookmarks = {
    init: init,
    get: get,
    set: set,
    toggleBm: toggleBm,
    isBm: isBm,
    counts: counts,
    on: on,
    taskTools: taskTools,
    topicProgress: topicProgress,
    renderBar: renderBar,
    renderAll: renderAll
  };

  // сами навешиваем слушатели, init() можно не вызывать
  init();
})();
