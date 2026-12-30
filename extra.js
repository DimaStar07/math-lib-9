/* ============================================================
   Extra: страницы «О проекте», «Как пользоваться», описания
   разделов, свёрнутые блоки, чипы главной, тема, кнопка наверх.
   ============================================================ */
(function () {
  'use strict';

  var ALG = window.ALG || { topics: [], tasks: [] };
  var GEO = window.GEO || { topics: [], tasks: [] };
  var PROTASOV = window.PROTASOV_TASKS || [];
  var MODELS = window.MODELS || [];
  var FORMULAS = window.FORMULAS || [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function countTopics() { return ALG.topics.length + GEO.topics.length; }
  function countTasks() { return ALG.tasks.length + GEO.tasks.length + PROTASOV.length; }

  function statRow(items) {
    return '<div class="stat-row">' + items.map(function (s) {
      return '<div class="stat"><b>' + esc(s.n) + '</b><br><span>' + esc(s.label) + '</span></div>';
    }).join('') + '</div>';
  }

  function truncate(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  /* ---------- страницы ---------- */

  var pages = {};

  pages.about = function () {
    var c = window.SECTION_CONTENT && window.SECTION_CONTENT.about;
    if (!c) return '';
    var stats = [
      { n: countTopics(), label: 'тем' },
      { n: countTasks(), label: 'задач' },
      { n: MODELS.length, label: 'моделей' },
      { n: FORMULAS.length, label: 'формул' }
    ];
    var cards = [
      { title: 'Источники', text: 'Учебник Мерзляк 9 класс, материалы Летово и Canvas, сканы конспектов (PDF → изображения → OCR).' },
      { title: 'Что внутри', text: c.whatInside[0] || '' },
      { title: 'Как устроен сайт', text: c.whatInside[3] || '' },
      { title: 'Дисклеймер', text: c.whatInside[5] || '' },
      { title: 'Живые модели', text: MODELS.length + ' интерактивных чертежа: теоремы можно тянуть мышкой, проверка числом на экране.' },
      { title: 'Решатель', text: 'Офлайн-решатель: уравнения, неравенства, системы, прогрессии и простая геометрия — прямо в браузере.' }
    ];
    return '<div class="about-page">' +
      '<div class="about-hero"><h1>' + esc(c.icon) + ' ' + esc(c.title) + '</h1><p>' + esc(c.lead) + '</p></div>' +
      statRow(stats) +
      '<div class="about-grid">' + cards.map(function (cd) {
        return '<div class="about-card"><h3>' + esc(cd.title) + '</h3><p>' + esc(cd.text) + '</p></div>';
      }).join('') + '</div>' +
      '<ol class="howto">' + c.howto.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ol>' +
      '<p><a href="#/">← На главную</a> &nbsp;·&nbsp; <a href="#/how">Как пользоваться →</a></p>' +
      '</div>';
  };

  pages.how = function () {
    var c = window.SECTION_CONTENT && window.SECTION_CONTENT.home;
    var steps = [
      'Поиск: нажми <kbd>/</kbd> — фокус уйдёт в поиск. Ищи по формулировке, числам или названиям тем.',
      'Решения: на карточке задачи нажми «Показать решение» — полный разбор по шагам, или «Только ответ».',
      'Статусы задач: ○ не решал, ↻ в работе, ✓ решено. Закладка ☆. Всё хранится в браузере (localStorage).',
      'Прогресс: полоса на каждой теме и на главной показывает, сколько задач ты решил.',
      'Тёмная тема: кнопка ☀/🌙 в шапке. Выбор запоминается.',
      'Решатель: <a href="#/solve">#/solve</a> — вставь уравнение и получи решение по шагам. Работает офлайн.',
      'Печать: Ctrl+P — решения печатаются раскрытыми.'
    ];
    var tips = [
      { title: 'Закладки ☆', text: 'Нажми ☆ на задаче — она сохранится. Полоса закладок появится на главной.' },
      { title: 'Прогресс по темам', text: 'На каждой теме виден процент решённых задач. Полоса заполняется автоматически.' },
      { title: 'Поиск по числам', text: 'Введи коэффициенты уравнения (например, «5x 6») — решатель найдёт похожие задачи.' },
      { title: 'Модели', text: 'На карточках моделей тяни точки мышкой — чертёж перестраивается, утверждение остаётся верным.' }
    ];
    return '<div class="about-page">' +
      '<div class="about-hero"><h1>📖 Как пользоваться</h1><p>' + esc(c ? c.lead : '') + '</p></div>' +
      '<ol class="howto">' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
      '<div class="about-grid">' + tips.map(function (cd) {
        return '<div class="about-card"><h3>' + esc(cd.title) + '</h3><p>' + esc(cd.text) + '</p></div>';
      }).join('') + '</div>' +
      '<p><a href="#/">← На главную</a> &nbsp;·&nbsp; <a href="#/algebra">Алгебра</a> &nbsp;·&nbsp; <a href="#/geometry">Геометрия</a> &nbsp;·&nbsp; <a href="#/about">О проекте</a></p>' +
      '</div>';
  };

  pages.section = function (id) {
    var c = window.SECTION_CONTENT && window.SECTION_CONTENT[id];
    if (!c) return '';
    var sectionLinks = {
      algebra: { href: '#/algebra', label: 'Перейти к алгебре' },
      geometry: { href: '#/geometry', label: 'Перейти к геометрии' },
      formulas: { href: '#/formulas', label: 'Перейти к формулам' },
      models: { href: '#/models', label: 'Перейти к моделям' },
      solve: { href: '#/solve', label: 'Перейти к решателю' }
    };
    var btn = sectionLinks[id];
    var cards = (c.whatInside || []).map(function (item) {
      var idx = item.indexOf(':');
      if (idx > 0 && idx < 44) {
        return '<div class="about-card"><h3>' + esc(item.slice(0, idx)) + '</h3><p>' + esc(item.slice(idx + 1).trim()) + '</p></div>';
      }
      return '<div class="about-card"><p>' + esc(item) + '</p></div>';
    }).join('');
    var topicsHtml = '';
    if (c.topics && c.topics.length) {
      var allTopics = ALG.topics.concat(GEO.topics);
      var byId = {};
      allTopics.forEach(function (t) { byId[t.id] = t; });
      var links = c.topics.map(function (tid) {
        var t = byId[tid];
        return t ? '<a href="#/topic/' + esc(tid) + '">' + esc(t.title) + '</a>' : '';
      }).filter(Boolean);
      if (links.length) {
        topicsHtml = '<h3 class="sect" style="margin-top:20px">Темы раздела</h3><p>' + links.join(' · ') + '</p>';
      }
    }
    return '<div class="about-page">' +
      '<div class="about-hero"><h1>' + esc(c.icon) + ' ' + esc(c.title) + '</h1><p>' + esc(c.lead) + '</p></div>' +
      (c.forWhom ? '<p class="small muted">' + esc(c.forWhom) + '</p>' : '') +
      (c.stats && c.stats.length ? statRow(c.stats) : '') +
      '<div class="about-grid">' + cards + '</div>' +
      (c.howto && c.howto.length ? '<ol class="howto">' + c.howto.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ol>' : '') +
      topicsHtml +
      '<p>' +
      (btn ? '<a href="' + btn.href + '">' + esc(btn.label) + '</a> &nbsp;·&nbsp; ' : '') +
      '<a href="#/">← На главную</a>' +
      '</p>' +
      '</div>';
  };

  /* ---------- свёрнутый блок «О разделе» ---------- */

  function summaryHtml(id) {
    var c = window.SECTION_CONTENT && window.SECTION_CONTENT[id];
    if (!c) return '';
    var items = (c.whatInside || []).slice(0, 3).map(function (s) { return '<li>' + esc(truncate(s, 80)) + '</li>'; }).join('');
    return '<div class="about-card" style="margin:14px 0">' +
      '<details class="sect-about"><summary>О разделе</summary>' +
      '<p class="small muted" style="margin:8px 0">' + esc(c.lead) + '</p>' +
      (items ? '<ul class="small" style="margin:6px 0;padding-left:20px">' + items + '</ul>' : '') +
      '<a class="small" href="#/section/' + esc(id) + '">Подробнее →</a>' +
      '</details></div>';
  }

  /* ---------- чипы главной ---------- */

  function homeChips() {
    return '<div class="chips-row">' +
      '<a class="chip" href="#/about">О проекте</a>' +
      '<a class="chip" href="#/how">Как пользоваться</a>' +
      '<a class="chip" href="#/algebra">Все темы</a>' +
      '<a class="chip" href="#/models">Живые модели</a>' +
      '</div>';
  }

  /* ---------- тема ---------- */

  var theme = {
    _current: null,

    get: function () {
      if (this._current) return this._current;
      var t = 'light';
      try { t = localStorage.getItem('ml_theme') || ''; } catch (e) {}
      if (t !== 'dark' && t !== 'light') {
        t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
      }
      return t;
    },

    apply: function (t) {
      this._current = t;
      document.documentElement.setAttribute('data-theme', t);
      var btn = document.getElementById('themeBtn');
      if (btn) btn.textContent = t === 'dark' ? '☀' : '🌙';
    },

    init: function () {
      this.apply(this.get());
      var topIn = document.querySelector('.top-in');
      if (!topIn) return;
      if (document.getElementById('themeBtn')) {
        // обновить иконку если кнопка уже есть
        var btn = document.getElementById('themeBtn');
        btn.textContent = this._current === 'dark' ? '☀' : '🌙';
        return;
      }
      var b = document.createElement('button');
      b.id = 'themeBtn';
      b.className = 'theme-toggle';
      b.type = 'button';
      b.title = 'Светлая/тёмная тема';
      b.textContent = this._current === 'dark' ? '☀' : '🌙';
      b.addEventListener('click', function () { theme.toggle(); });
      topIn.appendChild(b);
    },

    toggle: function () {
      var next = this._current === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('ml_theme', next); } catch (e) {}
      this.apply(next);
    }
  };

  /* ---------- кнопка «наверх» ---------- */

  var backTopInited = false;

  function backTop() {
    if (backTopInited) return;
    backTopInited = true;
    var a = document.createElement('a');
    a.className = 'back-top';
    a.href = '#/';
    a.title = 'Наверх';
    a.textContent = '↑';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.scrollTo) {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (er) { window.scrollTo(0, 0); }
      }
    });
    document.body.appendChild(a);
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          document.body.classList.toggle('scrolled', window.scrollY > 400);
          ticking = false;
        });
      }
    });
  }

  /* ---------- привязка после рендера ---------- */

  function bindPage(page, parts) {
    var app = document.getElementById('app');
    if (!app) return;
    var sectPages = { algebra: 1, geometry: 1, formulas: 1, models: 1, solve: 1 };
    if (sectPages[page]) {
      if (!app.querySelector('.sect-about')) {
        var s = summaryHtml(page);
        if (s) app.insertAdjacentHTML('afterbegin', s);
      }
    }
    if (page === '' || page === 'home') {
      if (!app.querySelector('.chips-row')) {
        app.insertAdjacentHTML('beforeend', homeChips());
      }
    }
    backTop();
    if (window.Bookmarks && window.Bookmarks.renderBar) {
      try { window.Bookmarks.renderBar(); } catch (e) {}
    }
  }

  /* ---------- экспорт ---------- */

  window.Extra = {
    pages: pages,
    summaryHtml: summaryHtml,
    homeChips: homeChips,
    theme: theme,
    backTop: backTop,
    bindPage: bindPage
  };

  /* ---------- автоинициализация темы ---------- */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { theme.init(); });
  } else {
    theme.init();
  }

})();