PC.r2 = n => Math.round((Number(n) || 0) * 100) / 100;
PC.sumarDias = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return PC.fechaDe(d); };
PC.dow = f => new Date(f + 'T12:00:00').getDay();
PC.finDeMes = f => { const [y, m] = f.split('-').map(Number); return PC.fechaDe(new Date(y, m, 0)); };
PC.diasEntre = (a, b) => a > b ? 0 : Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000) + 1;
PC.minutos = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
PC.hm = m => PC.pad(Math.floor(m / 60)) + ':' + PC.pad(Math.round(m % 60));
PC.duracion = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + PC.pad(m % 60) + ' min' : ''); };
PC.diaCorto = f => { const [, m, d] = f.split('-').map(Number); return d + ' ' + PC.MESES[m - 1].slice(0, 3); };
PC.diaSemana = f => PC.DIAS[PC.dow(f)].slice(0, 3);
PC.iniciales = n => n.replace(/^(Doña|Don)\s+/i, '').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
PC.formaPago = id => PC.FORMAS_PAGO.find(f => f.id === id) || PC.FORMAS_PAGO[0];
PC.avatar = p => `<span class="avatar ${p.tipo}" aria-hidden="true">${PC.esc(PC.iniciales(p.nombre))}</span>`;

PC.periodo = (pago, fecha) => {
  const [y, m, d] = fecha.split('-').map(Number);
  const mes = PC.MESES[m - 1];
  if (pago === 'diario') return { desde: fecha, hasta: fecha, nombre: 'Día ' + PC.fechaLarga(fecha) };
  if (pago === 'semanal') {
    const desde = PC.sumarDias(fecha, -((PC.dow(fecha) + 6) % 7));
    const hasta = PC.sumarDias(desde, 6);
    return { desde, hasta, nombre: 'Semana del ' + PC.diaCorto(desde) + ' al ' + PC.diaCorto(hasta) };
  }
  if (pago === 'quincenal') {
    const primera = d <= 15;
    const desde = fecha.slice(0, 8) + (primera ? '01' : '16');
    const hasta = primera ? fecha.slice(0, 8) + '15' : PC.finDeMes(fecha);
    return { desde, hasta, nombre: (primera ? 'Primera' : 'Segunda') + ' quincena de ' + mes };
  }
  return { desde: fecha.slice(0, 8) + '01', hasta: PC.finDeMes(fecha), nombre: 'Mes de ' + mes + ' ' + y };
};
PC.periodoAnterior = (pago, per) => PC.periodo(pago, PC.sumarDias(per.desde, -1));

PC.salarioDiario = p => p.pago === 'diario' ? p.salario : p.pago === 'semanal' ? p.salario / 7 : p.pago === 'quincenal' ? p.salario / 15 : p.salario / 30;
PC.salarioMensual = p => p.pago === 'diario' ? p.salario * 26 : p.pago === 'semanal' ? p.salario * 30 / 7 : p.pago === 'quincenal' ? p.salario * 2 : p.salario;
PC.bonifPeriodo = (p, dias) => {
  const b = PC.LEY.bonificacion;
  return p.pago === 'diario' ? b / 26 * dias : p.pago === 'semanal' ? b * 7 / 30 : p.pago === 'quincenal' ? b / 2 : b;
};

PC.minTrabajados = a => a.sale ? Math.max(0, PC.minutos(a.sale) - PC.minutos(a.entra) - PC.LEY.almuerzo) : 0;
PC.minExtra = a => Math.max(0, PC.minTrabajados(a) - PC.LEY.jornada * 60);
PC.tardanza = (p, a) => Math.max(0, PC.minutos(a.entra) - PC.minutos(p.entra));
PC.marcaHoy = pid => PC.db.asistencia.find(a => a.persona === pid && a.fecha === PC.hoy());
PC.marcaDe = (pid, f) => PC.db.asistencia.find(a => a.persona === pid && a.fecha === f);
PC.pagoDe = (pid, desde) => PC.db.pagos.find(x => x.tipo === 'planilla' && x.persona === pid && x.desde === desde);
PC.cubrenEn = (suc, f) => PC.db.asistencia.filter(a => a.fecha === f && a.suc === suc).map(a => PC.persona(a.persona)).filter(p => p && p.suc !== suc);

PC.sueldosAbiertos = () => PC.esDueno() || PC.estado.sueldos === JSON.stringify(PC.sesion());
PC.pedirDueno = async titulo => {
  if (PC.sueldosAbiertos()) return true;
  const u = await PC.pedirPin({ titulo, texto: 'Esto necesita el PIN del administrador.', rol: 'dueno' });
  return !!u;
};

PC.estadoPersona = p => {
  const a = PC.marcaHoy(p.id);
  const ahora = PC.minutos(PC.ahora());
  if (a && !a.sale) return { clase: 'trabaja', orden: 0, et: `<span class="etiqueta et-verde">${PC.icono('reloj')}Trabajando · ${PC.duracion(ahora - PC.minutos(a.entra))}</span>` };
  if (a && a.sale) return { clase: 'salio', orden: 2, et: `<span class="etiqueta et-gris">Salió a las ${a.sale}</span>` };
  if (PC.dow(PC.hoy()) === p.descanso) return { clase: 'descansa', orden: 3, et: '<span class="etiqueta et-gris">Descansa hoy</span>' };
  if (ahora > PC.minutos(p.entra) + 15) return { clase: 'falta', orden: 1, et: '<span class="etiqueta et-rojo">No ha llegado</span>' };
  return { clase: 'espera', orden: 1, et: `<span class="etiqueta et-gris">Entra a las ${p.entra}</span>` };
};

