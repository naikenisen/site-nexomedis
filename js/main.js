/* ==========================================================
   NEXOMEDIS — navigation et champ de microscope du hero
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.getElementById('navbar');
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Menu mobile ----------
  function setMenu(open) {
    burger.classList.toggle('active', open);
    navLinks.classList.toggle('active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }

  burger.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));
  document.querySelectorAll('.nav-link, .nav-sublink').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });
  document.addEventListener('click', (e) => {
    if (navLinks.classList.contains('active') && !navLinks.contains(e.target) && !burger.contains(e.target)) {
      setMenu(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('active')) {
      setMenu(false);
      burger.focus();
    }
  });

  // ---------- Sous-menu sur écrans tactiles (hors menu mobile) ----------
  // 1er appui sur « Équipe » : ouvre le sous-menu ; 2e appui : suit le lien
  const touchDropdown = window.matchMedia('(hover: none) and (min-width: 901px)');
  document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
    const parent = dropdown.querySelector('.nav-link--parent');
    parent.addEventListener('click', (e) => {
      if (touchDropdown.matches && !dropdown.classList.contains('open')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        dropdown.classList.add('open');
      }
    });
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
    });
  });

  // ---------- Filet sous la barre au défilement, lien actif ----------
  const sections = document.querySelectorAll('section[id]');
  function onScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 8);
    const y = window.scrollY + window.innerHeight * 0.3;
    sections.forEach(section => {
      const link = document.querySelector(`.nav-link[href="#${section.id}"]`);
      if (!link) return;
      const inside = y >= section.offsetTop && y < section.offsetTop + section.offsetHeight;
      link.classList.toggle('active', inside);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Champ de microscope ----------
  const svg = document.getElementById('fieldSvg');
  if (svg) initField(svg, reduceMotion);
});

/* ==========================================================
   Champ de microscope simulé (coloration de Perls)
   Érythroblastes à noyau rouge, granules de fer bleus.
   Un sidéroblaste en couronne porte au moins 5 granules
   disposés autour d'au moins un tiers du noyau.
   ========================================================== */
