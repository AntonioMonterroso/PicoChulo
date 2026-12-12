PC.ticketCabeza = suc => {
  const s = PC.suc(suc);
  return `<img src="img/logo-320.png" alt="">
    <div class="centro grande">EL PICO CHULO</div>
    <div class="centro">Carnitas estilo Michoacán</div>
    <div class="centro">${PC.esc(s.nombre)}</div>
    <div class="centro">${PC.esc(s.dir)}</div>`;
};

PC.lineasItems = items => items.map(it => {
  const p = PC.producto(it.pid);
  const det = p && p.libre ? ` (${PC.num(it.libras, 2)} lb)` : '';
  return `<div class="l"><span>${PC.cantTxt(it.cant)} ${PC.esc(it.nombre)}${det}</span><span>${PC.q(it.precio * it.cant)}</span></div>${it.nota ? `<div class="nota">· ${PC.esc(it.nota)}</div>` : ''}`;
}).join('');

PC.destinoTexto = c => c.tipo === 'mesa' ? 'Mesa ' + c.mesa : c.tipo === 'llevar' ? (c.entrega === 'domicilio' ? 'A domicilio' : 'Para llevar') + (c.nombre ? ' · ' + c.nombre : '') : 'Mostrador';

PC.ticketVenta = v => {
  const forma = PC.formaNombre(v.forma);
  const at = PC.persona(v.atendio);
  return `${PC.ticketCabeza(v.suc)}
    <div class="raya"></div>
    <div class="l"><span>Ticket</span><span>No. ${String(v.folio).padStart(5, '0')}</span></div>
    <div class="l"><span>${PC.fechaCorta(v.fecha)}</span><span>${v.hora}</span></div>
    <div class="l"><span>${PC.esc(PC.destinoTexto(v))}</span><span>${at ? 'Atendió ' + PC.esc(at.nombre) : ''}</span></div>
    ${v.persona ? `<div class="centro">Cuenta separada · ${PC.esc(v.persona)}</div>` : ''}
    ${v.anulada ? '<div class="centro grande">*** ANULADO ***</div>' : ''}
    <div class="raya"></div>
    ${v.entrega === 'domicilio' && v.dir ? `<div>Entregar en: ${PC.esc(v.dir)}</div><div class="raya"></div>` : ''}
    ${PC.lineasItems(v.items)}
    <div class="raya"></div>
    <div class="l"><span>Subtotal</span><span>${PC.q(v.subtotal)}</span></div>
    ${v.descuento ? `<div class="l"><span>Descuento</span><span>− ${PC.q(v.descuento)}</span></div>` : ''}
    ${v.propina ? `<div class="l"><span>Propina</span><span>${PC.q(v.propina)}</span></div>` : ''}
    <div class="l grande"><span>TOTAL</span><span>${PC.q(v.total)}</span></div>
    ${v.pagos && v.pagos.length > 1 ? `${v.partes ? `<div>Pagado en ${v.partes} partes iguales</div>` : ''}${v.pagos.map(x => `<div class="l"><span>${PC.esc(PC.formaNombre(x.forma))}</span><span>${PC.q(x.monto)}</span></div>${x.forma === 'efectivo' && x.recibido > x.monto + 0.004 ? `<div class="l"><span>· recibió ${PC.q(x.recibido)}</span><span>vuelto ${PC.q(x.recibido - x.monto)}</span></div>` : ''}`).join('')}` : `<div class="l"><span>Pagó con ${forma.toLowerCase()}</span><span>${v.forma === 'efectivo' && v.recibido ? PC.q(v.recibido) : ''}</span></div>
    ${v.forma === 'efectivo' && v.recibido > v.total ? `<div class="l"><span>Vuelto</span><span>${PC.q(v.recibido - v.total)}</span></div>` : ''}`}
    ${v.boleta ? `<div class="l"><span>Boleta</span><span>${PC.esc(v.boleta)}</span></div>` : ''}
    <div class="raya"></div>
    <div class="centro">¡Gracias por su visita!</div>
    <div class="centro">Comprobante sin valor fiscal</div>`;
};

