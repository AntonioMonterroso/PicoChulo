PC.webPendDe = suc => PC.webLeer().filter(p => p.estado === 'nuevo' && p.suc === suc).length;
PC.webPend = () => PC.webLeer().filter(p => p.estado === 'nuevo' && (PC.esDueno() || p.suc === PC.sucActual())).sort((a, b) => a.iso.localeCompare(b.iso));
PC.webAvisados = {};
PC.webMandarEstado = p => PC.webEnviar({ t: 'estado', p: { id: p.id, v: p.v, estado: p.estado, aceptoIso: p.aceptoIso || null, horaLista: p.horaLista || '', cambio: p.cambio, motivo: p.motivo || '' } });
PC.webCambiar = (id, cambios) => {
  const l = PC.webLeer();
  const p = l.find(x => x.id === id);
  if (!p) return null;
  Object.assign(p, cambios, { v: (p.v || 1) + 1, cambio: new Date().toISOString() });
  PC.webGuardar(l);
  PC.webMandarEstado(p);
  return p;
};

PC.webLlego = () => {
  if (!PC.sesion() || !PC.db) return;
  PC.webPend().filter(p => !PC.webAvisados[p.id]).forEach(p => {
    PC.webAvisados[p.id] = true;
    if (Date.now() - new Date(p.iso).getTime() > 20 * 60000) return;
    PC.sonarAviso();
    PC.aviso('Pedido en línea de ' + p.nombre.split(' ')[0] + (PC.esDueno() ? ' · ' + PC.suc(p.suc).corto : '') + ' · ' + PC.q(PC.webTotal(p)));
  });
  if (PC.pintarBarra) PC.pintarBarra();
  if (PC.ruta() === 'caja' && !PC.modoMesero()) PC.pintarAbiertas();
};

PC.webSync = () => {
  const l = PC.webLeer();
  let hubo = false;
  l.forEach(p => {
    if (!p.cuenta || ['nuevo', 'entregado', 'rechazado'].includes(p.estado)) return;
    const c = (PC.db.cuentas || []).find(x => x.id === p.cuenta);
    let e;
    if (c) e = c.estado === 'listo' ? 'listo' : c.estado === 'camino' ? 'camino' : 'cocina';
    else e = (PC.db.ventas || []).some(v => v.web === p.id) ? 'entregado' : 'rechazado';
    if (e === p.estado) return;
    p.estado = e; p.v = (p.v || 1) + 1; p.cambio = new Date().toISOString();
    if (e === 'rechazado') p.motivo = 'La sucursal canceló el pedido. Escríbale si tiene alguna duda.';
    PC.webMandarEstado(p);
    hubo = true;
  });
  if (hubo) PC.webGuardar(l);
};

PC.webGrupo = grupo => {
  const l = PC.webPend();
  if (!l.length) return '';
  return grupo('Pedidos en línea', 'campana', l.length, l.map(p => {
    const dom = p.entrega === 'domicilio';
    return `<div class="cp-fila k-naranja web-nuevo">
      <div class="cp-abrir sin-cuenta"><span class="cp-sello">${PC.icono(dom ? 'moto' : 'bolsa')}</span>
        <span class="cp-txt"><b>${PC.esc(p.nombre)}</b><small class="cp-estado">${PC.icono('reloj')}Por confirmar · ${PC.hace(p.iso)}${PC.esDueno() ? ' · ' + PC.esc(PC.suc(p.suc).corto) : ''}</small></span>
        <span class="cp-monto">${PC.q(PC.webTotal(p))}</span></div>
      <div class="cp-acc"><button class="btn btn-pri btn-chico" data-web="${p.id}" title="Ver el pedido de ${PC.esc(p.nombre)} y aceptarlo o rechazarlo">${PC.icono('ojo')}<span>Revisar</span></button></div>
    </div>`;
  }).join(''), '');
};

