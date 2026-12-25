/* personajes.js — Catálogo de personajes y cómo se dibujan (cuerpo completo y retrato redondo).
   Todas las medidas están en píxeles de la ilustración original.
     caja:   [x, y, ancho, alto] que ocupa la imagen recortada
     cara:   [centro x, centro y, lado] del cuadro que se ve en el retrato
     ojos:   párpados para el parpadeo; elipse [x, y, rx, ry, giro] o trazo { d, linea }
   Los accesorios están en accesorios.js. */
(function (UNO) {
  'use strict';

  UNO.CATALOGO.personajes.push(
    { id: 'mono-carablanca', nombre: 'Mono carablanca', cientifico: 'Cebus imitator', caja: [33, 142, 801, 914], cara: [345, 318, 410], parpado: '#e3a08f',
      ojos: [[238, 318, 31, 38], [355, 320, 38, 40]] },
    { id: 'tucan-pico-iris', nombre: 'Tucán pico iris', cientifico: 'Ramphastos sulfuratus', caja: [38, 202, 793, 856], cara: [300, 330, 510], parpado: '#86cfa0',
      ojos: [[438.5, 302, 22.5, 26]] },
    { id: 'lapa-roja', nombre: 'Lapa roja', cientifico: 'Ara macao', caja: [38, 128, 656, 977], cara: [540, 265, 330], parpado: '#ecd0c6',
      ojos: [[518.5, 232.5, 30, 34]] },
    { id: 'quetzal', nombre: 'Quetzal', cientifico: 'Pharomachrus mocinno', caja: [78, 110, 703, 991], cara: [525, 238, 320], parpado: '#3b9c86',
      ojos: [[514.5, 246.5, 29, 30.5]] },
    { id: 'guatusa', nombre: 'Guatusa', cientifico: 'Dasyprocta punctata', caja: [104, 108, 659, 977], cara: [300, 280, 410], parpado: '#bd7726',
      ojos: [[338.5, 269, 51, 53], { d: 'M187 213C160 205 133 228 131 262 131 275 133 284 137 289 160 276 184 246 187 213z', linea: 'M133 268q6 14 12 12' }] },
    { id: 'manati', nombre: 'Manatí', cientifico: 'Trichechus manatus', caja: [113, 117, 926, 651], cara: [300, 285, 380], parpado: '#8a7c71',
      ojos: [[363.5, 249, 18, 20], [194, 243.5, 11.5, 16.5, 10]] },
    { id: 'rana-ojos-rojos', nombre: 'Rana de ojos rojos', cientifico: 'Agalychnis callidryas', caja: [56, 262, 752, 685], cara: [300, 395, 410], parpado: '#78b53b',
      ojos: [[390, 346.5, 54, 54], { d: 'M185 289C160 285 133 308 131 345 132 368 141 378 152 376 173 368 189 330 185 289z', linea: 'M136 350q13 17 33 -2' }] },
    { id: 'tiburon-martillo', nombre: 'Tiburón martillo', cientifico: 'Sphyrna lewini', caja: [46, 154, 1060, 556], cara: [285, 425, 520], parpado: '#6f8495',
      ojos: [[428.7, 361.5, 16, 21.5]] },
    { id: 'perezoso', nombre: 'Perezoso de tres dedos', cientifico: 'Bradypus variegatus', caja: [85, 113, 728, 953], cara: [450, 288, 410], parpado: '#4d3d33',
      ojos: [{ d: 'M397 296Q425 283 452 287 452 316 424 317 403 316 397 296z', linea: 'M402 304q22 14 46 0' }, { d: 'M551 287Q575 283 594 295 588 314 571 313 553 309 551 287z', linea: 'M554 299q18 13 36 2' }] },
  );

  const buscar = (id) => UNO.CATALOGO.personajes.find((p) => p.id === id);

  /** Lo que llega por red o del almacenamiento: solo ids del catálogo y un accesorio por ranura. */
  function limpiarApariencia(a) {
    const p = a && buscar(a.personaje), equipado = {};
    UNO.RANURAS.forEach((r) => {
      const id = a && a.equipado && a.equipado[r];
      if (id && UNO.CATALOGO.accesorios.some((x) => x.id === id && x.ranura === r)) equipado[r] = id;
    });
    return { personaje: p ? p.id : null, equipado };
  }
  /** Un personaje al azar, si se puede que nadie esté usando. */
  function personajeLibre(usados) {
    const ids = UNO.CATALOGO.personajes.map((p) => p.id), libres = ids.filter((id) => !usados.includes(id));
    return UNO.barajar(libres.length ? libres : ids)[0];
  }

  const puesto = (equipado, ranura) => equipado && UNO.CATALOGO.accesorios.find((a) => a.id === equipado[ranura] && a.ranura === ranura);
  function capa(p, equipado, ranura) {
    const item = puesto(equipado, ranura);
    return item ? `<g data-ranura="${ranura}" data-accesorio="${item.id}">${item.dibujo(p.id)}</g>` : '';
  }
  /** El retrato se aleja lo justo para que se vea lo que lleva en la cabeza o en el cuello. */
  function encuadre([cx, cy, l], arriba, abajo, techo) {
    const [zoom, baja] = arriba && abajo ? [1.7, 0.03] : arriba ? [1.36, -0.16] : abajo ? [1.45, 0.22] : [1, 0];
    const lado = l * zoom, y = cy + l * baja - lado / 2;
    return [cx - lado / 2, arriba ? Math.min(y, techo - lado * 0.05) : y, lado, lado];
  }
  function parpado(o, color) {
    if (o.d) return `<g class="parpado"><path d="${o.d}" fill="${color}"/><path d="${o.linea}" class="cerrado" stroke-width="5"/></g>`;
    const [x, y, rx, ry, giro] = o;
    return `<g transform="rotate(${giro || 0} ${x} ${y})"><g class="parpado"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/><path d="M${x - rx * 0.86} ${y + ry * 0.3}Q${x} ${y + ry * 0.95} ${x + rx * 0.86} ${y + ry * 0.3}" class="cerrado" stroke-width="${Math.max(4, rx * 0.13)}"/></g></g>`;
  }

  /** Dibuja el personaje con sus accesorios. El retrato es el mismo dibujo, encuadrado en la cara. */
  function dibujar(ap, retrato) {
    const p = buscar(ap && ap.personaje) || UNO.CATALOGO.personajes[0], eq = ap && ap.equipado;
    const [x, y, w, h] = p.caja, gorro = puesto(eq, 'cabeza'), techo = gorro ? Math.min(y, gorro.techo(p.id)) : y;
    const acuatico = p.id === 'manati' || p.id === 'tiburon-martillo';
    const fase = -(p.id.length * 7 % 40) / 10; // que no parpadeen todos a la vez
    return `<svg class="${retrato ? 'avatar' : 'cuerpo'} ${acuatico ? 'nada' : ''}" style="--fase:${fase}s" viewBox="${retrato ? encuadre(p.cara, gorro, puesto(eq, 'cuello'), techo) : [x, techo, w, y + h - techo]}" ${retrato ? 'aria-hidden="true"' : `role="img" aria-label="${p.nombre}"`}>
      <g class="respira">${capa(p, eq, 'fondo')}${capa(p, eq, 'espalda')}<image href="personajes/${p.id}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>${p.ojos.map((o) => parpado(o, p.parpado)).join('')}${['cuello', 'ojos', 'cabeza', 'mano'].map((r) => capa(p, eq, r)).join('')}</g></svg>`;
  }

  Object.assign(UNO, { buscarPersonaje: buscar, limpiarApariencia, personajeLibre, retrato: (a) => dibujar(a, true), cuerpo: (a) => dibujar(a, false) });
})(window.UNO);
