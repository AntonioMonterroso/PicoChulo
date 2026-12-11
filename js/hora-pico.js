PC.pico = { on: false, ritmo: 1, t: null, n: 0, suc: 'centro' };

PC.picoAvisar = (donde, texto, tono) => { try { parent.postMessage({ pico: 'evento', donde, texto, tono: tono || '' }, location.origin); } catch (e) {} };

PC.picoAzar = a => a[Math.floor(Math.random() * a.length)];

PC.picoItems = () => {
  const menu = [['t1', [2, 3, 4]], ['t2', [2, 3]], ['t5', [1, 2]], ['p2', [1]], ['p1', [1]], ['c1', [1, 2]], ['c3', [1]], ['c4', [1]], ['n1', [1, 2]], ['n2', [1, 2]], ['g1', [1, 2, 3]], ['n5', [1]], ['e1', [1]]];
  const n = 1 + Math.floor(Math.random() * 3);
  const items = [];
  for (let k = 0; k < n; k++) {
    const [pid, cants] = PC.picoAzar(menu);
    if (items.some(i => i.pid === pid)) continue;
    const p = PC.producto(pid);
    if (!p) continue;
    items.push({ pid, nombre: p.nombre, precio: p.precio, cant: PC.picoAzar(cants), nota: Math.random() < 0.15 ? PC.picoAzar(['Sin cebolla', 'Bien dorada', 'Salsa aparte', 'Extra limón']) : '', enviado: true });
  }
  if (!items.some(i => PC.producto(i.pid).cat !== 'naturales' && PC.producto(i.pid).cat !== 'gaseosas')) {
    const p = PC.producto('t1');
    items.unshift({ pid: 't1', nombre: p.nombre, precio: p.precio, cant: 3, nota: '', enviado: true });
  }
  return items;
};

PC.picoResumen = items => items.map(i => i.cant + ' ' + i.nombre.toLowerCase()).slice(0, 2).join(', ') + (items.length > 2 ? '…' : '');

PC.picoCobrar = (c, quien) => {
  const subtotal = PC.totalItems(c.items);
  const propina = c.tipo === 'mesa' && Math.random() < 0.5 ? Math.round(subtotal * 0.1) : 0;
  const t = subtotal + propina;
  const forma = Math.random() < 0.6 ? 'efectivo' : Math.random() < 0.6 ? 'transferencia' : 'tarjeta';
  PC.db.folios[c.suc] = (PC.db.folios[c.suc] || 0) + 1;
  const v = {
    id: PC.id('v'), folio: PC.db.folios[c.suc], suc: c.suc, fecha: PC.hoy(), hora: PC.horaDe(new Date()),
    tipo: c.tipo, mesa: c.mesa, nombre: c.nombre, tel: c.tel, entrega: c.entrega || null, dir: c.dir || '', envio: c.envio || 0, repartidor: c.repartidor || null,
    items: c.items.map(it => ({ ...it, costo: PC.costoItem(it) })), subtotal, descuento: 0, propina, total: t,
    forma, recibido: forma === 'efectivo' ? Math.ceil(t / 50) * 50 : 0, atendio: c.atendio, usuario: 'caja'
  };
  PC.db.ventas.push(v);
  PC.aplicarVenta(v);
  PC.listosCuenta(c);
  PC.db.cuentas = PC.db.cuentas.filter(x => x.id !== c.id);
  if (PC.estado.cuentaId === c.id) PC.estado.cuentaId = null;
  PC.picoAvisar('caja', (quien || 'Cobrado') + ' · ' + PC.donde(c) + ' · ' + PC.q(t) + ' en ' + forma, 'verde');
  PC.picoAvisar('dueno', 'Entró ' + PC.q(t), 'verde');
};

PC.picoLlamada = (mesa, tipo, extra) => {
  const l = PC.llamadas();
  const x = { id: PC.id('ll'), suc: PC.pico.suc, mesa, tipo, iso: new Date().toISOString(), atendida: false, ...(extra || {}) };
  l.push(x);
  PC.guardarLlamadas(l);
  return x;
};