PC.marcar = (p, donde) => {
  const hora = PC.ahora();
  const a = PC.marcaHoy(p.id);
  if (!a) {
    PC.db.asistencia.push({ id: PC.id('a'), persona: p.id, suc: donde, fecha: PC.hoy(), entra: hora, sale: null });
    const t = PC.minutos(hora) - PC.minutos(p.entra);
    PC.refrescar();
    PC.aviso('Entrada de ' + p.nombre + ' a las ' + hora + (t > 5 ? ' · llegó ' + PC.duracion(t) + ' tarde' : ''));
    return;
  }
  if (!a.sale) {
    a.sale = hora;
    PC.refrescar();
    const ex = PC.minExtra(a);
    PC.aviso('Salida de ' + p.nombre + ' a las ' + hora + ' · trabajó ' + PC.duracion(PC.minTrabajados(a)) + (ex >= 30 ? ', ' + PC.duracion(ex) + ' de extra' : ''));
    return;
  }
  PC.aviso(p.nombre + ' ya marcó su salida a las ' + a.sale, 'error');
};

PC.marcarConPin = async () => {
  const suc = PC.sucActual();
  const ayuda = 'Demo: ' + PC.personalDe(suc).map(p => p.nombre + ' ' + p.pin).join(' · ');
  const p = await PC.pedirPin({ titulo: 'Marcar entrada o salida', texto: 'Escriba su PIN de 4 números.', ayuda, validar: pin => PC.db.personal.find(x => x.pin === pin && x.activo !== false) || null });
  if (p) PC.marcar(p, suc);
};

PC.marcarPersona = async p => {
  const a = PC.marcaHoy(p.id);
  const ok = await PC.pedirPin({
    titulo: (a ? 'Salida' : 'Entrada') + ' · ' + p.nombre,
    texto: p.nombre + ', escriba su PIN.',
    ayuda: 'Demo: PIN de ' + p.nombre + ' ' + p.pin + ' · el administrador también puede (0000)',
    validar: pin => pin === p.pin || PC.USUARIOS.some(u => u.rol === 'dueno' && u.pin === pin) ? p : null
  });
  if (ok) PC.marcar(p, PC.sucActual());
};

PC.corregirMarca = async p => {
  if (!(await PC.pedirDueno('Corregir la hora de ' + p.nombre))) return;
  const a = PC.marcaHoy(p.id);
  const botones = [{ texto: 'Cancelar', clase: 'btn-sec' }];
  if (a) botones.unshift({ texto: 'Quitar la marca', icono: 'basura', clase: 'btn-sec', titulo: 'Borrar la entrada y salida de hoy', accion: async (v, cerrar) => {
    if (!(await PC.preguntar({ titulo: 'Quitar la marca', texto: 'Se borra la entrada y salida de hoy de ' + PC.esc(p.nombre) + '.', si: 'Quitar', peligro: true }))) return false;
    PC.db.asistencia = PC.db.asistencia.filter(x => x !== a);
    cerrar(); PC.refrescar(); PC.aviso('Marca de ' + p.nombre + ' quitada');
    return false;
  } });
  botones.push({ texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
    const e = PC.$('#cm-e', v).value;
    const s = PC.$('#cm-s', v).value;
    if (!e) { PC.aviso('Escriba la hora de entrada', 'error'); return false; }
    if (s && PC.minutos(s) <= PC.minutos(e)) { PC.aviso('La salida tiene que ser después de la entrada', 'error'); return false; }
    const m = a || { id: PC.id('a'), persona: p.id, suc: PC.sucActual(), fecha: PC.hoy() };
    Object.assign(m, { entra: e, sale: s || null, corrigio: PC.usuario().id, motivo: PC.$('#cm-m', v).value.trim() });
    if (!a) PC.db.asistencia.push(m);
    PC.refrescar(); PC.aviso('Hora de ' + p.nombre + ' corregida');
  } });
  PC.ventana({
    titulo: 'Corregir la hora de ' + p.nombre, ancho: 460,
    cuerpo: `<p class="nota-suave">Su horario es de ${p.entra} a ${p.sale}. Queda anotado quién corrigió.</p>
      <div class="fila-campos">
        <label class="campo"><span>Entró</span><input class="entrada" id="cm-e" type="time" value="${a ? a.entra : p.entra}"></label>
        <label class="campo"><span>Salió</span><input class="entrada" id="cm-s" type="time" value="${a && a.sale ? a.sale : ''}"></label>
      </div>
      <label class="campo"><span>Motivo</span><input class="entrada" id="cm-m" maxlength="60" placeholder="Ej.: se le olvidó marcar"></label>`,
    botones
  });
};

