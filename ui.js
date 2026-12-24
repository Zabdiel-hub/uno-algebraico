/* ui.js — Pantallas, carta, sonido e interacción. Solo dibuja vistas y envía acciones. */
(function (UNO) {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const app = $('#app'), dialogo = $('#dialogo');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const { COLORES, NIVELES, CUPO, Perfil } = UNO;

  const E = {
    pantalla: 'inicio', rol: null, perfil: Perfil.cargar(), sala: null, red: null, enlace: null,
    v: null, lobby: null, miId: null, limite: 0, equivalencia: null, ultimo: '', premio: null, avisoRed: '',
    sonido: leer('uno-sonido') !== 'no', musica: leer('uno-musica') !== 'no', bloqueoAlgebra: 0, bots: 1, nivelSolo: 'basico',
  };
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function escribir(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  function token() {
    // Por pestaña: permite recargar y volver al mismo asiento.
    let t = null;
    try { t = sessionStorage.getItem('uno-token'); } catch (e) { /* sin almacenamiento */ }
    if (!t) {
      t = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
      try { sessionStorage.setItem('uno-token', t); } catch (e) { /* sin almacenamiento */ }
    }
    return t;
  }

  /** Cambia el HTML solo si es distinto, para no cortar animaciones ni clics. */
  function pon(sel, html) {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (el && el._h !== html) { el._h = html; el.innerHTML = html; }
  }

  /* ---------- Sonido ---------- */
  let audio = null;
  function nota(frec, inicio, dur, tipo, vol, hasta) {
    if (!E.sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + inicio;
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(frec, t);
      if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur); // sonido que sube o baja
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (e) { /* navegador sin audio */ }
  }
  const suena = {
    carta: () => nota(420, 0, 0.09, 'triangle'),
    equivalencia: () => [523, 659, 784].forEach((f, i) => nota(f, i * 0.08, 0.2)),
    // "Prrring" de jugada correcta: campanitas rápidas que suben.
    correcto: () => [784, 988, 1175, 1568].forEach((f, i) => nota(f, i * 0.045, i === 3 ? 0.38 : 0.1, 'triangle', 0.13)),
    bloqueo: (t) => { nota(520, t, 0.16, 'sawtooth', 0.05, 180); nota(130, t + 0.16, 0.26, 'square', 0.07); },
    reversa: (t) => { nota(300, t, 0.2, 'triangle', 0.15, 950); nota(950, t + 0.2, 0.24, 'triangle', 0.15, 300); },
    mas2: (t) => [0, 0.15].forEach((d) => nota(330, t + d, 0.13, 'square', 0.06, 240)),
    mas4: (t) => [0, 0.12, 0.24, 0.36].forEach((d, i) => nota(400 - i * 60, t + d, 0.15, 'square', 0.07, 300 - i * 50)),
    comodin: (t) => [523, 622, 740, 880, 1047, 1245].forEach((f, i) => nota(f, t + i * 0.05, 0.18, 'sine', 0.11)),
    turno: () => { nota(660, 0, 0.1); nota(880, 0.1, 0.14); },
    error: () => { nota(160, 0, 0.18, 'square', 0.06); nota(120, 0.16, 0.24, 'square', 0.06); },
    timbre: () => [0, 0.16, 0.32].forEach((t) => nota(988, t, 0.13, 'square', 0.07)),
    algebra: () => [440, 660, 880, 1100].forEach((f, i) => nota(f, i * 0.06, 0.16, 'triangle')),
    fin: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.13, 0.32, 'triangle')),
  };

  // En clase no suena en los dispositivos de los estudiantes: 30 pianos a destiempo serían ruido.
  function ponerMusica() { UNO.Musica.poner(E.musica && E.rol !== 'alumno'); }

  /* ---------- Carta ---------- */
  const FIGURA = {
    rojo: '<circle cx="10" cy="10" r="8"/>', azul: '<rect x="2.5" y="2.5" width="15" height="15" rx="3"/>',
    verde: '<path d="M10 2 19 17.5H1z"/>', amarillo: '<path d="m10 1 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L10 15l-5.6 3.2 1.3-6.3L1 7.6l6.3-.7z"/>',
  };
  const figura = (c) => `<svg class="figura" viewBox="0 0 20 20" aria-hidden="true">${FIGURA[c]}</svg>`;
  const ICONO = {
    reversa: '<svg viewBox="0 0 48 48"><path d="M10 20h22l-7-8M38 28H16l7 8" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bloqueo: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="5.5"/><path d="m13 35 22-22" stroke="currentColor" stroke-width="5.5"/></svg>',
    mas2: '<b class="grande">+2</b>',
    mas4: '<b class="grande">+4</b>',
    comodin: `<svg viewBox="0 0 48 48">${COLORES.map((c, i) => `<svg x="${i % 2 ? 26 : 4}" y="${i < 2 ? 4 : 26}" width="18" height="18" viewBox="0 0 20 20" class="t-${c}">${FIGURA[c]}</svg>`).join('')}</svg>`,
  };

  /** Notación matemática que solo se parte entre términos o entre factores. */
  function mates(texto) {
    const trozos = texto.includes('(') ? texto.split(/(?<=\))(?=\()/) : texto.split(/\s(?=[+-]\s)/);
    return trozos.map((t) => `<span class="trozo">${esc(t).replace(/([a-z])/g, '<i>$1</i>').replace(/\^(\d)/g, '<sup>$1</sup>').replace(/-/g, '−')}</span>`).join(' ');
  }
  function claseTam(c) {
    const largo = Math.max(...c.texto.split(c.cara === 'fact' ? /(?<=\))(?=\()/ : /\s(?=[+-]\s)/).map((t) => t.replace('^', '').length));
    return largo > 8 || c.texto.length > 17 ? 'peq' : largo > 6 || c.texto.length > 12 ? 'med' : '';
  }
  const etiqueta = (c) => UNO.nombreCarta(c) + (c.tipo === 'algebra' ? ', ' + c.color : '');

  function carta(c, { clase = '', boton = false, colorActivo } = {}) {
    const color = c.color || (colorActivo ? colorActivo + ' de-comodin' : 'negro');
    const cuerpo = c.tipo === 'algebra'
      ? `<span class="luna mate ${claseTam(c)}">${mates(c.texto)}</span>`
      : `<span class="luna icono">${ICONO[c.tipo]}</span>`;
    const pie = c.tipo === 'algebra' ? (c.cara === 'expr' ? 'Desarrollada' : 'Factorizada') : { reversa: 'Reversa', bloqueo: 'Bloqueo', mas2: 'Come dos', mas4: 'Come cuatro', comodin: 'Comodín' }[c.tipo];
    const fig = c.color || colorActivo;
    const dentro = `<svg class="colinas" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C28 2 50 30 100 8V60H0z"/><path d="M0 42C34 24 62 50 100 30V60H0z"/></svg>
      <span class="esquina">${fig ? figura(fig) : ''}</span>${cuerpo}<span class="pie">${pie}</span>`;
    return boton
      ? `<button class="carta c-${color} ${clase}" data-acc="tirar" data-id="${c.id}" aria-label="${esc(etiqueta(c))}">${dentro}</button>`
      : `<div class="carta c-${color} ${clase}" role="img" aria-label="${esc(etiqueta(c))}">${dentro}</div>`;
  }
  const mini = (c) => `<span class="mini c-${c.color || 'negro'}">${c.color ? figura(c.color) : ''}${c.tipo === 'algebra' ? `<span class="mate">${mates(c.texto)}</span>` : esc(UNO.nombreCarta({ tipo: c.tipo }))}</span>`;
  // En el informe las cartas llegan resumidas (sin id ni texto crudo).
  const miniResumen = (c) => `<span class="mini c-${c.color || 'negro'}">${c.color ? figura(c.color) : ''}<span class="mate">${esc(c.nombre)}</span></span>`;

  /** Avatar provisional por capas. Cuando exista CATALOGO, cada ranura dibuja su imagen encima. */
  function avatar(nombre, equipado) {
    let h = 7;
    for (const ch of nombre || '?') h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const tono = ['#e8695c', '#4a9be0', '#3bae7d', '#f2b23e', '#e58bb0', '#8fc0c4'][h % 6];
    const cuerpo = ['M8 44V26a16 16 0 0 1 32 0v18z', 'M8 44V18a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v26z', 'M6 44 20 13q4-6 8 0l14 31z'][(h >>> 4) % 3];
    const capas = UNO.RANURAS.map((r) => {
      const item = equipado && UNO.CATALOGO.accesorios.find((a) => a.id === equipado[r]);
      return `<g data-ranura="${r}">${item ? `<image href="${esc(item.imagen)}" width="48" height="48"/>` : ''}</g>`;
    }).join('');
    return `<svg class="avatar" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#123f50"/><path d="${cuerpo}" fill="${tono}"/><circle cx="19" cy="29" r="3.4" fill="#fff"/><circle cx="29" cy="29" r="3.4" fill="#fff"/><circle cx="19.8" cy="29.4" r="1.6" fill="#122b38"/><circle cx="29.8" cy="29.4" r="1.6" fill="#122b38"/>${capas}</svg>`;
  }

  /* ---------- Avisos y diálogos ---------- */
  function avisar(texto, tipo) {
    const d = document.createElement('div');
    d.className = 'aviso ' + (tipo || '');
    d.innerHTML = texto;
    $('#avisos').append(d);
    while ($('#avisos').children.length > 3) $('#avisos').firstChild.remove();
    setTimeout(() => d.remove(), tipo === 'mal' ? 6500 : 3200);
  }
  function destellar(bien) {
    const d = $('#destello');
    d.classList.remove('activo');
    d.classList.toggle('bien', !!bien);
    void d.offsetWidth;
    d.classList.add('activo');
  }
  function abrir(html, clase) {
    dialogo.className = clase || '';
    dialogo.innerHTML = html;
    if (!dialogo.open) dialogo.showModal();
  }
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('close', () => { E.eligiendo = null; });
  const cerrarX = '<button class="btn-redondo cerrar" data-acc="cerrar" aria-label="Cerrar">✕</button>';

  function opciones(nombre, actual, lista) {
    return `<div class="segmentos" role="radiogroup">${lista.map(([v, t]) =>
      `<label><input type="radio" name="${nombre}" value="${v}" ${String(v) === String(actual) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  }

  /* ---------- Pantallas ---------- */
  function ir(p) {
    E.pantalla = p;
    document.body.dataset.pantalla = p;
    ponerMusica();
    if (p === 'fin') $('#avisos').innerHTML = '';
    app.innerHTML = '';
    app._h = null;
    dibujar();
    window.scrollTo(0, 0);
  }

  const P = {
    inicio() {
      const n = Perfil.nivel(E.perfil), caps = E.perfil.inventario.length;
      pon(app, `<section class="inicio">
        <h1>Factoriza, empareja<br>y quédate sin cartas</h1>
        <label class="campo-nombre">Tu nombre
          <input id="nombre" maxlength="16" autocomplete="off" placeholder="¿Cómo te llamas?" value="${esc(E.perfil.nombre)}"></label>
        <div class="puertas">
          <button class="puerta clase" data-acc="ir-clase">
            <span class="abanico">${carta({ tipo: 'algebra', cara: 'expr', color: 'azul', texto: 'x^2 - 25' })}${carta({ tipo: 'algebra', cara: 'fact', color: 'rojo', texto: '(x - 5)(x + 5)' })}</span>
            <span><b>Jugar en clase</b><small>Entra con el código de tu docente</small></span></button>
          <button class="puerta solo" data-acc="ir-solo">
            <span class="abanico">${carta({ tipo: 'comodin', color: null })}${carta({ tipo: 'algebra', cara: 'fact', color: 'verde', texto: '5a(a + 2)' })}</span>
            <span><b>Jugar solo</b><small>Practica en casa contra un bot</small></span></button>
        </div>
        <button class="ficha-perfil" data-acc="coleccion">${avatar(E.perfil.nombre, E.perfil.equipado)}
          <span class="perfil-texto"><b>Nivel ${n.n}</b><span class="progreso"><i style="width:${n.avance * 100}%"></i></span></span>
          <span>${caps} ${caps === 1 ? 'accesorio' : 'accesorios'}</span></button>
      </section>`);
    },

    clase() {
      pon(app, `<section class="panel angosto">
        <h2>Entrar a la clase</h2>
        <form data-form="unirse">
          <label>Tu nombre<input id="nombre" name="nombre" maxlength="16" required autocomplete="off" value="${esc(E.perfil.nombre)}"></label>
          <label>Código de la sala<input class="codigo-in" name="codigo" maxlength="5" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AB3CD" value="${esc(E.codigoUrl || '')}"></label>
          <p id="error-union" class="texto-error" role="alert"></p>
          <button class="btn principal" type="submit">Entrar a la sala</button>
          <button class="btn plano" type="button" data-acc="inicio">Volver</button>
        </form></section>`);
    },

    solo() {
      pon(app, `<section class="panel angosto">
        <h2>Jugar solo</h2>
        <form data-form="solo">
          <fieldset><legend>Nivel</legend>
            <div class="niveles">${Object.entries(NIVELES).map(([k, n]) => `<label><input type="radio" name="nivel" value="${k}" ${k === E.nivelSolo ? 'checked' : ''}><span><b>${n.nombre}</b><small>${n.detalle}</small></span></label>`).join('')}</div></fieldset>
          <fieldset><legend>Rivales</legend>${opciones('bots', E.bots, [[1, '1 bot'], [2, '2 bots'], [3, '3 bots']])}</fieldset>
          <button class="btn principal" type="submit">Repartir cartas</button>
          <button class="btn plano" type="button" data-acc="inicio">Volver</button>
        </form></section>`);
    },

    espera() {
      const l = E.lobby;
      pon(app, `<section class="panel angosto centro">
        ${avatar(E.miNombre || E.perfil.nombre, E.perfil.equipado)}
        <h2>${l ? '¡Ya estás dentro!' : 'Conectando…'}</h2>
        <p>${l ? (l.estado === 'jugando' ? 'Hay una partida en curso. Entrarás en la próxima ronda.' : 'Tu docente iniciará la partida en un momento.') : 'Buscando la sala de tu docente.'}</p>
        ${l ? `<p class="dato">${l.lista.length} en la sala</p><ul class="nombres">${l.lista.map((n) => `<li class="${n === E.miNombre ? 'yo' : ''}">${esc(n)}</li>`).join('')}</ul>` : '<div class="orbita"><i></i></div>'}
        <button class="btn plano" data-acc="salir">Salir</button></section>`);
    },

    juego() {
      const v = E.v;
      if (!v) return;
      if (!$('.mesa')) {
        app.innerHTML = `<section class="mesa"><div id="rivales"></div><div id="centro"></div>
          <div id="reloj"><i></i></div><div id="estado" aria-live="polite"></div>
          <div id="botones"></div><div id="mano" aria-label="Tu mano"></div></section>`;
      }
      const miTurno = v.turno === v.yo && v.fase !== 'fin';
      const yo = v.jugadores.findIndex((j) => j.id === v.yo);
      const rivales = v.jugadores.slice(yo + 1).concat(v.jugadores.slice(0, yo));
      const turno = v.jugadores.find((j) => j.id === v.turno);

      pon('#rivales', rivales.map((j) => `<div class="rival ${j.id === v.turno ? 'activo' : ''} ${j.cartas === 1 ? 'una' : ''}">
        ${avatar(j.nombre)}<b>${esc(j.nombre)}</b>
        <span class="cuenta">${j.cartas} ${j.cartas === 1 ? 'carta' : 'cartas'}${j.escudo ? ' · <em>¡Álgebra!</em>' : ''}</span></div>`).join(''));

      const nueva = E.cimaVista !== v.cima.id;
      if (nueva) E.origen = E.tiroMio ? 'de-abajo' : 'de-arriba';
      E.cimaVista = v.cima.id;
      E.tiroMio = false;
      pon('#centro', `
        <button class="mazo" data-acc="robar" ${miTurno && v.fase === 'turno' ? '' : 'disabled'} aria-label="Robar una carta"><span class="carta dorso"><span>x²</span></span><b>Robar</b></button>
        <div class="descarte"><svg class="sentido ${v.dir < 0 ? 'inverso' : ''}" viewBox="0 0 160 200" aria-hidden="true"><path d="M20 160a96 96 0 0 1-2-112M140 40a96 96 0 0 1 2 112"/><path class="punta" d="m26 34-1 20-15-9zM134 166l1-20 15 9z"/></svg>
          ${carta(v.cima, { clase: E.origen + (E.origen === 'de-abajo' ? ' acierto' : ''), colorActivo: v.color })}</div>
        <div class="color-activo c-${v.color}"><small>Color</small>${figura(v.color)}<b>${v.color}</b></div>`);

      const eq = E.equivalencia;
      pon('#estado', eq && Date.now() < eq.hasta
        ? `<p class="equivale"><b>¡Equivalentes!</b> <span class="mate">${mates(eq.expr)} = ${mates(eq.fact)}</span></p>`
        : `<p class="${miTurno ? 'mio' : ''}">${v.fase === 'fin' ? 'Partida terminada' : miTurno ? (v.fase === 'robada' ? `Robaste ${esc(UNO.nombreCarta(v.mano.find((c) => c.id === v.robada)))}. ¿La tiras o pasas?` : 'Tu turno: tira por color o por equivalencia') : `Turno de ${esc(turno.nombre)}`}</p>${E.ultimo ? `<small>${E.ultimo}</small>` : ''}`);

      // Mano: se conserva cada carta en el DOM y solo se animan las nuevas.
      const mano = $('#mano');
      mano.classList.toggle('mi-turno', miTurno);
      const orden = v.mano.slice().sort((a, b) => COLORES.indexOf(a.color) - COLORES.indexOf(b.color) || (a.tipo > b.tipo ? 1 : -1));
      const actuales = new Map([...mano.children].map((el) => [el.dataset.id, el]));
      orden.forEach((c, i) => {
        let el = actuales.get(c.id);
        if (!el) {
          const t = document.createElement('div');
          t.innerHTML = carta(c, { boton: true, clase: 'entra' });
          el = t.firstElementChild;
          el.style.animationDelay = Math.min(i, 7) * 45 + 'ms';
        }
        actuales.delete(c.id);
        const puede = v.fase !== 'robada' || c.id === v.robada;
        el.classList.toggle('pista', !!(v.pistas && miTurno && puede && UNO.motivo(c, v.cima, v.color)));
        el.classList.toggle('apagada', !v.enClase && miTurno && !puede);
        if (mano.children[i] !== el) mano.insertBefore(el, mano.children[i] || null);
      });
      actuales.forEach((el) => el.remove());

      const yoV = v.jugadores[yo];
      const urge = v.expuesto || (v.mano.length === 2 && miTurno && !v.anticipo);
      pon('#botones', `${miTurno && v.fase === 'robada' ? '<button class="btn" data-acc="pasar">Pasar</button>' : ''}
        <button class="btn-algebra ${urge ? 'urge' : ''}" data-acc="algebra">¡ÁLGEBRA!</button>
        <span class="nota">${yoV.escudo || v.anticipo ? 'Estás protegido' : v.expuesto ? '¡Púlsalo ya para protegerte!' : 'Púlsalo si alguien quedó con 1 carta sin avisar'}</span>`);
    },

    fin() {
      const v = E.v, f = v.fin, p = E.premio;
      const errores = f.mio.errores;
      const ganador = f.orden[0];
      pon(app, `<section class="panel final">
        <div class="festejo">${avatar(ganador.nombre)}</div>
        <h2>${p.gano ? '¡Ganaste la partida!' : '¡Buen trabajo!'}</h2>
        <p>${p.gano ? 'Te quedaste sin cartas antes que nadie.' : `Ganó ${esc(ganador.nombre)}. Terminaste con ${plural(f.orden.find((o) => o.id === v.yo).cartas, 'carta', 'cartas')} y ${plural(f.mio.validas, 'jugada correcta', 'jugadas correctas')}.`}
          ${f.causa === 'docente' ? 'Tu docente cerró la ronda.' : f.causa === 'sin-mazo' ? 'Se acabó el mazo: gana quien tiene menos cartas.' : ''}</p>
        <div class="premios"><span class="xp">+${p.xp} puntos</span>${p.items.map(capsulaHTML).join('')}</div>
        ${errores.length ? `<h3>Para repasar</h3><ul class="repaso">${agrupar(errores).map(([e, n]) => `<li>${miniResumen(e.carta)} <span>no iba sobre</span> ${miniResumen(e.sobre)}${n > 1 ? ` <b>×${n}</b>` : ''}${e.carta.n ? `<small class="mate">${igualdad(e.carta.n)}</small>` : ''}</li>`).join('')}</ul>`
          : '<p class="dato">Cero jugadas incorrectas. ¡Excelente!</p>'}
        ${E.rol === 'solo' ? '<button class="btn principal" data-acc="otra">Jugar otra vez</button><button class="btn plano" data-acc="salir">Ir al inicio</button>'
          : '<p class="espera-nota">Espera aquí: la siguiente ronda empieza cuando tu docente la inicie.</p><button class="btn plano" data-acc="salir">Salir de la sala</button>'}
      </section>`);
    },

    docente() {
      const s = E.sala, c = s.config, n = s.jugadores.length, hayBots = s.jugadores.some((j) => j.bot);
      if (!$('.docente')) {
        app.innerHTML = `<section class="docente"><div class="panel codigo-panel"></div>
          <div class="panel ajuste-panel"><h3>Partida</h3>
            <fieldset><legend>Jugadores por mesa</legend>${opciones('cfg-mesa', c.mesa, [[2, '2'], [3, '3'], [4, '4'], [6, '6'], [30, 'Todos juntos']])}</fieldset>
            <fieldset><legend>Tiempo por turno</legend>${opciones('cfg-tiempo', c.tiempo, [[30, '30 s'], [45, '45 s'], [60, '60 s'], [0, 'Libre']])}</fieldset>
            <fieldset><legend>Color de la carta factorizada</legend>${opciones('cfg-colorRespuesta', c.colorRespuesta, [['cruzado', 'Otro color'], ['pdf', 'El mismo del PDF']])}</fieldset>
            <button class="btn plano" data-acc="validacion">Ver validación del PDF</button></div>
          <div class="panel alumnos-panel"></div></section>`;
      }
      const url = location.protocol === 'file:' ? '' : location.href.split(/[?#]/)[0] + '?sala=' + s.codigo;
      pon('.codigo-panel', `<h2>Código de la sala</h2><div class="codigo">${s.codigo}</div>
        <p class="red ${E.estadoRed}">${{ abierta: 'Sala abierta: ya pueden entrar', conectando: 'Abriendo la sala…', reconectando: 'Reconectando con el servicio de salas…', error: esc(E.avisoRed) }[E.estadoRed]}</p>
        ${url ? '<button class="btn" data-acc="copiar">Copiar enlace para la clase</button>' : ''}
        ${E.estadoRed === 'error' ? '<button class="btn" data-acc="reabrir">Intentar de nuevo</button>' : ''}`);
      pon('.alumnos-panel', `<div class="fila-titulo"><h3>${n} de ${CUPO} en la sala</h3>
          <span><button class="btn chico" data-acc="simular" data-n="4" ${n >= CUPO ? 'disabled' : ''}>+4 simulados</button>
          <button class="btn chico" data-acc="simular" data-n="30" ${n >= CUPO ? 'disabled' : ''}>Llenar</button>
          ${hayBots ? '<button class="btn chico" data-acc="quitar-bots">Quitar simulados</button>' : ''}</span></div>
        <button class="btn principal" data-acc="iniciar" ${n ? '' : 'disabled'}>Iniciar partida</button>
        ${n ? '' : '<p>Cuando entre el primer estudiante podrás iniciar. También puedes probar con alumnos simulados.</p>'}
        <ul class="asientos">${s.jugadores.map((j) => `<li>${avatar(j.nombre)}<span>${esc(j.nombre)}</span><button data-acc="expulsar" data-id="${j.id}" aria-label="Sacar a ${esc(j.nombre)}">✕</button></li>`).join('')}${'<li class="vacio"></li>'.repeat(CUPO - n)}</ul>`);
    },

    panorama() {
      const s = E.sala;
      if (!$('.panorama')) {
        app.innerHTML = `<section class="panorama"><div class="fila-titulo"><h2>Sala ${s.codigo}</h2>
            <span id="resumen"></span><span><button class="btn chico" data-acc="informe-ya">Ver informe</button> <button class="btn chico peligro" data-acc="terminar">Terminar ronda</button></span></div>
          <div class="tablero"><div class="mesas">${s.mesas.map((m) => `<article class="mesa-doc" data-mesa="${m.n}"><div class="contenido"></div><button class="btn chico" data-acc="ver-mesa" data-n="${m.n}">Ver manos</button></article>`).join('')}</div>
          <aside class="panel timbre"><h3>Jugadas incorrectas</h3><ol id="alertas"></ol></aside></div></section>`;
      }
      const fin = s.mesas.filter((m) => m.g.fase === 'fin').length;
      pon('#resumen', `${s.mesas.length - fin} ${s.mesas.length - fin === 1 ? 'mesa' : 'mesas'} en juego · ${s.alertas.length} ${s.alertas.length === 1 ? 'error' : 'errores'}`);
      s.mesas.forEach((m) => {
        const g = m.g, cima = UNO.cima(g);
        pon(`[data-mesa="${m.n}"] .contenido`, `<header><b>Mesa ${m.n}</b>${g.fase === 'fin' ? `<em>Ganó ${esc(g.fin.orden[0].nombre)}</em>` : `<span class="mini-color c-${g.color}">${figura(g.color)}</span>`}</header>
          <p class="cima">${mini(cima)}</p>
          <ul>${g.jugadores.map((j) => {
            const quien = m.miembros.find((x) => x.id === j.id);
            return `<li class="${g.fase !== 'fin' && UNO.actual(g) === j ? 'activo' : ''}"><span>${esc(j.nombre)}${!quien.bot && !quien.conectado ? ' <small>(ausente)</small>' : ''}</span>${j.st.errores.length ? `<mark>${j.st.errores.length} ✕</mark>` : ''}<b>${j.mano.length}</b></li>`;
          }).join('')}</ul>`);
      });
      pon('#alertas', s.alertas.slice(0, 40).map((a) => `<li><b>${esc(a.jugador)}</b> <small>Mesa ${a.mesa}</small><div>${mini(a.carta)} <span>sobre</span> ${mini(a.sobre)}</div>${razon(a.carta, a.sobre, a.color)}</li>`).join('') || '<li class="nada">Todavía no hay errores. El timbre rojo sonará aquí.</li>');
    },

    informe() {
      const s = E.sala, i = s.informe(), enCurso = s.estado === 'jugando';
      const max = Math.max(1, ...i.jugadas.map((x) => x.veces));
      pon(app, `<section class="panel informe">
        <div class="fila-titulo"><h2>${enCurso ? 'Informe parcial' : 'Informe final'}</h2><span class="no-imprimir"><button class="btn chico" data-acc="csv">Descargar CSV</button> <button class="btn chico" data-acc="imprimir">Imprimir</button></span></div>
        ${i.soloBots ? '<p class="dato">Datos de alumnos simulados.</p>' : ''}
        <dl class="cifras"><div><dt>Jugadas correctas</dt><dd>${i.validas}</dd></div><div><dt>Por equivalencia</dt><dd>${i.equivalencias}</dd></div><div><dt>Incorrectas</dt><dd>${i.errores}</dd></div><div><dt>Robó teniendo jugada</dt><dd>${i.omitidas}</dd></div></dl>
        <h3>Qué falló y cuántas veces</h3>
        ${i.jugadas.length ? `<ul class="fallos">${i.jugadas.slice(0, 15).map((x) => `<li><div>${miniResumen(x.carta)} <span>sobre</span> ${miniResumen(x.sobre)}${x.color !== x.sobre.color ? ` <small>(color activo: ${x.color})</small>` : ''}<small>${esc([...x.quienes].join(', '))}</small></div><span class="barra-f"><i style="width:${(x.veces / max) * 100}%"></i></span><b>${x.veces}</b></li>`).join('')}</ul>${i.jugadas.length > 15 ? `<p>Y ${i.jugadas.length - 15} más en el CSV.</p>` : ''}` : '<p>Nadie intentó una jugada incorrecta.</p>'}
        ${i.tecnicas.length ? `<h3>Técnica de la carta que se intentó tirar</h3><p>${i.tecnicas.map(([t, n]) => `<span class="ficha">${t} <b>${n}</b></span>`).join(' ')}</p>` : ''}
        <h3>Por estudiante</h3>
        <div class="tabla"><table><thead><tr><th>Estudiante</th><th>Mesa</th><th>Puesto</th><th>Correctas</th><th>Equivalencias</th><th>Errores</th><th>Robó teniendo jugada</th></tr></thead>
          <tbody>${i.filas.map((f) => `<tr><td>${esc(f.nombre)}</td><td>${f.mesa}</td><td>${f.puesto ? f.puesto + '.º' : 'En juego'}</td><td>${f.validas}</td><td>${f.equivalencias}</td><td class="${f.errores.length ? 'con-error' : ''}">${f.errores.length}</td><td>${f.omitidas}</td></tr>`).join('')}</tbody></table></div>
        <div class="acciones no-imprimir">${enCurso ? '<button class="btn principal" data-acc="volver-panorama">Volver a la partida</button>' : '<button class="btn principal" data-acc="nueva-ronda">Preparar otra ronda</button><button class="btn plano" data-acc="cerrar-sala">Cerrar la sala</button>'}</div>
      </section>`);
    },
  };

  const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const igualdad = (n) => { const p = UNO.pareja(n); return `${mates(p.expr)} = ${mates(p.fact)}`; };
  const agrupar = (errores) => {
    const m = new Map();
    errores.forEach((e) => { const k = e.carta.nombre + '|' + e.sobre.nombre; const x = m.get(k) || [e, 0]; x[1]++; m.set(k, x); });
    return [...m.values()];
  };
  const capsulaHTML = (c) => {
    const real = UNO.CATALOGO.accesorios.find((a) => a.id === c.accesorio);
    return `<div class="capsula r-${c.rareza === 'común' ? 'comun' : c.rareza === 'épica' ? 'epica' : 'especial'}">
      ${real ? `<img src="${esc(real.imagen)}" alt="">` : '<svg viewBox="0 0 60 60" aria-hidden="true"><g transform="rotate(38 30 30)"><rect x="17" y="3" width="26" height="54" rx="13" class="abajo"/><path d="M17 30V16a13 13 0 0 1 26 0v14z" class="arriba"/><path d="M23 24v-8a7 7 0 0 1 5-6.700" fill="none" stroke="#fff4dc" stroke-width="3.500" stroke-linecap="round"/></g></svg>'}
      <b>${real ? esc(real.nombre) : 'Cápsula de ' + c.ranura}</b><small>${c.rareza}</small></div>`;
  };
  function razon(c, sobre, color) {
    const a = c.n ? `<small class="mate">${igualdad(c.n)}</small>` : '';
    const b = sobre.n && sobre.n !== c.n ? `<small class="mate">${igualdad(sobre.n)}</small>` : '';
    return `<div class="razon"><small>No es ${color} ni equivalente:</small>${a}${b}</div>`;
  }

  let pendiente = null;
  function dibujar() { if (P[E.pantalla]) P[E.pantalla](); }
  function redibujarPronto() {
    if (!pendiente) pendiente = setTimeout(() => { pendiente = null; dibujar(); }, 120);
  }

  /* ---------- Mensajes que recibe un jugador (en solitario o por red) ---------- */
  function recibir(m) {
    if (m.t === 'bienvenida') { E.miId = m.id; E.miNombre = m.nombre; }
    else if (m.t === 'sala') {
      E.lobby = m;
      if (E.rol === 'alumno' && m.estado === 'lobby' && E.pantalla !== 'espera') { E.v = null; ir('espera'); } else if (E.pantalla === 'espera') dibujar();
    } else if (m.t === 'aviso') avisar(esc(m.msg));
    else if (m.t === 'reconectando') avisar('Se cortó la conexión. Volviendo a entrar…');
    else if (m.t === 'rechazo' || m.t === 'echado') { salir(); avisar(m.msg ? esc(m.msg) : 'Tu docente te sacó de la sala.'); }
    else if (m.t === 'juego') recibirJuego(m.v, m.ev);
  }

  function recibirJuego(v, ev) {
    const antes = E.v;
    E.v = v;
    E.limite = v.resta === null ? 0 : Date.now() + v.resta;
    const nombre = (id) => (id === v.yo ? 'Tú' : esc((v.jugadores.find((j) => j.id === id) || {}).nombre || ''));
    ev.forEach((e) => {
      const yo = e.j === v.yo, aMi = e.a === v.yo;
      if (e.t === 'inicio') { E.ultimo = ''; E.equivalencia = null; E.cimaVista = null; }
      if (e.t === 'jugar') {
        E.tiroMio = yo;
        E.ultimo = `${nombre(e.j)} ${yo ? 'tiraste' : 'tiró'} <span class="mate">${e.carta.tipo === 'algebra' ? mates(e.carta.texto) : UNO.nombreCarta({ tipo: e.carta.tipo })}</span> ${{ equivalencia: 'por equivalencia', color: 'por color', simbolo: 'por símbolo', comodin: `y eligi${yo ? 'ste' : 'ó'} ${e.color}` }[e.por]}`;
        if (e.por === 'equivalencia') {
          const p = UNO.pareja(e.carta.n);
          E.equivalencia = { expr: p.expr, fact: p.fact, hasta: Date.now() + 2800 };
          setTimeout(dibujar, 2900);
          if (!yo) suena.equivalencia();
        } else { E.equivalencia = null; if (!yo) suena.carta(); }
        if (yo) { suena.correcto(); destellar(true); }
        // Las especiales suenan para toda la mesa; si la tiraste tú, después del "correcto".
        if (suena[e.carta.tipo]) suena[e.carta.tipo](yo ? 0.3 : 0.05);
      }
      if (e.t === 'robar') E.ultimo = e.tiempo ? `Se acabó el tiempo de ${yo ? 'tu turno' : nombre(e.j)}` : `${nombre(e.j)} ${yo ? 'robaste' : 'robó'} una carta`;
      if (e.t === 'robar' && yo && v.fase !== 'robada') avisar(e.tiempo ? 'Se acabó el tiempo: robaste una carta y pasas.' : 'Esa carta no sirve. Pasas el turno.');
      if (e.t === 'come') { E.ultimo = `${nombre(e.a)} ${aMi ? 'comiste' : 'comió'} ${e.n} cartas`; if (aMi) avisar(`Comes ${e.n} cartas y pierdes el turno.`); }
      if (e.t === 'bloqueo' && aMi) avisar('Te bloquearon: pierdes este turno.');
      if (e.t === 'anticipo') avisar('Protegido: tira tu carta y quedas a salvo.', 'bien');
      if (e.t === 'algebra') { suena.algebra(); avisar(`${nombre(e.j)}: <b>¡ÁLGEBRA!</b>`, 'bien'); }
      if (e.t === 'cantado') { suena.algebra(); avisar(aMi ? `${nombre(e.j)} cantó tu última carta. Comes 2.` : `${nombre(e.j)} ${yo ? 'cantaste' : 'cantó'} a ${nombre(e.a)}: come 2 cartas.`, aMi ? '' : 'bien'); }
      if (e.t === 'error') {
        suena.error();
        destellar();
        avisar(`<b>Esa carta no va aquí</b>${razon(e.carta, e.sobre, e.color)}`, 'mal');
        const el = $(`#mano [data-id="${e.carta.id}"]`);
        if (el) { el.classList.remove('entra', 'tiembla'); el.style.animationDelay = ''; void el.offsetWidth; el.classList.add('tiembla'); }
      }
    });
    if (v.turno === v.yo && (!antes || antes.turnoN !== v.turnoN) && v.fase === 'turno') suena.turno();
    if (E.eligiendo && (v.turno !== v.yo || v.fase === 'fin')) dialogo.close();
    if (E.pantalla === 'fin' && v.fase === 'fin') return;
    if (E.pantalla !== 'juego') ir('juego'); else dibujar();
    if (v.fase === 'fin') {
      E.premio = UNO.recompensar(E.perfil, v);
      setTimeout(() => { if (E.v && E.v.id === v.id && E.pantalla === 'juego') { suena.fin(); ir('fin'); } }, 1300);
    }
  }

  setInterval(() => {
    const barra = $('#reloj i');
    if (!barra || !E.v) return;
    const hay = E.limite && E.v.fase !== 'fin' && E.v.tiempo;
    barra.parentElement.style.visibility = hay ? 'visible' : 'hidden';
    if (hay) {
      const f = Math.max(0, (E.limite - Date.now()) / (E.v.tiempo * 1000));
      barra.style.transform = `scaleX(${f})`;
      barra.className = f < 0.25 ? 'poco' : '';
    }
  }, 200);

  /* ---------- Entrar, salir, crear sala ---------- */
  function enviarAccion(a) {
    if (E.rol === 'solo') E.sala.accion(E.miId, a); else if (E.enlace) E.enlace.accion(a);
  }
  function salir() {
    if (E.enlace) E.enlace.cerrar();
    if (E.red) E.red.cerrar();
    if (E.sala) E.sala.cerrar();
    if (dialogo.open) dialogo.close();
    Object.assign(E, { enlace: null, red: null, sala: null, rol: null, v: null, lobby: null, miId: null, premio: null });
    ir('inicio');
  }
  function guardarNombre(n) { E.perfil.nombre = UNO.limpiarNombre(n); Perfil.guardar(E.perfil); }

  function empezarSolo() {
    if (E.sala) E.sala.cerrar();
    E.rol = 'solo';
    E.v = null;
    E.sala = new UNO.Sala({ config: { nivel: E.nivelSolo, tiempo: 0, mesa: 4 }, alEnviar: (id, m) => recibir(m) });
    E.sala.unir({ nombre: E.perfil.nombre || 'Tú' });
    E.sala.agregarBots(E.bots, 0);
    E.sala.iniciar();
  }

  function abrirSala() {
    E.estadoRed = 'conectando';
    E.red = UNO.abrirAnfitrion(E.sala, (estado, detalle) => {
      if (estado === 'error' && detalle === 'unavailable-id') { E.red.cerrar(); E.sala.codigo = UNO.nuevoCodigo(); abrirSala(); dibujar(); return; }
      E.estadoRed = estado;
      if (estado === 'error') E.avisoRed = detalle === 'sin-internet' ? 'Sin conexión: los estudiantes no podrán entrar. Puedes probar con simulados.' : 'No se pudo abrir la sala en línea. Es posible que la red del colegio bloquee la conexión.';
      if (E.pantalla === 'docente') dibujar(); else if (estado === 'error') avisar(esc(E.avisoRed));
    });
  }
  function modoProfesor() {
    salir();
    E.rol = 'docente';
    E.sala = new UNO.Sala({
      codigo: UNO.nuevoCodigo(),
      alEnviar: (id, m) => E.red && E.red.enviar(id, m),
      alCambiar: () => {
        if (!E.sala) return;
        if (E.sala.estado === 'informe' && E.pantalla === 'panorama') { suena.fin(); ir('informe'); } else if (E.pantalla !== 'informe') redibujarPronto();
      },
      alError: (a) => {
        suena.timbre();
        destellar();
        const el = $(`[data-mesa="${a.mesa}"]`);
        if (el) { el.classList.remove('suena'); void el.offsetWidth; el.classList.add('suena'); }
      },
    });
    abrirSala();
    ir('docente');
  }

  /* ---------- Diálogos ---------- */
  function dlgAjustes() {
    abrir(`${cerrarX}<h2>Ajustes</h2>
      <label class="interruptor"><input type="checkbox" id="aj-sonido" ${E.sonido ? 'checked' : ''}><span>Efectos de sonido</span></label>
      <label class="interruptor"><input type="checkbox" id="aj-musica" ${E.musica ? 'checked' : ''}><span>Música de piano</span></label>
      ${E.rol === 'alumno' ? '<p>En clase, la música suena solo en el dispositivo de tu docente.</p>' : ''}
      <div class="bloque"><h3>Modo Profesor</h3>${E.rol === 'docente' ? '<p>Ya tienes una sala abierta.</p><button class="btn" data-acc="cerrar-sala">Cerrar la sala</button>'
        : `<p>Crea una sala con código, mira todas las mesas y recibe el informe de errores.${E.rol ? ' Saldrás de la partida actual.' : ''}</p><button class="btn principal" data-acc="profesor">Crear sala de clase</button>`}</div>`);
  }
  function dlgAyuda() {
    abrir(`${cerrarX}<h2>Cómo se juega</h2>
      <ul class="reglas"><li>Empiezas con 7 cartas. Gana quien se quede sin cartas primero.</li>
      <li>En tu turno tira una carta del <b>mismo color</b> o una <b>equivalente</b> a la del centro, por ejemplo <span class="mate">${mates('x^2 - 25')}</span> sobre <span class="mate">${mates('(x - 5)(x + 5)')}</span>.</li>
      <li>Si no tienes jugada, roba 1. Si sirve la puedes tirar; si no, pasas.</li>
      <li><b>Reversa</b> cambia el sentido, <b>Bloqueo</b> salta al siguiente, <b>+2</b> y <b>+4</b> hacen comer y perder el turno. Con <b>Comodín</b> y <b>+4</b> eliges el color.</li>
      <li>Al quedar con 1 carta pulsa <b>¡ÁLGEBRA!</b>. También puedes pulsarlo justo antes de tirar la penúltima. Si alguien se olvida y tú lo pulsas primero, come 2.</li></ul>
      <h3>Para factorizar</h3>
      <ul class="formulas mate"><li>${mates('a^2 - b^2')} = ${mates('(a + b)(a - b)')}</li><li>${mates('a^2 + 2ab + b^2')} = ${mates('(a + b)^2')}</li><li>${mates('a^2 - 2ab + b^2')} = ${mates('(a - b)^2')}</li><li>${mates('ax + ay')} = ${mates('a(x + y)')}</li></ul>`);
  }
  function dlgValidacion() {
    const l = UNO.banco.log, icono = { ok: '✓', aviso: '!', error: '✕' };
    abrir(`${cerrarX}<h2>Validación del PDF</h2><p>${UNO.banco.parejas.length} parejas en juego. Cada factorización se desarrolla y se compara con su expresión al abrir el juego.</p>
      <ul class="log">${l.map((x) => `<li class="${x.nivel}"><b>${icono[x.nivel]}</b><span>${esc(x.msg)}</span></li>`).join('')}</ul>
      <details><summary>Ver las ${UNO.banco.parejas.length} parejas</summary><div class="tabla"><table><thead><tr><th>N.º</th><th>Color</th><th>Expresión</th><th>Factorización</th><th>Técnica</th></tr></thead><tbody>${UNO.banco.parejas.map((p) => `<tr><td>${p.n}</td><td>${p.color}</td><td class="mate">${mates(p.expr)}</td><td class="mate">${mates(p.fact)}</td><td>${p.tecnica}</td></tr>`).join('')}</tbody></table></div></details>`, 'ancho');
  }
  function dlgColeccion() {
    const p = E.perfil;
    abrir(`${cerrarX}<h2>Tu colección</h2><div class="coleccion-cab">${avatar(p.nombre, p.equipado)}<p>${p.partidas} ${p.partidas === 1 ? 'partida' : 'partidas'}, ${p.victorias} ${p.victorias === 1 ? 'victoria' : 'victorias'}. Las cápsulas se abrirán cuando lleguen los personajes.</p></div>
      ${p.inventario.length ? `<div class="premios">${p.inventario.slice().reverse().map(capsulaHTML).join('')}</div>` : '<p class="dato">Termina una partida para ganar tu primer accesorio.</p>'}`, 'ancho');
  }
  function dlgMesa(n) {
    const m = E.sala.mesas.find((x) => x.n === n);
    if (m) abrir(`${cerrarX}<h2>Mesa ${n}</h2>${m.g.jugadores.map((j) => `<h3>${esc(j.nombre)}</h3><p class="minis">${j.mano.map(mini).join(' ') || 'Sin cartas'}</p>`).join('')}`, 'ancho');
  }

  function tirar(id) {
    const v = E.v, c = v && v.mano.find((x) => x.id === id);
    if (!c || v.fase === 'fin') return;
    if (v.turno !== v.yo) { avisar('Todavía no es tu turno.'); return; }
    if (v.fase === 'robada' && c.id !== v.robada) { avisar('Solo puedes tirar la carta que robaste, o pasar.'); return; }
    if (c.color !== null) { enviarAccion({ t: 'jugar', carta: id }); return; }
    abrir(`<h2>Elige el color</h2><div class="elige">${COLORES.map((k) => `<button class="c-${k}" data-acc="color" data-color="${k}">${figura(k)}<b>${k}</b></button>`).join('')}</div>`);
    E.eligiendo = id;
  }

  const ACC = {
    inicio() { if (E.rol && E.pantalla !== 'inicio') { confirmar(E.rol === 'docente' ? '¿Cerrar la sala? Los estudiantes saldrán de la partida.' : '¿Salir de la partida?', salir); } else ir('inicio'); },
    salir, ayuda: dlgAyuda, ajustes: dlgAjustes, validacion: dlgValidacion, coleccion: dlgColeccion,
    cerrar: () => dialogo.close(),
    'ir-clase': () => ir('clase'), 'ir-solo': () => ir('solo'),
    profesor: modoProfesor,
    'cerrar-sala': () => confirmar('¿Cerrar la sala? El informe de esta ronda se pierde si no lo descargaste.', salir),
    si() { const f = E.alConfirmar; dialogo.close(); if (f) f(); },
    otra: empezarSolo,
    tirar: (b) => tirar(b.dataset.id),
    color(b) { const id = E.eligiendo; dialogo.close(); if (id) enviarAccion({ t: 'jugar', carta: id, color: b.dataset.color }); },
    robar: () => enviarAccion({ t: 'robar' }),
    pasar: () => enviarAccion({ t: 'pasar' }),
    algebra() {
      if (Date.now() < E.bloqueoAlgebra) return;
      E.bloqueoAlgebra = Date.now() + 700;
      enviarAccion({ t: 'algebra' });
    },
    // Los simulados se equivocan a propósito para poder ver el timbre y el informe.
    simular: (b) => E.sala.agregarBots(+b.dataset.n, 0.12),
    'quitar-bots': () => E.sala.quitarBots(),
    expulsar: (b) => E.sala.expulsar(b.dataset.id),
    reabrir() { E.red.cerrar(); abrirSala(); dibujar(); },
    async copiar() {
      const url = location.href.split(/[?#]/)[0] + '?sala=' + E.sala.codigo;
      try { await navigator.clipboard.writeText(url); avisar('Enlace copiado.', 'bien'); } catch (e) { avisar(esc(url)); }
    },
    iniciar() { if (E.sala.iniciar()) ir('panorama'); },
    terminar: () => confirmar('¿Terminar la ronda en todas las mesas? Gana quien tenga menos cartas.', () => E.sala.finalizarTodo()),
    'informe-ya': () => ir('informe'),
    'volver-panorama': () => ir(E.sala.estado === 'jugando' ? 'panorama' : 'informe'),
    'nueva-ronda'() { E.sala.volverAlLobby(); ir('docente'); },
    'ver-mesa': (b) => dlgMesa(+b.dataset.n),
    imprimir: () => window.print(),
    csv() {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([UNO.informeCSV(E.sala.informe())], { type: 'text/csv' }));
      a.download = `informe-uno-algebraico-${E.sala.codigo}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
  };
  function confirmar(texto, f) {
    E.alConfirmar = f;
    abrir(`<h2>${texto}</h2><div class="acciones"><button class="btn principal" data-acc="si">Sí</button><button class="btn plano" data-acc="cerrar">Cancelar</button></div>`);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acc]');
    if (b && !b.disabled && ACC[b.dataset.acc]) ACC[b.dataset.acc](b);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'nombre') guardarNombre(e.target.value);
    if (e.target.name === 'codigo') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'aj-sonido') { E.sonido = t.checked; escribir('uno-sonido', t.checked ? 'si' : 'no'); }
    if (t.id === 'aj-musica') { E.musica = t.checked; escribir('uno-musica', t.checked ? 'si' : 'no'); ponerMusica(); }
    const cfg = /^cfg-(\w+)$/.exec(t.name || '');
    if (cfg && E.sala) E.sala.config[cfg[1]] = /^\d+$/.test(t.value) ? +t.value : t.value;
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    if (e.target.dataset.form === 'solo') { E.nivelSolo = d.get('nivel'); E.bots = +d.get('bots'); empezarSolo(); }
    if (e.target.dataset.form === 'unirse') {
      const codigo = String(d.get('codigo')).trim().toUpperCase();
      guardarNombre(d.get('nombre'));
      if (!E.perfil.nombre) { $('#error-union').textContent = 'Escribe tu nombre.'; return; }
      E.rol = 'alumno';
      E.codigoUrl = codigo;
      E.enlace = UNO.unirse(codigo, E.perfil.nombre, token(), recibir, (motivo) => {
        salir();
        ir('clase');
        $('#error-union').textContent = { 'no-existe': 'No encontramos esa sala. Revisa el código con tu docente.', 'sin-internet': 'No hay conexión a internet.', perdida: 'Se perdió la conexión con la sala. Vuelve a entrar con el mismo código.' }[motivo] || 'No se pudo conectar. Es posible que la red bloquee la conexión.';
      });
      ir('espera');
    }
  });
  window.addEventListener('beforeunload', (e) => { if (E.rol === 'docente' && E.sala.jugadores.length) e.preventDefault(); });

  UNO.E = E; // estado accesible desde la consola para depurar
  const m = /[?&]sala=([A-Za-z0-9]{5})/.exec(location.search);
  if (m) E.codigoUrl = m[1].toUpperCase();
  ir(m ? 'clase' : 'inicio');
})(window.UNO);
