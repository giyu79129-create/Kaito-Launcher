/* ============================================================
   Kaito Launcher - landing page interactions + 3D launcher mockup
   Uses the global THREE (vendor/three.min.js, classic build)
   ============================================================ */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav background on scroll ---------- */
  var nav = document.querySelector('.nav');
  function onScroll() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 3D tilt on cards ---------- */
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !reduceMotion) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      var strength = parseFloat(card.getAttribute('data-tilt') || '5');
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (px * strength * 2).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-py * strength * 2).toFixed(2) + 'deg');
        card.style.setProperty('--mx', ((px + 0.5) * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((py + 0.5) * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ============================================================
     3D launcher mockup
     ============================================================ */
  initStage();

  function initStage() {
    var wrap = document.getElementById('stageWrap');
    var canvas = document.getElementById('stage');
    if (!wrap || !canvas) return;

    function fallback() {
      wrap.classList.add('no-webgl');
    }

    if (!window.THREE) { fallback(); return; }

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      fallback();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04070f, 0.045);

    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
    camera.position.set(0, 0.15, 9.2);

    var root = new THREE.Group();
    root.position.set(0, 0.2, 0);
    root.rotation.set(0.06, -0.36, 0);
    scene.add(root);

    /* ----- lights ----- */
    scene.add(new THREE.AmbientLight(0x8fb4ff, 0.55));

    var key = new THREE.DirectionalLight(0xcfe4ff, 2.4);
    key.position.set(4, 6, 7);
    scene.add(key);

    var rimLeft = new THREE.PointLight(0x2f7bff, 32, 40);
    rimLeft.position.set(-7, -1, 5);
    scene.add(rimLeft);

    var rimRight = new THREE.PointLight(0x37e2ff, 20, 40);
    rimRight.position.set(6, 3, -3);
    scene.add(rimRight);

    /* ----- launcher window ----- */
    var shellGeo = new THREE.BoxGeometry(6.36, 4.12, 0.18);
    var shell = new THREE.Mesh(
      shellGeo,
      new THREE.MeshStandardMaterial({ color: 0x0a1430, metalness: 0.75, roughness: 0.32 })
    );
    shell.position.z = -0.1;
    root.add(shell);

    var edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(shellGeo),
      new THREE.LineBasicMaterial({ color: 0x3f8cff, transparent: true, opacity: 0.7 })
    );
    edges.position.copy(shell.position);
    root.add(edges);

    var uiTexture = makeLauncherTexture();
    uiTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    var screen = new THREE.Mesh(
      new THREE.PlaneGeometry(6.1, 3.86),
      new THREE.MeshBasicMaterial({ map: uiTexture, transparent: true, toneMapped: false })
    );
    screen.position.z = 0.02;
    root.add(screen);

    /* ----- glow behind the window ----- */
    var glowTex = makeGlowTexture();
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x2f7bff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    glow.scale.set(13, 9, 1);
    glow.position.set(0, 0, -1.2);
    root.add(glow);

    var glow2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x37e2ff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    glow2.scale.set(6, 5, 1);
    glow2.position.set(2.8, 1.6, -0.9);
    root.add(glow2);

    /* ----- floating neon rings ----- */
    var ringMat = new THREE.MeshBasicMaterial({
      color: 0x37e2ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.012, 12, 90), ringMat);
    ring1.position.set(3.35, 1.9, 0.7);
    root.add(ring1);

    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.008, 12, 80), ringMat.clone());
    ring2.material.opacity = 0.35;
    ring2.position.set(-3.5, -1.7, 0.8);
    root.add(ring2);

    /* ----- grid floor ----- */
    var grid = new THREE.GridHelper(60, 60, 0x2456b8, 0x0d1f45);
    grid.position.y = -2.8;
    grid.material.transparent = true;
    grid.material.opacity = 0.5;
    grid.material.depthWrite = false;
    scene.add(grid);

    /* ----- star particles ----- */
    var COUNT = 320;
    var positions = new Float32Array(COUNT * 3);
    for (var i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = (Math.random() - 0.4) * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    var particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
      color: 0x6faeff,
      size: 0.035,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    }));
    scene.add(particles);

    /* ----- pointer parallax ----- */
    var pointer = { x: 0, y: 0, cx: 0, cy: 0 };
    wrap.addEventListener('pointermove', function (e) {
      var r = wrap.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    wrap.addEventListener('pointerleave', function () {
      pointer.x = 0;
      pointer.y = 0;
    });

    /* ----- resize ----- */
    function resize() {
      var w = wrap.clientWidth;
      var h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(wrap);
    } else {
      window.addEventListener('resize', resize);
    }
    resize();

    /* ----- pause when off screen ----- */
    var running = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
      }, { threshold: 0 }).observe(wrap);
    }

    /* ----- animate ----- */
    var clock = new THREE.Clock();
    function frame() {
      requestAnimationFrame(frame);
      if (!running) return;

      var t = clock.getElapsedTime();
      var m = reduceMotion ? 0 : 1;

      pointer.cx += (pointer.x - pointer.cx) * 0.05;
      pointer.cy += (pointer.y - pointer.cy) * 0.05;

      root.position.y = 0.2 + Math.sin(t * 0.9) * 0.08 * m;
      root.rotation.x = 0.06 + pointer.cy * 0.12 * m + Math.sin(t * 0.7) * 0.02 * m;
      root.rotation.y = -0.36 + pointer.cx * 0.24 * m;

      particles.rotation.y = t * 0.02 * m;
      ring1.rotation.z = t * 0.4 * m;
      ring1.rotation.x = 0.5 + Math.sin(t * 0.5) * 0.25 * m;
      ring2.rotation.z = -t * 0.3 * m;
      ring2.rotation.y = t * 0.2 * m;

      renderer.render(scene, camera);
    }
    frame();
  }

  /* ============================================================
     Helpers
     ============================================================ */

  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function makeGlowTexture() {
    var s = 256;
    var c = document.createElement('canvas');
    c.width = c.height = s;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(140,200,255,0.9)');
    grad.addColorStop(0.35, 'rgba(47,123,255,0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(c);
  }

  /* Draws the Kaito launcher UI on a canvas and returns it as a texture. */
  function makeLauncherTexture() {
    var W = 1200;
    var H = 760;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');

    g.save();
    roundRect(g, 1, 1, W - 2, H - 2, 30);
    g.clip();

    /* background */
    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a142b');
    bg.addColorStop(1, '#0b1934');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    var amb = g.createRadialGradient(900, 110, 0, 900, 110, 540);
    amb.addColorStop(0, 'rgba(47,123,255,0.28)');
    amb.addColorStop(1, 'rgba(47,123,255,0)');
    g.fillStyle = amb;
    g.fillRect(0, 0, W, H);

    /* title bar */
    g.fillStyle = 'rgba(3,7,16,0.6)';
    g.fillRect(0, 0, W, 46);

    ['#ff5f57', '#febc2e', '#28c840'].forEach(function (col, i) {
      g.beginPath();
      g.arc(26 + i * 22, 23, 6, 0, Math.PI * 2);
      g.fillStyle = col;
      g.globalAlpha = 0.8;
      g.fill();
      g.globalAlpha = 1;
    });

    g.fillStyle = 'rgba(234,241,255,0.55)';
    g.font = '500 15px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Kaito Launcher', W / 2, 24);

    g.strokeStyle = 'rgba(234,241,255,0.35)';
    g.fillStyle = 'rgba(234,241,255,0.35)';
    g.lineWidth = 1.5;
    g.fillRect(1130, 22, 12, 1.5);
    g.strokeRect(1160, 18, 10, 10);
    g.beginPath();
    g.moveTo(1185, 19); g.lineTo(1195, 29);
    g.moveTo(1195, 19); g.lineTo(1185, 29);
    g.stroke();

    /* sidebar */
    var SB = 250;
    g.fillStyle = 'rgba(4,8,18,0.55)';
    g.fillRect(0, 46, SB, H - 46);
    g.fillStyle = 'rgba(96,156,255,0.10)';
    g.fillRect(SB - 1, 46, 1, H - 46);

    drawBrandTile(g, 24, 72, 46);

    g.fillStyle = '#ffffff';
    g.font = '700 25px "Segoe UI", sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('Kaito', 86, 96);

    var items = [
      ['Accueil', true],
      ['Bibliothèque', false],
      ['Téléchargements', false],
      ['Réglages', false]
    ];
    var iy = 160;
    items.forEach(function (item, i) {
      var active = item[1];
      if (active) {
        roundRect(g, 16, iy, SB - 32, 46, 12);
        g.fillStyle = 'rgba(47,123,255,0.18)';
        g.fill();
        roundRect(g, 16, iy, 3.5, 46, 2);
        g.fillStyle = '#37a6ff';
        g.fill();
      }
      drawNavIcon(g, 36, iy + 15, i);
      g.fillStyle = active ? '#dbe9ff' : '#8fa3c7';
      g.font = (active ? '600 ' : '500 ') + '16px "Segoe UI", sans-serif';
      g.textBaseline = 'middle';
      g.fillText(item[0], 60, iy + 24);
      iy += 54;
    });

    /* user chip */
    roundRect(g, 16, H - 70, SB - 32, 48, 12);
    g.fillStyle = 'rgba(255,255,255,0.045)';
    g.fill();
    var av = g.createLinearGradient(30, H - 56, 52, H - 34);
    av.addColorStop(0, '#2f7bff');
    av.addColorStop(1, '#37e2ff');
    g.beginPath();
    g.arc(41, H - 46, 11, 0, Math.PI * 2);
    g.fillStyle = av;
    g.fill();
    g.fillStyle = '#9db1d6';
    g.font = '500 14px "Segoe UI", sans-serif';
    g.fillText('Joueur', 60, H - 45);

    /* main area */
    var MX = SB + 34;
    var RIGHT = W - 34;
    var INNER = RIGHT - MX;

    g.fillStyle = '#ffffff';
    g.font = '700 32px "Segoe UI", sans-serif';
    g.textBaseline = 'alphabetic';
    g.fillText('Welcome to Kaito', MX, 128);

    g.fillStyle = '#7e93b8';
    g.font = '400 15px "Segoe UI", sans-serif';
    g.fillText("Ta bibliothèque t'attend.", MX, 156);

    var av2 = g.createLinearGradient(RIGHT - 40, 96, RIGHT, 136);
    av2.addColorStop(0, '#2f7bff');
    av2.addColorStop(1, '#37e2ff');
    g.beginPath();
    g.arc(RIGHT - 20, 112, 20, 0, Math.PI * 2);
    g.fillStyle = av2;
    g.fill();

    /* search bar */
    roundRect(g, MX, 182, INNER, 48, 12);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fill();
    g.strokeStyle = 'rgba(96,156,255,0.14)';
    g.lineWidth = 1;
    g.stroke();

    g.beginPath();
    g.arc(MX + 26, 205, 7, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(143,163,199,0.9)';
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.moveTo(MX + 31, 210);
    g.lineTo(MX + 36, 215);
    g.stroke();

    g.fillStyle = '#6b7fa3';
    g.font = '400 15px "Segoe UI", sans-serif';
    g.textBaseline = 'middle';
    g.fillText('Rechercher un jeu\u2026', MX + 50, 207);

    /* game cards */
    var games = [
      { name: 'Neon Rider', tag: 'Action', c1: '#1e3fae', c2: '#37e2ff' },
      { name: 'Starfall', tag: 'Aventure', c1: '#3a1d8f', c2: '#9a6bff' },
      { name: 'Shadow Realm', tag: 'RPG', c1: '#0b2a6b', c2: '#2f7bff' },
      { name: 'Velocity X', tag: 'Course', c1: '#0d4d8a', c2: '#6ff0ff' },
      { name: 'Dragon Gate', tag: 'Action', c1: '#231a66', c2: '#5f7bff' },
      { name: 'Pixel Quest', tag: 'Indé', c1: '#123a7a', c2: '#40c4ff' }
    ];
    var gap = 18;
    var cardW = (INNER - gap * 2) / 3;
    var cardH = 168;

    games.forEach(function (gm, i) {
      var col = i % 3;
      var row = Math.floor(i / 3);
      var x = MX + col * (cardW + gap);
      var y = 262 + row * (cardH + gap);

      g.save();
      if (i === 0) {
        g.shadowColor = 'rgba(55,166,255,0.85)';
        g.shadowBlur = 26;
      }
      roundRect(g, x, y, cardW, cardH, 14);
      var art = g.createLinearGradient(x, y, x + cardW, y + cardH);
      art.addColorStop(0, gm.c1);
      art.addColorStop(1, gm.c2);
      g.fillStyle = art;
      g.fill();
      g.restore();

      g.save();
      roundRect(g, x, y, cardW, cardH, 14);
      g.clip();

      g.globalAlpha = 0.35;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(x + cardW * 0.72, y + cardH * 0.3, 46, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.18;
      g.beginPath();
      g.arc(x + cardW * 0.5, y + cardH * 0.55, 78, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;

      var shine = g.createLinearGradient(x, y + cardH, x + cardW, y);
      shine.addColorStop(0.35, 'rgba(255,255,255,0)');
      shine.addColorStop(0.5, 'rgba(255,255,255,0.14)');
      shine.addColorStop(0.65, 'rgba(255,255,255,0)');
      g.fillStyle = shine;
      g.fillRect(x, y, cardW, cardH);

      var ov = g.createLinearGradient(0, y + cardH * 0.45, 0, y + cardH);
      ov.addColorStop(0, 'rgba(3,7,16,0)');
      ov.addColorStop(1, 'rgba(3,7,16,0.85)');
      g.fillStyle = ov;
      g.fillRect(x, y, cardW, cardH);

      roundRect(g, x + 10, y + 10, 48, 22, 6);
      g.fillStyle = 'rgba(3,7,16,0.55)';
      g.fill();
      g.fillStyle = '#cfe3ff';
      g.font = '600 11px "Segoe UI", sans-serif';
      g.textBaseline = 'middle';
      g.fillText(gm.tag, x + 20, y + 21.5);

      g.fillStyle = '#ffffff';
      g.font = '700 16px "Segoe UI", sans-serif';
      g.fillText(gm.name, x + 12, y + cardH - 24);

      g.fillStyle = 'rgba(157,177,214,0.9)';
      g.font = '500 11px "Segoe UI", sans-serif';
      g.fillText('PC \u00b7 Prêt à installer', x + 12, y + cardH - 9);

      g.restore();
    });

    /* download progress */
    var py = 636;
    roundRect(g, MX, py, INNER, 76, 14);
    g.fillStyle = 'rgba(255,255,255,0.035)';
    g.fill();
    g.strokeStyle = 'rgba(96,156,255,0.12)';
    g.lineWidth = 1;
    g.stroke();

    g.textBaseline = 'middle';
    g.fillStyle = '#cfe3ff';
    g.font = '600 14px "Segoe UI", sans-serif';
    g.textAlign = 'left';
    g.fillText('Téléchargement \u00b7 Neon Rider', MX + 16, py + 22);
    g.textAlign = 'right';
    g.fillText('68 %', MX + INNER - 16, py + 22);
    g.textAlign = 'left';

    var barW = INNER - 32;
    roundRect(g, MX + 16, py + 38, barW, 8, 4);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fill();

    var barGrad = g.createLinearGradient(MX + 16, 0, MX + 16 + barW * 0.68, 0);
    barGrad.addColorStop(0, '#2f7bff');
    barGrad.addColorStop(1, '#37e2ff');
    roundRect(g, MX + 16, py + 38, barW * 0.68, 8, 4);
    g.fillStyle = barGrad;
    g.fill();

    g.fillStyle = '#6b7fa3';
    g.font = '500 11px "Segoe UI", sans-serif';
    g.fillText('42 Mo/s', MX + 16, py + 62);
    g.textAlign = 'right';
    g.fillText('2,1 Go / 3,2 Go', MX + INNER - 16, py + 62);
    g.textAlign = 'left';

    g.restore(); /* window clip */

    roundRect(g, 1, 1, W - 2, H - 2, 30);
    g.strokeStyle = 'rgba(110,165,255,0.35)';
    g.lineWidth = 2;
    g.stroke();

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function drawBrandTile(g, x, y, s) {
    var grad = g.createLinearGradient(x, y, x + s, y + s);
    grad.addColorStop(0, '#2f7bff');
    grad.addColorStop(1, '#37e2ff');
    roundRect(g, x, y, s, s, s * 0.28);
    g.fillStyle = grad;
    g.fill();

    g.save();
    roundRect(g, x, y, s, s, s * 0.28);
    g.clip();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath();
    g.arc(x + s * 0.15, y + s * 0.1, s * 0.55, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.fillStyle = '#ffffff';
    g.font = '800 ' + Math.round(s * 0.58) + 'px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('K', x + s / 2, y + s / 2 + s * 0.03);
    g.textAlign = 'left';
  }

  function drawNavIcon(g, x, y, i) {
    g.save();
    g.strokeStyle = 'rgba(160,190,235,0.8)';
    g.fillStyle = 'rgba(160,190,235,0.8)';
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (i === 0) {
      g.beginPath();
      g.moveTo(x + 2, y + 7);
      g.lineTo(x + 8, y + 2);
      g.lineTo(x + 14, y + 7);
      g.lineTo(x + 14, y + 14);
      g.lineTo(x + 2, y + 14);
      g.closePath();
      g.stroke();
    } else if (i === 1) {
      g.strokeRect(x + 2, y + 2, 5, 5);
      g.strokeRect(x + 9, y + 2, 5, 5);
      g.strokeRect(x + 2, y + 9, 5, 5);
      g.strokeRect(x + 9, y + 9, 5, 5);
    } else if (i === 2) {
      g.beginPath();
      g.moveTo(x + 8, y + 2);
      g.lineTo(x + 8, y + 10);
      g.moveTo(x + 4, y + 7);
      g.lineTo(x + 8, y + 11);
      g.lineTo(x + 12, y + 7);
      g.stroke();
      g.beginPath();
      g.moveTo(x + 2, y + 14);
      g.lineTo(x + 14, y + 14);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(x + 8, y + 8, 5.5, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(x + 8, y + 8, 1.8, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
})();