PC.vistas.personal = cont => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const dueno = PC.esDueno();
  const sub = dueno ? PC.estado.sub.personal || 'hoy' : 'propinas';
  const tabs = dueno ? [
    ['hoy', 'reloj', 'Hoy', 'Quién vino, a qué hora entró y a qué hora salió'],
    ['propinas', 'propina', 'Propinas', 'Repartir las propinas del día'],
    ['nomina', 'dinero', 'Nómina', 'Pagos por día, semana, quincena o mes'],
    ['adelantos', 'banco', 'Adelantos y préstamos', 'Lo que se le ha adelantado o prestado al personal'],
    ['equipo', 'equipo', 'Equipo', 'Datos de cada persona: sueldo, horario y PIN']
  ] : [];
  const cerrado = ['nomina', 'adelantos', 'equipo'];
  const abierto = PC.sueldosAbiertos();
  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Personal y propinas</h1><p>${PC.fechaLarga(PC.hoy())} · ${PC.esc(s.nombre)}</p></div>
      <div class="acciones"><button class="btn btn-pri" id="marcar" title="Cada quien marca su entrada o salida con su PIN">${PC.icono('entrar')}<span>Marcar entrada o salida</span></button></div>
    </div>
    ${tabs.length ? `<div class="subtabs">${tabs.map(([id, ic, n, t]) => `<button class="chip ${sub === id ? 'activo' : ''}" data-sub="${id}" title="${t}">${PC.icono(ic)}<span>${n}</span>${cerrado.includes(id) && !abierto ? PC.icono('candado', 'ico-mini') : ''}</button>`).join('')}</div>` : '<p class="lista-que">Repartir las propinas del día</p>'}
    <div id="sub"></div>`;
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => PC.irSub('personal', b.dataset.sub));
  PC.$('#marcar', cont).onclick = PC.marcarConPin;
  const caja = PC.$('#sub', cont);
  if (cerrado.includes(sub) && !abierto) return PC.subCerrado(caja);
  ({ hoy: PC.subHoy, propinas: PC.subPropinas, nomina: PC.subNomina, adelantos: PC.subAdelantos, equipo: PC.subEquipo })[sub](caja, suc);
};

PC.subCerrado = caja => {
  caja.innerHTML = `<div class="tarjeta"><div class="vacio cerrado">${PC.icono('candado')}<h3>Los sueldos solo los ve el administrador</h3><p>Nómina, adelantos y datos del equipo piden el PIN del administrador. La caja sí puede marcar entradas, pagar el día y repartir propinas.</p><button class="btn btn-pri" id="abrir-sueldos" title="Escribir el PIN del administrador para ver los sueldos">${PC.icono('candado')}<span>Abrir con el PIN del administrador</span></button></div></div>`;
  PC.$('#abrir-sueldos', caja).onclick = async () => {
    const u = await PC.pedirPin({ titulo: 'Ver los sueldos', texto: 'Escriba el PIN del administrador.', rol: 'dueno' });
    if (!u) return;
    PC.estado.sueldos = JSON.stringify(PC.sesion());
    PC.pintarVista();
  };
};

PC.subHoy = (caja, suc) => {
  const hoy = PC.hoy();
  const gente = [...PC.personalDe(suc), ...PC.cubrenEn(suc, hoy)];
  const est = gente.map(p => ({ p, e: PC.estadoPersona(p), a: PC.marcaHoy(p.id) })).sort((x, y) => x.e.orden - y.e.orden || x.p.entra.localeCompare(y.p.entra));
  const trabajando = est.filter(x => x.e.clase === 'trabaja').length;
  const tarde = est.filter(x => x.a && PC.tardanza(x.p, x.a) > 5);
  const faltan = est.filter(x => x.e.clase === 'falta');
  const vinieron = est.filter(x => x.a).length;
  const diarios = est.filter(x => x.p.pago === 'diario' && x.a && x.p.suc === suc);
  const porPagar = diarios.filter(x => !PC.pagoDe(x.p.id, hoy)).reduce((a, x) => a + PC.calcularPago(x.p, PC.periodo('diario', hoy)).neto, 0);
  const ahora = PC.minutos(PC.ahora());

  const fila1 = ({ p, e, a }) => {
    const t = a ? PC.tardanza(p, a) : 0;
    const ex = a ? (a.sale ? PC.minExtra(a) : Math.max(0, ahora - PC.minutos(a.entra) - PC.LEY.almuerzo - PC.LEY.jornada * 60)) : 0;
    const pagado = p.pago === 'diario' ? PC.pagoDe(p.id, hoy) : null;
    const aviso = ex >= 30 ? `<span class="etiqueta et-naranja">${PC.icono('reloj')}${PC.duracion(ex)} extra</span>` : t > 5 ? `<span class="etiqueta et-amarillo">${PC.icono('alerta')}Tarde ${PC.duracion(t)}</span>` : '';
    const horas = a
      ? `<b>${a.entra} → ${a.sale || 'ahora'}</b><small>${PC.duracion(a.sale ? PC.minTrabajados(a) : Math.max(0, ahora - PC.minutos(a.entra)))} trabajadas</small>`
      : e.clase === 'descansa' ? '<b>Descansa</b><small>Hoy no le toca</small>' : `<b>Entra ${p.entra}</b><small>${e.clase === 'falta' ? 'Tarde ' + PC.duracion(ahora - PC.minutos(p.entra)) : 'Todavía no'}</small>`;
    const boton = !a && e.clase !== 'descansa' ? `<button class="btn btn-sec btn-chico" data-marca="${p.id}" title="${PC.esc(p.nombre)} marca su entrada con su PIN">${PC.icono('entrar')}<span>Marcar entrada</span></button>`
      : a && !a.sale ? `<button class="btn btn-sec btn-chico" data-marca="${p.id}" title="${PC.esc(p.nombre)} marca su salida con su PIN">${PC.icono('salir')}<span>Marcar salida</span></button>` : '';
    const pago = p.pago === 'diario' && a && p.suc === suc ? (pagado ? `<button class="btn btn-sec btn-chico" data-verpago="${pagado.id}" title="Ver el recibo del día">${PC.icono('ojo')}<span>Día pagado</span></button>` : `<button class="btn btn-cafe btn-chico" data-dia="${p.id}" title="Pagarle el día a ${PC.esc(p.nombre)}">${PC.icono('dinero')}<span>Pagar el día</span></button>`) : '';
    return `<li class="ps-fila k-${e.clase}">
      <span class="ps-av">${PC.avatar(p)}</span>
      <span class="ps-quien"><b>${PC.esc(p.nombre)}</b><small>${PC.esc(p.puesto)} · ${p.entra}–${p.sale}${p.suc !== suc ? ' · de ' + PC.esc(PC.suc(p.suc).corto) : ''}</small></span>
      <span class="ps-horas">${horas}</span>
      <span class="ps-aviso">${aviso}</span>
      <span class="ps-acc">${boton}${pago}</span>
      <button class="btn-icono ps-lapiz" data-corregir="${p.id}" title="Corregir la hora de ${PC.esc(p.nombre)} (administrador)" aria-label="Corregir la hora de ${PC.esc(p.nombre)}">${PC.icono('lapiz')}</button>
    </li>`;
  };
  const GRUPOS = [['trabaja', 'Trabajando', 'reloj'], ['falta', 'No ha llegado', 'alerta'], ['espera', 'Por entrar', 'entrar'], ['salio', 'Ya salió', 'salir'], ['descansa', 'Descansa hoy', 'usuario']];
  const grupos = GRUPOS.map(([k, n, ic]) => {
    const de = est.filter(x => x.e.clase === k);
    return de.length ? `<section class="ps-grupo k-${k}"><h3>${PC.icono(ic)}<span>${n}</span><span class="cp-n">${de.length}</span></h3><ul class="ps-lista">${de.map(fila1).join('')}</ul></section>` : '';
  }).join('');

  const lunes = PC.periodo('semanal', hoy).desde;
  const semana = Array.from({ length: 7 }, (_, k) => PC.sumarDias(lunes, k));
  const fila = p => {
    let min = 0; let ext = 0;
    const celdas = semana.map(f => {
      const a = PC.marcaDe(p.id, f);
      if (a) { min += PC.minTrabajados(a); ext += PC.minExtra(a); }
      const txt = f > hoy ? '' : a ? `${a.entra}${a.sale ? '–' + a.sale : ''}${PC.tardanza(p, a) > 5 ? ' <span class="punto amarillo" title="Llegó tarde"></span>' : ''}` : PC.dow(f) === p.descanso ? '<span class="tenue">Descanso</span>' : f < p.ingreso ? '' : f === hoy ? '<span class="tenue">—</span>' : '<span class="falto">Faltó</span>';
      return `<td data-l="${PC.diaSemana(f)} ${Number(f.slice(8))}" class="${f === hoy ? 'hoy' : ''}">${txt}</td>`;
    }).join('');
    return `<tr><td><b>${PC.esc(p.nombre)}</b></td>${celdas}<td class="der" data-l="Horas">${PC.duracion(min)}</td><td class="der" data-l="Extra">${ext >= 30 ? PC.duracion(ext) : '—'}</td></tr>`;
  };

  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('reloj')}Trabajando ahora</small><strong>${trabajando} de ${gente.length}</strong><span>${vinieron} ${vinieron === 1 ? 'vino' : 'vinieron'} hoy</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('alerta')}Llegaron tarde</small><strong>${tarde.length}</strong><span>${tarde.map(x => PC.esc(x.p.nombre)).join(', ') || 'Todos a tiempo'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('usuario')}No han llegado</small><strong>${faltan.length}</strong><span>${faltan.map(x => PC.esc(x.p.nombre)).join(', ') || 'Nadie falta'}</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('dinero')}Por pagar hoy</small><strong>${PC.q(porPagar)}</strong><span>${diarios.length ? 'A quienes cobran por día' : 'Nadie cobra por día hoy'}</span></div>
    </div>
    <div class="ps-grupos">${grupos}</div>
    <section class="seccion">
      <div class="tarjeta">
        <div class="tarjeta-cab"><h3>Esta semana</h3><span class="nota-suave">${PC.diaCorto(semana[0])} al ${PC.diaCorto(semana[6])} · horas sin contar 1 h de almuerzo</span></div>
        <div class="tarjeta-cuerpo"><table class="tabla responsiva semana-tabla">
          <thead><tr><th>Persona</th>${semana.map(f => `<th class="${f === hoy ? 'hoy' : ''}">${PC.diaSemana(f)} ${Number(f.slice(8))}</th>`).join('')}<th class="der">Horas</th><th class="der">Extra</th></tr></thead>
          <tbody>${PC.personalDe(suc).map(fila).join('')}</tbody>
        </table></div>
      </div>
    </section>`;

  PC.$$('[data-marca]', caja).forEach(b => b.onclick = () => PC.marcarPersona(PC.persona(b.dataset.marca)));
  PC.$$('[data-corregir]', caja).forEach(b => b.onclick = () => PC.corregirMarca(PC.persona(b.dataset.corregir)));
  PC.$$('[data-dia]', caja).forEach(b => b.onclick = () => PC.ventanaPago(PC.persona(b.dataset.dia), PC.periodo('diario', hoy)));
  PC.$$('[data-verpago]', caja).forEach(b => b.onclick = () => PC.verPago(b.dataset.verpago));
};

