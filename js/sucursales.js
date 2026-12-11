PC.precioLibra = () => (PC.producto('p1') || {}).precio || PC.PRECIO_LIBRA;

PC.uni = i => i.unidad === 'unidad' ? '' : ' ' + i.unidad;

PC.trasladosDe = suc => (PC.db.traslados || []).filter(t => !suc || t.de === suc || t.a === suc);
PC.porRecibir = suc => (PC.db.traslados || []).filter(t => t.a === suc && t.estado === 'camino');
PC.valorTraslado = items => items.reduce((a, it) => a + it.cant * ((PC.insumo(it.ins) || {}).costo || 0), 0);
PC.textoItems = items => items.map(it => { const i = PC.insumo(it.ins); return PC.num(it.cant) + ' ' + (i.unidad === 'unidad' ? '' : i.unidad + ' ') + i.nombre.toLowerCase(); }).join(' · ');
PC.puedeTraslados = () => PC.puede('cazo') || PC.puede('carne');

PC.formTraslado = () => {
  const de = PC.sucActual();
  const otras = PC.SUCURSALES.filter(s => s.id !== de);
  let a = otras[0].id;
  const filas = [{ ins: 'carnitas', cant: '' }];
  const opciones = sel => PC.GRUPOS_INSUMO.map(g => `<optgroup label="${PC.esc(g.nombre)}">${PC.db.insumos.filter(i => i.grupo === g.id).map(i => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${PC.esc(i.nombre)}</option>`).join('')}</optgroup>`).join('');
  const { v } = PC.ventana({
    titulo: 'Enviar a otra sucursal', ancho: 600,
    cuerpo: `<div class="campo"><span>A</span><div class="chips" id="tr-a">${otras.map(s => `<button class="chip ${s.id === a ? 'activo' : ''}" data-a="${s.id}" title="Enviar a ${PC.esc(s.nombre)}">${PC.icono('sucursal')}<span>${PC.esc(s.corto)}</span></button>`).join('')}</div></div>
      <div class="campo"><span>Qué va</span><div class="tr-filas" id="tr-filas"></div></div>
      <button class="btn btn-sec btn-chico" id="tr-mas" title="Agregar otra cosa">${PC.icono('mas')}<span>Otra cosa</span></button>
      <label class="campo"><span>Quién lo lleva</span><input class="entrada" id="tr-nota" maxlength="60" placeholder="Opcional"></label>
      <div class="resumen-cobro dinero"><div class="l total"><span>Valor</span><span id="tr-val">${PC.q(0)}</span></div></div>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Enviar', icono: 'camion', clase: 'btn-pri', accion: w => {
      const items = filas.map(f => ({ ins: f.ins, cant: parseFloat(f.cant) || 0 })).filter(f => f.cant > 0);
      if (!items.length) { PC.aviso('Escriba cuánto va', 'error'); return false; }
      const falta = items.find(it => it.cant > PC.stock(de, it.ins) + 1e-9);
      if (falta) { const i = PC.insumo(falta.ins); PC.aviso('Solo hay ' + PC.num(Math.max(0, PC.stock(de, falta.ins))) + ' ' + (i.unidad === 'unidad' ? i.nombre.toLowerCase() : i.unidad + ' de ' + i.nombre.toLowerCase()), 'error'); return false; }
      items.forEach(it => { it.costo = PC.insumo(it.ins).costo; PC.mover(de, it.ins, -it.cant); });
      PC.db.traslados = PC.db.traslados || [];
      PC.db.traslados.push({ id: PC.id('t'), de, a, fecha: PC.hoy(), hora: PC.ahora(), usuario: PC.usuario().nombre, nota: PC.$('#tr-nota', w).value.trim(), items, estado: 'camino' });
      PC.refrescar(); PC.aviso('En camino a ' + PC.suc(a).corto);
    } }]
  });
  const pintar = () => {
    PC.$('#tr-filas', v).innerHTML = filas.map((f, k) => {
      const i = PC.insumo(f.ins);
      const hay = PC.stock(de, f.ins);
      const pasa = (parseFloat(f.cant) || 0) > hay + 1e-9;
      return `<div class="tr-fila">
        <select class="entrada" data-ins="${k}" aria-label="Qué va">${opciones(f.ins)}</select>
        <input class="entrada" data-cant="${k}" type="number" inputmode="decimal" min="0" step="0.5" value="${f.cant}" placeholder="0" aria-label="Cantidad">
        <small class="${pasa ? 'falto' : ''}">${i.unidad === 'unidad' ? '' : i.unidad + ' · '}hay ${PC.num(Math.max(0, hay))}</small>
        ${filas.length > 1 ? `<button class="btn-icono" data-quitar="${k}" title="Quitar" aria-label="Quitar">${PC.icono('x')}</button>` : '<span></span>'}
      </div>`;
    }).join('');
    PC.$('#tr-val', v).textContent = PC.q(PC.valorTraslado(filas.map(f => ({ ins: f.ins, cant: parseFloat(f.cant) || 0 }))));
    PC.$$('[data-ins]', v).forEach(s => s.onchange = () => { filas[s.dataset.ins].ins = s.value; pintar(); });
    PC.$$('[data-cant]', v).forEach(c => c.oninput = () => {
      filas[c.dataset.cant].cant = c.value;
      const f = filas[c.dataset.cant];
      const sm = c.nextElementSibling;
      sm.classList.toggle('falto', (parseFloat(f.cant) || 0) > PC.stock(de, f.ins) + 1e-9);
      PC.$('#tr-val', v).textContent = PC.q(PC.valorTraslado(filas.map(x => ({ ins: x.ins, cant: parseFloat(x.cant) || 0 }))));
    });
    PC.$$('[data-quitar]', v).forEach(b => b.onclick = () => { filas.splice(Number(b.dataset.quitar), 1); pintar(); });
  };
  pintar();
  PC.$$('[data-a]', v).forEach(b => b.onclick = () => { a = b.dataset.a; PC.$$('[data-a]', v).forEach(x => x.classList.toggle('activo', x === b)); });
  PC.$('#tr-mas', v).onclick = () => { filas.push({ ins: 'tortillas', cant: '' }); pintar(); };
  setTimeout(() => { const c = PC.$('[data-cant="0"]', v); if (c) c.focus(); }, 60);
};