PC.picoNuevaMesa = () => {
  const suc = PC.pico.suc;
  const s = PC.suc(suc);
  const ocupadas = PC.mesasOcupadas(suc).concat(PC.pendientes(suc).map(l => l.mesa));
  const libres = Array.from({ length: s.mesas }, (_, k) => k + 1).filter(m => !ocupadas.includes(m));
  if (!libres.length) return false;
  const mesa = PC.picoAzar(libres);
  const items = PC.picoItems();
  if (Math.random() < 0.3) {
    PC.picoLlamada(mesa, 'pedido', { estado: 'nuevo', items: items.map(i => ({ pid: i.pid, nombre: i.nombre, precio: i.precio, cant: i.cant })), nota: '' });
    PC.picoAvisar('caja', 'Mesa ' + mesa + ' pidió desde el QR · ' + PC.picoResumen(items), 'naranja');
    return true;
  }
  const c = { ...PC.nuevaCuenta('mesa', { mesa }), suc, atendio: 'p2', items, abierta: new Date().toISOString() };
  PC.db.cuentas.push(c);
  PC.crearComanda(c, items).quien = 'Luis';
  PC.picoAvisar('mesero', 'Mesa ' + mesa + ': ' + PC.picoResumen(items), 'naranja');
  PC.picoAvisar('cocina', 'Entra Mesa ' + mesa, 'naranja');
  return true;
};

PC.picoNuevoLlevar = () => {
  const suc = PC.pico.suc;
  if (PC.db.cuentas.filter(c => c.suc === suc && c.tipo === 'llevar').length >= 6) return false;
  const dom = Math.random() < 0.4;
  const nombre = PC.picoAzar(['Don Toño', 'Sra. López', 'Andrea', 'Carlos M.', 'Doña Juana', 'Pedro', 'Familia Ruiz', 'Marlon', 'Ingrid', 'Don Beto']);
  const items = PC.picoItems();
  const c = { ...PC.nuevaCuenta('llevar', { estado: 'cocina' }), suc, nombre, tel: '5555' + String(1000 + Math.floor(Math.random() * 8999)), entrega: dom ? 'domicilio' : 'recoger', horaEntrega: PC.horaDe(new Date(Date.now() + (15 + Math.floor(Math.random() * 20)) * 60000)), avisos: { recibido: PC.ahora() }, items, abierta: new Date().toISOString(), atendio: 'p3' };
  if (dom) { c.dir = PC.picoAzar(['Colonia La Trinidad', 'Barrio El Centro', 'Colonia Bella Vista', 'Residenciales Las Palmas']) + ', ' + (1 + Math.floor(Math.random() * 9)) + 'a. calle'; c.envio = 15; c.repartidor = 'externo'; c.items.push({ pid: 'envio', nombre: 'Envío a domicilio', precio: 15, cant: 1, nota: '', enviado: true, envio: true }); }
  PC.db.cuentas.push(c);
  PC.crearComanda(c, items);
  PC.picoAvisar('caja', (dom ? 'Domicilio' : 'Para llevar') + ' · ' + nombre + ' · ' + PC.picoResumen(items), 'naranja');
  PC.picoAvisar('cocina', 'Entra ' + (dom ? 'domicilio' : 'para llevar') + ' de ' + nombre, 'naranja');
  return true;
};