PC.calcularReparto = (total, ids, modo, pct) => {
  const t = PC.r2(total);
  if (!ids.length || t <= 0) return ids.map(id => ({ id, monto: 0 }));
  let filas;
  if (modo === 'iguales') filas = ids.map(id => ({ id, monto: t / ids.length }));
  else {
    const grupos = {};
    ids.forEach(id => { const k = (PC.persona(id) || {}).tipo || 'mesero'; (grupos[k] = grupos[k] || []).push(id); });
    const suma = Object.keys(grupos).reduce((a, k) => a + (Number(pct[k]) || 0), 0);
    filas = ids.map(id => { const k = (PC.persona(id) || {}).tipo || 'mesero'; return { id, monto: suma ? t * (Number(pct[k]) || 0) / suma / grupos[k].length : t / ids.length }; });
  }
  filas.forEach(f => f.monto = Math.floor(f.monto * 100) / 100);
  const resto = PC.r2(t - filas.reduce((a, f) => a + f.monto, 0));
  const mayor = filas.reduce((a, f) => f.monto > a.monto ? f : a, filas[0]);
  mayor.monto = PC.r2(mayor.monto + resto);
  return filas;
};

PC.reciboReparto = rp => `${PC.ticketCabeza(rp.suc)}
  <div class="raya"></div>
  <div class="centro grande">REPARTO DE PROPINAS</div>
  <div class="centro">${PC.fechaCorta(rp.fecha)} · ${rp.hora}</div>
  <div class="centro">${rp.modo === 'iguales' ? 'Partes iguales' : 'Por puesto: ' + PC.TIPOS_PUESTO.map(t => t.nombre.toLowerCase() + ' ' + (rp.pct[t.id] || 0) + ' %').join(', ')}</div>
  <div class="raya"></div>
  ${rp.filas.map(f => { const p = PC.persona(f.id); return `<div class="l"><span>${PC.esc(p ? p.nombre : '')}</span><span>${PC.q(f.monto)}</span></div><div class="firma-corta">Firma</div>`; }).join('')}
  <div class="raya"></div>
  <div class="l grande"><span>TOTAL</span><span>${PC.q(rp.total)}</span></div>
  <div class="centro">Sale del efectivo de la caja</div>`;

