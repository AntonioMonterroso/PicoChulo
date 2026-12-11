PC.diasEsperados = (p, desde, hasta) => {
  const res = [];
  for (let f = desde; f <= hasta && f <= PC.hoy(); f = PC.sumarDias(f, 1)) {
    if (f < p.ingreso || PC.dow(f) === p.descanso) continue;
    res.push(f);
  }
  return res;
};

PC.calcularPago = (p, per, fechaPago, cambios) => {
  const c = cambios || {};
  const hoy = PC.hoy();
  const asist = PC.db.asistencia.filter(a => a.persona === p.id && a.fecha >= per.desde && a.fecha <= per.hasta);
  const vino = new Set(asist.map(a => a.fecha));
  const esperados = PC.diasEsperados(p, per.desde, per.hasta).filter(f => f < hoy || vino.has(f));
  const faltas = esperados.filter(f => !vino.has(f)).length;
  const dias = asist.length;
  const sd = PC.salarioDiario(p);
  const sueldo = PC.r2(p.pago === 'diario' ? dias * p.salario : Math.max(0, p.salario - faltas * sd));
  const minExtra = asist.reduce((a, x) => a + PC.minExtra(x), 0);
  const horasExtra = c.horasExtra != null ? Math.max(0, Number(c.horasExtra) || 0) : Math.floor(minExtra / 30) / 2;
  const valorHora = sd / PC.LEY.jornada * PC.LEY.extra;
  const extra = PC.r2(horasExtra * valorHora);
  const bonif = PC.r2(dias || p.pago !== 'diario' ? PC.bonifPeriodo(p, dias) : 0);
  const devengado = PC.r2(sueldo + extra + bonif);
  const igss = PC.r2(p.igss ? (sueldo + extra) * PC.LEY.igss : 0);
  const patronal = PC.r2(p.igss ? (sueldo + extra) * PC.LEY.patronal : 0);
  const otro = PC.r2(Math.max(0, Number(c.otro) || 0));
  let libre = devengado - igss - otro;
  const desc = [];
  PC.db.adelantos.filter(a => a.persona === p.id && a.saldo > 0.004 && a.fecha <= (fechaPago || hoy)).sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach(a => {
    const quiere = a.tipo === 'prestamo' ? Math.min(a.cuota, a.saldo) : a.saldo;
    const m = PC.r2(Math.max(0, Math.min(quiere, libre)));
    if (m > 0) { desc.push({ id: a.id, tipo: a.tipo, fecha: a.fecha, monto: m, queda: PC.r2(a.saldo - m) }); libre -= m; }
  });
  const descuentos = PC.r2(igss + otro + desc.reduce((a, d) => a + d.monto, 0));
  return { dias, faltas, esperados: esperados.length, sueldo, horasExtra, valorHora: PC.r2(valorHora), extra, bonif, devengado, igss, patronal, otro, otroMotivo: c.otroMotivo || '', desc, descuentos, neto: PC.r2(Math.max(0, devengado - descuentos)) };
};

PC.registrarPago = (pago, p, concepto) => {
  if (pago.neto > 0) {
    const g = { id: PC.id('g'), suc: pago.suc, fecha: pago.fecha, hora: pago.hora, cat: 'Sueldos', desc: concepto, monto: pago.neto, pagoDe: pago.pagoDe, pago: pago.id };
    PC.db.gastos.push(g);
    pago.gasto = g.id;
  }
  PC.db.pagos.push(pago);
  return pago;
};

PC.pagarPlanilla = (p, per, calc, pagoDe, hora, fecha, usuario) => {
  const pago = { id: PC.id('n'), tipo: 'planilla', persona: p.id, suc: p.suc, desde: per.desde, hasta: per.hasta, periodo: per.nombre, fecha: fecha || PC.hoy(), hora: hora || PC.ahora(), calc, neto: calc.neto, pagoDe, usuario: usuario || PC.usuario().id };
  calc.desc.forEach(d => { const a = PC.db.adelantos.find(x => x.id === d.id); if (a) a.saldo = PC.r2(a.saldo - d.monto); });
  return PC.registrarPago(pago, p, p.pago === 'diario' ? 'Día de ' + p.nombre : 'Sueldo de ' + p.nombre + ' · ' + per.nombre);
};

PC.anularPago = pago => {
  (pago.calc.desc || []).forEach(d => { const a = PC.db.adelantos.find(x => x.id === d.id); if (a) a.saldo = PC.r2(a.saldo + d.monto); });
  PC.db.gastos = PC.db.gastos.filter(g => g.id !== pago.gasto);
  PC.db.pagos = PC.db.pagos.filter(x => x !== pago);
};

PC.lineasPago = (c, p) => {
  const fp = PC.formaPago(p.pago);
  const l = (clase, a, sub, b) => `<div class="l ${clase}"><span>${a}${sub ? `<span class="sub">${sub}</span>` : ''}</span><span>${b}</span></div>`;
  const dias = p.pago === 'diario' ? `${c.dias} ${c.dias === 1 ? 'día' : 'días'} a ${PC.q(p.salario)}` : `${PC.q(p.salario)} ${fp.por} · vino ${c.dias} de ${c.esperados} días${c.faltas ? ', faltó ' + c.faltas + ' (se descuenta ' + PC.q(c.faltas * PC.salarioDiario(p)) + ')' : ''}`;
  return `<div class="cuenta-lineas">
    ${l('mas', 'Sueldo', dias, PC.q(c.sueldo))}
    ${c.extra ? l('mas', 'Horas extra', `${PC.num(c.horasExtra)} h a ${PC.q(c.valorHora)} (tiempo y medio)`, PC.q(c.extra)) : ''}
    ${c.bonif ? l('mas', 'Bonificación incentivo', 'Q 250 al mes por ley', PC.q(c.bonif)) : ''}
    ${l('fuerte', 'Total ganado', '', PC.q(c.devengado))}
    ${c.igss ? l('menos', 'IGSS', '4.83 % del sueldo y las horas extra', '− ' + PC.q(c.igss)) : ''}
    ${c.desc.map(d => l('menos', d.tipo === 'prestamo' ? 'Cuota del préstamo' : 'Adelanto', `del ${PC.fechaCorta(d.fecha)}${d.queda > 0 ? ' · queda debiendo ' + PC.q(d.queda) : ' · queda pagado'}`, '− ' + PC.q(d.monto))).join('')}
    ${c.otro ? l('menos', 'Otro descuento', PC.esc(c.otroMotivo), '− ' + PC.q(c.otro)) : ''}
    ${l('total', 'Recibe', '', PC.q(c.neto))}
  </div>${c.patronal ? `<p class="nota-suave">Aparte, el dueño paga al IGSS la cuota patronal de ${PC.q(c.patronal)} (12.67 %).</p>` : ''}`;
};

