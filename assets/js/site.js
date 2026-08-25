/* ==========================================================================
   Rostrik — site behaviour
   Nav, scroll reveal, hero constellation canvas, phone screen cycling.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------------
     Current year in the footer
     --------------------------------------------------------------------- */
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------------------
     Sticky header state
     --------------------------------------------------------------------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-stuck', window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------------------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');

  if (toggle && nav) {
    var setNav = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
    };

    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setNav(false);
    });
  }

  /* ---------------------------------------------------------------------
     Scroll reveal
     --------------------------------------------------------------------- */
  var revealables = document.querySelectorAll('[data-reveal]');

  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    revealables.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    revealables.forEach(function (el, i) {
      // Stagger siblings that share a parent for a gentle cascade.
      if (!el.style.getPropertyValue('--delay')) {
        var siblings = Array.prototype.filter.call(
          el.parentElement ? el.parentElement.children : [],
          function (n) { return n.hasAttribute && n.hasAttribute('data-reveal'); }
        );
        var idx = siblings.indexOf(el);
        if (idx > 0) el.style.setProperty('--delay', Math.min(idx, 6) * 70 + 'ms');
      }
      revealObserver.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
     Hero phone — cycle through app screens
     --------------------------------------------------------------------- */
  var cycler = document.querySelector('[data-screen-cycle]');
  if (cycler) {
    var frames = Array.prototype.slice.call(cycler.querySelectorAll('img'));
    if (frames.length > 1 && !reduceMotion.matches) {
      var current = 0;
      var timer = null;

      var advance = function () {
        frames[current].classList.remove('is-active');
        current = (current + 1) % frames.length;
        frames[current].classList.add('is-active');
      };

      var start = function () {
        if (!timer) timer = window.setInterval(advance, 3200);
      };
      var stop = function () {
        window.clearInterval(timer);
        timer = null;
      };

      start();

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else start();
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries[0].isIntersecting ? start() : stop();
        }, { threshold: 0.15 }).observe(cycler);
      }
    }
  }

  /* ---------------------------------------------------------------------
     Hero constellation canvas
     A slow drifting network of nodes, echoing the Rostrik banner artwork.
     --------------------------------------------------------------------- */
  var canvas = document.getElementById('constellation');

  if (canvas && canvas.getContext && !reduceMotion.matches) {
    var ctx = canvas.getContext('2d');
    var nodes = [];
    var raf = null;
    var running = false;
    var w = 0;
    var h = 0;
    var dpr = 1;
    var pointer = { x: -9999, y: -9999 };

    var LINK_DIST = 132;
    var PALETTE = ['248, 129, 26', '46, 134, 232', '255, 169, 77'];

    var resize = function () {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var target = Math.round(Math.min(90, Math.max(26, (w * h) / 16000)));
      nodes = [];
      for (var i = 0; i < target; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.7 + 0.7,
          c: PALETTE[Math.floor(Math.random() * PALETTE.length)]
        });
      }
    };

    var draw = function () {
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];

        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -20) n.x = w + 20;
        if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        if (n.y > h + 20) n.y = -20;

        // Gentle drift toward the pointer when it is close by.
        var pdx = pointer.x - n.x;
        var pdy = pointer.y - n.y;
        var pd2 = pdx * pdx + pdy * pdy;
        if (pd2 < 26000) {
          n.x -= pdx * 0.0016;
          n.y -= pdy * 0.0016;
        }

        for (var j = i + 1; j < nodes.length; j++) {
          var m = nodes[j];
          var dx = n.x - m.x;
          var dy = n.y - m.y;
          var d2 = dx * dx + dy * dy;
          if (d2 > LINK_DIST * LINK_DIST) continue;
          var alpha = (1 - Math.sqrt(d2) / LINK_DIST) * 0.3;
          ctx.strokeStyle = 'rgba(' + n.c + ',' + alpha.toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(' + n.c + ',0.72)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = window.requestAnimationFrame(draw);
    };

    var startCanvas = function () {
      if (running) return;
      running = true;
      raf = window.requestAnimationFrame(draw);
    };

    var stopCanvas = function () {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = null;
    };

    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    });

    window.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    }, { passive: true });

    window.addEventListener('pointerleave', function () {
      pointer.x = pointer.y = -9999;
    });

    document.addEventListener('visibilitychange', function () {
      document.hidden ? stopCanvas() : startCanvas();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries[0].isIntersecting ? startCanvas() : stopCanvas();
      }, { threshold: 0 }).observe(canvas);
    }

    resize();
    startCanvas();
  }
}());
