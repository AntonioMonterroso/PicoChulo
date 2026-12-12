PC.BANCOS_GT = ['Banrural', 'Banco Industrial', 'BAM', 'G&T Continental', 'Banco de Antigua', 'Bantrab', 'Promerica', 'BAC Credomatic', 'Ficohsa', 'Inmobiliario', 'Banco Azteca'];
PC.bancos = () => {
  if (!PC.db.ajustes.bancos) PC.db.ajustes.bancos = [
    { id: 'b1', banco: 'Banrural', tipo: 'Monetaria', num: '4521', nombre: 'Carnitas El Pico Chulo' },
    { id: 'b2', banco: 'Banco Industrial', tipo: 'Ahorro', num: '8810', nombre: '' },
    { id: 'b3', banco: 'BAM', tipo: 'Monetaria', num: '0193', nombre: '' }
  ];
  return PC.db.ajustes.bancos;
};
PC.bancoTxt = b => b.banco + ' · ' + b.tipo.toLowerCase() + ' •' + b.num;
PC.leerPagoDe = p => {
  const [base, ref] = String(p || '').split('#');
  const [tipo, id] = base.split(':');
  return { tipo, banco: id ? PC.bancos().find(b => b.id === id) : null, ref: ref || '' };
};
PC.pagoTxt = p => {
  const x = PC.leerPagoDe(p);
  if (x.tipo === 'caja') return PC.esDueno() ? 'Caja' : 'De la caja';
  if (x.banco) return x.banco.banco + ' •' + x.banco.num;
  return x.tipo === 'banco' || PC.esDueno() ? 'Bancos' : 'El administrador';
};
PC.pagoLargo = p => {
  const x = PC.leerPagoDe(p);
  if (x.tipo === 'caja') return 'Pagado de la caja';
  if (x.banco) return 'Pagado por ' + PC.bancoTxt(x.banco) + (x.ref ? ' · No. ' + x.ref : '');
  return 'Pagado por el administrador';
};
PC.compraRapida = ({ suc, items, titulo, alGuardar }) => {
  const filas = items.map(x => ({ i: PC.insumo(x.ins), cant: x.cant || '', precio: PC.insumo(x.ins).costo }));
  const { v } = PC.ventana({
    titulo: titulo || 'Anotar la compra', ancho: 560, clase: 'ventana-compra-rap',
    cuerpo: `<p class="texto-ventana">Queda en Compras y suma a lo que hay en ${PC.esc(PC.suc(suc).corto)}.</p>
      <div class="cr-filas">${filas.map((f, k) => `<div class="cr-fila">
        <span class="cr-nom"><b>${PC.esc(f.i.nombre)}</b><small>Hay ${PC.num(Math.max(0, PC.stock(suc, f.i.id)))}${PC.uni(f.i)}</small></span>
        <label class="sf-campo"><span>Compré</span><span class="sf-caja con-uni"><input type="number" inputmode="decimal" min="0" step="0.5" data-crc="${k}" value="${f.cant}" placeholder="0"><i>${PC.esc(f.i.unidad === 'unidad' ? 'u.' : f.i.unidad)}</i></span></label>
        <label class="sf-campo"><span>Precio por ${PC.esc(f.i.unidad)}</span><span class="sf-caja con-q"><i>Q</i><input type="number" inputmode="decimal" min="0" step="0.05" data-crp="${k}" value="${Number(f.precio).toFixed(2)}"></span></label>
        <span class="cr-tot" data-crt="${k}"></span>
      </div>`).join('')}</div>
      <div class="resumen-cobro"><div class="l total"><span>Total</span><span id="cr-total"></span></div></div>
      ${PC.campoPago('cr-pago', 'caja')}`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar compra', icono: 'check', clase: 'btn-pri', accion: w => {
        const hechas = filas.filter(f => Number(f.cant) > 0);
        if (!hechas.length) { PC.aviso('Escriba cuánto compró', 'error'); return false; }
        const pago = PC.valorPago(w, 'cr-pago');
        hechas.forEach(f => {
          const c = { id: PC.id('c'), suc, fecha: PC.hoy(), hora: PC.ahora(), quien: PC.usuario().id, insumo: f.i.id, cant: Number(f.cant), costoU: Number(f.precio), total: Math.round(f.cant * f.precio * 100) / 100, pagoDe: pago };
          PC.db.compras.push(c); PC.aplicarCompra(c);
        });
        PC.guardar();
        PC.aviso('Compra guardada · ' + PC.q(hechas.reduce((a, f) => a + f.cant * f.precio, 0)));
        if (alGuardar) alGuardar();
        else PC.refrescar();
      } }
    ]
  });
  const tot = () => {
    filas.forEach((f, k) => { PC.$(`[data-crt="${k}"]`, v).textContent = PC.q((Number(f.cant) || 0) * (Number(f.precio) || 0)); });
    PC.$('#cr-total', v).textContent = PC.q(filas.reduce((a, f) => a + (Number(f.cant) || 0) * (Number(f.precio) || 0), 0));
  };
  PC.$$('[data-crc]', v).forEach(x => x.oninput = () => { filas[x.dataset.crc].cant = x.value; tot(); });
  PC.$$('[data-crp]', v).forEach(x => x.oninput = () => { filas[x.dataset.crp].precio = x.value; tot(); });
  tot();
  setTimeout(() => { const c = PC.$('[data-crc="0"]', v); if (c) c.focus(); }, 60);
};

