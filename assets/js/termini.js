/* ============================================================
   Termini 落地页 —— 语言 / 主题切换 + 导航高亮 + 滚动浮现 + 阅读进度
   语言与主题都写在 <html> 的 data-* 上，样式表据此显隐。
   ============================================================ */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      /* 隐私模式下写不了，忽略 */
    }
    return null;
  }

  /* ---------------- 语言 ---------------- */

  function setLang(lang) {
    lang = lang === 'en' ? 'en' : 'zh';
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'en' ? 'en' : 'zh-CN');
    store('termini-lang', lang);
    var buttons = document.querySelectorAll('[data-lang-set]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('is-active', buttons[i].getAttribute('data-lang-set') === lang);
    }
  }

  /* ---------------- 主题 ---------------- */

  function setTheme(theme) {
    theme = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    store('termini-theme-v2', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#ffffff');
  }

  /* ---------------- 滚动浮现 ---------------- */

  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      for (var i = 0; i < items.length; i++) items[i].classList.add('is-in');
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
    );

    for (var j = 0; j < items.length; j++) observer.observe(items[j]);
  }

  /* ---------------- 导航高亮 + 阅读进度 ---------------- */

  function initScroll() {
    var nav = document.getElementById('tm-nav');
    var bar = document.getElementById('tm-progress');
    if (!nav) return;

    var ticking = false;

    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      nav.classList.toggle('is-stuck', y > 8);
      if (bar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (max > 0 ? Math.min(1, y / max) * 100 : 0) + '%';
      }
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );

    window.addEventListener('resize', update);
    update();
  }

  function initNavHighlight() {
    var links = document.querySelectorAll('.tm-nav-links a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var targets = {};
    for (var i = 0; i < links.length; i++) {
      var id = links[i].getAttribute('href').slice(1);
      var section = document.getElementById(id);
      if (section) targets[id] = links[i];
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          for (var i = 0; i < links.length; i++) links[i].classList.remove('is-active');
          var active = targets[entry.target.id];
          if (active) active.classList.add('is-active');
        });
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0 }
    );

    Object.keys(targets).forEach(function (id) {
      observer.observe(document.getElementById(id));
    });
  }

  /* ---------------- 功能页签自动播放 ---------------- */

  function initFeatureTabs() {
    var consoleEl = document.querySelector('.tm-console');
    var radios = document.querySelectorAll('input[name="tm-feature"]');
    if (!consoleEl || radios.length < 2 || reduceMotion) return;

    var index = 0;
    var timer = null;
    var stopped = false;
    var visible = true;

    for (var i = 0; i < radios.length; i++) {
      if (radios[i].checked) index = i;
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
        },
        { threshold: 0.1 }
      );
      observer.observe(consoleEl);
    }

    function stop() {
      stopped = true;
      if (timer) clearInterval(timer);
    }

    consoleEl.addEventListener('pointerdown', stop);
    consoleEl.addEventListener('keydown', stop);

    timer = setInterval(function () {
      if (stopped || document.hidden || !visible) return;
      index = (index + 1) % radios.length;
      radios[index].checked = true;
    }, 3600);
  }

  /* ---------------- 视频全屏 ---------------- */

  function initVideoFullscreen() {
    var box = document.querySelector('.tm-hero-video');
    var video = box ? box.querySelector('video') : null;
    var button = box ? box.querySelector('.tm-video-fullscreen') : null;
    if (!box || !video) return;

    function toggle() {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (box.requestFullscreen) {
        box.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    }

    video.addEventListener('click', toggle);
    if (button) button.addEventListener('click', toggle);
  }

  /* ---------------- 事件绑定 ---------------- */

  document.addEventListener('click', function (e) {
    var langBtn = e.target.closest ? e.target.closest('[data-lang-set]') : null;
    if (langBtn) {
      e.preventDefault();
      setLang(langBtn.getAttribute('data-lang-set'));
      return;
    }
    if (e.target.closest && e.target.closest('[data-theme-toggle]')) {
      e.preventDefault();
      setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
    }
  });

  /* ---------------- 初始化 ---------------- */

  setLang(root.getAttribute('data-lang'));
  setTheme(root.getAttribute('data-theme'));
  initReveal();
  initScroll();
  initNavHighlight();
  initFeatureTabs();
  initVideoFullscreen();
})();
