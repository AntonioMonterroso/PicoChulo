PC.LUGARES = [
  { id: 'local', nombre: 'En el local', icono: 'sucursal' },
  { id: 'recogen', nombre: 'Lo recogen', icono: 'bolsa' },
  { id: 'llevamos', nombre: 'Se lo llevamos', icono: 'moto' }
];

PC.ESTADOS_EV = {
  cotizado: { nombre: 'Cotización', clase: 'et-gris' },
  confirmado: { nombre: 'Confirmado', clase: 'et-naranja' },
  entregado: { nombre: 'Entregado', clase: 'et-verde' },
  cancelado: { nombre: 'Cancelado', clase: 'et-rojo' }
};

PC.RENDIMIENTO = 0.6;

PC.evItem = id => PC.db.evItems.find(i => i.id === id);
PC.paquete = id => PC.db.paquetes.find(p => p.id === id);
PC.lugar = id => PC.LUGARES.find(l => l.id === id) || PC.LUGARES[0];

PC.cantEvento = (it, por, personas) => {
  if (it.fijo) return 1;
  if (it.cada) return Math.max(1, Math.ceil(personas / it.cada));
  const r = it.redondeo || 1;
  return Math.round(Math.ceil((personas * por - 1e-9) / r) * r * 100) / 100;
};

PC.lineasEvento = (por, personas) => PC.db.evItems.filter(it => por[it.id] > 0).map(it => ({
  id: it.id, nombre: it.nombre, unidad: it.unidad, cant: PC.cantEvento(it, por[it.id], personas), precio: it.precio
}));

PC.totalEvento = e => PC.r2(e.lineas.reduce((a, l) => a + l.cant * l.precio, 0) + (e.otros || []).reduce((a, o) => a + (o.monto || 0), 0) - (e.descuento || 0));
PC.pagadoEvento = e => PC.r2(e.pagos.reduce((a, p) => a + p.monto, 0));
PC.saldoEvento = e => Math.max(0, PC.r2(PC.totalEvento(e) - PC.pagadoEvento(e)));

PC.recetaEvento = e => {
  const r = {};
  e.lineas.forEach(l => Object.entries((PC.evItem(l.id) || {}).receta || {}).forEach(([k, c]) => r[k] = (r[k] || 0) + c * l.cant));
  return r;
};
PC.librasEvento = e => PC.r2(PC.recetaEvento(e).carnitas || 0);
PC.apartadoEventos = (suc, fecha) => PC.r2((PC.db.eventos || []).filter(e => e.suc === suc && e.fecha === fecha && e.estado === 'confirmado').reduce((a, e) => a + PC.librasEvento(e), 0));

PC.porPersona = por => PC.db.evItems.reduce((a, it) => {
  if (!(por[it.id] > 0) || it.fijo) return a;
  return a + (it.cada ? it.precio / it.cada : por[it.id] * it.precio);
}, 0);

PC.cantTexto = l => {
  const n = PC.num(l.cant, 2);
  const u = { lb: 'lb', unidad: l.cant === 1 ? 'tortilla' : 'tortillas', persona: l.cant === 1 ? 'persona' : 'personas', 'porción': l.cant === 1 ? 'porción' : 'porciones', vaso: l.cant === 1 ? 'vaso' : 'vasos', juego: l.cant === 1 ? 'juego' : 'juegos', mesero: l.cant === 1 ? 'mesero' : 'meseros', viaje: l.cant === 1 ? 'viaje' : 'viajes' }[l.unidad] || l.unidad;
  return n + ' ' + u;
};

PC.nombrePaquete = e => e.paquete === 'mano' ? 'Armado a su manera' : 'Paquete ' + ((PC.paquete(e.paquete) || {}).nombre || '') + (e.cambios ? ' con cambios' : '');

PC.mayus = t => t.charAt(0).toUpperCase() + t.slice(1);

PC.diaRelativo = f => {
  const h = PC.hoy();
  if (f === h) return 'Hoy';
  if (f === PC.sumarDias(h, 1)) return 'Mañana';
  if (f === PC.sumarDias(h, -1)) return 'Ayer';
  return '';
};

PC.etEvento = e => {
  const s = PC.ESTADOS_EV[e.estado];
  const pagado = e.estado === 'confirmado' && PC.saldoEvento(e) === 0;
  return `<span class="etiqueta ${s.clase}">${s.nombre}</span>${pagado ? ` <span class="etiqueta et-verde">${PC.icono('check')}Pagado</span>` : ''}`;
};

