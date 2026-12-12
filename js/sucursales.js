PC.precioLibra = () => (PC.producto('p1') || {}).precio || PC.PRECIO_LIBRA;

PC.uni = i => i.unidad === 'unidad' ? '' : ' ' + i.unidad;

PC.trasladosDe = suc => (PC.db.traslados || []).filter(t => !suc || t.de === suc || t.a === suc);
PC.porRecibir = suc => (PC.db.traslados || []).filter(t => t.a === suc && t.estado === 'camino');
PC.valorTraslado = items => items.reduce((a, it) => a + it.cant * ((PC.insumo(it.ins) || {}).costo || 0), 0);
PC.textoItems = items => items.map(it => { const i = PC.insumo(it.ins); return PC.num(it.cant) + ' ' + (i.unidad === 'unidad' ? '' : i.unidad + ' ') + i.nombre.toLowerCase(); }).join(' · ');
PC.puedeTraslados = () => PC.puede('cazo') || PC.puede('carne');

PC.LLEVA_ENVIO = [['moto', 'moto', 'Moto de la casa'], ['mototaxi', 'moto', 'Mototaxi'], ['taxi', 'camion', 'Taxi o pickup'], ['personal', 'usuario', 'Alguien del personal']];

PC.pagoEnvioTxt = t => {
  const e = t.envio;
  if (!e || !e.costo) return '';
  if (e.pagado) return 'Envío ' + PC.q(e.costo) + ' pagado' + (e.pagado.de === 'caja' ? ' de la caja de ' + PC.suc(e.pagado.suc).corto : ' por el administrador');
  return 'Envío ' + PC.q(e.costo) + ' por pagar';
};

PC.pagarEnvio = (t, de, suc) => {
  const e = t.envio;
  if (!e || !e.costo || e.pagado) return;
  const g = { id: PC.id('g'), suc, fecha: PC.hoy(), hora: PC.ahora(), cat: 'Envíos', desc: 'Envío ' + PC.suc(t.de).corto + ' → ' + PC.suc(t.a).corto, monto: e.costo, pagoDe: de === 'caja' ? 'caja' : 'dueno', traslado: t.id, usuario: PC.usuario().id };
  PC.db.gastos.push(g);
  e.pagado = { de, suc, fecha: g.fecha, hora: g.hora, gasto: g.id, usuario: PC.usuario().nombre };
};

PC.segPago = (nombre, actual, ops) => `<div class="seg seg-ancho" role="group" data-seg="${nombre}">${ops.map(([id, n, ic]) => `<button type="button" class="${actual === id ? 'activo' : ''}" data-segv="${id}" title="${n}">${ic ? PC.icono(ic) : ''}<span>${n}</span></button>`).join('')}</div>`;