PC.subPropinas = (caja, suc) => {
  const hoy = PC.hoy();
  const r = PC.resumenDia(suc, hoy);
  const aj = PC.db.ajustes.propinas;
  const gente = [...PC.personalDe(suc), ...PC.cubrenEn(suc, hoy)];
  if (!PC.estado.reparto || PC.estado.reparto.suc !== suc || PC.estado.reparto.fecha !== hoy) {
    PC.estado.reparto = { suc, fecha: hoy, ids: r.reparto ? r.reparto.filas.map(f => f.id) : gente.filter(p => PC.marcaHoy(p.id)).map(p => p.id) };
  }
  const st = PC.estado.reparto;
  const filas = PC.calcularReparto(r.propinas, st.ids, aj.modo, aj.pct);
  const monto = id => (filas.find(f => f.id === id) || { monto: 0 }).monto;
  const sumaPct = PC.TIPOS_PUESTO.reduce((a, t) => a + (Number(aj.pct[t.id]) || 0), 0);
  const cambio = r.reparto && Math.abs(r.reparto.total - r.propinas) > 0.004;
  const propPor = Object.entries(r.propinaPor).sort((a, b) => b[1] - a[1]);
  const abierto = PC.sueldosAbiertos();

  const dias = Array.from({ length: 7 }, (_, k) => PC.diasAtras(6 - k));
  const reps = dias.map(f => PC.db.repartos.find(x => x.suc === suc && x.fecha === f));
  const ids = [...new Set([...PC.personalDe(suc).map(p => p.id), ...reps.flatMap(x => x ? x.filas.map(f => f.id) : [])])];
  const deDia = (rp, id) => rp ? ((rp.filas.find(f => f.id === id) || {}).monto || 0) : 0;

  caja.innerHTML = `
    <div class="cierre-grid">
      <div class="pila">
        <div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('propina')}Propinas de hoy</span>${r.reparto && !cambio ? `<span class="etiqueta et-verde">${PC.icono('check')}Entregadas a las ${r.reparto.hora}</span>` : ''}</div><div class="tarjeta-cuerpo">
          <div class="cuenta-lineas">
            ${PC.FORMAS.map(f => `<div class="l"><span>${PC.icono(f.icono)} ${f.nombre}</span><span>${PC.q(r.propinaForma[f.id] || 0)}</span></div>`).join('')}
            <div class="l total"><span>Total para repartir</span><span>${PC.q(r.propinas)}</span></div>
          </div>
          <p class="nota-suave" style="margin-top:10px">${propPor.length ? 'Las juntaron: ' + propPor.map(([id, q]) => PC.esc((PC.persona(id) || { nombre: 'Sin asignar' }).nombre) + ' ' + PC.q(q)).join(' · ') + '. ' : ''}Las de tarjeta y transferencia también se entregan en efectivo, por eso salen de la caja.</p>
        </div></div>
        <div class="tarjeta"><div class="tarjeta-cab"><h3>Cómo se reparten</h3>${abierto ? '' : `<span class="etiqueta et-gris">${PC.icono('candado')}Lo cambia el administrador</span>`}</div><div class="tarjeta-cuerpo" style="display:grid;gap:14px">
          <div class="destinos modos" role="group" aria-label="Forma de repartir">
            <button class="${aj.modo === 'iguales' ? 'activo' : ''}" data-modo="iguales" title="Todos los que entran reciben lo mismo">${PC.icono('dividir')}<span>Partes iguales</span></button>
            <button class="${aj.modo === 'puesto' ? 'activo' : ''}" data-modo="puesto" title="Cada puesto tiene su porcentaje">${PC.icono('grafica')}<span>Por puesto</span></button>
          </div>
          ${aj.modo === 'puesto' ? `<div class="fila-campos">${PC.TIPOS_PUESTO.map(t => `<label class="campo"><span>${t.nombre} (%)</span><input class="entrada" type="number" inputmode="numeric" min="0" max="100" step="5" data-pct="${t.id}" value="${aj.pct[t.id] || 0}" ${abierto ? '' : 'disabled'}></label>`).join('')}</div>
            ${sumaPct !== 100 ? `<div class="diferencia mal">${PC.icono('alerta')}<span>Los porcentajes suman ${sumaPct} %. Deben sumar 100 %.</span></div>` : ''}
            <p class="nota-suave">Si de un puesto no vino nadie, su parte se reparte entre los demás puestos. Dentro de cada puesto se divide igual.</p>` : '<p class="nota-suave">Todos los que marque abajo reciben lo mismo, sin importar el puesto.</p>'}
        </div></div>
      </div>
      <div class="pila">
        <div class="tarjeta"><div class="tarjeta-cab"><h3>Quiénes entran al reparto</h3><div class="acciones"><label class="casilla"><input type="checkbox" id="rp-todas" ${st.ids.length === gente.length ? 'checked' : ''}> Marcar todas</label></div></div><div class="tarjeta-cuerpo">
          <div class="reparto-lista">${gente.map(p => {
            const a = PC.marcaHoy(p.id);
            return `<label class="reparto-fila ${st.ids.includes(p.id) ? '' : 'fuera'}">
              <input type="checkbox" data-rp="${p.id}" ${st.ids.includes(p.id) ? 'checked' : ''} aria-label="${PC.esc(p.nombre)} entra al reparto">
              ${PC.avatar(p)}
              <span class="nom"><b>${PC.esc(p.nombre)}</b><small>${PC.esc(p.puesto)} · ${a ? 'vino hoy' : 'no ha marcado hoy'}</small></span>
              <b class="mono">${st.ids.includes(p.id) ? PC.q(monto(p.id)) : '—'}</b>
            </label>`;
          }).join('')}</div>
          <div class="cuenta-lineas" style="margin-top:6px"><div class="l total"><span>Se entregan</span><span>${PC.q(filas.reduce((a, f) => a + f.monto, 0))}</span></div></div>
        </div></div>
        ${cambio ? `<div class="diferencia neutro">${PC.icono('alerta')}<span>Se repartieron ${PC.q(r.reparto.total)} a las ${r.reparto.hora} y ahora hay ${PC.q(r.propinas)}. Vuelva a repartir para entregar la diferencia.</span></div>` : ''}
        <div class="botones-par">
          ${r.reparto ? `<button class="btn btn-sec btn-grande" id="rp-ver" title="Ver el recibo del reparto para firmar">${PC.icono('ojo')}<span>Ver recibo</span></button>` : ''}
          <button class="btn btn-pri btn-grande" id="rp-entregar" ${r.propinas > 0 && st.ids.length ? '' : 'disabled'} title="Guardar el reparto: sale del efectivo de la caja">${PC.icono('propina')}<span>${r.reparto ? 'Volver a repartir' : 'Entregar propinas'}</span></button>
        </div>
      </div>
    </div>
    <section class="seccion">
      <div class="tarjeta">
        <div class="tarjeta-cab"><h3>Lo que recibió cada quien, últimos 7 días</h3></div>
        <div class="tarjeta-cuerpo"><table class="tabla responsiva">
          <thead><tr><th>Persona</th>${dias.map(f => `<th class="der ${f === hoy ? 'hoy' : ''}">${PC.diaSemana(f)} ${Number(f.slice(8))}</th>`).join('')}<th class="der">Total</th></tr></thead>
          <tbody>${ids.map(id => {
            const p = PC.persona(id);
            const tot = reps.reduce((a, rp) => a + deDia(rp, id), 0);
            return `<tr><td><b>${PC.esc(p ? p.nombre : '')}</b></td>${reps.map((rp, k) => `<td class="der ${dias[k] === hoy ? 'hoy' : ''}" data-l="${PC.diaSemana(dias[k])} ${Number(dias[k].slice(8))}">${deDia(rp, id) ? PC.q(deDia(rp, id)) : '<span class="tenue">—</span>'}</td>`).join('')}<td class="der"><b>${PC.q(tot)}</b></td></tr>`;
          }).join('')}</tbody>
          <tfoot><tr><td>Total del día</td>${reps.map(rp => `<td class="der">${rp ? PC.q(rp.total) : '—'}</td>`).join('')}<td class="der">${PC.q(reps.reduce((a, rp) => a + (rp ? rp.total : 0), 0))}</td></tr></tfoot>
        </table></div>
      </div>
    </section>`;

  const repintar = () => PC.subPropinas(caja, suc);
  PC.$$('[data-rp]', caja).forEach(c => c.onchange = () => {
    st.ids = c.checked ? [...st.ids, c.dataset.rp] : st.ids.filter(x => x !== c.dataset.rp);
    repintar();
  });
  PC.$('#rp-todas', caja).onchange = e => { st.ids = e.target.checked ? gente.map(p => p.id) : []; repintar(); };
  PC.$$('[data-modo]', caja).forEach(b => b.onclick = async () => {
    if (b.dataset.modo === aj.modo) return;
    if (!(await PC.pedirDueno('Cambiar cómo se reparten'))) return;
    aj.modo = b.dataset.modo; PC.guardar(); PC.pintarVista();
    PC.aviso(aj.modo === 'iguales' ? 'Ahora se reparte en partes iguales' : 'Ahora se reparte por puesto');
  });
  PC.$$('[data-pct]', caja).forEach(i => i.onchange = () => {
    aj.pct[i.dataset.pct] = Math.max(0, Math.min(100, Math.round(Number(i.value) || 0)));
    PC.guardar(); repintar();
  });
  const ver = PC.$('#rp-ver', caja);
  if (ver) ver.onclick = () => PC.mostrarTicket('Reparto de propinas', PC.reciboReparto(r.reparto));
  PC.$('#rp-entregar', caja).onclick = async () => {
    if (aj.modo === 'puesto' && sumaPct !== 100) { PC.aviso('Los porcentajes deben sumar 100 %', 'error'); return; }
    const total = PC.r2(r.propinas);
    if (!(await PC.preguntar({ titulo: r.reparto ? 'Volver a repartir' : 'Entregar propinas', texto: `Se entregan <b>${PC.q(total)}</b> a ${st.ids.length} ${st.ids.length === 1 ? 'persona' : 'personas'}. Sale del efectivo de la caja y se descuenta en el cierre del día.`, si: 'Entregar' }))) return;
    const rp = { id: PC.id('r'), suc, fecha: hoy, hora: PC.ahora(), modo: aj.modo, pct: { ...aj.pct }, total, filas: PC.calcularReparto(total, st.ids, aj.modo, aj.pct), usuario: PC.usuario().id };
    PC.db.repartos = PC.db.repartos.filter(x => !(x.suc === suc && x.fecha === hoy));
    PC.db.repartos.push(rp);
    PC.refrescar();
    PC.aviso('Propinas entregadas · ' + PC.q(total));
    PC.mostrarTicket('Reparto de propinas', PC.reciboReparto(rp));
  };
};

