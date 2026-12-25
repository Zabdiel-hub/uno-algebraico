/* titulo.js — Pantalla de título: el nombre aparece diminuto en el centro y todo estalla hacia afuera.
   Mientras está abierta, <body> lleva la clase "en-titulo". Se carga después de ui.js. */
(function (UNO) {
  'use strict';

  const body = document.body, detras = document.querySelectorAll('.barra, #app');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ESTALLA = 1050; // ms: cuando el título diminuto se expande

  // Quien recarga en plena clase vuelve directo al código, sin pasar otra vez por el título.
  let visto = false;
  try { visto = !!sessionStorage.getItem('uno-titulo'); sessionStorage.setItem('uno-titulo', '1'); } catch (e) { /* sin almacenamiento */ }
  if (visto && /[?&]sala=/.test(location.search)) { body.classList.remove('en-titulo'); return; }

  const SOL = '#ffc65c', NARANJA = '#ff9a3d', CREMA = '#fff4dc', MENTA = '#8fd3c4', CIELO = '#6fb9bd', CORAL = '#f08a7d';
  const raiz = (x, n) => `<svg viewBox="0 0 ${n} 90" style="width:${n / 56}em"><path d="M6 52l13-7 18 36L62 9h${n - 68}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><text x="68" y="70">${x}</text></svg>`;
  const RAIZ_X = raiz('x<tspan dy="-20" font-size="30">2</tspan>', 150), RAIZ_9 = raiz('9', 104);
  // [símbolo, x %, y %, tamaño, color, 1 = solo en pantallas anchas]
  const SIMBOLOS = [
    [RAIZ_X, 14, 15, 56, SOL], ['π', 35, 11, 62, MENTA], ['Σ', 68, 11, 54, CIELO], ['(a+b)<sup>2</sup>', 83, 18, 46, CREMA],
    ['+', 51, 7, 56, NARANJA], ['a<sup>2</sup>−b<sup>2</sup>', 16, 78, 46, CREMA], ['∞', 84, 77, 60, CIELO], [RAIZ_9, 35, 87, 38, MENTA], ['=', 63, 86, 54, SOL],
    ['x', 6, 38, 60, MENTA, 1], ['÷', 94, 40, 58, NARANJA, 1], ['×', 20, 31, 48, CORAL, 1], ['±', 82, 34, 46, SOL, 1], ['θ', 31, 25, 42, CORAL, 1], ['∫', 69, 25, 50, SOL, 1],
    ['Δ', 93, 60, 40, CORAL, 1], ['y', 4, 9, 42, CIELO, 1], ['+', 8, 60, 54, NARANJA, 1], ['×', 74, 70, 46, CORAL, 1], ['÷', 27, 70, 46, CIELO, 1], ['π', 50, 91, 48, CORAL, 1],
    ['÷', 9, 30, 48, NARANJA, 2], ['∞', 90, 31, 50, CORAL, 2], ['×', 10, 66, 50, CORAL, 2], ['±', 90, 66, 46, SOL, 2],
  ];  const DE_PASO = ['π', 'x', '+', '−', '×', '÷', '=', 'Σ', '∞', '√', 'x<sup>2</sup>', 'y', '∫', '±', 'θ', '(a+b)', '2', 'ab', 'Δ', '9'];
  const COLORES = [SOL, NARANJA, CREMA, MENTA, CIELO, CORAL];

  /* ---------- Contenido ---------- */
  const letras = (t) => [...t].map((l) => `<span>${l}</span>`).join('');

  const t = document.createElement('section');
  t.id = 'titulo';
  t.innerHTML = `<div class="t-espacio" aria-hidden="true"></div>
    <div class="t-simbolos" aria-hidden="true">${SIMBOLOS.map(([s, x, y, tam, color, donde]) =>
      `<span class="${['', 'ancha', 'angosta'][donde || 0]}" style="left:${x}%;top:${y}%;font-size:${tam}px;color:${color}"><i style="--dx:${(x * 7) % 34 - 17}px;--dy:${(y * 5) % 40 - 20}px;--g:${(x * y) % 24 - 12}deg;animation-duration:${8 + (x % 5)}s">${s}</i></span>`).join('')}</div>
    <div class="t-centro"><h1 aria-label="UNO Algebraico"><span class="t-uno" aria-hidden="true">${letras('UNO')}</span><b aria-hidden="true">${letras('Algebraico')}</b></h1>
      <button class="btn-algebra" type="button">¡Empezar!</button></div>`;
  body.append(t);
  detras.forEach((e) => { e.inert = true; });

  const $ = (s) => t.querySelector(s), $$ = (s) => [...t.querySelectorAll(s)];
  const boton = $('button'), nombre = $('h1');
  let animaciones = [], cerrando = false;
  const mover = (el, cuadros, op) => { const a = el.animate(cuadros, Object.assign({ fill: 'backwards' }, op)); animaciones.push(a); return a; };

  /** Símbolos y estelas que salen del centro y pasan de largo, como en un viaje por el espacio. */
  function viaje(espera, cuantos) {
    const espacio = $('.t-espacio'), lejos = Math.hypot(innerWidth, innerHeight) * 0.62;
    for (let i = 0; i < cuantos; i++) {
      const el = document.createElement('span'), estela = i % 5 < 3, ang = Math.random() * Math.PI * 2, d = lejos * (0.9 + Math.random() * 0.4);
      const x = Math.cos(ang) * d, y = Math.sin(ang) * d, gira = `rotate(${ang}rad)`;
      el.className = estela ? 't-estela' : 't-paso';
      el.style.color = COLORES[i % COLORES.length];
      if (!estela) el.innerHTML = DE_PASO[i % DE_PASO.length];
      espacio.append(el);
      mover(el, estela
        ? [{ transform: `${gira} translateX(10px) scaleX(.05)`, opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { transform: `${gira} translateX(${d}px) scaleX(1.6)`, opacity: 0.5 }]
        : [{ transform: 'translate(-50%, -50%) scale(.03)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${1.4 + Math.random() * 1.6}) rotate(${Math.random() * 160 - 80}deg)`, opacity: 1 }],
      { duration: 650 + Math.random() * 650, delay: espera + Math.random() * 300, easing: 'cubic-bezier(.3, .35, .7, .8)' }).onfinish = () => el.remove();
    }
  }

  function abrir() {
    if (cerrando) return;
    t.classList.add('lista');
    boton.focus({ preventScroll: true });
    if (quieto) return;
    const cx = innerWidth / 2, cy = innerHeight / 2, rapido = 'cubic-bezier(.1, .85, .25, 1)';
    const caja = nombre.getBoundingClientRect(), dy = cy - (caja.top + caja.height / 2);

    // 1. Diminuto en el centro, toma impulso y se expande de golpe.
    const total = ESTALLA + 950, en = (ms) => ms / total;
    mover(nombre, [
      { transform: `translateY(${dy}px) scale(0)`, easing: 'ease-out' },
      { transform: `translateY(${dy}px) scale(.075)`, offset: en(380), easing: 'ease-in-out' },
      { transform: `translateY(${dy}px) scale(.085)`, offset: en(780), easing: 'ease-in' },
      { transform: `translateY(${dy}px) scale(.025)`, offset: en(ESTALLA), easing: 'cubic-bezier(.15, .8, .3, 1)' },
      { transform: 'translateY(0) scale(1.14)', offset: en(ESTALLA + 520), easing: 'ease-in-out' },
      { transform: 'none' },
    ], { duration: total });
    // Cada letra sale además desde el centro y rebota al llegar.
    $$('h1 span span, h1 b span').forEach((l) => {
      const r = l.getBoundingClientRect(), dx = (caja.left + caja.width / 2 - r.left - r.width / 2) * 0.75;
      mover(l, [{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)` }, { transform: `translateX(${-dx * 0.1}px) rotate(${-dx / 60}deg)`, offset: 0.6 }, { transform: 'none' }],
        { duration: 900, delay: ESTALLA + 30, easing: 'ease-out', fill: 'none' });
    });

    // 2. Los símbolos salen del mismo punto: unos pasan de largo y otros se quedan flotando.
    viaje(ESTALLA - 30, 95);
    $$('.t-simbolos > span').forEach((s, i) => {
      const x = cx - (parseFloat(s.style.left) / 100) * innerWidth, y = cy - (parseFloat(s.style.top) / 100) * innerHeight;
      mover(s, [{ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.02) rotate(-200deg)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translate(-50%, -50%)', opacity: 1 }],
        { duration: 1050, delay: ESTALLA + i * 9, easing: rapido });
    });

    // 3. El paisaje aparece con la expansión.
    const sol = (e) => `translate(${600 - 985 * e}px, ${350 - 150 * e}px) scale(${e})`;
    document.querySelectorAll('.paisaje > circle, .paisaje > .flota').forEach((c, i) => mover(c, [{ transform: sol(0) }, { transform: 'none' }], { duration: 1000, delay: ESTALLA + 40 + i * 50, easing: rapido }));
    document.querySelectorAll('.paisaje > path').forEach((c, i) => mover(c, [{ transform: 'translateY(280px)' }, { transform: 'none' }], { duration: 900, delay: ESTALLA + 250 + i * 110, easing: rapido }));
    mover(boton, [{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: 0.7 }, { transform: 'none' }], { duration: 450, delay: ESTALLA + 850, easing: 'ease-out' });
  }

  /** Atraviesa el título y deja ver el inicio. */
  function cerrar() {
    if (cerrando) return;
    cerrando = true;
    const fin = () => {
      t.remove();
      body.classList.remove('en-titulo');
      detras.forEach((e) => { e.inert = false; });
      if (!quieto) document.getElementById('app').animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2, 1.2, .4, 1)' });
    };
    if (UNO.despegue) UNO.despegue();
    if (quieto) { fin(); return; }
    const sale = { duration: 520, easing: 'cubic-bezier(.6, 0, .9, .5)', fill: 'forwards' };
    viaje(0, 40);
    nombre.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: 'scale(5)', opacity: 0 }], sale);
    $$('.t-simbolos > span').forEach((s) => {
      const x = (parseFloat(s.style.left) - 50) * 1.6, y = (parseFloat(s.style.top) - 40) * 1.6;
      s.animate([{ transform: 'translate(-50%, -50%)' }, { transform: `translate(calc(-50% + ${x}vw), calc(-50% + ${y}vh)) scale(2.4)` }], sale);
    });
    boton.animate([{ transform: 'none' }, { transform: 'scale(0)' }], { duration: 180, fill: 'forwards' });
    setTimeout(fin, 520);
  }

  // El primer toque durante la animación la adelanta; el siguiente entra al juego.
  t.addEventListener('click', () => {
    const vivas = animaciones.filter((a) => a.playState === 'running');
    if (vivas.length) { animaciones = []; vivas.forEach((a) => a.finish()); return; }
    cerrar();
  });

  // Espera la tipografía para que el título no cambie de letra a media animación.
  const fuentes = document.fonts ? Promise.all([document.fonts.load('700 40px Fredoka', 'UNO'), document.fonts.load('italic 500 40px "STIX Two Text"', 'x')]) : Promise.resolve();
  Promise.race([fuentes.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(abrir));
})(window.UNO);
