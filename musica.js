/* musica.js — Piano suave de fondo, compuesto y sintetizado aquí (sin archivos ni derechos de terceros). */
(function (UNO) {
  'use strict';

  const CORCHEA = 60 / 108 / 2; // 108 pulsos por minuto
  const SWING = 0.22; // cuánto se atrasan las corcheas débiles: da el rebote
  const VOLUMEN = 0.8;
  const frec = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // 16 compases de 8 corcheas. Izquierda: bajo y tres notas del acorde. Números MIDI (60 = do central).
  const ACORDES = {
    C: [48, 55, 59, 64], Am: [45, 52, 55, 60], F: [41, 48, 52, 57], G: [43, 50, 57, 59],
    Em: [40, 47, 50, 55], Dm: [50, 57, 60, 65],
  };
  const ARMONIA = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G', 'C', 'C'];
  const _ = 0; // silencio
  const MELODIA = [
    [76, _, 79, 76, _, 72, 74, _], [76, _, 72, _, 69, _, _, 71], [72, _, 77, 76, _, 72, 69, _], [71, _, 74, _, 79, _, _, _],
    [76, _, 79, 76, _, 79, 84, _], [83, _, 79, _, 76, _, _, 77], [81, 79, 77, _, 76, _, 72, _], [74, _, 71, 74, 79, _, _, _],
    [81, _, 84, 81, _, 76, 79, _], [79, _, 76, _, 71, _, _, 74], [77, _, 81, 77, _, 76, 72, _], [76, _, 79, _, 72, _, _, _],
    [74, _, 77, 74, _, 77, 81, _], [79, _, 77, 74, 71, _, 74, _], [72, _, 76, 79, _, 76, 84, _], [84, _, 79, _, 72, _, _, _],
  ];
  const PASOS = MELODIA.length * 8;

  /** Una tecla: tres armónicos que se apagan a distinto ritmo, como una cuerda de piano con sordina. */
  function tecla(ctx, destino, midi, t, fuerza, largo = 1) {
    [[1, 1, 2.2], [2, 0.32, 1.2], [3, 0.1, 0.6]].forEach(([armonico, nivel, base]) => {
      const dura = base * largo;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = frec(midi) * armonico;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(fuerza * nivel, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
      o.connect(g).connect(destino);
      o.start(t);
      o.stop(t + dura + 0.05);
    });
  }
  function paso(ctx, destino, n, t) {
    const compas = Math.floor(n / 8) % MELODIA.length, i = n % 8;
    // Swing en las corcheas débiles y pequeñas imprecisiones, para que no suene mecánico.
    const humano = (i % 2 ? SWING * CORCHEA : 0) + Math.random() * 0.01;
    // En la segunda vuelta algunos compases dejan descansar la melodía.
    const calla = Math.floor(n / PASOS) % 2 === 1 && compas % 4 === 3;
    // Mano izquierda saltarina: bajo, acorde corto, quinta, acorde corto.
    const acorde = ACORDES[ARMONIA[compas]];
    if (i % 4 === 0) tecla(ctx, destino, acorde[i ? 1 : 0], t + humano, 0.08, 0.6);
    else if (i % 2 === 0) acorde.slice(1).forEach((m) => tecla(ctx, destino, m, t + humano, 0.03, 0.28));
    if (MELODIA[compas][i] && !calla) tecla(ctx, destino, MELODIA[compas][i], t + humano, i % 4 === 0 ? 0.1 : 0.08, 0.6);
  }
  /** Filtro que quita brillo y deja un sonido blando. */
  function salida(ctx) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1900;
    g.connect(f).connect(ctx.destination);
    return g;
  }

  let ctx = null, maestro = null, reloj = null, n = 0, proximo = 0;
  let deseada = false, tocada = false; // los navegadores exigen un toque antes de sonar

  function programar() {
    if (ctx.state !== 'running') return;
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.1;
    while (proximo < ctx.currentTime + 1.5) { paso(ctx, maestro, n++, proximo); proximo += CORCHEA; }
  }
  function revisar() {
    const debe = deseada && tocada && !document.hidden;
    if (debe && !reloj) {
      try {
        if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); maestro = salida(ctx); }
      } catch (e) { return; }
      ctx.resume();
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setValueAtTime(0.0001, ctx.currentTime);
      maestro.gain.linearRampToValueAtTime(VOLUMEN, ctx.currentTime + 2);
      reloj = setInterval(programar, 250);
    } else if (!debe && reloj) {
      clearInterval(reloj);
      reloj = null;
      ctx.suspend();
    }
  }
  const alTocar = () => { tocada = true; revisar(); };
  ['pointerdown', 'keydown', 'click'].forEach((e) => document.addEventListener(e, alTocar, { once: true }));
  document.addEventListener('visibilitychange', revisar);

  UNO.Musica = {
    poner(si) { deseada = !!si; revisar(); },
    estado: () => ({ deseada, sonando: !!reloj && !!ctx && ctx.state === 'running', notas: n }),
    paso, salida, CORCHEA, PASOS, VOLUMEN,
  };
})(window.UNO = window.UNO || {});