PC.subEquipo = (caja, suc) => {
  const todas = PC.esDueno() && PC.estado.equipoTodas;
  const lista = PC.db.personal.filter(p => (todas || p.suc === suc));
  const activos = lista.filter(p => p.activo !== false);
  const bajas = lista.filter(p => p.activo === false);
  const tarjeta = p => {
    const f = PC.formaPago(p.pago);
    return `<div class="tarjeta persona equipo ${p.activo === false ? 'baja' : ''}">
      <div class="persona-cab">${PC.avatar(p)}<div><h3>${PC.esc(p.nombre)}</h3><p>${PC.esc(p.puesto)}${todas ? ' · ' + PC.esc(PC.suc(p.suc).corto) : ''}</p></div><span class="barra-espacio"></span><button class="btn-icono" data-ed="${p.id}" title="Cambiar los datos de ${PC.esc(p.nombre)}" aria-label="Editar a ${PC.esc(p.nombre)}">${PC.icono('lapiz')}</button></div>
      <div class="datos-persona">
        <div><small>Pago</small><b>${PC.q(p.salario)} ${f.por}</b></div>
        <div><small>IGSS</small><b>${p.igss ? 'Inscrito' : 'No inscrito'}</b></div>
        <div><small>Horario</small><b>${p.entra} a ${p.sale}</b></div>
        <div><small>Descansa</small><b>${PC.DIAS[p.descanso].charAt(0).toUpperCase() + PC.DIAS[p.descanso].slice(1)}</b></div>
        <div><small>Entró a trabajar</small><b>${PC.fechaCorta(p.ingreso)}</b></div>
        <div><small>PIN para marcar</small><b class="mono">${p.pin}</b></div>
      </div>
      ${p.activo === false ? `<span class="etiqueta et-rojo">De baja desde ${PC.fechaCorta(p.baja)}</span>` : ''}
    </div>`;
  };
  caja.innerHTML = `
    <div class="tarjeta-cab sin-pad">
      ${PC.esDueno() ? `<div class="chips"><button class="chip ${todas ? '' : 'activo'}" data-todas="0" title="Ver solo esta sucursal">Esta sucursal</button><button class="chip ${todas ? 'activo' : ''}" data-todas="1" title="Ver el personal de todas las sucursales">Todas las sucursales</button></div>` : ''}
      <div class="acciones"><button class="btn btn-pri" id="nueva-persona" title="Agregar a alguien nuevo">${PC.icono('mas')}<span>Agregar persona</span></button></div>
    </div>
    <div class="gente-grid">${activos.map(tarjeta).join('')}</div>
    ${bajas.length ? `<section class="seccion"><h3 class="grupo-tit">Dados de baja</h3><div class="gente-grid">${bajas.map(tarjeta).join('')}</div></section>` : ''}
    <p class="nota-suave" style="margin-top:16px">En la demo los PIN se ven para poder probar. En el sistema real solo el administrador los ve.</p>`;
  PC.$$('[data-todas]', caja).forEach(b => b.onclick = () => { PC.estado.equipoTodas = b.dataset.todas === '1'; PC.pintarVista(); });
  PC.$$('[data-ed]', caja).forEach(b => b.onclick = () => PC.formPersona(PC.persona(b.dataset.ed)));
  PC.$('#nueva-persona', caja).onclick = () => PC.formPersona();
};

