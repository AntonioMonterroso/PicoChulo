PC.mandarReporte = d => {
  PC.db.enviados = (PC.db.enviados || []).filter(x => !(x.suc === d.suc && x.fecha === d.fecha));
  PC.db.enviados.push({ ...d, id: PC.id('r'), visto: false });
  PC.guardar();
  PC.refrescar();
  PC.aviso('Cierre mandado al administrador');
};

PC.reporteDe = (suc, fecha) => (PC.db.enviados || []).find(x => x.suc === suc && x.fecha === fecha);

PC.reporteHtml = d => {
  const s = PC.suc(d.suc);
  const dif = d.contado == null ? null : PC.r2(d.contado - d.esperado);
  const l = (n, v, cl) => `<div class="l ${cl || ''}"><span>${n}</span><span>${v}</span></div>`;
  return `<article class="reporte">
    <header class="rp-cab"><div><small>Cierre del día</small><b>${PC.esc(s.corto)}</b><span>${PC.fechaLarga(d.fecha)} · ${d.hora}${d.porNombre ? ' · ' + PC.esc(d.porNombre) : ''}</span></div>
      <div class="rp-quedo ${d.quedo < 0 ? 'falto' : ''}"><small>Quedó hoy</small><strong>${PC.q(d.quedo)}</strong></div></header>
    <div class="rp-secs">
      <section><h4>${PC.icono('dinero')}Entró</h4>
        ${l('Ventas · ' + PC.num(d.tickets) + ' tickets', PC.q(d.vendido), 'fuerte')}
        ${PC.FORMAS.map(f => l(f.nombre, PC.q(d.porForma[f.id] || 0), 'sub')).join('')}
        ${d.eventos ? l('Cobros de eventos', PC.q(d.eventos)) : ''}
      </section>
      <section><h4>${PC.icono('compras')}Salió</h4>
        ${l('Compras', '− ' + PC.q(d.compras))}
        ${l('Gastos', '− ' + PC.q(d.gastos))}
      </section>
      <section><h4>${PC.icono('caja')}Efectivo</h4>
        ${l('Debe haber', PC.q(d.esperado))}
        ${d.contado == null ? l('Se contó', 'Sin contar', 'tenue') : l('Se contó', PC.q(d.contado))}
        ${dif == null ? '' : l(Math.abs(dif) < 0.005 ? 'Cuadra' : dif < 0 ? 'Faltó' : 'Sobró', PC.q(Math.abs(dif)), Math.abs(dif) < 0.005 ? 'ok' : dif < 0 ? 'mal' : 'ok')}
      </section>
      <section><h4>${PC.icono('olla')}Carne y propinas</h4>
        ${l('Carne cocida', PC.lb(d.cocidas))}
        ${l('Carne vendida', PC.lb(d.vendidas))}
        ${d.pesado == null ? '' : l('Sobró', PC.lb(d.pesado))}
        ${l('Propinas', PC.q(d.propinas) + (d.repartidas ? ' · repartidas' : ' · sin repartir'))}
      </section>
    </div>
    ${d.anulados || d.abiertas || !d.cerrado ? `<ul class="rp-ojo">${!d.cerrado ? `<li>${PC.icono('alerta')}Todavía no se guardó el cierre</li>` : ''}${d.anulados ? `<li>${PC.icono('x')}${d.anulados} ${d.anulados === 1 ? 'ticket anulado' : 'tickets anulados'}</li>` : ''}${d.abiertas ? `<li>${PC.icono('reloj')}${d.abiertas} ${d.abiertas === 1 ? 'cuenta abierta' : 'cuentas abiertas'} por ${PC.q(d.abiertasQ)}</li>` : ''}</ul>` : ''}
  </article>`;
};

PC.ticketCierre = d => {
  const dif = d.contado == null ? null : PC.r2(d.contado - d.esperado);
  const l = (n, v, cl) => `<div class="l ${cl || ''}"><span>${n}</span><span>${v}</span></div>`;
  const t = n => `<div class="raya"></div><div class="tk-sec">${n}</div>`;
  return `${PC.ticketCabeza(d.suc)}
    <div class="raya"></div>
    <div class="centro grande">CIERRE DEL DÍA</div>
    <div class="centro">${PC.fechaCorta(d.fecha)} · ${d.hora}</div>
    ${d.porNombre ? `<div class="centro">Lo hizo: ${PC.esc(d.porNombre)}</div>` : ''}
    ${t('ENTRÓ')}
    ${l('Ventas (' + d.tickets + ' tickets)', PC.q(d.vendido))}
    ${PC.FORMAS.map(f => l(f.nombre, PC.q(d.porForma[f.id] || 0), 'tk-sub')).join('')}
    ${d.eventos ? l('Eventos', PC.q(d.eventos)) : ''}
    ${t('SALIÓ')}
    ${l('Compras', '- ' + PC.q(d.compras))}
    ${l('Gastos', '- ' + PC.q(d.gastos))}
    <div class="raya"></div>
    ${l('QUEDÓ HOY', PC.q(d.quedo), 'grande')}
    ${t('EFECTIVO')}
    ${l('Debe haber', PC.q(d.esperado))}
    ${l('Se contó', d.contado == null ? '________' : PC.q(d.contado))}
    ${dif == null ? '' : l(Math.abs(dif) < 0.005 ? 'Cuadra' : dif < 0 ? 'Faltó' : 'Sobró', PC.q(Math.abs(dif)))}
    ${t('CARNE')}
    ${l('Cocida', PC.lb(d.cocidas))}
    ${l('Vendida', PC.lb(d.vendidas))}
    ${l('Sobró', d.pesado == null ? '________' : PC.lb(d.pesado))}
    ${t('PROPINAS')}
    ${l(d.repartidas ? 'Repartidas' : 'Sin repartir', PC.q(d.propinas))}
    ${d.anulados ? l('Tickets anulados', d.anulados) : ''}
    <div class="raya"></div>
    <div class="tk-firma"><span>Entregó</span><span>Recibió</span></div>`;
};

PC.verReporte = d => {
  d.visto = true; PC.guardar();
  PC.ventana({
    titulo: 'Cierre de ' + PC.suc(d.suc).corto, ancho: 520, clase: 'ventana-reporte',
    cuerpo: PC.reporteHtml(d),
    botones: [
      { texto: 'Cerrar', clase: 'btn-sec' },
      { texto: 'Imprimir', icono: 'impresora', clase: 'btn-sec', accion: () => { PC.mostrarTicket('Cierre del día', PC.ticketCierre(d)); } }
    ]
  });
  if (PC.pintarBarra) PC.pintarBarra();
};