PC.vistas.eventos = cont => {
  if (!PC.esDueno()) return PC.eventosCaja(cont);
  const suc = PC.sucActual();
  const sub = PC.estado.sub.eventos || 'proximos';
  const tabs = [
    ['proximos', 'calendario', 'Próximos', 'Calendario y los eventos que vienen'],
    ['todos', 'lista', 'Todos los eventos', 'Cotizaciones, confirmados, entregados y cancelados'],
    ['paquetes', 'regalo', 'Paquetes y precios', 'Lo que lleva cada paquete por persona y el precio de cada cosa']
  ];
  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Eventos</h1><p>Cumpleaños, bodas, empresas y pedidos grandes · ${PC.esDueno() ? 'las ' + PC.SUCURSALES.length + ' sucursales' : PC.esc(PC.suc(suc).nombre)}</p></div>
      <div class="acciones"><button class="btn btn-pri" id="ev-nuevo" title="Cotizar un evento nuevo">${PC.icono('mas')}<span>Nuevo evento</span></button></div>
    </div>
    <div class="subtabs">${tabs.map(([id, ic, n, t]) => `<button class="chip ${sub === id ? 'activo' : ''}" data-sub="${id}" title="${t}">${PC.icono(ic)}<span>${n}</span></button>`).join('')}</div>
    <div id="sub"></div>`;
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => PC.irSub('eventos', b.dataset.sub));
  PC.$('#ev-nuevo', cont).onclick = () => PC.formEvento();
  const caja = PC.$('#sub', cont);
  ({ proximos: PC.subEvProximos, todos: PC.subEvTodos, paquetes: PC.subEvPaquetes })[sub](caja, suc);
};

PC.tarjetaEvento = e => {
  const total = PC.totalEvento(e);
  const pagado = PC.pagadoEvento(e);
  const saldo = PC.saldoEvento(e);
  const lugar = PC.lugar(e.lugar);
  return `<article class="tarjeta evento ${e.estado}" data-ev="${e.id}" role="button" tabindex="0" title="Ver el evento de ${PC.esc(e.cliente)}">
    <div class="evento-hora"><b>${e.hora}</b><small>${PC.esc(e.tipo)}</small>${PC.esDueno() ? `<small class="evento-suc">${PC.esc(PC.suc(e.suc).corto)}</small>` : ''}</div>
    <div class="evento-info">
      <div class="evento-tit"><h3>${PC.esc(e.cliente)}</h3>${PC.etEvento(e)}</div>
      <p>${PC.icono('equipo')}${e.personas} personas · ${PC.esc(PC.nombrePaquete(e))}</p>
      <p>${PC.icono(lugar.icono)}${lugar.nombre}${e.lugar === 'llevamos' && e.dir ? ' · ' + PC.esc(e.dir) : ''}</p>
      <div class="evento-pago">
        <div class="barra-prog fina" title="Pagado ${PC.q(pagado)} de ${PC.q(total)}"><i style="width:${total ? Math.min(100, pagado / total * 100) : 0}%"></i></div>
        <small>${e.estado === 'cancelado' ? 'Cancelado' : saldo ? `Pagado ${PC.q(pagado)} · falta <b>${PC.q(saldo)}</b>` : 'Pagado completo'}</small>
      </div>
    </div>
    <div class="evento-lado">
      <strong>${PC.q(total)}</strong>
      <small>${PC.lb(PC.librasEvento(e))} de carnitas</small>
      ${saldo && ['cotizado', 'confirmado'].includes(e.estado) ? `<button class="btn btn-sec btn-chico" data-cobrar="${e.id}" title="Cobrar ${e.pagos.length ? 'un abono o el saldo' : 'el anticipo'}">${PC.icono('dinero')}<span>Cobrar</span></button>` : ''}
    </div>
  </article>`;
};

PC.eventosCaja = cont => {
  const suc = PC.sucActual();
  const lista = PC.db.eventos.filter(e => e.suc === suc && ['cotizado', 'confirmado'].includes(e.estado) && PC.saldoEvento(e) > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
  cont.innerHTML = `
    <div class="cabeza"><div><h1>Pagos de eventos</h1><p>Lo que falta que paguen · ${PC.esc(PC.suc(suc).nombre)}</p></div></div>
    ${lista.length ? `<ul class="recibos siempre">${lista.map(e => `<li class="recibo">
        <span class="rc-ico">${PC.icono('regalo')}</span>
        <span class="rc-txt"><b>${PC.esc(e.cliente)}</b><small>${PC.esc(e.tipo)} · ${PC.diaRelativo(e.fecha) || PC.diaCorto(e.fecha)}</small></span>
        <span class="rc-monto"><small>Falta</small><b>${PC.q(PC.saldoEvento(e))}</b></span>
        <button class="btn btn-pri btn-chico ev-recibir" data-cobrar="${e.id}" title="Anotar lo que paga">${PC.icono('dinero')}<span>Recibir pago</span></button>
      </li>`).join('')}</ul>`
      : `<div class="tarjeta"><div class="tarjeta-cuerpo"><div class="vacio">${PC.icono('regalo')}<div>No hay eventos con pagos pendientes.</div></div></div></div>`}`;
  PC.$$('[data-cobrar]', cont).forEach(b => b.onclick = () => PC.cobrarEvento(PC.db.eventos.find(e => e.id === b.dataset.cobrar)));
};

PC.conectarEventos = caja => {
  PC.$$('[data-ev]', caja).forEach(el => {
    const abrir = ev => { if (ev.target.closest('button')) return; PC.verEvento(el.dataset.ev); };
    el.onclick = abrir;
    el.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(ev); } };
  });
  PC.$$('[data-cobrar]', caja).forEach(b => b.onclick = () => PC.cobrarEvento(PC.db.eventos.find(e => e.id === b.dataset.cobrar)));
};

PC.subEvProximos = (caja, suc) => {
  const hoy = PC.hoy();
  const evs = PC.db.eventos.filter(e => PC.esDueno() || e.suc === suc);
  const orden = (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
  const prox = evs.filter(e => e.fecha >= hoy && ['cotizado', 'confirmado'].includes(e.estado)).sort(orden);
  const en30 = prox.filter(e => e.fecha <= PC.sumarDias(hoy, 30));
  const conf = prox.filter(e => e.estado === 'confirmado');
  const semana = conf.filter(e => e.fecha <= PC.sumarDias(hoy, 6));
  const lbSemana = semana.reduce((a, e) => a + PC.librasEvento(e), 0);
  const mes = PC.estado.evMes || hoy.slice(0, 7);
  const dia = PC.estado.evDia || null;
  const [y, m] = mes.split('-').map(Number);
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const dias = new Date(y, m, 0).getDate();
  const delDia = f => evs.filter(e => e.fecha === f && e.estado !== 'cancelado');
  const lista = dia ? evs.filter(e => e.fecha === dia).sort(orden) : prox;
  const grupos = [];
  lista.forEach(e => { const g = grupos.find(x => x.f === e.fecha); if (g) g.evs.push(e); else grupos.push({ f: e.fecha, evs: [e] }); });

  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('calendario')}Próximos 30 días</small><strong>${en30.length} ${en30.length === 1 ? 'evento' : 'eventos'}</strong><span>${en30.reduce((a, e) => a + e.personas, 0)} personas en total</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('dinero')}Anticipos recibidos</small><strong data-c="${prox.reduce((a, e) => a + PC.pagadoEvento(e), 0)}">${PC.q(0)}</strong><span>De los eventos que vienen</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('alerta')}Falta cobrar</small><strong data-c="${conf.reduce((a, e) => a + PC.saldoEvento(e), 0)}">${PC.q(0)}</strong><span>En ${conf.length} ${conf.length === 1 ? 'evento confirmado' : 'eventos confirmados'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('olla')}Carne para 7 días</small><strong>${PC.lb(lbSemana)}</strong><span>Cocida · unas ${PC.lb(Math.ceil(lbSemana / PC.RENDIMIENTO))} crudas</span></div>
    </div>
    <div class="eventos-grid">
      <div class="tarjeta calendario">
        <div class="cal-cab">
          <button class="btn-icono" id="cal-ant" title="Mes anterior" aria-label="Mes anterior">${PC.icono('atras')}</button>
          <h3>${PC.MESES[m - 1][0].toUpperCase() + PC.MESES[m - 1].slice(1)} ${y}</h3>
          <button class="btn-icono" id="cal-sig" title="Mes siguiente" aria-label="Mes siguiente">${PC.icono('flecha')}</button>
        </div>
        <div class="cal-grid" role="grid" aria-label="Calendario de eventos">
          ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="cal-sem">${d}</span>`).join('')}
          ${'<span></span>'.repeat(offset)}
          ${Array.from({ length: dias }, (_, k) => {
            const f = mes + '-' + PC.pad(k + 1);
            const es = delDia(f);
            return `<button class="cal-dia ${f === hoy ? 'hoy' : ''} ${f === dia ? 'sel' : ''} ${f < hoy ? 'pasado' : ''} ${es.length ? 'tiene' : ''}" data-dia="${f}" title="${PC.fechaLarga(f)}${es.length ? ': ' + es.length + (es.length === 1 ? ' evento' : ' eventos') : ''}"><span>${k + 1}</span><i>${es.slice(0, 3).map(e => `<b class="${e.estado}"></b>`).join('')}</i></button>`;
          }).join('')}
        </div>
        <div class="cal-leyenda"><span><b class="confirmado"></b>Confirmado</span><span><b class="cotizado"></b>Cotización</span><span><b class="entregado"></b>Entregado</span></div>
      </div>
      <div class="pila eventos-lista">
        ${dia ? `<div class="fila-tit"><h2>${PC.diaRelativo(dia) ? PC.diaRelativo(dia) + ' · ' + PC.fechaLarga(dia) : PC.mayus(PC.fechaLarga(dia))}</h2><button class="chip" id="cal-todos" title="Volver a ver todos los eventos que vienen">${PC.icono('x')}<span>Ver todos los próximos</span></button></div>` : ''}
        ${grupos.length ? grupos.map(g => `<section class="ev-grupo">
            ${dia ? '' : `<h3 class="ev-fecha">${PC.diaRelativo(g.f) ? '<b>' + PC.diaRelativo(g.f) + '</b> · ' + PC.fechaLarga(g.f) : PC.mayus(PC.fechaLarga(g.f))}</h3>`}
            ${g.evs.map(PC.tarjetaEvento).join('')}
          </section>`).join('') : `<div class="tarjeta vacio">${PC.icono('regalo')}<div>${dia ? 'No hay eventos este día' : 'No hay eventos por venir'}</div><button class="btn btn-pri" id="ev-nuevo2" style="margin-top:12px" title="Cotizar un evento">${PC.icono('mas')}<span>Nuevo evento</span></button></div>`}
      </div>
    </div>`;
  PC.$$('[data-c]', caja).forEach(el => PC.contar(el, Number(el.dataset.c)));
  const mover = n => { const d = new Date(y, m - 1 + n, 1); PC.estado.evMes = d.getFullYear() + '-' + PC.pad(d.getMonth() + 1); PC.pintarVista(); };
  PC.$('#cal-ant', caja).onclick = () => mover(-1);
  PC.$('#cal-sig', caja).onclick = () => mover(1);
  PC.$$('[data-dia]', caja).forEach(b => b.onclick = () => { PC.estado.evDia = PC.estado.evDia === b.dataset.dia ? null : b.dataset.dia; PC.pintarVista(); });
  const todos = PC.$('#cal-todos', caja);
  if (todos) todos.onclick = () => { PC.estado.evDia = null; PC.pintarVista(); };
  const n2 = PC.$('#ev-nuevo2', caja);
  if (n2) n2.onclick = () => PC.formEvento(dia && dia >= hoy ? { fecha: dia } : null);
  PC.conectarEventos(caja);
};

PC.subEvTodos = (caja, suc) => {
  const filtro = PC.estado.evFiltro || 'todos';
  const evs = PC.db.eventos.filter(e => PC.esDueno() || e.suc === suc).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
  const cuenta = id => evs.filter(e => id === 'todos' || e.estado === id).length;
  const vis = evs.filter(e => filtro === 'todos' || e.estado === filtro);
  caja.innerHTML = `<div class="tarjeta">
    <div class="tarjeta-cab">
      <div class="chips">${[['todos', 'Todos'], ['cotizado', 'Cotizaciones'], ['confirmado', 'Confirmados'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados']].map(([id, n]) => `<button class="chip ${filtro === id ? 'activo' : ''}" data-f="${id}" title="Ver ${n.toLowerCase()}">${n} <span class="tenue">${cuenta(id)}</span></button>`).join('')}</div>
      <div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="ev-buscar" placeholder="Buscar cliente, tipo o teléfono" aria-label="Buscar evento"></label></div>
    </div>
    <div class="tarjeta-cuerpo">${vis.length ? `<table class="tabla responsiva filas-movil">
      <thead><tr><th>Cliente</th><th>Fecha</th><th>Personas</th><th class="der">Total</th><th class="der">Pagado</th><th class="der">Falta</th><th>Estado</th><th class="acc"></th></tr></thead>
      <tbody>${vis.map(e => `<tr data-buscar="${PC.esc((e.cliente + ' ' + e.tipo + ' ' + e.tel).toLowerCase())}">
        <td><b>${PC.esc(e.cliente)}</b><small class="bajo">${PC.esDueno() ? '<b class="evento-suc-t">' + PC.esc(PC.suc(e.suc).corto) + '</b> · ' : ''}${PC.esc(e.tipo)} · ${PC.esc(PC.nombrePaquete(e))}</small></td>
        <td data-l="Fecha">${PC.fechaCorta(e.fecha)} · ${e.hora}</td>
        <td data-l="Personas">${e.personas}</td>
        <td class="der" data-l="Total">${PC.q(PC.totalEvento(e))}</td>
        <td class="der" data-l="Pagado">${PC.q(PC.pagadoEvento(e))}</td>
        <td class="der" data-l="Falta">${e.estado === 'cancelado' ? '—' : PC.saldoEvento(e) ? '<b>' + PC.q(PC.saldoEvento(e)) + '</b>' : PC.q(0)}</td>
        <td data-l="Estado">${PC.etEvento(e)}</td>
        <td class="acc"><button class="btn-icono" data-ver="${e.id}" title="Ver el evento" aria-label="Ver el evento">${PC.icono('ojo')}</button></td>
      </tr>`).join('')}</tbody></table>` : `<div class="vacio">${PC.icono('regalo')}<div>No hay eventos aquí</div></div>`}</div>
  </div>`;
  PC.$$('[data-f]', caja).forEach(b => b.onclick = () => { PC.estado.evFiltro = b.dataset.f; PC.pintarVista(); });
  PC.$('#ev-buscar', caja).oninput = ev => {
    const t = ev.target.value.trim().toLowerCase();
    PC.$$('tr[data-buscar]', caja).forEach(tr => tr.classList.toggle('oculto', !!t && !tr.dataset.buscar.includes(t)));
  };
  PC.$$('[data-ver]', caja).forEach(b => b.onclick = () => PC.verEvento(b.dataset.ver));
};

PC.subEvPaquetes = caja => {
  caja.innerHTML = `
    <div class="paquetes-grid">${PC.db.paquetes.map(p => `<article class="tarjeta paquete">
      <div class="tarjeta-cab"><span class="cinta">${PC.icono('regalo')}${PC.esc(p.nombre)}</span><div class="acciones"><button class="btn-icono" data-paq="${p.id}" title="Cambiar lo que lleva el paquete ${PC.esc(p.nombre)}" aria-label="Editar paquete">${PC.icono('lapiz')}</button></div></div>
      <div class="tarjeta-cuerpo">
        <p class="nota-suave">${PC.esc(p.desc)}</p>
        <div class="cuenta-lineas">${PC.db.evItems.filter(it => p.por[it.id] > 0).map(it => `<div class="l"><span>${PC.esc(it.nombre)}</span><span>${it.cada ? '1 por cada ' + it.cada : PC.num(p.por[it.id], 2) + ' ' + it.unidad}</span></div>`).join('')}
          <div class="l total"><span>Por persona</span><span>${PC.q(PC.porPersona(p.por))}</span></div>
        </div>
        <p class="nota-suave" style="margin-top:8px">Para 50 personas: ${PC.q(PC.lineasEvento(p.por, 50).reduce((a, l) => a + l.cant * l.precio, 0))}</p>
      </div>
    </article>`).join('')}</div>
    <div class="tarjeta" style="margin-top:18px">
      <div class="tarjeta-cab"><h3>Precio de cada cosa para eventos</h3><div class="acciones"><button class="btn-icono" id="ev-precios" title="Cambiar los precios" aria-label="Editar precios">${PC.icono('lapiz')}</button></div></div>
      <div class="tarjeta-cuerpo"><table class="tabla responsiva filas-movil">
        <thead><tr><th>Qué</th><th>Se cobra por</th><th class="der">Precio</th></tr></thead>
        <tbody>${PC.db.evItems.map(it => `<tr><td><b>${PC.esc(it.nombre)}</b></td><td data-l="Se cobra por">${it.cada ? 'mesero (1 por cada ' + it.cada + ' personas)' : it.unidad}</td><td class="der" data-l="Precio">${PC.q(it.precio)}</td></tr>`).join('')}</tbody>
      </table>
      <p class="nota-suave" style="margin-top:10px">Precios de ejemplo, por confirmar con El Pico Chulo. La libra para eventos va a ${PC.q(PC.evItem('carnitas').precio)}, un poco abajo del mostrador (${PC.q(PC.PRECIO_LIBRA)}).</p></div>
    </div>`;
  PC.$$('[data-paq]', caja).forEach(b => b.onclick = () => PC.formPaquete(PC.paquete(b.dataset.paq)));
  PC.$('#ev-precios', caja).onclick = PC.formPrecios;
};

PC.conPinDueno = async titulo => {
  if (PC.esDueno()) return true;
  return !!(await PC.pedirPin({ titulo, texto: 'Cambiar precios o paquetes necesita el PIN del administrador.', rol: 'dueno' }));
};

PC.formPaquete = async p => {
  if (!(await PC.conPinDueno('Cambiar el paquete ' + p.nombre))) return;
  PC.ventana({
    titulo: 'Paquete ' + p.nombre, ancho: 520,
    cuerpo: `<label class="campo"><span>Qué incluye (se ve en la cotización)</span><input class="entrada" id="pq-desc" maxlength="90" value="${PC.esc(p.desc)}"></label>
      <p class="nota-suave">Cuánto lleva cada persona. Deje en 0 lo que no incluye.</p>
      <div class="pq-lista">${PC.db.evItems.filter(it => !it.fijo).map(it => `<label class="pq-fila"><span>${PC.esc(it.nombre)}</span>${it.cada ? `<span class="casilla"><input type="checkbox" data-pq="${it.id}" ${p.por[it.id] ? 'checked' : ''}> 1 por cada ${it.cada}</span>` : `<span class="pq-in"><input class="entrada" type="number" inputmode="decimal" min="0" step="${it.unidad === 'lb' ? 0.01 : 1}" data-pq="${it.id}" value="${p.por[it.id] || 0}"><small>${it.unidad}</small></span>`}</label>`).join('')}</div>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar paquete', icono: 'check', clase: 'btn-pri', accion: v => {
        const por = {};
        PC.$$('[data-pq]', v).forEach(i => { const n = i.type === 'checkbox' ? (i.checked ? 1 : 0) : Math.max(0, parseFloat(i.value) || 0); if (n > 0) por[i.dataset.pq] = n; });
        if (!por.carnitas) { PC.aviso('El paquete necesita carnitas', 'error'); return false; }
        p.por = por; p.desc = PC.$('#pq-desc', v).value.trim() || p.desc;
        PC.refrescar(); PC.aviso('Paquete ' + p.nombre + ' guardado');
      } }
    ]
  });
};

