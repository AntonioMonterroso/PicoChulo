PC.NOTAS_RAPIDAS = ['Sin cebolla', 'Sin cilantro', 'Bien dorada', 'Pura maciza', 'Con cuerito', 'Salsa aparte', 'Sin hielo', 'Para llevar'];

PC.cuentaActiva = () => {
  const suc = PC.sucActual();
  let c = PC.db.cuentas.find(x => x.id === PC.estado.cuentaId && x.suc === suc);
  if (c) return c;
  PC.estado.cuentaId = null;
  if (!PC.estado.borrador || PC.estado.borrador.suc !== suc) PC.estado.borrador = PC.nuevaCuenta('mostrador');
  return PC.estado.borrador;
};

PC.nuevaCuenta = (tipo, extra) => ({
  id: PC.id('k'), suc: PC.sucActual(), tipo, mesa: null, nombre: '', tel: '', abierta: new Date().toISOString(),
  atendio: ((PC.usuario() || {}).persona || PC.personalDe(PC.sucActual()).find(p => p.tipo !== 'cocina') || {}).id || null, items: [], pidioCuenta: false, ...(extra || {})
});

PC.fijarCuenta = c => {
  if (!PC.db.cuentas.includes(c)) { PC.db.cuentas.push(c); PC.estado.borrador = null; PC.estado.fijada = c.id; }
  PC.estado.cuentaId = c.id;
};

PC.mesasOcupadas = suc => PC.db.cuentas.filter(c => c.suc === suc && c.tipo === 'mesa').map(c => c.mesa);

PC.abrirCuenta = c => { PC.estado.cuentaId = c.id; if (PC.cerrarMapa) PC.cerrarMapa(); location.hash = '#/caja'; if (PC.ruta() === 'caja') PC.pintarVista(); };

