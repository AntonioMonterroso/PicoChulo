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
  if (!PC.db.cuentas.includes(c)) { PC.db.cuentas.push(c); PC.estado.borrador = null; }
  PC.estado.cuentaId = c.id;
};

PC.mesasOcupadas = suc => PC.db.cuentas.filter(c => c.suc === suc && c.tipo === 'mesa').map(c => c.mesa);

PC.abrirCuenta = c => { PC.estado.cuentaId = c.id; if (PC.cerrarMapa) PC.cerrarMapa(); location.hash = '#/caja'; if (PC.ruta() === 'caja') PC.pintarVista(); };

PC.vistas.caja = cont => {
  if (PC.modoMesero() && !PC.db.cuentas.includes(PC.cuentaActiva())) { location.replace('#/mesero'); return; }
  const cats = PC.CATEGORIAS;
  cont.innerHTML = `
    <div class="caja-grid ${PC.modoMesero() ? '' : 'con-cuentas'}">
      ${PC.modoMesero() ? '' : '<aside class="cuentas-panel" id="abiertas" aria-label="Cuentas abiertas"></aside>'}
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
              <button class="btn-icono" data-quitar="${i}" title="${it.enviado ? 'Quitar (ya está en cocina: pide PIN del dueño)' : 'Quitar de la cuenta'}" aria-label="Quitar">${PC.icono('basura')}</button>
            </div>
          </div>
        </div>`;
      }).join('') : `<div class="vacio">${PC.icono('taco')}<div>Toque un producto para empezar</div></div>`}
    </div>
    <div class="cuenta-pie">
      <div class="cuenta-total"><span>${n ? PC.num(n) + (n === 1 ? ' producto' : ' productos') : 'Total'}</span><strong id="total-cuenta">${PC.q(total)}</strong></div>
      ${mesero ? `<div class="cuenta-botones mesero">
        <button class="btn btn-sec" id="pedir-cuenta" ${c.items.length && !c.pidioCuenta ? '' : 'disabled'} title="Avisar a la caja que la mesa pide la cuenta">${PC.icono('dinero')}<span>${c.pidioCuenta ? 'Cuenta pedida' : 'Pedir la cuenta'}</span></button>
        <button class="btn btn-pri btn-grande" id="cocina" ${pendientes ? '' : 'disabled'} title="Mandar lo nuevo a la cocina">${PC.icono('cocina')}<span>Mandar a cocina${pendientes ? ' (' + pendientes + ')' : ''}</span></button>
      </div>` : `<div class="cuenta-botones">
        <button class="btn btn-sec" id="cocina" ${c.items.length ? '' : 'disabled'} title="${pendientes ? 'Imprimir la comanda de lo que falta mandar a cocina' : 'Todo ya está en cocina'}">${PC.icono('cocina')}<span>Cocina${pendientes ? ' (' + pendientes + ')' : ''}</span></button>
        <button class="btn btn-sec" id="precuenta" ${c.items.length ? '' : 'disabled'} title="Imprimir la cuenta para que la revise el cliente">${PC.icono('impresora')}<span>Cuenta</span></button>
        <button class="btn btn-pri btn-grande" id="cobrar" ${c.items.length ? '' : 'disabled title="Agregue productos para cobrar"'} title="Cobrar esta cuenta">${PC.icono('dinero')}<span>Cobrar ${PC.q(total)}</span></button>
      </div>`}
    </div>`;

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
  if (mesero) { PC.$('#cobrar') && PC.$('#cobrar').remove(); return; }
  PC.$('#precuenta').onclick = () => {
    if (c.tipo === 'mesa') { c.pidioCuenta = true; PC.guardar(); }
    PC.mostrarTicket('Cuenta para el cliente', PC.ticketPrecuenta(c));
  };
  PC.$('#cobrar').onclick = () => PC.cobrar(c);
  if (PC.db.cuentas.includes(c) && c.tipo === 'llevar') PC.conectarTablero(caja);
  PC.pintarAbiertas();
  if (PC.ruta() === 'caja') PC.sincRuta();
  if (animar) { const items = PC.$('#items'); items.scrollTop = items.scrollHeight; }
};

PC.quitarItem = async (c, i, soloUno) => {
  const it = c.items[i];
  if (it.enviado) {
    const u = await PC.pedirPin({ titulo: 'Quitar algo que ya está en cocina', texto: `«${PC.esc(it.nombre)}» ya se mandó a cocina. Para quitarlo se necesita el PIN del dueño.`, rol: 'dueno' });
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

PC.cobrar = c => {
  const subtotal = PC.totalItems(c.items);
  const st = { forma: 'efectivo', propina: 0, propPct: 0, descuento: 0, recibido: '', personas: 1, imprimir: true, boleta: '' };
  const { v, cerrar } = PC.ventana({
    titulo: 'Cobrar · ' + PC.destinoTexto(c), ancho: 560,
    cuerpo: `<div class="formas">${PC.FORMAS.map(f => `<button class="forma ${f.id === st.forma ? 'activo' : ''}" data-f="${f.id}" title="Cobrar con ${f.nombre.toLowerCase()}">${PC.icono(f.icono)}<span>${f.nombre}</span></button>`).join('')}</div>
      <div id="cb-forma"></div>
      <div class="campo"><span>Propina</span><div class="chips">
        <button class="chip activo" data-pp="0" title="Sin propina">Sin propina</button>
        <button class="chip" data-pp="5" title="Propina del 5 %">5 %</button>
        <button class="chip" data-pp="10" title="Propina del 10 %">10 %</button>
        <button class="chip" data-pp="otra" title="Escribir la propina">Otra</button>
      </div><input class="entrada oculto" id="cb-prop" type="number" inputmode="decimal" min="0" step="0.5" placeholder="Propina en Q"></div>
      <div class="chips">
        <button class="btn btn-sec btn-chico" id="cb-desc" title="Aplicar un descuento (pide PIN del dueño)">${PC.icono('candado')}<span>Descuento</span></button>
        <span class="cant" title="Dividir la cuenta en partes iguales"><button id="cb-menos" aria-label="Una persona menos">${PC.icono('menos')}</button><b id="cb-pers">1</b><button id="cb-mas" aria-label="Una persona más">${PC.icono('mas')}</button></span>
        <span style="align-self:center;color:var(--texto-2);font-weight:700;font-size:14px" id="cb-pers-txt">Paga una persona</span>
      </div>
      <div class="resumen-cobro" id="cb-res"></div>
      <label class="casilla"><input type="checkbox" id="cb-imp" checked> Imprimir el ticket del cliente</label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Cobrar', icono: 'check', clase: 'btn-pri', accion: () => { if (!listo()) return false; terminar(); } }
    ]
  });
  const btnCobrar = PC.$$('.ventana-pie .btn-pri', v).pop();
  const total = () => Math.max(0, subtotal - st.descuento) + st.propina;
  const listo = () => {
    if (st.forma !== 'efectivo') return true;
    const r = parseFloat(st.recibido);
    return !st.recibido || r >= total() - 0.001;
  };
  const pintarForma = () => {
    const f = PC.$('#cb-forma', v);
    if (st.forma === 'efectivo') {
      const t = total();
      const ops = [...new Set([Math.ceil(t), Math.ceil(t / 50) * 50, Math.ceil(t / 100) * 100, 200].filter(x => x >= t))].slice(0, 4);
      f.innerHTML = `<label class="campo"><span>¿Con cuánto paga?</span><input class="entrada" id="cb-rec" type="number" inputmode="decimal" min="0" step="1" placeholder="Vacío = exacto" value="${st.recibido}"></label>
        <div class="billetes">${ops.map(o => `<button class="chip" data-b="${o}" title="Paga con ${PC.q(o)}">${o === Math.ceil(t) && o === t ? 'Exacto' : PC.q(o)}</button>`).join('')}</div>`;
      PC.$('#cb-rec', v).oninput = e => { st.recibido = e.target.value; resumen(); };
      PC.$$('[data-b]', f).forEach(b => b.onclick = () => { st.recibido = b.dataset.b; PC.$('#cb-rec', v).value = b.dataset.b; resumen(); });
    } else if (st.forma === 'transferencia') {
      f.innerHTML = `<label class="campo"><span>Número de boleta o referencia (opcional)</span><input class="entrada" id="cb-bol" maxlength="30" value="${PC.esc(st.boleta)}" placeholder="Ej.: 4587123"></label>`;
      PC.$('#cb-bol', v).oninput = e => st.boleta = e.target.value.trim();
    } else {
      f.innerHTML = `<label class="campo"><span>Número de autorización del voucher (opcional)</span><input class="entrada" id="cb-bol" maxlength="30" value="${PC.esc(st.boleta)}" placeholder="Ej.: 012345"></label>`;
      PC.$('#cb-bol', v).oninput = e => st.boleta = e.target.value.trim();
    }
  };
  const resumen = () => {
    const t = total();
    const r = parseFloat(st.recibido) || 0;
    let extra = '';
    if (st.forma === 'efectivo' && st.recibido) {
      extra = r >= t ? `<div class="l vuelto"><span>Vuelto</span><span>${PC.q(r - t)}</span></div>` : `<div class="l falta"><span>Falta</span><span>${PC.q(t - r)}</span></div>`;
    }
    PC.$('#cb-res', v).innerHTML = `
      <div class="l"><span>Subtotal</span><span>${PC.q(subtotal)}</span></div>
      ${st.descuento ? `<div class="l"><span>Descuento</span><span>− ${PC.q(st.descuento)}</span></div>` : ''}
      ${st.propina ? `<div class="l"><span>Propina</span><span>${PC.q(st.propina)}</span></div>` : ''}
      <div class="l total"><span>Total</span><span>${PC.q(t)}</span></div>
      ${st.personas > 1 ? `<div class="l"><span>Cada persona (${st.personas})</span><b>${PC.q(t / st.personas)}</b></div>` : ''}
      ${extra}`;
    btnCobrar.disabled = !listo();
    btnCobrar.title = listo() ? 'Registrar el cobro' : 'Lo que recibe es menos que el total';
    btnCobrar.querySelector('span').textContent = 'Cobrar ' + PC.q(t);
  };
  PC.$$('[data-f]', v).forEach(b => b.onclick = () => {
    st.forma = b.dataset.f;
    PC.$$('[data-f]', v).forEach(x => x.classList.toggle('activo', x === b));
    pintarForma(); resumen();
  });
  PC.$$('[data-pp]', v).forEach(b => b.onclick = () => {
    PC.$$('[data-pp]', v).forEach(x => x.classList.toggle('activo', x === b));
    const inp = PC.$('#cb-prop', v);
    if (b.dataset.pp === 'otra') { inp.classList.remove('oculto'); inp.focus(); st.propina = parseFloat(inp.value) || 0; }
    else { inp.classList.add('oculto'); st.propina = Math.round(subtotal * Number(b.dataset.pp)) / 100; }
    if (st.forma === 'efectivo') pintarForma();
    resumen();
  });
  PC.$('#cb-prop', v).oninput = e => { st.propina = Math.max(0, parseFloat(e.target.value) || 0); resumen(); };
  PC.$('#cb-imp', v).onchange = e => st.imprimir = e.target.checked;
  PC.$('#cb-mas', v).onclick = () => { st.personas = Math.min(20, st.personas + 1); pers(); };
  PC.$('#cb-menos', v).onclick = () => { st.personas = Math.max(1, st.personas - 1); pers(); };
  const pers = () => { PC.$('#cb-pers', v).textContent = st.personas; PC.$('#cb-pers-txt', v).textContent = st.personas === 1 ? 'Paga una persona' : 'Dividir entre ' + st.personas; resumen(); };
  PC.$('#cb-desc', v).onclick = async () => {
    const u = await PC.pedirPin({ titulo: 'Descuento', texto: 'El descuento necesita el PIN del dueño.', rol: 'dueno' });
    if (!u) return;
    PC.ventana({
      titulo: 'Descuento', ancho: 400,
      cuerpo: `<div class="chips">${[5, 10, 15, 20].map(p => `<button class="chip" data-dp="${p}" title="Descontar ${p} %">${p} %</button>`).join('')}</div>
        <label class="campo"><span>O un monto en Q</span><input class="entrada" id="dq" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0.00"></label>`,
      botones: [{ texto: 'Quitar descuento', clase: 'btn-sec', accion: () => { st.descuento = 0; resumen(); } }, { texto: 'Aplicar', clase: 'btn-pri', accion: w => { st.descuento = Math.min(subtotal, parseFloat(PC.$('#dq', w).value) || 0); st.autorizo = u.id; resumen(); if (st.forma === 'efectivo') pintarForma(); } }],
      alAbrir: (w, cer) => PC.$$('[data-dp]', w).forEach(b => b.onclick = () => { st.descuento = Math.round(subtotal * Number(b.dataset.dp)) / 100; st.autorizo = u.id; cer(); resumen(); if (st.forma === 'efectivo') pintarForma(); })
    });
  };
  const terminar = () => {
    const t = total();
    const ahora = new Date();
    PC.db.folios[c.suc] = (PC.db.folios[c.suc] || 0) + 1;
    const items = c.items.map(it => ({ ...it, costo: PC.costoItem(it) }));
    const venta = {
      id: PC.id('v'), folio: PC.db.folios[c.suc], suc: c.suc, fecha: PC.hoy(), hora: PC.horaDe(ahora),
      tipo: c.tipo, mesa: c.mesa, nombre: c.nombre, tel: c.tel, entrega: c.entrega || null, dir: c.dir || '', envio: c.envio || 0, repartidor: c.repartidor || null, items, subtotal, descuento: st.descuento, propina: st.propina, total: t,
      forma: st.forma, recibido: st.forma === 'efectivo' ? (parseFloat(st.recibido) || t) : 0, boleta: st.boleta, atendio: c.atendio,
      usuario: PC.usuario().id, autorizoDescuento: st.autorizo || null
    };
    PC.db.ventas.push(venta);
    PC.aplicarVenta(venta);
    PC.db.cuentas = PC.db.cuentas.filter(x => x.id !== c.id);
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.guardar();
    PC.abrirHoja(false);
    PC.pintarVista();
    const vuelto = venta.forma === 'efectivo' && venta.recibido > t ? ' · vuelto ' + PC.q(venta.recibido - t) : '';
    PC.aviso('Cobrado ' + PC.q(t) + vuelto);
    if (st.imprimir) PC.mostrarTicket('Ticket No. ' + String(venta.folio).padStart(5, '0'), PC.ticketVenta(venta));
  };
  pintarForma();
  resumen();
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
    return `<div class="cp-fila k-${st.k} ${c === activa ? 'activa' : ''}">
      <button class="cp-abrir" data-ab="${c.id}" title="Abrir ${PC.esc(nom)}">
        <span class="cp-sello">${c.tipo === 'mesa' ? `<b>${c.mesa}</b>` : ic}</span>
        <span class="cp-txt"><b>${PC.esc(nom)}</b><small class="cp-estado">${PC.icono(st.ico)}${st.t}</small></span>
        <span class="cp-monto">${PC.q(PC.totalItems(c.items))}</span>
        ${PC.icono('flecha', 'cp-ir')}
      </button>
      ${st.acc ? `<div class="cp-acc">${st.acc}</div>` : ''}
    </div>`;
  };
  const suelta = l => `<div class="cp-fila k-${l.tipo === 'cuenta' ? 'rojo' : l.tipo === 'pedido' ? 'naranja' : 'amarillo'}">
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
        ${st.acc ? `<div class="cp-acc">${st.acc}</div>` : ''}
      </div>`;
    PC.conectarLlamadas(zona);
    PC.$('#cp-volver', zona).onclick = () => { const p = PC.pasos(); if (p[p.length - 2] === PC.hashDe('caja', '')) history.back(); else PC.irSub('caja', ''); };
    return;
  }
  zona.innerHTML = `
    <div class="cp-cab">
      <h2>Cuentas abiertas</h2>
      <button class="btn-icono" id="ab-mapa" title="Ver el mapa de mesas y pedidos" aria-label="Ver el mapa de mesas y pedidos">${PC.icono('mesa')}</button>
    </div>
    <div class="cp-nuevas">
      <button class="cp-nueva rapida ${activa === bor ? 'activa' : ''}" data-ab="" title="Cobrar en el mostrador, sin mesa ni nombre">${PC.icono('caja')}<span><b>${PC.esc(borTit)}</b>${bor && bor.items.length ? `<small>${PC.q(PC.totalItems(bor.items))}</small>` : ''}</span></button>
      <button class="cp-nueva abrir" id="ab-mesa" title="Abrir una mesa">${PC.icono('mas')}<span><b>Mesa</b></span></button>
      <button class="cp-nueva abrir" id="ab-llevar" title="Pedido para llevar o a domicilio">${PC.icono('mas')}<span><b>Para llevar</b></span></button>
    </div>
    <div class="cp-grupos">
      ${grupo('Mesas', 'mesa', mesas.length + sueltas.length, sueltas.map(suelta).join('') + mesas.map(fila).join(''), 'Ninguna mesa abierta')}
      ${grupo('Para llevar', 'bolsa', llevar.length, llevar.map(fila).join(''), 'Ningún pedido para llevar')}
    </div>`;
  PC.conectarLlamadas(zona);
  PC.$$('[data-ab]', zona).forEach(b => b.onclick = () => {
    PC.estado.cuentaId = b.dataset.ab || null;
    PC.abrirHoja(false);
    if (!PC.modoMesero()) { PC.irSub('caja', PC.estado.cuentaId || 'rapida'); window.scrollTo({ top: 0 }); return; }
    PC.pintarProductos(); PC.pintarCuenta();
  });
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