PC.formPrecios = async () => {
  if (!(await PC.conPinDueno('Cambiar los precios de eventos'))) return;
  PC.ventana({
    titulo: 'Precios para eventos', ancho: 500,
    cuerpo: `<div class="pq-lista">${PC.db.evItems.map(it => `<label class="pq-fila"><span>${PC.esc(it.nombre)} <small class="tenue">por ${it.unidad}</small></span><span class="pq-in"><small>Q</small><input class="entrada" type="number" inputmode="decimal" min="0" step="0.5" data-pr="${it.id}" value="${it.precio}"></span></label>`).join('')}</div>
      <p class="nota-suave">Los eventos ya cotizados guardan el precio con que se cotizaron.</p>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar precios', icono: 'check', clase: 'btn-pri', accion: v => {
        PC.$$('[data-pr]', v).forEach(i => { const it = PC.evItem(i.dataset.pr); const n = parseFloat(i.value); if (n >= 0) it.precio = n; });
        PC.refrescar(); PC.aviso('Precios guardados');
      } }
    ]
  });
};

PC.formEvento = (ev, previo) => {
  const hoy = PC.hoy();
  const editar = ev && ev.id;
  const base = PC.paquete('fiesta');
  const st = editar ? JSON.parse(JSON.stringify(ev)) : {
    cliente: '', tel: '', tipo: 'Cumpleaños', fecha: (ev && ev.fecha) || PC.sumarDias(hoy, 7), hora: '13:00', lugar: 'local', dir: '',
    personas: 30, paquete: 'fiesta', cambios: false, por: { ...base.por }, otros: [], descuento: 0, nota: ''
  };
  if (previo) Object.assign(st, previo);
  const lineas = () => PC.lineasEvento(st.por, st.personas);
  const total = () => PC.totalEvento({ ...st, lineas: lineas() });
  const { v, cerrar } = PC.ventana({
    titulo: editar ? 'Cambiar el evento' : 'Nuevo evento', ancho: 780, clase: 'ventana-evento',
    cuerpo: `
      <section class="ev-sec">
        <h3>${PC.icono('usuario')}Cliente</h3>
        <div class="fila-campos">
          <label class="campo"><span>Nombre</span><input class="entrada" id="ef-cli" maxlength="60" value="${PC.esc(st.cliente)}" placeholder="Ej.: Doña Lety Morales"></label>
          <label class="campo"><span>Teléfono (WhatsApp)</span><input class="entrada" id="ef-tel" inputmode="tel" maxlength="15" value="${PC.esc(st.tel)}" placeholder="5555 1234"></label>
        </div>
        <div class="chips" id="ef-tipos">${PC.TIPOS_EVENTO.map(t => `<button class="chip ${st.tipo === t ? 'activo' : ''}" data-tipo="${t}" title="Es un ${t.toLowerCase()}">${t}</button>`).join('')}</div>
      </section>
      <section class="ev-sec">
        <h3>${PC.icono('calendario')}Cuándo y dónde</h3>
        <div class="fila-campos">
          <label class="campo"><span>Fecha</span><input class="entrada" id="ef-fecha" type="date" value="${st.fecha}" ${editar ? '' : 'min="' + hoy + '"'}></label>
          <label class="campo"><span>Hora</span><input class="entrada" id="ef-hora" type="time" value="${st.hora}"></label>
        </div>
        <div class="formas" id="ef-lugares">${PC.LUGARES.map(l => `<button class="forma ${st.lugar === l.id ? 'activo' : ''}" data-lugar="${l.id}" title="${l.nombre}">${PC.icono(l.icono)}<span>${l.nombre}</span></button>`).join('')}</div>
        <label class="campo ${st.lugar === 'llevamos' ? '' : 'oculto'}" id="ef-dir-c"><span>Dirección del evento</span><input class="entrada" id="ef-dir" maxlength="90" value="${PC.esc(st.dir)}" placeholder="Ej.: Salón Las Palmas, Calzada Las Palmas"></label>
      </section>
      <section class="ev-sec">
        <h3>${PC.icono('equipo')}¿Para cuántas personas?</h3>
        <div class="personas-fila">
          <span class="cant"><button id="ef-menos" title="Cinco personas menos" aria-label="Cinco personas menos">${PC.icono('menos')}</button><input id="ef-pers" type="number" inputmode="numeric" min="1" max="1000" value="${st.personas}" aria-label="Número de personas"><button id="ef-mas" title="Cinco personas más" aria-label="Cinco personas más">${PC.icono('mas')}</button></span>
          <div class="chips">${[25, 50, 80, 100, 150].map(n => `<button class="chip" data-pers="${n}" title="Poner ${n} personas">${n}</button>`).join('')}</div>
        </div>
      </section>
      <section class="ev-sec">
        <h3>${PC.icono('regalo')}Paquete</h3>
        <div class="paquete-ops" id="ef-paqs"></div>
      </section>
      <section class="ev-sec">
        <h3>${PC.icono('lista')}Lo que lleva</h3>
        <p class="nota-suave">Quite o agregue cosas, o cambie cuánto lleva cada persona. Las cantidades se redondean para comprar.</p>
        <div class="lleva-lista" id="ef-lleva"></div>
        <div id="ef-otros"></div>
        <div class="chips">
          <button class="btn btn-sec btn-chico" id="ef-otro" title="Agregar algo que no está en la lista, con su precio">${PC.icono('mas')}<span>Agregar otra cosa</span></button>
          <button class="btn btn-sec btn-chico" id="ef-desc" title="Dar un precio especial (pide PIN del administrador)">${PC.icono('candado')}<span>Descuento</span></button>
        </div>
      </section>
      <label class="campo"><span>Nota (opcional)</span><input class="entrada" id="ef-nota" maxlength="140" value="${PC.esc(st.nota)}" placeholder="Ej.: salsa aparte, llegar 30 min antes"></label>
      <div class="resumen-cobro" id="ef-res"></div>`,
    botones: editar ? [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar cambios', icono: 'check', clase: 'btn-pri', accion: () => guardar() ? undefined : false }
    ] : [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar cotización', icono: 'cuaderno', clase: 'btn-sec', titulo: 'Guardar sin cobrar: queda como cotización', accion: () => guardar() ? undefined : false },
      { texto: 'Confirmar y cobrar anticipo', icono: 'dinero', clase: 'btn-pri', titulo: 'Guardar y cobrar el anticipo para apartar la fecha', accion: () => { const e = guardar(); if (!e) return false; setTimeout(() => PC.cobrarEvento(e), 220); } }
    ]
  });

  const leer = () => {
    st.cliente = PC.$('#ef-cli', v).value.trim();
    st.tel = PC.$('#ef-tel', v).value.trim();
    st.fecha = PC.$('#ef-fecha', v).value;
    st.hora = PC.$('#ef-hora', v).value || '12:00';
    st.dir = PC.$('#ef-dir', v).value.trim();
    st.nota = PC.$('#ef-nota', v).value.trim();
  };
  const pintarPaquetes = () => {
    PC.$('#ef-paqs', v).innerHTML = PC.db.paquetes.map(p => `<button class="paquete-op ${st.paquete === p.id ? 'activo' : ''}" data-paq="${p.id}" title="Usar el paquete ${PC.esc(p.nombre)}"><b>${PC.esc(p.nombre)}</b><small>${PC.esc(p.desc)}</small><span>${PC.q(PC.porPersona(p.por))} por persona</span></button>`).join('')
      + `<button class="paquete-op ${st.paquete === 'mano' ? 'activo' : ''}" data-paq="mano" title="Armarlo a su manera, cosa por cosa"><b>A su manera</b><small>Elija cosa por cosa lo que lleva</small><span>${st.paquete === 'mano' ? PC.q(PC.porPersona(st.por)) + ' por persona' : 'Cosa por cosa'}</span></button>`;
    PC.$$('[data-paq]', v).forEach(b => b.onclick = () => {
      st.paquete = b.dataset.paq;
      st.cambios = false;
      if (st.paquete !== 'mano') st.por = { ...PC.paquete(st.paquete).por };
      if (st.lugar === 'llevamos') st.por.viaje = 1;
      pintarPaquetes(); pintarLleva(); resumen();
    });
  };
  const pintarLleva = () => {
    const ls = lineas();
    PC.$('#ef-lleva', v).innerHTML = PC.db.evItems.map(it => {
      const on = st.por[it.id] > 0;
      const l = ls.find(x => x.id === it.id);
      return `<div class="lleva-fila ${on ? '' : 'fuera'}" data-it="${it.id}">
        <label class="lleva-nom"><input type="checkbox" data-on="${it.id}" ${on ? 'checked' : ''}><span><b>${PC.esc(it.nombre)}</b><small>${PC.q(it.precio)} ${it.fijo ? 'el viaje' : 'por ' + (it.unidad === 'unidad' ? 'tortilla' : it.unidad)}</small></span></label>
        <span class="lleva-por">${it.fijo ? '<small>un viaje</small>' : it.cada ? `<small>1 por cada ${it.cada} personas</small>` : `<input class="entrada" type="number" inputmode="decimal" min="0" step="${it.unidad === 'lb' ? 0.01 : 1}" data-por="${it.id}" value="${on ? st.por[it.id] : ''}" placeholder="0" aria-label="${PC.esc(it.nombre)} por persona"><small>${it.unidad === 'unidad' ? 'tortillas' : it.unidad} c/u</small>`}</span>
        <span class="lleva-cant" data-cant="${it.id}">${l ? PC.cantTexto(l) : '—'}</span>
        <span class="lleva-tot" data-tot="${it.id}">${l ? PC.q(l.cant * l.precio) : ''}</span>
      </div>`;
    }).join('');
    PC.$$('[data-on]', v).forEach(c => c.onchange = () => {
      const it = PC.evItem(c.dataset.on);
      if (c.checked) st.por[it.id] = it.fijo || it.cada ? 1 : ((PC.paquete('completo').por[it.id]) || 1);
      else delete st.por[it.id];
      cambio(); pintarLleva();
    });
    PC.$$('[data-por]', v).forEach(i => i.oninput = () => {
      const n = Math.max(0, parseFloat(i.value) || 0);
      if (n > 0) st.por[i.dataset.por] = n; else delete st.por[i.dataset.por];
      const fila = i.closest('.lleva-fila');
      fila.classList.toggle('fuera', !(n > 0));
      PC.$('[data-on]', fila).checked = n > 0;
      cambio();
      const l = lineas().find(x => x.id === i.dataset.por);
      PC.$('[data-cant="' + i.dataset.por + '"]', v).textContent = l ? PC.cantTexto(l) : '—';
      PC.$('[data-tot="' + i.dataset.por + '"]', v).textContent = l ? PC.q(l.cant * l.precio) : '';
    });
  };
  const cambio = () => {
    if (st.paquete !== 'mano') {
      const p = PC.paquete(st.paquete).por;
      const sinViaje = o => JSON.stringify(Object.keys(o).filter(k => k !== 'viaje').sort().map(k => [k, o[k]]));
      st.cambios = sinViaje(p) !== sinViaje(st.por);
    }
    pintarPaquetes(); resumen();
  };
  const pintarOtros = () => {
    PC.$('#ef-otros', v).innerHTML = st.otros.map((o, k) => `<div class="otro-fila">
      <input class="entrada" data-on-nom="${k}" maxlength="60" value="${PC.esc(o.nombre)}" placeholder="Ej.: Renta de calentadores" aria-label="Qué es">
      <span class="pq-in"><small>Q</small><input class="entrada" type="number" inputmode="decimal" min="0" step="0.5" data-on-monto="${k}" value="${o.monto || ''}" placeholder="0.00" aria-label="Precio"></span>
      <button class="btn-icono" data-on-quitar="${k}" title="Quitar" aria-label="Quitar">${PC.icono('basura')}</button>
    </div>`).join('') + (st.descuento ? `<div class="otro-fila desc"><span>${PC.icono('candado')} Descuento autorizado</span><b>− ${PC.q(st.descuento)}</b><button class="btn-icono" id="ef-sin-desc" title="Quitar el descuento" aria-label="Quitar el descuento">${PC.icono('basura')}</button></div>` : '');
    PC.$$('[data-on-nom]', v).forEach(i => i.oninput = () => { st.otros[i.dataset.onNom].nombre = i.value; });
    PC.$$('[data-on-monto]', v).forEach(i => i.oninput = () => { st.otros[i.dataset.onMonto].monto = Math.max(0, parseFloat(i.value) || 0); resumen(); });
    PC.$$('[data-on-quitar]', v).forEach(b => b.onclick = () => { st.otros.splice(Number(b.dataset.onQuitar), 1); pintarOtros(); resumen(); });
    const sd = PC.$('#ef-sin-desc', v);
    if (sd) sd.onclick = () => { st.descuento = 0; pintarOtros(); resumen(); };
  };
  const resumen = () => {
    const t = total();
    const lb = PC.librasEvento({ lineas: lineas() });
    PC.$('#ef-res', v).innerHTML = `
      <div class="l"><span>${st.personas} personas · ${PC.esc(PC.nombrePaquete(st))}</span><span>${PC.q(st.personas ? t / st.personas : 0)} c/u</span></div>
      <div class="l"><span>Carnitas cocidas</span><span>${PC.lb(lb)} · unas ${PC.lb(Math.ceil(lb / PC.RENDIMIENTO))} crudas</span></div>
      <div class="l total"><span>Total</span><span>${PC.q(t)}</span></div>
      <div class="l"><span>Anticipo sugerido (50 %)</span><b>${PC.q(Math.ceil(t / 2))}</b></div>`;
  };
  const personas = n => {
    st.personas = Math.max(1, Math.min(1000, Math.round(n) || 1));
    PC.$('#ef-pers', v).value = st.personas;
    pintarLleva(); resumen();
  };
  const guardar = () => {
    leer();
    if (!st.cliente) { PC.aviso('Escriba el nombre del cliente', 'error'); PC.$('#ef-cli', v).focus(); return null; }
    if (!st.fecha) { PC.aviso('Elija la fecha del evento', 'error'); return null; }
    if (!editar && st.fecha < hoy) { PC.aviso('La fecha ya pasó', 'error'); return null; }
    if (st.lugar === 'llevamos' && !st.dir) { PC.aviso('Escriba la dirección del evento', 'error'); PC.$('#ef-dir', v).focus(); return null; }
    if (!(st.por.carnitas > 0)) { PC.aviso('El evento necesita carnitas', 'error'); return null; }
    st.otros = st.otros.filter(o => o.nombre.trim() && o.monto > 0);
    const datos = { cliente: st.cliente, tel: st.tel, tipo: st.tipo, fecha: st.fecha, hora: st.hora, lugar: st.lugar, dir: st.lugar === 'llevamos' ? st.dir : '', personas: st.personas, paquete: st.paquete, cambios: st.cambios, por: { ...st.por }, lineas: lineas(), otros: st.otros, descuento: st.descuento || 0, autorizoDescuento: st.autorizoDescuento || null, nota: st.nota };
    let e;
    if (editar) {
      e = PC.db.eventos.find(x => x.id === ev.id);
      Object.assign(e, datos);
      if (PC.totalEvento(e) < PC.pagadoEvento(e)) PC.aviso('Ya pagó más que el nuevo total: hay que devolverle ' + PC.q(PC.pagadoEvento(e) - PC.totalEvento(e)), 'error');
      else PC.aviso('Evento guardado');
    } else {
      e = { id: PC.id('e'), suc: PC.sucActual(), creado: hoy, usuario: PC.usuario().id, estado: 'cotizado', pagos: [], ...datos };
      PC.db.eventos.push(e);
      PC.estado.evDia = null;
      PC.aviso('Cotización guardada · ' + PC.q(PC.totalEvento(e)));
    }
    PC.refrescar();
    return e;
  };

  PC.$$('[data-tipo]', v).forEach(b => b.onclick = () => { st.tipo = b.dataset.tipo; PC.$$('[data-tipo]', v).forEach(x => x.classList.toggle('activo', x === b)); });
  PC.$$('[data-lugar]', v).forEach(b => b.onclick = () => {
    st.lugar = b.dataset.lugar;
    PC.$$('[data-lugar]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#ef-dir-c', v).classList.toggle('oculto', st.lugar !== 'llevamos');
    if (st.lugar === 'llevamos') st.por.viaje = 1; else delete st.por.viaje;
    pintarLleva(); resumen();
    if (st.lugar === 'llevamos') PC.$('#ef-dir', v).focus();
  });
  PC.$('#ef-pers', v).oninput = e => { const n = parseInt(e.target.value, 10); if (n > 0) { st.personas = Math.min(1000, n); pintarLleva(); resumen(); } };
  PC.$('#ef-pers', v).onblur = () => personas(st.personas);
  PC.$('#ef-menos', v).onclick = () => personas(st.personas - 5);
  PC.$('#ef-mas', v).onclick = () => personas(st.personas + 5);
  PC.$$('[data-pers]', v).forEach(b => b.onclick = () => personas(Number(b.dataset.pers)));
  PC.$('#ef-otro', v).onclick = () => { st.otros.push({ nombre: '', monto: 0 }); pintarOtros(); const ins = PC.$$('[data-on-nom]', v); ins[ins.length - 1].focus(); };
  PC.$('#ef-desc', v).onclick = async () => {
    const u = await PC.pedirPin({ titulo: 'Descuento del evento', texto: 'El descuento necesita el PIN del administrador.', rol: 'dueno' });
    if (!u) return;
    const t = total() + (st.descuento || 0);
    PC.ventana({
      titulo: 'Descuento', ancho: 400,
      cuerpo: `<div class="chips">${[5, 10, 15].map(p => `<button class="chip" data-dp="${p}" title="Descontar ${p} %">${p} % · ${PC.q(Math.round(t * p) / 100)}</button>`).join('')}</div>
        <label class="campo"><span>O un monto en Q</span><input class="entrada" id="dq" type="number" inputmode="decimal" min="0" step="1" placeholder="0.00"></label>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Aplicar', clase: 'btn-pri', accion: w => { st.descuento = Math.min(t, parseFloat(PC.$('#dq', w).value) || 0); st.autorizoDescuento = u.id; pintarOtros(); resumen(); } }],
      alAbrir: (w, cer) => PC.$$('[data-dp]', w).forEach(b => b.onclick = () => { st.descuento = Math.round(t * Number(b.dataset.dp)) / 100; st.autorizoDescuento = u.id; cer(); pintarOtros(); resumen(); })
    });
  };
  pintarPaquetes(); pintarLleva(); pintarOtros(); resumen();
  return { v, cerrar };
};