PC.revisarWeb = id => {
  const p = PC.webDe(id);
  if (!p || p.estado !== 'nuevo') { PC.aviso('Ese pedido ya se atendió'); PC.pintarVista(); return; }
  const dom = p.entrega === 'domicilio';
  const s = PC.suc(p.suc);
  let min = p.cuando ? 0 : 30;
  const chips = () => `${p.cuando ? `<button class="chip ${!min ? 'activo' : ''}" data-min="0" title="Tenerlo a la hora que pidió">${PC.icono('reloj')}<span>A las ${PC.esc(p.cuando)}, como pidió</span></button>` : ''}${[20, 30, 45].map(m => `<button class="chip ${min === m ? 'activo' : ''}" data-min="${m}" title="${dom ? 'Llega' : 'Está listo'} en ${m} minutos">${m} min</button>`).join('')}`;
  const { v, cerrar } = PC.ventana({
    titulo: 'Pedido en línea', ancho: 560, clase: 'rev-web',
    cuerpo: `<div class="rw-cab">
        <span class="cp-sello">${PC.icono(dom ? 'moto' : 'bolsa')}</span>
        <span class="rw-quien"><b>${PC.esc(p.nombre)}</b><small>${PC.webNum(p)} · ${dom ? 'a domicilio desde ' + PC.esc(s.corto) : 'recoge en ' + PC.esc(s.corto)} · pidió ${PC.hace(p.iso)}</small></span>
        <button class="btn btn-sec btn-chico" data-rw-wa title="Escribirle por WhatsApp al ${PC.esc(p.tel)}">${PC.icono('whatsapp')}<span>${PC.esc(p.tel)}</span></button>
      </div>
      <div class="rp-lista">${p.items.map(i => `<div class="rp-fila"><div class="rp-cant"><b>${i.cant}</b></div><span>${PC.esc(i.nombre)}</span><b class="num">${PC.q(i.precio * i.cant)}</b></div>`).join('')}
        ${p.envio ? `<div class="rp-fila"><div class="rp-cant"></div><span>Envío</span><b class="num">${PC.q(p.envio)}</b></div>` : ''}
        <div class="rp-total"><span>Total</span><b class="num">${PC.q(PC.webTotal(p))}</b></div></div>
      ${p.nota ? `<p class="rp-nota">${PC.icono('lapiz')}<span>${PC.esc(p.nota)}</span></p>` : ''}
      ${dom ? `<div class="rw-dom">
        <p>${PC.icono('mapa')}<span><b>${PC.esc(p.dir)}</b>${p.ref ? `<small>${PC.esc(p.ref)}</small>` : ''}<small>A ${PC.num(p.km, 1)} km de ${PC.esc(s.corto)} · envío ${p.envio ? PC.q(p.envio) : 'por confirmar'}</small></span></p>
        ${p.lat ? `<div class="rw-mapa" id="rw-mapa"></div>
        <div class="rw-ir"><a class="btn btn-sec" href="${PC.urlMaps(p.lat, p.lng)}" target="_blank" rel="noopener" title="Abrir la ruta en Google Maps">${PC.icono('mapa')}<span>Abrir en Google Maps</span></a><a class="btn btn-sec" href="${PC.urlWaze(p.lat, p.lng)}" target="_blank" rel="noopener" title="Abrir la ruta en Waze">${PC.icono('moto')}<span>Abrir en Waze</span></a></div>` : ''}
      </div>` : ''}
      <p class="rw-pago">${PC.icono(p.pago === 'tarjeta' ? 'tarjeta' : p.pago === 'transferencia' ? 'banco' : 'dinero')}<span>${PC.esc(PC.webPagoTxt(p))}</span></p>
      <div class="campo"><span>¿En cuánto ${dom ? 'llega' : 'está listo'}?</span><div class="chips" id="rw-min">${chips()}</div></div>`,
    botones: [
      { texto: 'No se puede', icono: 'x', clase: 'btn-sec', titulo: 'Avisarle que no se puede preparar', accion: () => { PC.rechazarWeb(id, cerrar); return false; } },
      { texto: 'Aceptar y mandar a cocina', icono: 'cocina', clase: 'btn-pri', titulo: 'Aceptar el pedido, mandarlo a cocina y avisarle al cliente', accion: () => PC.aceptarWeb(id, min) }
    ]
  });
  const zona = PC.$('#rw-min', v);
  zona.onclick = e => { const b = e.target.closest('[data-min]'); if (!b) return; min = Number(b.dataset.min); zona.innerHTML = chips(); };
  PC.$('[data-rw-wa]', v).onclick = () => PC.whatsapp('Hola ' + p.nombre.split(' ')[0] + ', le escribimos de Carnitas El Pico Chulo por su pedido ' + PC.webNum(p) + '.', p.tel);
  const m = PC.$('#rw-mapa', v);
  if (m) PC.mapaEn(m, [p.lat, p.lng], { sucs: [p.suc], ver: [PC.SUC_GEO[p.suc]].filter(Boolean) }).catch(() => { m.remove(); });
};