PC.ventanaPago = (p, per) => {
  const base = PC.calcularPago(p, per);
  let calc = base;
  const { v } = PC.ventana({
    titulo: 'Pagar a ' + p.nombre, ancho: 580,
    cuerpo: `<div class="pago-cab">${PC.avatar(p)}<div><b>${PC.esc(p.nombre)}</b><small>${PC.esc(p.puesto)} · pago ${PC.formaPago(p.pago).nombre.toLowerCase()}</small><small>${PC.esc(per.nombre)}</small></div></div>
      ${per.hasta > PC.hoy() ? `<div class="diferencia neutro">${PC.icono('calendario')}<span>Este periodo termina el ${PC.fechaLarga(per.hasta)}. Si le paga hoy, se le paga completo.</span></div>` : ''}
      <div class="fila-campos">
        <label class="campo"><span>Horas extra</span><input class="entrada" id="vp-hx" type="number" inputmode="decimal" min="0" step="0.5" value="${base.horasExtra}"></label>
        <label class="campo"><span>Otro descuento (Q)</span><input class="entrada" id="vp-otro" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0.00"></label>
        <label class="campo"><span>Motivo</span><input class="entrada" id="vp-mot" maxlength="50" placeholder="Ej.: plato quebrado"></label>
      </div>
      <div id="vp-lineas"></div>
      <label class="campo"><span>¿De dónde sale el dinero?</span><select class="entrada" id="vp-de"><option value="caja" ${['diario', 'semanal'].includes(p.pago) ? 'selected' : ''}>De la caja (baja el efectivo del cierre de hoy)</option><option value="dueno" ${['diario', 'semanal'].includes(p.pago) ? '' : 'selected'}>Lo paga el dueño o por banco</option></select></label>
      <label class="casilla"><input type="checkbox" id="vp-rec" checked> Ver el recibo para imprimir y firmar</label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Pagar', icono: 'dinero', clase: 'btn-pri', accion: v => {
        if (!(calc.neto > 0) && !calc.desc.length) { PC.aviso('No hay nada que pagar en este periodo', 'error'); return false; }
        const pago = PC.pagarPlanilla(p, per, calc, PC.$('#vp-de', v).value);
        const ver = PC.$('#vp-rec', v).checked;
        PC.refrescar();
        PC.aviso('Pagado a ' + p.nombre + ' · ' + PC.q(pago.neto));
        if (ver) setTimeout(() => PC.verPago(pago.id), 220);
      } }
    ]
  });
  const pintar = () => {
    calc = PC.calcularPago(p, per, null, { horasExtra: PC.$('#vp-hx', v).value, otro: PC.$('#vp-otro', v).value, otroMotivo: PC.$('#vp-mot', v).value.trim() });
    PC.$('#vp-lineas', v).innerHTML = PC.lineasPago(calc, p);
    PC.$('.ventana-pie .btn-pri span', v).textContent = 'Pagar ' + PC.q(calc.neto);
  };
  ['#vp-hx', '#vp-otro', '#vp-mot'].forEach(id => PC.$(id, v).oninput = pintar);
  pintar();
};

PC.reciboPago = pago => {
  const p = PC.persona(pago.persona);
  const c = pago.calc;
  const l = (a, b) => `<div class="l"><span>${a}</span><span>${b}</span></div>`;
  const cuerpo = pago.tipo === 'aguinaldo'
    ? `${l('Días del periodo', c.dias)}${l('Sueldo del mes', PC.q(c.mensual))}`
    : `${l('Sueldo (' + c.dias + (c.dias === 1 ? ' día' : ' días') + ')', PC.q(c.sueldo))}
      ${c.extra ? l('Horas extra (' + PC.num(c.horasExtra) + ' h)', PC.q(c.extra)) : ''}
      ${c.bonif ? l('Bonificación incentivo', PC.q(c.bonif)) : ''}
      ${l('Total ganado', PC.q(c.devengado))}
      ${c.igss ? l('IGSS 4.83 %', '− ' + PC.q(c.igss)) : ''}
      ${c.desc.map(d => l(d.tipo === 'prestamo' ? 'Cuota de préstamo' : 'Adelanto', '− ' + PC.q(d.monto))).join('')}
      ${c.otro ? l(PC.esc(c.otroMotivo || 'Otro descuento'), '− ' + PC.q(c.otro)) : ''}`;
  return `${PC.ticketCabeza(pago.suc)}
    <div class="raya"></div>
    <div class="centro grande">${pago.tipo === 'aguinaldo' ? 'PAGO DE AGUINALDO' : 'RECIBO DE PAGO'}</div>
    <div class="centro">${PC.fechaCorta(pago.fecha)} · ${pago.hora}</div>
    <div class="raya"></div>
    ${l('Nombre', PC.esc(p.nombre))}
    ${l('Puesto', PC.esc(p.puesto))}
    <div>${PC.esc(pago.periodo)}</div>
    <div class="raya"></div>
    ${cuerpo}
    <div class="raya"></div>
    <div class="l grande"><span>RECIBE</span><span>${PC.q(pago.neto)}</span></div>
    <div>${pago.pagoDe === 'caja' ? 'Pagado de la caja' : 'Pagado por el dueño'}</div>
    <div class="firma">Recibí conforme<br>${PC.esc(p.nombre)}</div>`;
};

PC.verPago = id => {
  const pago = PC.db.pagos.find(x => x.id === id);
  if (!pago) return;
  const p = PC.persona(pago.persona);
  const extra = [];
  if (p && p.tel) extra.push({ texto: 'WhatsApp', icono: 'whatsapp', clase: 'btn-sec', titulo: 'Mandarle el recibo a ' + p.nombre, accion: () => {
    const c = pago.calc;
    PC.whatsapp([`*El Pico Chulo · ${PC.suc(pago.suc).corto}*`, `${pago.tipo === 'aguinaldo' ? 'Pago de aguinaldo' : 'Recibo de pago'} de ${p.nombre}`, pago.periodo, '', pago.tipo === 'aguinaldo' ? '' : `Ganado: ${PC.q(c.devengado)}`, pago.tipo === 'aguinaldo' ? '' : `Descuentos: ${PC.q(c.descuentos)}`, `*Recibe: ${PC.q(pago.neto)}*`, `Pagado el ${PC.fechaCorta(pago.fecha)} a las ${pago.hora}`].filter(x => x !== '').join('\n'), p.tel);
    return false;
  } });
  extra.push({ texto: 'Anular pago', icono: 'x', clase: 'btn-sec', titulo: 'Deshacer este pago (pide PIN del dueño)', accion: async (v, cerrar) => {
    const u = await PC.pedirPin({ titulo: 'Anular el pago de ' + p.nombre, texto: 'Anular un pago necesita el PIN del dueño.', rol: 'dueno' });
    if (!u) return false;
    PC.anularPago(pago);
    cerrar(); PC.refrescar(); PC.aviso('Pago de ' + p.nombre + ' anulado');
    return false;
  } });
  PC.mostrarTicket(pago.tipo === 'aguinaldo' ? 'Aguinaldo de ' + p.nombre : 'Recibo de ' + p.nombre, PC.reciboPago(pago), extra);
};

PC.aguinaldo = (p, hoy) => {
  const [y, m] = hoy.split('-').map(Number);
  const anio = m === 12 ? y : y - 1;
  const ini = (anio - 1) + '-12-01';
  const desde = p.ingreso > ini ? p.ingreso : ini;
  const hasta = anio + '-11-30';
  const dias = Math.min(365, PC.diasEntre(desde, hasta));
  const mensual = PC.r2(PC.salarioMensual(p));
  return { anio, desde, hasta, dias, mensual, monto: PC.r2(mensual * dias / 365) };
};

PC.bono14 = (p, hoy) => {
  const [y, m] = hoy.split('-').map(Number);
  const ini = (m >= 7 ? y : y - 1) + '-07-01';
  const desde = p.ingreso > ini ? p.ingreso : ini;
  const dias = PC.diasEntre(desde, hoy);
  return { desde, dias, monto: PC.r2(PC.salarioMensual(p) * dias / 365) };
};

PC.filasPlanilla = suc => {
  const hoy = PC.hoy();
  const inicio = PC.diasAtras(13);
  const filas = [];
  PC.personalDe(suc).forEach(p => {
    const per = PC.periodo(p.pago, hoy);
    const ant = PC.periodoAnterior(p.pago, per);
    [ant, per].forEach(x => {
      const pago = PC.pagoDe(p.id, x.desde);
      if (x === ant && (pago || x.hasta < inicio || x.hasta < p.ingreso)) return;
      const calc = pago ? pago.calc : PC.calcularPago(p, x);
      if (!pago && x === ant && !calc.dias) return;
      const estado = pago ? 'pagado' : x.hasta < hoy ? 'atrasado' : x.hasta === hoy ? 'hoy' : 'despues';
      filas.push({ key: p.id + '|' + x.desde, p, per: x, pago, calc, estado, neto: pago ? pago.neto : calc.neto });
    });
  });
  const orden = { atrasado: 0, hoy: 1, despues: 2, pagado: 3 };
  return filas.sort((a, b) => orden[a.estado] - orden[b.estado] || a.per.hasta.localeCompare(b.per.hasta) || a.p.nombre.localeCompare(b.p.nombre));
};

PC.subNomina = (caja, suc) => {
  const hoy = PC.hoy();
  const mes = hoy.slice(0, 7);
  const filas = PC.filasPlanilla(suc);
  const marc = PC.estado.marcados = (PC.estado.marcados || []).filter(k => filas.some(f => f.key === k && !f.pago && f.neto > 0));
  const gente = PC.personalDe(suc);
  const tocaHoy = filas.filter(f => !f.pago && f.per.hasta <= hoy).reduce((a, f) => a + f.neto, 0);
  const pagosMes = PC.db.pagos.filter(x => x.suc === suc && x.fecha.slice(0, 7) === mes);
  const pagadoMes = pagosMes.reduce((a, x) => a + x.neto, 0);
  const conIgss = gente.filter(p => p.igss);
  const igssPat = conIgss.reduce((a, p) => a + PC.salarioMensual(p) * PC.LEY.patronal, 0);
  const igssLab = conIgss.reduce((a, p) => a + PC.salarioMensual(p) * PC.LEY.igss, 0);
  const reserva = gente.reduce((a, p) => a + PC.salarioMensual(p) * 2 / 12, 0);
  const historial = PC.db.pagos.filter(x => x.suc === suc && x.fecha >= PC.diasAtras(30)).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
  const esDic = ['12', '01'].includes(hoy.slice(5, 7));
  const et = f => ({
    pagado: `<span class="etiqueta et-verde">${PC.icono('check')}Pagado ${PC.diaCorto(f.pago ? f.pago.fecha : hoy)}</span>`,
    atrasado: `<span class="etiqueta et-rojo">Atrasado</span>`,
    hoy: `<span class="etiqueta et-naranja">Toca hoy</span>`,
    despues: `<span class="etiqueta et-gris">Toca el ${PC.diaSemana(f.per.hasta)} ${PC.diaCorto(f.per.hasta)}</span>`
  })[f.estado];

  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('dinero')}Toca pagar hoy</small><strong data-c="${tocaHoy}">${PC.q(0)}</strong><span>${filas.filter(f => !f.pago && f.per.hasta <= hoy).length} pagos pendientes</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('calendario')}Pagado este mes</small><strong data-c="${pagadoMes}">${PC.q(0)}</strong><span>${pagosMes.length} pagos</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('banco')}IGSS del mes</small><strong>${PC.q(igssPat + igssLab)}</strong><span>${PC.q(igssPat)} del dueño · ${PC.q(igssLab)} se descuenta</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('regalo')}Guardar al mes</small><strong>${PC.q(reserva)}</strong><span>Para aguinaldo y bono 14</span></div>
    </div>
    <div class="tarjeta">
      <div class="tarjeta-cab"><span class="cinta">${PC.icono('lista')}Planilla</span>
        <div class="acciones">
          <label class="casilla"><input type="checkbox" id="nm-todas" ${marc.length && marc.length === filas.filter(f => !f.pago && f.neto > 0).length ? 'checked' : ''}> Marcar todas</label>
          <button class="btn btn-cafe btn-chico" id="nm-pagar" ${marc.length ? '' : 'disabled'} title="Pagar a todas las personas marcadas">${PC.icono('dinero')}<span>Pagar las marcadas${marc.length ? ' (' + marc.length + ')' : ''}</span></button>
        </div>
      </div>
      <div class="tarjeta-cuerpo"><table class="tabla responsiva filas-movil planilla">
        <thead><tr><th class="chk"></th><th>Persona</th><th>Periodo</th><th class="der">Días</th><th class="der">Ganado</th><th class="der">Descuentos</th><th class="der">Recibe</th><th>Estado</th><th class="acc"></th></tr></thead>
        <tbody>${filas.map(f => `<tr class="${f.pago ? 'hecho' : ''}">
          <td class="chk">${!f.pago && f.neto > 0 ? `<input type="checkbox" data-mk="${f.key}" ${marc.includes(f.key) ? 'checked' : ''} aria-label="Marcar a ${PC.esc(f.p.nombre)}">` : ''}</td>
          <td><div class="quien">${PC.avatar(f.p)}<span><b>${PC.esc(f.p.nombre)}</b><small>${PC.esc(f.p.puesto)} · ${PC.formaPago(f.p.pago).nombre.toLowerCase()}${f.p.igss ? ' · IGSS' : ''}</small></span></div></td>
          <td data-l="Periodo">${PC.esc(f.per.nombre)}</td>
          <td class="der" data-l="Días">${f.calc.dias}${f.p.pago !== 'diario' ? ' de ' + f.calc.esperados : ''}${f.calc.faltas ? ` <span class="etiqueta et-rojo">${f.calc.faltas} ${f.calc.faltas === 1 ? 'falta' : 'faltas'}</span>` : ''}</td>
          <td class="der" data-l="Ganado">${PC.q(f.calc.devengado)}${f.calc.extra ? `<small class="bajo">${PC.num(f.calc.horasExtra)} h extra</small>` : ''}</td>
          <td class="der" data-l="Descuentos">${f.calc.descuentos ? '− ' + PC.q(f.calc.descuentos) : '—'}</td>
          <td class="der" data-l="Recibe"><b>${PC.q(f.neto)}</b></td>
          <td data-l="Estado">${et(f)}</td>
          <td class="acc">${f.pago ? `<button class="btn-icono" data-verpago="${f.pago.id}" title="Ver el recibo" aria-label="Ver el recibo de ${PC.esc(f.p.nombre)}">${PC.icono('ojo')}</button>` : f.neto > 0 ? `<button class="btn btn-cafe btn-chico" data-pagar="${f.key}" title="Ver el detalle y pagar">${PC.icono('dinero')}<span>Pagar</span></button>` : '<span class="tenue">Sin días</span>'}</td>
        </tr>`).join('')}</tbody>
      </table>
      <p class="nota-suave" style="margin-top:12px">Sueldo menos faltas, más horas extra a tiempo y medio y la bonificación incentivo de Q 250 al mes. El IGSS (4.83 %) solo a quien está inscrito. Adelantos y cuotas de préstamo se descuentan solos.</p></div>
    </div>
    <section class="seccion">
      <div class="tarjeta">
        <div class="tarjeta-cab"><span class="cinta">${PC.icono('regalo')}Aguinaldo y bono 14</span><span class="nota-suave">${esDic ? 'El aguinaldo se paga completo a más tardar el 15 de diciembre, o la mitad ahora y la mitad en enero.' : 'El aguinaldo se paga en diciembre y el bono 14 en julio. Aquí se ve lo que se va juntando.'}</span></div>
        <div class="tarjeta-cuerpo"><table class="tabla responsiva filas-movil">
          <thead><tr><th>Persona</th><th>Entró</th><th class="der">Aguinaldo</th><th class="der">Bono 14 juntado</th><th>Estado</th><th class="acc"></th></tr></thead>
          <tbody>${gente.map(p => {
            const ag = PC.aguinaldo(p, hoy);
            const b = PC.bono14(p, hoy);
            const pg = PC.db.pagos.find(x => x.tipo === 'aguinaldo' && x.persona === p.id && x.anio === ag.anio);
            return `<tr>
              <td><b>${PC.esc(p.nombre)}</b></td>
              <td data-l="Entró">${PC.fechaCorta(p.ingreso)}</td>
              <td class="der" data-l="Aguinaldo ${ag.anio}">${PC.q(ag.monto)}<small class="bajo">${ag.dias} de 365 días</small></td>
              <td class="der" data-l="Bono 14">${PC.q(b.monto)}<small class="bajo">desde ${PC.diaCorto(b.desde)}</small></td>
              <td data-l="Estado">${pg ? `<span class="etiqueta et-verde">${PC.icono('check')}Pagado ${PC.diaCorto(pg.fecha)}</span>` : esDic ? '<span class="etiqueta et-naranja">Por pagar</span>' : '<span class="etiqueta et-gris">Se va juntando</span>'}</td>
              <td class="acc">${pg ? `<button class="btn-icono" data-verpago="${pg.id}" title="Ver el recibo del aguinaldo" aria-label="Ver recibo">${PC.icono('ojo')}</button>` : esDic && ag.monto > 0 ? `<button class="btn btn-sec btn-chico" data-agui="${p.id}" title="Pagar el aguinaldo de ${PC.esc(p.nombre)}">${PC.icono('regalo')}<span>Pagar</span></button>` : ''}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
    </section>
    <section class="seccion">
      <div class="tarjeta">
        <div class="tarjeta-cab"><h3>Pagos hechos, últimos 30 días (${historial.length})</h3><div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="nm-buscar" placeholder="Buscar persona o periodo" aria-label="Buscar pago"></label></div></div>
        <div class="tarjeta-cuerpo">${historial.length ? `<table class="tabla responsiva filas-movil">
          <thead><tr><th>Fecha</th><th>Persona</th><th>Concepto</th><th>Pagó</th><th class="der">Recibió</th><th class="acc"></th></tr></thead>
          <tbody>${historial.map(x => { const p = PC.persona(x.persona); return `<tr data-buscar="${PC.esc((p.nombre + ' ' + x.periodo).toLowerCase())}">
            <td><b>${PC.diaCorto(x.fecha)}</b> <small class="tenue">${x.hora}</small></td>
            <td data-l="Persona">${PC.esc(p.nombre)}</td>
            <td data-l="Concepto">${PC.esc(x.periodo)}</td>
            <td data-l="Pagó"><span class="etiqueta ${x.pagoDe === 'caja' ? 'et-naranja' : 'et-gris'}">${x.pagoDe === 'caja' ? 'De la caja' : 'El dueño'}</span></td>
            <td class="der" data-l="Recibió"><b>${PC.q(x.neto)}</b></td>
            <td class="acc"><button class="btn-icono" data-verpago="${x.id}" title="Ver el recibo" aria-label="Ver recibo">${PC.icono('ojo')}</button></td>
          </tr>`; }).join('')}</tbody>
        </table>` : `<div class="vacio">${PC.icono('dinero')}<div>Todavía no hay pagos</div></div>`}</div>
      </div>
    </section>`;

  PC.$$('[data-c]', caja).forEach(el => PC.contar(el, Number(el.dataset.c)));
  const fila = k => filas.find(f => f.key === k);
  PC.$$('[data-mk]', caja).forEach(c => c.onchange = () => {
    PC.estado.marcados = c.checked ? [...marc, c.dataset.mk] : marc.filter(x => x !== c.dataset.mk);
    PC.subNomina(caja, suc);
  });
  PC.$('#nm-todas', caja).onchange = e => { PC.estado.marcados = e.target.checked ? filas.filter(f => !f.pago && f.neto > 0).map(f => f.key) : []; PC.subNomina(caja, suc); };
  PC.$$('[data-pagar]', caja).forEach(b => b.onclick = () => { const f = fila(b.dataset.pagar); PC.ventanaPago(f.p, f.per); });
  PC.$$('[data-verpago]', caja).forEach(b => b.onclick = () => PC.verPago(b.dataset.verpago));
  PC.$$('[data-agui]', caja).forEach(b => b.onclick = () => PC.pagarAguinaldo(PC.persona(b.dataset.agui)));
  PC.$('#nm-pagar', caja).onclick = () => PC.pagarMarcados(marc.map(fila).filter(Boolean));
  const bus = PC.$('#nm-buscar', caja);
  if (bus) bus.oninput = e => {
    const t = e.target.value.trim().toLowerCase();
    PC.$$('tr[data-buscar]', caja).forEach(tr => tr.classList.toggle('oculto', !!t && !tr.dataset.buscar.includes(t)));
  };
};

PC.pagarMarcados = lista => {
  if (!lista.length) return;
  const total = lista.reduce((a, f) => a + f.neto, 0);
  PC.ventana({
    titulo: 'Pagar a ' + lista.length + (lista.length === 1 ? ' persona' : ' personas'), ancho: 520,
    cuerpo: `<div class="cuenta-lineas">${lista.map(f => `<div class="l"><span>${PC.esc(f.p.nombre)}<span class="sub">${PC.esc(f.per.nombre)}</span></span><span>${PC.q(f.neto)}</span></div>`).join('')}<div class="l total"><span>Total</span><span>${PC.q(total)}</span></div></div>
      <p class="nota-suave">Cada pago lleva sus horas extra, IGSS y adelantos calculados. Para cambiar uno, páguelo con su propio botón.</p>
      <label class="campo"><span>¿De dónde sale el dinero?</span><select class="entrada" id="pm-de"><option value="caja">De la caja (baja el efectivo del cierre de hoy)</option><option value="dueno" selected>Lo paga el dueño o por banco</option></select></label>
      <label class="casilla"><input type="checkbox" id="pm-rec" checked> Ver los recibos para imprimir y firmar</label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Pagar ' + PC.q(total), icono: 'dinero', clase: 'btn-pri', accion: v => {
        const de = PC.$('#pm-de', v).value;
        const pagos = lista.map(f => PC.pagarPlanilla(f.p, f.per, PC.calcularPago(f.p, f.per), de));
        PC.estado.marcados = [];
        const ver = PC.$('#pm-rec', v).checked;
        PC.refrescar();
        PC.aviso(pagos.length + ' pagos hechos · ' + PC.q(pagos.reduce((a, x) => a + x.neto, 0)));
        if (ver) setTimeout(() => PC.mostrarTicket('Recibos de pago', pagos.map(PC.reciboPago).join('<div class="corte"></div>')), 220);
      } }
    ]
  });
};