PC.campoPago = (id, valor, deCaja, etiqueta) => {
  const d = PC.esDueno();
  const bs = d ? PC.bancos() : [];
  const x = PC.leerPagoDe(valor || (deCaja === false ? (d && bs.length ? 'banco:' + bs[0].id : 'dueno') : 'caja'));
  const sel = x.tipo === 'caja' ? 'caja' : x.banco ? 'banco:' + x.banco.id : d && bs.length ? 'banco:' + bs[0].id : 'dueno';
  const ops = d
    ? [['caja', 'Caja (baja el efectivo de hoy)'], ...bs.map(b => ['banco:' + b.id, PC.bancoTxt(b)]), ...(bs.length ? [] : [['dueno', 'El administrador']])]
    : [['caja', 'De la caja (baja el efectivo de hoy)'], ['dueno', 'El administrador']];
  return `<label class="campo"><span>${etiqueta || (d ? '¿Con qué pagó?' : '¿Quién pagó?')}</span><select class="entrada" id="${id}" data-pago>${ops.map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${PC.esc(t)}</option>`).join('')}</select></label>
    <label class="campo ${sel.startsWith('banco:') ? '' : 'oculto'}" id="${id}-refc"><span>No. de transferencia o cheque (opcional)</span><input class="entrada" id="${id}-ref" maxlength="20" inputmode="numeric" value="${PC.esc(x.ref)}" placeholder="Ej.: 88231"></label>`;
};
PC.valorPago = (v, id) => {
  const s = PC.$('#' + id, v).value;
  const r = s.startsWith('banco:') ? (PC.$('#' + id + '-ref', v).value || '').trim().replace(/#/g, '') : '';
  return s + (r ? '#' + r : '');
};
document.addEventListener('change', e => {
  if (!e.target.matches || !e.target.matches('select[data-pago]')) return;
  const c = document.getElementById(e.target.id + '-refc');
  if (c) c.classList.toggle('oculto', !e.target.value.startsWith('banco:'));
});

PC.vistas.compras = cont => {
  if (!PC.esDueno()) return PC.comprasCaja(cont);
  const suc = PC.sucActual();
  if (!PC.estado.comprasFecha || PC.estado.comprasFecha > PC.hoy()) PC.estado.comprasFecha = PC.hoy();
  const hoy = PC.estado.comprasFecha;
  const esHoy = hoy === PC.hoy();
  const sub = PC.estado.sub.compras || 'compras';
  const compras = PC.delDia('compras', suc, hoy).map((x, k) => [x, k]).sort((a, b) => b[0].hora.localeCompare(a[0].hora) || b[1] - a[1]).map(x => x[0]);
  const gastos = PC.delDia('gastos', suc, hoy).map((x, k) => [x, k]).sort((a, b) => b[0].hora.localeCompare(a[0].hora) || b[1] - a[1]).map(x => x[0]);
  const tc = compras.reduce((a, c) => a + c.total, 0);
  const tg = gastos.reduce((a, g) => a + g.monto, 0);
  const deCaja = compras.filter(c => c.pagoDe === 'caja').reduce((a, c) => a + c.total, 0) + gastos.filter(g => g.pagoDe === 'caja').reduce((a, g) => a + g.monto, 0);
  const carne = compras.filter(c => c.insumo === 'carne').reduce((a, c) => a + c.total, 0);
  const manteca = compras.filter(c => c.insumo === 'manteca').reduce((a, c) => a + c.total, 0);
  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Compras y gastos</h1><p>${PC.esc(PC.suc(suc).corto)}</p></div>
      <div class="acciones">
        <button class="btn btn-sec" id="cp-reporte" title="Reporte de compras y gastos para Excel o PDF">${PC.icono('descargar')}<span>Reporte</span></button>
        <button class="btn btn-pri" id="lo-de-siempre" title="Cargar la lista de compra diaria con las cantidades y precios de costumbre">${PC.icono('repetir')}<span>Costos diarios</span></button>
        <button class="btn btn-sec" id="nueva-compra" title="Agregar una compra de insumos">${PC.icono('mas')}<span>Compra</span></button>
        <button class="btn btn-sec" id="nuevo-gasto" title="Agregar un gasto (flete, luz, sueldos…)">${PC.icono('mas')}<span>Gasto</span></button>
      </div>
    </div>
    <div class="cg-dia">
      <button class="btn-icono cg-flecha" id="cg-ant" title="Ver el día anterior" aria-label="Día anterior">${PC.icono('atras')}</button>
      <button type="button" class="cg-fecha" id="cg-fecha" aria-haspopup="dialog" aria-expanded="false" title="Elegir otro día">${PC.icono('calendario')}<span><b>${esHoy ? 'Hoy' : PC.diaRelativo(hoy) || PC.fechaLarga(hoy).split(' ')[0]}</b><small>${PC.fechaLarga(hoy)}</small></span>${PC.icono('abajo')}</button>
      <button class="btn-icono cg-flecha" id="cg-sig" title="Ver el día siguiente" aria-label="Día siguiente" ${esHoy ? 'disabled' : ''}>${PC.icono('flecha')}</button>
      ${esHoy ? '' : `<button class="chip" id="cg-hoy" title="Volver a hoy">${PC.icono('calendario')}<span>Volver a hoy</span></button><span class="cg-nota">Lo nuevo que anote queda con fecha de hoy</span>`}
    </div>
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('compras')}${esHoy ? 'Salió hoy en total' : 'Salió ese día'}</small><strong data-c="${tc + tg}">${PC.q(0)}</strong><span>${PC.q(deCaja)} salió de la caja</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('olla')}Carne y manteca</small><strong data-c="${carne + manteca}">${PC.q(0)}</strong><span class="cif-lineas"><span><i>Carne</i><b>${PC.q(carne)}</b></span><span><i>Manteca</i><b>${PC.q(manteca)}</b></span></span></div>
      <div class="tarjeta cifra"><small>${PC.icono('compras')}Compras de insumos</small><strong data-c="${tc}">${PC.q(0)}</strong><span>${compras.length} ${compras.length === 1 ? 'compra' : 'compras'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('dinero')}${esHoy ? 'Gastos del día' : 'Gastos de ese día'}</small><strong data-c="${tg}">${PC.q(0)}</strong><span>${gastos.length} ${gastos.length === 1 ? 'gasto' : 'gastos'}</span></div>
    </div>
    <div class="pestanas" role="tablist">
      <button class="${sub === 'compras' ? 'activo' : ''}" role="tab" aria-selected="${sub === 'compras'}" data-sub="compras" title="Lo que se compró hoy para cocinar y servir">${PC.icono('compras')}<span>Insumos</span></button>
      <button class="${sub === 'gastos' ? 'activo' : ''}" role="tab" aria-selected="${sub === 'gastos'}" data-sub="gastos" title="Flete, luz, sueldos y lo demás del negocio">${PC.icono('dinero')}<span>Otros gastos</span></button>
      <button class="${sub === 'semana' ? 'activo' : ''}" role="tab" aria-selected="${sub === 'semana'}" data-sub="semana" title="Lo que salió cada día en las últimas dos semanas">${PC.icono('grafica')}<span><span class="m-largo">Últimos 14 días</span><span class="m-corto">14 días</span></span></button>
    </div>
    <div id="sub"></div>`;
  PC.$$('[data-c]', cont).forEach(el => PC.contar(el, Number(el.dataset.c)));
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => PC.irSub('compras', b.dataset.sub));
  PC.$('#lo-de-siempre').onclick = PC.loDeSiempre;
  PC.$('#nueva-compra').onclick = () => PC.formCompra();
  PC.$('#nuevo-gasto').onclick = () => PC.formGasto();
  PC.$('#cp-reporte').onclick = () => PC.reporteCompras(esHoy ? {} : { per: 'elegir', desde: hoy, hasta: hoy });
  const ir = f => { PC.estado.comprasFecha = f > PC.hoy() ? PC.hoy() : f; PC.pintarVista(); };
  PC.$('#cg-ant').onclick = () => ir(PC.sumarDias(hoy, -1));
  PC.$('#cg-sig').onclick = () => ir(PC.sumarDias(hoy, 1));
  PC.$('#cg-fecha').onclick = e => PC.calendario({ ancla: e.currentTarget, valor: hoy, max: PC.hoy(), alElegir: f => { if (f) ir(f); } });
  const ch = PC.$('#cg-hoy');
  if (ch) ch.onclick = () => ir(PC.hoy());
  const caja = PC.$('#sub');
  if (sub === 'compras') PC.listaCompras(caja, compras);
  else if (sub === 'gastos') PC.listaGastos(caja, gastos);
  else PC.semanaCompras(caja, suc);
};