PC.pagarEnvioVentana = t => {
  const st = { de: 'caja' };
  const { v } = PC.ventana({
    titulo: 'Pagar el envío', ancho: 440,
    cuerpo: `<div class="resumen-cobro cb-hero"><div class="l total"><span>${PC.esc(PC.suc(t.de).corto)} → ${PC.esc(PC.suc(t.a).corto)}</span><span>${PC.q(t.envio.costo)}</span></div></div>
      <span class="cb-paso-t">¿De dónde sale?</span>
      ${PC.segPago('de', st.de, [['caja', 'De la caja de ' + PC.suc(PC.sucActual()).corto, 'caja'], ['dueno', 'Lo pagó el administrador', 'usuario']])}
      <p class="nota-suave" style="margin-top:10px">Queda como gasto de «Envíos». Si sale de la caja, baja el efectivo del cierre.</p>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Pagar', icono: 'check', clase: 'btn-pri', accion: () => { PC.pagarEnvio(t, st.de, PC.sucActual()); PC.guardar(); PC.refrescar(); PC.aviso('Envío pagado'); } }]
  });
  PC.$$('[data-segv]', v).forEach(b => b.onclick = () => { st.de = b.dataset.segv; PC.$$('[data-segv]', v).forEach(x => x.classList.toggle('activo', x === b)); });
};

PC.formTraslado = () => {
  const de = PC.sucActual();
  const otras = PC.SUCURSALES.filter(s => s.id !== de);
  let a = otras[0].id;
  const filas = [{ ins: 'carnitas', cant: '' }];
  const ev = { lleva: 'moto', costo: 0, cuando: 'ahora', de: 'caja' };
  const opciones = sel => PC.GRUPOS_INSUMO.map(g => `<optgroup label="${PC.esc(g.nombre)}">${PC.db.insumos.filter(i => i.grupo === g.id).map(i => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${PC.esc(i.nombre)}</option>`).join('')}</optgroup>`).join('');
  const { v } = PC.ventana({
    titulo: 'Enviar desde ' + PC.suc(de).corto, ancho: 620, clase: 'ventana-llevar ventana-envio',
    cuerpo: `<section class="ll-sec"><h3 class="ll-t"><span class="vp-n">1</span>¿A qué sucursal?</h3>
        <div class="formas modos" id="tr-a">${otras.map(s => `<button class="forma ${s.id === a ? 'activo' : ''}" data-a="${s.id}" title="Enviar a ${PC.esc(s.nombre)}">${PC.icono('sucursal')}<span>${PC.esc(s.corto)}</span></button>`).join('')}</div></section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">2</span>¿Qué va?</h3>
        <div class="tr-filas" id="tr-filas"></div>
        <div class="tr-mas-fila"><button class="btn btn-sec btn-chico" id="tr-mas" title="Agregar otra cosa">${PC.icono('mas')}<span>Otra cosa</span></button><span class="tr-val">Vale <b id="tr-val">${PC.q(0)}</b></span></div></section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">3</span>¿Quién lo lleva?</h3>
        <div class="chips">${PC.LLEVA_ENVIO.map(([id, ic, n]) => `<button class="chip ${ev.lleva === id ? 'activo' : ''}" data-lleva="${id}" title="${n}">${PC.icono(ic)}<span>${n}</span></button>`).join('')}</div>
        <label class="campo" style="margin-top:10px"><span>Nombre o nota (opcional)</span><input class="entrada" id="tr-nota" maxlength="60" placeholder="Ej.: Don Beto"></label></section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">4</span>¿Cuánto cuesta el envío?</h3>
        <div class="chips">${[0, 10, 15, 20, 25].map(n => `<button class="chip ${ev.costo === n ? 'activo' : ''}" data-costo="${n}" title="${n ? PC.q(n) : 'Sin costo'}">${n ? PC.q(n) : 'Sin costo'}</button>`).join('')}<input class="entrada tr-costo" id="tr-costo" type="number" inputmode="decimal" min="0" step="1" placeholder="Otro" aria-label="Costo del envío en Q"></div>
        <div id="tr-pago" class="tr-pago oculto">
          <span class="cb-paso-t">¿Cuándo se paga?</span>
          ${PC.segPago('cuando', ev.cuando, [['ahora', 'Ya se pagó', 'check'], ['llegar', 'Se paga al llegar', 'reloj']])}
          <div id="tr-de"><span class="cb-paso-t" style="margin-top:12px">¿De dónde salió?</span>
          ${PC.segPago('de', ev.de, [['caja', 'De la caja', 'caja'], ['dueno', 'Lo pagó el administrador', 'usuario']])}</div>
        </div></section>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Enviar', icono: 'camion', clase: 'btn-pri', accion: w => {
      const items = filas.map(f => ({ ins: f.ins, cant: parseFloat(f.cant) || 0 })).filter(f => f.cant > 0);
      if (!items.length) { PC.aviso('Escriba cuánto va', 'error'); return false; }
      const falta = items.find(it => it.cant > PC.stock(de, it.ins) + 1e-9);
      if (falta) { const i = PC.insumo(falta.ins); PC.aviso('Solo hay ' + PC.num(Math.max(0, PC.stock(de, falta.ins))) + ' ' + (i.unidad === 'unidad' ? i.nombre.toLowerCase() : i.unidad + ' de ' + i.nombre.toLowerCase()), 'error'); return false; }
      items.forEach(it => { it.costo = PC.insumo(it.ins).costo; PC.mover(de, it.ins, -it.cant); });
      PC.db.traslados = PC.db.traslados || [];
      const t = { id: PC.id('t'), de, a, fecha: PC.hoy(), hora: PC.ahora(), usuario: PC.usuario().nombre, nota: PC.$('#tr-nota', w).value.trim(), lleva: ev.lleva, envio: ev.costo ? { costo: ev.costo } : null, items, estado: 'camino' };
      PC.db.traslados.push(t);
      if (ev.costo && ev.cuando === 'ahora') PC.pagarEnvio(t, ev.de, de);
      PC.refrescar(); PC.aviso('En camino a ' + PC.suc(a).corto);
    } }]
  });
  const pintar = () => {
    PC.$('#tr-filas', v).innerHTML = filas.map((f, k) => {
      const i = PC.insumo(f.ins);
      const hay = PC.stock(de, f.ins);
      const pasa = (parseFloat(f.cant) || 0) > hay + 1e-9;
      return `<div class="tr-ffila">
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
  PC.$$('[data-lleva]', v).forEach(b => b.onclick = () => { ev.lleva = b.dataset.lleva; PC.$$('[data-lleva]', v).forEach(x => x.classList.toggle('activo', x === b)); });
  const pagoVer = () => { PC.$('#tr-pago', v).classList.toggle('oculto', !ev.costo); PC.$('#tr-de', v).classList.toggle('oculto', ev.cuando !== 'ahora'); };
  PC.$$('[data-costo]', v).forEach(b => b.onclick = () => { ev.costo = Number(b.dataset.costo); PC.$('#tr-costo', v).value = ''; PC.$$('[data-costo]', v).forEach(x => x.classList.toggle('activo', x === b)); pagoVer(); });
  PC.$('#tr-costo', v).oninput = e => { ev.costo = Math.max(0, parseFloat(e.target.value) || 0); PC.$$('[data-costo]', v).forEach(x => x.classList.toggle('activo', !e.target.value && Number(x.dataset.costo) === ev.costo)); pagoVer(); };
  PC.$$('[data-seg]', v).forEach(g => PC.$$('[data-segv]', g).forEach(b => b.onclick = () => { ev[g.dataset.seg] = b.dataset.segv; PC.$$('[data-segv]', g).forEach(x => x.classList.toggle('activo', x === b)); pagoVer(); }));
  PC.$('#tr-mas', v).onclick = () => { filas.push({ ins: 'tortillas', cant: '' }); pintar(); };
  setTimeout(() => { const c = PC.$('[data-cant="0"]', v); if (c) c.focus(); }, 60);
};

PC.recibirTraslado = t => {
  const debe = t.envio && t.envio.costo && !t.envio.pagado;
  const rp = { de: 'caja' };
  const lleva = (PC.LLEVA_ENVIO.find(x => x[0] === t.lleva) || [])[2];
  const { v } = PC.ventana({
    titulo: 'Recibir de ' + PC.suc(t.de).corto, ancho: 540, clase: 'ventana-llevar ventana-envio',
    cuerpo: `<div class="tr-ruta-cab"><span class="vp-n">${PC.icono('camion')}</span><div><b>${PC.esc(PC.suc(t.de).corto)} → ${PC.esc(PC.suc(t.a).corto)}</b><small>Salió a las ${t.hora}${lleva ? ' · ' + lleva : ''}${t.nota ? ' · ' + PC.esc(t.nota) : ''}</small></div></div>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">1</span>¿Qué llegó?</h3>
      <div class="tr-recibe">${t.items.map((it, k) => { const i = PC.insumo(it.ins); return `<div class="tr-rec-fila">
        <span><b>${PC.esc(i.nombre)}</b><small>Salió ${PC.num(it.cant)}${PC.uni(i)}</small></span>
        <input class="entrada" data-lleg="${k}" type="number" inputmode="decimal" min="0" step="0.5" value="${it.cant}" aria-label="Llegó">
        <small class="tr-dif" id="dif-${k}"></small>
      </div>`; }).join('')}</div></section>
      ${debe ? `<section class="ll-sec"><h3 class="ll-t"><span class="vp-n">2</span>Pagar el envío · ${PC.q(t.envio.costo)}</h3>
        ${PC.segPago('rde', rp.de, [['caja', 'De la caja', 'caja'], ['dueno', 'Lo pagó el administrador', 'usuario'], ['despues', 'Después', 'reloj']])}</section>` : t.envio && t.envio.pagado ? `<p class="ll-nota">${PC.icono('check')}<span>${PC.esc(PC.pagoEnvioTxt(t))}</span></p>` : ''}`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Recibir', icono: 'check', clase: 'btn-pri', accion: w => {
      const lleg = PC.$$('[data-lleg]', w).map(x => Math.max(0, parseFloat(x.value) || 0));
      lleg.forEach((c, k) => PC.mover(t.a, t.items[k].ins, c));
      t.estado = 'recibido';
      if (debe && rp.de !== 'despues') PC.pagarEnvio(t, rp.de, t.a);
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
  PC.$$('[data-seg="rde"] [data-segv]', v).forEach(b => b.onclick = () => { rp.de = b.dataset.segv; PC.$$('[data-seg="rde"] [data-segv]', v).forEach(x => x.classList.toggle('activo', x === b)); });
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
    <div class="ex-cab">
      <h2>Envíos</h2>
      <div class="acciones">${ts.length > 10 ? `<label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-tr" placeholder="Buscar" aria-label="Buscar envío"></label>` : ''}${PC.puedeTraslados() ? `<button class="btn btn-pri btn-chico" id="tr-nuevo" title="Mandar carne o insumos a otra sucursal">${PC.icono('mas')}<span>Enviar</span></button>` : ''}</div>
    </div>
    ${ts.length ? `<div class="ex-grupos">${[['camino', 'En camino', 'camion'], ['falto', 'Con diferencia', 'alerta'], ['bien', 'Recibidos', 'check']].map(([k, nom, ic]) => {
      const fs = ts.filter(t => (t.estado === 'camino' ? 'camino' : PC.faltaTraslado(t) > 0 ? 'falto' : 'bien') === k);
      return fs.length ? `<section class="ex-grupo k-${k}"><h3>${PC.icono(ic)}<span>${nom}</span><span class="cp-n">${fs.length}</span></h3><ul class="ex-lista">${fs.map(t => {
        const f = PC.faltaTraslado(t);
        const puede = t.estado === 'camino' && (t.a === PC.sucActual() || PC.esDueno());
        return `<li class="tr-fila k-${k}" data-buscar="${PC.esc((PC.suc(t.de).corto + ' ' + PC.suc(t.a).corto + ' ' + PC.textoItems(t.items)).toLowerCase())}">
          <span class="tr-ruta"><b>${PC.esc(PC.suc(t.de).corto)} → ${PC.esc(PC.suc(t.a).corto)}</b><small>${PC.esc(PC.textoItems(t.items))}</small>${t.envio && t.envio.costo ? `<small class="tr-pago-et ${t.envio.pagado ? 'ok' : 'debe'}">${PC.icono(t.envio.pagado ? 'check' : 'dinero')}${PC.esc(PC.pagoEnvioTxt(t))}</small>` : ''}</span>
          <span class="tr-cuando">${PC.icono('calendario')}${PC.diaRelativo(t.fecha) || PC.diaCorto(t.fecha)} · ${t.hora}</span>
          <span class="tr-est">${k === 'camino' ? '<span class="etiqueta et-naranja">En camino</span>' : k === 'falto' ? `<span class="etiqueta et-rojo">Faltó ${PC.q(f)}</span>` : '<span class="etiqueta et-verde">Completo</span>'}</span>
          <span class="tr-valor"><b>${PC.q(PC.valorTraslado(t.items))}</b></span>
          <span class="tr-acc">${puede ? `<button class="btn btn-sec btn-chico" data-recibir="${t.id}" title="Contar lo que llegó">${PC.icono('check')}<span>Recibir</span></button>` : ''}${t.estado !== 'camino' && t.envio && t.envio.costo && !t.envio.pagado ? `<button class="btn btn-sec btn-chico" data-pagar-tr="${t.id}" title="Pagar el envío">${PC.icono('dinero')}<span>Pagar envío</span></button>` : ''}</span>
          <button class="btn-icono tr-ojo" data-ver-tr="${t.id}" title="Ver el detalle" aria-label="Ver el detalle">${PC.icono('ojo')}</button>
        </li>`;
      }).join('')}</ul></section>` : '';
    }).join('')}</div>` : `<div class="vacio">${PC.icono('camion')}<div>Sin envíos</div></div>`}`;
  const nb = PC.$('#tr-nuevo', caja);
  if (nb) nb.onclick = PC.formTraslado;
  const bus = PC.$('#buscar-tr', caja);
  if (bus) bus.oninput = e => { const q = e.target.value.trim().toLowerCase(); PC.$$('li[data-buscar]', caja).forEach(li => li.classList.toggle('oculto', !!q && !li.dataset.buscar.includes(q))); PC.$$('.ex-grupo', caja).forEach(g => g.classList.toggle('oculto', !PC.$$('li[data-buscar]:not(.oculto)', g).length)); };
  PC.conectarRecibir(caja);
  PC.$$('[data-pagar-tr]', caja).forEach(b => b.onclick = () => PC.pagarEnvioVentana(PC.db.traslados.find(x => x.id === b.dataset.pagarTr)));
  PC.$$('[data-ver-tr]', caja).forEach(b => b.onclick = () => {
    const t = PC.db.traslados.find(x => x.id === b.dataset.verTr);
    PC.ventana({
      titulo: PC.suc(t.de).corto + ' → ' + PC.suc(t.a).corto, ancho: 480,
      cuerpo: `<div class="lineas-costo">${t.items.map((it, k) => { const i = PC.insumo(it.ins); const ll = t.recibido ? t.recibido.items[k].cant : null; return `<div class="l"><span>${PC.esc(i.nombre)}<span class="sub">Salió ${PC.num(it.cant)}${PC.uni(i)}${ll != null ? ' · llegó ' + PC.num(ll) : ''}</span></span><b class="${ll != null && ll < it.cant ? 'falto' : ''}">${ll != null && ll < it.cant ? 'Faltan ' + PC.num(it.cant - ll) : ll != null ? 'Completo' : 'En camino'}</b></div>`; }).join('')}</div>
        ${t.envio && t.envio.costo ? `<p class="ll-nota">${PC.icono(t.envio.pagado ? 'check' : 'dinero')}<span>${PC.esc(PC.pagoEnvioTxt(t))}${t.envio.pagado ? ' · ' + PC.fechaCorta(t.envio.pagado.fecha) + ' ' + t.envio.pagado.hora : ''}</span></p>` : ''}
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
    const x = { id: PC.id('t'), de, a, fecha: f, hora, usuario: 'Doña Marta', nota: nota || '', lleva: /moto/i.test(nota || '') ? 'moto' : /taxi/i.test(nota || '') ? 'taxi' : 'personal', envio: /taxi/i.test(nota || '') ? { costo: 20 } : /moto/i.test(nota || '') ? { costo: 10 } : null, items: it, estado: llego ? 'recibido' : 'camino' };
    if (x.envio && llego && d > 1) x.envio.pagado = { de: 'caja', suc: de, fecha: f, hora, gasto: null, usuario: 'Doña Marta' };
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
  const g = PC.estado.gan || (PC.estado.gan = { tipo: 'dia', ref: PC.hoy() });
  const per = PC.periodoGan(g.tipo, g.ref);
  cont.innerHTML = `
    <div class="cabeza"><div><h1>${per.titulo}</h1><p>${per.sub} · las ${PC.SUCURSALES.length} sucursales</p></div></div>
    <div id="atencion"></div>
    <div id="sub"></div>`;
  PC.franjaAtencion(PC.$('#atencion', cont));
  PC.subResumenSuc(PC.$('#sub', cont), per);
};

PC.franjaAtencion = caja => {
  const envios = (PC.db.traslados || []).filter(t => t.estado === 'camino').map(t => ({
    tipo: 'envio', suc: t.a, rojo: false, ico: 'camion',
    titulo: 'Le llega un envío a ' + PC.suc(t.a).corto,
    det: 'De ' + PC.suc(t.de).corto + ' · ' + t.items.map(it => PC.num(it.cant) + PC.uni(PC.insumo(it.ins)) + ' ' + PC.insumo(it.ins).nombre.toLowerCase()).join(', ')
  }));
  const recientes = PC.alertas(PC.diasAtras(1)).map(x => { const t = PC.TIPOS_ALERTA[x.tipo]; return { tipo: x.tipo, suc: x.suc, rojo: t[2] === 'rojo', ico: t[1], titulo: x.titulo, det: PC.suc(x.suc).corto + ' · ' + (PC.diaRelativo(x.fecha) || PC.fechaCorta(x.fecha)) + (x.hora ? ' ' + x.hora : '') + (x.det ? ' · ' + x.det : '') }; });
  const lista = [...recientes.filter(x => x.rojo), ...envios, ...recientes.filter(x => !x.rojo)].slice(0, 4);
  const total = PC.alertas(PC.diasAtras(6)).length;
  caja.innerHTML = `
    <section class="tarjeta atencion ${lista.length ? '' : 'en-orden'}" aria-label="Pide su atención">
      <div class="tarjeta-cab"><h3>${lista.length ? 'Pide su atención' : 'Todo en orden'}</h3>${total ? `<div class="acciones"><a class="btn btn-sec btn-chico" href="#/revisar" title="Ver todo lo de los últimos 7 días">${PC.icono('alerta')}<span>Revisar ${total}</span></a></div>` : ''}</div>
      ${lista.length ? `<div class="alertas">${lista.map((x, k) => `<button class="alerta-fila atn" data-atn="${k}" title="${x.tipo === 'envio' ? 'Ver los envíos' : 'Revisar ' + PC.esc(PC.suc(x.suc).corto)}">
        <i class="al-ico ${x.rojo ? 'rojo' : 'amarillo'}">${PC.icono(x.ico)}</i>
        <div><b>${PC.esc(x.titulo)}</b><small>${PC.esc(x.det)}</small></div>
        ${PC.icono('flecha', 'atn-ir')}
      </button>`).join('')}</div>` : `<div class="vacio">${PC.icono('check')}<div>Nada pendiente de hoy ni de ayer</div></div>`}
    </section>`;
  PC.$$('[data-atn]', caja).forEach(b => b.onclick = () => {
    const x = lista[Number(b.dataset.atn)];
    if (x.tipo === 'envio') { PC.estado.sub.cazo = 'envios'; location.hash = '#/cazo'; return; }
    PC.estado.sucCtl = x.suc; PC.estado.periodoCtl = '7';
    location.hash = '#/revisar';
  });
};

PC.vistas.revisar = cont => {
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Revisar</h1><p>Faltantes, anulados, descuentos, cierres y envíos</p></div></div>
    <div id="sub"></div>`;
  PC.subControl(PC.$('#sub', cont));
};

PC.vistas.ajustes = cont => {
  const sub = PC.estado.sub.ajustes || 'precios';
  const tabs = [['precios', 'menu', 'Menú y precios', 'Un precio para las tres sucursales'], ['permisos', 'candado', 'Lo que ve cada quien', 'Qué puede abrir cada persona con su PIN'], ['sucs', 'sucursal', 'Sucursales', 'Dirección, mesas y fondo de caja'], ['fijos', 'cuaderno', 'Gastos fijos', 'Alquiler, luz, agua e internet de cada mes'], ['bancos', 'banco', 'Bancos', 'Las cuentas con las que paga el administrador'], ['pantalla', 'luna', 'Pantalla', 'Claro u oscuro para todos los aparatos']];
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Ajustes</h1><p>Se cambian poco y valen para las ${PC.SUCURSALES.length} sucursales</p></div></div>
    <div class="subtabs">${tabs.map(([id, ic, n, t]) => `<button class="chip ${sub === id ? 'activo' : ''}" data-sub="${id}" title="${t}">${PC.icono(ic)}<span>${n}</span></button>`).join('')}</div>
    <div id="sub"></div>`;
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => PC.irSub('ajustes', b.dataset.sub));
  const caja = PC.$('#sub', cont);
  ({ precios: PC.subPrecios, permisos: PC.subPermisos, sucs: PC.subSucs, fijos: PC.subFijos, bancos: PC.subBancos, pantalla: PC.subPantalla })[sub](caja);
};

PC.NOMBRES_PERMISO = () => Object.fromEntries([['mesero', 'Mesas'], ...PC.PERMISOS]);

PC.subPermisos = caja => {
  const nom = PC.NOMBRES_PERMISO();
  const gente = PC.db.personal.filter(p => p.activo !== false);
  const AREAS = [['caja', 'Vender', 'caja'], ['mesero', 'Mesas', 'mesa'], ['cocina', 'Cocina', 'cocina'], ['carne', 'Carne', 'olla'], ['compras', 'Compras', 'compras'], ['cazo', 'Inventario', 'bascula'], ['personal', 'Personal', 'usuario'], ['eventos', 'Eventos', 'regalo'], ['cierre', 'Cierre', 'cuaderno']];
  const tarjeta = (p, sc) => {
    const base = PC.ROLES[p.tipo] || [];
    const extra = p.permisos || [];
    const n = AREAS.filter(([id]) => base.includes(id) || extra.includes(id)).length;
    return `<article class="pm-tarjeta" data-buscar="${PC.esc((p.nombre + ' ' + p.puesto + ' ' + sc.corto).toLowerCase())}">
      <header class="pm-cab">
        <span class="pm-avatar">${PC.esc(p.nombre.slice(0, 1))}</span>
        <span class="pm-quien"><b>${PC.esc(p.nombre)}</b><small>${PC.esc(p.puesto)} · abre ${n} de ${AREAS.length}</small></span>
        <button class="btn-icono" data-perm="${p.id}" title="Cambiar lo que puede abrir ${PC.esc(p.nombre)}" aria-label="Cambiar lo que puede abrir ${PC.esc(p.nombre)}">${PC.icono('lapiz')}</button>
      </header>
      <ul class="pm-areas">${AREAS.map(([id, nom, ico]) => {
        const k = base.includes(id) ? 'si' : extra.includes(id) ? 'extra' : 'no';
        return `<li class="pm-area ${k}" title="${nom}: ${k === 'si' ? 'viene con su puesto' : k === 'extra' ? 'se lo dio usted' : 'no lo abre'}">${PC.icono(k === 'no' ? ico : 'check')}<span>${nom}</span></li>`;
      }).join('')}</ul>
    </article>`;
  };
  caja.innerHTML = `
    <div class="pm-barra"><h3>${gente.length} personas</h3><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-pm" placeholder="Buscar" aria-label="Buscar persona"></label></div>
    <div class="pm-leyenda"><span class="pm-area si">${PC.icono('check')}<span>Con su puesto</span></span><span class="pm-area extra">${PC.icono('check')}<span>Se lo dio usted</span></span><span class="pm-area no">${PC.icono('x')}<span>No lo abre</span></span></div>
    ${PC.SUCURSALES.map(sc => {
      const ps = gente.filter(p => p.suc === sc.id);
      return ps.length ? `<section class="pm-suc"><h4 class="pm-suc-tit">${PC.icono('sucursal')}${PC.esc(sc.corto)}</h4><div class="pm-grid">${ps.map(p => tarjeta(p, sc)).join('')}</div></section>` : '';
    }).join('')}`;
  PC.$('#buscar-pm', caja).oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    PC.$$('.pm-tarjeta', caja).forEach(t => t.classList.toggle('oculto', !!q && !t.dataset.buscar.includes(q)));
    PC.$$('.pm-suc', caja).forEach(g => g.classList.toggle('oculto', !PC.$('.pm-tarjeta:not(.oculto)', g)));
  };
  PC.$$('[data-perm]', caja).forEach(b => b.onclick = () => {
    const p = PC.persona(b.dataset.perm);
    PC.ventana({
      titulo: 'Lo que abre ' + p.nombre, ancho: 480,
      cuerpo: `<p class="texto-ventana">${PC.esc(p.puesto)} · ${PC.esc(PC.suc(p.suc).corto)}. Lo que viene con su puesto no se puede quitar.</p><div id="pm-perm">${PC.permisosHTML(p.tipo, p.permisos)}</div>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
        p.permisos = PC.$$('#pm-perm input:checked:not(:disabled)', v).map(x => x.value);
        PC.refrescar(); PC.aviso('Guardado lo que abre ' + p.nombre);
      } }]
    });
  });
};

PC.subPantalla = caja => {
  const t = PC.tema();
  const col = PC.color();
  caja.innerHTML = `
    <div class="tarjeta pantalla-tarjeta">
      <h3 class="pt-tit">Color del sistema</h3>
      <div class="color-ops" role="radiogroup" aria-label="Color del sistema">${PC.COLORES.map(([id, n, hex]) => `<button class="color-op ${col === id ? 'activo' : ''}" role="radio" aria-checked="${col === id}" data-color-op="${id}" title="${n}">
        <span class="color-muestra" style="--m:${hex}" aria-hidden="true">${col === id ? PC.icono('check') : ''}</span>
        <b>${n}</b>
      </button>`).join('')}</div>
      <h3 class="pt-tit">Día o noche</h3>
      <div class="dia-noche" role="radiogroup" aria-label="Día o noche">
        <button class="${t === 'claro' ? 'activo' : ''}" role="radio" aria-checked="${t === 'claro'}" data-tema-op="claro" title="Fondo claro, para el día y lugares con mucha luz">${PC.icono('sol')}<span>Día</span></button>
        <button class="${t === 'oscuro' ? 'activo' : ''}" role="radio" aria-checked="${t === 'oscuro'}" data-tema-op="oscuro" title="Fondo oscuro, para la noche">${PC.icono('luna')}<span>Noche</span></button>
      </div>
    </div>
    <p class="nota-suave" style="margin-top:12px">Vale para caja, meseros y cocina de las ${PC.SUCURSALES.length} sucursales. El logo no cambia.</p>`;
  PC.$$('[data-color-op]', caja).forEach(b => b.onclick = () => { PC.ponerColor(b.dataset.colorOp); PC.aviso('Color ' + PC.COLORES.find(c => c[0] === b.dataset.colorOp)[1] + ' para todos'); });
  PC.$$('[data-tema-op]', caja).forEach(b => b.onclick = () => { PC.ponerTema(b.dataset.temaOp); PC.aviso(b.dataset.temaOp === 'oscuro' ? 'Pantalla de noche para todos' : 'Pantalla de día para todos'); });
};

PC.subFijos = caja => {
  const fijos = PC.db.fijos || (PC.db.fijos = []);
  const porSuc = PC.SUCURSALES.map(sc => ({ sc, lista: fijos.filter(f => f.suc === sc.id) }));
  const total = fijos.reduce((a, f) => a + f.monto, 0);
  caja.innerHTML = `
    <div class="fijos-resumen tarjeta"><div><small>Al mes, las ${PC.SUCURSALES.length}</small><strong>${PC.q(total)}</strong></div><div><small>Por día</small><strong>${PC.q(total / 30)}</strong></div><p class="nota-suave">La ganancia real los reparte entre los días del mes.</p></div>
    <div class="fijos-grid">${porSuc.map(({ sc, lista }) => `
      <div class="tarjeta">
        <div class="tarjeta-cab fj-cab"><h3>${PC.esc(sc.corto)}</h3><span class="fj-total"><b>${PC.q(lista.reduce((a, f) => a + f.monto, 0))}</b><small>al mes</small></span></div>
        <div class="tarjeta-cuerpo">${lista.length ? `<ul class="fj-lista">${lista.slice().sort((x, y) => x.dia - y.dia || y.monto - x.monto).map(f => `<li class="fj-fila">
            <span class="fj-dia"><small>Día</small><b>${f.dia}</b></span>
            <span class="fj-txt"><b>${PC.esc(f.nombre)}</b><small>${f.cat && f.cat !== f.nombre ? PC.esc(f.cat) + ' · ' : ''}${PC.q(f.monto / 30)} al día</small></span>
            <b class="fj-monto">${PC.q(f.monto)}</b>
            <button class="btn-icono" data-fijo="${f.id}" title="Cambiar ${PC.esc(f.nombre)}" aria-label="Cambiar ${PC.esc(f.nombre)}">${PC.icono('lapiz')}</button>
          </li>`).join('')}</ul>` : `<p class="tenue">Sin gastos fijos</p>`}</div>
        <div class="tarjeta-pie"><button class="btn btn-sec btn-chico" data-fijo-nuevo="${sc.id}" title="Agregar un gasto fijo a ${PC.esc(sc.corto)}">${PC.icono('mas')}<span>Agregar</span></button></div>
      </div>`).join('')}</div>`;
  const editarFijo = (f, suc) => {
    const nuevo = !f;
    const x = f || { suc, nombre: '', cat: 'Alquiler', monto: 0, dia: 1 };
    PC.ventana({
      titulo: nuevo ? 'Nuevo gasto fijo · ' + PC.suc(suc).corto : x.nombre, ancho: 460,
      cuerpo: `<label class="campo"><span>Nombre</span><input class="entrada" id="fj-nom" maxlength="40" value="${PC.esc(x.nombre)}" placeholder="Ej.: Alquiler del local"></label>
        <div class="fila-campos">
          <label class="campo"><span>Monto al mes (Q)</span><input class="entrada" id="fj-monto" type="number" inputmode="decimal" min="0" step="10" value="${x.monto || ''}"></label>
          <label class="campo"><span>Día que se paga</span><input class="entrada" id="fj-dia" type="number" inputmode="numeric" min="1" max="28" step="1" value="${x.dia}"></label>
        </div>
        <label class="campo"><span>Tipo de gasto</span><select class="entrada" id="fj-cat">${['Alquiler', 'Luz', 'Agua', 'Internet', 'Mantenimiento', 'Varios'].map(c => `<option ${c === x.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`,
      botones: [
        ...(nuevo ? [] : [{ texto: 'Quitar', icono: 'basura', clase: 'btn-sec', accion: () => { PC.db.fijos = PC.db.fijos.filter(y => y !== f); PC.refrescar(); PC.aviso('Gasto fijo quitado'); } }]),
        { texto: 'Cancelar', clase: 'btn-sec' },
        { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
          const nombre = PC.$('#fj-nom', v).value.trim();
          const monto = parseFloat(PC.$('#fj-monto', v).value);
          const dia = parseInt(PC.$('#fj-dia', v).value, 10);
          if (!nombre) { PC.aviso('Escriba el nombre', 'error'); return false; }
          if (!(monto > 0)) { PC.aviso('Escriba el monto', 'error'); return false; }
          if (!(dia >= 1 && dia <= 28)) { PC.aviso('El día va del 1 al 28', 'error'); return false; }
          Object.assign(x, { nombre, monto, dia, cat: PC.$('#fj-cat', v).value });
          if (nuevo) { x.id = PC.id('f'); PC.db.fijos.push(x); }
          PC.refrescar(); PC.aviso(nuevo ? 'Gasto fijo agregado' : 'Gasto fijo cambiado');
        } }
      ]
    });
  };
  PC.$$('[data-fijo]', caja).forEach(b => b.onclick = () => editarFijo(fijos.find(f => f.id === b.dataset.fijo)));
  PC.$$('[data-fijo-nuevo]', caja).forEach(b => b.onclick = () => editarFijo(null, b.dataset.fijoNuevo));
};

PC.subSucs = caja => {
  caja.innerHTML = `
    <div class="sc-grid">${PC.SUCURSALES.map(sc => `<article class="sc-tarjeta">
      <header class="sc-cab"><span class="sc-ico">${PC.icono('sucursal')}</span><h3>${PC.esc(sc.corto)}</h3><button class="btn-icono" data-suc-ed="${sc.id}" title="Cambiar los datos de ${PC.esc(sc.corto)}" aria-label="Cambiar los datos de ${PC.esc(sc.corto)}">${PC.icono('lapiz')}</button></header>
      <div class="sc-cuerpo">
        <p class="sc-dir">${PC.icono('mapa')}<span>${PC.esc(sc.dir)}</span></p>
        <div class="sc-mesas"><small>${sc.mesas} ${sc.mesas === 1 ? 'mesa' : 'mesas'}</small><div class="sc-mesitas">${Array.from({ length: sc.mesas }, (_, k) => `<span>${k + 1}</span>`).join('')}</div></div>
        <p class="sc-fondo">${PC.icono('dinero')}<span>Fondo de caja</span><b>${PC.q(sc.fondo)}</b></p>
        <p class="sc-fondo">${PC.icono('regalo')}<span>Eventos en el local</span><b>${sc.eventos ? 'Sí' : 'No'}</b></p>
      </div>
    </article>`).join('')}</div>
    <div class="tarjeta sc-lleva"><div class="tarjeta-cuerpo"><span class="sc-ico">${PC.icono('moto')}</span><div><small>Los eventos que se llevan o se recogen los atiende</small><b>${PC.esc(PC.suc(PC.sucQueLleva(PC.db)).nombre)}</b></div><button class="btn-icono" id="sc-lleva-ed" title="Cambiar la sucursal que atiende los eventos" aria-label="Cambiar la sucursal que atiende los eventos">${PC.icono('lapiz')}</button></div></div>
    <p class="nota-suave" style="margin-top:12px">El fondo de caja es el efectivo con que abre cada día. Se usa en el cierre.</p>`;
  PC.$('#sc-lleva-ed', caja).onclick = () => PC.ventana({
    titulo: 'Eventos que se llevan o se recogen', ancho: 440,
    cuerpo: `<label class="campo"><span>Los atiende</span><select class="entrada" id="sl-suc">${PC.SUCURSALES.map(s => `<option value="${s.id}" ${s.id === PC.sucQueLleva(PC.db) ? 'selected' : ''}>${PC.esc(s.nombre)}</option>`).join('')}</select></label>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => { PC.db.ajustes.sucEventos = PC.$('#sl-suc', v).value; PC.refrescar(); PC.aviso('Guardado'); } }]
  });
  PC.$$('[data-suc-ed]', caja).forEach(b => b.onclick = () => {
    const sc = PC.suc(b.dataset.sucEd);
    const ocupadas = PC.db.cuentas.filter(c => c.suc === sc.id && c.tipo === 'mesa').map(c => c.mesa || 0);
    const minimo = Math.max(1, ...ocupadas);
    PC.ventana({
      titulo: sc.nombre, ancho: 460,
      cuerpo: `<label class="campo"><span>Dirección</span><input class="entrada" id="sd-dir" maxlength="80" value="${PC.esc(sc.dir)}"></label>
        <div class="fila-campos">
          <label class="campo"><span>Mesas</span><input class="entrada" id="sd-mesas" type="number" inputmode="numeric" min="${minimo}" max="40" step="1" value="${sc.mesas}"></label>
          <label class="campo"><span>Fondo de caja (Q)</span><input class="entrada" id="sd-fondo" type="number" inputmode="decimal" min="0" step="50" value="${sc.fondo}"></label>
        </div>
        <label class="casilla"><input type="checkbox" id="sd-ev" ${sc.eventos ? 'checked' : ''}> Tiene espacio para eventos en el local</label>
        ${minimo > 1 ? `<p class="nota-suave">La mesa ${minimo} tiene cuenta abierta: no puede quedar con menos de ${minimo} mesas.</p>` : ''}`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
        const dir = PC.$('#sd-dir', v).value.trim();
        const mesas = parseInt(PC.$('#sd-mesas', v).value, 10);
        const fondo = parseFloat(PC.$('#sd-fondo', v).value);
        if (!dir) { PC.aviso('Escriba la dirección', 'error'); return false; }
        if (!(mesas >= minimo && mesas <= 40)) { PC.aviso('Las mesas van de ' + minimo + ' a 40', 'error'); return false; }
        if (!(fondo >= 0)) { PC.aviso('Escriba el fondo de caja', 'error'); return false; }
        PC.db.ajustes.sucs = PC.db.ajustes.sucs || {};
        PC.db.ajustes.sucs[sc.id] = { dir, mapa: dir === sc.dir ? sc.mapa : dir + ', Guatemala', mesas, fondo, eventos: PC.$('#sd-ev', v).checked };
        PC.aplicarSucs(PC.db);
        PC.refrescar(); PC.aviso('Datos de ' + sc.corto + ' guardados');
      } }]
    });
  });
};

PC.compara = (a, b, nombre, sinDatos) => {
  if (sinDatos) return `<span class="comp">Sin datos de ${nombre}</span>`;
  const d = PC.r2(a - b);
  if (Math.abs(d) < 0.5) return `<span class="comp">Igual que ${nombre}</span>`;
  const pct = Math.abs(b) >= 1 ? ' · ' + Math.round(Math.abs(d / b) * 100) + ' %' : '';
  return `<span class="comp ${d > 0 ? 'sube' : 'baja'}">${PC.icono('flecha', 'comp-flecha')}${d > 0 ? 'Q ' + PC.num2(d) + ' más' : 'Q ' + PC.num2(-d) + ' menos'}${pct}<small> que ${nombre}</small></span>`;
};

PC.num2 = n => PC.q(n).replace(/^-?Q\s?/, '').replace(/^-/, '');

PC.subResumenSuc = (caja, per) => {
  const g = PC.estado.gan;
  const hoy = PC.hoy();
  const t = PC.ganancia(null, per.desde, per.hasta);
  const a = PC.ganancia(null, per.ant.desde, per.ant.hasta);
  const menos = (n, v, ico, titulo) => `<div class="l" title="${titulo || ''}"><span>${PC.icono(ico)}${n}</span><span>− ${PC.q(v)}</span></div>`;
  const signo = v => `<span class="${v < 0 ? 'falto' : ''}">${PC.q(v)}</span>`;
  const varios = t.dias.length > 1;
  const maxD = Math.max(1, ...t.dias.map(d => Math.abs(d.real)));
  const datos = PC.SUCURSALES.map(s => {
    const x = PC.ganancia(s.id, per.desde, per.hasta);
    const cuentas = PC.db.cuentas.filter(c => c.suc === s.id);
    return {
      s, x, cierre: PC.db.cierres.find(c => c.suc === s.id && c.fecha === hoy),
      ahora: PC.db.asistencia.filter(z => z.suc === s.id && z.fecha === hoy && z.entra && !z.sale).length,
      mesas: cuentas.filter(c => c.tipo === 'mesa').length, llevar: cuentas.filter(c => c.tipo !== 'mesa').length,
      cocina: PC.comandasDe(s.id).filter(k => !k.listo).length, camino: PC.porRecibir(s.id).length, carne: PC.stock(s.id, 'carnitas')
    };
  });
  const maxV = Math.max(1, ...datos.map(d => d.x.vendido + d.x.eventos));
  const mejor = datos.slice().sort((p, q) => q.x.real - p.x.real)[0];
  const esHoy = per.hasta === hoy;
  const puedeSig = per.sig <= hoy;
  const picker = '';
  caja.innerHTML = `
    <div class="gan-barra">
      <div class="seg" role="group" aria-label="Periodo">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(([id, n]) => `<button class="${g.tipo === id ? 'activo' : ''}" data-gtipo="${id}" title="Ver por ${n.toLowerCase()}">${n}</button>`).join('')}</div>
      <div class="gan-nav">
        <button class="btn-icono" id="gan-ant" title="Ver el periodo anterior" aria-label="Periodo anterior">${PC.icono('atras')}</button>
        <button class="gan-fecha" id="gan-fecha" title="Elegir otra fecha">${PC.icono('calendario')}<span>${per.titulo}</span>${picker}</button>
        <button class="btn-icono" id="gan-sig" title="Ver el periodo siguiente" aria-label="Periodo siguiente" ${puedeSig ? '' : 'disabled'}>${PC.icono('flecha')}</button>
        ${esHoy ? '' : `<button class="btn btn-sec btn-chico" id="gan-hoy" title="Volver a hoy">Volver a hoy</button>`}
      </div>
    </div>
    <div class="gan-grid">
      <article class="tarjeta gan-card gan-real">
        <div class="gan-cab"><h3>${PC.icono('grafica')}Ganancia real</h3><span class="etiqueta et-naranja">Con todo</span></div>
        <strong class="gan-monto ${t.real < 0 ? 'falto' : ''}">${PC.q(t.real)}</strong>
        ${PC.compara(t.real, a.real, per.ant.nombre, a.sinDatos)}
        <div class="lineas-costo gan-lineas">
          <div class="l"><span>${PC.icono('dinero')}Vendido${t.eventos ? ' y eventos' : ''}</span><span>${PC.q(t.vendido + t.eventos)}</span></div>
          ${menos('Compras', t.compras, 'compras')}
          ${menos('Gastos del negocio', t.gastos, 'lista', 'Bolsas, transporte, limpieza y lo demás')}
          ${menos('Personal', t.personal, 'equipo', 'Sueldos, IGSS patronal, bonificación y la parte de aguinaldo y bono 14')}
          ${menos('Fijos del mes', t.fijos, 'sucursal', 'Alquiler, luz, agua e internet repartidos por día')}
          <div class="l total"><span>Ganó</span>${signo(t.real)}</div>
        </div>
        <p class="gan-nota">${esHoy && g.tipo === 'dia' ? '<b>El día sigue:</b> ya se anotaron las compras de la mañana y faltan ventas. ' : ''}Sueldos, IGSS, aguinaldo, bono 14, alquiler y luz, repartidos por día.</p>
      </article>
      <article class="tarjeta gan-card gan-dinero">
        <div class="gan-cab"><h3>${PC.icono('dinero')}Dinero que quedó</h3><span class="etiqueta et-gris">Como salió</span></div>
        <strong class="gan-monto ${t.dinero < 0 ? 'falto' : ''}">${PC.q(t.dinero)}</strong>
        ${PC.compara(t.dinero, a.dinero, per.ant.nombre, a.sinDatos)}
        <div class="lineas-costo gan-lineas">
          <div class="l"><span>${PC.icono('dinero')}Entró</span><span>${PC.q(t.vendido + t.eventos)}</span></div>
          ${menos('Compras', t.compras, 'compras')}
          ${menos('Gastos del negocio', t.gastos, 'lista')}
          ${menos('Sueldos y adelantos pagados', t.sueldosPagados, 'equipo')}
          ${menos('Fijos e IGSS pagados', t.fijosPagados, 'sucursal')}
          <div class="l total"><span>Quedó</span>${signo(t.dinero)}</div>
        </div>
        <p class="gan-nota">Lo que entró menos lo que salió de verdad, el día en que salió.</p>
      </article>
    </div>
    ${varios ? `<div class="tarjeta gan-dias">
      <div class="tarjeta-cab"><h3>Ganancia real por día</h3><span class="tenue">${t.tickets ? PC.num(t.tickets) + ' tickets · ' + PC.lb(t.libras) + ' de carne' : ''}</span></div>
      <div class="gan-barras" style="grid-template-columns:repeat(${t.dias.length},minmax(0,1fr))">${t.dias.map(d => `<div class="gb ${d.real < 0 ? 'neg' : ''} ${d.f === hoy ? 'hoy' : ''}" title="${PC.fechaLarga(d.f)}: ganó ${PC.q(d.real)} · quedó ${PC.q(d.dinero)}"><i style="height:${Math.max(4, Math.abs(d.real) / maxD * 100)}%"></i><small>${Number(d.f.slice(8))}</small></div>`).join('')}</div>
    </div>` : ''}
    <div class="suc-grid">${datos.map(d => `
      <article class="tarjeta suc-card ${d === mejor && d.x.real > 0 ? 'mejor' : ''}">
        <div class="suc-cab">
          <h2>${PC.esc(d.s.corto)}</h2>
          ${d === mejor && d.x.real > 0 ? `<span class="etiqueta et-naranja">${PC.icono('grafica')}La que más gana</span>` : ''}
          ${esHoy ? `<span class="etiqueta ${d.cierre ? 'et-verde' : 'et-gris'}">${d.cierre ? 'Cerró ' + d.cierre.hora : 'Abierta'}</span>` : ''}
        </div>
        ${(rp => rp ? `<button class="suc-rep ${rp.visto ? '' : 'nuevo'}" data-rep="${rp.id}" title="Ver el cierre que mandó ${PC.esc(d.s.corto)}">${PC.icono('cuaderno')}<span><b>${rp.visto ? 'Cierre recibido' : 'Le llegó el cierre'}</b><small>${rp.hora} · quedó ${PC.q(rp.quedo)}</small></span>${PC.icono('flecha', 'cp-ir')}</button>` : '')(PC.reporteDe(d.s.id, per.hasta))}
        <div class="suc-venta"><small>Vendido</small><strong>${PC.q(d.x.vendido + d.x.eventos)}</strong>
          <div class="barra-prog" title="${PC.pct((d.x.vendido + d.x.eventos) / Math.max(1, t.vendido + t.eventos))} del total"><i style="width:${(d.x.vendido + d.x.eventos) / maxV * 100}%"></i></div></div>
        <div class="lineas-costo">
          <div class="l total"><span>Ganancia real</span>${signo(d.x.real)}</div>
          <div class="l"><span>Dinero que quedó</span>${signo(d.x.dinero)}</div>
          <div class="l"><span>Tickets</span><span>${PC.num(d.x.tickets)}</span></div>
          <div class="l"><span>Carne vendida</span><span>${PC.lb(d.x.libras)}</span></div>
        </div>
        ${esHoy ? `<div class="suc-ahora">
          <span>${PC.icono('mesa')}${d.mesas} de ${d.s.mesas} mesas</span>
          <span>${PC.icono('bolsa')}${d.llevar} para llevar</span>
          <span>${PC.icono('cocina')}${d.cocina} en cocina</span>
          <span>${PC.icono('equipo')}${d.ahora} trabajando</span>
          <span class="${d.carne < 5 ? 'falto' : ''}">${PC.icono('olla')}${PC.lb(d.carne)} de carne</span>
          ${d.camino ? `<span class="etiqueta et-naranja">${PC.icono('camion')}Le llega un envío</span>` : ''}
        </div>` : ''}
        <button class="btn ${d.s.id === PC.sucActual() ? 'btn-sec' : 'btn-pri'}" data-entrar="${d.s.id}" title="Trabajar en ${PC.esc(d.s.nombre)}">${PC.icono('entrar')}<span>${d.s.id === PC.sucActual() ? 'Ya está aquí' : 'Entrar'}</span></button>
      </article>`).join('')}</div>`;
  PC.$$('[data-rep]', caja).forEach(b => b.onclick = () => { PC.verReporte(PC.db.enviados.find(x => x.id === b.dataset.rep)); b.classList.remove('nuevo'); });
  const ir = ref => { const f = ref > hoy ? hoy : ref; PC.irSub('sucursales', g.tipo + (f !== hoy ? '-' + f : '')); };
  PC.$$('[data-gtipo]', caja).forEach(b => b.onclick = () => PC.irSub('sucursales', b.dataset.gtipo + (g.ref !== hoy ? '-' + g.ref : '')));
  PC.$('#gan-ant', caja).onclick = () => ir(PC.sumarDias(per.desde, -1));
  PC.$('#gan-sig', caja).onclick = () => { if (puedeSig) ir(per.sig); };
  const hoyB = PC.$('#gan-hoy', caja);
  if (hoyB) hoyB.onclick = () => ir(hoy);
  PC.$('#gan-fecha', caja).onclick = e => PC.calendario({ ancla: e.currentTarget, valor: g.tipo === 'mes' ? per.desde : g.ref, modo: g.tipo === 'mes' ? 'mes' : 'dia', semana: g.tipo === 'semana', max: hoy, min: PC.primerDia ? PC.primerDia() : null, alElegir: ir });
  PC.$$('[data-entrar]', caja).forEach(b => b.onclick = () => {
    const ss = PC.sesion();
    PC.ponerSesion({ ...ss, suc: b.dataset.entrar });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.pintarBarra();
    location.hash = '#/caja';
    PC.aviso('Ahora en ' + PC.suc(b.dataset.entrar).nombre);
  });
};

PC.subPrecios = caja => {
  const cats = PC.CATEGORIAS;
  const pct = (g, pr) => pr ? Math.round(g / pr * 100) : 0;
  caja.innerHTML = `
    <div class="tarjeta">
      <div class="tarjeta-cab"><h3>Igual en las ${PC.SUCURSALES.length} sucursales</h3><div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-pr" placeholder="Buscar" aria-label="Buscar producto"></label></div></div>
      <div class="tarjeta-cuerpo">${cats.map(c => {
        const ps = PC.db.productos.filter(p => p.cat === c.id);
        return ps.length ? `<section class="lp-grupo">
          <div class="lp-cab"><h4>${c.nombre}</h4><span>Precio</span><span>Costo</span><span>Gana</span><i></i></div>
          <ul class="lp-lista">${ps.map(p => {
            const tiene = p.receta && !p.libre;
            const costo = tiene ? PC.costoReceta(p.receta) : 0;
            const g = p.precio - costo;
            const m = pct(g, p.precio);
            return `<li class="lp-fila" data-buscar="${PC.esc(p.nombre.toLowerCase())}">
              <b class="lp-nom">${PC.esc(p.nombre)}${p.libre ? ' <small class="tenue">la libra</small>' : ''}</b>
              <span class="lp-c lp-precio"><small>Precio</small>${PC.q(p.precio)}</span>
              <span class="lp-c"><small>Costo</small>${tiene ? PC.q(costo) : '—'}</span>
              <span class="lp-c lp-gana"><small>Gana</small>${tiene ? `${PC.q(g)} <em class="lp-pct ${m >= 40 ? 'bien' : m >= 25 ? 'medio' : 'poco'}">${m} %</em>` : '—'}</span>
              <button class="btn-icono" data-precio="${p.id}" title="Cambiar precio de ${PC.esc(p.nombre)}" aria-label="Cambiar precio">${PC.icono('lapiz')}</button>
            </li>`;
          }).join('')}</ul>
        </section>` : '';
      }).join('')}</div>
    </div>
    <p class="nota-suave" style="margin-top:12px">Costo: lo que lleva el plato con el precio de hoy de los insumos. Gana: lo que queda de cada uno.</p>`;
  PC.$('#buscar-pr').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    PC.$$('[data-buscar]', caja).forEach(li => li.classList.toggle('oculto', !!q && !li.dataset.buscar.includes(q)));
    PC.$$('.lp-grupo', caja).forEach(g => g.classList.toggle('oculto', !PC.$('[data-buscar]:not(.oculto)', g)));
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
    for (let d = 1; d <= PC.DIAS_HISTORIA; d++) {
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

PC.subBancos = caja => {
  const bs = PC.bancos();
  caja.innerHTML = `
    <div class="ex-cab"><h2>Cuentas de banco</h2><button class="btn btn-pri btn-chico" id="bn-nuevo" title="Agregar una cuenta de banco">${PC.icono('mas')}<span>Cuenta</span></button></div>
    <p class="lista-que">Salen en «¿Con qué pagó?» al pagar compras, gastos y sueldos.</p>
    ${bs.length ? `<ul class="ex-lista">${bs.map(b => `<li class="bn-fila">
      <span class="bn-ico">${PC.icono('banco')}</span>
      <span class="bn-txt"><b>${PC.esc(b.banco)}</b><small>${PC.esc(b.tipo)} · termina en ${PC.esc(b.num)}${b.nombre ? ' · ' + PC.esc(b.nombre) : ''}</small></span>
      <button class="btn-icono" data-bn="${b.id}" title="Cambiar la cuenta" aria-label="Cambiar ${PC.esc(b.banco)}">${PC.icono('lapiz')}</button>
    </li>`).join('')}</ul>` : `<div class="vacio">${PC.icono('banco')}<div>Sin cuentas. Se paga como «El administrador».</div></div>`}`;
  PC.$('#bn-nuevo', caja).onclick = () => PC.formBanco(null);
  PC.$$('[data-bn]', caja).forEach(b => b.onclick = () => PC.formBanco(PC.bancos().find(x => x.id === b.dataset.bn)));
};

PC.formBanco = b => {
  const x = b || { banco: 'Banrural', tipo: 'Monetaria', num: '', nombre: '' };
  PC.ventana({
    titulo: b ? 'Cambiar cuenta' : 'Nueva cuenta', ancho: 460,
    cuerpo: `<label class="campo"><span>Banco</span><select class="entrada" id="bn-b">${[...new Set([...PC.BANCOS_GT, x.banco])].map(n => `<option ${n === x.banco ? 'selected' : ''}>${PC.esc(n)}</option>`).join('')}</select></label>
      <div class="fila-campos">
        <label class="campo"><span>Tipo</span><select class="entrada" id="bn-t">${['Monetaria', 'Ahorro'].map(t => `<option ${t === x.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo"><span>Últimos 4 números</span><input class="entrada" id="bn-n" maxlength="4" inputmode="numeric" value="${PC.esc(x.num)}" placeholder="1234"></label>
      </div>
      <label class="campo"><span>A nombre de (opcional)</span><input class="entrada" id="bn-nom" maxlength="40" value="${PC.esc(x.nombre)}"></label>`,
    botones: [
      ...(b ? [{ texto: 'Quitar', icono: 'basura', clase: 'btn-sec', accion: async () => {
        if (!(await PC.preguntar({ titulo: 'Quitar la cuenta', texto: 'Ya no saldrá para pagar. Lo pagado antes se queda igual.', si: 'Quitar', peligro: true }))) return false;
        PC.db.ajustes.bancos = PC.bancos().filter(y => y.id !== b.id);
        PC.refrescar(); PC.aviso('Cuenta quitada');
      } }] : []),
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
        const num = PC.$('#bn-n', v).value.replace(/\D/g, '');
        if (num.length !== 4) { PC.aviso('Escriba los últimos 4 números', 'error'); return false; }
        const datos = { banco: PC.$('#bn-b', v).value, tipo: PC.$('#bn-t', v).value, num, nombre: PC.$('#bn-nom', v).value.trim() };
        if (b) Object.assign(b, datos); else PC.bancos().push({ id: PC.id('b'), ...datos });
        PC.refrescar(); PC.aviso('Cuenta guardada');
      } }
    ]
  });
};
