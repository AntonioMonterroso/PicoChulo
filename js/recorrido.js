PC.RECORRIDOS = {
  caja: [
    ['#abiertas .cp-grupos', 'Mesas y pedidos para llevar. Cada uno dice qué pasa: pide la cuenta, llama, comida lista, en camino.'],
    ['#abiertas .cp-nuevas', 'Venta rápida en el mostrador, abrir una mesa o un pedido para llevar.'],
    ['#ab-mapa', 'Todas las mesas: mover, juntar y tarjetas QR.'],
    ['.cats', 'Partes del menú.'],
    ['.productos > :first-child', 'Toque un producto para agregarlo.'],
    ['.cuenta', 'La cuenta: cantidades, notas y quién atiende.'],
    ['#cuenta-movil', 'La cuenta. Tóquela para verla y cobrar.'],
    ['#cocina', 'Manda el pedido a cocina.'],
    ['#cobrar', 'Cobra y sale el ticket. La mesa queda libre.']
  ],
  cajaMesero: [
    ['.cats', 'Partes del menú.'],
    ['.productos > :first-child', 'Toque un producto para agregarlo.'],
    ['.cuenta', 'El pedido de la mesa.'],
    ['#cuenta-movil', 'El pedido de la mesa. Tóquelo para verlo.'],
    ['#cocina', 'Manda el pedido a cocina.'],
    ['#pedir-cuenta', 'Avisa a caja que la mesa pide la cuenta.']
  ],
  mesero: [
    ['.mesas-grid', 'Toque una mesa para tomar el pedido.'],
    ['.mesas-grid .mesa.ocupada, .mesas-grid .mesa.cuenta-pedida', 'Mesa con gente: el tiempo y cómo va.'],
    ['.llamadas', 'Avisos: comida lista o mesas que llaman.']
  ],
  cocina: [
    ['.comandas', 'Los pedidos en orden. Amarillo a los 8 minutos, rojo a los 15.'],
    ['.comandas .btn-grande', 'Toque «Listo» y le avisa al mesero.'],
    ['.hechos', 'Lo que ya salió. Se puede regresar.']
  ],
  carne: [
    ['#montar', 'Anote la carne que se cocina hoy.'],
    ['#enviar', 'Mande carne a otra sucursal.'],
    ['.cifras', 'Cuánta carne hay y cuánta salió.']
  ],
  sucursales: [
    ['.atencion', 'Lo que pide su atención. Tóquelo y lo lleva a donde se arregla.'],
    ['.gan-barra', 'Día, semana o mes. Con las flechas o el calendario ve días, semanas o meses anteriores.'],
    ['.gan-real', 'Ganancia real: con sueldos, IGSS, aguinaldo, bono 14, alquiler y luz repartidos por día.'],
    ['.gan-dinero', 'Dinero que quedó: lo que entró menos lo que salió de verdad ese día.'],
    ['.suc-grid', 'Cada sucursal lado a lado. «Entrar» lo lleva a esa sucursal.'],
    ['.menu-suc', 'Cambiar de sucursal y lo de esta sucursal: vender, inventario, personal, eventos y cierre.'],
    ['.menu a[href="#/revisar"], .nav-movil a[href="#/revisar"]', 'Todo lo raro: faltantes, anulados, descuentos y cierres.'],
    ['#config', 'Ajustes: precios, permisos, sucursales, gastos fijos y pantalla clara u oscura.']
  ],
  revisar: [
    ['.filtros-ctl', 'Elija los días y la sucursal.'],
    ['.cifras', 'Cuánto suma cada cosa.'],
    ['.alertas', 'Cada caso con sucursal, día, hora y quién.']
  ],
  ajustes: [
    ['.subtabs', 'Menú y precios, lo que ve cada quien, sucursales, gastos fijos y pantalla.'],
    ['.btn-icono[data-precio], .btn-icono[data-perm], .btn-icono[data-suc-ed]', 'Con el lápiz se cambia.']
  ],
  compras: [
    ['#lo-de-siempre', 'Costos diarios: la compra de todos los días, ya llena.'],
    ['#nueva-compra', 'Anote una compra de insumos.'],
    ['#nuevo-gasto', 'Anote un gasto: luz, gas, flete.'],
    ['.cifras', 'Lo gastado hoy.'],
    ['.pestanas', 'Insumos: lo que se usa para cocinar. Otros gastos: lo demás del negocio.']
  ],
  cazo: [
    ['#montar', 'Anote la carne que se cocina hoy.'],
    ['#enviar', 'Mande carne o insumos a otra sucursal.'],
    ['.subtabs', 'Carne de hoy, lo que hay, costo por plato y envíos entre sucursales.']
  ],
  personal: [
    ['#marcar', 'Cada quien marca entrada y salida con su PIN.'],
    ['.subtabs', 'Equipo, asistencia, propinas y sueldos.']
  ],
  eventos: [
    ['#ev-nuevo', 'Cotice un evento: personas, paquete y lugar.'],
    ['.subtabs', 'Próximos eventos y calendario.']
  ],
  cierre: [
    ['.cifras', 'Lo vendido, gastado y lo que debe haber.'],
    ['#ci-contado', 'Escriba el efectivo que contó.'],
    ['#ci-pesado', 'Pese la carne que quedó.'],
    ['#ci-cerrar', 'Guarde el cierre. Si algo no cuadra, lo ve el administrador.']
  ]
};