PC.pagarAguinaldo = p => {
  const ag = PC.aguinaldo(p, PC.hoy());
  PC.ventana({
    titulo: 'Aguinaldo de ' + p.nombre, ancho: 500,
    cuerpo: `<div class="cuenta-lineas">
        <div class="l"><span>Periodo<span class="sub">${PC.fechaCorta(ag.desde)} al ${PC.fechaCorta(ag.hasta)}</span></span><span>${ag.dias} días</span></div>
        <div class="l"><span>Sueldo de un mes</span><span>${PC.q(ag.mensual)}</span></div>
        <div class="l total"><span>Aguinaldo</span><span>${PC.q(ag.monto)}</span></div>
      </div>
      <p class="nota-suave">Un sueldo completo por año trabajado, o la parte que le toca si tiene menos de un año. No lleva descuento de IGSS.</p>
      <label class="campo"><span>¿De dónde sale el dinero?</span><select class="entrada" id="ag-de"><option value="dueno">Lo paga el dueño o por banco</option><option value="caja">De la caja</option></select></label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Pagar ' + PC.q(ag.monto), icono: 'regalo', clase: 'btn-pri', accion: v => {
        const pago = PC.registrarPago({ id: PC.id('n'), tipo: 'aguinaldo', anio: ag.anio, persona: p.id, suc: p.suc, periodo: 'Aguinaldo ' + ag.anio, fecha: PC.hoy(), hora: PC.ahora(), calc: { dias: ag.dias, mensual: ag.mensual, desc: [], descuentos: 0 }, neto: ag.monto, pagoDe: PC.$('#ag-de', v).value, usuario: PC.usuario().id }, p, 'Aguinaldo de ' + p.nombre);
        PC.refrescar(); PC.aviso('Aguinaldo pagado a ' + p.nombre);
        setTimeout(() => PC.verPago(pago.id), 220);
      } }
    ]
  });
};

PC.reciboAdelanto = a => {
  const p = PC.persona(a.persona);
  return `${PC.ticketCabeza(a.suc)}
    <div class="raya"></div>
    <div class="centro grande">${a.tipo === 'prestamo' ? 'VALE DE PRÉSTAMO' : 'VALE DE ADELANTO'}</div>
    <div class="centro">${PC.fechaCorta(a.fecha)} · ${a.hora}</div>
    <div class="raya"></div>
    <div class="l"><span>Nombre</span><span>${PC.esc(p.nombre)}</span></div>
    <div class="l grande"><span>MONTO</span><span>${PC.q(a.monto)}</span></div>
    <div>${a.tipo === 'prestamo' ? `Se descuenta ${PC.q(a.cuota)} en cada pago, ${a.cuotas} pagos.` : 'Se descuenta completo en el próximo pago.'}</div>
    ${a.nota ? `<div>${PC.esc(a.nota)}</div>` : ''}
    <div>${a.pagoDe === 'caja' ? 'Salió de la caja' : 'Lo dio el dueño'}</div>
    <div class="raya"></div>
    <div class="l"><span>Ya descontado</span><span>${PC.q(a.monto - a.saldo)}</span></div>
    <div class="l"><span>Debe</span><span>${PC.q(a.saldo)}</span></div>
    <div class="firma">Recibí y autorizo el descuento<br>${PC.esc(p.nombre)}</div>`;
};

PC.verAdelanto = id => {
  const a = PC.db.adelantos.find(x => x.id === id);
  if (!a) return;
  const extra = [];
  if (Math.abs(a.saldo - a.monto) < 0.005) extra.push({ texto: 'Anular', icono: 'x', clase: 'btn-sec', titulo: 'Borrar este vale (pide PIN del dueño)', accion: async (v, cerrar) => {
    const u = await PC.pedirPin({ titulo: 'Anular el vale', texto: 'Anular necesita el PIN del dueño.', rol: 'dueno' });
    if (!u) return false;
    PC.db.adelantos = PC.db.adelantos.filter(x => x !== a);
    PC.db.gastos = PC.db.gastos.filter(g => g.id !== a.gasto);
    cerrar(); PC.refrescar(); PC.aviso('Vale anulado');
    return false;
  } });
  PC.mostrarTicket(a.tipo === 'prestamo' ? 'Vale de préstamo' : 'Vale de adelanto', PC.reciboAdelanto(a), extra);
};

PC.formAdelanto = () => {
  const suc = PC.sucActual();
  const gente = PC.personalDe(suc);
  let tipo = 'adelanto';
  const { v } = PC.ventana({
    titulo: 'Dar adelanto o préstamo', ancho: 540,
    cuerpo: `<div class="destinos modos" role="group" aria-label="Tipo">
        <button class="activo" data-tipo="adelanto" title="Se descuenta completo en el próximo pago">${PC.icono('dinero')}<span>Adelanto</span></button>
        <button data-tipo="prestamo" title="Se descuenta en cuotas">${PC.icono('banco')}<span>Préstamo</span></button>
      </div>
      <label class="campo"><span>¿A quién?</span><select class="entrada" id="fa-p">${gente.map(p => `<option value="${p.id}">${PC.esc(p.nombre)} · ${PC.formaPago(p.pago).nombre.toLowerCase()}</option>`).join('')}</select></label>
      <div class="fila-campos">
        <label class="campo"><span>Monto (Q)</span><input class="entrada" id="fa-m" type="number" inputmode="decimal" min="0" step="10"></label>
        <label class="campo oculto" id="fa-c-campo"><span>¿En cuántos pagos?</span><select class="entrada" id="fa-c">${[2, 3, 4, 5, 6, 8, 10, 12].map(n => `<option value="${n}" ${n === 4 ? 'selected' : ''}>${n} pagos</option>`).join('')}</select></label>
      </div>
      <div id="fa-info"></div>
      <label class="campo"><span>Nota</span><input class="entrada" id="fa-n" maxlength="60" placeholder="Ej.: para el pasaje"></label>
      <label class="campo"><span>¿De dónde sale el dinero?</span><select class="entrada" id="fa-de"><option value="caja">De la caja (baja el efectivo del cierre de hoy)</option><option value="dueno">Lo da el dueño</option></select></label>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Dar y ver el vale', icono: 'check', clase: 'btn-pri', accion: v => {
        const monto = PC.r2(parseFloat(PC.$('#fa-m', v).value) || 0);
        if (!(monto > 0)) { PC.aviso('Escriba el monto', 'error'); return false; }
        const p = PC.persona(PC.$('#fa-p', v).value);
        const cuotas = tipo === 'prestamo' ? Number(PC.$('#fa-c', v).value) : 1;
        const a = { id: PC.id('d'), persona: p.id, suc, fecha: PC.hoy(), hora: PC.ahora(), tipo, monto, cuotas, cuota: PC.r2(monto / cuotas), saldo: monto, pagoDe: PC.$('#fa-de', v).value, nota: PC.$('#fa-n', v).value.trim(), usuario: PC.usuario().id };
        const g = { id: PC.id('g'), suc, fecha: a.fecha, hora: a.hora, cat: 'Adelantos y préstamos', desc: (tipo === 'prestamo' ? 'Préstamo a ' : 'Adelanto a ') + p.nombre, monto, pagoDe: a.pagoDe, adelanto: a.id };
        a.gasto = g.id;
        PC.db.adelantos.push(a); PC.db.gastos.push(g);
        PC.refrescar(); PC.aviso((tipo === 'prestamo' ? 'Préstamo' : 'Adelanto') + ' de ' + PC.q(monto) + ' a ' + p.nombre);
        setTimeout(() => PC.verAdelanto(a.id), 220);
      } }
    ]
  });
  const info = () => {
    const p = PC.persona(PC.$('#fa-p', v).value);
    const monto = parseFloat(PC.$('#fa-m', v).value) || 0;
    const debe = PC.db.adelantos.filter(a => a.persona === p.id && a.saldo > 0.004).reduce((s, a) => s + a.saldo, 0);
    const n = Number(PC.$('#fa-c', v).value);
    const per = PC.periodo(p.pago, PC.hoy());
    const txt = tipo === 'prestamo' && monto > 0 ? `Se le descuenta ${PC.q(monto / n)} en cada pago ${PC.formaPago(p.pago).nombre.toLowerCase()}, empezando el ${PC.fechaLarga(per.hasta)}.` : tipo === 'adelanto' && monto > 0 ? `Se le descuenta completo en su próximo pago, el ${PC.fechaLarga(per.hasta)}.` : '';
    PC.$('#fa-info', v).innerHTML = (txt ? `<p class="nota-suave">${txt}</p>` : '') + (debe > 0 ? `<div class="diferencia neutro">${PC.icono('alerta')}<span>${PC.esc(p.nombre)} ya debe ${PC.q(debe)}.</span></div>` : '');
  };
  PC.$$('[data-tipo]', v).forEach(b => b.onclick = () => {
    tipo = b.dataset.tipo;
    PC.$$('[data-tipo]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#fa-c-campo', v).classList.toggle('oculto', tipo !== 'prestamo');
    info();
  });
  ['#fa-p', '#fa-m', '#fa-c'].forEach(id => { PC.$(id, v).oninput = info; PC.$(id, v).onchange = info; });
  info();
};