PC.picoPaso = forzar => {
  const suc = PC.pico.suc;
  const ahora = Date.now();
  const edad = iso => (ahora - new Date(iso).getTime()) / 1000 * PC.pico.ritmo;
  const cuentas = PC.db.cuentas.filter(c => c.suc === suc);
  const comandas = PC.comandasDe(suc);
  const llamadas = PC.pendientes(suc);
  const acciones = [];
  const pon = (peso, f) => acciones.push([peso, f]);

  if (forzar === 'mesa') return PC.picoNuevaMesa();
  if (forzar === 'llevar') return PC.picoNuevoLlevar();
  if (forzar === 'llama' || forzar === 'cuenta') {
    const m = cuentas.filter(c => c.tipo === 'mesa' && !c.pidioCuenta && !llamadas.some(l => l.mesa === c.mesa));
    if (!m.length) return PC.picoNuevaMesa();
    const c = PC.picoAzar(m);
    if (forzar === 'cuenta') c.pidioCuenta = true;
    PC.picoLlamada(c.mesa, forzar === 'cuenta' ? 'cuenta' : 'mesero');
    PC.picoAvisar('mesero', 'Mesa ' + c.mesa + (forzar === 'cuenta' ? ' pide la cuenta' : ' llama al mesero'), forzar === 'cuenta' ? 'rojo' : 'amarillo');
    return true;
  }

  comandas.filter(k => !k.listo && edad(k.hora) > 14).forEach(k => pon(5, () => {
    PC.marcarListo(k);
    PC.picoAvisar('cocina', k.donde + ' listo', 'verde');
    if (k.tipo === 'mesa') PC.picoAvisar('mesero', 'Llevar comida a ' + k.donde, 'verde');
  }));
  comandas.filter(k => k.tipo === 'mesa' && k.listo && !k.llevado && edad(k.listo) > 6).forEach(k => pon(5, () => {
    k.llevado = new Date().toISOString();
    PC.picoAvisar('mesero', 'Luis llevó la comida a ' + k.donde, 'gris');
  }));
  llamadas.filter(l => l.tipo === 'pedido' && edad(l.iso) > 7).forEach(l => pon(6, () => {
    const ll = PC.llamadas(); const x = ll.find(y => y.id === l.id);
    let c = PC.db.cuentas.find(k => k.suc === suc && k.tipo === 'mesa' && k.mesa === l.mesa);
    if (!c) { c = { ...PC.nuevaCuenta('mesa', { mesa: l.mesa }), suc, atendio: 'p2', abierta: new Date().toISOString() }; PC.db.cuentas.push(c); }
    const nuevos = l.items.map(i => ({ ...i, nota: '', enviado: true, desdeMesa: true }));
    c.items.push(...nuevos);
    const k = PC.crearComanda(c, nuevos); k.quien = 'Desde la mesa';
    if (x) { x.atendida = true; x.estado = 'cocina'; x.comanda = k.id; x.atendio = PC.ahora(); }
    PC.guardarLlamadas(ll);
    PC.picoAvisar('caja', 'Comanda de Mesa ' + l.mesa + ' mandada a cocina', 'naranja');
    PC.picoAvisar('cocina', 'Entra Mesa ' + l.mesa + ' (QR)', 'naranja');
  }));
  llamadas.filter(l => l.tipo === 'mesero' && edad(l.iso) > 8).forEach(l => pon(4, () => {
    PC.atenderLlamada(l.id);
    PC.picoAvisar('mesero', 'Luis atendió la Mesa ' + l.mesa, 'gris');
  }));
  cuentas.filter(c => c.tipo === 'mesa' && c.pidioCuenta).forEach(c => {
    const l = llamadas.find(x => x.mesa === c.mesa && x.tipo === 'cuenta');
    if (!l || edad(l.iso) > 9) pon(6, () => { if (l) PC.atenderLlamada(l.id); PC.picoCobrar(c, 'Caja cobró'); });
  });
  cuentas.filter(c => c.tipo === 'mesa' && !c.pidioCuenta && !llamadas.some(l => l.mesa === c.mesa)).forEach(c => {
    const ks = comandas.filter(k => k.cuenta === c.id);
    if (!ks.length || ks.some(k => !k.llevado)) return;
    const comiendo = edad(ks[ks.length - 1].llevado);
    if (comiendo > 18) pon(3, () => { c.pidioCuenta = true; PC.picoLlamada(c.mesa, 'cuenta'); PC.picoAvisar('caja', 'Mesa ' + c.mesa + ' pide la cuenta', 'rojo'); PC.picoAvisar('mesero', 'Mesa ' + c.mesa + ' pide la cuenta', 'rojo'); });
    else if (comiendo > 8 && Math.random() < 0.25) pon(1.5, () => {
      if (Math.random() < 0.5) { PC.picoLlamada(c.mesa, 'mesero'); PC.picoAvisar('mesero', 'Mesa ' + c.mesa + ' llama al mesero', 'amarillo'); }
      else { const extra = PC.picoItems().slice(0, 1); c.items.push(...extra); PC.crearComanda(c, extra).quien = 'Luis'; PC.picoAvisar('mesero', 'Mesa ' + c.mesa + ' pidió otra ronda: ' + PC.picoResumen(extra), 'naranja'); PC.picoAvisar('cocina', 'Otra ronda · Mesa ' + c.mesa, 'naranja'); }
    });
  });
  cuentas.filter(c => c.tipo === 'llevar' && c.estado === 'listo').forEach(c => pon(5, () => {
    if (c.entrega === 'domicilio') { c.estado = 'camino'; c.avisos = { ...(c.avisos || {}), camino: PC.ahora() }; PC.picoAvisar('caja', 'Salió el pedido de ' + c.nombre + ' · WhatsApp enviado', 'cafe'); }
    else PC.picoCobrar(c, c.nombre + ' recogió');
  }));
  cuentas.filter(c => c.tipo === 'llevar' && c.estado === 'camino' && c.avisos && c.avisos.camino).forEach(c => pon(2, () => PC.picoCobrar(c, 'Entregado a ' + c.nombre)));

  const mesasAbiertas = cuentas.filter(c => c.tipo === 'mesa').length;
  pon(mesasAbiertas < 4 ? 6 : mesasAbiertas < 7 ? 3 : 1, PC.picoNuevaMesa);
  pon(2.5, PC.picoNuevoLlevar);

  const total = acciones.reduce((a, x) => a + x[0], 0);
  let r = Math.random() * total;
  for (const [p, f] of acciones) { r -= p; if (r <= 0) return f(); }
  return false;
};