PC.comprasCaja = cont => {
  const suc = PC.sucActual();
  const yo = PC.usuario().id;
  const mias = [
    ...PC.delDia('compras', suc, PC.hoy()).filter(c => c.quien === yo).map(c => { const i = PC.insumo(c.insumo); return { t: 'c', x: c, hora: c.hora, ico: PC.ICO_GRUPO[i.grupo] || 'compras', nombre: PC.esc(i.nombre), detalle: `${PC.num(c.cant)} ${PC.esc(i.unidad === 'unidad' ? 'u.' : i.unidad)} · ${c.hora}${c.proveedor ? ' · ' + PC.esc(c.proveedor) : ''}`, total: c.total, pago: c.pagoDe }; }),
    ...PC.delDia('gastos', suc, PC.hoy()).filter(g => g.quien === yo).map(g => ({ t: 'g', x: g, hora: g.hora, ico: PC.ICO_GASTO[g.cat] || 'dinero', nombre: PC.esc(g.desc || g.cat), detalle: `${PC.esc(g.cat)} · ${g.hora}${g.foto ? ' · con recibo' : ''}`, total: g.monto, pago: g.pagoDe, fijo: g.pago || g.adelanto }))
  ].sort((a, b) => b.hora.localeCompare(a.hora));
  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Compras y gastos</h1><p>${PC.fechaLarga(PC.hoy())} · ${PC.esc(PC.suc(suc).corto)}</p></div>
      <div class="acciones">
        <button class="btn btn-pri" id="lo-de-siempre" title="Cargar la lista de compra diaria con las cantidades y precios de costumbre">${PC.icono('repetir')}<span>Costos diarios</span></button>
        <button class="btn btn-sec" id="nueva-compra" title="Anotar una compra de insumos">${PC.icono('mas')}<span>Compra</span></button>
        <button class="btn btn-sec" id="nuevo-gasto" title="Anotar un gasto (flete, gas, hielo…)">${PC.icono('mas')}<span>Gasto</span></button>
      </div>
    </div>
    <p class="lista-que">Lo que usted anotó hoy</p>
    ${mias.length ? `<ul class="recibos siempre">${mias.map(m => PC.recibo({ ico: m.ico, nombre: m.nombre, detalle: m.detalle, total: m.total, pago: m.pago, boton: m.fijo ? '<span></span>' : `<button class="btn-icono" data-ed${m.t}="${m.x.id}" title="Corregir" aria-label="Corregir">${PC.icono('lapiz')}</button>` })).join('')}</ul>`
      : `<div class="tarjeta"><div class="tarjeta-cuerpo"><div class="vacio">${PC.icono('compras')}<div>Todavía no ha anotado nada hoy.</div></div></div></div>`}`;
  PC.$('#lo-de-siempre', cont).onclick = PC.loDeSiempre;
  PC.$('#nueva-compra', cont).onclick = () => PC.formCompra();
  PC.$('#nuevo-gasto', cont).onclick = () => PC.formGasto();
  PC.$$('[data-edc]', cont).forEach(b => b.onclick = () => PC.formCompra(PC.db.compras.find(c => c.id === b.dataset.edc)));
  PC.$$('[data-edg]', cont).forEach(b => b.onclick = () => PC.formGasto(PC.db.gastos.find(g => g.id === b.dataset.edg)));
};

PC.ICO_GRUPO = { cazo: 'olla', producido: 'olla', mesa: 'taco', bebidas: 'vaso', llevar: 'bolsa' };
PC.ICO_GASTO = { Sueldos: 'usuario', 'Adelantos y préstamos': 'usuario', IGSS: 'usuario', Eventos: 'regalo', Luz: 'sol', Agua: 'vaso', Alquiler: 'sucursal', Internet: 'wifi', Transporte: 'moto', Mantenimiento: 'ajustes', Limpieza: 'repetir', Varios: 'dinero' };
PC.recibo = ({ ico, nombre, detalle, total, pago, boton }) => `<li class="recibo">
    <span class="rc-ico">${PC.icono(ico)}</span>
    <span class="rc-txt"><b>${nombre}</b><small>${detalle}</small></span>
    <span class="rc-monto"><b>${PC.q(total)}</b><span class="etiqueta ${pago === 'caja' ? 'et-naranja' : 'et-gris'}">${PC.pagoTxt(pago)}</span></span>
    ${boton}
  </li>`;

PC.listaCompras = (caja, compras) => {
  caja.innerHTML = `<p class="lista-que">Lo que se usa para cocinar y servir</p><div class="tarjeta"><div class="tarjeta-cuerpo">
    ${compras.length ? `<table class="tabla responsiva">
      <thead><tr><th>Hora</th><th>Insumo</th><th class="der">Cantidad</th><th class="der">Precio</th><th class="der">Total</th><th>Pagó</th><th class="acc"></th></tr></thead>
      <tbody>${compras.map(c => {
        const i = PC.insumo(c.insumo);
        return `<tr>
          <td data-l="Hora">${c.hora}</td>
          <td><b>${PC.esc(i.nombre)}</b>${c.proveedor ? '<br><small style="color:var(--texto-2)">' + PC.esc(c.proveedor) + '</small>' : ''}</td>
          <td class="der" data-l="Cantidad">${PC.num(c.cant)} ${i.unidad}</td>
          <td class="der" data-l="Precio">${PC.q(c.costoU)}</td>
          <td class="der"><b>${PC.q(c.total)}</b></td>
          <td data-l="Pagó"><span class="etiqueta ${c.pagoDe === 'caja' ? 'et-naranja' : 'et-gris'}">${PC.pagoTxt(c.pagoDe)}</span></td>
          <td class="acc"><button class="btn-icono" data-ed="${c.id}" title="Cambiar esta compra" aria-label="Editar">${PC.icono('lapiz')}</button></td>
        </tr>`;
      }).join('')}</tbody>
      <tfoot><tr><td colspan="4">Total de compras</td><td class="der">${PC.q(compras.reduce((a, c) => a + c.total, 0))}</td><td colspan="2"></td></tr></tfoot>
    </table>
    <ul class="recibos">${compras.map(c => { const i = PC.insumo(c.insumo); return PC.recibo({ ico: PC.ICO_GRUPO[i.grupo] || 'compras', nombre: PC.esc(i.nombre), detalle: `${PC.num(c.cant)} ${PC.esc(i.unidad === 'unidad' ? 'u.' : i.unidad)} × ${PC.q(c.costoU)} · ${c.hora}${c.proveedor ? ' · ' + PC.esc(c.proveedor) : ''}`, total: c.total, pago: c.pagoDe, boton: `<button class="btn-icono" data-ed="${c.id}" title="Cambiar esta compra" aria-label="Editar">${PC.icono('lapiz')}</button>` }); }).join('')}
      <li class="recibo-total"><span>Total de compras</span><b>${PC.q(compras.reduce((a, c) => a + c.total, 0))}</b></li></ul>` : `<div class="vacio">${PC.icono('compras')}<div>Todavía no hay compras hoy. Toque «Costos diarios» para cargar la lista del día.</div></div>`}
  </div></div>`;
  PC.$$('[data-ed]', caja).forEach(b => b.onclick = () => PC.formCompra(PC.db.compras.find(c => c.id === b.dataset.ed)));
};

PC.listaGastos = (caja, gastos) => {
  caja.innerHTML = `<p class="lista-que">Flete, luz, sueldos y lo demás del negocio</p><div class="tarjeta"><div class="tarjeta-cuerpo">
    ${gastos.length ? `<table class="tabla responsiva">
      <thead><tr><th>Hora</th><th>Gasto</th><th>Tipo</th><th class="der">Monto</th><th>Pagó</th><th class="acc"></th></tr></thead>
      <tbody>${gastos.map(g => `<tr>
        <td data-l="Hora">${g.hora}</td>
        <td><b>${PC.esc(g.desc || g.cat)}</b>${g.foto ? ' <span class="etiqueta et-gris">' + PC.icono('foto') + 'recibo</span>' : ''}</td>
        <td data-l="Tipo">${PC.esc(g.cat)}</td>
        <td class="der"><b>${PC.q(g.monto)}</b></td>
        <td data-l="Pagó"><span class="etiqueta ${g.pagoDe === 'caja' ? 'et-naranja' : 'et-gris'}">${PC.pagoTxt(g.pagoDe)}</span></td>
        <td class="acc">${g.pago || g.adelanto ? `<button class="btn-icono" data-${g.pago ? 'pago' : 'vale'}="${g.pago || g.adelanto}" title="Ver el recibo (se cambia desde Personal)" aria-label="Ver recibo">${PC.icono('ojo')}</button>` : `<button class="btn-icono" data-ed="${g.id}" title="Cambiar este gasto" aria-label="Editar">${PC.icono('lapiz')}</button>`}</td>
      </tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="3">Total de gastos</td><td class="der">${PC.q(gastos.reduce((a, g) => a + g.monto, 0))}</td><td colspan="2"></td></tr></tfoot>
    </table>
    <ul class="recibos">${gastos.map(g => PC.recibo({ ico: PC.ICO_GASTO[g.cat] || 'dinero', nombre: PC.esc(g.desc || g.cat), detalle: `${PC.esc(g.cat)} · ${g.hora}${g.foto ? ' · con recibo' : ''}`, total: g.monto, pago: g.pagoDe, boton: g.pago || g.adelanto ? `<button class="btn-icono" data-${g.pago ? 'pago' : 'vale'}="${g.pago || g.adelanto}" title="Ver el recibo (se cambia desde Personal)" aria-label="Ver recibo">${PC.icono('ojo')}</button>` : `<button class="btn-icono" data-ed="${g.id}" title="Cambiar este gasto" aria-label="Editar">${PC.icono('lapiz')}</button>` })).join('')}
      <li class="recibo-total"><span>Total de gastos</span><b>${PC.q(gastos.reduce((a, g) => a + g.monto, 0))}</b></li></ul>` : `<div class="vacio">${PC.icono('dinero')}<div>No hay gastos anotados hoy</div></div>`}
  </div></div>`;
  PC.$$('[data-ed]', caja).forEach(b => b.onclick = () => PC.formGasto(PC.db.gastos.find(g => g.id === b.dataset.ed)));
  PC.$$('[data-pago]', caja).forEach(b => b.onclick = () => PC.verPago(b.dataset.pago));
  PC.$$('[data-vale]', caja).forEach(b => b.onclick = () => PC.verAdelanto(b.dataset.vale));
};

PC.semanaCompras = (caja, suc) => {
  const dias = Array.from({ length: 14 }, (_, k) => PC.diasAtras(13 - k));
  const datos = dias.map(f => {
    const c = PC.delDia('compras', suc, f);
    const g = PC.delDia('gastos', suc, f);
    const carne = c.filter(x => x.insumo === 'carne');
    return {
      f, carneQ: carne.reduce((a, x) => a + x.total, 0), carneLb: carne.reduce((a, x) => a + x.cant, 0),
      manteca: c.filter(x => x.insumo === 'manteca').reduce((a, x) => a + x.total, 0),
      otros: c.filter(x => !['carne', 'manteca'].includes(x.insumo)).reduce((a, x) => a + x.total, 0),
      gastos: g.reduce((a, x) => a + x.monto, 0)
    };
  });
  const max = Math.max(...datos.map(d => d.carneQ + d.manteca + d.otros + d.gastos), 1);
  const sum = k => datos.reduce((a, d) => a + d[k], 0);
  const precioLb = sum('carneLb') ? sum('carneQ') / sum('carneLb') : 0;
  caja.innerHTML = `<div class="pila">
    <div class="tarjeta"><div class="tarjeta-cab"><h3>Lo que salió cada día</h3></div><div class="tarjeta-cuerpo">
      <div class="barras-dias">${datos.map(d => {
        const t = d.carneQ + d.manteca + d.otros + d.gastos;
        return `<div title="${PC.fechaLarga(d.f)}: ${PC.q(t)}"><i style="height:${Math.max(4, (t / max) * 82)}%"></i><small>${Number(d.f.slice(8))}</small></div>`;
      }).join('')}</div>
    </div></div>
    <div class="cifras">
      <div class="tarjeta cifra"><small>Carne en 14 días</small><strong>${PC.q(sum('carneQ'))}</strong><span>${PC.num(sum('carneLb'))} lb · promedio ${PC.q(precioLb)} la libra</span></div>
      <div class="tarjeta cifra"><small>Manteca en 14 días</small><strong>${PC.q(sum('manteca'))}</strong></div>
      <div class="tarjeta cifra"><small>Otros insumos</small><strong>${PC.q(sum('otros'))}</strong></div>
      <div class="tarjeta cifra"><small>Otros gastos</small><strong>${PC.q(sum('gastos'))}</strong></div>
    </div>
    <div class="dias-leyenda"><span class="k-carne">Carne</span><span class="k-manteca">Manteca</span><span class="k-otros">Otros insumos</span><span class="k-gastos">Otros gastos</span></div>
    <ul class="dias-lista">${datos.slice().reverse().map(d => {
      const t = d.carneQ + d.manteca + d.otros + d.gastos;
      const pc = x => t ? (x / t * 100).toFixed(2) + '%' : '0';
      return `<li class="dia-tarjeta">
        <div class="dt-cab"><b>${PC.fechaLarga(d.f)}</b><strong>${PC.q(t)}</strong></div>
        <div class="dt-barra" aria-hidden="true"><i class="k-carne" style="width:${pc(d.carneQ)}"></i><i class="k-manteca" style="width:${pc(d.manteca)}"></i><i class="k-otros" style="width:${pc(d.otros)}"></i><i class="k-gastos" style="width:${pc(d.gastos)}"></i></div>
        <dl class="dt-partes">
          <div class="k-carne"><dt>Carne</dt><dd>${PC.q(d.carneQ)}</dd><dd class="sub">${PC.num(d.carneLb)} lb</dd></div>
          <div class="k-manteca"><dt>Manteca</dt><dd>${PC.q(d.manteca)}</dd></div>
          <div class="k-otros"><dt>Otros insumos</dt><dd>${PC.q(d.otros)}</dd></div>
          <div class="k-gastos"><dt>Otros gastos</dt><dd>${PC.q(d.gastos)}</dd></div>
        </dl>
      </li>`;
    }).join('')}</ul>
  </div>`;
};

PC.loDeSiempre = () => {
  const suc = PC.sucActual();
  const lista = PC.db.insumos.filter(i => !i.producido);
  const ya = new Set(PC.delDia('compras', suc, PC.hoy()).map(c => c.insumo));
  const filas = lista.map(i => ({ i, marcado: i.siempre > 0 && !ya.has(i.id), cant: i.siempre || '', precio: i.costo }));
  const { v } = PC.ventana({
    titulo: 'Costos diarios', ancho: 760,
    cuerpo: `<div class="lista-siempre">
        ${PC.GRUPOS_INSUMO.filter(g => filas.some(f => f.i.grupo === g.id)).map(g => `<div class="siempre-grupo">${PC.esc(g.nombre)}</div>` + filas.map((f, k) => f.i.grupo !== g.id ? '' : `<div class="siempre-fila ${f.marcado ? 'marcada' : ''}" data-fila="${k}">
          <input type="checkbox" class="marca" id="ls-${k}" data-k="${k}" ${f.marcado ? 'checked' : ''} title="Marcar si se compró hoy">
          <label class="nom" for="ls-${k}"><b>${PC.esc(f.i.nombre)}</b>${f.i.nota || ya.has(f.i.id) ? `<small>${f.i.nota ? PC.esc(f.i.nota) : ''}${ya.has(f.i.id) ? `<span class="ya-hoy">${PC.icono('check')}Ya anotado hoy</span>` : ''}</small>` : ''}</label>
          <label class="sf-campo sf-cant"><span>Cantidad</span><span class="sf-caja con-uni"><input type="number" inputmode="decimal" min="0" step="0.5" data-cant="${k}" value="${f.cant}" placeholder="0"><i>${PC.esc(f.i.unidad === 'unidad' ? 'u.' : f.i.unidad)}</i></span></label>
          <label class="sf-campo sf-precio"><span>Precio por ${PC.esc(f.i.unidad)}</span><span class="sf-caja con-q"><i>Q</i><input type="number" inputmode="decimal" min="0" step="0.05" data-precio="${k}" value="${Number(f.precio).toFixed(2)}" placeholder="0.00"></span></label>
          <div class="tot"><span>Total</span><b data-tot="${k}"></b></div>
        </div>`).join('')).join('')}
      </div>
      ${PC.campoPago('ls-pago', 'caja')}`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar compras', icono: 'check', clase: 'btn-pri', accion: w => {
        const pago = PC.valorPago(w, 'ls-pago');
        const hechas = filas.filter(f => f.marcado && f.cant > 0);
        if (!hechas.length) { PC.aviso('Marque al menos un insumo', 'error'); return false; }
        hechas.forEach(f => {
          const c = { id: PC.id('c'), suc, fecha: PC.hoy(), hora: PC.ahora(), quien: PC.usuario().id, insumo: f.i.id, cant: Number(f.cant), costoU: Number(f.precio), total: Math.round(f.cant * f.precio * 100) / 100, pagoDe: pago };
          PC.db.compras.push(c); PC.aplicarCompra(c);
        });
        PC.refrescar();
        PC.aviso(hechas.length + ' compras guardadas · ' + PC.q(hechas.reduce((a, f) => a + f.cant * f.precio, 0)));
      } }
    ]
  });
  const pie = PC.$$('.ventana-pie .btn-pri', v).pop();
  const pintar = () => {
    let t = 0;
    filas.forEach((f, k) => {
      const tot = (Number(f.cant) || 0) * (Number(f.precio) || 0);
      if (f.marcado) t += tot;
      const el = PC.$(`[data-tot="${k}"]`, v);
      el.textContent = PC.q(tot);
      el.closest('.siempre-fila').classList.toggle('marcada', !!f.marcado);
    });
    pie.querySelector('span').textContent = 'Guardar compras · ' + PC.q(t);
  };
  PC.$$('.marca', v).forEach(c => c.onchange = () => { filas[c.dataset.k].marcado = c.checked; pintar(); });
  PC.$$('[data-cant]', v).forEach(c => c.oninput = () => { const f = filas[c.dataset.cant]; f.cant = parseFloat(c.value) || 0; if (f.cant > 0 && !f.marcado) { f.marcado = true; PC.$(`.marca[data-k="${c.dataset.cant}"]`, v).checked = true; } pintar(); });
  PC.$$('.sf-caja input', v).forEach(c => c.onfocus = () => c.select());
  PC.$$('[data-precio]', v).forEach(c => c.oninput = () => { filas[c.dataset.precio].precio = parseFloat(c.value) || 0; pintar(); });
  pintar();
};