PC.recibirTraslado = t => {
  const { v } = PC.ventana({
    titulo: 'Recibir de ' + PC.suc(t.de).corto, ancho: 520,
    cuerpo: `<p class="texto-ventana">Salió a las ${t.hora}${t.nota ? ' · ' + PC.esc(t.nota) : ''}. Ponga lo que llegó.</p>
      <div class="tr-recibe">${t.items.map((it, k) => { const i = PC.insumo(it.ins); return `<div class="tr-rec-fila">
        <span><b>${PC.esc(i.nombre)}</b><small>Salió ${PC.num(it.cant)}${PC.uni(i)}</small></span>
        <input class="entrada" data-lleg="${k}" type="number" inputmode="decimal" min="0" step="0.5" value="${it.cant}" aria-label="Llegó">
        <small class="tr-dif" id="dif-${k}"></small>
      </div>`; }).join('')}</div>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Recibir', icono: 'check', clase: 'btn-pri', accion: w => {
      const lleg = PC.$$('[data-lleg]', w).map(x => Math.max(0, parseFloat(x.value) || 0));
      lleg.forEach((c, k) => PC.mover(t.a, t.items[k].ins, c));
      t.estado = 'recibido';
      t.recibido = { fecha: PC.hoy(), hora: PC.ahora(), usuario: PC.usuario().nombre, items: t.items.map((it, k) => ({ ins: it.ins, cant: lleg[k] })) };
      const faltan = t.items.some((it, k) => lleg[k] < it.cant - 1e-9);
      PC.refrescar(); PC.pintarBarra();
      PC.aviso(faltan ? 'Recibido · llegó menos de lo que salió' : 'Recibido completo', faltan ? 'error' : undefined);
    } }]
  });
  const dif = () => PC.$$('[data-lleg]', v).forEach(x => {
    const it = t.items[x.dataset.lleg];
    const d = (parseFloat(x.value) || 0) - it.cant;
    const el = PC.$('#dif-' + x.dataset.lleg, v);
    el.textContent = Math.abs(d) < 1e-9 ? 'Completo' : (d < 0 ? 'Faltan ' : 'Sobran ') + PC.num(Math.abs(d));
    el.className = 'tr-dif ' + (Math.abs(d) < 1e-9 ? 'ok' : 'mal');
  });
  PC.$$('[data-lleg]', v).forEach(x => x.oninput = dif);
  dif();
};

PC.faltaTraslado = t => t.recibido ? t.items.reduce((a, it, k) => a + Math.max(0, it.cant - t.recibido.items[k].cant) * (it.costo || 0), 0) : 0;

PC.bannerTraslados = suc => {
  const ts = PC.porRecibir(suc);
  if (!ts.length || !PC.puedeTraslados() && !PC.puede('compras')) return '';
  return `<div class="llamadas">${ts.map(t => `<div class="llamada traslado">${PC.icono('camion')}<span><b>Viene de ${PC.esc(PC.suc(t.de).corto)}</b> · ${PC.esc(PC.textoItems(t.items))} <span class="tenue">· salió ${t.hora}</span></span><button class="btn btn-pri btn-chico" data-recibir="${t.id}" title="Contar lo que llegó">${PC.icono('check')}<span>Recibir</span></button></div>`).join('')}</div>`;
};

PC.conectarRecibir = cont => PC.$$('[data-recibir]', cont).forEach(b => b.onclick = () => PC.recibirTraslado(PC.db.traslados.find(t => t.id === b.dataset.recibir)));

PC.listaTraslados = (caja, suc) => {
  const ts = PC.trasladosDe(suc).slice().sort((x, y) => (y.fecha + y.hora) < (x.fecha + x.hora) ? -1 : 1);
  const camino = ts.filter(t => t.estado === 'camino');
  const faltas = ts.reduce((a, t) => a + PC.faltaTraslado(t), 0);
  const mes = ts.filter(t => t.fecha >= PC.diasAtras(30));
  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra"><small>${PC.icono('camion')}En camino</small><strong>${camino.length}</strong><span>${camino.length ? camino.map(t => PC.suc(t.de).corto + ' → ' + PC.suc(t.a).corto).join(', ') : 'Nada en camino'}</span></div>
      <div class="tarjeta cifra dinero"><small>${PC.icono('dinero')}Movido en 30 días</small><strong>${PC.q(mes.reduce((a, t) => a + PC.valorTraslado(t.items), 0))}</strong><span>${mes.length} ${mes.length === 1 ? 'envío' : 'envíos'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('alerta')}No llegó</small><strong class="dinero ${faltas ? 'falto' : ''}">${PC.q(faltas)}</strong><span>${ts.filter(t => PC.faltaTraslado(t) > 0).length} con diferencia</span></div>
    </div>
    <div class="tarjeta">
      <div class="tarjeta-cab"><h3>Envíos</h3><div class="acciones">${ts.length > 10 ? `<label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-tr" placeholder="Buscar" aria-label="Buscar envío"></label>` : ''}${PC.puedeTraslados() ? `<button class="btn btn-pri btn-chico" id="tr-nuevo" title="Mandar carne o insumos a otra sucursal">${PC.icono('camion')}<span>Enviar</span></button>` : ''}</div></div>
      <div class="tarjeta-cuerpo">${ts.length ? `<table class="tabla responsiva filas-movil">
        <thead><tr><th>Fecha</th><th>Ruta</th><th>Qué</th><th>Estado</th><th class="der dinero">Valor</th><th class="acc"></th></tr></thead>
        <tbody>${ts.map(t => {
          const f = PC.faltaTraslado(t);
          const est = t.estado === 'camino' ? '<span class="etiqueta et-naranja">En camino</span>' : f > 0 ? `<span class="etiqueta et-rojo">Faltó <span class="dinero">${PC.q(f)}</span></span>` : '<span class="etiqueta et-verde">Recibido</span>';
          const puede = t.estado === 'camino' && (t.a === PC.sucActual() || PC.esDueno());
          return `<tr data-buscar="${PC.esc((PC.suc(t.de).corto + ' ' + PC.suc(t.a).corto + ' ' + PC.textoItems(t.items)).toLowerCase())}">
            <td data-l="Fecha">${PC.diaRelativo(t.fecha) || PC.fechaCorta(t.fecha)} · ${t.hora}</td>
            <td data-l="Ruta"><b>${PC.esc(PC.suc(t.de).corto)} → ${PC.esc(PC.suc(t.a).corto)}</b></td>
            <td data-l="Qué">${PC.esc(PC.textoItems(t.items))}</td>
            <td data-l="Estado">${est}</td>
            <td class="der dinero" data-l="Valor">${PC.q(PC.valorTraslado(t.items))}</td>
            <td class="acc">${puede ? `<button class="btn btn-sec btn-chico" data-recibir="${t.id}" title="Contar lo que llegó">${PC.icono('check')}<span>Recibir</span></button>` : `<button class="btn-icono" data-ver-tr="${t.id}" title="Ver el detalle" aria-label="Ver">${PC.icono('ojo')}</button>`}</td>
          </tr>`;
        }).join('')}</tbody></table>` : `<div class="vacio">${PC.icono('camion')}<div>Sin envíos</div></div>`}</div>
    </div>`;
  const nb = PC.$('#tr-nuevo', caja);
  if (nb) nb.onclick = PC.formTraslado;
  const bus = PC.$('#buscar-tr', caja);
  if (bus) bus.oninput = e => { const q = e.target.value.trim().toLowerCase(); PC.$$('tr[data-buscar]', caja).forEach(tr => tr.classList.toggle('oculto', !!q && !tr.dataset.buscar.includes(q))); };
  PC.conectarRecibir(caja);
  PC.$$('[data-ver-tr]', caja).forEach(b => b.onclick = () => {
    const t = PC.db.traslados.find(x => x.id === b.dataset.verTr);
    PC.ventana({
      titulo: PC.suc(t.de).corto + ' → ' + PC.suc(t.a).corto, ancho: 480,
      cuerpo: `<div class="lineas-costo">${t.items.map((it, k) => { const i = PC.insumo(it.ins); const ll = t.recibido ? t.recibido.items[k].cant : null; return `<div class="l"><span>${PC.esc(i.nombre)}<span class="sub">Salió ${PC.num(it.cant)}${PC.uni(i)}${ll != null ? ' · llegó ' + PC.num(ll) : ''}</span></span><b class="${ll != null && ll < it.cant ? 'falto' : ''}">${ll != null && ll < it.cant ? 'Faltan ' + PC.num(it.cant - ll) : ll != null ? 'Completo' : 'En camino'}</b></div>`; }).join('')}</div>
        <p class="nota-suave">Salió ${PC.fechaCorta(t.fecha)} ${t.hora} · ${PC.esc(t.usuario)}${t.nota ? ' · ' + PC.esc(t.nota) : ''}${t.recibido ? '<br>Recibió ' + PC.esc(t.recibido.usuario) + ' · ' + PC.fechaCorta(t.recibido.fecha) + ' ' + t.recibido.hora : ''}</p>`,
      botones: [{ texto: 'Cerrar', clase: 'btn-sec' }]
    });
  });
};

PC.semillaTraslados = db => {
  db.traslados = [];
  const t = (d, de, a, hora, items, llego, nota) => {
    const f = PC.diasAtras(d);
    const it = items.map(([ins, cant]) => ({ ins, cant, costo: PC.insumo(ins).costo }));
    const x = { id: PC.id('t'), de, a, fecha: f, hora, usuario: 'Doña Marta', nota: nota || '', items: it, estado: llego ? 'recibido' : 'camino' };
    if (llego) x.recibido = { fecha: f, hora: PC.horaDe(new Date(new Date(f + 'T' + hora).getTime() + 40 * 60000)), usuario: a === 'terminal' ? 'Kevin' : 'Ana', items: it.map((y, k) => ({ ins: y.ins, cant: llego[k] })) };
    db.traslados.push(x);
    return x;
  };
  t(9, 'centro', 'terminal', '10:15', [['carnitas', 10], ['tortillas', 200]], [10, 200], 'Don Beto en moto');
  t(6, 'centro', 'calzada', '09:40', [['carne', 20], ['manteca', 4]], [19.5, 4], 'Don Beto en moto');
  t(4, 'calzada', 'terminal', '13:05', [['gaseosa', 24], ['lata', 12]], [24, 12]);
  t(2, 'centro', 'terminal', '10:30', [['carnitas', 12]], [12], 'Don Beto en moto');
  t(1, 'centro', 'calzada', '11:00', [['carnitas', 8], ['tortillas', 150]], [8, 140], 'Taxi');
  const hora = PC.horaDe(new Date(Date.now() - 35 * 60000));
  const hoy = t(0, 'centro', 'terminal', hora, [['carnitas', 12], ['tortillas', 200]], null, 'Don Beto en moto');
  hoy.items.forEach(it => PC.mover('centro', it.ins, -it.cant));
};

PC.PERIODOS = [['hoy', 'Hoy', 0], ['7', '7 días', 6], ['14', '14 días', 13]];

PC.vistas.sucursales = cont => {
  const sub = PC.estado.sub.sucursales || 'resumen';
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Sucursales</h1></div></div>
    <div class="subtabs">
      <button class="chip ${sub === 'resumen' ? 'activo' : ''}" data-sub="resumen" title="Cómo va cada sucursal">${PC.icono('grafica')}<span>Resumen</span></button>
      <button class="chip ${sub === 'control' ? 'activo' : ''}" data-sub="control" title="Faltantes, anulaciones, descuentos y diferencias">${PC.icono('alerta')}<span>Control${PC.alertas(PC.diasAtras(6)).length ? ' <b class="globo-chip">' + PC.alertas(PC.diasAtras(6)).length + '</b>' : ''}</span></button>
      <button class="chip ${sub === 'traslados' ? 'activo' : ''}" data-sub="traslados" title="Lo que se manda entre sucursales">${PC.icono('camion')}<span>Envíos${PC.trasladosDe(null).some(t => t.estado === 'camino') ? ' <b class="globo-chip">' + PC.trasladosDe(null).filter(t => t.estado === 'camino').length + '</b>' : ''}</span></button>
      <button class="chip ${sub === 'precios' ? 'activo' : ''}" data-sub="precios" title="Menú y precios de todas las sucursales">${PC.icono('menu')}<span>Menú y precios</span></button>
    </div>
    <div id="sub"></div>`;
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => { PC.estado.sub.sucursales = b.dataset.sub; PC.pintarVista(); });
  const caja = PC.$('#sub');
  if (sub === 'traslados') PC.listaTraslados(caja, null);
  else if (sub === 'precios') PC.subPrecios(caja);
  else if (sub === 'control') PC.subControl(caja);
  else PC.subResumenSuc(caja);
};

PC.subResumenSuc = caja => {
  const per = PC.estado.periodoSuc || 'hoy';
  const n = PC.PERIODOS.find(p => p[0] === per)[2];
  const fechas = Array.from({ length: n + 1 }, (_, k) => PC.diasAtras(n - k));
  const hoy = PC.hoy();
  const datos = PC.SUCURSALES.map(s => {
    const dias = fechas.map(f => ({ f, r: PC.resumenDia(s.id, f) }));
    const suma = k => dias.reduce((a, d) => a + (typeof k === 'function' ? k(d.r) : d.r[k]), 0);
    const cuentas = PC.db.cuentas.filter(c => c.suc === s.id);
    const ahora = PC.db.asistencia.filter(a => a.suc === s.id && a.fecha === hoy && a.entra && !a.sale).length;
    const cierre = PC.db.cierres.find(c => c.suc === s.id && c.fecha === hoy);
    return {
      s, dias, cierre, ahora,
      vendido: suma(r => r.vendido + r.eventosCobrado), gastos: suma(r => r.comprasTotal + r.gastosTotal), quedo: suma('quedo'), tickets: suma('tickets'), libras: suma('librasVendidas'),
      mesas: cuentas.filter(c => c.tipo === 'mesa').length, llevar: cuentas.filter(c => c.tipo !== 'mesa').length,
      cocina: PC.comandasDe(s.id).filter(k => !k.listo).length, camino: PC.porRecibir(s.id).length,
      carne: PC.stock(s.id, 'carnitas')
    };
  });
  const tot = k => datos.reduce((a, d) => a + d[k], 0);
  const maxV = Math.max(1, ...datos.map(d => d.vendido));
  const maxDia = Math.max(1, ...datos.flatMap(d => d.dias.map(x => x.r.vendido + x.r.eventosCobrado)));
  const mejor = datos.slice().sort((a, b) => b.vendido - a.vendido)[0];
  caja.innerHTML = `
    <div class="chips periodo" role="group" aria-label="Periodo">${PC.PERIODOS.map(([id, nom]) => `<button class="chip ${per === id ? 'activo' : ''}" data-per="${id}" title="Ver ${nom.toLowerCase()}">${nom}</button>`).join('')}</div>
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('dinero')}Vendido</small><strong data-c="${tot('vendido')}">${PC.q(tot('vendido'))}</strong><span>${PC.num(tot('tickets'))} tickets · las ${datos.length}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('compras')}Compras y gastos</small><strong>${PC.q(tot('gastos'))}</strong><span>${tot('vendido') ? PC.pct(tot('gastos') / tot('vendido')) + ' de lo vendido' : '—'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('grafica')}Quedó</small><strong class="${tot('quedo') < 0 ? 'falto' : ''}">${PC.q(tot('quedo'))}</strong><span>Vendido menos gastos</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('olla')}Carne vendida</small><strong>${PC.lb(tot('libras'))}</strong><span>${PC.lb(tot('carne'))} cocida en las ${datos.length}</span></div>
    </div>
    <div class="suc-grid">${datos.map(d => `
      <article class="tarjeta suc-card ${d === mejor && d.vendido ? 'mejor' : ''}">
        <div class="suc-cab">
          <h2>${PC.esc(d.s.corto)}</h2>
          ${d === mejor && d.vendido && datos.length > 1 ? `<span class="etiqueta et-naranja">${PC.icono('grafica')}La que más vende</span>` : ''}
          <span class="etiqueta ${d.cierre ? 'et-verde' : 'et-gris'}">${d.cierre ? 'Cerró ' + d.cierre.hora : 'Abierta'}</span>
        </div>
        <div class="suc-venta"><small>Vendido</small><strong>${PC.q(d.vendido)}</strong>
          <div class="barra-prog" title="${PC.pct(d.vendido / Math.max(1, tot('vendido')))} del total"><i style="width:${d.vendido / maxV * 100}%"></i></div></div>
        ${n ? `<div class="barras-dias suc-dias" style="grid-template-columns:repeat(${fechas.length},1fr)">${d.dias.map(x => { const vv = x.r.vendido + x.r.eventosCobrado; return `<div title="${PC.fechaLarga(x.f)}: ${PC.q(vv)}"><i style="height:${Math.max(3, vv / maxDia * 100)}%"></i><small>${Number(x.f.slice(8))}</small></div>`; }).join('')}</div>` : ''}
        <div class="lineas-costo">
          <div class="l"><span>Compras y gastos</span><span>${PC.q(d.gastos)}</span></div>
          <div class="l total"><span>Quedó</span><span class="${d.quedo < 0 ? 'falto' : ''}">${PC.q(d.quedo)}</span></div>
          <div class="l"><span>Tickets</span><span>${PC.num(d.tickets)}</span></div>
          <div class="l"><span>Carne vendida</span><span>${PC.lb(d.libras)}</span></div>
        </div>
        <div class="suc-ahora">
          <span title="Mesas ocupadas">${PC.icono('mesa')}${d.mesas}/${d.s.mesas}</span>
          <span title="Pedidos para llevar abiertos">${PC.icono('bolsa')}${d.llevar}</span>
          <span title="Pedidos en cocina">${PC.icono('cocina')}${d.cocina}</span>
          <span title="Personal trabajando">${PC.icono('equipo')}${d.ahora}</span>
          <span title="Carne cocida que hay" class="${d.carne < 5 ? 'falto' : ''}">${PC.icono('olla')}${PC.lb(d.carne)}</span>
          ${d.camino ? `<span class="etiqueta et-naranja" title="Le llega un envío">${PC.icono('camion')}Le llega</span>` : ''}
        </div>
        <button class="btn ${d.s.id === PC.sucActual() ? 'btn-sec' : 'btn-pri'}" data-entrar="${d.s.id}" title="Trabajar en ${PC.esc(d.s.nombre)}">${PC.icono('entrar')}<span>${d.s.id === PC.sucActual() ? 'Ya está aquí' : 'Entrar'}</span></button>
      </article>`).join('')}</div>`;
  PC.$$('[data-per]', caja).forEach(b => b.onclick = () => { PC.estado.periodoSuc = b.dataset.per; PC.pintarVista(); });
  PC.$$('[data-entrar]', caja).forEach(b => b.onclick = () => {
    const s = PC.sesion();
    PC.ponerSesion({ ...s, suc: b.dataset.entrar });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.pintarBarra();
    location.hash = '#/caja';
    PC.aviso('Ahora en ' + PC.suc(b.dataset.entrar).nombre);
  });
};

PC.subPrecios = caja => {
  const cats = PC.CATEGORIAS;
  caja.innerHTML = `
    <div class="tarjeta">
      <div class="tarjeta-cab"><h3>Igual en las ${PC.SUCURSALES.length} sucursales</h3><div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-pr" placeholder="Buscar" aria-label="Buscar producto"></label></div></div>
      <div class="tarjeta-cuerpo"><table class="tabla responsiva filas-movil">
        <thead><tr><th>Producto</th><th class="der">Precio</th><th class="der">Le deja</th><th class="acc"></th></tr></thead>
        <tbody>${cats.map(c => {
          const ps = PC.db.productos.filter(p => p.cat === c.id);
          return ps.length ? `<tr class="grupo"><td colspan="4" class="grupo-tit">${c.nombre}</td></tr>` + ps.map(p => {
            const costo = p.receta ? PC.costoReceta(p.receta) : 0;
            return `<tr data-buscar="${PC.esc(p.nombre.toLowerCase())}">
              <td><b>${PC.esc(p.nombre)}</b>${p.libre ? ' <small class="tenue">la libra</small>' : ''}</td>
              <td class="der" data-l="Precio"><b>${PC.q(p.precio)}</b></td>
              <td class="der" data-l="Le deja">${p.receta && !p.libre ? PC.q(p.precio - costo) : '—'}</td>
              <td class="acc"><button class="btn-icono" data-precio="${p.id}" title="Cambiar precio" aria-label="Cambiar precio">${PC.icono('lapiz')}</button></td>
            </tr>`;
          }).join('') : '';
        }).join('')}</tbody>
      </table></div>
    </div>`;
  PC.$('#buscar-pr').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    PC.$$('tr[data-buscar]', caja).forEach(tr => tr.classList.toggle('oculto', !!q && !tr.dataset.buscar.includes(q)));
    PC.$$('tr.grupo', caja).forEach(tr => tr.classList.toggle('oculto', !!q));
  };
  PC.$$('[data-precio]', caja).forEach(b => b.onclick = () => {
    const p = PC.producto(b.dataset.precio);
    PC.ventana({
      titulo: p.nombre, ancho: 420,
      cuerpo: `<label class="campo"><span>Nombre</span><input class="entrada" id="pr-n" maxlength="40" value="${PC.esc(p.nombre)}"></label>
        <label class="campo"><span>Precio${p.libre ? ' de la libra' : ''} (Q)</span><input class="entrada" id="pr-p" type="number" inputmode="decimal" min="0" step="0.5" value="${p.precio}"></label>
        <p class="nota-suave">Cambia en las ${PC.SUCURSALES.length} sucursales. Lo que ya se vendió no cambia.</p>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: w => {
        const nom = PC.$('#pr-n', w).value.trim();
        const pr = parseFloat(PC.$('#pr-p', w).value);
        if (!nom) { PC.aviso('Escriba el nombre', 'error'); return false; }
        if (!(pr > 0)) { PC.aviso('Escriba el precio', 'error'); return false; }
        const antes = p.precio;
        p.nombre = nom; p.precio = pr;
        PC.refrescar(); PC.aviso(antes !== pr ? nom + ': ' + PC.q(antes) + ' → ' + PC.q(pr) : 'Guardado');
      } }]
    });
    setTimeout(() => { const i = PC.$('#pr-p'); if (i) { i.focus(); i.select(); } }, 60);
  });
};

PC.semillaControl = (db, rnd) => {
  db.ajustes.conteos = db.ajustes.conteos || [];
  const difs = { centro: [0, 0, 0, -15, 0, 0, 5, 0, 0, 0, 0, 0, 0], calzada: [0, -40, 0, 0, 0, 0, 0, -10, 0, 0, 0, 0, 0], terminal: [0, 0, 0, 0, -25, 0, 0, 0, 0, 0, 0, -5, 0] };
  PC.SUCURSALES.forEach(sc => {
    for (let d = 1; d <= 13; d++) {
      const f = PC.diasAtras(d);
      if (sc.id === 'terminal' && d === 3) continue;
      const r = PC.resumenDia(sc.id, f);
      const dif = difs[sc.id][d - 1] || 0;
      db.cierres.push({ suc: sc.id, fecha: f, hora: '21:' + PC.pad(10 + Math.floor(rnd() * 40)), usuario: sc.id === 'centro' ? 'p3' : sc.id === 'calzada' ? 'p5' : 'p7', vendido: r.vendido, compras: r.comprasTotal, gastos: r.gastosTotal, quedo: r.quedo, esperado: r.efectivoEsperado, contado: PC.r2(r.efectivoEsperado + dif), pesado: 2.4, librasSistema: 2.5, propinas: r.propinas, propinasEntregadas: r.propinasEntregadas, eventos: r.eventosCobrado, seed: true });
    }
  });
  const marcar = (d, suc, k, fn) => { const vs = db.ventas.filter(v => v.suc === suc && v.fecha === PC.diasAtras(d)); const v = vs[Math.min(k, vs.length - 1)]; if (v) fn(v); };
  marcar(2, 'calzada', 5, v => Object.assign(v, { anulada: true, motivo: 'Se cobró dos veces', anuloPor: 'dueno', horaAnulada: v.hora }));
  marcar(5, 'centro', 12, v => Object.assign(v, { anulada: true, motivo: 'El cliente ya no quiso', anuloPor: 'dueno', horaAnulada: v.hora }));
  marcar(1, 'terminal', 3, v => Object.assign(v, { anulada: true, motivo: 'Error al marcar', anuloPor: 'dueno', horaAnulada: v.hora }));
  [[1, 'centro', 4], [3, 'calzada', 8], [6, 'terminal', 2]].forEach(([d, suc, k]) => marcar(d, suc, k, v => { v.descuento = PC.r2(v.subtotal * 0.1); v.total = v.subtotal - v.descuento + (v.propina || 0); v.autorizoDescuento = 'dueno'; }));
  db.ajustes.conteos.push({ suc: 'calzada', fecha: PC.diasAtras(2), hora: '20:40', insumo: 'carnitas', antes: 3.6, despues: 2.4, motivo: 'Conteo del día', usuario: 'p5' });
  db.ajustes.conteos.push({ suc: 'centro', fecha: PC.diasAtras(4), hora: '21:05', insumo: 'gaseosa', antes: 30, despues: 27, motivo: 'Conteo del día', usuario: 'p3' });
};

PC.nombreDe = id => { const u = PC.USUARIOS.find(x => x.id === id) || PC.db.personal.find(x => x.id === id); return u ? u.nombre : ''; };

PC.alertas = desde => {
  const hoy = PC.hoy();
  const a = [];
  const en = f => f >= desde && f <= hoy;
  PC.db.cierres.filter(c => en(c.fecha)).forEach(c => {
    const d = PC.r2((c.contado || 0) - (c.esperado || 0));
    if (Math.abs(d) >= 1) a.push({ tipo: d < 0 ? 'faltante' : 'sobrante', suc: c.suc, fecha: c.fecha, hora: c.hora, monto: Math.abs(d), titulo: (d < 0 ? 'Faltó ' : 'Sobró ') + PC.q(Math.abs(d)) + ' en la caja', det: 'Cierre de ' + PC.nombreDe(c.usuario) });
  });
  PC.SUCURSALES.forEach(s => {
    for (let k = 1; k <= 13; k++) {
      const f = PC.diasAtras(k);
      if (!en(f)) continue;
      if (!PC.db.cierres.some(c => c.suc === s.id && c.fecha === f) && PC.db.ventas.some(v => v.suc === s.id && v.fecha === f)) a.push({ tipo: 'sincierre', suc: s.id, fecha: f, hora: '', monto: 0, titulo: 'No se hizo el cierre', det: 'Hubo ventas ese día' });
    }
  });
  PC.db.ventas.filter(v => en(v.fecha) && v.anulada).forEach(v => a.push({ tipo: 'anulada', suc: v.suc, fecha: v.fecha, hora: v.horaAnulada || v.hora, monto: v.subtotal - (v.descuento || 0), titulo: 'Ticket ' + String(v.folio).padStart(5, '0') + ' anulado', det: (v.motivo || '') + (v.anuloPor ? ' · autorizó ' + PC.nombreDe(v.anuloPor) : '') }));
  PC.db.ventas.filter(v => en(v.fecha) && !v.anulada && v.descuento > 0).forEach(v => a.push({ tipo: 'descuento', suc: v.suc, fecha: v.fecha, hora: v.hora, monto: v.descuento, titulo: 'Descuento de ' + PC.q(v.descuento), det: 'Ticket ' + String(v.folio).padStart(5, '0') + (v.autorizoDescuento ? ' · autorizó ' + PC.nombreDe(v.autorizoDescuento) : '') }));
  (PC.db.traslados || []).filter(t => t.recibido && en(t.recibido.fecha) && PC.faltaTraslado(t) > 0).forEach(t => a.push({ tipo: 'envio', suc: t.a, fecha: t.recibido.fecha, hora: t.recibido.hora, monto: PC.faltaTraslado(t), titulo: 'No llegó todo de ' + PC.suc(t.de).corto, det: t.items.map((it, k) => { const f = it.cant - t.recibido.items[k].cant; return f > 0 ? 'faltan ' + PC.num(f) + PC.uni(PC.insumo(it.ins)) + ' ' + PC.insumo(it.ins).nombre.toLowerCase() : ''; }).filter(Boolean).join(', ') }));
  ((PC.db.ajustes && PC.db.ajustes.conteos) || []).filter(c => en(c.fecha) && c.despues < c.antes - 1e-9).forEach(c => { const i = PC.insumo(c.insumo); a.push({ tipo: 'conteo', suc: c.suc, fecha: c.fecha, hora: c.hora, monto: (c.antes - c.despues) * i.costo, titulo: 'Faltó ' + PC.num(c.antes - c.despues) + PC.uni(i) + ' de ' + i.nombre.toLowerCase(), det: c.motivo + ' · ' + PC.nombreDe(c.usuario) }); });
  return a.sort((x, y) => (y.fecha + y.hora) < (x.fecha + x.hora) ? -1 : 1);
};

PC.TIPOS_ALERTA = {
  faltante: ['Faltante de caja', 'dinero', 'rojo'], sobrante: ['Sobrante de caja', 'dinero', 'amarillo'], sincierre: ['Sin cierre', 'cuaderno', 'amarillo'],
  anulada: ['Anulado', 'x', 'rojo'], descuento: ['Descuento', 'propina', 'amarillo'], envio: ['Envío incompleto', 'camion', 'rojo'], conteo: ['Inventario', 'lista', 'amarillo']
};

PC.subControl = caja => {
  const per = PC.estado.periodoCtl || '7';
  const n = PC.PERIODOS.find(p => p[0] === per)[2];
  const filtro = PC.estado.sucCtl || '';
  const todas = PC.alertas(PC.diasAtras(n));
  const lista = todas.filter(x => !filtro || x.suc === filtro);
  const suma = t => lista.filter(x => t.includes(x.tipo)).reduce((a, x) => a + x.monto, 0);
  caja.innerHTML = `
    <div class="fila filtros-ctl">
      <div class="chips" role="group" aria-label="Periodo">${PC.PERIODOS.map(([id, nom]) => `<button class="chip ${per === id ? 'activo' : ''}" data-per="${id}" title="Ver ${nom.toLowerCase()}">${nom}</button>`).join('')}</div>
      <div class="chips" role="group" aria-label="Sucursal"><button class="chip ${!filtro ? 'activo' : ''}" data-sc="" title="Todas las sucursales">Todas</button>${PC.SUCURSALES.map(s => `<button class="chip ${filtro === s.id ? 'activo' : ''}" data-sc="${s.id}" title="Solo ${PC.esc(s.nombre)}">${PC.esc(s.corto)} <b class="tenue">${todas.filter(x => x.suc === s.id).length}</b></button>`).join('')}</div>
    </div>
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('dinero')}Faltó en caja</small><strong>${PC.q(suma(['faltante']))}</strong><span>${lista.filter(x => x.tipo === 'faltante').length} cierres con faltante</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('x')}Anulado</small><strong>${PC.q(suma(['anulada']))}</strong><span>${lista.filter(x => x.tipo === 'anulada').length} tickets</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('propina')}Descuentos</small><strong>${PC.q(suma(['descuento']))}</strong><span>${lista.filter(x => x.tipo === 'descuento').length} tickets</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('olla')}Mercadería perdida</small><strong>${PC.q(suma(['envio', 'conteo']))}</strong><span>Envíos y conteos</span></div>
    </div>
    <div class="tarjeta">
      <div class="tarjeta-cab"><h3>${lista.length ? lista.length + ' para revisar' : 'Todo en orden'}</h3>${lista.length > 10 ? `<div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-ctl" placeholder="Buscar" aria-label="Buscar"></label></div>` : ''}</div>
      <div class="tarjeta-cuerpo">${lista.length ? `<div class="alertas">${lista.map(x => { const t = PC.TIPOS_ALERTA[x.tipo]; return `<div class="alerta-fila" data-buscar="${PC.esc((x.titulo + ' ' + x.det + ' ' + PC.suc(x.suc).corto + ' ' + t[0]).toLowerCase())}">
        <i class="al-ico ${t[2]}">${PC.icono(t[1])}</i>
        <div><b>${PC.esc(x.titulo)}</b><small>${PC.esc(PC.suc(x.suc).corto)} · ${PC.diaRelativo(x.fecha) || PC.fechaCorta(x.fecha)}${x.hora ? ' ' + x.hora : ''}${x.det ? ' · ' + PC.esc(x.det) : ''}</small></div>
        <span class="etiqueta ${t[2] === 'rojo' ? 'et-rojo' : 'et-amarillo'}">${t[0]}</span>
      </div>`; }).join('')}</div>` : `<div class="vacio">${PC.icono('check')}<div>Nada raro en estos días</div></div>`}</div>
    </div>`;
  PC.$$('[data-per]', caja).forEach(b => b.onclick = () => { PC.estado.periodoCtl = b.dataset.per; PC.pintarVista(); });
  PC.$$('[data-sc]', caja).forEach(b => b.onclick = () => { PC.estado.sucCtl = b.dataset.sc; PC.pintarVista(); });
  const bus = PC.$('#buscar-ctl', caja);
  if (bus) bus.oninput = e => { const q = e.target.value.trim().toLowerCase(); PC.$$('[data-buscar]', caja).forEach(el => el.classList.toggle('oculto', !!q && !el.dataset.buscar.includes(q))); };
};