PC.vistas.caja = cont => {
  if (PC.modoMesero() && !PC.db.cuentas.includes(PC.cuentaActiva())) { location.replace('#/mesero'); return; }
  const cats = PC.CATEGORIAS;
  cont.innerHTML = `
    <div class="caja-grid ${PC.modoMesero() ? '' : 'con-cuentas'}">
      ${PC.modoMesero() ? '' : '<aside class="cuentas-panel" id="abiertas" aria-label="Cuentas abiertas"></aside><section class="paso-donde tarjeta" id="paso-donde" aria-label="Para dónde es"></section>'}
      <section class="productos-zona" aria-label="Productos">
        <div class="cats-barra">
          <label class="buscador prod-busca">${PC.icono('buscar')}<input class="entrada" id="prod-buscar" type="search" placeholder="Buscar producto" aria-label="Buscar producto" autocomplete="off" value="${PC.esc(PC.estado.buscaProd || '')}"><button type="button" class="busca-x ${PC.estado.buscaProd ? '' : 'oculto'}" id="prod-buscar-x" title="Borrar la búsqueda" aria-label="Borrar la búsqueda">${PC.icono('x')}</button></label>
          <div class="cats" role="tablist">${cats.map(c => `<button class="chip ${PC.estado.cat === c.id ? 'activo' : ''}" role="tab" data-cat="${c.id}" title="Ir a ${c.nombre.toLowerCase()}">${PC.icono(c.icono)}<span>${c.nombre}</span></button>`).join('')}</div>
        </div>
        <div class="productos-todas" id="productos"></div>
        <p class="sin-result oculto" id="prod-nada"></p>
      </section>
      <aside class="cuenta tarjeta" id="cuenta" aria-label="Cuenta"></aside>
    </div>
    <button class="cuenta-movil" id="cuenta-movil" title="Ver la cuenta"></button>`;
  PC.$$('[data-cat]', cont).forEach(b => b.onclick = () => {
    PC.estado.cat = b.dataset.cat;
    PC.$$('[data-cat]', cont).forEach(x => x.classList.toggle('activo', x === b));
    const sec = PC.$('#cat-' + b.dataset.cat);
    if (sec) sec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  PC.$('#cuenta-movil').onclick = () => { if (PC.enFoco()) PC.$('#cuenta').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); else PC.abrirHoja(true); };
  const bus = PC.$('#prod-buscar', cont);
  bus.oninput = () => { PC.estado.buscaProd = bus.value; PC.filtrarProductos(); };
  bus.onkeydown = e => {
    if (e.key === 'Escape') { bus.value = ''; bus.oninput(); }
    if (e.key === 'Enter') {
      const v = PC.$$('#productos [data-p]:not(.oculto)');
      if (v.length === 1) { v[0].click(); bus.value = ''; bus.oninput(); }
    }
  };
  PC.$('#prod-buscar-x', cont).onclick = () => { bus.value = ''; bus.oninput(); bus.focus(); };
  PC.pintarProductos();
  PC.pintarCuenta();
};

PC.abrirHoja = abrir => {
  const c = PC.$('#cuenta');
  let f = PC.$('.hoja-fondo');
  if (abrir) {
    c.classList.add('abierta-movil');
    if (!f) { f = document.createElement('div'); f.className = 'hoja-fondo'; f.onclick = () => PC.abrirHoja(false); document.body.appendChild(f); }
  } else { c.classList.remove('abierta-movil'); if (f) f.remove(); }
  const x = PC.$('#cerrar-hoja');
  if (x) x.classList.toggle('oculto', !abrir);
};

PC.pintarProductos = () => {
  const caja = PC.$('#productos');
  if (!caja) return;
  const c = PC.cuentaActiva();
  caja.innerHTML = PC.CATEGORIAS.map(cat => {
    const lista = PC.db.productos.filter(p => p.cat === cat.id);
    return `<section class="prod-grupo" id="cat-${cat.id}" aria-label="${cat.nombre}">
      <h3 class="prod-tit">${PC.icono(cat.icono)}<span>${cat.nombre}</span></h3>
      <div class="productos ${cat.id === 'peso' ? 'peso' : ''}">${lista.map(p => {
        const n = c.items.filter(i => i.pid === p.id).reduce((a, i) => a + i.cant, 0);
        return `<button class="producto ${p.libre ? 'especial' : ''}" data-p="${p.id}" data-buscar="${PC.esc(PC.sinAcentos((p.nombre + ' ' + cat.nombre).toLowerCase()))}" title="${p.libre ? 'Vender por libras o por monto' : 'Agregar ' + PC.esc(p.nombre) + ' a la cuenta'}">
          <b>${PC.esc(p.libre ? 'Peso libre o por monto' : p.nombre)}</b>
          <span class="precio">${p.libre ? PC.q(p.precio) + ' la libra' : PC.q(p.precio)}</span>
          <span class="cuantos ${n ? 'ver' : ''}">${n ? PC.num(n) : ''}</span>
        </button>`;
      }).join('')}</div>
    </section>`;
  }).join('');
  PC.$$('[data-p]', caja).forEach(b => b.onclick = () => {
    const p = PC.producto(b.dataset.p);
    if (p.libre) PC.pesoLibre(p); else PC.agregar(p);
  });
  PC.filtrarProductos();
};

PC.sinAcentos = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

PC.filtrarProductos = () => {
  const caja = PC.$('#productos');
  if (!caja) return;
  const t = PC.sinAcentos((PC.estado.buscaProd || '').trim().toLowerCase());
  const pal = t.split(/\s+/).filter(Boolean);
  let total = 0;
  PC.$$('.prod-grupo', caja).forEach(g => {
    let n = 0;
    PC.$$('[data-p]', g).forEach(b => { const ok = pal.every(w => b.dataset.buscar.includes(w)); b.classList.toggle('oculto', !ok); if (ok) n++; });
    g.classList.toggle('oculto', !n);
    total += n;
  });
  const x = PC.$('#prod-buscar-x');
  if (x) x.classList.toggle('oculto', !t);
  const nada = PC.$('#prod-nada');
  if (nada) { nada.classList.toggle('oculto', !!total); nada.textContent = total ? '' : 'Nada con «' + (PC.estado.buscaProd || '').trim() + '»'; }
  const cats = PC.$('.cats');
  if (cats) cats.classList.toggle('oculto', !!t);
};

PC.agregar = (p, extra) => {
  const c = PC.cuentaActiva();
  const sinEnviar = c.items.find(i => i.pid === p.id && !i.nota && !i.enviado && !p.libre);
  if (sinEnviar && !extra) sinEnviar.cant++;
  else c.items.push({ pid: p.id, nombre: p.nombre, precio: p.precio, cant: 1, nota: '', enviado: false, ...(extra || {}) });
  PC.fijarCuenta(c);
  PC.guardar();
  const r = PC.recetaItem({ pid: p.id, cant: 1, libras: extra && extra.libras });
  if (r.carnitas) {
    const apartado = PC.apartadoEventos(c.suc, PC.hoy());
    const quedan = PC.stock(c.suc, 'carnitas') - PC.librasEnCuentas(c.suc) - apartado;
    if (quedan < 3) PC.aviso(quedan > 0 ? 'Quedan unas ' + PC.num(quedan, 1) + ' lb de carnitas libres' + (apartado ? ' (' + PC.num(apartado, 1) + ' lb son de eventos)' : '') : 'Ya no hay carnitas libres' + (apartado ? ': lo que queda es de eventos' : ''), 'error');
  }
  PC.pintarProductos();
  PC.pintarCuenta(true);
};

PC.librasEnCuentas = suc => PC.db.cuentas.filter(c => c.suc === suc).reduce((a, c) => a + c.items.reduce((b, it) => b + (PC.recetaItem(it).carnitas || 0), 0), 0);

PC.pesoLibre = p => {
  let modo = 'libras';
  const { v } = PC.ventana({
    titulo: 'Carnitas por peso', ancho: 440,
    cuerpo: `<div class="chips"><button class="chip activo" data-m="libras" title="Escribir las libras">Por libras</button><button class="chip" data-m="monto" title="El cliente dice cuánto quiere gastar">Por monto</button></div>
      <label class="campo"><span id="pl-et">¿Cuántas libras?</span><input class="entrada" id="pl-val" type="number" inputmode="decimal" min="0" step="0.05" placeholder="0.00"></label>
      <div class="chips" id="pl-rap"></div>
      <div class="resumen-cobro"><div class="l"><span>Libras</span><b id="pl-lb">0 lb</b></div><div class="l total"><span>Cobrar</span><span id="pl-q">Q 0.00</span></div></div>
      <p class="nota-suave">Precio de la libra: ${PC.q(p.precio)}</p>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Agregar', icono: 'mas', clase: 'btn-pri', accion: () => {
        const lb = calc();
        if (!(lb > 0)) { PC.aviso('Escriba las libras o el monto', 'error'); return false; }
        const precio = modo === 'monto' ? Math.round((parseFloat(val.value) || 0) * 100) / 100 : Math.round(lb * p.precio * 100) / 100;
        PC.agregar(p, { nombre: 'Carnitas por peso', precio, libras: lb });
      } }
    ]
  });
  const val = PC.$('#pl-val', v);
  const calc = () => {
    const n = parseFloat(val.value) || 0;
    const lb = modo === 'libras' ? n : Math.round((n / p.precio) * 1000) / 1000;
    PC.$('#pl-lb', v).textContent = PC.lb(lb);
    PC.$('#pl-q', v).textContent = PC.q(modo === 'libras' ? lb * p.precio : n);
    return lb;
  };
  const rapidos = () => {
    const ops = modo === 'libras' ? [0.75, 1.5, 2, 3, 5] : [20, 30, 40, 60, 100];
    PC.$('#pl-rap', v).innerHTML = ops.map(o => `<button class="chip" data-o="${o}" title="Poner ${modo === 'libras' ? o + ' libras' : PC.q(o)}">${modo === 'libras' ? PC.num(o) + ' lb' : PC.q(o)}</button>`).join('');
    PC.$$('[data-o]', v).forEach(b => b.onclick = () => { val.value = b.dataset.o; calc(); });
  };
  PC.$$('[data-m]', v).forEach(b => b.onclick = () => {
    modo = b.dataset.m;
    PC.$$('[data-m]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#pl-et', v).textContent = modo === 'libras' ? '¿Cuántas libras?' : '¿De cuánto quiere? (Q)';
    val.value = ''; rapidos(); calc(); val.focus();
  });
  val.oninput = calc;
  rapidos();
};

PC.pintarCuenta = animar => {
  const caja = PC.$('#cuenta');
  if (!caja) return;
  const c = PC.cuentaActiva();
  const total = PC.totalItems(c.items);
  const n = c.items.reduce((a, i) => a + i.cant, 0);
  const personal = PC.personalDe(c.suc);
  const pendientes = c.items.filter(i => !i.enviado).length;
  const titulo = c.tipo === 'mesa' ? 'Mesa ' + c.mesa : c.tipo === 'llevar' ? 'Para llevar' : 'Venta rápida';
  const mesero = PC.modoMesero();
  caja.innerHTML = `
    <div class="cuenta-cab">
      <div class="fila">
        <h2>${titulo}</h2>
        ${mesero ? `<a class="btn btn-sec btn-chico" href="#/mesero" title="Volver a las mesas">${PC.icono('mesa')}<span>Mesas</span></a>` : ''}
        ${false ? `<button class="btn btn-sec btn-chico" id="nueva" title="Deja esta cuenta guardada y empieza una nueva">${PC.icono('mas')}<span>Nueva</span></button>` : ''}
        <button class="btn-icono cerrar-hoja" id="cerrar-hoja" title="Volver a los productos" aria-label="Cerrar la cuenta">${PC.icono('x')}</button>
      </div>
      <div class="destinos ${mesero ? 'oculto' : ''}" role="group" aria-label="Dónde se come">
        <button data-d="mostrador" class="${c.tipo === 'mostrador' ? 'activo' : ''}" title="Venta rápida en el mostrador">${PC.icono('caja')}<span>Mostrador</span></button>
        <button data-d="mesa" class="${c.tipo === 'mesa' ? 'activo' : ''}" title="Elegir la mesa">${PC.icono('mesa')}<span>Mesa</span></button>
        <button data-d="llevar" class="${c.tipo === 'llevar' ? 'activo' : ''}" title="Pedido para llevar con nombre y teléfono">${PC.icono('bolsa')}<span>Llevar</span></button>
      </div>
      ${c.tipo === 'llevar' ? `<div class="fila" style="font-size:14px"><span>${PC.icono(c.entrega === 'domicilio' ? 'moto' : 'usuario')}</span><span style="flex:1"><b>${PC.esc(c.nombre || 'Sin nombre')}</b>${c.tel ? ' · ' + PC.esc(c.tel) : ''}<small class="bajo">${PC.esc(PC.textoEntrega(c))}${c.entrega === 'domicilio' && c.dir ? ' · ' + PC.esc(c.dir) : ''}</small></span><button class="btn-icono" id="editar-llevar" title="Cambiar nombre y teléfono" aria-label="Editar datos">${PC.icono('lapiz')}</button></div>${PC.db.cuentas.includes(c) && !mesero ? PC.botonesLlevar(c) : ''}` : ''}
      <label class="fila ${mesero ? 'oculto' : ''}" style="font-size:14px"><span style="color:var(--texto-2);font-weight:700">Atiende</span>
        <select class="entrada" id="atendio" style="min-height:38px;padding:4px 10px;flex:1" title="Quién atiende esta cuenta (para las propinas)">
          ${personal.map(p => `<option value="${p.id}" ${c.atendio === p.id ? 'selected' : ''}>${PC.esc(p.nombre)} · ${PC.esc(p.puesto)}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="cuenta-items" id="items">
      ${c.items.length ? c.items.map((it, i) => {
        const p = PC.producto(it.pid);
        if (it.envio) return `<div class="item" style="animation:none"><div class="cant envio-ico">${PC.icono('moto')}</div><div><div class="nombre">${PC.esc(it.nombre)}</div><div class="sub">Se cambia con el lápiz de arriba</div></div><div><div class="total">${PC.q(it.precio)}</div></div></div>`;
        return `<div class="item" ${animar && i === c.items.length - 1 ? '' : 'style="animation:none"'}>
          <div class="cant">
            <button data-menos="${i}" title="Quitar uno" aria-label="Quitar uno">${PC.icono('menos')}</button>
            <b>${it.cant}</b>
            <button data-mas="${i}" title="Agregar uno" aria-label="Agregar uno">${PC.icono('mas')}</button>
          </div>
          <div>
            <div class="nombre">${PC.esc(it.nombre)}</div>
            <div class="sub">${p && p.libre ? PC.lb(it.libras) + ' · ' : ''}${PC.q(it.precio)} c/u${it.enviado ? '' : ' · <span class="etiqueta et-amarillo" style="padding:0 6px">sin mandar</span>'}</div>
            ${it.nota ? `<div class="nota">${PC.esc(it.nota)}</div>` : ''}
          </div>
          <div>
            <div class="total">${PC.q(it.precio * it.cant)}</div>
            <div class="item-acc">
              <button class="btn-icono" data-nota="${i}" title="Escribir una nota para la cocina" aria-label="Nota">${PC.icono('lapiz')}</button>
              <button class="btn-icono" data-quitar="${i}" title="${it.enviado ? 'Quitar (ya está en cocina: pide PIN del administrador)' : 'Quitar de la cuenta'}" aria-label="Quitar">${PC.icono('basura')}</button>
            </div>
          </div>
        </div>`;
      }).join('') : `<div class="vacio">${PC.icono('taco')}<div>Toque un producto para empezar</div></div>`}
    </div>
    <div class="cuenta-pie">
      <div class="cuenta-total"><span>${n ? PC.num(n) + (n === 1 ? ' producto' : ' productos') : 'Total'}</span><strong id="total-cuenta">${PC.q(total)}</strong></div>
      ${mesero ? `<div class="cuenta-botones mesero">
        <button class="btn btn-pri btn-grande" id="cocina" ${pendientes ? '' : 'disabled'} title="Mandar lo nuevo a la cocina">${PC.icono('cocina')}<span>Mandar a cocina${pendientes ? ' (' + pendientes + ')' : ''}</span></button>
        <button class="btn btn-sec" id="precuenta" ${c.items.length ? '' : 'disabled'} title="Imprimir la cuenta para que la revise el cliente">${PC.icono('impresora')}<span>Cuenta</span></button>
        <button class="btn btn-cafe" id="cobrar" ${c.items.length && !pendientes ? '' : 'disabled'} title="${pendientes ? 'Primero mande lo nuevo a la cocina' : 'Cobrar en la mesa'}">${PC.icono('dinero')}<span>Cobrar ${PC.q(total)}</span></button>
      </div>` : (() => { const coPri = c.tipo !== 'mostrador' && pendientes; return `${c.items.length ? `<p class="cuenta-sigue"><span class="vp-n">3</span>${coPri ? 'Mande a cocina y cobre cuando terminen' : 'Cobre o mande a cocina'}</p>` : ''}<div class="cuenta-botones ${coPri ? 'co-pri' : ''}">
        <button class="btn ${coPri ? 'btn-pri btn-grande' : 'btn-sec'}" id="cocina" ${c.items.length ? '' : 'disabled'} title="${pendientes ? 'Imprimir la comanda de lo que falta mandar a cocina' : 'Todo ya está en cocina'}">${PC.icono('cocina')}<span>${coPri ? 'Mandar a cocina' : 'Cocina'}${pendientes ? ' (' + pendientes + ')' : ''}</span></button>
        <button class="btn btn-sec" id="precuenta" ${c.items.length ? '' : 'disabled'} title="Imprimir la cuenta para que la revise el cliente">${PC.icono('impresora')}<span>Imprimir cuenta</span></button>
        <button class="btn ${coPri ? 'btn-sec' : 'btn-pri btn-grande'}" id="cobrar" ${c.items.length ? '' : 'disabled title="Agregue productos para cobrar"'} title="Cobrar esta cuenta">${PC.icono('dinero')}<span>Cobrar ${PC.q(total)}</span></button>
      </div>`; })()}
    </div>`;

  const paso = PC.pasoVenta(c);
  const gridV = caja.closest('.caja-grid');
  if (gridV) {
    PC._gridPaso = PC._gridPaso || new WeakMap();
    const antes = PC._gridPaso.get(c) || 0;
    PC._gridPaso.set(c, paso);
    gridV.classList.toggle('paso-1', paso === 1);
    if (antes && antes !== paso && (antes === 1 || paso === 1)) {
      gridV.classList.remove('pasa'); void gridV.offsetWidth; gridV.classList.add('pasa');
      clearTimeout(gridV._pasa); gridV._pasa = setTimeout(() => gridV.classList.remove('pasa'), 700);
    }
  }
  const pd = PC.$('#paso-donde');
  if (pd) PC.pintarPasoDonde(pd, c, paso);
  const movil = PC.$('#cuenta-movil');
  if (movil) {
    movil.classList.toggle('oculto', !c.items.length || !PC.modoMesero());
    movil.innerHTML = `<div><small>${titulo} · ${PC.num(n)} ${n === 1 ? 'producto' : 'productos'}</small><strong>${PC.q(total)}</strong></div><span class="btn btn-pri btn-chico">${PC.enFoco() ? 'Ver arriba' : 'Ver cuenta'}</span>`;
  }

  PC.$('#cerrar-hoja').onclick = () => PC.abrirHoja(false);
  PC.$('#cerrar-hoja').classList.toggle('oculto', !caja.classList.contains('abierta-movil'));
  const nueva = PC.$('#nueva');
  if (nueva) nueva.onclick = () => {
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.aviso(c.tipo === 'mesa' ? 'Mesa ' + c.mesa + ' queda abierta' : 'La cuenta queda guardada en Mesas y llevar');
    PC.pintarProductos(); PC.pintarCuenta();
  };
  PC.$('#atendio').onchange = e => { c.atendio = e.target.value; if (PC.db.cuentas.includes(c)) PC.guardar(); };
  PC.$$('[data-d]', caja).forEach(b => b.onclick = () => PC.cambiarDestino(c, b.dataset.d));
  const el = PC.$('#editar-llevar');
  if (el) el.onclick = () => PC.datosLlevar(c);
  PC.$$('[data-mas]', caja).forEach(b => b.onclick = () => { c.items[b.dataset.mas].cant++; PC.guardar(); PC.pintarProductos(); PC.pintarCuenta(); });
  PC.$$('[data-menos]', caja).forEach(b => b.onclick = () => {
    const it = c.items[b.dataset.menos];
    if (it.cant > 1 && !it.enviado) { it.cant--; PC.guardar(); PC.pintarProductos(); PC.pintarCuenta(); }
    else PC.quitarItem(c, Number(b.dataset.menos), it.cant > 1);
  });
  PC.$$('[data-quitar]', caja).forEach(b => b.onclick = () => PC.quitarItem(c, Number(b.dataset.quitar)));
  PC.$$('[data-nota]', caja).forEach(b => b.onclick = () => PC.notaItem(c, Number(b.dataset.nota)));
  PC.$('#cocina').onclick = () => PC.mandarCocina(c);
  const pc = PC.$('#pedir-cuenta');
  if (pc) pc.onclick = () => { PC.abrirHoja(false); c.pidioCuenta = true; PC.guardar(); PC.aviso('La caja ya sabe que la mesa ' + c.mesa + ' pide la cuenta'); location.hash = '#/mesero'; };
  PC.$('#precuenta').onclick = () => {
    if (c.tipo === 'mesa') { c.pidioCuenta = true; PC.guardar(); }
    PC.mostrarTicket('Cuenta para el cliente', PC.ticketPrecuenta(c));
  };
  PC.$('#cobrar').onclick = () => { PC.abrirHoja(false); PC.cobrar(c); };
  if (mesero) return;
  if (PC.db.cuentas.includes(c) && c.tipo === 'llevar') PC.conectarTablero(caja);
  PC.pintarAbiertas();
  if (PC.ruta() === 'caja') PC.sincRuta();
  if (animar) { const items = PC.$('#items'); items.scrollTop = items.scrollHeight; }
};

PC.pasoVenta = c => {
  if (PC.modoMesero()) return 0;
  if (!PC.db.cuentas.includes(c) && !c.items.length && c.tipo === 'mostrador' && !c.dondeOk) return 1;
  return c.items.length ? 3 : 2;
};

PC.pintarPasoDonde = (pd, c, paso) => {
  if (paso !== 1) { pd.innerHTML = ''; return; }
  const ops = [['mostrador', 'caja', 'Mostrador', 'Se cobra aquí y se lleva o se come de una vez'], ['mesa', 'mesa', 'Mesa', 'Elegir la mesa y mandar a cocina'], ['llevar', 'bolsa', 'Para llevar', 'Nombre, teléfono y si lo recogen o se lo llevan']];
  pd.innerHTML = `<div class="pd-cab"><span class="vp-n">1</span><div><h2>¿Para dónde es?</h2></div></div>
    <div class="pd-ops">${ops.map(([id, ic, n, t], k) => `<button class="pd-op" data-pd="${id}" style="--d:${k}" title="${n}"><span class="pd-ico">${PC.icono(ic)}</span><span class="pd-txt"><b>${n}</b></span>${PC.icono('flecha', 'pd-ir')}</button>`).join('')}</div>`;
  PC.$$('[data-pd]', pd).forEach(b => b.onclick = () => {
    if (pd.querySelector('.elegido')) return;
    const d = b.dataset.pd;
    b.classList.add('elegido');
    PC.$('.pd-ops', pd).classList.add('eligiendo');
    setTimeout(() => {
      if (d !== 'mostrador') { PC.$$('.elegido, .eligiendo', pd).forEach(x => x.classList.remove('elegido', 'eligiendo')); return PC.cambiarDestino(c, d); }
      c.dondeOk = true;
      PC.pintarCuenta();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 170);
  });
};

PC.pasosHtml = c => {
  const p = PC.pasoVenta(c);
  if (!p) return '';
  PC._vpVisto = PC._vpVisto || new WeakMap();
  const pv = PC._vpVisto.get(c);
  PC._vpVisto.set(c, p);
  const pasa = pv && pv !== p ? (p > pv ? ' pasa' : ' pasa atras') : '';
  const donde = c.tipo === 'mesa' ? 'Mesa ' + c.mesa : c.tipo === 'llevar' ? 'Para llevar' : 'Mostrador';
  const n = c.items.reduce((a, i) => a + i.cant, 0);
  const volver = p > 1 && !PC.db.cuentas.includes(c) && !c.items.length;
  const ps = [['Para dónde', p > 1 ? donde : 'Elija una'], ['Productos', n ? PC.num(n) + (n === 1 ? ' producto' : ' productos') : 'Toque en la lista'], ['Cobrar o cocina', p === 3 ? 'Abajo de la cuenta' : 'Al final']];
  return `<ol class="v-pasos${pasa}" aria-label="Pasos de la venta">${ps.map(([t, s], k) => {
    const i = k + 1;
    const est = i < p ? 'hecho' : i === p ? 'actual' : '';
    const boton = i === 1 && volver;
    return `<li class="${est}" ${i === p ? 'aria-current="step"' : ''}>${boton ? '<button class="vp-b" data-vp1 title="Cambiar para dónde es">' : '<div class="vp-b">'}<span class="vp-n">${i < p ? PC.icono('check') : i}</span><span class="vp-t"><b>${t}</b><small>${PC.esc(s)}</small></span>${boton ? '</button>' : '</div>'}</li>`;
  }).join('')}</ol>`;
};

PC.quitarItem = async (c, i, soloUno) => {
  const it = c.items[i];
  if (it.enviado) {
    const u = await PC.pedirPin({ titulo: 'Quitar algo que ya está en cocina', texto: `«${PC.esc(it.nombre)}» ya se mandó a cocina. Para quitarlo se necesita el PIN del administrador.`, rol: 'dueno' });
    if (!u) return;
    PC.db.quitados = PC.db.quitados || [];
    PC.db.quitados.push({ fecha: PC.hoy(), hora: PC.ahora(), suc: c.suc, nombre: it.nombre, cant: soloUno ? 1 : it.cant, precio: it.precio, autorizo: u.id, destino: PC.destinoTexto(c) });
  }
  if (soloUno) it.cant--; else c.items.splice(i, 1);
  if (!c.items.length && c.tipo === 'mostrador' && PC.db.cuentas.includes(c)) { PC.db.cuentas = PC.db.cuentas.filter(x => x !== c); PC.estado.cuentaId = null; }
  PC.guardar(); PC.pintarProductos(); PC.pintarCuenta();
};

PC.notaItem = (c, i) => {
  const it = c.items[i];
  const { v } = PC.ventana({
    titulo: 'Nota para la cocina', ancho: 460,
    cuerpo: `<p class="texto-ventana"><b>${it.cant} × ${PC.esc(it.nombre)}</b></p>
      <div class="chips">${PC.NOTAS_RAPIDAS.map(n => `<button class="chip" data-n="${n}" title="Agregar «${n}»">${n}</button>`).join('')}</div>
      <label class="campo"><span>Nota</span><input class="entrada" id="nota" maxlength="80" value="${PC.esc(it.nota)}" placeholder="Ej.: sin cebolla"></label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar nota', icono: 'check', clase: 'btn-pri', accion: v2 => {
        it.nota = PC.$('#nota', v2).value.trim();
        if (it.enviado && it.nota) it.enviado = false;
        PC.guardar(); PC.pintarCuenta();
      } }
    ]
  });
  PC.$$('[data-n]', v).forEach(b => b.onclick = () => {
    const inp = PC.$('#nota', v);
    inp.value = inp.value ? inp.value + ', ' + b.dataset.n.toLowerCase() : b.dataset.n;
  });
};

PC.cambiarDestino = (c, d) => {
  if (d === 'mostrador') {
    if (c.tipo === 'mesa' && c.items.length) { PC.aviso('Para sacar la mesa, use «Nueva» o cobre la cuenta', 'error'); return; }
    c.tipo = 'mostrador'; c.mesa = null;
    if (PC.db.cuentas.includes(c)) PC.guardar();
    return PC.pintarCuenta();
  }
  if (d === 'llevar') return PC.datosLlevar(c, true);
  PC.elegirMesa(c);
};

PC.elegirMesa = (c, titulo) => {
  const s = PC.suc(c.suc);
  const ocupadas = PC.mesasOcupadas(c.suc);
  PC.ventana({
    titulo: titulo || '¿En qué mesa?', ancho: 520,
    cuerpo: `<div class="mesas-grid" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr))">
      ${Array.from({ length: s.mesas }, (_, k) => k + 1).map(m => {
        const oc = ocupadas.includes(m) && !(c.tipo === 'mesa' && c.mesa === m);
        return `<button class="mesa ${oc ? 'ocupada' : 'libre'}" style="min-height:84px;align-items:center;justify-content:center" data-m="${m}" ${oc ? 'disabled title="Ocupada"' : 'title="Usar la mesa ' + m + '"'}><span class="num">${m}</span><span class="det">${oc ? 'Ocupada' : 'Libre'}</span></button>`;
      }).join('')}</div>`,
    alAbrir: (v, cerrar) => PC.$$('[data-m]:not([disabled])', v).forEach(b => b.onclick = () => {
      c.tipo = 'mesa'; c.mesa = Number(b.dataset.m); c.nombre = ''; c.tel = '';
      PC.fijarCuenta(c); PC.guardar(); cerrar(); PC.pintarCuenta(); PC.aviso('Cuenta en la mesa ' + c.mesa);
    })
  });
};

PC.mandarCocina = c => {
  const nuevos = c.items.filter(i => !i.enviado);
  if (!nuevos.length) return PC.mostrarTicket('Comanda (todo ya estaba en cocina)', PC.ticketComanda(c, c.items));
  const html = PC.ticketComanda(c, nuevos);
  nuevos.forEach(i => i.enviado = true);
  if (c.tipo === 'llevar' && (!c.estado || c.estado !== 'camino')) c.estado = 'cocina';
  PC.fijarCuenta(c);
  PC.crearComanda(c, nuevos);
  PC.guardar();
  if (PC.modoMesero()) { PC.abrirHoja(false); PC.aviso('Mandado a cocina'); PC.estado.cuentaId = null; location.hash = '#/mesero'; return; }
  PC.pintarCuenta();
  PC.mostrarTicket('Comanda para la cocina', html);
};

PC.COLOR_PERSONA = ['#E8833A', '#3F9A5B', '#3C7CC4', '#B5539A', '#C9A227', '#7A5AC8', '#D14B3F', '#2E9AA0'];

PC.cobrar = c => {
  const r2 = n => Math.round(n * 100) / 100;
  const r3 = n => Math.round(n * 1000) / 1000;
  const sub = () => PC.totalItems(c.items);
  const sub0 = sub();
  const g = c.cobro;
  const st = {
    modo: g ? 'iguales' : 'junto', n: g ? g.n : 2,
    propRate: g ? g.propRate : 0, descRate: g ? g.descRate : 0, autorizo: g ? g.autorizo : null, pp: g && g.propRate ? 'fijo' : '0',
    imprimir: true, nPers: 2, activa: 0, abierta: null, pagadas: [], M: 0, pw: null
  };
  const nuevoPw = () => ({ forma: c.pagoWeb || 'efectivo', recibido: c.pagoWeb === 'efectivo' && c.conCuanto ? String(c.conCuanto) : '', boleta: '', mixEf: '', mixOtra: 'tarjeta' });
  st.pw = nuevoPw();
  let unidades = [];
  c.items.forEach(it => { let r = it.cant; while (r > 0.0001) { const f = Math.min(1, r); unidades.push({ it, frac: f, duenos: [], partido: false }); r = r3(r - f); } });
  const montoDe = s => r2(r2(s) - r2(s * st.descRate) + r2(s * st.propRate));
  const T = () => montoDe(sub());
  const pagados = () => (c.cobro && c.cobro.pagados) || [];
  const yaPagado = () => r2(pagados().reduce((a, ps) => a + ps.reduce((b, x) => b + x.monto, 0), 0));
  const parteIgual = () => { const q = st.n - pagados().length; return q > 0 ? r2((T() - yaPagado()) / q) : 0; };
  const precioU = u => u.it.precio * u.frac;
  const cuota = u => u.frac / (u.partido ? 2 : 1);
  const subP = p => unidades.reduce((a, u) => a + (u.duenos.includes(p) ? u.it.precio * cuota(u) : 0), 0);
  const sinAsignar = () => r2(unidades.reduce((a, u) => a + precioU(u) * (1 - Math.min(1, u.duenos.length / (u.partido ? 2 : 1))), 0));
  const bloqueado = () => pagados().length > 0;

  const { v, cerrar } = PC.ventana({
    titulo: 'Cobrar · ' + PC.destinoTexto(c), ancho: 640,
    cuerpo: `<div class="resumen-cobro cb-hero" id="cb-res"></div>
      <div id="cb-zona"></div>
      <details class="cb-mas" ${g ? 'open' : ''}><summary title="Dividir la cuenta, poner propina o descuento">${PC.icono('mas')}<span>Dividir, propina o descuento</span><small id="cb-mas-txt"></small>${PC.icono('abajo', 'cb-mas-fl')}</summary>
      <div class="cb-mas-cuerpo">
      <span class="cb-paso-t">¿Quién paga?</span>
      <div class="cb-modos" role="group" aria-label="Cómo pagan">
        <button data-modo="junto" title="Una sola persona paga todo">${PC.icono('dinero')}<span>Todo junto</span></button>
        <button data-modo="iguales" title="Se divide el total en partes iguales">${PC.icono('dividir')}<span>Partes iguales</span></button>
        <button data-modo="persona" title="Cada quien paga lo suyo">${PC.icono('usuario')}<span>Por persona</span></button>
      </div>
      <span class="cb-paso-t">Propina y descuento</span>
      <div class="cb-extras">
        <div class="chips" id="cb-props">
          <button class="chip" data-pp="0" title="Sin propina">Sin propina</button>
          <button class="chip" data-pp="5" title="Propina del 5 %">5 %</button>
          <button class="chip" data-pp="10" title="Propina del 10 %">10 %</button>
          <button class="chip" data-pp="otra" title="Escribir la propina">Otra</button>
        </div>
        <button class="btn btn-sec btn-chico" id="cb-desc" title="Aplicar un descuento (pide PIN del administrador)">${PC.icono('candado')}<span>Descuento</span></button>
      </div>
      <input class="entrada oculto" id="cb-prop" type="number" inputmode="decimal" min="0" step="0.5" placeholder="Propina en Q" aria-label="Propina en Q">
      </div></details>
      <label class="casilla"><input type="checkbox" id="cb-imp" checked> Imprimir el ticket del cliente</label>`,
    botones: [{ texto: 'Cerrar', clase: 'btn-sec' }]
  });

  const pagoHtml = M => {
    const pw = st.pw;
    const ops = [...new Set([Math.ceil(M), Math.ceil(M / 50) * 50, Math.ceil(M / 100) * 100, 200].filter(x => x >= M))].slice(0, 4);
    let det;
    if (pw.forma === 'efectivo') det = `<span class="cb-paso-t">¿Con cuánto paga?</span>
      <div class="billetes">${ops.map(o => `<button class="chip" data-billete="${o}" title="Paga con ${PC.q(o)}">${o === M ? 'Exacto' : PC.q(o)}</button>`).join('')}</div>
      <label class="campo cb-otro"><span>Otro monto</span><input class="entrada" data-pw="recibido" type="number" inputmode="decimal" min="0" step="1" placeholder="Vacío = exacto" value="${pw.recibido}"></label>`;
    else if (pw.forma === 'mixto') det = `<label class="campo"><span>Paga en efectivo (Q)</span><input class="entrada" data-pw="mixEf" type="number" inputmode="decimal" min="0" step="1" placeholder="0.00" value="${pw.mixEf}"></label>
      <div class="campo"><span>El resto <b data-resto></b> con</span><div class="chips">${['tarjeta', 'transferencia'].map(f => `<button class="chip ${pw.mixOtra === f ? 'activo' : ''}" data-mixotra="${f}" title="El resto con ${f}">${PC.icono(f === 'tarjeta' ? 'tarjeta' : 'banco')}<span>${f === 'tarjeta' ? 'Tarjeta' : 'Transferencia'}</span></button>`).join('')}</div></div>`;
    else det = `<label class="campo"><span>${pw.forma === 'tarjeta' ? 'No. de autorización del voucher' : 'No. de boleta o referencia'} (opcional)</span><input class="entrada" data-pw="boleta" maxlength="30" value="${PC.esc(pw.boleta)}" placeholder="Ej.: 012345"></label>`;
    return `<div class="cb-pago">
      <span class="cb-paso-t">¿Cómo paga?</span>
      <div class="formas">${[...PC.FORMAS, { id: 'mixto', nombre: 'Mixto', icono: 'dividir' }].map(f => `<button class="forma ${f.id === pw.forma ? 'activo' : ''}" data-forma="${f.id}" title="${f.id === 'mixto' ? 'Una parte en efectivo y el resto con tarjeta o transferencia' : 'Cobrar con ' + f.nombre.toLowerCase()}">${PC.icono(f.icono)}<span>${f.nombre}</span></button>`).join('')}</div>
      ${det}
      <div class="cb-vuelto" data-vuelto></div>
      <button class="btn btn-pri btn-grande cb-ok" data-ok>${PC.icono('check')}<span>Cobrar ${PC.q(M)}</span></button>
    </div>`;
  };
  const valido = M => {
    const pw = st.pw;
    if (!(M > 0)) return false;
    if (pw.forma === 'efectivo') return !pw.recibido || parseFloat(pw.recibido) >= M - 0.001;
    if (pw.forma === 'mixto') { const ef = parseFloat(pw.mixEf) || 0; return ef > 0 && ef < M; }
    return true;
  };
  const pagosDe = M => {
    const pw = st.pw;
    if (pw.forma === 'efectivo') return [{ forma: 'efectivo', monto: M, recibido: pw.recibido ? parseFloat(pw.recibido) : M }];
    if (pw.forma === 'mixto') { const ef = r2(Math.min(M, parseFloat(pw.mixEf) || 0)); return [{ forma: 'efectivo', monto: ef, recibido: ef }, { forma: pw.mixOtra, monto: r2(M - ef), boleta: '' }]; }
    return [{ forma: pw.forma, monto: M, boleta: pw.boleta }];
  };
  const refrescarPago = () => {
    const M = st.M;
    const vu = PC.$('[data-vuelto]', v);
    if (vu) {
      const pw = st.pw;
      const r = parseFloat(pw.recibido) || 0;
      vu.innerHTML = pw.forma === 'efectivo' && pw.recibido ? (r >= M - 0.001 ? `<div class="l vuelto"><span>Vuelto</span><span>${PC.q(r - M)}</span></div>` : `<div class="l falta"><span>Falta</span><span>${PC.q(M - r)}</span></div>`) : '';
      const resto = PC.$('[data-resto]', v);
      if (resto) resto.textContent = PC.q(Math.max(0, M - (parseFloat(pw.mixEf) || 0)));
    }
    const ok = PC.$('[data-ok]', v);
    if (ok) { ok.disabled = !valido(M); ok.title = valido(M) ? 'Registrar el cobro' : st.pw.forma === 'mixto' ? 'Escriba cuánto paga en efectivo' : 'Lo que recibe es menos que el total'; }
  };

  const resumen = () => {
    const s = sub();
    const prop = r2(s * st.propRate);
    const desc = r2(s * st.descRate);
    let extra = '';
    if (st.modo === 'iguales' && pagados().length) extra = `<div class="l"><span>Ya pagaron</span><span>${PC.q(yaPagado())}</span></div><div class="l falta"><span>Falta</span><span>${PC.q(T() - yaPagado())}</span></div>`;
    if (st.modo === 'persona') { const sa = sinAsignar(); if (sa > 0.004) extra = `<div class="l falta"><span>Sin asignar</span><span>${PC.q(montoDe(sa))}</span></div>`; }
    PC.$('#cb-res', v).innerHTML = `
      <div class="l total"><span>Total a cobrar</span><span>${PC.q(T())}</span></div>
      ${desc || prop ? `<div class="l chico"><span>Subtotal</span><span>${PC.q(s)}</span></div>` : ''}
      ${desc ? `<div class="l chico"><span>Descuento</span><span>− ${PC.q(desc)}</span></div>` : ''}
      ${prop ? `<div class="l chico"><span>Propina</span><span>${PC.q(prop)}</span></div>` : ''}${extra}`;
  };

  const pintar = () => {
    PC.$$('[data-modo]', v).forEach(b => { b.classList.toggle('activo', b.dataset.modo === st.modo); b.disabled = bloqueado() && b.dataset.modo !== 'iguales'; });
    PC.$$('[data-pp]', v).forEach(b => { b.classList.toggle('activo', b.dataset.pp === st.pp || (st.pp === 'fijo' && b.dataset.pp === 'otra')); b.disabled = bloqueado(); });
    PC.$('#cb-desc', v).disabled = bloqueado();
    const mt = [st.modo === 'iguales' ? 'Entre ' + st.n : st.modo === 'persona' ? 'Por persona' : '', st.propRate ? 'Propina' : '', st.descRate ? 'Descuento' : ''].filter(Boolean).join(' · ');
    PC.$('#cb-mas-txt', v).textContent = mt;
    const z = PC.$('#cb-zona', v);
    st.M = 0;
    if (st.modo === 'junto') {
      st.M = T();
      z.innerHTML = pagoHtml(st.M);
    } else if (st.modo === 'iguales') {
      const ps = pagados();
      const sig = ps.length;
      st.M = sig < st.n ? (sig === st.n - 1 ? r2(T() - yaPagado()) : parteIgual()) : 0;
      z.innerHTML = `<div class="cb-n"><span>¿Entre cuántos?</span><span class="cant"><button data-n="-1" aria-label="Uno menos" ${bloqueado() || st.n <= 2 ? 'disabled' : ''}>${PC.icono('menos')}</button><b>${st.n}</b><button data-n="1" aria-label="Uno más" ${bloqueado() || st.n >= 20 ? 'disabled' : ''}>${PC.icono('mas')}</button></span><span class="cb-n-txt">${PC.q(parteIgual() || st.M)} cada uno</span></div>
        <ol class="cb-partes">${Array.from({ length: st.n }, (_, k) => {
          if (k < sig) { const p = ps[k]; return `<li class="cb-parte pagada"><span class="cb-dot">${PC.icono('check')}</span><span class="cb-pt"><b>Parte ${k + 1}</b><small>${p.map(x => PC.formaNombre(x.forma)).join(' + ')}</small></span><b>${PC.q(p.reduce((a, x) => a + x.monto, 0))}</b></li>`; }
          if (k === sig) return `<li class="cb-parte abierta"><span class="cb-dot">${k + 1}</span><span class="cb-pt"><b>Parte ${k + 1} de ${st.n}</b><small>Cobrando ahora</small></span><b>${PC.q(st.M)}</b>${pagoHtml(st.M)}</li>`;
          return `<li class="cb-parte"><span class="cb-dot">${k + 1}</span><span class="cb-pt"><b>Parte ${k + 1}</b><small>Falta</small></span><b>${PC.q(parteIgual())}</b></li>`;
        }).join('')}</ol>`;
    } else {
      const pers = Array.from({ length: st.nPers }, (_, k) => k);
      const libres = pers.filter(p => !st.pagadas.includes(p));
      if (st.pagadas.includes(st.activa)) st.activa = libres[0] != null ? libres[0] : 0;
      z.innerHTML = `<div class="cb-quien">
          <span class="cb-q-txt">Toque a la persona y luego lo que comió</span>
          <div class="chips">${pers.map(k => `<button class="chip cb-p ${k === st.activa ? 'activo' : ''}" data-persona="${k}" style="--pc:${PC.COLOR_PERSONA[k % 8]}" ${st.pagadas.includes(k) ? 'disabled title="Ya pagó"' : `title="Asignar a la persona ${k + 1}"`}><i></i><span>Persona ${k + 1}</span></button>`).join('')}
          <button class="chip" data-mas-persona title="Una persona más" ${st.nPers >= 8 ? 'disabled' : ''}>${PC.icono('mas')}<span>Persona</span></button></div>
        </div>
        <div class="cb-unidades">${unidades.map((u, k) => `<div class="cb-u ${u.duenos.length ? 'con' : ''}" style="${u.duenos.length ? '--pc:' + PC.COLOR_PERSONA[u.duenos[0] % 8] + ';--pc2:' + PC.COLOR_PERSONA[(u.duenos[1] != null ? u.duenos[1] : u.duenos[0]) % 8] : ''}">
            <button class="cb-u-b" data-u="${k}" title="Asignar a la persona ${st.activa + 1}"><b>${u.frac < 1 ? PC.cantTxt(u.frac) + ' ' : ''}${PC.esc(u.it.nombre)}</b><small>${PC.q(precioU(u))}${u.partido ? ' · a medias' : ''}</small><span class="cb-u-d">${u.duenos.map(d => `<i style="background:${PC.COLOR_PERSONA[d % 8]}">${d + 1}</i>`).join('')}</span></button>
            <button class="cb-medio ${u.partido ? 'activo' : ''}" data-medio="${k}" title="${u.partido ? 'Ya no partir' : 'Partir entre dos personas'}" aria-label="Partir">½</button>
          </div>`).join('') || '<p class="cp-vacio">Ya pagaron todo</p>'}</div>
        <ul class="cb-plista">${pers.map(k => {
          const sp = subP(k);
          const pagada = st.pagadas.includes(k);
          if (st.abierta === k) st.M = montoDe(sp);
          return `<li class="cb-pfila ${pagada ? 'pagada' : ''} ${st.abierta === k ? 'abierta' : ''}" style="--pc:${PC.COLOR_PERSONA[k % 8]}">
            <span class="cb-dot">${pagada ? PC.icono('check') : k + 1}</span>
            <span class="cb-pt"><b>Persona ${k + 1}</b><small>${pagada ? 'Ya pagó' : sp ? (n => n + (n === 1 ? ' cosa' : ' cosas'))(unidades.filter(u => u.duenos.includes(k)).length) : 'Nada todavía'}</small></span>
            <b>${PC.q(pagada ? 0 : montoDe(sp))}</b>
            ${pagada ? '' : st.abierta === k ? `<button class="btn btn-sec btn-chico" data-cobrar-p="" title="Cerrar">${PC.icono('x')}<span>Cerrar</span></button>` : `<button class="btn btn-pri btn-chico" data-cobrar-p="${k}" ${sp ? '' : 'disabled'} title="Cobrarle a la persona ${k + 1}">${PC.icono('dinero')}<span>Cobrar</span></button>`}
            ${st.abierta === k ? pagoHtml(st.M) : ''}
          </li>`;
        }).join('')}</ul>`;
    }
    resumen();
    refrescarPago();
  };

  const registrar = (items, pagos, extra) => {
    const subtotal = r2(PC.totalItems(items));
    const desc = r2(subtotal * st.descRate);
    const prop = r2(subtotal * st.propRate);
    PC.db.folios[c.suc] = (PC.db.folios[c.suc] || 0) + 1;
    const venta = {
      id: PC.id('v'), folio: PC.db.folios[c.suc], suc: c.suc, fecha: PC.hoy(), hora: PC.horaDe(new Date()),
      tipo: c.tipo, mesa: c.mesa, nombre: c.nombre, tel: c.tel, entrega: c.entrega || null, dir: c.dir || '', envio: c.envio || 0, repartidor: c.repartidor || null,
      items: items.map(it => ({ ...it, costo: PC.costoItem(it) })), subtotal, descuento: desc, propina: prop, total: r2(subtotal - desc + prop),
      forma: pagos.length === 1 ? pagos[0].forma : 'mixto', pagos,
      recibido: r2(pagos.filter(x => x.forma === 'efectivo').reduce((a, x) => a + (x.recibido || x.monto), 0)), boleta: (pagos.find(x => x.boleta) || {}).boleta || '',
      atendio: c.atendio, usuario: PC.usuario().id, web: c.web || null, autorizoDescuento: st.descRate ? st.autorizo : null, ...(extra || {})
    };
    PC.db.ventas.push(venta);
    PC.aplicarVenta(venta);
    return venta;
  };
  const vueltoDe = pagos => pagos.reduce((a, x) => a + (x.forma === 'efectivo' && x.recibido > x.monto ? x.recibido - x.monto : 0), 0);
  const ticket = vt => { if (st.imprimir) PC.mostrarTicket('Ticket No. ' + String(vt.folio).padStart(5, '0'), PC.ticketVenta(vt)); };
  const acabar = (vt, pagos) => {
    PC.db.cuentas = PC.db.cuentas.filter(x => x.id !== c.id);
    PC.estado.cuentaId = null; PC.estado.borrador = null; PC.estado.rapida = false;
    PC.guardar();
    PC.abrirHoja(false);
    cerrar();
    const vu = vueltoDe(pagos);
    setTimeout(() => {
      PC.pintarVista();
      PC.aviso('Cobrado ' + PC.q(vt.total) + (vu > 0.004 ? ' · vuelto ' + PC.q(vu) : ''));
      PC.trasVolver(() => ticket(vt));
    }, 80);
  };
  const cobrarAbierto = () => {
    const M = st.M;
    if (!valido(M)) return;
    const pagos = pagosDe(M);
    if (st.modo === 'junto') { acabar(registrar(c.items, pagos), pagos); return; }
    if (st.modo === 'iguales') {
      if (!c.cobro) c.cobro = { n: st.n, propRate: st.propRate, descRate: st.descRate, autorizo: st.autorizo, pagados: [] };
      c.cobro.pagados.push(pagos);
      if (c.cobro.pagados.length >= st.n) {
        const todos = c.cobro.pagados.flat();
        delete c.cobro;
        acabar(registrar(c.items, todos, { partes: st.n }), todos);
        return;
      }
      PC.fijarCuenta(c); PC.guardar();
      const vu = vueltoDe(pagos);
      PC.aviso('Parte ' + c.cobro.pagados.length + ' de ' + st.n + ' cobrada' + (vu > 0.004 ? ' · vuelto ' + PC.q(vu) : ''));
      st.pw = nuevoPw(); pintar(); PC.pintarCuenta();
      return;
    }
    const k = st.abierta;
    const mapa = new Map();
    unidades.filter(u => u.duenos.includes(k)).forEach(u => mapa.set(u.it, r3((mapa.get(u.it) || 0) + cuota(u))));
    const items = [...mapa].map(([it, cant]) => ({ ...it, cant }));
    const vt = registrar(items, pagos, { persona: 'Persona ' + (k + 1) });
    unidades.forEach(u => {
      if (!u.duenos.includes(k)) return;
      const q = cuota(u);
      u.it.cant = r3(u.it.cant - q);
      u.frac = r3(u.frac - q);
      u.duenos = u.duenos.filter(d => d !== k);
      u.partido = false;
    });
    unidades = unidades.filter(u => u.frac > 0.0001);
    c.items = c.items.filter(it => it.cant > 0.0001);
    st.pagadas.push(k);
    if (!c.items.length) { acabar(vt, pagos); return; }
    PC.fijarCuenta(c); PC.guardar();
    const vu = vueltoDe(pagos);
    PC.aviso('Persona ' + (k + 1) + ' pagó ' + PC.q(vt.total) + (vu > 0.004 ? ' · vuelto ' + PC.q(vu) : ''));
    st.abierta = null; st.pw = nuevoPw();
    pintar(); PC.pintarProductos(); PC.pintarCuenta();
    ticket(vt);
  };

  v.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !v.contains(b) || b.disabled) return;
    const d = b.dataset;
    if (d.modo) { st.modo = d.modo; st.abierta = null; st.pw = nuevoPw(); pintar(); }
    else if (d.pp != null) {
      const inp = PC.$('#cb-prop', v);
      st.pp = d.pp;
      if (d.pp === 'otra') { inp.classList.remove('oculto'); inp.focus(); st.propRate = sub() ? (parseFloat(inp.value) || 0) / sub() : 0; }
      else { inp.classList.add('oculto'); st.propRate = Number(d.pp) / 100; }
      pintar();
    }
    else if (d.n) { st.n = Math.max(2, Math.min(20, st.n + Number(d.n))); pintar(); }
    else if (d.persona) { st.activa = Number(d.persona); pintar(); }
    else if (d.masPersona != null) { if (st.nPers < 8) { st.activa = st.nPers; st.nPers++; } pintar(); }
    else if (d.u) {
      const u = unidades[Number(d.u)];
      const p = st.activa;
      if (st.pagadas.includes(p)) return;
      if (u.duenos.includes(p)) u.duenos = u.duenos.filter(x => x !== p);
      else if (u.partido && u.duenos.length < 2) u.duenos.push(p);
      else u.duenos = [p];
      pintar();
    }
    else if (d.medio) { const u = unidades[Number(d.medio)]; u.partido = !u.partido; if (!u.partido) u.duenos = u.duenos.slice(0, 1); pintar(); }
    else if (d.cobrarP != null) { st.abierta = d.cobrarP === '' ? null : Number(d.cobrarP); st.pw = nuevoPw(); pintar(); }
    else if (d.forma) { st.pw.forma = d.forma; pintar(); }
    else if (d.billete) { st.pw.recibido = d.billete; const i = PC.$('[data-pw="recibido"]', v); if (i) i.value = d.billete; refrescarPago(); }
    else if (d.mixotra) { st.pw.mixOtra = d.mixotra; pintar(); }
    else if (d.ok != null) cobrarAbierto();
  });
  v.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.pw;
    if (k) { st.pw[k] = e.target.value; refrescarPago(); return; }
    if (e.target.id === 'cb-prop') { st.propRate = sub() ? Math.max(0, parseFloat(e.target.value) || 0) / sub() : 0; const z = PC.$('#cb-zona', v); pintar(); PC.$('#cb-prop', v).focus(); }
  });
  PC.$('#cb-imp', v).onchange = e => st.imprimir = e.target.checked;
  PC.$('#cb-desc', v).onclick = async () => {
    const u = await PC.pedirPin({ titulo: 'Descuento', texto: 'El descuento necesita el PIN del administrador.', rol: 'dueno' });
    if (!u) return;
    const s = sub();
    PC.ventana({
      titulo: 'Descuento', ancho: 400,
      cuerpo: `<div class="chips">${[5, 10, 15, 20].map(x => `<button class="chip" data-dp="${x}" title="Descontar ${x} %">${x} %</button>`).join('')}</div>
        <label class="campo"><span>O un monto en Q</span><input class="entrada" id="dq" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0.00"></label>`,
      botones: [{ texto: 'Quitar descuento', clase: 'btn-sec', accion: () => { st.descRate = 0; pintar(); } }, { texto: 'Aplicar', clase: 'btn-pri', accion: w => { st.descRate = s ? Math.min(s, parseFloat(PC.$('#dq', w).value) || 0) / s : 0; st.autorizo = u.id; pintar(); } }],
      alAbrir: (w, cer) => PC.$$('[data-dp]', w).forEach(b => b.onclick = () => { st.descRate = Number(b.dataset.dp) / 100; st.autorizo = u.id; cer(); pintar(); })
    });
  };
  pintar();
};

PC.botonesLlevar = c => {
  const e = c.estado || 'cocina';
  const dom = c.entrega === 'domicilio';
  const av = c.avisos || {};
  const est = { cocina: ['En cocina', 'et-naranja'], listo: ['Listo', 'et-verde'], camino: ['En camino', 'et-gris'] }[e] || ['En cocina', 'et-naranja'];
  const b = [];
  if (c.tel && e === 'cocina' && !av.recibido) b.push(`<button class="btn btn-sec btn-chico" data-wa="${c.id}" data-tipo="recibido" title="Avisarle por WhatsApp que ya recibimos su pedido">${PC.icono('whatsapp')}<span>Recibido</span></button>`);
  if (e === 'cocina') b.push(`<button class="btn btn-sec btn-chico" data-listo="${c.id}" title="Marcar que ya está listo">${PC.icono('check')}<span>Listo</span></button>`);
  if (e === 'listo' && dom) b.push(`<button class="btn btn-sec btn-chico" data-sale="${c.id}" title="Marcar que salió a entregar">${PC.icono('moto')}<span>Salió</span></button>`);
  if (c.tel && (e === 'camino' || (e === 'listo' && !dom))) b.push(`<button class="btn btn-sec btn-chico" data-wa="${c.id}" data-tipo="${e === 'camino' ? 'camino' : 'listo'}" title="Volver a avisarle por WhatsApp">${PC.icono('whatsapp')}<span>Avisar</span></button>`);
  return `<div class="llevar-acc"><span class="etiqueta ${est[1]}">${est[0]}</span>${b.join('')}</div>`;
};

PC.etiquetaAbierta = c => {
  if (c.tipo === 'mesa') return 'Mesa ' + c.mesa;
  if (c.tipo === 'llevar') return c.nombre || 'Llevar';
  return 'En espera';
};

PC.estadoCuenta = (c, llamadas, comandas) => {
  const ll = c.tipo === 'mesa' ? llamadas.filter(l => l.mesa === c.mesa) : [];
  const pedido = ll.find(l => l.tipo === 'pedido');
  const pide = ll.find(l => l.tipo === 'cuenta');
  const llama = ll.find(l => l.tipo !== 'cuenta' && l.tipo !== 'pedido');
  const ks = comandas.filter(k => k.cuenta === c.id);
  const lista = ks.some(k => k.listo && !k.llevado);
  const enCocina = ks.some(k => !k.listo);
  const sin = c.items.some(i => !i.enviado);
  const min = c.abierta ? PC.minDesde(c.abierta) : 0;
  const tiempo = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + PC.pad(m % 60);
  if (c.tipo === 'mesa') {
    if (pide || c.pidioCuenta) return { t: 'Pide la cuenta', k: 'rojo', ico: 'dinero', acc: pide ? `<button class="btn btn-pri btn-chico" data-llc="${pide.id}" data-k="${c.id}" title="Imprimir la cuenta de la mesa ${c.mesa}">${PC.icono('impresora')}<span>Imprimir cuenta</span></button>` : '' };
    if (pedido) return { t: 'Mandó su comanda', k: 'naranja', ico: 'lista', acc: `<button class="btn btn-pri btn-chico" data-pedido="${pedido.id}" title="Ver lo que pidió la mesa ${c.mesa}">${PC.icono('ojo')}<span>Revisar</span></button>` };
    if (llama) return { t: 'Llama · ' + tiempo(PC.minDesde(llama.iso)), k: 'amarillo', ico: 'campana', acc: `<button class="btn btn-pri btn-chico" data-atender="${llama.id}" title="Quitar el aviso: ya se atendió">${PC.icono('check')}<span>Ya voy</span></button>` };
    if (lista) return { t: 'Comida lista', k: 'verde', ico: 'check' };
    if (sin) return { t: 'Falta mandar a cocina', k: 'amarillo', ico: 'cocina' };
    if (enCocina) return { t: 'En cocina', k: 'naranja', ico: 'cocina' };
    if (!c.items.length) return { t: 'Sin pedido', k: 'gris', ico: 'lista' };
    return { t: 'Comiendo · ' + tiempo(min), k: 'gris', ico: 'reloj' };
  }
  const e = c.estado || 'cocina';
  const dom = c.entrega === 'domicilio';
  if (e === 'camino') return { t: 'En camino', k: 'cafe', ico: 'moto' };
  if (e === 'listo') return { t: dom ? 'Listo para salir' : 'Listo para entregar', k: 'verde', ico: 'check' };
  if (sin) return { t: 'Falta mandar a cocina', k: 'amarillo', ico: 'cocina' };
  return { t: 'En cocina' + (c.horaEntrega ? ' · sale ' + c.horaEntrega : ''), k: 'naranja', ico: 'cocina' };
};

PC.enFoco = () => !PC.modoMesero() && (!!PC.estado.rapida || (!!PC.estado.cuentaId && PC.db.cuentas.some(c => c.id === PC.estado.cuentaId && c.suc === PC.sucActual())));

PC.pintarAbiertas = () => {
  const zona = PC.$('#abiertas');
  if (!zona) return;
  const suc = PC.sucActual();
  const activa = PC.cuentaActiva();
  const cuentas = PC.db.cuentas.filter(c => c.suc === suc);
  const llamadas = PC.pendientes(suc);
  const comandas = PC.comandasDe(suc);
  const mesas = cuentas.filter(c => c.tipo === 'mesa').sort((a, b) => a.mesa - b.mesa);
  const llevar = cuentas.filter(c => c.tipo !== 'mesa').sort((a, b) => (a.abierta < b.abierta ? -1 : 1));
  const sueltas = llamadas.filter(l => !mesas.some(c => c.mesa === l.mesa));
  const bor = PC.estado.borrador && PC.estado.borrador.suc === suc ? PC.estado.borrador : null;
  const borTit = !bor || bor.tipo === 'mostrador' ? 'Venta rápida' : bor.tipo === 'llevar' ? (bor.nombre || 'Llevar nuevo') : 'Mesa ' + bor.mesa;
  const fila = c => {
    const st = PC.estadoCuenta(c, llamadas, comandas);
    const ic = c.tipo === 'mesa' ? '' : c.entrega === 'domicilio' ? PC.icono('moto') : PC.icono('bolsa');
    const nom = c.tipo === 'mesa' ? 'Mesa ' + c.mesa : PC.etiquetaAbierta(c);
    const np = c.items.reduce((a, i) => a + (i.cant || 1), 0);
    const mn = c.abierta ? PC.minDesde(c.abierta) : 0;
    const meta = [np ? np + (np === 1 ? ' plato' : ' platos') : 'Sin platos', c.abierta ? (mn < 60 ? mn + ' min' : Math.floor(mn / 60) + ' h ' + PC.pad(mn % 60)) : '', c.tipo !== 'mesa' && c.horaEntrega ? 'entrega ' + c.horaEntrega : ''].filter(Boolean).join(' · ');
    return `<div class="cp-fila k-${st.k} ${c === activa ? 'activa' : ''}" data-cpk="${['rojo', 'amarillo', 'naranja'].includes(st.k) && st.acc || st.k === 'rojo' || st.k === 'amarillo' ? 'atender' : st.k === 'verde' ? 'listo' : 'otro'}">
      <button class="cp-abrir cp-abrir2" data-ab="${c.id}" title="Abrir ${PC.esc(nom)}">
        <span class="cp-sello">${c.tipo === 'mesa' ? `<b>${c.mesa}</b>` : ic}</span>
        <span class="cp-txt"><span class="cp-l1"><b>${PC.esc(nom)}</b><span class="cp-monto">${PC.q(PC.totalItems(c.items))}</span></span><small class="cp-estado">${PC.icono(st.ico)}${st.t}</small><small class="cp-meta">${PC.esc(meta)}</small></span>
        ${PC.icono('flecha', 'cp-ir')}
      </button>
      ${st.acc ? `<div class="cp-acc">${st.acc}</div>` : ''}
    </div>`;
  };
  const suelta = l => `<div class="cp-fila k-${l.tipo === 'cuenta' ? 'rojo' : l.tipo === 'pedido' ? 'naranja' : 'amarillo'}" data-cpk="atender">
      <div class="cp-abrir sin-cuenta"><span class="cp-sello"><b>${l.mesa}</b></span><span class="cp-txt"><b>Mesa ${l.mesa}</b><small class="cp-estado">${PC.icono(l.tipo === 'pedido' ? 'lista' : 'campana')}${l.tipo === 'pedido' ? 'Mandó su comanda' : l.tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama · ' + PC.minDesde(l.iso) + ' min'}</small></span><span class="cp-monto">${l.tipo === 'pedido' ? PC.q(PC.totalItems(l.items)) : ''}</span></div>
      <div class="cp-acc">${l.tipo === 'pedido' ? `<button class="btn btn-pri btn-chico" data-pedido="${l.id}" title="Ver lo que pidió la mesa ${l.mesa}">${PC.icono('ojo')}<span>Revisar</span></button>` : `<button class="btn btn-pri btn-chico" data-atender="${l.id}" title="Quitar el aviso: ya se atendió">${PC.icono('check')}<span>Ya voy</span></button>`}</div>
    </div>`;
  const grupo = (titulo, ico, n, cuerpo, vacio) => `<section class="cp-grupo">
      <h3>${PC.icono(ico)}<span>${titulo}</span><span class="cp-n">${n}</span></h3>
      <div class="cp-lista">${cuerpo || `<p class="cp-vacio">${vacio}</p>`}</div>
    </section>`;
  const foco = PC.enFoco();
  const grid = zona.closest('.caja-grid');
  if (grid) grid.classList.toggle('foco', foco);
  if (foco) {
    const nueva = !cuentas.includes(activa);
    const st = nueva ? { t: activa.items.length ? 'Sin cobrar' : 'Nueva', k: activa.items.length ? 'naranja' : 'gris', ico: activa.tipo === 'llevar' ? 'bolsa' : 'caja' } : PC.estadoCuenta(activa, llamadas, comandas);
    const nom = activa.tipo === 'mesa' ? 'Mesa ' + activa.mesa : activa.tipo === 'mostrador' ? 'Venta rápida' : activa.nombre || 'Para llevar';
    const otras = cuentas.filter(c => c !== activa).length;
    zona.innerHTML = `
      <div class="cp-foco k-${st.k}">
        <button class="cp-volver" id="cp-volver" title="Ver todas las cuentas abiertas">${PC.icono('atras')}<span><b>Todas las cuentas</b><small>${otras ? otras + (otras === 1 ? ' más abierta' : ' más abiertas') : 'No hay otras'}</small></span></button>
        <div class="cp-foco-cuenta">
          <span class="cp-sello">${activa.tipo === 'mesa' ? `<b>${activa.mesa}</b>` : PC.icono(activa.tipo === 'mostrador' ? 'caja' : activa.entrega === 'domicilio' ? 'moto' : 'bolsa')}</span>
          <span class="cp-txt"><b>${PC.esc(nom)}</b><small class="cp-estado">${PC.icono(st.ico)}${st.t}</small></span>
        </div>
        ${PC.pasosHtml(activa)}
        ${st.acc ? `<div class="cp-acc">${st.acc}</div>` : ''}
      </div>`;
    PC.conectarLlamadas(zona);
    const vp1 = PC.$('[data-vp1]', zona);
    if (vp1) vp1.onclick = () => { activa.tipo = 'mostrador'; activa.mesa = null; activa.dondeOk = false; PC.pintarCuenta(); };
    PC.$('#cp-volver', zona).onclick = () => { const p = PC.pasos(); if (p[p.length - 2] === PC.hashDe('caja', '')) history.back(); else PC.irSub('caja', ''); };
    return;
  }
  zona.innerHTML = `
    <div class="cp-cab">
      <h2>Cuentas abiertas</h2>
      <button class="btn-icono" id="ab-mapa" title="Ver el mapa de mesas y pedidos" aria-label="Ver el mapa de mesas y pedidos">${PC.icono('mesa')}</button>
    </div>
    <div class="cp-inicio">
      <button class="cp-venta" data-nueva title="Empezar una venta: mostrador, mesa o para llevar"><span class="cp-v-ico">${PC.icono('mas')}</span><span class="cp-v-txt"><b>Nueva venta</b><small>Mostrador, mesa o para llevar</small></span></button>
      ${bor && bor.items.length ? `<button class="cp-seguir" data-ab="" title="Seguir con la venta que quedó sin terminar">${PC.icono('reloj')}<span class="cp-v-txt"><b>Sin terminar · ${PC.esc(borTit)}</b><small>${PC.q(PC.totalItems(bor.items))}</small></span>${PC.icono('flecha', 'cp-ir')}</button>` : ''}
      <div class="cp-atajos"><span>Directo a</span><button class="chip" id="ab-mesa" title="Abrir una mesa">${PC.icono('mesa')}<span>Mesa</span></button><button class="chip" id="ab-llevar" title="Pedido para llevar o a domicilio">${PC.icono('bolsa')}<span>Para llevar</span></button></div>
    </div>
    ${cuentas.length || sueltas.length ? (() => {
      const st = cuentas.map(c => PC.estadoCuenta(c, llamadas, comandas));
      const nAt = st.filter(x => x.acc || x.k === 'rojo' || x.k === 'amarillo').length + sueltas.length;
      const nLi = st.filter(x => x.k === 'verde').length;
      const f = PC.estado.cpFiltro || 'todas';
      return `<div class="cp-resumen">
        <div class="cp-res-dato"><small>Por cobrar</small><b>${PC.q(cuentas.reduce((a, c) => a + PC.totalItems(c.items), 0))}</b><span>${cuentas.length} ${cuentas.length === 1 ? 'cuenta abierta' : 'cuentas abiertas'}</span></div>
        <div class="seg cp-filtro" role="group" aria-label="Filtrar cuentas">${[['todas', 'Todas', cuentas.length + sueltas.length], ['atender', 'Atender', nAt], ['listo', 'Comida lista', nLi]].map(([k, n, c]) => `<button class="${f === k ? 'activo' : ''}" data-cpf="${k}" title="Ver ${n.toLowerCase()}">${n}<i>${c}</i></button>`).join('')}</div>
      </div>`;
    })() : ''}
    <div class="cp-grupos" data-filtro="${PC.estado.cpFiltro || 'todas'}">
      ${PC.webGrupo ? PC.webGrupo(grupo) : ''}
      ${grupo('Mesas', 'mesa', mesas.length + sueltas.length, sueltas.map(suelta).join('') + mesas.map(fila).join(''), 'Ninguna mesa abierta')}
      ${grupo('Para llevar', 'bolsa', llevar.length, llevar.map(fila).join(''), 'Ningún pedido para llevar')}
    </div>`;
  PC.conectarLlamadas(zona);
  PC.$$('[data-cpf]', zona).forEach(b => b.onclick = () => {
    PC.estado.cpFiltro = b.dataset.cpf;
    PC.$$('[data-cpf]', zona).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('.cp-grupos', zona).dataset.filtro = b.dataset.cpf;
  });
  PC.$$('[data-web]', zona).forEach(b => b.onclick = () => PC.revisarWeb(b.dataset.web));
  PC.$$('[data-ab]', zona).forEach(b => b.onclick = () => {
    PC.estado.cuentaId = b.dataset.ab || null; PC.estado.fijada = null;
    PC.abrirHoja(false);
    if (!PC.modoMesero()) { PC.irSub('caja', PC.estado.cuentaId || 'rapida'); window.scrollTo({ top: 0 }); return; }
    PC.pintarProductos(); PC.pintarCuenta();
  });
  PC.$('[data-nueva]', zona).onclick = () => {
    const b = PC.estado.borrador;
    if (b && b.suc === suc && b.items.length && !PC.db.cuentas.includes(b)) { PC.db.cuentas.push(b); PC.guardar(); }
    PC.estado.borrador = null; PC.estado.cuentaId = null; PC.estado.fijada = null;
    PC.abrirHoja(false);
    PC.irSub('caja', 'rapida');
    window.scrollTo({ top: 0 });
  };
  PC.$('#ab-mesa', zona).onclick = () => PC.nuevaMesa();
  PC.$('#ab-llevar', zona).onclick = () => {
    const b = PC.estado.borrador;
    if (b && b.items.length && b.tipo === 'mostrador' && !PC.estado.cuentaId) return PC.datosLlevar(b, true);
    const c = PC.nuevaCuenta('llevar', { estado: 'cocina' });
    PC.estado.borrador = c; PC.estado.cuentaId = null; PC.estado.rapida = true;
    PC.datosLlevar(c, true);
  };
  PC.$('#ab-mapa', zona).onclick = PC.mapaMesas;
};

PC.nuevaMesa = () => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const ocupadas = PC.mesasOcupadas(suc);
  PC.ventana({
    titulo: 'Abrir mesa', ancho: 520,
    cuerpo: `<div class="mesas-grid elegir-mesa">${Array.from({ length: s.mesas }, (_, k) => k + 1).map(m => {
      const oc = ocupadas.includes(m);
      return `<button class="mesa ${oc ? 'ocupada' : 'libre'}" data-m="${m}" title="${oc ? 'Ir a la mesa ' + m : 'Abrir la mesa ' + m}"><span class="num">${m}</span><span class="det">${oc ? 'Abierta' : 'Libre'}</span></button>`;
    }).join('')}</div>`,
    alAbrir: (v, cerrar) => PC.$$('[data-m]', v).forEach(b => b.onclick = () => {
      const m = Number(b.dataset.m);
      let c = PC.db.cuentas.find(x => x.suc === suc && x.tipo === 'mesa' && x.mesa === m);
      if (!c) { c = PC.nuevaCuenta('mesa', { mesa: m, abrio: PC.usuario().id }); PC.db.cuentas.push(c); PC.guardar(); }
      cerrar(); PC.estado.cuentaId = c.id; PC.estado.rapida = false; PC.pintarProductos(); PC.pintarCuenta(); window.scrollTo({ top: 0 });
    })
  });
};

PC.mapaMesas = () => {
  const { v, cerrar } = PC.ventana({ titulo: 'Mesas y llevar', ancho: 1180, clase: 'ventana-mapa', cuerpo: '<div id="mapa"></div>' });
  const pintar = () => { const m = PC.$('#mapa', v); if (m) PC.pintarMapa(m); };
  PC.mapaAbierto = pintar;
  PC.cerrarMapa = () => { PC.mapaAbierto = null; PC.cerrarMapa = null; cerrar(); };
  const obs = new MutationObserver(() => { if (!document.body.contains(v)) { PC.mapaAbierto = null; PC.cerrarMapa = null; obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
  pintar();
};