PC.formPersona = persona => {
  const suc = PC.sucActual();
  const p = persona || { nombre: '', puesto: '', tipo: 'mesero', suc, pin: '', tel: '', pago: 'semanal', salario: '', igss: false, descanso: 1, entra: '09:00', sale: '18:00', ingreso: PC.hoy() };
  const botones = [{ texto: 'Cancelar', clase: 'btn-sec' }];
  if (persona && persona.activo !== false) botones.unshift({ texto: 'Dar de baja', icono: 'basura', clase: 'btn-sec', titulo: 'Ya no trabaja aquí: deja de salir en las listas, su historial se queda', accion: async (v, cerrar) => {
    if (!(await PC.preguntar({ titulo: 'Dar de baja a ' + PC.esc(persona.nombre), texto: 'Deja de salir en asistencia, propinas y nómina. Sus pagos y marcas de antes se quedan guardados.', si: 'Dar de baja', peligro: true }))) return false;
    persona.activo = false; persona.baja = PC.hoy();
    cerrar(); PC.refrescar(); PC.aviso(persona.nombre + ' dado de baja');
    return false;
  } });
  if (persona && persona.activo === false) botones.unshift({ texto: 'Volver a dar de alta', icono: 'repetir', clase: 'btn-sec', accion: () => { persona.activo = true; delete persona.baja; PC.refrescar(); PC.aviso(persona.nombre + ' de alta otra vez'); } });
  botones.push({ texto: persona ? 'Guardar cambios' : 'Agregar', icono: 'check', clase: 'btn-pri', accion: v => {
    const val = id => PC.$(id, v).value.trim();
    const nombre = val('#fp-nombre');
    const pin = val('#fp-pin');
    const salario = parseFloat(val('#fp-sal')) || 0;
    if (!nombre) { PC.aviso('Escriba el nombre', 'error'); return false; }
    if (!/^\d{4}$/.test(pin)) { PC.aviso('El PIN debe tener 4 números', 'error'); return false; }
    if (PC.USUARIOS.some(u => u.pin === pin) || PC.db.personal.some(x => x.pin === pin && x !== persona)) { PC.aviso('Ese PIN ya lo usa otra persona', 'error'); return false; }
    if (!(salario > 0)) { PC.aviso('Escriba cuánto se le paga', 'error'); return false; }
    const n = persona || { id: PC.id('p') };
    Object.assign(n, {
      nombre, puesto: val('#fp-puesto') || 'Sin puesto', tipo: val('#fp-tipo'), suc: val('#fp-suc') || suc, pin, tel: val('#fp-tel').replace(/\D/g, ''),
      permisos: PC.esDueno() ? PC.$$('#fp-perm input:checked:not(:disabled)', v).map(x => x.value) : (persona ? persona.permisos || [] : []),
      pago: val('#fp-pago'), salario, igss: PC.$('#fp-igss', v).checked, descanso: Number(val('#fp-desc')), entra: val('#fp-entra') || '09:00', sale: val('#fp-sale') || '18:00', ingreso: val('#fp-ing') || PC.hoy()
    });
    if (!persona) PC.db.personal.push(n);
    PC.refrescar(); PC.aviso(persona ? 'Datos de ' + nombre + ' guardados' : nombre + ' agregado al equipo');
  } });
  const { v } = PC.ventana({
    titulo: persona ? 'Datos de ' + persona.nombre : 'Agregar persona', ancho: 620,
    cuerpo: `<div class="fila-campos">
        <label class="campo"><span>Nombre</span><input class="entrada" id="fp-nombre" maxlength="40" value="${PC.esc(p.nombre)}"></label>
        <label class="campo"><span>Puesto</span><input class="entrada" id="fp-puesto" maxlength="40" value="${PC.esc(p.puesto)}" placeholder="Ej.: Mesero"></label>
      </div>
      <div class="fila-campos">
        <label class="campo"><span>Trabaja en</span><select class="entrada" id="fp-tipo">${PC.TIPOS_PUESTO.map(t => `<option value="${t.id}" ${p.tipo === t.id ? 'selected' : ''}>${t.nombre}</option>`).join('')}</select></label>
        ${PC.esDueno() ? `<label class="campo"><span>Sucursal</span><select class="entrada" id="fp-suc">${PC.SUCURSALES.map(x => `<option value="${x.id}" ${p.suc === x.id ? 'selected' : ''}>${PC.esc(x.nombre)}</option>`).join('')}</select></label>` : `<input type="hidden" id="fp-suc" value="${p.suc}">`}
      </div>
      <div class="fila-campos">
        <label class="campo"><span>Se le paga</span><select class="entrada" id="fp-pago">${PC.FORMAS_PAGO.map(f => `<option value="${f.id}" ${p.pago === f.id ? 'selected' : ''}>${f.nombre}</option>`).join('')}</select></label>
        <label class="campo"><span id="fp-sal-et">Sueldo ${PC.formaPago(p.pago).por} (Q)</span><input class="entrada" id="fp-sal" type="number" inputmode="decimal" min="0" step="10" value="${p.salario}"></label>
      </div>
      <label class="casilla"><input type="checkbox" id="fp-igss" ${p.igss ? 'checked' : ''}> Está inscrito en el IGSS</label>
      <div class="fila-campos">
        <label class="campo"><span>Entra</span><input class="entrada" id="fp-entra" type="time" value="${p.entra}"></label>
        <label class="campo"><span>Sale</span><input class="entrada" id="fp-sale" type="time" value="${p.sale}"></label>
        <label class="campo"><span>Descansa</span><select class="entrada" id="fp-desc">${PC.DIAS.map((d, k) => `<option value="${k}" ${p.descanso === k ? 'selected' : ''}>${d.charAt(0).toUpperCase() + d.slice(1)}</option>`).join('')}</select></label>
      </div>
      <div class="fila-campos">
        <label class="campo"><span>Fecha en que entró a trabajar</span><input class="entrada" id="fp-ing" type="date" value="${p.ingreso}"></label>
        <label class="campo"><span>Teléfono (WhatsApp)</span><input class="entrada" id="fp-tel" inputmode="tel" maxlength="12" value="${PC.esc(p.tel)}"></label>
        <label class="campo"><span>PIN</span><input class="entrada mono" id="fp-pin" inputmode="numeric" maxlength="4" value="${PC.esc(p.pin)}" placeholder="4 números"></label>
      </div>
      ${PC.esDueno() ? `<div class="campo"><span>Puede entrar a</span><div id="fp-perm">${PC.permisosHTML(p.tipo, p.permisos)}</div></div>` : ''}`,
    botones
  });
  const perm = PC.$('#fp-perm', v);
  if (perm) PC.$('#fp-tipo', v).onchange = e => { const sel = PC.$$('input:checked:not(:disabled)', perm).map(x => x.value); perm.innerHTML = PC.permisosHTML(e.target.value, sel); };
  PC.$('#fp-pago', v).onchange = e => { PC.$('#fp-sal-et', v).textContent = 'Sueldo ' + PC.formaPago(e.target.value).por + ' (Q)'; };
};