PC.claveRecorrido = () => {
  const r = PC.ruta();
  if (r === 'caja' && PC.modoMesero()) return 'cajaMesero';
  return r;
};

PC.hayRecorrido = () => !!PC.RECORRIDOS[PC.claveRecorrido()];

PC.visible = el => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== 'hidden' && cs.display !== 'none';
};

PC.recorrido = () => {
  const pasos = (PC.RECORRIDOS[PC.claveRecorrido()] || [])
    .map(([sel, texto]) => ({ el: PC.$$(sel).find(PC.visible), texto }))
    .filter(p => p.el);
  if (!pasos.length) { PC.aviso('Esta pantalla no tiene recorrido'); return; }
  const capa = document.createElement('div');
  capa.className = 'rc-capa';
  capa.innerHTML = `<div class="rc-luz"></div>
    <div class="rc-globo" role="dialog" aria-modal="true" aria-label="Cómo funciona">
      <p id="rc-texto"></p>
      <div class="rc-pie"><span class="rc-n" id="rc-n"></span>
        <button class="btn btn-sec btn-chico" id="rc-atras" title="Paso anterior">${PC.icono('atras')}<span>Atrás</span></button>
        <button class="btn btn-pri btn-chico" id="rc-sig" title="Siguiente paso"><span>Siguiente</span>${PC.icono('flecha')}</button>
      </div>
      <button class="btn-icono rc-x" id="rc-x" title="Cerrar el recorrido (Esc)" aria-label="Cerrar">${PC.icono('x')}</button>
    </div>`;
  document.body.appendChild(capa);
  const luz = capa.querySelector('.rc-luz');
  const globo = capa.querySelector('.rc-globo');
  let i = 0;
  const colocar = () => {
    const p = pasos[i];
    const r = p.el.getBoundingClientRect();
    const m = 6;
    luz.style.transform = `translate(${r.left - m}px, ${r.top - m}px)`;
    luz.style.width = r.width + m * 2 + 'px';
    luz.style.height = r.height + m * 2 + 'px';
    const g = globo.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    if (vw < 600) { globo.style.left = '12px'; globo.style.right = '12px'; globo.style.top = (r.top + r.height / 2 > vh / 2 ? 12 + (PC.$('.barra') ? PC.$('.barra').offsetHeight : 0) : vh - g.height - 12 - (PC.$('#nav-movil') ? PC.$('#nav-movil').offsetHeight : 0)) + 'px'; return; }
    globo.style.right = 'auto';
    let top = r.bottom + 14;
    if (top + g.height > vh - 12) top = r.top - g.height - 14;
    if (top < 12) top = Math.min(vh - g.height - 12, Math.max(12, r.top + 12));
    let left = Math.min(Math.max(12, r.left), vw - g.width - 12);
    globo.style.top = top + 'px';
    globo.style.left = left + 'px';
  };
  const ir = k => {
    i = k;
    const p = pasos[i];
    capa.querySelector('#rc-texto').textContent = p.texto;
    capa.querySelector('#rc-n').textContent = (i + 1) + ' de ' + pasos.length;
    capa.querySelector('#rc-atras').disabled = i === 0;
    const sig = capa.querySelector('#rc-sig');
    sig.innerHTML = i === pasos.length - 1 ? `${PC.icono('check')}<span>Listo</span>` : `<span>Siguiente</span>${PC.icono('flecha')}`;
    sig.title = i === pasos.length - 1 ? 'Terminar el recorrido' : 'Siguiente paso';
    const r = p.el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 140) p.el.scrollIntoView({ block: 'center', behavior: 'instant' });
    requestAnimationFrame(colocar);
    sig.focus({ preventScroll: true });
  };
  const cerrar = () => {
    capa.classList.add('sale');
    removeEventListener('resize', colocar);
    removeEventListener('scroll', colocar, true);
    document.removeEventListener('keydown', tecla);
    setTimeout(() => capa.remove(), 180);
  };
  const tecla = e => {
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowRight') { if (i < pasos.length - 1) ir(i + 1); }
    else if (e.key === 'ArrowLeft') { if (i > 0) ir(i - 1); }
  };
  capa.querySelector('#rc-sig').onclick = () => i < pasos.length - 1 ? ir(i + 1) : cerrar();
  capa.querySelector('#rc-atras').onclick = () => i > 0 && ir(i - 1);
  capa.querySelector('#rc-x').onclick = cerrar;
  capa.addEventListener('mousedown', e => { if (e.target === capa) cerrar(); });
  addEventListener('resize', colocar);
  addEventListener('scroll', colocar, true);
  document.addEventListener('keydown', tecla);
  requestAnimationFrame(() => capa.classList.add('ver'));
  ir(0);
};