PC.aceptarWeb = (id, min) => {
  const p = PC.webDe(id);
  if (!p || p.estado !== 'nuevo') { PC.aviso('Ese pedido ya se atendió'); PC.pintarVista(); return; }
  const hora = min ? PC.horaMas(min) : p.cuando || PC.horaMas(30);
  const dom = p.entrega === 'domicilio';
  const c = PC.nuevaCuenta('llevar', {
    suc: p.suc, nombre: p.nombre, tel: p.tel, entrega: p.entrega, horaEntrega: hora, estado: 'cocina', avisos: {},
    dir: p.dir || '', ref: p.ref || '', lat: p.lat || null, lng: p.lng || null, envio: p.envio || 0, repartidor: dom ? 'externo' : null,
    web: p.id, pagoWeb: p.pago, conCuanto: p.conCuanto || 0
  });
  c.items = p.items.map((i, n) => ({ pid: i.pid, nombre: i.nombre, precio: i.precio, cant: i.cant, nota: n === 0 && p.nota ? p.nota : '', enviado: true }));
  if (c.envio) c.items.push({ pid: 'envio', nombre: 'Envío a domicilio', precio: c.envio, cant: 1, nota: '', enviado: true, envio: true });
  PC.db.cuentas.push(c);
  const k = PC.crearComanda(c, c.items);
  k.quien = 'Pedido en línea';
  PC.webCambiar(id, { estado: 'cocina', aceptoIso: new Date().toISOString(), horaLista: hora, cuenta: c.id });
  PC.guardar();
  PC.pintarBarra(); PC.pintarVista();
  PC.aviso('Aceptado: ' + (dom ? 'llega' : 'listo') + ' a las ' + hora + '. Ya está en cocina', 'ok');
};

PC.rechazarWeb = (id, cerrarPedido) => {
  const motivos = ['Ya cerramos por hoy', 'Se nos acabó algo del pedido', 'No llegamos hasta esa dirección', 'Estamos llenos y tardaría mucho'];
  let motivo = motivos[0];
  const { v } = PC.ventana({
    titulo: '¿Por qué no se puede?', ancho: 440,
    cuerpo: `<p class="nota-suave">El cliente lo ve en su celular al momento.</p>
      <div class="rw-motivos" id="rw-mot">${motivos.map((m, k) => `<button class="chip ${k === 0 ? 'activo' : ''}" data-mot="${PC.esc(m)}">${PC.esc(m)}</button>`).join('')}</div>
      <label class="campo"><span>Otro motivo <small class="tenue">(opcional)</small></span><input class="entrada" id="rw-otro" maxlength="120"></label>`,
    botones: [
      { texto: 'Volver', clase: 'btn-sec' },
      { texto: 'No aceptar el pedido', icono: 'x', clase: 'btn-peligro', titulo: 'Avisarle al cliente que no se puede', accion: w => {
        const otro = PC.$('#rw-otro', w).value.trim();
        const p = PC.webCambiar(id, { estado: 'rechazado', motivo: otro || motivo });
        if (cerrarPedido) cerrarPedido();
        PC.pintarBarra(); PC.pintarVista();
        if (p) PC.aviso('Pedido no aceptado: ya se le avisó al cliente');
      } }
    ]
  });
  PC.$('#rw-mot', v).onclick = e => {
    const b = e.target.closest('[data-mot]'); if (!b) return;
    motivo = b.dataset.mot;
    PC.$$('[data-mot]', v).forEach(x => x.classList.toggle('activo', x === b));
  };
};

PC.webPagoCuenta = c => {
  const t = PC.totalItems(c.items);
  if (c.pagoWeb === 'tarjeta') return 'Paga con tarjeta al recibir';
  if (c.pagoWeb === 'transferencia') return 'Paga con transferencia al recibir';
  return c.conCuanto > t ? 'Paga con ' + PC.q(c.conCuanto) + ' · llevar vuelto de ' + PC.q(c.conCuanto - t) : 'Paga exacto en efectivo';
};

PC.webIniciar = () => {
  if (PC.webListo) return;
  PC.webListo = true;
  PC.webLeer().forEach(p => { PC.webAvisados[p.id] = true; });
  const g0 = PC.guardar;
  PC.guardar = () => { g0(); try { PC.webSync(); } catch (e) {} };
  PC.webConectar(m => { if ((m.t === 'pedido' || m.t === 'estado') && PC.webPoner(m.p)) PC.webLlego(); });
  window.addEventListener('storage', e => { if (e.key === PC.CLAVE_WEB) PC.webLlego(); });
};
PC.webIniciar();
