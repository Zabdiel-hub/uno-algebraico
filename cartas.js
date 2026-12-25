/* cartas.js — Banco del PDF, parser algebraico, log de validación y mazo.
   Para agregar ejercicios: añade filas "N | Dificultad | expresión | factorización"
   bajo su color. Si una pareja no es equivalente, el juego la excluye y lo anota en el log. */
(function (UNO) {
  'use strict';

  const COLORES = ['rojo', 'azul', 'verde', 'amarillo'];
  const CARTAS_INICIALES = 4;

  /* Color de cada carta:
     - La EXPRESIÓN siempre lleva el color de su bloque en el PDF.
     - Su RESULTADO siempre lleva otro color, fijo para cada ejercicio. Solo hay dos
       combinaciones por bloque, que se alternan fila por fila. */
  const COLOR_RESULTADO = {
    rojo: ['azul', 'verde'], azul: ['verde', 'amarillo'], verde: ['amarillo', 'rojo'], amarillo: ['rojo', 'azul'],
  };

  // Transcripción literal de "Banco UNO Algebraico 9no MEP.pdf" (x^2 = x al cuadrado).
  const BANCO_PDF = `
[ROJO]
1 | Básica | 6x + 12 | 6(x + 2)
2 | Básica | x^2 - 25 | (x - 5)(x + 5)
3 | Básica | x^2 + 8x + 16 | (x + 4)^2
4 | Básica | x^2 + 7x + 12 | (x + 3)(x + 4)
5 | Básica | 5a^2 + 10a | 5a(a + 2)
6 | Básica | 9y^2 - 16 | (3y - 4)(3y + 4)
7 | Básica | t^2 - 10t + 25 | (t - 5)^2
8 | Básica | 3m^2 + 6m + 2m + 4 | (3m + 2)(m + 2)
[AZUL]
9 | Básica | 8y + 20 | 4(2y + 5)
10 | Básica | 4a^2 - 9 | (2a - 3)(2a + 3)
11 | Básica | z^2 - 12z + 36 | (z - 6)^2
12 | Básica | x^2 - x - 12 | (x - 4)(x + 3)
13 | Básica | 7p^2 - 14p | 7p(p - 2)
14 | Básica | 25v^2 - 16 | (5v - 4)(5v + 4)
15 | Básica | n^2 + 14n + 49 | (n + 7)^2
16 | Básica | 2r^2 + 6r + r + 3 | (2r + 1)(r + 3)
[VERDE]
17 | Básica | 12p^2 + 18p | 6p(2p + 3)
18 | Básica | 16u^2 - 25 | (4u - 5)(4u + 5)
19 | Básica | z^2 + 6z + 9 | (z + 3)^2
20 | Básica | x^2 + 2x - 8 | (x + 4)(x - 2)
21 | Básica | 11k^2 + 22k | 11k(k + 2)
22 | Básica | 36q^2 - 1 | (6q - 1)(6q + 1)
23 | Básica | b^2 - 4b + 4 | (b - 2)^2
24 | Básica | 5c^2 + 15c + 2c + 6 | (5c + 2)(c + 3)
[AMARILLO]
25 | Básica | 15r^2 - 10r | 5r(3r - 2)
26 | Básica | 49v^2 - 9 | (7v - 3)(7v + 3)
27 | Básica | n^2 - 6n + 9 | (n - 3)^2
28 | Básica | x^2 + x - 20 | (x + 5)(x - 4)
29 | Básica | 6a^2 - 18a | 6a(a - 3)
30 | Básica | 9w^2 - 4 | (3w - 2)(3w + 2)
31 | Básica | s^2 + 4s + 4 | (s + 2)^2
32 | Básica | d^2 + 2d + 3d + 6 | (d + 3)(d + 2)
`;

  /* ---------- Álgebra: polinomio = { "": 12, "x": 7, "xx": 1 } ---------- */
  function sumar(a, b, signo) {
    const r = Object.assign({}, a);
    for (const k in b) {
      r[k] = (r[k] || 0) + signo * b[k];
      if (r[k] === 0) delete r[k];
    }
    return r;
  }
  function multiplicar(a, b) {
    let r = {};
    for (const i in a) for (const j in b) {
      const k = (i + j).split('').sort().join('');
      r = sumar(r, { [k]: a[i] * b[j] }, 1);
    }
    return r;
  }

  /** Lee una expresión con +, −, potencias, paréntesis y producto implícito. */
  function parsearPolinomio(texto) {
    const s = String(texto).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3');
    let i = 0;
    const falla = (m) => { throw new Error(`${m} en "${texto}" (posición ${i + 1})`); };

    function base() {
      if (s[i] === '(') {
        i++;
        const r = suma();
        if (s[i] !== ')') falla('Falta cerrar paréntesis');
        i++;
        return r;
      }
      const num = /^\d+/.exec(s.slice(i));
      if (num) { i += num[0].length; return +num[0] ? { '': +num[0] } : {}; }
      if (/[a-z]/i.test(s[i] || '')) return { [s[i++]]: 1 };
      return falla('Símbolo inesperado');
    }
    function potencia() {
      const b = base();
      if (s[i] !== '^') return b;
      i++;
      const e = /^\d+/.exec(s.slice(i));
      if (!e || +e[0] > 9) falla('Exponente inválido');
      i += e[0].length;
      let r = { '': 1 };
      for (let n = 0; n < +e[0]; n++) r = multiplicar(r, b);
      return r;
    }
    function producto() {
      let r = potencia();
      while (i < s.length && /[\da-z(]/i.test(s[i])) r = multiplicar(r, potencia());
      return r;
    }
    function suma() {
      let signo = 1;
      if (s[i] === '-' || s[i] === '+') signo = s[i++] === '-' ? -1 : 1;
      let r = sumar({}, producto(), signo);
      while (s[i] === '+' || s[i] === '-') {
        signo = s[i++] === '-' ? -1 : 1;
        r = sumar(r, producto(), signo);
      }
      return r;
    }
    const r = suma();
    if (i < s.length) falla('Símbolo inesperado');
    return r;
  }

  /** Forma canónica: dos expresiones son equivalentes si y solo si coincide. */
  function canon(texto) {
    const p = parsearPolinomio(texto);
    return Object.keys(p).sort((a, b) => b.length - a.length || (a < b ? -1 : 1))
      .map((k) => p[k] + k).join('|') || '0';
  }
  const equivalentes = (a, b) => canon(a) === canon(b);

  /** La técnica no viene en el PDF: se deduce de la forma de la expresión y su respuesta. */
  function tecnica(expr, fact) {
    const terminos = expr.split(/\s[+-]\s/).length;
    if (terminos === 4) return 'Agrupación';
    if (/^\([^()]+\)\^2$/.test(fact)) return 'Trinomio cuadrado perfecto';
    if (/^[^()]+\([^()]+\)$/.test(fact)) return 'Factor común';
    return terminos === 2 ? 'Diferencia de cuadrados' : 'Inspección';
  }

  /* ---------- Lectura del banco + log ---------- */
  function leerBanco(texto) {
    const parejas = [], log = [];
    const anotar = (nivel, msg) => log.push({ nivel, msg });
    const vistos = new Map(), numeros = new Set();
    let color = null;

    texto.split('\n').map((l) => l.trim()).filter(Boolean).forEach((linea) => {
      const titulo = /^\[(.+)\]$/.exec(linea);
      if (titulo) {
        color = titulo[1].toLowerCase();
        if (!COLORES.includes(color)) { anotar('error', `Color desconocido: ${titulo[1]}. Sus filas se excluyen.`); color = null; }
        return;
      }
      const celdas = linea.split('|').map((c) => c.trim());
      const [n, dificultad, expr, fact] = celdas;
      if (!color || celdas.length !== 4 || celdas.some((c) => !c)) {
        anotar('error', `Fila incompleta o sin color, excluida: "${linea}"`);
        return;
      }
      if (numeros.has(+n)) { anotar('error', `N.º ${n} repetido, excluida la segunda aparición.`); return; }
      numeros.add(+n);
      try {
        const valor = canon(expr);
        if (valor !== canon(fact)) {
          anotar('error', `N.º ${n}: ${bonito(expr)} no equivale a ${bonito(fact)}. Pareja excluida del mazo.`);
          return;
        }
        if (vistos.has(valor)) anotar('aviso', `N.º ${n} es equivalente a la N.º ${vistos.get(valor)}: en juego valen lo mismo.`);
        vistos.set(valor, n);
        const fila = parejas.filter((p) => p.color === color).length;
        parejas.push({ n: +n, color, colorResultado: COLOR_RESULTADO[color][fila % 2], dificultad, expr, fact, valor, tecnica: tecnica(expr, fact) });
      } catch (e) {
        anotar('error', `N.º ${n}: no se pudo leer. ${e.message}. Pareja excluida.`);
      }
    });

    COLORES.forEach((c) => {
      const k = parejas.filter((p) => p.color === c).length;
      if (k < 4) anotar('error', `El color ${c} solo tiene ${k} parejas válidas (se necesitan 4 o más).`);
      else anotar('ok', `Color ${c}: ${k} parejas verificadas (la factorización desarrollada coincide con la expresión).`);
    });
    const niveles = [...new Set(parejas.map((p) => p.dificultad))];
    if (niveles.length === 1) anotar('aviso', `El PDF solo trae dificultad "${niveles[0]}". Faltan ejercicios de otros niveles; no se inventaron.`);
    return { parejas, log };
  }

  const banco = leerBanco(BANCO_PDF);
  banco.log.push(
    { nivel: 'aviso', msg: 'El PDF cubre la habilidad 3 (factorizar). No trae ejercicios de las habilidades 4 (completar cuadrados), 5 (división), 6 (fracciones algebraicas) ni 7 (racionalizar).' },
    { nivel: 'ok', msg: 'La expresión lleva el color del PDF y su resultado siempre lleva un color distinto.' },
    { nivel: 'aviso', msg: 'El PDF no define cuántas cartas especiales lleva el mazo. Se usan 2 Reversa, 2 Bloqueo y 2 "+2" por color, 4 Comodín y 4 "+4".' }
  );

  /* ---------- Azar y mazo ---------- */
  function azar() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  }
  function barajar(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Cada mazo usa 4 parejas al azar por color (×2 copias): 64 algebraicas + 32 especiales.
      Usar pocas parejas repetidas hace que la equivalencia aparezca seguido en la mano. */
  function crearMazo(numJugadores) {
    const mazos = Math.max(1, Math.ceil((numJugadores * CARTAS_INICIALES) / 30));
    const cartas = [];
    const meter = (c) => cartas.push(Object.assign({ id: 'c' + cartas.length }, c));
    for (let m = 0; m < mazos; m++) {
      COLORES.forEach((color) => {
        // Dos parejas de cada combinación, para que los cuatro colores queden parejos.
        COLOR_RESULTADO[color].flatMap((otro) => barajar(banco.parejas.filter((p) => p.color === color && p.colorResultado === otro)).slice(0, 2)).forEach((p) => {
          for (let copia = 0; copia < 2; copia++) {
            meter({ tipo: 'algebra', cara: 'expr', color, n: p.n, texto: p.expr, valor: canon(p.expr) });
            meter({ tipo: 'algebra', cara: 'fact', color: p.colorResultado, n: p.n, texto: p.fact, valor: canon(p.fact) });
          }
        });
        ['reversa', 'bloqueo', 'mas2'].forEach((tipo) => { meter({ tipo, color }); meter({ tipo, color }); });
      });
      for (let k = 0; k < 4; k++) { meter({ tipo: 'comodin', color: null }); meter({ tipo: 'mas4', color: null }); }
    }
    return barajar(cartas);
  }

  /** "x^2 - 25" → "x² − 25" */
  function bonito(t) { return t.replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−'); }

  const NOMBRES = { reversa: 'Reversa', bloqueo: 'Bloqueo', mas2: '+2', mas4: '+4', comodin: 'Comodín' };
  const nombreCarta = (c) => (c.tipo === 'algebra' ? bonito(c.texto) : NOMBRES[c.tipo] + (c.color ? ' ' + c.color : ''));

  Object.assign(UNO, {
    COLORES, COLOR_RESULTADO, CARTAS_INICIALES, BANCO_PDF, banco, leerBanco, parsearPolinomio, canon, equivalentes,
    azar, barajar, crearMazo, bonito, nombreCarta,
    pareja: (n) => banco.parejas.find((p) => p.n === n),
  });
})(window.UNO = window.UNO || {});
