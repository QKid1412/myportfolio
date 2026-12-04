/* Amber Qi — portfolio behaviour. Plain JS, no dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var SKINS = ['arcade', 'radar', 'editorial', 'terminal'];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };
  function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function skin() { return root.getAttribute('data-skin'); }

  /* ------------------------------------------------------------ skin + mode */
  var skinButtons = $$('[data-skin-set]');
  var modeBtn = $('.mode-btn');
  var themeMeta = $('meta[name="theme-color"]');

  function syncControls() {
    var s = skin();
    skinButtons.forEach(function (b) {
      var on = b.getAttribute('data-skin-set') === s;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    var light = root.getAttribute('data-mode') === 'light';
    modeBtn.setAttribute('aria-pressed', light ? 'true' : 'false');
    modeBtn.setAttribute('aria-label', light ? 'Dark mode' : 'Light mode');
    if (themeMeta) themeMeta.setAttribute('content', cssVar('--bg') || '#0f0c24');
  }

  function setSkin(s, announce) {
    if (SKINS.indexOf(s) < 0) return;
    root.setAttribute('data-skin', s);
    store.set('aq-skin', s);
    syncControls();
    trackSkin(s);
    document.dispatchEvent(new CustomEvent('skinchange', { detail: s }));
    if (announce) toast('Skin', s.charAt(0).toUpperCase() + s.slice(1) + ' loaded');
  }
  function setMode(m) {
    root.setAttribute('data-mode', m);
    store.set('aq-mode', m);
    syncControls();
    document.dispatchEvent(new CustomEvent('skinchange', { detail: skin() }));
  }

  skinButtons.forEach(function (b, i) {
    b.addEventListener('click', function () { setSkin(b.getAttribute('data-skin-set')); });
    b.addEventListener('keydown', function (e) {
      var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var next = skinButtons[(i + d + skinButtons.length) % skinButtons.length];
      setSkin(next.getAttribute('data-skin-set'));
      next.focus();
    });
  });
  modeBtn.addEventListener('click', function () {
    setMode(root.getAttribute('data-mode') === 'light' ? 'dark' : 'light');
  });

  /* ------------------------------------------------------------ mobile nav */
  var menuBtn = $('.menu-btn');
  function closeNav() { root.classList.remove('nav-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Open menu'); }
  menuBtn.addEventListener('click', function () {
    var open = root.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', closeNav); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('nav-open')) { closeNav(); menuBtn.focus(); } });

  /* ------------------------------------------------------------ scroll progress + active nav */
  var bar = $('.progress span');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max) : 0);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
        unlockForSection(id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach(function (s) { secObs.observe(s); });
  }

  /* ------------------------------------------------------------ reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = ((i % 3) * 70) + 'ms';
      revObs.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------------------------------------------------------ count-up stats */
  var counters = $$('[data-count]');
  function fmt(n) { return n.toLocaleString('en-US'); }
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cObs.unobserve(en.target);
        var el = en.target, end = +el.getAttribute('data-count'), t0 = performance.now(), dur = 1400;
        (function step(t) {
          var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = fmt(Math.round(end * e));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { c.textContent = '0'; cObs.observe(c); });
  }

  /* ------------------------------------------------------------ typewriter */
  var tw = $('.typewrite');
  if (tw && !reducedMotion.matches) {
    var words = JSON.parse(tw.getAttribute('data-words'));
    var wi = 0, txt = words[0], deleting = true;
    tw.setAttribute('aria-label', words.join(', '));
    (function tick() {
      var full = words[wi % words.length];
      txt = deleting ? full.slice(0, txt.length - 1) : full.slice(0, txt.length + 1);
      tw.textContent = txt;
      var delay = deleting ? 45 : 95 + Math.random() * 60;
      if (!deleting && txt === full) { delay = 2000; deleting = true; }
      else if (deleting && txt === '') { deleting = false; wi++; delay = 350; }
      setTimeout(tick, delay);
    })();
  }

  /* ------------------------------------------------------------ copy email */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      var done = function () {
        b.setAttribute('data-copied', '');
        setTimeout(function () { b.removeAttribute('data-copied'); }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {});
    });
  });

  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ------------------------------------------------------------ toasts + achievements */
  var toastBox = $('.toasts');
  function toast(title, text) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg><div><b></b><span></span></div>';
    t.querySelector('b').textContent = title;
    t.querySelector('span').textContent = text;
    toastBox.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 3600);
  }

  var ACH = {
    about: ['Lore reader', 'You read the backstory.'],
    work: ['Boss rush', 'Seven bosses, all defeated.'],
    archive: ['Archaeologist', 'Found the retro vault.'],
    contact: ['The end?', 'Reached the final level.'],
    shapeshifter: ['Shape-shifter', 'Tried every skin.'],
    rocketeer: ['Rocket scientist', 'Scored 5 in Flappy Rocket.'],
    konami: ['Old school', 'Cheat code accepted.']
  };
  var unlocked = {};
  try { unlocked = JSON.parse(store.get('aq-ach') || '{}') || {}; } catch (e) { unlocked = {}; }
  var achCount = $('#ach-count'), achTotal = $('#ach-total');
  if (achTotal) achTotal.textContent = Object.keys(ACH).length;
  function renderAch() { if (achCount) achCount.textContent = Object.keys(unlocked).filter(function (k) { return ACH[k]; }).length; }
  renderAch();
  function unlock(key) {
    if (!ACH[key] || unlocked[key]) return;
    unlocked[key] = 1;
    store.set('aq-ach', JSON.stringify(unlocked));
    renderAch();
    if (skin() === 'arcade' || key === 'konami' || key === 'shapeshifter') toast('Achievement unlocked · ' + ACH[key][0], ACH[key][1]);
  }
  function unlockForSection(id) { if (skin() === 'arcade' && ACH[id]) unlock(id); }
  var arch = $('#archive');
  if (arch && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { if (en[0].isIntersecting && skin() === 'arcade') unlock('archive'); }, { threshold: 0.3 }).observe(arch);
  }
  var seenSkins = {};
  try { seenSkins = JSON.parse(store.get('aq-skins') || '{}') || {}; } catch (e) { seenSkins = {}; }
  function trackSkin(s) {
    seenSkins[s] = 1;
    store.set('aq-skins', JSON.stringify(seenSkins));
    if (SKINS.every(function (k) { return seenSkins[k]; })) unlock('shapeshifter');
  }
  trackSkin(skin());

  /* ------------------------------------------------------------ pixel rocket (arcade) */
  var ROCKET = [
    '....rr....',
    '...rrrr...',
    '...wwww...',
    '..wwwwww..',
    '..wwccww..',
    '..wwccww..',
    '..wwwwww..',
    '..wwwwww..',
    '.rwwwwwwr.',
    'rrwwwwwwrr',
    'rr.wwww.rr',
    'r..yyyy..r',
    '....yy....',
    '...oyyo...',
    '....oo....'
  ];
  function pixelSvg(rows, colours) {
    var w = rows[0].length, h = rows.length, body = '', flame = '';
    rows.forEach(function (row, y) {
      for (var x = 0; x < w; x++) {
        var c = row[x];
        if (c === '.') continue;
        var r = '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + colours[c] + '"/>';
        if (c === 'y' || c === 'o') flame += r; else body += r;
      }
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg">' + body + '<g class="flame">' + flame + '</g></svg>';
  }
  function paintRocket() {
    var el = $('[data-pixel="rocket"]');
    if (!el) return;
    el.innerHTML = pixelSvg(ROCKET, { r: cssVar('--accent-2'), w: cssVar('--text'), c: cssVar('--accent-3'), y: cssVar('--accent'), o: '#ff8a3d' });
  }
  paintRocket();
  document.addEventListener('skinchange', paintRocket);

  /* ------------------------------------------------------------ continue countdown (arcade) */
  var cd = $('#countdown');
  if (cd && !reducedMotion.matches && 'IntersectionObserver' in window) {
    var n = 9, cdTimer = null;
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !cdTimer) {
        cdTimer = setInterval(function () {
          n = n <= 0 ? 9 : n - 1;
          cd.textContent = n === 0 ? '0 · INSERT COIN' : n;
        }, 1000);
      } else if (!en[0].isIntersecting && cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    }).observe(cd);
  }

  /* ------------------------------------------------------------ radar scope */
  (function radar() {
    var canvas = $('#radar-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var BLIPS = [
      { t: 'C#/.NET', r: 0.36, a: 38 }, { t: 'Angular', r: 0.62, a: 128 }, { t: 'Kafka', r: 0.8, a: 212 },
      { t: 'Azure', r: 0.52, a: 296 }, { t: 'SQL Server', r: 0.78, a: 345 }, { t: 'TypeScript', r: 0.3, a: 245 },
      { t: 'EF Core', r: 0.66, a: 72 }, { t: 'xUnit', r: 0.86, a: 165 }
    ];
    var size = 0, dpr = 1, angle = 0, last = 0, running = false, visible = false, col = {};

    function readColours() {
      col = { line: cssVar('--line'), soft: cssVar('--line-soft'), acc: cssVar('--accent'), acc2: cssVar('--accent-2'), text: cssVar('--text'), muted: cssVar('--muted'), bg: cssVar('--surface') };
    }
    function resize() {
      var w = canvas.parentElement.clientWidth;
      if (!w) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = w;
      canvas.width = w * dpr; canvas.height = w * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function draw() {
      if (!size) return;
      var c = size / 2, R = c - 22, rad = Math.PI / 180;
      ctx.clearRect(0, 0, size, size);
      // scope face
      ctx.globalAlpha = 1;
      ctx.fillStyle = col.bg; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (var i = 1; i <= 4; i++) { ctx.beginPath(); ctx.arc(c, c, R * i / 4, 0, Math.PI * 2); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(c - R, c); ctx.lineTo(c + R, c); ctx.moveTo(c, c - R); ctx.lineTo(c, c + R); ctx.stroke();
      // bearing ticks
      ctx.fillStyle = col.muted; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var d = 0; d < 360; d += 10) {
        var a = (d - 90) * rad, len = d % 30 === 0 ? 8 : 4;
        ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * R, c + Math.sin(a) * R); ctx.lineTo(c + Math.cos(a) * (R + len), c + Math.sin(a) * (R + len)); ctx.stroke();
        if (d % 90 === 0) ctx.fillText(('00' + d).slice(-3), c + Math.cos(a) * (R + 15), c + Math.sin(a) * (R + 15));
      }
      // sweep
      var sweep = angle;
      var trail = 70 * rad;
      if (ctx.createConicGradient) {
        var g = ctx.createConicGradient(sweep - trail, c, c);
        g.addColorStop(0, 'transparent');
        g.addColorStop(trail / (Math.PI * 2), col.acc);
        g.addColorStop(trail / (Math.PI * 2) + 0.0001, 'transparent');
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
      } else {
        for (var s = 0; s < 14; s++) {
          ctx.globalAlpha = 0.02 * (14 - s);
          ctx.fillStyle = col.acc; ctx.beginPath(); ctx.moveTo(c, c);
          ctx.arc(c, c, R, sweep - (s + 1) * trail / 14, sweep - s * trail / 14); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(sweep) * R, c + Math.sin(sweep) * R); ctx.stroke();
      // blips fade after the sweep passes
      ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      BLIPS.forEach(function (b) {
        var ba = (b.a - 90) * rad;
        var diff = ((sweep - ba) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        var k = reducedMotion.matches ? 0.85 : Math.max(0.18, 1 - diff / (Math.PI * 1.6));
        var x = c + Math.cos(ba) * R * b.r, y = c + Math.sin(ba) * R * b.r;
        ctx.globalAlpha = k * 0.35; ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col.text; ctx.fillText(b.t, x + 9, y - 9);
      });
      // own position
      ctx.globalAlpha = 1; ctx.fillStyle = col.acc2;
      ctx.beginPath(); ctx.moveTo(c, c - 7); ctx.lineTo(c + 6, c + 6); ctx.lineTo(c, c + 3); ctx.lineTo(c - 6, c + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col.acc2; ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('AQ', c, c + 18);
    }
    function frame(t) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      angle = (angle + dt * (Math.PI * 2 / 4.5)) % (Math.PI * 2);
      draw();
      requestAnimationFrame(frame);
    }
    function update() {
      var should = skin() === 'radar' && visible && !document.hidden && !reducedMotion.matches;
      if (skin() === 'radar') { readColours(); if (!size || canvas.width === 0) resize(); }
      if (should && !running) { running = true; last = 0; requestAnimationFrame(frame); }
      else if (!should) { running = false; if (skin() === 'radar') { if (reducedMotion.matches) angle = -Math.PI / 4; draw(); } }
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (skin() === 'radar') resize(); }).observe(canvas.parentElement);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; update(); }).observe(canvas);
    else visible = true;
    document.addEventListener('skinchange', function () { size = 0; setTimeout(update, 30); });
    document.addEventListener('visibilitychange', update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (skin() === 'radar') draw(); });
    readColours(); update();
  })();

  /* ------------------------------------------------------------ terminal */
  (function terminal() {
    var out = $('#term-out'), form = $('#term-form'), input = $('#term-in'), term = $('#term');
    if (!out) return;
    var hist = [], hi = 0, booted = false;

    function line(text, cls) {
      var d = document.createElement('div');
      d.className = cls || 'ln-out';
      d.textContent = text;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
      return d;
    }
    function linkLine(label, href) {
      var d = document.createElement('div');
      d.className = 'ln-out';
      var a = document.createElement('a');
      a.href = href; a.textContent = label;
      if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      d.appendChild(a); out.appendChild(d); out.scrollTop = out.scrollHeight;
    }
    function go(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' }); }

    var FILES = 'about.md  work/  experience.log  skills.json  side-projects/  archive/  contact.sh';
    var CMDS = {
      help: function () {
        [
          'Available commands:',
          '  whoami            who is this',
          '  ls [dir]          list files (try: ls work)',
          '  cat <file>        read a file (about.md, experience.log, skills.json)',
          '  open <section>    jump to about | work | experience | skills | projects | contact',
          '  ./contact.sh      ways to reach me',
          '  skin <name>       arcade | radar | editorial | terminal',
          '  theme <mode>      light | dark',
          '  play              launch Flappy Rocket',
          '  history, clear, date, echo'
        ].forEach(function (t, i) { line(t, i ? 'ln-out' : 'ln-acc'); });
      },
      whoami: function () {
        line('Amber (Qingyun) Qi', 'ln-acc');
        line('Senior Software Engineer · 7+ years · C#/.NET, SQL Server, Angular, TypeScript, Azure');
        line('Builds real-time integrations, scheduling logic and rules engines, then ships them.');
      },
      ls: function (arg) {
        arg = (arg || '').replace(/\/$/, '');
        if (!arg || arg === '.' || arg === '~') return line(FILES);
        if (arg === 'work') return line('kafka-integration/  scheduling-module/  perf-10s-to-1s/  rules-engine/  planning-grid/  third-party-feed/  releases-go-live/');
        if (arg === 'side-projects') {
          line('starry-soul/  bean-bean-bam/  vibe-deploy/  git-contribution-analyzer/');
          linkLine('live: starrysoul.vercel.app', 'https://starrysoul.vercel.app');
          linkLine('live: bean-bean-bam.vercel.app', 'https://bean-bean-bam.vercel.app');
          return;
        }
        if (arg === 'archive') return line('flappy-rocket/  kinematics/  draw-and-guess/  image-to-sound/  2048/  rails-app/');
        line('ls: cannot access \'' + arg + '\': No such file or directory', 'ln-warn');
      },
      cat: function (arg) {
        if (arg === 'about.md') {
          line('# About', 'ln-acc');
          line('Senior full-stack developer. Since 2020: a port management SaaS platform used by port authorities worldwide.');
          line('Business degree first, then Computing Science at SFU (graphics, animation, games).');
          line('Off the clock: video games, basketball, cooking, books, films.');
        } else if (arg === 'experience.log') {
          line('2020-08..now   Senior Software Developer   Wärtsilä (formerly Portlink)', 'ln-acc');
          line('  2026  Kafka layer · go-live release lines · real-time editing (SignalR) · env replica');
          line('  2024  notification rules · field configuration · caching · server-side sessions');
          line('  2022  client programmes · dynamic forms · Angular 9→13 · time-chaining logic');
          line('  2020  interactive Leaflet map · credentials portal');
          line('2019-09..2020-05  Software Engineer        Jackpot Digital');
          line('2015..2018     BSc Computing Science       Simon Fraser University');
          line('2017-01..04    Software Developer Co-op    Colligo Networks');
          line('2010..2014     BBA                         Jilin University');
        } else if (arg === 'skills.json') {
          line('{\n  "languages": ["C#", "TypeScript", "JavaScript", "SQL"],\n  "backend":   [".NET", "ASP.NET Core", "EF Core", "SQL Server", "Kafka"],\n  "frontend":  ["Angular", "RxJS"],\n  "cloud":     ["Azure App Service", "Azure Functions", "xUnit"],\n  "side_projects": ["Next.js", "React", "Three.js", "Python", "FastAPI", "PostgreSQL", "Supabase"],\n  "previously_used": ["Java", "WPF", "C++", "OpenGL", "Node.js", "MongoDB", "Ruby on Rails", "Jenkins"]\n}');
        } else if (arg === 'contact.sh') {
          line('#!/bin/sh\necho "mailto:amberqi1123@gmail.com"', 'ln-out');
        } else if (!arg) {
          line('cat: missing file operand. Try: cat about.md', 'ln-warn');
        } else {
          line('cat: ' + arg + ': No such file or directory', 'ln-warn');
        }
      },
      open: function (arg) {
        var map = { about: 'about', work: 'work', experience: 'experience', skills: 'skills', projects: 'projects', 'side-projects': 'projects', archive: 'archive', contact: 'contact' };
        var id = map[(arg || '').replace(/\/$/, '').replace(/\.(md|log|json|sh)$/, '')];
        if (!id) return line('open: which section? about | work | experience | skills | projects | contact', 'ln-warn');
        line('→ #' + id, 'ln-acc'); go(id);
      },
      './contact.sh': function () {
        line('Opening channels...', 'ln-acc');
        linkLine('mailto: amberqi1123@gmail.com', 'mailto:amberqi1123@gmail.com');
        linkLine('linkedin.com/in/amber-qi-119b03132', 'https://www.linkedin.com/in/amber-qi-119b03132/');
        linkLine('github.com/QKid1412', 'https://github.com/QKid1412');
      },
      skin: function (arg) {
        if (SKINS.indexOf(arg) < 0) return line('usage: skin arcade | radar | editorial | terminal', 'ln-warn');
        line('Loading skin: ' + arg + ' ...', 'ln-acc');
        setTimeout(function () { setSkin(arg); }, 250);
      },
      theme: function (arg) {
        if (arg !== 'light' && arg !== 'dark') return line('usage: theme light | dark', 'ln-warn');
        setMode(arg); line('Theme set to ' + arg + '.', 'ln-acc');
      },
      play: function () { line('Launching Flappy Rocket...', 'ln-acc'); openGame(); },
      history: function () { hist.forEach(function (h, i) { line(String(i + 1).padStart(4) + '  ' + h); }); },
      clear: function () { out.innerHTML = ''; },
      date: function () { line(new Date().toString()); },
      echo: function (arg) { line(arg || ''); },
      exit: function () { line('There is no escape. Try: skin arcade', 'ln-warn'); }
    };
    CMDS.contact = CMDS['./contact.sh'];
    CMDS.cd = CMDS.open;
    CMDS.about = function () { CMDS.cat('about.md'); };
    CMDS.work = function () { CMDS.ls('work'); line('Run "open work" for the details.'); };
    CMDS.skills = function () { CMDS.cat('skills.json'); };
    CMDS.experience = function () { CMDS.cat('experience.log'); };
    CMDS.projects = function () { CMDS.ls('side-projects'); };

    function run(raw) {
      var cmd = raw.trim();
      if (!cmd) return;
      line(cmd, 'ln-cmd');
      hist.push(cmd); hi = hist.length;
      var parts = cmd.split(/\s+/), name = parts[0].toLowerCase(), arg = parts.slice(1).join(' ');
      if (name === 'sudo') return line('amber is not in the sudoers file. This incident will be reported.', 'ln-warn');
      if (name === 'rm') return line('Nice try.', 'ln-warn');
      if (/coffee|tea/.test(cmd)) return line('418: I\'m a teapot.', 'ln-warn');
      if (name === 'vim' || name === 'emacs' || name === 'nano') return line('Editor wars are out of scope for this portfolio.', 'ln-warn');
      var fn = CMDS[name] || CMDS[cmd.toLowerCase()];
      if (fn) fn(arg); else line('command not found: ' + name + '. Type "help".', 'ln-warn');
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); input.value = hist[hi]; }
      else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
      else if (e.key === 'Tab' && input.value) {
        var v = input.value.toLowerCase();
        var match = Object.keys(CMDS).filter(function (k) { return k.indexOf(v) === 0; });
        if (match.length === 1) { e.preventDefault(); input.value = match[0] + ' '; }
      }
    });
    term.addEventListener('click', function (e) { if (!e.target.closest('a') && !window.getSelection().toString()) input.focus({ preventScroll: true }); });

    function boot() {
      if (booted || skin() !== 'terminal') return;
      booted = true;
      line('Welcome. This page is also a shell.', 'ln-acc');
      var demo = 'whoami', i = 0;
      if (reducedMotion.matches) { run(demo); line('Type "help" to look around.'); return; }
      (function typeIt() {
        if (i <= demo.length) { input.value = demo.slice(0, i++); setTimeout(typeIt, 110); }
        else { setTimeout(function () { input.value = ''; run(demo); line('Type "help" to look around.'); }, 300); }
      })();
    }
    document.addEventListener('skinchange', function () { setTimeout(boot, 200); });
    boot();
  })();

  /* ------------------------------------------------------------ Flappy Rocket remaster */
  var dialog = $('#game');
  var openGame = function () {};
  (function game() {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var canvas = $('#game-canvas'), ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height, PX = 4;
    var scoreEl = $('#g-score'), bestEl = $('#g-best');
    var best = +(store.get('aq-best') || 0);
    bestEl.textContent = best;
    var S, raf = 0, last = 0, col = {}, opener = null;
    var stars = [];
    for (var i = 0; i < 40; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < 0.3 ? 2 : 1, v: 10 + Math.random() * 30 });
    var SHIP = [
      '..rr......',
      '.rwwwww...',
      'owwwccwww.',
      'yowwccwwwr',
      'owwwwwwww.',
      '.rwwwww...',
      '..rr......'
    ];

    function reset() {
      S = { state: 'ready', y: H / 2, vy: 0, cols: [], t: 0, score: 0, spawn: 0 };
      scoreEl.textContent = 0;
    }
    function readCol() {
      col = { bg: cssVar('--bg'), text: cssVar('--text'), acc: cssVar('--accent'), acc2: cssVar('--accent-2'), acc3: cssVar('--accent-3'), line: cssVar('--line'), surf: cssVar('--surface-2'), muted: cssVar('--muted') };
    }
    function thrust() {
      if (S.state === 'ready') S.state = 'play';
      if (S.state === 'over') { if (S.t > 0.5) reset(); return; }
      S.vy = -250;
    }
    function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x / PX) * PX, Math.round(y / PX) * PX, w, h); }
    function drawShip(x, y) {
      var map = { r: col.acc2, w: col.text, c: col.acc3, y: col.acc, o: '#ff8a3d' };
      var flick = Math.floor(S.t * 12) % 2;
      SHIP.forEach(function (row, ry) {
        for (var rx = 0; rx < row.length; rx++) {
          var ch = row[rx];
          if (ch === '.') continue;
          if ((ch === 'y' || ch === 'o') && flick && S.state === 'play') continue;
          rect(x + rx * 3, y + ry * 3, 3, 3, map[ch]);
        }
      });
    }
    function text(t, x, y, size, c) {
      ctx.fillStyle = c; ctx.font = size + 'px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillText(t, x, y);
    }
    function step(dt) {
      S.t += dt;
      stars.forEach(function (s) { s.x -= s.v * dt * (S.state === 'play' ? 3 : 1); if (s.x < 0) { s.x = W; s.y = Math.random() * H; } });
      if (S.state !== 'play') return;
      S.vy += 720 * dt; S.y += S.vy * dt;
      S.spawn -= dt;
      var speed = 120 + Math.min(80, S.score * 4);
      if (S.spawn <= 0) {
        var gap = Math.max(92, 118 - S.score * 1.5);
        var top = 24 + Math.random() * (H - gap - 48);
        S.cols.push({ x: W, top: top, gap: gap, passed: false });
        S.spawn = 1.6;
      }
      var sx = 70, sy = S.y, sw = 30, sh = 21;
      S.cols.forEach(function (c) {
        c.x -= speed * dt;
        if (!c.passed && c.x + 36 < sx) {
          c.passed = true; S.score++; scoreEl.textContent = S.score;
          if (S.score >= 5) unlock('rocketeer');
        }
        if (sx + sw - 4 > c.x && sx + 4 < c.x + 36 && (sy + 3 < c.top || sy + sh - 3 > c.top + c.gap)) die();
      });
      S.cols = S.cols.filter(function (c) { return c.x > -50; });
      if (S.y < -10 || S.y + sh > H) die();
    }
    function die() {
      if (S.state === 'over') return;
      S.state = 'over'; S.t = 0;
      if (S.score > best) { best = S.score; store.set('aq-best', best); bestEl.textContent = best; }
    }
    function render() {
      ctx.fillStyle = col.bg; ctx.fillRect(0, 0, W, H);
      stars.forEach(function (s) { rect(s.x, s.y, s.s * 2, s.s * 2, col.muted); });
      S.cols.forEach(function (c) {
        for (var y = 0; y < H; y += 8) {
          if (y + 8 > c.top && y < c.top + c.gap) continue;
          var edge = Math.abs(y - c.top) < 9 || Math.abs(y - (c.top + c.gap)) < 9;
          rect(c.x + ((y / 8) % 2 ? 2 : 0), y, 34, 8, edge ? col.acc : col.line);
        }
      });
      drawShip(70, S.y);
      text(String(S.score), W / 2, 34, 16, col.acc);
      if (S.state === 'ready') { text('FLAPPY ROCKET', W / 2, H / 2 - 40, 16, col.text); text('PRESS SPACE OR TAP', W / 2, H / 2 + 50, 10, col.acc3); }
      if (S.state === 'over') { text('GAME OVER', W / 2, H / 2 - 30, 18, col.acc2); text('SCORE ' + S.score + '  BEST ' + best, W / 2, H / 2 + 4, 10, col.text); text('PRESS SPACE TO RETRY', W / 2, H / 2 + 34, 10, col.acc3); }
    }
    function loop(t) {
      var dt = last ? Math.min(0.033, (t - last) / 1000) : 0;
      last = t;
      step(dt); render();
      raf = requestAnimationFrame(loop);
    }
    function onKey(e) {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); thrust(); }
    }
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); thrust(); });

    openGame = function () {
      if (dialog.open) return;
      opener = document.activeElement;
      readCol(); reset();
      dialog.showModal();
      canvas.focus && canvas.setAttribute('tabindex', '0');
      canvas.focus();
      document.addEventListener('keydown', onKey);
      last = 0; raf = requestAnimationFrame(loop);
    };
    dialog.addEventListener('close', function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      if (opener && opener.focus) opener.focus();
    });
    $('[data-close]', dialog).addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    $$('[data-play]').forEach(function (b) { b.addEventListener('click', openGame); });
  })();

  /* ------------------------------------------------------------ Konami code */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var kpos = 0;
  document.addEventListener('keydown', function (e) {
    if (e.target.matches && e.target.matches('input, textarea')) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; unlock('konami'); openGame(); }
  });

  syncControls();
})();