PC.verEvento = id => {
  const e = PC.db.eventos.find(x => x.id === id);
  if (!e) return;
  const total = PC.totalEvento(e);
  const pagado = PC.pagadoEvento(e);
  const saldo = PC.saldoEvento(e);
  const lb = PC.librasEvento(e);
  const lugar = PC.lugar(e.lugar);
  const abierto = ['cotizado', 'confirmado'].includes(e.estado);
  const botones = [{ texto: 'Cerrar', clase: 'btn-sec' }];
  if (e.estado === 'cotizado') {
    botones.push({ texto: 'Confirmar sin anticipo', icono: 'check', clase: 'btn-sec', titulo: 'Apartar la fecha sin cobrar todavía', accion: () => { e.estado = 'confirmado'; PC.refrescar(); PC.aviso('Evento confirmado'); } });
    botones.push({ texto: 'Cobrar anticipo', icono: 'dinero', clase: 'btn-pri', accion: () => { setTimeout(() => PC.cobrarEvento(e), 220); } });
  } else if (e.estado === 'confirmado') {
    if (saldo) botones.push({ texto: 'Ya se entregó', icono: 'check', clase: 'btn-sec', titulo: 'Marcar que el evento ya se sirvió o se entregó', accion: () => { setTimeout(() => PC.entregarEvento(e), 220); } });
    botones.push(saldo
      ? { texto: 'Cobrar ' + PC.q(saldo), icono: 'dinero', clase: 'btn-pri', titulo: 'Cobrar un abono o el saldo', accion: () => { setTimeout(() => PC.cobrarEvento(e), 220); } }
      : { texto: 'Ya se entregó', icono: 'check', clase: 'btn-pri', titulo: 'Marcar que el evento ya se sirvió o se entregó', accion: () => { setTimeout(() => PC.entregarEvento(e), 220); } });
  }
  PC.ventana({
    titulo: e.tipo + ' · ' + e.cliente, ancho: 660,
    cuerpo: `
      <div class="ev-det-et">${PC.etEvento(e)}${PC.diaRelativo(e.fecha) && abierto ? `<span class="etiqueta et-amarillo">${PC.diaRelativo(e.fecha)}</span>` : ''}</div>
      <div class="chips">
        ${e.tel ? `<button class="btn btn-sec btn-chico" id="ve-wa" title="Mandarle la cotización por WhatsApp al ${PC.esc(e.tel)}">${PC.icono('whatsapp')}<span>Mandar por WhatsApp</span></button>` : ''}
        <button class="btn btn-sec btn-chico" id="ve-imp" title="Ver e imprimir la cotización">${PC.icono('impresora')}<span>Cotización</span></button>
        ${abierto ? `<button class="btn btn-sec btn-chico" id="ve-edit" title="Cambiar personas, paquete, fecha o lugar">${PC.icono('lapiz')}<span>Cambiar</span></button>
        <button class="btn btn-sec btn-chico" id="ve-cancel" title="Cancelar el evento (pide PIN del administrador)">${PC.icono('x')}<span>Cancelar evento</span></button>` : ''}
      </div>
      <div class="datos-persona">
        <div><small>Fecha</small>${PC.fechaLarga(e.fecha)}, ${e.hora}</div>
        <div><small>Personas</small>${e.personas} · ${PC.esc(PC.nombrePaquete(e))}</div>
        <div><small>Dónde</small>${lugar.nombre}${e.dir ? '<br>' + PC.esc(e.dir) : ''}</div>
        <div><small>Teléfono</small>${PC.esc(e.tel || '—')}</div>
      </div>
      ${e.nota ? `<div class="diferencia neutro">${PC.icono('cuaderno')}<span>${PC.esc(e.nota)}</span></div>` : ''}
      <div class="cuenta-lineas">
        ${e.lineas.map(l => `<div class="l"><span>${PC.esc(l.nombre)}<span class="sub">${PC.cantTexto(l)} × ${PC.q(l.precio)}</span></span><span>${PC.q(l.cant * l.precio)}</span></div>`).join('')}
        ${(e.otros || []).map(o => `<div class="l"><span>${PC.esc(o.nombre)}</span><span>${PC.q(o.monto)}</span></div>`).join('')}
        ${e.descuento ? `<div class="l menos"><span>Descuento</span><span>− ${PC.q(e.descuento)}</span></div>` : ''}
        <div class="l total"><span>Total</span><span>${PC.q(total)}</span></div>
      </div>
      <div class="cuenta-lineas">
        ${e.pagos.map(p => `<div class="l mas"><span>${PC.esc(p.tipo)} · ${PC.fechaCorta(p.fecha)}<span class="sub">${(PC.FORMAS.find(f => f.id === p.forma) || {}).nombre} · recibo R-${String(p.folio).padStart(4, '0')}</span></span><span class="ve-pago">${PC.q(p.monto)}<button class="btn-icono" data-recibo="${p.id}" title="Ver el recibo" aria-label="Ver el recibo">${PC.icono('ojo')}</button></span></div>`).join('')}
        <div class="l fuerte"><span>Pagado</span><span>${PC.q(pagado)}</span></div>
        ${e.estado !== 'cancelado' ? `<div class="l ${saldo ? 'menos' : 'mas'}"><span><b>${saldo ? 'Falta cobrar' : 'Pagado completo'}</b></span><span><b>${PC.q(saldo)}</b></span></div>` : ''}
      </div>
      ${abierto ? `<div class="diferencia neutro">${PC.icono('olla')}<span>Apartar ${PC.lb(lb)} de carnitas cocidas. Monte unas ${PC.lb(Math.ceil(lb / PC.RENDIMIENTO))} de carne cruda extra ese día.</span></div>` : ''}
      ${e.estado === 'entregado' ? `<div class="diferencia ok">${PC.icono('check')}<span>Entregado el ${PC.fechaCorta(e.entregado.fecha)} a las ${e.entregado.hora}. Lo que llevó salió del inventario.</span></div>` : ''}
      ${e.estado === 'cancelado' ? `<div class="diferencia mal">${PC.icono('x')}<span>Cancelado el ${PC.fechaCorta(e.cancelado.fecha)}: ${PC.esc(e.cancelado.motivo)}${e.cancelado.devuelto ? '. Se devolvieron ' + PC.q(e.cancelado.devuelto) + ' de la caja' : pagado ? '. El anticipo se quedó' : ''}.</span></div>` : ''}`,
    botones,
    alAbrir: (v, cerrar) => {
      const wa = PC.$('#ve-wa', v);
      if (wa) wa.onclick = () => PC.whatsapp(PC.textoCotizacion(e), e.tel);
      PC.$('#ve-imp', v).onclick = () => PC.mostrarTicket('Cotización · ' + e.cliente, PC.ticketCotizacion(e));
      const ed = PC.$('#ve-edit', v);
      if (ed) ed.onclick = () => { cerrar(); setTimeout(() => PC.formEvento(e), 220); };
      const ca = PC.$('#ve-cancel', v);
      if (ca) ca.onclick = () => { cerrar(); setTimeout(() => PC.cancelarEvento(e), 220); };
      PC.$$('[data-recibo]', v).forEach(b => b.onclick = () => PC.verReciboEvento(e, e.pagos.find(p => p.id === b.dataset.recibo)));
    }
  });
};

