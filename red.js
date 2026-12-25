/* red.js — Conexión entre dispositivos sin servidor propio (WebRTC con PeerJS).
   El navegador del docente es el anfitrión; el servidor público de PeerJS solo presenta a las partes. */
(function (UNO) {
  'use strict';

  const PREFIJO = 'uno-algebraico-mep9-';
  const LIB = {
    src: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    integrity: 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR',
  };
  let carga = null;
  function cargar() {
    if (window.Peer) return Promise.resolve();
    carga = carga || new Promise((ok, mal) => {
      const s = document.createElement('script');
      Object.assign(s, LIB, { crossOrigin: 'anonymous', onload: ok, onerror: () => { carga = null; s.remove(); mal(new Error('sin-internet')); } });
      document.head.append(s);
    });
    return carga;
  }

  /** Abre la sala en el navegador del docente. alEstado('abierta' | 'reconectando' | 'error', detalle) */
  function abrirAnfitrion(sala, alEstado) {
    const conexiones = new Map(); // id de jugador → conexión
    let peer = null, cerrada = false;

    const enviar = (jid, msg) => { const c = conexiones.get(jid); if (c && c.open) c.send(msg); };

    cargar().then(() => {
      if (cerrada) return;
      peer = new window.Peer(PREFIJO + sala.codigo);
      peer.on('open', () => alEstado('abierta'));
      peer.on('disconnected', () => { if (!cerrada && !peer.destroyed) { alEstado('reconectando'); setTimeout(() => { if (!cerrada && !peer.destroyed) peer.reconnect(); }, 2000); } });
      peer.on('error', (e) => { if (e.type !== 'peer-unavailable') alEstado('error', e.type); });
      peer.on('connection', (c) => {
        let jid = null;
        c.on('data', (m) => {
          if (!m || typeof m !== 'object') return;
          if (m.t === 'hola' && !jid) {
            const token = String(m.token || '').slice(0, 64);
            if (token.length < 16) return;
            const j = sala.unir({ nombre: m.nombre, apariencia: m.apariencia && typeof m.apariencia === 'object' ? m.apariencia : null, token, alRegistrar: (id) => { jid = id; conexiones.set(id, c); } });
            if (!j) c.send({ t: 'rechazo', msg: 'La sala está llena.' });
          } else if (jid) {
            const j = sala.jugadores.find((x) => x.id === jid);
            if (!j || conexiones.get(jid) !== c) return;
            j.visto = Date.now();
            if (m.t === 'accion' && m.a && typeof m.a === 'object') sala.accion(jid, { t: String(m.a.t), carta: String(m.a.carta), color: String(m.a.color) });
          }
        });
        c.on('close', () => { if (jid && conexiones.get(jid) === c) { conexiones.delete(jid); sala.desconectar(jid); } });
      });
    }).catch(() => alEstado('error', 'sin-internet'));

    return { enviar, cerrar() { cerrada = true; if (peer) peer.destroy(); } };
  }

  /** Une a un estudiante. alMensaje(msg); alCaer(motivo) cuando no se puede entrar o se pierde la sala. */
  function unirse(codigo, nombre, apariencia, token, alMensaje, alCaer) {
    let peer = null, con = null, cerrada = false, latido = null, dentro = false, intentos = 0;
    const caer = (motivo) => { if (!cerrada) { cerrar(); alCaer(motivo); } };
    function cerrar() { cerrada = true; clearInterval(latido); if (peer) peer.destroy(); }
    function reintentar() {
      if (cerrada) return;
      if (!dentro || ++intentos > 6) { caer(dentro ? 'perdida' : 'no-responde'); return; }
      alMensaje({ t: 'reconectando' });
      setTimeout(conectar, 1500);
    }
    function conectar() {
      if (cerrada) return;
      if (peer) peer.destroy();
      const p = peer = new window.Peer();
      let resuelto = false;
      const fallo = () => { if (p === peer && !resuelto) { resuelto = true; reintentar(); } };
      const espera = setTimeout(fallo, 12000);
      p.on('error', (e) => {
        clearTimeout(espera);
        if (e.type === 'peer-unavailable' && !dentro) caer('no-existe'); else fallo();
      });
      p.on('open', () => {
        const c = con = p.connect(PREFIJO + codigo, { reliable: true });
        c.on('open', () => { clearTimeout(espera); c.send({ t: 'hola', nombre, apariencia, token }); });
        c.on('data', (m) => { if (!cerrada && p === peer) { dentro = true; intentos = 0; alMensaje(m); } });
        c.on('close', fallo);
      });
    }
    cargar().then(conectar).catch(() => caer('sin-internet'));
    latido = setInterval(() => { if (con && con.open) con.send({ t: 'latido' }); }, 4000);
    return { accion: (a) => { if (con && con.open) con.send({ t: 'accion', a }); }, cerrar };
  }

  Object.assign(UNO, { abrirAnfitrion, unirse });
})(window.UNO = window.UNO || {});
