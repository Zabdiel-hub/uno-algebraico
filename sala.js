/* sala.js — Sala autoritativa: vive en el navegador del docente (o del alumno si juega solo).
   Estados: lobby ──iniciar──▶ jugando ──todas las mesas terminan──▶ informe ──volver──▶ lobby
   También define niveles, informe final y recompensas. */
(function (UNO) {
  'use strict';

  const CUPO = 30;
  const NIVELES = {
    basico: { nombre: 'Básico', detalle: 'Las cartas que sirven se levantan', pistas: true, botVe: 0.4 },
    intermedio: { nombre: 'Intermedio', detalle: 'Sin pistas', pistas: false, botVe: 0.75 },
    avanzado: { nombre: 'Avanzado', detalle: 'Sin pistas y el bot ve todas las equivalencias', pistas: false, botVe: 1 },
  };
  const CONFIG = { nivel: 'intermedio', tiempo: 45, mesa: 4 };
  const NOMBRES_BOT = ['Pi', 'Fibo', 'Delta', 'Sigma', 'Radical', 'Vector', 'Prisma', 'Cociente', 'Polo', 'Theta',
    'Módulo', 'Axioma', 'Kappa', 'Matriz', 'Épsilon', 'Lambda', 'Factor', 'Binomia', 'Trino', 'Omega',
    'Gauss', 'Hipatia', 'Euler', 'Noether', 'Tales', 'Emmy', 'Ada', 'Galois', 'Ramanu', 'Zeta'];

  class Sala {
    /** alCambiar(): redibujar. alEnviar(jid, msg): entregar a un jugador. alError(alerta): timbre docente. */
    constructor({ codigo, config, alCambiar, alEnviar, alError }) {
      this.codigo = codigo || null;
      this.config = Object.assign({}, CONFIG, config);
      this.estado = 'lobby';
      this.jugadores = [];
      this.mesas = [];
      this.alertas = [];
      this.serie = 0;
      this.alCambiar = alCambiar || (() => {});
      this.alEnviar = alEnviar || (() => {});
      this.alError = alError || (() => {});
      this.reloj = setInterval(() => this.tic(Date.now()), 250);
    }
    cerrar() { clearInterval(this.reloj); }

    /* ---------- Entradas y salidas ---------- */
    unir({ nombre, apariencia, token, bot, probError, alRegistrar }) {
      const previo = token && this.jugadores.find((j) => j.token === token);
      if (previo) {
        previo.conectado = true;
        previo.visto = Date.now();
        if (alRegistrar) alRegistrar(previo.id);
        this.saludar(previo);
        return previo;
      }
      if (this.jugadores.length >= CUPO) return null;
      const base = limpiarNombre(nombre) || 'Estudiante';
      let final = base, k = 2;
      while (this.jugadores.some((j) => j.nombre.toLowerCase() === final.toLowerCase())) final = `${base} ${k++}`;
      const ap = this.vestir(apariencia);
      const j = { id: 'j' + ++this.serie, nombre: final, ap, token: token || null, bot: !!bot, probError: probError || 0, conectado: true, visto: Date.now() };
      this.jugadores.push(j);
      if (alRegistrar) alRegistrar(j.id);
      this.saludar(j);
      return j;
    }
    /** Quien llega sin personaje (bots) recibe uno que nadie use todavía. */
    vestir(apariencia) {
      const ap = UNO.limpiarApariencia(apariencia);
      if (!ap.personaje) ap.personaje = UNO.personajeLibre(this.jugadores.map((j) => j.ap.personaje));
      return ap;
    }
    saludar(j) {
      if (!j.bot) {
        this.alEnviar(j.id, { t: 'bienvenida', id: j.id, nombre: j.nombre });
        const m = this.mesaDe(j.id);
        if (m) this.alEnviar(j.id, this.paquete(m, j.id, []));
      }
      this.avisarLobby();
    }
    desconectar(jid) {
      const j = this.jugadores.find((x) => x.id === jid);
      if (!j || !j.conectado) return;
      j.conectado = false;
      if (this.estado === 'lobby') this.jugadores = this.jugadores.filter((x) => x !== j);
      this.avisarLobby();
    }
    expulsar(jid) {
      this.alEnviar(jid, { t: 'echado' });
      this.jugadores = this.jugadores.filter((x) => x.id !== jid);
      this.avisarLobby();
    }
    agregarBots(n, probError) {
      for (; n > 0 && this.jugadores.length < CUPO; n--) {
        const nombre = NOMBRES_BOT.find((x) => !this.jugadores.some((j) => j.nombre === 'Bot ' + x)) || 'Extra';
        this.unir({ nombre: 'Bot ' + nombre, bot: true, probError });
      }
    }
    quitarBots() { this.jugadores = this.jugadores.filter((j) => !j.bot); this.avisarLobby(); }
    avisarLobby() {
      const lista = this.jugadores.map((j) => j.nombre);
      this.jugadores.forEach((j) => { if (!j.bot) this.alEnviar(j.id, { t: 'sala', estado: this.estado, codigo: this.codigo, lista }); });
      this.alCambiar();
    }

    /* ---------- Partida ---------- */
    iniciar() {
      const lista = UNO.barajar(this.jugadores.filter((j) => j.bot || j.conectado));
      if (!lista.length || this.estado === 'jugando') return false;
      const n = Math.ceil(lista.length / this.config.mesa);
      const grupos = Array.from({ length: n }, () => []);
      lista.forEach((j, i) => grupos[i % n].push(j));
      this.alertas = [];
      this.mesas = grupos.map((grupo, i) => {
        // Nadie se queda solo: si sobra una persona, se sienta un bot con ella.
        if (grupo.length === 1) grupo.push({ id: 'b' + i, nombre: 'Bot de apoyo', ap: this.vestir(), bot: true, probError: 0 });
        const m = { n: i + 1, g: UNO.crearPartida(grupo), miembros: grupo, turnoVisto: 0, limite: 0, proxBot: 0, canto: null, ultimo: '' };
        this.programar(m, Date.now());
        return m;
      });
      this.estado = 'jugando';
      this.avisarLobby();
      this.mesas.forEach((m) => this.emitir(m, [{ t: 'inicio' }]));
      return true;
    }
    volverAlLobby() {
      this.estado = 'lobby';
      this.mesas = [];
      this.jugadores = this.jugadores.filter((j) => j.bot || j.conectado);
      this.avisarLobby();
    }
    /** El docente corta la clase: gana en cada mesa quien tenga menos cartas. */
    finalizarTodo() {
      this.mesas.forEach((m) => { if (m.g.fase !== 'fin') this.emitir(m, [UNO.terminar(m.g, 'docente')]); });
      this.revisarFin();
    }

    mesaDe(jid) { return this.mesas.find((m) => m.g.jugadores.some((j) => j.id === jid)); }

    accion(jid, a, opciones) {
      const m = this.mesaDe(jid);
      if (!m) return;
      const r = UNO.accion(m.g, jid, a, opciones);
      if (r.razon === 'incorrecta' && !(opciones && opciones.auto)) {
        const e = r.ev[0];
        const alerta = { mesa: m.n, jugador: this.nombreEn(m, jid), carta: e.carta, sobre: e.sobre, color: e.color, hora: Date.now() };
        this.alertas.unshift(alerta);
        this.alError(alerta);
      }
      if (r.razon === 'nadie') this.alEnviar(jid, { t: 'aviso', msg: 'Nadie tiene 1 carta sin proteger ahora mismo.' });
      if (r.ev.length) {
        this.programar(m, Date.now());
        this.emitir(m, r.ev);
        this.revisarFin();
      }
    }
    nombreEn(m, jid) { return m.g.jugadores.find((j) => j.id === jid).nombre; }

    /** Fija el límite del turno y cuándo actúan los bots. */
    programar(m, ahora) {
      if (m.g.turnoN !== m.turnoVisto) {
        m.turnoVisto = m.g.turnoN;
        m.limite = this.config.tiempo ? ahora + this.config.tiempo * 1000 : 0;
      }
      m.proxBot = ahora + 1300 + UNO.azar() * 1300;
      const expuesto = m.g.jugadores.find((j) => j.expuesto);
      if (!expuesto) m.canto = null;
      else if (!m.canto || m.canto.de !== expuesto.id) {
        const cazador = UNO.barajar(m.miembros.filter((x) => x.bot && x.id !== expuesto.id))[0];
        // Da tiempo a que la persona pulse ¡ÁLGEBRA! antes de que un bot la cante.
        m.canto = { de: expuesto.id, por: cazador && UNO.azar() < 0.6 ? cazador.id : null, t: ahora + 3000 + UNO.azar() * 2000 };
      }
    }

    tic(ahora) {
      if (this.estado !== 'jugando') return;
      this.jugadores.forEach((j) => { if (!j.bot && j.token && j.conectado && ahora - j.visto > 15000) this.desconectar(j.id); });
      this.mesas.forEach((m) => {
        if (m.g.fase === 'fin') return;
        if (m.canto && m.canto.por && ahora >= m.canto.t) {
          const por = m.canto.por;
          m.canto.por = null;
          this.accion(por, { t: 'algebra' });
          return;
        }
        const j = UNO.actual(m.g);
        const quien = m.miembros.find((x) => x.id === j.id);
        const ausente = !quien.bot && (!quien.conectado || !this.jugadores.includes(quien));
        if (quien.bot || ausente) {
          if (ahora < m.proxBot) return;
          if (j.mano.length === 2 && !j.anticipo && UNO.azar() < 0.7) this.accion(j.id, { t: 'algebra' }, { auto: true });
          const a = UNO.decidirBot(m.g, j, NIVELES[this.config.nivel], quien.bot ? quien.probError : 0);
          this.accion(j.id, a, { auto: ausente });
        } else if (m.limite && ahora >= m.limite) {
          this.accion(j.id, { t: 'tiempo' });
        }
      });
    }

    paquete(m, jid, ev) {
      const v = UNO.vista(m.g, jid);
      v.mesa = m.n;
      // Las cartas recomendadas son solo para practicar en solitario. Una sala con código (clase) nunca las muestra.
      v.enClase = !!this.codigo;
      v.pistas = !v.enClase && NIVELES[this.config.nivel].pistas;
      v.resta = m.limite ? Math.max(0, m.limite - Date.now()) : null;
      v.tiempo = this.config.tiempo;
      return { t: 'juego', v, ev: ev.filter((e) => !e.solo || e.solo === jid) };
    }
    emitir(m, ev) {
      m.miembros.forEach((x) => { if (!x.bot && x.conectado) this.alEnviar(x.id, this.paquete(m, x.id, ev)); });
      this.alCambiar();
    }
    revisarFin() {
      if (this.estado === 'jugando' && this.mesas.every((m) => m.g.fase === 'fin')) {
        this.estado = 'informe';
        this.avisarLobby();
      }
    }

    /* ---------- Informe ---------- */
    informe() {
      let filas = [];
      this.mesas.forEach((m) => m.g.jugadores.forEach((j) => {
        const orden = m.g.fin ? m.g.fin.orden.findIndex((o) => o.id === j.id) + 1 : null;
        filas.push(Object.assign({ mesa: m.n, nombre: j.nombre, bot: j.bot, cartas: j.mano.length, puesto: orden }, j.st));
      }));
      const hayPersonas = filas.some((f) => !f.bot);
      if (hayPersonas) filas = filas.filter((f) => !f.bot);
      filas.sort((a, b) => b.errores.length - a.errores.length || a.nombre.localeCompare(b.nombre));

      const jugadas = new Map(), tecnicas = new Map();
      filas.forEach((f) => f.errores.forEach((e) => {
        const clave = `${e.carta.nombre}→${e.sobre.nombre}→${e.color}`;
        const x = jugadas.get(clave) || { carta: e.carta, sobre: e.sobre, color: e.color, veces: 0, quienes: new Set() };
        x.veces++;
        x.quienes.add(f.nombre);
        jugadas.set(clave, x);
        if (e.carta.n) { const t = UNO.pareja(e.carta.n).tecnica; tecnicas.set(t, (tecnicas.get(t) || 0) + 1); }
      }));
      const total = (k) => filas.reduce((s, f) => s + (Array.isArray(f[k]) ? f[k].length : f[k]), 0);
      return {
        filas, soloBots: !hayPersonas,
        jugadas: [...jugadas.values()].sort((a, b) => b.veces - a.veces),
        tecnicas: [...tecnicas].sort((a, b) => b[1] - a[1]),
        validas: total('validas'), equivalencias: total('equivalencias'), errores: total('errores'), omitidas: total('omitidas'),
      };
    }
  }

  function informeCSV(inf) {
    // El apóstrofo evita que Excel interprete como fórmula un nombre que empiece con = + - @
    const celda = (x) => { let s = String(x); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lineas = [['Estudiante', 'Mesa', 'Puesto', 'Jugadas correctas', 'Por equivalencia', 'Errores', 'Robó teniendo jugada', 'Veces cantado']];
    inf.filas.forEach((f) => lineas.push([f.nombre, f.mesa, f.puesto || '', f.validas, f.equivalencias, f.errores.length, f.omitidas, f.castigos]));
    lineas.push([], ['Carta que intentó', 'Carta del centro', 'Color activo', 'Veces', 'Estudiantes']);
    inf.jugadas.forEach((x) => lineas.push([x.carta.nombre, x.sobre.nombre, x.color, x.veces, [...x.quienes].join(', ')]));
    return '\ufeff' + lineas.map((l) => l.map(celda).join(';')).join('\r\n');
  }

  const limpiarNombre = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

  /* ---------- Personajes, accesorios y recompensas ----------
     personajes.js y accesorios.js llenan CATALOGO.
     Cada ranura admite un solo accesorio, así que unos lentes nuevos reemplazan a los anteriores.
     Las sorpresas guardadas de antes (accesorio: null) se abren solas al cargar el perfil. */
  const RANURAS = ['cabeza', 'ojos', 'cuello', 'espalda', 'mano', 'fondo'];
  const CATALOGO = { personajes: [], accesorios: [] };
  const CLAVE = 'uno-algebraico-perfil';

  const Perfil = {
    nuevo: () => ({ version: 1, nombre: '', xp: 0, partidas: 0, victorias: 0, personaje: null, equipado: {}, inventario: [], ultima: null }),
    cargar() {
      try { return Object.assign(Perfil.nuevo(), JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return Perfil.nuevo(); }
    },
    guardar(p) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) { /* modo privado: solo dura la sesión */ } },
    nivel: (p) => ({ n: 1 + Math.floor(p.xp / 200), avance: (p.xp % 200) / 200 }),
  };

  /** Elige un accesorio al azar; mientras falte alguno por ganar, nunca sale repetido. */
  function sortear(p) {
    const tiene = new Set(p.inventario.map((c) => c.accesorio)), faltan = CATALOGO.accesorios.filter((a) => !tiene.has(a.id));
    const a = UNO.barajar(faltan.length ? faltan : CATALOGO.accesorios)[0];
    return a ? { ranura: a.ranura, rareza: a.rareza, accesorio: a.id, repetido: !faltan.length } : { accesorio: null };
  }
  function sorpresa(p) {
    const c = Object.assign({ id: 'a' + Date.now().toString(36) + Math.floor(UNO.azar() * 1e6).toString(36) }, sortear(p));
    p.inventario.push(c);
    return c;
  }
  function resolverCapsulas(p) { p.inventario.forEach((c) => { if (!c.accesorio) Object.assign(c, sortear(p)); }); }
  /** Pone el accesorio en su ranura (quita el que hubiera) o lo quita si ya estaba puesto. */
  function alternarAccesorio(p, id) {
    const a = CATALOGO.accesorios.find((x) => x.id === id);
    if (!a || !p.inventario.some((c) => c.accesorio === id)) return;
    if (p.equipado[a.ranura] === id) delete p.equipado[a.ranura]; else p.equipado[a.ranura] = id;
  }
  /** Todos ganan algo. Ganar da un accesorio más y más progreso. Solo se cobra una vez por partida. */
  function recompensar(p, v) {
    if (p.ultima && p.ultima.id === v.id) return p.ultima;
    const gano = v.fin.ganador === v.yo;
    const premio = { id: v.id, gano, xp: (gano ? 120 : 60) + 10 * Math.min(6, v.fin.mio.equivalencias), items: Array.from({ length: gano ? 2 : 1 }, () => sorpresa(p)) };
    p.xp += premio.xp;
    p.partidas++;
    if (gano) p.victorias++;
    p.ultima = premio;
    Perfil.guardar(p);
    return premio;
  }

  function nuevoCodigo() {
    const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 5 }, () => letras[Math.floor(UNO.azar() * letras.length)]).join('');
  }

  Object.assign(UNO, { Sala, CUPO, NIVELES, CONFIG, informeCSV, limpiarNombre, RANURAS, CATALOGO, Perfil, recompensar, resolverCapsulas, alternarAccesorio, nuevoCodigo });
})(window.UNO = window.UNO || {});