PC.cobrarEvento = e => {
  const total = PC.totalEvento(e);
  const pagado = PC.pagadoEvento(e);
  const saldo = PC.saldoEvento(e);
  if (!saldo) return PC.aviso('Este evento ya está pagado');
  const mitad = Math.max(0, Math.ceil(total / 2) - pagado);
  const ops = [];
  if (mitad > 0 && mitad < saldo) ops.push({ id: 'mitad', nombre: 'Anticipo 50 %', monto: mitad });
  ops.push({ id: 'todo', nombre: pagado ? 'Todo el saldo' : 'Todo de una vez', monto: saldo });
  ops.push({ id: 'otro', nombre: pagado ? 'Un abono' : 'Otro monto', monto: null });
  const st = { op: ops[0].id, monto: ops[0].monto, forma: 'efectivo', boleta: '', recibido: '', imprimir: true };
  const { v } = PC.ventana({
    titulo: 'Cobrar · ' + e.cliente, ancho: 540,
    cuerpo: `<div class="resumen-cobro">
        <div class="l"><span>${PC.esc(e.tipo)} · ${PC.fechaLarga(e.fecha)}</span><span>${e.personas} personas</span></div>
        <div class="l"><span>Total del evento</span><span>${PC.q(total)}</span></div>
        ${pagado ? `<div class="l"><span>Ya pagó</span><span>${PC.q(pagado)}</span></div>` : ''}
        <div class="l total"><span>Falta</span><span>${PC.q(saldo)}</span></div>
      </div>
      <div class="campo"><span>¿Cuánto paga hoy?</span><div class="chips">${ops.map(o => `<button class="chip ${o.id === st.op ? 'activo' : ''}" data-op="${o.id}" title="${o.nombre}">${o.nombre}${o.monto != null ? ' · ' + PC.q(o.monto) : ''}</button>`).join('')}</div>
        <input class="entrada ${st.op === 'otro' ? '' : 'oculto'}" id="ce-monto" type="number" inputmode="decimal" min="0" step="1" placeholder="Monto en Q"></div>
      <div class="formas">${PC.FORMAS.map(f => `<button class="forma ${f.id === st.forma ? 'activo' : ''}" data-f="${f.id}" title="Cobrar con ${f.nombre.toLowerCase()}">${PC.icono(f.icono)}<span>${f.nombre}</span></button>`).join('')}</div>
      <label class="campo oculto" id="ce-bol-c"><span>Boleta o autorización (opcional)</span><input class="entrada" id="ce-bol" maxlength="30" placeholder="Ej.: 4587123"></label>
      <p class="nota-suave" id="ce-nota"></p>
      <label class="casilla"><input type="checkbox" id="ce-imp" checked> Ver el recibo para imprimir o mandar</label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Cobrar', icono: 'check', clase: 'btn-pri', accion: () => {
        const m = PC.r2(st.monto || 0);
        if (!(m > 0)) { PC.aviso('Escriba cuánto paga', 'error'); return false; }
        if (m > saldo + 0.001) { PC.aviso('Es más de lo que falta (' + PC.q(saldo) + ')', 'error'); return false; }
        const ahora = new Date();
        PC.db.foliosEv[e.suc] = (PC.db.foliosEv[e.suc] || 0) + 1;
        const queda = PC.r2(saldo - m);
        const p = { id: PC.id('ep'), folio: PC.db.foliosEv[e.suc], fecha: PC.hoy(), hora: PC.horaDe(ahora), monto: m, forma: st.forma, boleta: st.boleta, usuario: PC.usuario().id, tipo: !pagado ? (queda ? 'Anticipo' : 'Pago completo') : (queda ? 'Abono' : 'Pago final') };
        e.pagos.push(p);
        if (e.estado === 'cotizado') e.estado = 'confirmado';
        PC.refrescar();
        PC.aviso(p.tipo + ' de ' + PC.q(m) + (queda ? ' · falta ' + PC.q(queda) : ' · evento pagado'));
        if (st.imprimir) setTimeout(() => PC.verReciboEvento(e, p), 220);
      } }
    ]
  });
  const btn = PC.$$('.ventana-pie .btn-pri', v).pop();
  const nota = () => {
    const m = st.monto || 0;
    const queda = Math.max(0, saldo - m);
    PC.$('#ce-nota', v).textContent = m > saldo + 0.001 ? 'Es más de lo que falta.' : m > 0 ? (queda ? 'Después de este pago faltan ' + PC.q(queda) + '.' : 'Con esto queda pagado el evento.') + (st.forma === 'efectivo' ? ' Entra a la caja de hoy.' : '') : '';
    btn.querySelector('span').textContent = 'Cobrar ' + PC.q(m);
    btn.disabled = !(m > 0) || m > saldo + 0.001;
  };
  PC.$$('[data-op]', v).forEach(b => b.onclick = () => {
    st.op = b.dataset.op;
    PC.$$('[data-op]', v).forEach(x => x.classList.toggle('activo', x === b));
    const o = ops.find(x => x.id === st.op);
    const inp = PC.$('#ce-monto', v);
    inp.classList.toggle('oculto', st.op !== 'otro');
    if (st.op === 'otro') { st.monto = parseFloat(inp.value) || 0; inp.focus(); } else st.monto = o.monto;
    nota();
  });
  PC.$('#ce-monto', v).oninput = ev => { st.monto = Math.max(0, parseFloat(ev.target.value) || 0); nota(); };
  PC.$$('[data-f]', v).forEach(b => b.onclick = () => {
    st.forma = b.dataset.f;
    PC.$$('[data-f]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#ce-bol-c', v).classList.toggle('oculto', st.forma === 'efectivo');
    nota();
  });
  PC.$('#ce-bol', v).oninput = ev => st.boleta = ev.target.value.trim();
  PC.$('#ce-imp', v).onchange = ev => st.imprimir = ev.target.checked;
  nota();
};

PC.entregarEvento = async e => {
  const saldo = PC.saldoEvento(e);
  if (saldo) {
    const r = await new Promise(res => PC.ventana({
      titulo: 'Falta cobrar', ancho: 460,
      cuerpo: `<p class="texto-ventana">${PC.esc(e.cliente)} todavía debe <b>${PC.q(saldo)}</b>. ¿Lo cobra ahora o lo entrega y lo cobra después?</p>`,
      botones: [
        { texto: 'Entregar sin cobrar', clase: 'btn-sec', accion: () => res('entregar') },
        { texto: 'Cobrar ' + PC.q(saldo), icono: 'dinero', clase: 'btn-pri', accion: () => res('cobrar') }
      ],
      alAbrir: v => { const obs = new MutationObserver(() => { if (!document.body.contains(v)) { obs.disconnect(); res(null); } }); obs.observe(document.body, { childList: true }); }
    }));
    if (r === 'cobrar') return setTimeout(() => PC.cobrarEvento(e), 220);
    if (r !== 'entregar') return;
  }
  const rec = PC.recetaEvento(e);
  const lista = Object.entries(rec).filter(([, c]) => c > 0).map(([k, c]) => { const i = PC.insumo(k); return i ? PC.num(c, 2) + ' ' + i.unidad + ' de ' + i.nombre.toLowerCase() : ''; }).filter(Boolean);
  const ok = await PC.preguntar({ titulo: 'Marcar entregado', texto: `Del inventario de ${PC.esc(PC.suc(e.suc).corto)} salen: ${lista.map(PC.esc).join(', ')}.`, si: 'Ya se entregó' });
  if (!ok) return;
  Object.entries(rec).forEach(([k, c]) => PC.mover(e.suc, k, -c));
  e.estado = 'entregado';
  e.entregado = { fecha: PC.hoy(), hora: PC.ahora(), usuario: PC.usuario().id };
  PC.refrescar();
  PC.aviso('Evento entregado' + (saldo ? ' · falta cobrar ' + PC.q(saldo) : ''));
};

PC.cancelarEvento = async e => {
  const u = await PC.pedirPin({ titulo: 'Cancelar el evento', texto: 'Cancelar un evento necesita el PIN del administrador.', rol: 'dueno' });
  if (!u) return;
  const pagado = PC.pagadoEvento(e);
  PC.ventana({
    titulo: 'Cancelar · ' + e.cliente, ancho: 480,
    cuerpo: `<label class="campo"><span>Motivo</span><select class="entrada" id="cv-m"><option>El cliente ya no lo quiere</option><option>Cambió de fecha (se hace otro)</option><option>No se pudo atender</option><option>Otro</option></select></label>
      ${pagado ? `<div class="campo"><span>Ya dio ${PC.q(pagado)}</span>
        <label class="casilla"><input type="radio" name="cv-d" value="si" checked> Se le devuelve (sale de la caja de hoy)</label>
        <label class="casilla"><input type="radio" name="cv-d" value="no"> El anticipo se queda</label></div>` : ''}`,
    botones: [
      { texto: 'No cancelar', clase: 'btn-sec' },
      { texto: 'Cancelar el evento', clase: 'btn-peligro', accion: v => {
        const dev = pagado && PC.$('input[name=cv-d]:checked', v).value === 'si';
        e.estado = 'cancelado';
        e.cancelado = { fecha: PC.hoy(), hora: PC.ahora(), motivo: PC.$('#cv-m', v).value, devuelto: dev ? pagado : 0, autorizo: u.id };
        if (dev) PC.db.gastos.push({ id: PC.id('g'), suc: e.suc, fecha: PC.hoy(), hora: PC.ahora(), cat: 'Eventos', desc: 'Devolución de anticipo · ' + e.cliente, monto: pagado, pagoDe: 'caja', evento: e.id });
        PC.refrescar();
        PC.aviso('Evento cancelado' + (dev ? ' · se devolvieron ' + PC.q(pagado) : ''));
      } }
    ]
  });
};

PC.ticketCotizacion = e => {
  const total = PC.totalEvento(e);
  const pagado = PC.pagadoEvento(e);
  return `${PC.ticketCabeza(e.suc)}
    <div class="raya"></div>
    <div class="centro grande">COTIZACIÓN</div>
    <div class="centro">${PC.esc(e.tipo)}</div>
    <div class="raya"></div>
    <div class="l"><span>Para</span><span>${PC.esc(e.cliente)}</span></div>
    <div class="l"><span>Fecha</span><span>${PC.fechaCorta(e.fecha)} ${e.hora}</span></div>
    <div class="l"><span>Personas</span><span>${e.personas}</span></div>
    <div class="l"><span>Dónde</span><span>${PC.lugar(e.lugar).nombre}</span></div>
    ${e.dir ? `<div>${PC.esc(e.dir)}</div>` : ''}
    <div class="raya"></div>
    ${e.lineas.map(l => `<div class="l"><span>${PC.cantTexto(l)} ${PC.esc(l.nombre.toLowerCase())}</span><span>${PC.q(l.cant * l.precio)}</span></div>`).join('')}
    ${(e.otros || []).map(o => `<div class="l"><span>${PC.esc(o.nombre)}</span><span>${PC.q(o.monto)}</span></div>`).join('')}
    ${e.descuento ? `<div class="l"><span>Descuento</span><span>− ${PC.q(e.descuento)}</span></div>` : ''}
    <div class="raya"></div>
    <div class="l grande"><span>TOTAL</span><span>${PC.q(total)}</span></div>
    <div class="l"><span>Por persona</span><span>${PC.q(total / e.personas)}</span></div>
    ${pagado ? `<div class="l"><span>Pagado</span><span>${PC.q(pagado)}</span></div><div class="l"><span>Falta</span><span>${PC.q(PC.saldoEvento(e))}</span></div>` : `<div class="l"><span>Anticipo para apartar (50 %)</span><span>${PC.q(Math.ceil(total / 2))}</span></div>`}
    <div class="raya"></div>
    <div class="centro">Cotización válida por 15 días</div>
    <div class="centro">Precios de ejemplo, por confirmar</div>`;
};

PC.textoCotizacion = e => {
  const total = PC.totalEvento(e);
  const pagado = PC.pagadoEvento(e);
  return [
    `*Carnitas El Pico Chulo · ${PC.suc(e.suc).corto}*`,
    `Cotización para ${e.cliente}`,
    `${e.tipo} · ${PC.fechaLarga(e.fecha)}, ${e.hora}`,
    `${e.personas} personas · ${PC.lugar(e.lugar).nombre}${e.dir ? ' (' + e.dir + ')' : ''}`,
    '',
    ...e.lineas.map(l => `• ${PC.cantTexto(l)} ${l.nombre.toLowerCase()}: ${PC.q(l.cant * l.precio)}`),
    ...(e.otros || []).map(o => `• ${o.nombre}: ${PC.q(o.monto)}`),
    e.descuento ? `• Descuento: − ${PC.q(e.descuento)}` : '',
    '',
    `*Total: ${PC.q(total)}* (${PC.q(total / e.personas)} por persona)`,
    pagado ? `Pagado: ${PC.q(pagado)} · Falta: ${PC.q(PC.saldoEvento(e))}` : `Con ${PC.q(Math.ceil(total / 2))} de anticipo le apartamos la fecha.`,
    '¡Gracias por tomarnos en cuenta!'
  ].join('\n').replace(/\n{3,}/g, '\n\n');
};

PC.reciboEvento = (e, p) => {
  const total = PC.totalEvento(e);
  const hasta = PC.r2(e.pagos.slice(0, e.pagos.indexOf(p) + 1).reduce((a, x) => a + x.monto, 0));
  return `${PC.ticketCabeza(e.suc)}
    <div class="raya"></div>
    <div class="centro grande">RECIBO DE EVENTO</div>
    <div class="l"><span>No. R-${String(p.folio).padStart(4, '0')}</span><span>${PC.fechaCorta(p.fecha)} ${p.hora}</span></div>
    <div class="raya"></div>
    <div class="l"><span>Recibimos de</span><span>${PC.esc(e.cliente)}</span></div>
    <div class="l grande"><span>${PC.esc(p.tipo.toUpperCase())}</span><span>${PC.q(p.monto)}</span></div>
    <div class="l"><span>Pagó con</span><span>${((PC.FORMAS.find(f => f.id === p.forma) || {}).nombre || '').toLowerCase()}</span></div>
    ${p.boleta ? `<div class="l"><span>Boleta</span><span>${PC.esc(p.boleta)}</span></div>` : ''}
    <div class="raya"></div>
    <div>${PC.esc(e.tipo)} del ${PC.fechaLarga(e.fecha)}, ${e.hora}</div>
    <div>${e.personas} personas · ${PC.esc(PC.nombrePaquete(e))}</div>
    <div class="raya"></div>
    <div class="l"><span>Total del evento</span><span>${PC.q(total)}</span></div>
    <div class="l"><span>Pagado hasta hoy</span><span>${PC.q(hasta)}</span></div>
    <div class="l grande"><span>Falta</span><span>${PC.q(Math.max(0, total - hasta))}</span></div>
    <div class="firma">Recibió</div>
    <div class="centro" style="margin-top:10px">¡Gracias por su confianza!</div>`;
};

PC.verReciboEvento = (e, p) => PC.mostrarTicket('Recibo R-' + String(p.folio).padStart(4, '0'), PC.reciboEvento(e, p), e.tel ? [{
  texto: 'WhatsApp', icono: 'whatsapp', clase: 'btn-sec', titulo: 'Mandarle el recibo a ' + e.cliente, accion: () => {
    const total = PC.totalEvento(e);
    const hasta = PC.r2(e.pagos.slice(0, e.pagos.indexOf(p) + 1).reduce((a, x) => a + x.monto, 0));
    PC.whatsapp([`*Carnitas El Pico Chulo · ${PC.suc(e.suc).corto}*`, `Recibo R-${String(p.folio).padStart(4, '0')} · ${PC.fechaCorta(p.fecha)}`, '', `Recibimos de ${e.cliente}: *${PC.q(p.monto)}* (${p.tipo.toLowerCase()})`, `${e.tipo} del ${PC.fechaLarga(e.fecha)}, ${e.hora}`, `Total ${PC.q(total)} · pagado ${PC.q(hasta)} · falta ${PC.q(Math.max(0, total - hasta))}`, '', '¡Gracias por su confianza!'].join('\n'), e.tel);
    return false;
  }
}] : []);

PC.semillaEventos = db => {
  const hoy = PC.hoy();
  const d = n => PC.sumarDias(hoy, n);
  const crear = (suc, n, hora, tipo, cliente, tel, personas, paquete, lugar, dir, estado, pagos, extra) => {
    const por = { ...PC.paquete(paquete).por };
    if (lugar === 'llevamos') por.viaje = 1;
    const e = { id: PC.id('e'), suc, creado: d(Math.min(n, 0) - 12), usuario: 'caja', cliente, tel, tipo, fecha: d(n), hora, lugar, dir, personas, paquete, cambios: false, por, lineas: PC.lineasEvento(por, personas), otros: [], descuento: 0, nota: '', estado, pagos: [], ...(extra || {}) };
    const total = PC.totalEvento(e);
    let acum = 0;
    pagos.forEach(([dias, frac, forma, hora2]) => {
      const m = frac === 'resto' ? PC.r2(total - acum) : Math.ceil(total * frac);
      db.foliosEv[suc] = (db.foliosEv[suc] || 0) + 1;
      acum = PC.r2(acum + m);
      e.pagos.push({ id: PC.id('ep'), folio: db.foliosEv[suc], fecha: d(dias), hora: hora2 || '11:20', monto: m, forma, boleta: forma === 'efectivo' ? '' : String(4500000 + db.foliosEv[suc] * 137), usuario: 'caja', tipo: e.pagos.length ? (acum >= total ? 'Pago final' : 'Abono') : (acum >= total ? 'Pago completo' : 'Anticipo') });
    });
    if (estado === 'entregado') e.entregado = { fecha: d(n), hora: PC.pad(Math.min(21, Number(hora.slice(0, 2)) + 2)) + ':00', usuario: 'caja' };
    db.eventos.push(e);
    return e;
  };
  crear('centro', -15, '17:00', 'Cumpleaños', 'Andrea Solís', '55526611', 30, 'sencillo', 'local', '', 'cancelado', [], { cancelado: { fecha: d(-17), hora: '10:05', motivo: 'El cliente ya no lo quiere', devuelto: 0 } });
  crear('centro', -9, '12:30', 'Empresa', 'Banco Rural, agencia Reu', '55528800', 45, 'fiesta', 'llevamos', '5a. avenida 6-12, zona 1', 'entregado', [[-16, 0.5, 'transferencia'], [-9, 'resto', 'transferencia', '15:10']]);
  crear('centro', -4, '18:00', 'Cumpleaños', 'Javier López', '55521234', 25, 'fiesta', 'local', '', 'entregado', [[-10, 0.5, 'efectivo'], [-4, 'resto', 'efectivo', '20:15']]);
  crear('centro', 0, '18:00', 'Cumpleaños', 'Doña Lety Morales', '55520001', 40, 'fiesta', 'recogen', '', 'confirmado', [[-5, 0.5, 'efectivo']], { nota: 'Las salsas aparte, en bolsitas' });
  crear('centro', 1, '13:00', 'Empresa', 'Agroexportadora del Sur', '55524455', 60, 'completo', 'llevamos', 'Km 180, carretera a Champerico', 'confirmado', [[-8, 0.5, 'transferencia']]);
  crear('centro', 3, '19:00', 'Boda', 'Familia Ochoa', '55527070', 120, 'completo', 'llevamos', 'Salón Las Palmas, Calzada Las Palmas', 'confirmado', [[-20, 0.3, 'efectivo'], [-2, 0.2, 'transferencia']], { otros: [{ nombre: 'Renta de calentadores', monto: 150 }] });
  crear('centro', 6, '12:00', 'Bautizo', 'Mario Cifuentes', '55523030', 30, 'sencillo', 'local', '', 'cotizado', []);
  crear('centro', 12, '11:00', 'Pedido grande', 'Colegio San José', '55529191', 80, 'sencillo', 'recogen', '', 'cotizado', []);
  crear('centro', 20, '13:00', 'Primera comunión', 'Sra. Pérez', '55559090', 50, 'fiesta', 'local', '', 'confirmado', [[0, 0.5, 'efectivo', '09:40']]);
  crear('calzada', 2, '16:00', 'Cumpleaños', 'Lucía Ramírez', '55525151', 35, 'sencillo', 'recogen', '', 'confirmado', [[-6, 0.5, 'efectivo']]);
  crear('calzada', 9, '12:00', 'Empresa', 'Ferretería El Martillo', '55526262', 40, 'fiesta', 'llevamos', 'Calzada Las Palmas 12-40', 'cotizado', []);
  crear('terminal', 5, '13:30', 'Empresa', 'Transportes Galgos', '55527373', 50, 'fiesta', 'recogen', '', 'cotizado', []);
};