PC.ticketComanda = (c, items) => `
  <div class="centro grande">COMANDA</div>
  <div class="centro">${PC.esc(PC.suc(c.suc).corto)} · ${PC.ahora()}</div>
  <div class="raya"></div>
  <h4>${PC.esc(PC.destinoTexto(c))}</h4>
  ${c.tipo === 'llevar' ? `<div class="grande">${PC.esc(PC.textoEntrega(c).toUpperCase())}</div>` : ''}
  ${c.entrega === 'domicilio' && c.dir ? `<div>${PC.esc(c.dir)}</div>` : ''}
  ${c.tel ? `<div>Tel. ${PC.esc(c.tel)}</div>` : ''}
  <div class="raya"></div>
  ${items.filter(it => !it.envio).map(it => {
    const p = PC.producto(it.pid);
    return `<div class="comanda-item">${it.cant} × ${PC.esc(it.nombre)}${p && p.libre ? ' ' + PC.num(it.libras, 2) + ' lb' : ''}</div>${it.nota ? `<div class="nota">→ ${PC.esc(it.nota)}</div>` : ''}`;
  }).join('')}
  <div class="raya"></div>`;

PC.ticketPrecuenta = c => {
  const t = PC.totalItems(c.items);
  const prop = Math.round(t * (PC.db.ajustes.propinaSugerida / 100) * 100) / 100;
  return `${PC.ticketCabeza(c.suc)}
    <div class="raya"></div>
    <div class="centro grande">CUENTA</div>
    <div class="l"><span>${PC.esc(PC.destinoTexto(c))}</span><span>${PC.ahora()}</span></div>
    <div class="raya"></div>
    ${PC.lineasItems(c.items)}
    <div class="raya"></div>
    <div class="l grande"><span>TOTAL</span><span>${PC.q(t)}</span></div>
    <div class="l"><span>Propina sugerida ${PC.db.ajustes.propinaSugerida} %</span><span>${PC.q(prop)}</span></div>
    <div class="l"><span>Total con propina</span><span>${PC.q(t + prop)}</span></div>
    <div class="raya"></div>
    <div class="centro">La propina es voluntaria</div>`;
};

PC.mostrarTicket = (titulo, html, extra) => {
  const ancho = PC.db.ajustes.ancho;
  PC.ventana({
    titulo, ancho: 460,
    cuerpo: `<div class="chips" style="justify-content:center">
        <button class="chip ${ancho === 80 ? 'activo' : ''}" data-ancho="80" title="Papel térmico de 80 mm">80 mm</button>
        <button class="chip ${ancho === 58 ? 'activo' : ''}" data-ancho="58" title="Papel térmico de 58 mm">58 mm</button>
      </div>
      <div class="papel ${ancho === 58 ? 'p58' : ''}" id="papel-vista">${html}</div>
      <p class="nota-suave" style="text-align:center">Así sale en la impresora térmica. En la demo se imprime desde el navegador.</p>`,
    botones: [
      ...(extra || []),
      { texto: 'Cerrar', clase: 'btn-sec' },
      { texto: 'Imprimir', icono: 'impresora', clase: 'btn-pri', titulo: 'Mandar a la impresora (Ctrl+P)', accion: () => { PC.imprimir(html); return false; } }
    ],
    alAbrir: v => PC.$$('[data-ancho]', v).forEach(b => b.onclick = () => {
      PC.db.ajustes.ancho = Number(b.dataset.ancho); PC.guardar();
      PC.$$('[data-ancho]', v).forEach(x => x.classList.toggle('activo', x === b));
      PC.$('#papel-vista', v).classList.toggle('p58', PC.db.ajustes.ancho === 58);
    })
  });
};

PC.imprimir = html => {
  const ancho = PC.db.ajustes.ancho;
  let st = PC.$('#estilo-papel');
  if (!st) { st = document.createElement('style'); st.id = 'estilo-papel'; document.head.appendChild(st); }
  st.textContent = `@page { size: ${ancho}mm auto; margin: 2mm; }`;
  const caja = PC.$('#impresion');
  caja.innerHTML = `<div class="papel ${ancho === 58 ? 'p58' : ''}">${html}</div>`;
  setTimeout(() => window.print(), 80);
};
