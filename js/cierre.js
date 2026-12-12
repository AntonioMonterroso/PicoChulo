PC.vistas.cierre = cont => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const hoy = PC.hoy();
  const r = PC.resumenDia(suc, hoy);
  const cierre = PC.db.cierres.find(c => c.suc === suc && c.fecha === hoy);
  const abiertas = PC.db.cuentas.filter(c => c.suc === suc && c.items.length);
  const abiertasQ = abiertas.reduce((a, c) => a + PC.totalItems(c.items), 0);
  const hayCarne = PC.stock(suc, 'carnitas');
  const top = Object.values(r.porProducto).sort((a, b) => b.total - a.total).slice(0, 8);
  const maxTop = Math.max(1, ...top.map(t => t.total));
  const propPor = Object.entries(r.propinaPor).sort((a, b) => b[1] - a[1]);
  const st = { contado: cierre ? cierre.contado : '', pesado: cierre ? cierre.pesado : '' };

  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Cierre del día</h1><p>${PC.fechaLarga(hoy)} · ${PC.esc(s.nombre)} ${cierre ? '· <span class="etiqueta et-verde">' + PC.icono('check') + 'Cerrado a las ' + cierre.hora + '</span>' : ''}</p></div>
      <div class="acciones">
        <button class="btn btn-sec" id="ci-imp" title="Imprimir el resumen del día en la térmica">${PC.icono('impresora')}<span>Imprimir</span></button>
        ${(e => `<button class="btn ${e ? 'btn-sec' : 'btn-pri'}" id="ci-wa" title="Mandar el resumen del día al administrador: le llega al sistema y, si quiere, también por WhatsApp">${PC.icono(e ? 'check' : 'enviar')}<span>${e ? 'Mandado a las ' + e.hora : 'Mandar al administrador'}</span></button>`)((PC.db.enviados || []).filter(x => x.suc === suc && x.fecha === hoy).pop())}
      </div>
    </div>
    ${abiertas.length ? `<div class="diferencia neutro" style="margin-bottom:18px">${PC.icono('alerta')}<span>Hay ${abiertas.length} ${abiertas.length === 1 ? 'cuenta abierta' : 'cuentas abiertas'} por ${PC.q(abiertasQ)} que todavía no entran al cierre. <a href="#/caja" style="color:inherit">Ver mesas</a></span></div>` : ''}
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('dinero')}Vendido hoy</small><strong data-c="${r.vendido}">${PC.q(0)}</strong><span>${r.tickets} tickets · promedio ${PC.q(r.tickets ? r.vendido / r.tickets : 0)}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('cuaderno')}Lo que quedó hoy</small><strong data-c="${r.quedo}" style="color:${r.quedo >= 0 ? 'var(--verde)' : 'var(--rojo)'}">${PC.q(0)}</strong><span>${r.eventosCobrado ? 'Ventas y eventos, menos compras y gastos' : 'Vendido menos compras y gastos'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('compras')}Salió hoy</small><strong data-c="${r.comprasTotal + r.gastosTotal}">${PC.q(0)}</strong><span>Compras ${PC.q(r.comprasTotal)} · gastos ${PC.q(r.gastosTotal)}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('propina')}Propinas</small><strong data-c="${r.propinas}">${PC.q(0)}</strong><span>Van aparte de la venta</span></div>
    </div>
    <div class="cierre-grid">
      <div class="pila">
        <div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('cuaderno')}Las cuentas del día</span></div><div class="tarjeta-cuerpo">
          <div class="cuenta-lineas">
            <div class="l mas"><span>Ventas<span class="sub">${r.tickets} tickets${r.descuentos ? ' · descuentos ' + PC.q(r.descuentos) : ''}${r.envios ? ' · incluye envíos ' + PC.q(r.envios) : ''}</span></span><span>${PC.q(r.vendido)}</span></div>
            ${r.eventosCobrado ? `<div class="l mas"><span>Cobros de eventos<span class="sub">${r.eventosPagos.map(p => PC.esc(p.tipo.toLowerCase() + ' de ' + p.ev.cliente)).join(', ')}</span></span><span>${PC.q(r.eventosCobrado)}</span></div>` : ''}
            <div class="l menos"><span>Compras de carne e insumos<span class="sub">${r.compras.length} compras</span></span><span>− ${PC.q(r.comprasTotal)}</span></div>
            <div class="l menos"><span>Gastos<span class="sub">${r.gastos.map(g => PC.esc(g.desc || g.cat)).join(', ') || 'ninguno'}</span></span><span>− ${PC.q(r.gastosTotal)}</span></div>
            <div class="l total"><span>Lo que quedó hoy</span><span>${PC.q(r.quedo)}</span></div>
          </div>
          <p class="nota-suave" style="margin-top:10px">Según las recetas, lo vendido costó ${PC.q(r.costoVendido)}. La ganancia real del día es ${PC.q(r.gananciaRecetas)}: lo que se compró y no se vendió sigue en el inventario.</p>
        </div></div>
        <div class="tarjeta"><div class="tarjeta-cab"><h3>Cómo pagaron</h3></div><div class="tarjeta-cuerpo"><div class="cuenta-lineas">
          ${PC.FORMAS.map(f => `<div class="l"><span>${PC.icono(f.icono)} ${f.nombre}</span><span>${PC.q(r.porForma[f.id] || 0)}</span></div>`).join('')}
        </div></div></div>
        <div class="tarjeta"><div class="tarjeta-cab"><h3>Lo más vendido hoy</h3></div><div class="tarjeta-cuerpo" style="display:grid;gap:10px">
          ${top.length ? top.map(t => `<div><div style="display:flex;justify-content:space-between;gap:10px;font-size:14px"><span><b>${PC.num(t.cant)}</b> ${PC.esc(t.nombre)}</span><span class="mono">${PC.q(t.total)}</span></div><div class="barra-prog" style="height:8px;margin-top:4px"><i style="width:${(t.total / maxTop) * 100}%"></i></div></div>`).join('') : '<p class="vacio">Sin ventas todavía</p>'}
        </div></div>
      </div>
      <div class="pila">
        <div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('dinero')}Efectivo en caja</span></div><div class="tarjeta-cuerpo" style="display:grid;gap:14px">
          <div class="cuenta-lineas">
            <div class="l"><span>Fondo con que abrió</span><span>${PC.q(r.fondo)}</span></div>
            <div class="l mas"><span>Ventas en efectivo${Object.keys(r.efMeseros).length ? `<span class="sub">incluye lo que cobraron en mesa: ${Object.entries(r.efMeseros).map(([id, q]) => PC.esc((PC.persona(id) || {}).nombre || '') + ' ' + PC.q(q)).join(', ')}</span>` : ''}</span><span>${PC.q(r.porForma.efectivo)}</span></div>
            <div class="l mas"><span>Propinas en efectivo</span><span>${PC.q(r.propinaForma.efectivo)}</span></div>
            ${r.eventosForma.efectivo ? `<div class="l mas"><span>Eventos cobrados en efectivo</span><span>${PC.q(r.eventosForma.efectivo)}</span></div>` : ''}
            <div class="l menos"><span>Compras pagadas de la caja</span><span>− ${PC.q(r.comprasCaja)}</span></div>
            <div class="l menos"><span>Gastos pagados de la caja<span class="sub">${r.sueldos ? 'incluye sueldos ' + PC.q(r.gastos.filter(g => g.pago && g.pagoDe === 'caja').reduce((a, g) => a + g.monto, 0)) : ''}</span></span><span>− ${PC.q(r.gastosCaja)}</span></div>
            <div class="l menos"><span>Propinas entregadas al personal</span><span>− ${PC.q(r.propinasEntregadas)}</span></div>
            <div class="l total"><span>Debe haber</span><span>${PC.q(r.efectivoEsperado)}</span></div>
          </div>
          <label class="campo"><span>¿Cuánto efectivo contó?</span><input class="entrada" id="ci-contado" type="number" inputmode="decimal" min="0" step="0.5" value="${st.contado}" placeholder="Cuente billetes y monedas"></label>
          <div id="ci-dif-q"></div>
        </div></div>
        <div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('olla')}La carne</span></div><div class="tarjeta-cuerpo" style="display:grid;gap:14px">
          <div class="cuenta-lineas">
            <div class="l"><span>Salió cocida hoy</span><span>${PC.lb(r.librasCocidas)}</span></div>
            <div class="l menos"><span>Se vendió</span><span>${PC.lb(r.librasVendidas)}</span></div>
            <div class="l total"><span>Debe quedar</span><span>${PC.lb(Math.max(0, hayCarne))}</span></div>
          </div>
          <label class="campo"><span>¿Cuánto pesó lo que sobró? (lb)</span><input class="entrada" id="ci-pesado" type="number" inputmode="decimal" min="0" step="0.1" value="${st.pesado}" placeholder="Pese la carne que quedó"></label>
          <div id="ci-dif-lb"></div>
        </div></div>
        <div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('propina')}Propinas</span>${r.reparto ? `<span class="etiqueta et-verde">${PC.icono('check')}Entregadas a las ${r.reparto.hora}</span>` : ''}</div><div class="tarjeta-cuerpo">
          <div class="cuenta-lineas">
            ${r.reparto ? r.reparto.filas.map(f => `<div class="l"><span>${PC.esc((PC.persona(f.id) || { nombre: '' }).nombre)}</span><span>${PC.q(f.monto)}</span></div>`).join('') : propPor.length ? propPor.map(([id, q]) => `<div class="l"><span>${PC.esc((PC.persona(id) || { nombre: 'Sin asignar' }).nombre)}<span class="sub">las juntó</span></span><span>${PC.q(q)}</span></div>`).join('') : '<div class="l"><span>Sin propinas hoy</span><span>Q 0.00</span></div>'}
            <div class="l total"><span>Total de propinas</span><span>${PC.q(r.propinas)}</span></div>
          </div>
          ${r.reparto && Math.abs(r.reparto.total - r.propinas) > 0.004 ? `<div class="diferencia neutro" style="margin-top:10px">${PC.icono('alerta')}<span>Entraron propinas después de repartir. Vuelva a repartir.</span></div>` : ''}
          ${!r.reparto && r.propinas > 0 ? `<a class="btn btn-sec btn-ancho" style="margin-top:12px" href="#/personal" id="ci-repartir" title="Ir a repartir las propinas entre los del turno">${PC.icono('propina')}<span>Repartir propinas</span></a>` : ''}
        </div></div>
        <button class="btn btn-pri btn-grande btn-ancho" id="ci-cerrar" title="Guardar el cierre de hoy (se puede volver a cerrar si algo cambia)">${PC.icono('candado')}<span>${cierre ? 'Volver a cerrar el día' : 'Cerrar el día'}</span></button>
      </div>
    </div>
    <section class="seccion">
      <div class="tarjeta">
        <div class="tarjeta-cab"><h3>Ventas de hoy (${r.ventas.length + r.anuladas.length})</h3><div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="ci-buscar" placeholder="Buscar ticket, mesa o producto" aria-label="Buscar venta"></label></div></div>
        <div class="tarjeta-cuerpo"><table class="tabla responsiva">
          <thead><tr><th>Ticket</th><th>Hora</th><th>Dónde</th><th>Productos</th><th>Pago</th><th class="der">Total</th><th class="acc"></th></tr></thead>
          <tbody>${PC.delDia('ventas', suc, hoy).slice().sort((a, b) => b.folio - a.folio).map(v => `<tr class="${v.anulada ? 'anulada' : ''}" data-buscar="${PC.esc((v.folio + ' ' + PC.destinoTexto(v) + ' ' + v.items.map(i => i.nombre).join(' ')).toLowerCase())}">
            <td><b>${String(v.folio).padStart(5, '0')}</b>${v.anulada ? ' <span class="etiqueta et-rojo">Anulado</span>' : ''}</td>
            <td data-l="Hora">${v.hora}</td>
            <td data-l="Dónde">${PC.esc(PC.destinoTexto(v))}</td>
            <td data-l="Productos" style="max-width:320px">${v.items.map(i => i.cant + ' ' + PC.esc(i.nombre)).join(', ')}</td>
            <td data-l="Pago">${PC.formaNombre(v.forma)}</td>
            <td class="der"><b>${PC.q(v.total)}</b></td>
            <td class="acc"><button class="btn-icono" data-ver="${v.id}" title="Ver y volver a imprimir el ticket" aria-label="Ver ticket">${PC.icono('ojo')}</button>${v.anulada ? '' : `<button class="btn-icono" data-anular="${v.id}" title="Anular esta venta (pide PIN del administrador)" aria-label="Anular">${PC.icono('x')}</button>`}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
    </section>`;

  PC.$$('[data-c]', cont).forEach(el => PC.contar(el, Number(el.dataset.c)));
  const difQ = () => {
    const el = PC.$('#ci-dif-q');
    if (st.contado === '' || st.contado == null) { el.innerHTML = ''; return; }
    const d = Number(st.contado) - r.efectivoEsperado;
    el.innerHTML = Math.abs(d) < 0.5 ? `<div class="diferencia ok">${PC.icono('check')}<span>La caja cuadra</span></div>` : `<div class="diferencia mal">${PC.icono('alerta')}<span>${d > 0 ? 'Sobran ' : 'Faltan '}${PC.q(Math.abs(d))}</span></div>`;
  };
  const difLb = () => {
    const el = PC.$('#ci-dif-lb');
    if (st.pesado === '' || st.pesado == null) { el.innerHTML = ''; return; }
    const d = Number(st.pesado) - hayCarne;
    const q = Math.abs(d) * PC.precioLibra();
    el.innerHTML = Math.abs(d) < 0.25 ? `<div class="diferencia ok">${PC.icono('check')}<span>La carne cuadra</span></div>` : `<div class="diferencia mal">${PC.icono('alerta')}<span>${d > 0 ? 'Sobran ' : 'Faltan '}${PC.lb(Math.abs(d))}: ${d > 0 ? 'se sirvió de menos' : 'son ' + PC.q(q) + ' a precio de venta'}</span></div>`;
  };
  PC.$('#ci-contado').oninput = e => { st.contado = e.target.value; difQ(); };
  PC.$('#ci-pesado').oninput = e => { st.pesado = e.target.value; difLb(); };
  difQ(); difLb();

  PC.$('#ci-buscar').oninput = e => {
    const t = e.target.value.trim().toLowerCase();
    PC.$$('tr[data-buscar]', cont).forEach(tr => tr.classList.toggle('oculto', !!t && !tr.dataset.buscar.includes(t)));
  };
  PC.$$('[data-ver]', cont).forEach(b => b.onclick = () => {
    const v = PC.db.ventas.find(x => x.id === b.dataset.ver);
    PC.mostrarTicket('Ticket No. ' + String(v.folio).padStart(5, '0'), PC.ticketVenta(v));
  });
  PC.$$('[data-anular]', cont).forEach(b => b.onclick = async () => {
    const v = PC.db.ventas.find(x => x.id === b.dataset.anular);
    const u = await PC.pedirPin({ titulo: 'Anular ticket ' + String(v.folio).padStart(5, '0'), texto: 'Anular una venta necesita el PIN del administrador.', rol: 'dueno' });
    if (!u) return;
    PC.ventana({
      titulo: 'Motivo de la anulación', ancho: 440,
      cuerpo: `<p class="texto-ventana">Ticket ${String(v.folio).padStart(5, '0')} por <b>${PC.q(v.total)}</b>. Lo vendido regresa al inventario.</p>
        <label class="campo"><span>Motivo</span><select class="entrada" id="an-m"><option>Se cobró dos veces</option><option>El cliente devolvió el pedido</option><option>Error al marcar</option><option>Otro</option></select></label>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Anular venta', clase: 'btn-peligro', accion: w => {
        v.anulada = true; v.motivo = PC.$('#an-m', w).value; v.anuloPor = u.id; v.horaAnulada = PC.ahora();
        PC.aplicarVenta(v, 1);
        PC.refrescar(); PC.aviso('Ticket ' + String(v.folio).padStart(5, '0') + ' anulado');
      } }]
    });
  });

  const texto = () => {
    const l = [
      `*El Pico Chulo · ${s.corto}*`,
      `Cierre del ${PC.fechaLarga(hoy)}`,
      '',
      `Vendido: ${PC.q(r.vendido)} (${r.tickets} tickets)`,
      `  Efectivo ${PC.q(r.porForma.efectivo)} · Transferencia ${PC.q(r.porForma.transferencia)} · Tarjeta ${PC.q(r.porForma.tarjeta)}`,
      ...(r.eventosCobrado ? [`Eventos cobrados: ${PC.q(r.eventosCobrado)}`] : []),
      `Compras: − ${PC.q(r.comprasTotal)}`,
      `Gastos: − ${PC.q(r.gastosTotal)}`,
      `*Quedó hoy: ${PC.q(r.quedo)}*`,
      '',
      `Efectivo: debe haber ${PC.q(r.efectivoEsperado)}${st.contado !== '' ? ', se contó ' + PC.q(st.contado) : ''}`,
      `Carne: salió ${PC.lb(r.librasCocidas)}, se vendió ${PC.lb(r.librasVendidas)}${st.pesado !== '' ? ', sobró ' + PC.lb(st.pesado) : ''}`,
      `Propinas: ${PC.q(r.propinas)}${r.reparto ? ' (repartidas)' : ' (sin repartir)'}`
    ];
    if (r.anuladas.length) l.push(`Anulados: ${r.anuladas.length}`);
    return l.join('\n');
  };
  const rep = PC.$('#ci-repartir');
  if (rep) rep.onclick = () => { PC.estado.sub.personal = 'propinas'; };
  const foto = () => ({ suc, fecha: hoy, hora: PC.ahora(), por: PC.usuario().id, porNombre: PC.usuario().nombre, vendido: r.vendido, tickets: r.tickets, porForma: { ...r.porForma }, eventos: r.eventosCobrado, compras: r.comprasTotal, gastos: r.gastosTotal, quedo: r.quedo, esperado: r.efectivoEsperado, contado: st.contado === '' ? null : Number(st.contado), pesado: st.pesado === '' ? null : Number(st.pesado), cocidas: r.librasCocidas, vendidas: r.librasVendidas, propinas: r.propinas, repartidas: !!r.reparto, anulados: r.anuladas.length, abiertas: abiertas.length, abiertasQ, cerrado: !!cierre });
  PC.$('#ci-wa').onclick = () => {
    const d = foto();
    PC.ventana({
      titulo: 'Mandar el cierre al administrador', ancho: 520, clase: 'ventana-reporte',
      cuerpo: `<p class="texto-ventana">Le llega al sistema del administrador al momento. WhatsApp es opcional.</p>${PC.reporteHtml(d)}`,
      botones: [
        { texto: 'Cancelar', clase: 'btn-sec' },
        { texto: 'También por WhatsApp', icono: 'whatsapp', clase: 'btn-sec', titulo: 'Mandarlo al sistema y abrir WhatsApp con el resumen', accion: () => { PC.mandarReporte(d); PC.whatsapp(texto()); } },
        { texto: 'Mandar', icono: 'enviar', clase: 'btn-pri', titulo: 'Le llega al administrador en el sistema', accion: () => PC.mandarReporte(d) }
      ]
    });
  };
  PC.$('#ci-imp').onclick = () => PC.mostrarTicket('Cierre del día', PC.ticketCierre(foto()));
  PC.$('#ci-cerrar').onclick = () => {
    const datos = { suc, fecha: hoy, hora: PC.ahora(), usuario: PC.usuario().id, vendido: r.vendido, compras: r.comprasTotal, gastos: r.gastosTotal, quedo: r.quedo, esperado: r.efectivoEsperado, contado: st.contado, pesado: st.pesado, librasSistema: hayCarne, propinas: r.propinas, propinasEntregadas: r.propinasEntregadas, eventos: r.eventosCobrado };
    PC.db.cierres = PC.db.cierres.filter(c => !(c.suc === suc && c.fecha === hoy));
    PC.db.cierres.push(datos);
    PC.refrescar();
    PC.aviso('Día cerrado · quedó ' + PC.q(r.quedo));
  };
};
