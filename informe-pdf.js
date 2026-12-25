/* informe-pdf.js — Informe del docente en PDF: los errores de cada estudiante, qué carta quiso poner y cuál puso.
   El PDF se escribe aquí mismo, sin bibliotecas: hoja carta, medidas en puntos y fuentes estándar. */
(function (UNO) {
  'use strict';

  const ANCHO = 612, ALTO = 792, MARGEN = 48, FIN = ALTO - 54;
  const FUENTES = { F: ['Helvetica', '400 {}px Helvetica, Arial, sans-serif'], B: ['Helvetica-Bold', '700 {}px Helvetica, Arial, sans-serif'], T: ['Times-Roman', '400 {}px "Times New Roman", Times, serif'], I: ['Times-Italic', 'italic 400 {}px "Times New Roman", Times, serif'] };
  const TINTA = '#122b38', GRIS = '#4d6570', COLOR = { rojo: '#e5484d', azul: '#2f86e0', verde: '#21a270', amarillo: '#f5b82e' };
  // Columnas: [título, x, ancho]
  const COLUMNAS = [['Carta en la mesa', MARGEN + 26, 150], ['Quiso poner', MARGEN + 186, 160], ['Puso', MARGEN + 356, 160]];

  /** Texto a los códigos WinAnsi del PDF. Lo que esa tabla no tiene (emojis, por ejemplo) sale como "?". */
  const OTROS = { '−': 0x96, '–': 0x96, '—': 0x97, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '…': 0x85 };
  const codigos = (t) => [...String(t).normalize('NFC')].map((c) => { const n = c.codePointAt(0); return OTROS[c] || ((n >= 32 && n < 127) || (n >= 160 && n < 256) ? n : 63); });
  const cadena = (t) => '(' + codigos(t).map((n) => (n === 40 || n === 41 || n === 92 ? '\\' : '') + String.fromCharCode(n)).join('') + ')';
  const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');

  const lienzo = document.createElement('canvas').getContext('2d');
  function ancho(t, fuente, tam) { lienzo.font = FUENTES[fuente][1].replace('{}', '100'); return (lienzo.measureText(t).width * tam) / 100; }

  class Pdf {
    constructor() { this.paginas = []; this.nueva(); }
    nueva() { this.paginas.push([]); this.y = MARGEN; }
    get hoja() { return this.paginas[this.paginas.length - 1]; }
    texto(t, x, y, { fuente = 'F', tam = 11, color = TINTA } = {}) {
      this.hoja.push(`BT /${fuente} ${tam} Tf ${rgb(color)} rg ${x.toFixed(2)} ${(ALTO - y).toFixed(2)} Td ${cadena(t)} Tj ET`);
      return x + ancho(t, fuente, tam);
    }
    /** Expresión algebraica: variables en cursiva y lo demás recto. */
    mates(t, x, y, tam) {
      t.split(/([a-z]+)/).filter(Boolean).forEach((p) => { x = this.texto(p, x, y, { fuente: /[a-z]/.test(p) ? 'I' : 'T', tam }); });
      return x;
    }
    caja(x, y, w, h, color) { this.hoja.push(`${rgb(color)} rg ${x.toFixed(2)} ${(ALTO - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`); }
    /** Parte un texto en líneas que quepan en el ancho dado. */
    lineas(t, max, fuente, tam) {
      const r = [''];
      t.split(' ').forEach((p) => { const junto = r[r.length - 1] ? r[r.length - 1] + ' ' + p : p; if (ancho(junto, fuente, tam) <= max || !r[r.length - 1]) r[r.length - 1] = junto; else r.push(p); });
      return r;
    }
    bytes(titulo) {
      const nombres = Object.keys(FUENTES), n = this.paginas.length, base = 4 + nombres.length, objetos = [];
      objetos.push('<< /Type /Catalog /Pages 2 0 R /Lang (es-CR) >>');
      objetos.push(`<< /Type /Pages /Count ${n} /Kids [${this.paginas.map((_, i) => `${base + i * 2} 0 R`).join(' ')}] >>`);
      objetos.push(`<< /Title ${cadena(titulo)} /Creator (UNO Algebraico) >>`);
      nombres.forEach((k) => objetos.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${FUENTES[k][0]} /Encoding /WinAnsiEncoding >>`));
      this.paginas.forEach((p, i) => {
        const c = p.join('\n');
        objetos.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Resources << /Font << ${nombres.map((k, f) => `/${k} ${4 + f} 0 R`).join(' ')} >> >> /Contents ${base + i * 2 + 1} 0 R >>`);
        objetos.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
      });
      let s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
      const lugar = objetos.map((o, i) => { const d = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return d; });
      const xref = s.length;
      s += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${lugar.map((d) => String(d).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      return Uint8Array.from(s, (c) => c.charCodeAt(0));
    }
  }

  /** Dibuja una carta en una celda: barra de su color, expresión y nombre del color debajo. */
  function celda(d, c, x, y, notaColor) {
    d.caja(x, y, 4, 26, COLOR[c.color] || GRIS);
    if (c.n) d.mates(c.nombre, x + 11, y + 11, 13); else d.texto({ mas2: '+2', mas4: '+4', comodin: 'Comodín', reversa: 'Reversa', bloqueo: 'Bloqueo' }[c.tipo], x + 11, y + 11, { fuente: 'B', tam: 11 });
    d.texto(notaColor || c.color || '', x + 11, y + 23, { tam: 9, color: GRIS });
  }
  /** Lo que pasó después del error, cuando no fue tirar una carta. */
  const SIN_CARTA = { robo: 'Ninguna: robó una carta', tiempo: 'Ninguna: se acabó el tiempo', ausente: 'Se desconectó: jugó el sistema', fin: 'Ninguna: terminó la partida' };

  /** datos: { codigo, fecha, parcial, informe } → Uint8Array con el PDF. */
  function informePDF({ codigo, fecha, parcial, informe }) {
    const d = new Pdf(), con = informe.filas.filter((f) => f.errores.length), sin = informe.filas.filter((f) => !f.errores.length);
    const cuando = fecha.toLocaleDateString('es-CR', { day: 'numeric', month: 'long', year: 'numeric' });
    d.texto('Informe de errores por estudiante', MARGEN, d.y + 14, { fuente: 'B', tam: 20 });
    d.texto(`UNO Algebraico · Sala ${codigo} · ${cuando}${parcial ? ' · Partida en curso' : ''}`, MARGEN, d.y + 34, { color: GRIS });
    d.texto(`${informe.filas.length} ${informe.filas.length === 1 ? 'estudiante' : 'estudiantes'} · ${informe.errores} ${informe.errores === 1 ? 'error' : 'errores'} en total${informe.soloBots ? ' · Datos de alumnos simulados' : ''}`, MARGEN, d.y + 50, { color: GRIS });
    d.y += 72;

    con.forEach((f) => {
      const cabeza = (sigue) => {
        d.caja(MARGEN, d.y, ANCHO - MARGEN * 2, 24, '#dfe9ec');
        const x = d.texto(f.nombre + (sigue ? ' (continúa)' : ''), MARGEN + 10, d.y + 16.5, { fuente: 'B', tam: 13 });
        d.texto(`${f.errores.length} ${f.errores.length === 1 ? 'error' : 'errores'}`, x + 12, d.y + 16.5, { color: GRIS });
        COLUMNAS.forEach(([t, cx]) => d.texto(t, cx, d.y + 39, { fuente: 'B', tam: 9.5, color: GRIS }));
        d.y += 48;
      };
      if (d.y + 48 + 38 > FIN) d.nueva();
      cabeza();
      f.errores.forEach((e, i) => {
        if (d.y + 34 > FIN) { d.nueva(); cabeza(true); } else if (i) d.caja(MARGEN, d.y - 4, ANCHO - MARGEN * 2, 0.5, '#c5d2d6');
        d.texto(String(i + 1), MARGEN + 8, d.y + 11, { tam: 10, color: GRIS });
        const p = e.despues || { como: 'fin' };
        // Si había un comodín, el color que mandaba no es el de la carta.
        celda(d, e.sobre, COLUMNAS[0][1], d.y, e.color !== e.sobre.color ? `color elegido: ${e.color}` : '');
        celda(d, e.carta, COLUMNAS[1][1], d.y);
        if (p.carta) celda(d, p.carta, COLUMNAS[2][1], d.y, (p.carta.color ? p.carta.color : `eligió ${p.color}`) + (p.robo ? ' (la robó)' : ''));
        else d.lineas(SIN_CARTA[p.como], COLUMNAS[2][2], 'F', 10.5).forEach((l, k) => d.texto(l, COLUMNAS[2][1], d.y + 11 + k * 13, { tam: 10.5 }));
        d.y += 36;
      });
      d.y += 12;
    });

    if (sin.length) {
      const l = d.lineas(sin.map((f) => f.nombre).join(', '), ANCHO - MARGEN * 2, 'F', 11);
      if (d.y + 20 + Math.min(l.length, 3) * 15 > FIN) d.nueva();
      d.texto('Sin errores', MARGEN, d.y + 12, { fuente: 'B', tam: 13 });
      d.y += 20;
      l.forEach((t) => { if (d.y + 15 > FIN) d.nueva(); d.texto(t, MARGEN, d.y + 10); d.y += 15; });
    }
    d.paginas.forEach((p, i) => { const t = `Página ${i + 1} de ${d.paginas.length}`; p.push(`BT /F 9 Tf ${rgb(GRIS)} rg ${(ANCHO - MARGEN - ancho(t, 'F', 9)).toFixed(2)} 30 Td ${cadena(t)} Tj ET`); });
    return d.bytes('Informe de errores por estudiante');
  }

  UNO.informePDF = informePDF;
})(window.UNO);
