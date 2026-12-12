PC.donde = c => c.tipo === 'mesa' ? 'Mesa ' + c.mesa : c.tipo === 'llevar' ? (c.entrega === 'domicilio' ? 'Domicilio' : 'Llevar') + (c.nombre ? ' · ' + c.nombre : '') : 'Mostrador';

PC.minDesde = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / 60000));

PC.comandasDe = suc => (PC.db.comandas || []).filter(k => k.suc === suc);

PC.crearComanda = (c, items) => {
  const u = PC.usuario();
  PC.db.comandas = PC.db.comandas || [];
  const k = {
    id: PC.id('m'), suc: c.suc, cuenta: c.id, tipo: c.tipo, donde: PC.donde(c), hora: new Date().toISOString(), quien: u ? u.nombre : '',
    entrega: c.tipo === 'llevar' ? PC.textoEntrega(c) : '', items: items.filter(i => !i.envio).map(i => ({ nombre: i.nombre, cant: i.cant, nota: i.nota || '' })), listo: null, llevado: null
  };
  PC.db.comandas.push(k);
  return k;
};

PC.marcarListo = k => {
  k.listo = new Date().toISOString();
  if (k.tipo !== 'mesa') k.llevado = k.listo;
  const c = PC.db.cuentas.find(x => x.id === k.cuenta);
  const falta = PC.comandasDe(k.suc).some(x => x.cuenta === k.cuenta && !x.listo);
  if (c && c.tipo === 'llevar' && (c.estado || 'cocina') === 'cocina' && !falta) c.estado = 'listo';
  PC.guardar();
};

PC.listosCuenta = c => PC.comandasDe(c.suc).filter(k => k.cuenta === c.id && !k.listo).forEach(k => { k.listo = new Date().toISOString(); k.llevado = k.listo; });

PC.estadoMesa = c => {
  const ks = PC.comandasDe(c.suc).filter(k => k.cuenta === c.id);
  if (c.pidioCuenta) return ['Cuenta', 'et-rojo'];
  if (ks.some(k => !k.listo)) return ['En cocina', 'et-naranja'];
  if (ks.some(k => k.listo && !k.llevado)) return ['Listo', 'et-verde'];
  return ['Comiendo', 'et-gris'];
};

PC.semillaComandas = db => {
  db.comandas = [];
  const mas = (iso, m) => new Date(new Date(iso).getTime() + m * 60000).toISOString();
  db.cuentas.forEach(c => {
    const items = c.items.filter(i => i.enviado && !i.envio);
    if (!items.length) return;
    const edad = PC.minDesde(c.abierta);
    const hora = mas(c.abierta, 1);
    let listo = null, llevado = null;
    if (c.tipo === 'llevar') { if (c.estado !== 'cocina') { listo = mas(hora, Math.min(12, edad - 3)); llevado = listo; } }
    else if (edad > 30) { listo = mas(hora, 12); llevado = mas(hora, 14); }
    else if (edad > 15) listo = mas(hora, 10);
    db.comandas.push({ id: PC.id('m'), suc: c.suc, cuenta: c.id, tipo: c.tipo, donde: PC.donde(c), hora, quien: (db.personal.find(p => p.id === c.atendio) || {}).nombre || '', entrega: c.tipo === 'llevar' ? PC.textoEntrega(c) : '', items: items.map(i => ({ nombre: i.nombre, cant: i.cant, nota: i.nota || '' })), listo, llevado });
  });
};