PC.formCompra = compra => {
  const suc = PC.sucActual();
  const ins = PC.db.insumos.filter(i => !i.producido);
  const c = compra || { insumo: 'carne', cant: '', costoU: PC.insumo('carne').costo, pagoDe: 'caja', proveedor: '' };
  const botones = [{ texto: 'Cancelar', clase: 'btn-sec' }];
  if (compra) botones.unshift({ texto: 'Borrar', icono: 'basura', clase: 'btn-sec', titulo: 'Borrar esta compra (se saca del inventario)', accion: async (v, cerrar) => {
    if (!(await PC.preguntar({ titulo: 'Borrar compra', texto: 'Se borra la compra y se saca del inventario.', si: 'Borrar', peligro: true }))) return false;
    PC.aplicarCompra(compra, -1);
    PC.db.compras = PC.db.compras.filter(x => x !== compra);
    cerrar(); PC.refrescar(); PC.aviso('Compra borrada');
    return false;
  } });
  botones.push({ texto: compra ? 'Guardar cambios' : 'Guardar compra', icono: 'check', clase: 'btn-pri', accion: v => {
    const cant = parseFloat(PC.$('#fc-cant', v).value) || 0;
    const precio = parseFloat(PC.$('#fc-precio', v).value) || 0;
    if (!(cant > 0)) { PC.aviso('Escriba la cantidad', 'error'); return false; }
    if (compra) PC.aplicarCompra(compra, -1);
    const n = compra || { id: PC.id('c'), suc, fecha: PC.hoy(), hora: PC.ahora(), quien: PC.usuario().id };
    Object.assign(n, { insumo: PC.$('#fc-ins', v).value, cant, costoU: precio, total: Math.round(cant * precio * 100) / 100, pagoDe: PC.valorPago(v, 'fc-pago'), proveedor: PC.$('#fc-prov', v).value.trim() });
    if (!compra) PC.db.compras.push(n);
    PC.aplicarCompra(n);
    PC.estado.sub.compras = 'compras';
    PC.refrescar(); PC.aviso(compra ? 'Compra cambiada' : 'Compra guardada · ' + PC.q(n.total));
  } });
  const { v } = PC.ventana({
    titulo: compra ? 'Cambiar compra' : 'Anotar compra', ancho: 520,
    cuerpo: `<label class="campo"><span>Insumo</span><select class="entrada" id="fc-ins">${PC.GRUPOS_INSUMO.filter(g => g.id !== 'producido').map(g => `<optgroup label="${g.nombre}">${ins.filter(i => i.grupo === g.id).map(i => `<option value="${i.id}" ${c.insumo === i.id ? 'selected' : ''}>${PC.esc(i.nombre)} (${i.unidad})</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="fila-campos">
        <label class="campo"><span>Cantidad <b id="fc-uni"></b></span><input class="entrada" id="fc-cant" type="number" inputmode="decimal" min="0" step="0.5" value="${c.cant}"></label>
        <label class="campo"><span>Precio por unidad (Q)</span><input class="entrada" id="fc-precio" type="number" inputmode="decimal" min="0" step="0.05" value="${c.costoU}"></label>
      </div>
      <div class="fila-campos">
        ${PC.campoPago('fc-pago', c.pagoDe)}
        <label class="campo"><span>Dónde se compró (opcional)</span><input class="entrada" id="fc-prov" maxlength="40" value="${PC.esc(c.proveedor || '')}" placeholder="Ej.: Carnicería del mercado"></label>
      </div>
      <div class="resumen-cobro"><div class="l total"><span>Total</span><span id="fc-tot">Q 0.00</span></div></div>`,
    botones
  });
  const pintar = () => {
    const i = PC.insumo(PC.$('#fc-ins', v).value);
    PC.$('#fc-uni', v).textContent = '(' + i.unidad + ')';
    PC.$('#fc-tot', v).textContent = PC.q((parseFloat(PC.$('#fc-cant', v).value) || 0) * (parseFloat(PC.$('#fc-precio', v).value) || 0));
  };
  PC.$('#fc-ins', v).onchange = () => { PC.$('#fc-precio', v).value = PC.insumo(PC.$('#fc-ins', v).value).costo; pintar(); };
  PC.$('#fc-cant', v).oninput = pintar;
  PC.$('#fc-precio', v).oninput = pintar;
  pintar();
};

PC.formGasto = gasto => {
  const suc = PC.sucActual();
  const g = gasto || { cat: 'Varios', desc: '', monto: '', pagoDe: 'caja' };
  let cat = g.cat;
  let foto = !!g.foto;
  const botones = [{ texto: 'Cancelar', clase: 'btn-sec' }];
  if (gasto) botones.unshift({ texto: 'Borrar', icono: 'basura', clase: 'btn-sec', titulo: 'Borrar este gasto', accion: async (v, cerrar) => {
    if (!(await PC.preguntar({ titulo: 'Borrar gasto', texto: 'Se borra este gasto del día.', si: 'Borrar', peligro: true }))) return false;
    PC.db.gastos = PC.db.gastos.filter(x => x !== gasto);
    cerrar(); PC.refrescar(); PC.aviso('Gasto borrado');
    return false;
  } });
  botones.push({ texto: gasto ? 'Guardar cambios' : 'Guardar gasto', icono: 'check', clase: 'btn-pri', accion: v => {
    const monto = parseFloat(PC.$('#fg-monto', v).value) || 0;
    if (!(monto > 0)) { PC.aviso('Escriba el monto', 'error'); return false; }
    const n = gasto || { id: PC.id('g'), suc, fecha: PC.hoy(), hora: PC.ahora(), quien: PC.usuario().id };
    Object.assign(n, { cat, desc: PC.$('#fg-desc', v).value.trim(), monto, pagoDe: PC.valorPago(v, 'fg-pago'), foto });
    if (!gasto) PC.db.gastos.push(n);
    PC.estado.sub.compras = 'gastos';
    PC.refrescar(); PC.aviso(gasto ? 'Gasto cambiado' : 'Gasto guardado · ' + PC.q(monto));
  } });
  const { v } = PC.ventana({
    titulo: gasto ? 'Cambiar gasto' : 'Anotar gasto', ancho: 520,
    cuerpo: `<div class="campo"><span>Tipo de gasto</span><div class="chips">${PC.CATS_GASTO.map(c => `<button class="chip ${c === cat ? 'activo' : ''}" data-cat="${c}" title="${c}">${c}</button>`).join('')}</div></div>
      <label class="campo"><span>Detalle</span><input class="entrada" id="fg-desc" maxlength="60" value="${PC.esc(g.desc)}" placeholder="Ej.: Pago de Luis"></label>
      <div class="fila-campos">
        <label class="campo"><span>Monto (Q)</span><input class="entrada" id="fg-monto" type="number" inputmode="decimal" min="0" step="0.5" value="${g.monto}"></label>
        ${PC.campoPago('fg-pago', g.pagoDe)}
      </div>
      <button class="btn btn-sec" id="fg-foto" title="Tomar una foto del recibo">${PC.icono('foto')}<span>${foto ? 'Recibo adjunto' : 'Foto del recibo'}</span></button>`,
    botones
  });
  PC.$$('[data-cat]', v).forEach(b => b.onclick = () => { cat = b.dataset.cat; PC.$$('[data-cat]', v).forEach(x => x.classList.toggle('activo', x === b)); });
  PC.$('#fg-foto', v).onclick = e => { foto = !foto; e.currentTarget.querySelector('span').textContent = foto ? 'Recibo adjunto' : 'Foto del recibo'; PC.aviso(foto ? 'En el sistema real aquí se abre la cámara' : 'Recibo quitado'); };
};