function initField(svg, reduceMotion) {
  const NS = 'http://www.w3.org/2000/svg';
  const C = 220;           // centre
  const R = 220;           // rayon du champ
  const countEl = document.querySelector('.field-count');
  const againBtn = document.getElementById('fieldAgain');
  let timers = [];
  let seed = 20261101;

  function rng(s) {
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function setCount(ring, total) {
    const s1 = ring > 1 ? 's' : '';
    const s2 = total > 1 ? 's' : '';
    countEl.innerHTML =
      `<span class="num">${ring}</span> sidéroblaste${s1} en couronne sur ` +
      `<span class="num">${total}</span> érythroblaste${s2}`;
  }

  function build() {
    timers.forEach(clearTimeout);
    timers = [];
    svg.textContent = '';
    const rand = rng(seed);
    const between = (a, b) => a + rand() * (b - a);

    // Dégradés
    const defs = el('defs', {}, svg);
    const bg = el('radialGradient', { id: 'fBg', cx: '50%', cy: '46%', r: '55%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#FAF0F4' }, bg);
    el('stop', { offset: '100%', 'stop-color': '#EBD6E1' }, bg);
    const vig = el('radialGradient', { id: 'fVig', cx: '50%', cy: '50%', r: '50%' }, defs);
    el('stop', { offset: '72%', 'stop-color': '#13213E', 'stop-opacity': '0' }, vig);
    el('stop', { offset: '100%', 'stop-color': '#13213E', 'stop-opacity': '0.38' }, vig);
    const nuc = el('radialGradient', { id: 'fNuc', cx: '40%', cy: '38%', r: '70%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#C9507F' }, nuc);
    el('stop', { offset: '100%', 'stop-color': '#8F2556' }, nuc);

    el('circle', { cx: C, cy: C, r: R, fill: 'url(#fBg)' }, svg);

    // Placement des cellules
    const cells = [];
    const scale = { x1: 248, x2: 330, y1: 360, y2: 410 }; // zone réservée à l'échelle
    function fits(x, y, r, pad) {
      if (Math.hypot(x - C, y - C) > R - r - 4) return false;
      if (x + r > scale.x1 && x - r < scale.x2 && y + r > scale.y1 && y - r < scale.y2) return false;
      return cells.every(c => Math.hypot(x - c.x, y - c.y) >= (c.r + r) * pad);
    }

    let tries = 0;
    while (cells.filter(c => c.eb).length < 15 && tries++ < 4000) {
      const r = between(19, 25);
      const x = between(C - R, C + R), y = between(C - R, C + R);
      if (fits(x, y, r, 1.12)) cells.push({ x, y, r, eb: true });
    }
    tries = 0;
    while (tries++ < 3000) {
      const r = between(11.5, 15.5);
      const x = between(C - R, C + R), y = between(C - R, C + R);
      if (fits(x, y, r, 1.02)) cells.push({ x, y, r, eb: false });
    }

    // Choix des sidéroblastes en couronne (environ un tiers)
    const ebs = cells.filter(c => c.eb);
    ebs.forEach(c => { c.ring = rand() < 0.33; });
    if (!ebs.some(c => c.ring)) ebs[0].ring = true;

    const layer = el('g', {}, svg);

    // Hématies
    cells.filter(c => !c.eb).forEach(c => {
      const rot = between(0, 180);
      const g = el('g', { transform: `rotate(${rot.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)})` }, layer);
      el('ellipse', { cx: c.x, cy: c.y, rx: c.r, ry: c.r * between(0.86, 0.97), fill: '#E9C6D5', stroke: '#D5A6BD', 'stroke-width': 1 }, g);
      el('ellipse', { cx: c.x, cy: c.y, rx: c.r * 0.45, ry: c.r * 0.4, fill: '#F4E2EA' }, g);
    });

    // Érythroblastes
    ebs.forEach(c => {
      const g = el('g', {}, layer);
      el('ellipse', {
        cx: c.x, cy: c.y, rx: c.r, ry: c.r * between(0.88, 1),
        transform: `rotate(${between(0, 180).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)})`,
        fill: '#DCC0D8', stroke: '#BE97B6', 'stroke-width': 1
      }, g);
      const nr = c.r * between(0.5, 0.58);
      const nx = c.x + between(-1, 1) * c.r * 0.14;
      const ny = c.y + between(-1, 1) * c.r * 0.14;
      el('circle', { cx: nx, cy: ny, r: nr, fill: 'url(#fNuc)' }, g);
      // chromatine
      for (let i = 0; i < 4; i++) {
        const a = between(0, Math.PI * 2), d = between(0, nr * 0.6);
        el('circle', { cx: nx + Math.cos(a) * d, cy: ny + Math.sin(a) * d, r: between(1.2, 2.4), fill: '#7A1C49', opacity: 0.45 }, g);
      }

      if (c.ring) {
        const n = Math.round(between(6, 11));
        const start = between(0, Math.PI * 2);
        const span = between(Math.PI * 0.85, Math.PI * 1.75);
        for (let i = 0; i < n; i++) {
          const a = start + (span * i) / (n - 1) + between(-0.08, 0.08);
          const d = nr + between(2.2, 3.6);
          el('circle', { cx: nx + Math.cos(a) * d, cy: ny + Math.sin(a) * d, r: between(1.5, 2.2), fill: '#2347A6', opacity: between(0.8, 1) }, g);
        }
      } else {
        const n = rand() < 0.55 ? Math.floor(between(1, 4)) : 0;
        for (let i = 0; i < n; i++) {
          const a = between(0, Math.PI * 2), d = between(nr + 4, c.r - 3);
          el('circle', { cx: c.x + Math.cos(a) * d, cy: c.y + Math.sin(a) * d, r: between(1.4, 2), fill: '#2347A6', opacity: 0.85 }, g);
        }
      }
    });

    // Échelle
    el('line', { x1: 262, y1: 396, x2: 318, y2: 396, stroke: '#13213E', 'stroke-width': 3 }, svg);
    const label = el('text', { x: 290, y: 386, 'text-anchor': 'middle', fill: '#13213E', 'font-size': 12, 'font-weight': 600, 'font-family': 'Schibsted Grotesk, Arial, sans-serif' }, svg);
    label.textContent = '10 µm';

    // Vignettage de l'oculaire
    el('circle', { cx: C, cy: C, r: R, fill: 'url(#fVig)' }, svg);

    // Calque des détections, dans l'ordre d'un balayage par bandes
    const marks = el('g', { fill: 'none' }, svg);
    const band = 70;
    const order = ebs.slice().sort((a, b) => {
      const ba = Math.floor(a.y / band), bb = Math.floor(b.y / band);
      if (ba !== bb) return ba - bb;
      return ba % 2 ? b.x - a.x : a.x - b.x;
    });

    let ring = 0, total = 0;
    setCount(0, 0);
    const instant = reduceMotion.matches;

    order.forEach((c, i) => {
      const run = () => {
        const rr = c.r + 5;
        const m = el('circle', { cx: c.x, cy: c.y, r: rr }, marks);
        if (c.ring) {
          m.setAttribute('stroke', '#0B8F63');
          m.setAttribute('stroke-width', '3');
          m.setAttribute('pathLength', '100');
          m.setAttribute('transform', `rotate(-90 ${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
          if (!instant) m.setAttribute('class', 'mark-ring');
          ring++;
        } else {
          m.setAttribute('stroke', '#13213E');
          m.setAttribute('stroke-width', '1.2');
          m.setAttribute('stroke-dasharray', '3 4');
          m.setAttribute('opacity', '0.45');
        }
        total++;
        setCount(ring, total);
      };
      if (instant) run();
      else timers.push(setTimeout(run, 700 + i * 380));
    });
  }

  build();

  againBtn.addEventListener('click', () => {
    seed = (seed * 9301 + 49297) % 233280 + Date.now() % 1000;
    build();
  });
}