PC.picoTic = forzar => {
  if (PC.$('.ventana-fondo')) return;
  try { PC.picoPaso(forzar); } catch (e) { console.error(e); }
  PC.guardar();
  if (PC.ruta() === 'caja') PC.pintarAbiertas(); else PC.pintarVista();
  if (PC.mapaAbierto) PC.mapaAbierto();
  PC.pintarBarra();
};

PC.picoProgramar = () => {
  clearTimeout(PC.pico.t);
  if (!PC.pico.on) return;
  const base = 3200 / PC.pico.ritmo;
  PC.pico.t = setTimeout(() => { PC.picoTic(); PC.picoProgramar(); }, base * (0.6 + Math.random() * 0.8));
};

window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.pico == null) return;
  const d = e.data;
  if (d.pico === 'motor') {
    if (d.ritmo) PC.pico.ritmo = d.ritmo;
    if (d.on != null) PC.pico.on = d.on;
    PC.pico.suc = PC.sucActual() || 'centro';
    PC.picoProgramar();
  }
  if (d.pico === 'forzar') PC.picoTic(d.v);
  if (d.pico === 'tema') { PC.temaFijo = d.v; PC.aplicarTema(); }
  if (d.pico === 'ir') {
    if (d.gan) PC.estado.gan = { tipo: d.gan, ref: PC.hoy() };
    if (d.sub) PC.estado.sub[d.sub[0]] = d.sub[1];
    if (location.hash !== d.hash) location.hash = d.hash; else PC.pintarVista();
    window.scrollTo({ top: 0 });
  }
  if (d.pico === 'bajar') {
    const el = PC.$(d.sel);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (d.pico === 'reiniciar') { PC.reiniciar(); PC.semillaLlamadas(); PC.estado.cuentaId = null; PC.estado.borrador = null; PC.pintar(); }
});
