/* accesorios.js — Los accesorios, dibujados por código a la medida de cada personaje.
   Cada uno: { id, nombre, ranura, rareza, dibujo(idPersonaje), icono, techo(idPersonaje) }
   Los identificadores internos son fijos para que el mismo dibujo dé siempre el mismo HTML. */
(function (UNO) {
  'use strict';

  /* Lentes Pi a la medida de cada personaje. Coordenadas en píxeles de la ilustración original.
     g: grosor de la montura · cristales: [x, y, medio ancho, medio alto, giro] · lejos: cristal que tapa el hocico
     puente y patillas: trazos · pi: [x, y, escala, giro] */
  const LENTES_PI = {
    'mono-carablanca': { g: .7, cristales: [[236, 319, 43, 53, 0], [357, 321, 54, 56, 2]], patillas: ['M415 311 470 322', 'M189 314 182 318'], pi: [292, 306, .46, 2] },
    'perezoso': { g: .63, cristales: [[421, 299, 50, 43, 0], [578, 297, 38, 41, 0]], puente: 'M475 290Q506 270 537 288', patillas: ['M367 291 312 280', 'M620 291 630 292'], pi: [508, 280, .52, 0] },
    'rana-ojos-rojos': { g: .76, cristales: [[159, 333, 38, 59, 6], [390, 346, 68, 68, 0]], puente: 'M202 338Q258 318 317 340', patillas: ['M463 334 512 356'], pi: [258, 334, .85, 0] },
    'guatusa': { g: .74, lejos: [[155, 251, 37, 54, 6]], recorte: 'M60 150H204L198 205 187 238 168 266 134 291 60 310Z', cristales: [[340, 270, 65, 65, 0]], puente: 'M196 236Q236 218 270 256', patillas: ['M410 260 452 264'], pi: [234, 236, .66, 8] },
    'manati': { g: .57, cristales: [[190, 243, 21, 37, 8], [364, 249, 43, 43, 0]], puente: 'M214 238Q266 206 318 243', patillas: ['M411 244 466 258'], pi: [266, 222, .62, 0] },
    'lapa-roja': { g: .63, cristales: [[519, 233, 46, 49, 0]], puente: 'M569 224Q580 208 598 214', patillas: ['M469 226 414 214'], pi: [452, 221, .52, 8] },
    'quetzal': { g: .59, cristales: [[515, 247, 43, 45, 0]], puente: 'M562 240Q574 230 588 246', patillas: ['M468 240 412 230'], pi: [452, 236, .5, 6] },
    'tucan-pico-iris': { g: .52, cristales: [[439, 302, 37, 40, 0]], puente: 'M398 296Q390 284 376 290', patillas: ['M480 296 530 290'], pi: [496, 293, .5, -6] },
    'tiburon-martillo': { g: .52, cristales: [[61, 386, 11, 25, 0], [428, 361, 33, 35, 0]], puente: 'M391 355Q235 356 75 378', patillas: ['M465 354 506 356'], pi: [235, 361, .72, -3] },
  };
  /* Collar ε, corbata ∫, sombrero e y gorra Σ, a la medida de cada personaje (píxeles de la ilustración original).
     cuello: trazo que rodea el cuello · cuelga: [x, y, escala, giro] de la medalla o el nudo
     sombrero y gorra: [x, y, escala, giro]; mira: -1 si la visera apunta a la izquierda, 1 a la derecha */
  const MEDIDAS = {
    'mono-carablanca': { cuello: 'M262 476C290 556 410 556 466 446', cuelga: [345, 530, .95, -20], sombrero: [335, 196, 1.12, -2], gorra: [335, 214, 1.4, -2], mira: -1 },
    'tucan-pico-iris': { cuello: 'M296 440C320 500 450 520 523 446', cuelga: [395, 492, 1.05, 4], sombrero: [460, 236, .72, 14], gorra: [448, 237, .86, 20], mira: -1 },
    'lapa-roja': { cuello: 'M384 388C420 460 560 470 618 402', cuelga: [505, 446, 1.05, -4], sombrero: [530, 170, .98, 2], gorra: [530, 168, 1.12, -5], mira: 1 },
    'quetzal': { cuello: 'M400 340C430 410 570 430 648 356', cuelga: [522, 402, 1.05, -4], sombrero: [516, 172, .95, 2], gorra: [512, 178, 1.1, -5], mira: 1 },
    'guatusa': { cuello: 'M246 474C290 530 440 490 486 384', cuelga: [330, 500, .9, -24], sombrero: [336, 172, .88, 4], gorra: [332, 184, .92, 4], mira: -1 },
    'manati': { cuello: 'M470 146C540 270 450 440 296 476', cuelga: [352, 462, .85, -20], sombrero: [318, 146, .95, -5], gorra: [318, 158, 1.2, -4], mira: -1 },
    'rana-ojos-rojos': { cuello: 'M243 520C290 566 420 560 474 474', cuelga: [335, 545, .85, -22], sombrero: [276, 306, .98, 1], gorra: [298, 312, 1.04, 1], mira: -1 },
    'tiburon-martillo': { cuello: 'M530 292C585 420 530 560 430 596', cuelga: [470, 578, .8, -10], sombrero: [250, 340, .8, -5], gorra: [250, 346, .95, -5], mira: -1 },
    'perezoso': { cuello: 'M322 428C350 530 510 550 566 452', cuelga: [448, 514, 1.2, 0], sombrero: [474, 178, 1.12, 3], gorra: [474, 194, 1.42, 3], mira: 1 },
  };
  /* Medidas finas del cuello: la banda va pegada bajo la barbilla. Sirven para la corbata y para el collar */
  const CUELLO = {
    'mono-carablanca': { cuello: 'M240 458Q340 548 474 432', cuelga: [345, 510, 1, -11] },
    'manati': { cuello: 'M446 142C520 230 478 400 282 464', cuelga: [381, 415, .84, -36] },
    'perezoso': { cuello: 'M340 404Q445 530 556 440', cuelga: [450, 478, 1.12, -4] },
    'rana-ojos-rojos': { cuello: 'M244 541Q350 594 466 508', cuelga: [348, 561, .8, -23] },
  };
  /* Partes del cuerpo que quedan por delante de la prenda, y el contorno que hay que repasar */
  const OREJAS = ['M195 100 262 108Q284 116 291 138L301 159 226 181Z', 'M374 168Q398 136 416 125 446 112 468 138 484 170 474 214 458 244 424 246L410 234Q396 196 374 168Z'];
  const OJOS_RANA = ['M90 250 195 266Q222 272 233 296 232 336 204 372L90 420Z', 'M321 345A72 79 0 0 1 465 345 72 79 0 0 1 321 345Z'];
  const DELANTE = {
    'guatusa': { sombrero: [OREJAS[1]], gorra: [OREJAS[1]], borde: 'M375 169Q389 186 396 201' },
    'rana-ojos-rojos': { sombrero: OJOS_RANA, gorra: OJOS_RANA, borde: 'M219 277Q232 285 233 298 232 326 214 352M358 281Q322 300 321 345 322 356 326 366', cuello: ['M200 500 238 518 250 542 257 562 200 620Z', 'M472 420 447 494 458 510 449 523 440 546 540 580 540 420Z'] },
    'mono-carablanca': { cuello: ['M150 100H540V416L464 438Q430 464 392 473 340 485 300 480L262 474 215 450 150 440Z'] },
    'manati': { cuello: ['M200 430 262 442 277 460 289 478 200 520Z'] },
    'perezoso': { cuello: ['M300 370 376 370 366 408 384 416 368 428 380 440 350 456 300 456Z', 'M546 380H620V540L560 502 547 456Z', 'M250 606 335 614 405 636 432 668 446 712 440 760 250 760Z'] },
  };
  const N = '#14100e', ORO = '#ffb62e', SOMBRA = '#d9780f', LUZ = '#ffe9a3';

  const PI = 'M-37-14C-34-27-26-31-14-31H38M-13-31C-13-2-17 14-29 30M16-31C14-2 13 16 19 24 25 31 34 27 37 17';
  /** Escala las coordenadas y no el trazo, para que la montura tenga siempre el mismo grosor. */
  const mide = (d, sx, sy) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, (n) => ' ' + (n * (i++ % 2 ? sy : sx)).toFixed(1)); };
  const cristal = ([x, y, w, h, giro], g, k) => {
    const p = (d) => mide(d, w / 73, h / 67), marco = p('M-64-48C-44-74 44-74 64-48 80-22 77 24 59 49 40 73-40 73-59 49-77 24-80-22-64-48Z');
    return `<g transform="translate(${x} ${y}) rotate(${giro})" stroke-linejoin="round" stroke-linecap="round"><clipPath id="${k}"><path d="${marco}"/></clipPath>
      <path d="${marco}" fill="#7fdcff" fill-opacity=".18"/><g clip-path="url(#${k})"><path d="${p('M-72 0L-20-74 4-74-72 34ZM-72 46L14-74 24-74-72 60Z')}" fill="#fff" opacity=".45"/></g>
      <g fill="none"><path d="${marco}" stroke="${N}" stroke-width="${25 * g}"/><path d="${marco}" stroke="${ORO}" stroke-width="${13 * g}"/>
      <path d="${p('M70 14C60 54 36 70 0 70-32 70-58 58-68 24')}" stroke="${SOMBRA}" stroke-width="${6 * g}"/><path d="${p('M-58-55C-40-69-14-70 12-69')}" stroke="${LUZ}" stroke-width="${4 * g}"/></g></g>`;
  };
  const barra = (d, g) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${N}" stroke-width="${25 * g}"/><path d="${d}" stroke="${ORO}" stroke-width="${13 * g}"/><path d="${d}" stroke="${LUZ}" stroke-width="${3.5 * g}" transform="translate(0 ${-3 * g})"/></g>`;
  const lentes = (id) => {
    const l = LENTES_PI[id], k = 'acc-lentes-' + id, [x, y, s, giro] = l.pi;
    return (l.lejos ? `<clipPath id="${k}"><path d="${l.recorte}"/></clipPath><g clip-path="url(#${k})">${l.lejos.map((c, i) => cristal(c, l.g, k + 'l' + i)).join('')}</g>` : '')
      + [...l.patillas, ...(l.puente ? [l.puente] : [])].map((d) => barra(d, l.g)).join('') + l.cristales.map((c, i) => cristal(c, l.g, k + i)).join('')
      + `<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${giro}) scale(${s})"><path d="${PI}" stroke="${N}" stroke-width="29"/><path d="${PI}" stroke="${ORO}" stroke-width="14"/><path d="M-31-22C-28-29-22-33-14-33H36" stroke="${LUZ}" stroke-width="4"/></g>`;
  };

  const GLIFO = {
    epsilon: 'M20-20C8-32-18-30-18-14-18-3-6 0 4 0-10 0-22 5-22 17-22 32 8 34 22 20',
    integral: 'M20-46C16-60 0-58-3-40L-9 40C-12 58-28 60-32 46',
    e: 'M-18 4C8 4 24-6 21-20 18-34-6-34-16-16-28 8-16 30 3 30 15 30 23 24 28 16',
    sigma: 'M24-20V-30H-24L4 0-24 30H24V20',
  };
  const glifo = (g, x, y, s, { color = ORO, luz = '', grueso = 11, borde = 22, giro = 0 } = {}) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">${borde ? `<path d="${GLIFO[g]}" stroke="${N}" stroke-width="${borde}"/>` : ''}<path d="${GLIFO[g]}" stroke="${color}" stroke-width="${grueso}"/>${luz ? `<path d="${GLIFO[g]}" stroke="${luz}" stroke-width="3" transform="translate(-1.500 -2)"/>` : ''}</g>`;
  const en = ([x, y, s, giro], g) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})" stroke-linejoin="round" stroke-linecap="round">${g}</g>`;

  const medalla = `<path d="M-13 8 0-4 13 8" fill="none" stroke="${N}" stroke-width="14"/><path d="M-13 8 0-4 13 8" fill="none" stroke="${ORO}" stroke-width="6"/>
    <circle cy="46" r="42" fill="${ORO}" stroke="${N}" stroke-width="7"/><path d="M36 58A38 38 0 0 1-32 66 46 46 0 0 0 36 58Z" fill="${SOMBRA}"/><circle cy="46" r="29" fill="#1f8f86" stroke="${N}" stroke-width="5"/><path d="M-32 28A38 38 0 0 1-8 10" fill="none" stroke="${LUZ}" stroke-width="5"/>${glifo('epsilon', 0, 46, .72, { color: '#fff4dc', borde: 0, grueso: 12 })}`;
  function collar(m) {
    const cadena = m.cuello, g = m.cuelga[2];
    return `<g fill="none" stroke-linecap="round"><path d="${cadena}" stroke="${N}" stroke-width="${17 * g}"/><path d="${cadena}" stroke="${SOMBRA}" stroke-width="${8 * g}"/><path d="${cadena}" stroke="${ORO}" stroke-width="${11 * g}" stroke-dasharray="${.1 * g} ${15 * g}"/><path d="${cadena}" stroke="${LUZ}" stroke-width="${4 * g}" stroke-dasharray="${.1 * g} ${15 * g}" transform="translate(${-1.5 * g} ${-2 * g})"/></g>` + en([m.cuelga[0], m.cuelga[1], m.cuelga[2], m.cuelga[3] / 3], medalla);
  }
  const HOJA = 'M-15 22-34 132 0 168 34 132 15 22Z';
  const nudoYHoja = `<path d="${HOJA}" fill="#3a7bea" stroke="${N}" stroke-width="7"/><path d="M15 22 34 132 0 168-3 160 20 126 7 22Z" fill="#1f4fae"/><path d="M-12 40-22 116" stroke="#a9cbff" stroke-width="5" fill="none"/>${glifo('integral', 4, 96, .66, { borde: 23, grueso: 12, luz: LUZ })}
    <path d="M-21-13H21L14 24H-14Z" fill="#3a7bea" stroke="${N}" stroke-width="7"/><path d="M8-9H18L12 21H3Z" fill="#1f4fae"/><path d="M-13-6-10 10" stroke="#a9cbff" stroke-width="4"/>`;
  function corbata(m) {
    const g = m.cuelga[2];
    return `<g fill="none" stroke-linecap="round"><path d="${m.cuello}" stroke="${N}" stroke-width="${24 * g}"/><path d="${m.cuello}" stroke="#1f4fae" stroke-width="${13 * g}"/><path d="${m.cuello}" stroke="#3a7bea" stroke-width="${7 * g}" transform="translate(0 ${-2.5 * g})"/></g>` + en(m.cuelga, nudoYHoja);
  }
  const copa = `<path d="M-122-2C-126-20-80-24-72-22H72C80-24 126-20 122-2 112 24 50 32 0 32S-112 24-122-2Z" fill="#6a3fb0" stroke="${N}" stroke-width="8"/><path d="M118 0C108 20 50 28 0 28S-108 20-118 0C-80 14-40 17 0 17S80 14 118 0Z" fill="#472683"/>
    <path d="M-70 4C-68-50-76-90-84-140-50-154 50-154 84-140 76-90 68-50 70 4 40 18-40 18-70 4Z" fill="#6a3fb0" stroke="${N}" stroke-width="8"/><path d="M80-137C72-90 64-50 66 2 56 7 44 10 34 11 40-50 44-90 48-145Z" fill="#472683"/><path d="M-72-128C-66-94-62-70-61-44" fill="none" stroke="#a987e6" stroke-width="7"/>
    <path d="M-68-24C-40-12 40-12 68-24L70 4C40 18-40 18-70 4Z" fill="${ORO}" stroke="${N}" stroke-width="7"/><path d="M36-17 67-22 67 2 36 10Z" fill="${SOMBRA}"/>${glifo('e', -4, -80, 1.05, { luz: LUZ, borde: 25, grueso: 13 })}`;
  const sombrero = (m) => en(m.sombrero, copa);
  const gorraDibujo = (mira) => `<g transform="scale(${-mira} 1)"><path d="M-98 4C-102-72-60-108 0-108S102-72 98 4C60 24-60 24-98 4Z" fill="#2f86e0" stroke="${N}" stroke-width="7"/>
    <path d="M40-100C84-84 100-50 94 4 84 9 70 12 56 14 66-30 62-70 40-100Z" fill="#1d62b5"/><path d="M-94 2C-98-66-66-100-22-104 24-96 36-40 32 16-10 20-60 18-94 2Z" fill="#fff4dc" stroke="${N}" stroke-width="5"/>
    <path d="M-98 0C-60 16 10 22 44 14 42 40-50 54-138 38-160 32-146 8-98 0Z" fill="#ff9a3d" stroke="${N}" stroke-width="7"/><path d="M40 20C36 38-50 50-134 35-120 34-60 40 40 20Z" fill="#d9660f"/><path d="M-120 18C-108 12-98 9-88 9" fill="none" stroke="${LUZ}" stroke-width="5"/><ellipse cy="-109" rx="13" ry="7" fill="#ff9a3d" stroke="${N}" stroke-width="6"/></g>${glifo('sigma', 32 * mira, -48, .92, { color: '#1d62b5', borde: 0, grueso: 13 })}`;
  const gorra = (m) => en(m.gorra, gorraDibujo(m.mira));

  const dibujos = { collar, corbata, sombrero, gorra };
  const vestir = (que, id) => {
    const m = (que === 'corbata' || que === 'collar') && CUELLO[id] ? CUELLO[id] : MEDIDAS[id], d = DELANTE[id], huecos = d && (d[que] || (que === 'collar' || que === 'corbata' ? d.cuello : null)), k = 'acc-' + que + '-' + id;
    if (!huecos) return dibujos[que](m);
    return `<mask id="${k}" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1600" height="1600"><path d="M-200-200H1400V1400H-200Z" fill="#fff"/><path d="${huecos.join('')}" fill="#000"/></mask><g mask="url(#${k})">${dibujos[que](m)}</g>` + (d.borde && d[que] ? `<path d="${d.borde}" fill="none" stroke="#16240f" stroke-width="6" stroke-linecap="round"/>` : '');
  };

  const icono = (caja, g) => `<svg viewBox="${caja}" aria-hidden="true">${g}</svg>`;
  const frente = barra('M30 -28 14 -38M370 -28 386 -38', .8) + cristal([112, 0, 73, 67, 0], 1, 'acc-ic0') + cristal([288, 0, 73, 67, 0], 1, 'acc-ic1') + `<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(201 -10) scale(.72)"><path d="${PI}" stroke="${N}" stroke-width="29"/><path d="${PI}" stroke="${ORO}" stroke-width="14"/></g>`;
  UNO.CATALOGO.accesorios.push(
    { id: 'lentes-pi', nombre: 'Lentes Pi', ranura: 'ojos', rareza: 'especial', dibujo: lentes, icono: icono('-5 -205 410 410', frente) },
    { id: 'collar-epsilon', nombre: 'Collar Épsilon', ranura: 'cuello', rareza: 'común', dibujo: (id) => vestir('collar', id), icono: icono('-130 -145 260 260', collar({ cuello: 'M-95-110C-90-10-40 5 0 5S90-10 95-110', cuelga: [0, 6, 1, 0] })) },
    { id: 'corbata-integral', nombre: 'Corbata Integral', ranura: 'cuello', rareza: 'común', dibujo: (id) => vestir('corbata', id), icono: icono('-130 -70 260 260', corbata({ cuello: 'M-75-45C-50-15-20 0 0 0S50-15 75-45', cuelga: [0, 5, 1, 0] })) },
    { id: 'gorra-sigma', nombre: 'Gorra Sigma', ranura: 'cabeza', rareza: 'especial', dibujo: (id) => vestir('gorra', id), icono: icono('-170 -170 290 290', gorraDibujo(-1)), techo: (id) => MEDIDAS[id].gorra[1] - 124 * MEDIDAS[id].gorra[2] },
    { id: 'sombrero-e', nombre: 'Sombrero e', ranura: 'cabeza', rareza: 'épica', dibujo: (id) => vestir('sombrero', id), icono: icono('-140 -200 280 280', copa), techo: (id) => MEDIDAS[id].sombrero[1] - 162 * MEDIDAS[id].sombrero[2] },
  );
})(window.UNO);
