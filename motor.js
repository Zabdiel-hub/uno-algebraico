/* motor.js — Reglas del juego como máquina de estados pura (sin DOM ni red).
   turno ──jugar──▶ turno (siguiente) | fin
   turno ──robar──▶ robada (si la carta sirve) | turno (siguiente)
   robada ──jugar / pasar──▶ turno (siguiente) | fin                                   */
(function (UNO) {
  'use strict';

  const TRANSICIONES = {
    turno: ['jugar', 'robar', 'algebra', 'tiempo'],
    robada: ['jugar', 'pasar', 'algebra', 'tiempo'],
    fin: [],
  };

  function crearPartida(jugadores) {
    const g = {
      id: 'p' + Date.now().toString(36) + Math.floor(UNO.azar() * 1e6).toString(36),
      fase: 'turno', turno: Math.floor(UNO.azar() * jugadores.length), turnoN: 1, dir: 1,
      mazo: UNO.crearMazo(jugadores.length),
      descarte: [], color: null, robada: null, atasco: 0, fin: null,
      jugadores: jugadores.map((j) => ({
        id: j.id, nombre: j.nombre, bot: !!j.bot, ap: j.ap || null, mano: [],
        escudo: false, expuesto: false, anticipo: false,
        st: { validas: 0, equivalencias: 0, omitidas: 0, castigos: 0, cantadas: 0, errores: [] },
      })),
    };
    for (let k = 0; k < UNO.CARTAS_INICIALES; k++) g.jugadores.forEach((j) => j.mano.push(g.mazo.pop()));
    // La carta del centro siempre es algebraica, para que haya algo que resolver.
    const i = g.mazo.findIndex((c) => c.tipo === 'algebra');
    g.descarte.push(g.mazo.splice(i, 1)[0]);
    g.color = cima(g).color;
    return g;
  }

  const cima = (g) => g.descarte[g.descarte.length - 1];
  const actual = (g) => g.jugadores[g.turno];

  /** Devuelve por qué se puede tirar la carta, o null si no se puede. */
  function motivo(carta, arriba, colorActivo) {
    if (carta.tipo === 'comodin' || carta.tipo === 'mas4') return 'comodin';
    if (carta.tipo === 'algebra' && arriba.tipo === 'algebra' && carta.valor === arriba.valor) return 'equivalencia';
    if (carta.color === colorActivo) return 'color';
    if (carta.tipo !== 'algebra' && carta.tipo === arriba.tipo) return 'simbolo';
    return null;
  }

  function robarCartas(g, j, n) {
    let tomadas = 0;
    for (; tomadas < n; tomadas++) {
      if (!g.mazo.length) {
        g.mazo = UNO.barajar(g.descarte.splice(0, g.descarte.length - 1));
        if (!g.mazo.length) break;
      }
      j.mano.push(g.mazo.pop());
    }
    if (tomadas) { j.escudo = j.expuesto = j.anticipo = false; g.atasco = 0; }
    return tomadas;
  }

  const siguiente = (g, pasos) => {
    const n = g.jugadores.length;
    return (((g.turno + g.dir * pasos) % n) + n) % n;
  };
  function avanzar(g, pasos) {
    actual(g).anticipo = false;
    g.turno = siguiente(g, pasos);
    g.turnoN++;
    g.fase = 'turno';
    g.robada = null;
  }

  function terminar(g, causa) {
    g.fase = 'fin';
    const orden = g.jugadores.slice().sort((a, b) => a.mano.length - b.mano.length);
    g.fin = { causa, ganador: orden[0].id, orden: orden.map((j) => ({ id: j.id, nombre: j.nombre, bot: j.bot, cartas: j.mano.length })) };
    return { t: 'fin', ganador: orden[0].id };
  }

  /** Anota en los errores de este turno qué hizo al final: { como, carta, color, robo }. */
  const resolver = (j, x) => j.st.errores.forEach((e) => { if (!e.despues) e.despues = x; });

  /** Aplica una acción. opciones.auto = la hizo el sistema por un ausente (no cuenta en el informe). */
  function accion(g, jid, a, opciones) {
    const auto = !!(opciones && opciones.auto);
    const ev = [];
    const no = (razon) => ({ ok: false, razon, ev });
    const si = () => ({ ok: true, ev });
    const j = g.jugadores.find((x) => x.id === jid);
    if (!j || !a || !TRANSICIONES[g.fase].includes(a.t)) return no('fase');

    if (a.t === 'algebra') {
      if (j.mano.length === 1 && j.expuesto) {
        j.expuesto = false; j.escudo = true;
        ev.push({ t: 'algebra', j: jid });
      } else if (j.mano.length === 2 && actual(g) === j && !j.anticipo) {
        j.anticipo = true;
        ev.push({ t: 'anticipo', j: jid, solo: jid });
      } else {
        const victima = g.jugadores.find((x) => x !== j && x.expuesto);
        if (!victima) return no('nadie');
        const n = robarCartas(g, victima, 2);
        victima.expuesto = false;
        if (!auto) j.st.cantadas++;
        victima.st.castigos++;
        ev.push({ t: 'cantado', j: jid, a: victima.id, n });
      }
      return si();
    }

    if (actual(g) !== j) return no('turno');

    if (a.t === 'jugar') {
      const i = j.mano.findIndex((c) => c.id === a.carta);
      if (i < 0) return no('carta');
      const carta = j.mano[i];
      if (g.fase === 'robada' && carta.id !== g.robada) return no('solo-robada');
      const esComodin = carta.color === null;
      if (esComodin && !UNO.COLORES.includes(a.color)) return no('color');
      const arriba = cima(g);
      const por = motivo(carta, arriba, g.color);

      if (!por) {
        if (!auto) j.st.errores.push({ carta: resumen(carta), sobre: resumen(arriba), color: g.color });
        ev.push({ t: 'error', j: jid, solo: jid, carta, sobre: arriba, color: g.color });
        return { ok: false, razon: 'incorrecta', ev };
      }

      const robo = g.fase === 'robada';
      j.mano.splice(i, 1);
      g.descarte.push(carta);
      g.color = esComodin ? a.color : carta.color;
      resolver(j, auto ? { como: 'ausente' } : { como: 'carta', carta: resumen(carta), color: g.color, robo });
      g.atasco = 0;
      j.escudo = j.expuesto = false;
      if (!auto) { j.st.validas++; if (por === 'equivalencia') j.st.equivalencias++; }
      ev.push({ t: 'jugar', j: jid, carta, por, color: g.color, sobre: arriba });

      if (!j.mano.length) { ev.push(terminar(g, 'sin-cartas')); return si(); }
      if (j.mano.length === 1) {
        if (j.anticipo) { j.escudo = true; ev.push({ t: 'algebra', j: jid }); } else j.expuesto = true;
      }

      let pasos = 1;
      if (carta.tipo === 'reversa') {
        g.dir *= -1;
        if (g.jugadores.length === 2) pasos = 2;
      }
      const victima = g.jugadores[siguiente(g, 1)];
      if (carta.tipo === 'bloqueo') { pasos = 2; ev.push({ t: 'bloqueo', a: victima.id }); }
      if (carta.tipo === 'mas2' || carta.tipo === 'mas4') {
        pasos = 2;
        ev.push({ t: 'come', a: victima.id, n: robarCartas(g, victima, carta.tipo === 'mas2' ? 2 : 4) });
      }
      avanzar(g, pasos);
      return si();
    }

    if (a.t === 'pasar' || (a.t === 'tiempo' && g.fase === 'robada')) {
      resolver(j, { como: auto ? 'ausente' : 'robo' });
      ev.push({ t: 'pasa', j: jid });
      avanzar(g, 1);
      return si();
    }

    // robar, o se acabó el tiempo sin jugar
    j.expuesto = false;
    if (a.t === 'robar' && !auto && j.mano.some((c) => motivo(c, cima(g), g.color))) j.st.omitidas++;
    const n = robarCartas(g, j, 1);
    ev.push({ t: 'robar', j: jid, n, tiempo: a.t === 'tiempo' });
    const nueva = n ? j.mano[j.mano.length - 1] : null;
    if (a.t === 'robar' && nueva && motivo(nueva, cima(g), g.color)) {
      g.fase = 'robada';
      g.robada = nueva.id;
      return si();
    }
    resolver(j, { como: auto ? 'ausente' : a.t === 'tiempo' ? 'tiempo' : 'robo' });
    if (!n && ++g.atasco >= g.jugadores.length) { ev.push(terminar(g, 'sin-mazo')); return si(); }
    ev.push({ t: 'pasa', j: jid });
    avanzar(g, 1);
    return si();
  }

  const resumen = (c) => ({ tipo: c.tipo, color: c.color, n: c.n || null, cara: c.cara || null, nombre: UNO.nombreCarta(c) });

  /** Lo que un jugador tiene derecho a ver: su mano y solo la cantidad de las demás. */
  function vista(g, jid) {
    const yo = g.jugadores.find((j) => j.id === jid);
    return {
      id: g.id, yo: jid, fase: g.fase, turno: actual(g).id, turnoN: g.turnoN, dir: g.dir, color: g.color,
      cima: cima(g), mazo: g.mazo.length, mano: yo.mano, robada: actual(g) === yo ? g.robada : null,
      expuesto: yo.expuesto, anticipo: yo.anticipo,
      jugadores: g.jugadores.map((j) => ({ id: j.id, nombre: j.nombre, bot: j.bot, ap: j.ap, cartas: j.mano.length, escudo: j.escudo })),
      fin: g.fin ? Object.assign({ mio: yo.st }, g.fin) : null,
    };
  }

  /* ---------- Bot ---------- */
  function decidirBot(g, j, nivel, probError) {
    const opciones = j.mano.map((c) => ({ c, por: motivo(c, cima(g), g.color) }))
      .filter((o) => g.fase !== 'robada' || o.c.id === g.robada);
    const cuenta = {};
    j.mano.forEach((c) => { if (c.color) cuenta[c.color] = (cuenta[c.color] || 0) + 1; });
    const color = UNO.barajar(UNO.COLORES).sort((a, b) => (cuenta[b] || 0) - (cuenta[a] || 0))[0];

    const malas = opciones.filter((o) => !o.por);
    if (malas.length && UNO.azar() < (probError || 0)) return { t: 'jugar', carta: UNO.barajar(malas)[0].c.id };

    // En niveles bajos el bot no siempre "ve" las equivalencias.
    const buenas = opciones.filter((o) => o.por && (o.por !== 'equivalencia' || o.c.color === g.color || UNO.azar() < nivel.botVe));
    if (!buenas.length) return { t: g.fase === 'robada' ? 'pasar' : 'robar' };
    const peso = (o) => (o.por === 'equivalencia' ? 3 : o.por === 'comodin' ? 0 : 1) + UNO.azar();
    return { t: 'jugar', carta: buenas.map((o) => [peso(o), o]).sort((a, b) => b[0] - a[0])[0][1].c.id, color };
  }

  Object.assign(UNO, { TRANSICIONES, crearPartida, accion, motivo, vista, decidirBot, cima, actual, terminar });
})(window.UNO = window.UNO || {});