PC.subAdelantos = (caja, suc) => {
  const lista = PC.db.adelantos.filter(a => a.suc === suc).sort((a, b) => (b.saldo > 0.004) - (a.saldo > 0.004) || b.fecha.localeCompare(a.fecha));
  const activos = lista.filter(a => a.saldo > 0.004);
  const mes = PC.hoy().slice(0, 7);
  const debe = activos.reduce((s, a) => s + a.saldo, 0);
  const delMes = lista.filter(a => a.fecha.slice(0, 7) === mes).reduce((s, a) => s + a.monto, 0);
  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra destacada"><small>${PC.icono('banco')}Le deben a la casa</small><strong data-c="${debe}">${PC.q(0)}</strong><span>${activos.length} ${activos.length === 1 ? 'vale' : 'vales'} sin terminar de pagar</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('calendario')}Dado este mes</small><strong>${PC.q(delMes)}</strong><span>Adelantos y préstamos</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('check')}Ya descontado</small><strong>${PC.q(lista.reduce((s, a) => s + a.monto - a.saldo, 0))}</strong><span>En los pagos de planilla</span></div>
    </div>
    <div class="tarjeta">
      <div class="tarjeta-cab"><h3>Vales</h3><div class="acciones">${lista.length > 10 ? `<label class="buscador">${PC.icono('buscar')}<input class="entrada" id="ad-buscar" placeholder="Buscar persona" aria-label="Buscar vale"></label>` : ''}<button class="btn btn-pri btn-chico" id="ad-nuevo" title="Darle un adelanto o un préstamo a alguien">${PC.icono('mas')}<span>Dar adelanto o préstamo</span></button></div></div>
      <div class="tarjeta-cuerpo">${lista.length ? `<table class="tabla responsiva filas-movil">
        <thead><tr><th>Persona</th><th>Tipo</th><th>Fecha</th><th class="der">Monto</th><th>Cómo se descuenta</th><th>Lleva pagado</th><th class="der">Debe</th><th class="acc"></th></tr></thead>
        <tbody>${lista.map(a => { const p = PC.persona(a.persona); const pagado = a.monto - a.saldo; return `<tr class="${a.saldo > 0.004 ? '' : 'hecho'}" data-buscar="${PC.esc(p.nombre.toLowerCase())}">
          <td><div class="quien">${PC.avatar(p)}<span><b>${PC.esc(p.nombre)}</b>${a.nota ? `<small>${PC.esc(a.nota)}</small>` : ''}</span></div></td>
          <td data-l="Tipo"><span class="etiqueta ${a.tipo === 'prestamo' ? 'et-amarillo' : 'et-naranja'}">${a.tipo === 'prestamo' ? 'Préstamo' : 'Adelanto'}</span></td>
          <td data-l="Fecha">${PC.diaCorto(a.fecha)}</td>
          <td class="der" data-l="Monto">${PC.q(a.monto)}</td>
          <td data-l="Se descuenta">${a.tipo === 'prestamo' ? PC.q(a.cuota) + ' por pago, ' + a.cuotas + ' pagos' : 'Todo en el próximo pago'}</td>
          <td data-l="Lleva pagado"><div class="barra-prog fina"><i style="width:${Math.min(100, pagado / a.monto * 100)}%"></i></div><small class="bajo">${PC.q(pagado)}</small></td>
          <td class="der" data-l="Debe">${a.saldo > 0.004 ? '<b>' + PC.q(a.saldo) + '</b>' : '<span class="etiqueta et-verde">' + PC.icono('check') + 'Pagado</span>'}</td>
          <td class="acc"><button class="btn-icono" data-ver="${a.id}" title="Ver el vale" aria-label="Ver el vale">${PC.icono('ojo')}</button></td>
        </tr>`; }).join('')}</tbody>
      </table>` : `<div class="vacio">${PC.icono('banco')}<div>Nadie debe nada</div></div>`}</div>
    </div>`;
  PC.$$('[data-c]', caja).forEach(el => PC.contar(el, Number(el.dataset.c)));
  PC.$('#ad-nuevo', caja).onclick = PC.formAdelanto;
  PC.$$('[data-ver]', caja).forEach(b => b.onclick = () => PC.verAdelanto(b.dataset.ver));
  const bus = PC.$('#ad-buscar', caja);
  if (bus) bus.oninput = e => { const t = e.target.value.trim().toLowerCase(); PC.$$('tr[data-buscar]', caja).forEach(tr => tr.classList.toggle('oculto', !!t && !tr.dataset.buscar.includes(t))); };
};

PC.semillaPersonal = (db, rnd) => {
  const hoy = PC.hoy();
  const ahora = PC.minutos(PC.ahora());
  for (let d = 45; d >= 0; d--) {
    const f = PC.diasAtras(d);
    db.personal.forEach(p => {
      if (f < p.ingreso || PC.dow(f) === p.descanso) return;
      const falta = rnd() < 0.05;
      const e = PC.minutos(p.entra) - 8 + Math.round(rnd() * (rnd() < 0.2 ? 32 : 13));
      const s = PC.minutos(p.sale) - 4 + Math.round(rnd() * (rnd() < 0.35 ? 110 : 22));
      if (d > 0 && falta) return;
      if (d === 0 && e > ahora) return;
      db.asistencia.push({ id: PC.id('a'), persona: p.id, suc: p.suc, fecha: f, entra: PC.hm(e), sale: d === 0 && s > ahora ? null : PC.hm(Math.min(s, 23 * 60 + 50)) });
    });
  }
  const vale = (pid, dias, tipo, monto, cuotas, pagoDe, nota, saldo) => {
    const p = db.personal.find(x => x.id === pid);
    const a = { id: PC.id('d'), persona: pid, suc: p.suc, fecha: PC.diasAtras(dias), hora: '12:15', tipo, monto, cuotas, cuota: PC.r2(monto / cuotas), saldo: saldo != null ? saldo : monto, pagoDe, nota, usuario: 'dueno' };
    if (dias <= 13) {
      const g = { id: PC.id('g'), suc: p.suc, fecha: a.fecha, hora: a.hora, cat: 'Adelantos y préstamos', desc: (tipo === 'prestamo' ? 'Préstamo a ' : 'Adelanto a ') + p.nombre, monto, pagoDe, adelanto: a.id };
      a.gasto = g.id; db.gastos.push(g);
    }
    db.adelantos.push(a);
  };
  vale('p3', 45, 'prestamo', 1200, 6, 'dueno', 'Útiles de sus hijos', 800);
  vale('p4', 25, 'prestamo', 900, 3, 'dueno', 'Medicina', 600);
  vale('p2', 3, 'adelanto', 150, 1, 'caja', 'Para el pasaje');
  vale('p7', 1, 'adelanto', 100, 1, 'caja', '');
  vale('p5', 9, 'adelanto', 200, 1, 'caja', 'Cumpleaños de su mamá');
  for (let d = PC.DIAS_HISTORIA; d >= 1; d--) {
    const f = PC.diasAtras(d);
    db.personal.forEach(p => {
      if (f < p.ingreso) return;
      const per = PC.periodo(p.pago, f);
      if (per.hasta !== f) return;
      const calc = PC.calcularPago(p, per, f);
      if (!calc.dias) return;
      PC.pagarPlanilla(p, per, calc, ['diario', 'semanal'].includes(p.pago) ? 'caja' : 'dueno', p.pago === 'diario' ? PC.hm(PC.minutos(p.sale) + 12) : '18:30', f, 'dueno');
    });
    PC.SUCURSALES.forEach(sc => {
      const total = PC.r2(db.ventas.filter(v => v.suc === sc.id && v.fecha === f && !v.anulada).reduce((a, v) => a + (v.propina || 0), 0));
      const ids = db.asistencia.filter(a => a.suc === sc.id && a.fecha === f).map(a => a.persona);
      if (!total || !ids.length) return;
      db.repartos.push({ id: PC.id('r'), suc: sc.id, fecha: f, hora: '21:45', modo: 'iguales', pct: { ...db.ajustes.propinas.pct }, total, filas: PC.calcularReparto(total, ids, 'iguales', {}), usuario: 'caja' });
    });
  }
  return hoy;
};