PC.vistas.mesero = cont => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const u = PC.usuario();
  const mesas = PC.db.cuentas.filter(c => c.suc === suc && c.tipo === 'mesa');
  const llamadas = PC.pendientes(suc);
  const listos = PC.comandasDe(suc).filter(k => k.tipo === 'mesa' && k.listo && !k.llevado);
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Mesas</h1></div></div>
    ${listos.length ? `<div class="llamadas">${listos.map(k => `<div class="llamada listo">${PC.icono('check')}<span><b>${PC.esc(k.donde)}</b> · listo para llevar</span><button class="btn btn-pri btn-chico" data-llevado="${k.id}" title="Ya se llevó a la mesa">${PC.icono('check')}<span>Ya lo llevé</span></button></div>`).join('')}</div>` : ''}
    ${PC.bannerLlamadas(suc)}
    <div class="mesas-grid">
      ${Array.from({ length: s.mesas }, (_, k) => k + 1).map(m => {
        const c = mesas.find(x => x.mesa === m);
        const llama = llamadas.find(l => l.mesa === m);
        const globo = llama ? `<span class="globo-mesa ${llama.tipo}" title="${llama.tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama al mesero'}">${PC.icono(llama.tipo === 'cuenta' ? 'dinero' : 'campana')}</span>` : '';
        if (!c) return `<button class="mesa libre ${llama ? 'llama' : ''}" data-libre="${m}" title="Abrir la mesa ${m}">${globo}<span class="num">${m}</span><span class="estado etiqueta et-verde">Libre</span><span class="monto">${PC.icono('mas')} Abrir</span></button>`;
        const [et, cl] = PC.estadoMesa(c);
        const n = c.items.reduce((a, i) => a + i.cant, 0);
        const sin = c.items.filter(i => !i.enviado).length;
        return `<button class="mesa ${c.pidioCuenta ? 'cuenta-pedida' : 'ocupada'} ${llama ? 'llama' : ''}" data-cuenta="${c.id}" title="Abrir la mesa ${m}">
          ${globo}<span class="num">${m}</span>
          <span class="estado etiqueta ${cl}">${et}</span>
          <span class="det">${PC.icono('reloj')}${PC.hace(c.abierta)}</span>
          <span class="det">${PC.icono('taco')}<span>${n}${sin ? ' · <b style="color:var(--rojo)">' + sin + ' sin mandar</b>' : ''}</span></span>
          <span class="monto">${PC.q(PC.totalItems(c.items))}</span>
        </button>`;
      }).join('')}
    </div>`;
  PC.$$('[data-llevado]', cont).forEach(b => b.onclick = () => {
    const k = PC.db.comandas.find(x => x.id === b.dataset.llevado);
    k.llevado = new Date().toISOString(); PC.guardar(); PC.pintarVista();
  });
  PC.$$('[data-libre]', cont).forEach(b => b.onclick = () => {
    const c = PC.nuevaCuenta('mesa', { mesa: Number(b.dataset.libre), abrio: PC.usuario().id });
    PC.db.cuentas.push(c); PC.guardar();
    PC.abrirCuenta(c);
  });
  PC.$$('[data-cuenta]', cont).forEach(b => b.onclick = () => PC.abrirCuenta(PC.db.cuentas.find(x => x.id === b.dataset.cuenta)));
  PC.conectarLlamadas(cont);
};

PC.vistas.cocina = cont => {
  const suc = PC.sucActual();
  const ks = PC.comandasDe(suc);
  const pend = ks.filter(k => !k.listo).sort((a, b) => a.hora < b.hora ? -1 : 1);
  const hechos = ks.filter(k => k.listo && k.listo.slice(0, 10) === new Date().toISOString().slice(0, 10)).sort((a, b) => a.listo < b.listo ? 1 : -1).slice(0, 8);
  const hora = iso => PC.horaDe(new Date(iso));
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Pedidos</h1><p>${pend.length ? pend.length + (pend.length === 1 ? ' en espera' : ' en espera') : 'Todo listo'}</p></div></div>
    ${pend.length ? `<div class="comandas">${pend.map(k => {
      const min = PC.minDesde(k.hora);
      return `<article class="comanda ${min >= 15 ? 'tarde' : min >= 8 ? 'medio' : ''}">
        <div class="comanda-cab"><h2>${PC.icono(k.tipo === 'mesa' ? 'mesa' : k.tipo === 'llevar' ? (k.entrega === 'A domicilio' || k.donde.startsWith('Domicilio') ? 'moto' : 'bolsa') : 'caja')}<span>${PC.esc(k.donde)}</span></h2><span class="comanda-min">${min} min</span></div>
        <small class="comanda-sub">${hora(k.hora)}${k.quien ? ' · ' + PC.esc(k.quien) : ''}${k.entrega ? ' · ' + PC.esc(k.entrega) : ''}</small>
        <ul>${k.items.map(i => `<li><b>${i.cant}</b><span>${PC.esc(i.nombre)}${i.nota ? `<em>${PC.esc(i.nota)}</em>` : ''}</span></li>`).join('')}</ul>
        <button class="btn btn-pri btn-grande" data-listo-k="${k.id}" title="Marcar listo y avisar">${PC.icono('check')}<span>Listo</span></button>
      </article>`;
    }).join('')}</div>` : `<div class="tarjeta vacio">${PC.icono('check')}<div>Nada pendiente</div></div>`}
    ${hechos.length ? `<section class="seccion"><div class="fila-tit"><h2>Ya salieron</h2></div>
      <div class="tarjeta"><div class="hechos">${hechos.map(k => `<div class="hecho"><b>${PC.esc(k.donde)}</b><span class="tenue">${hora(k.listo)} · ${k.items.reduce((a, i) => a + i.cant, 0)} cosas</span><button class="btn btn-sec btn-chico" data-regresar="${k.id}" title="Se marcó por error: regresar a pedidos">${PC.icono('repetir')}<span>Regresar</span></button></div>`).join('')}</div></div></section>` : ''}`;
  PC.$$('[data-listo-k]', cont).forEach(b => b.onclick = () => {
    const k = PC.db.comandas.find(x => x.id === b.dataset.listoK);
    PC.marcarListo(k); PC.pintarVista(); PC.aviso(k.donde + ' listo');
  });
  PC.$$('[data-regresar]', cont).forEach(b => b.onclick = () => {
    const k = PC.db.comandas.find(x => x.id === b.dataset.regresar);
    k.listo = null; k.llevado = null;
    const c = PC.db.cuentas.find(x => x.id === k.cuenta);
    if (c && c.tipo === 'llevar' && c.estado === 'listo') c.estado = 'cocina';
    PC.guardar(); PC.pintarVista();
  });
};

PC.vistas.carne = cont => {
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Carne</h1></div>
      <div class="acciones"><button class="btn btn-sec" id="enviar" title="Mandar carne o insumos a otra sucursal">${PC.icono('camion')}<span>Enviar</span></button><button class="btn btn-pri" id="montar" title="Anotar carne que se pone a cocinar">${PC.icono('fuego')}<span>Cocinar carne</span></button></div></div>
    <div id="sub"></div>`;
  PC.$('#montar').onclick = PC.formCazo;
  PC.$('#enviar').onclick = PC.formTraslado;
  PC.subCazo(PC.$('#sub'));
};

PC.permisosHTML = (tipo, permisos) => `<div class="permisos">${PC.PERMISOS.map(([id, n]) => {
  const base = (PC.ROLES[tipo] || []).includes(id);
  const extra = (permisos || []).includes(id);
  return `<label class="casilla ${base ? 'fijo' : ''}"><input type="checkbox" value="${id}" ${base || extra ? 'checked' : ''} ${base ? 'disabled' : ''}> ${n}</label>`;
}).join('')}</div>`;
