PC.ollaSVG = cocinando => `<svg viewBox="0 0 170 120" aria-hidden="true">
  ${cocinando ? `<g class="vapor" fill="none" stroke="var(--texto-2)" stroke-width="3" stroke-linecap="round" opacity=".6"><path d="M62 30c-6-8 6-12 0-22"/><path d="M85 28c-6-8 6-12 0-22"/><path d="M108 30c-6-8 6-12 0-22"/></g>` : ''}
  <ellipse cx="85" cy="44" rx="68" ry="10" fill="var(--cafe-oscuro)"/>
  <path d="M17 44h136l-8 52a18 18 0 0 1-18 15H43a18 18 0 0 1-18-15z" fill="${cocinando ? 'var(--naranja)' : 'var(--cafe)'}"/>
  <path d="M30 60h110" stroke="rgba(255,255,255,.25)" stroke-width="4"/>
  <path d="M8 48h12M150 48h12" stroke="var(--cafe-oscuro)" stroke-width="8" stroke-linecap="round"/>
  ${cocinando ? '<g fill="var(--rojo)"><path d="M55 117l6-12 6 12z"/><path d="M80 117l6-14 6 14z"/><path d="M105 117l6-12 6 12z"/></g>' : ''}
</svg>`;

PC.vistas.cazo = cont => {
  const sub = PC.estado.sub.cazo || 'cazo';
  cont.innerHTML = `
    <div class="cabeza">
      <div><h1>Carne e inventario</h1><p>${PC.esc(PC.suc(PC.sucActual()).nombre)}</p></div>
      <div class="acciones"><button class="btn btn-sec" id="enviar" title="Mandar carne o insumos a otra sucursal">${PC.icono('camion')}<span>Enviar</span></button><button class="btn btn-pri" id="montar" title="Anotar carne que se pone a cocinar">${PC.icono('fuego')}<span>Cocinar carne</span></button></div>
    </div>
    <div class="subtabs">
      <button class="chip ${sub === 'cazo' ? 'activo' : ''}" data-sub="cazo" title="La carne de hoy">${PC.icono('olla')}<span>Carne de hoy</span></button>
      <button class="chip ${sub === 'existencias' ? 'activo' : ''}" data-sub="existencias" title="Lo que hay de cada insumo">${PC.icono('lista')}<span>Lo que hay</span></button>
      <button class="chip ${sub === 'platos' ? 'activo' : ''}" data-sub="platos" title="Cuánto cuesta y cuánto deja cada producto">${PC.icono('plato')}<span>Costo por plato</span></button>
      <button class="chip ${sub === 'envios' ? 'activo' : ''}" data-sub="envios" title="Lo que se manda y se recibe de otras sucursales">${PC.icono('camion')}<span>Envíos</span></button>
    </div>
    <div id="sub"></div>`;
  PC.$$('[data-sub]', cont).forEach(b => b.onclick = () => PC.irSub('cazo', b.dataset.sub));
  PC.$('#montar').onclick = PC.formCazo;
  PC.$('#enviar').onclick = PC.formTraslado;
  const caja = PC.$('#sub');
  if (sub === 'cazo') PC.subCazo(caja);
  else if (sub === 'existencias') PC.subExistencias(caja);
  else if (sub === 'envios') PC.listaTraslados(caja, PC.esDueno() ? null : PC.sucActual());
  else PC.subPlatos(caja);
};

PC.subCazo = caja => {
  const suc = PC.sucActual();
  const hoy = PC.hoy();
  const r = PC.resumenDia(suc, hoy);
  const cazos = r.cazos;
  const cruda = cazos.reduce((a, z) => a + z.cruda, 0);
  const listos = cazos.filter(z => z.estado === 'listo');
  const crudaListos = listos.reduce((a, z) => a + z.cruda, 0);
  const cocida = listos.reduce((a, z) => a + z.cocida, 0);
  const costo = listos.reduce((a, z) => a + z.costo, 0);
  const rend = crudaListos ? cocida / crudaListos : 0;
  const costoLb = cocida ? costo / cocida : PC.insumo('carnitas').costo;
  const ganLb = PC.precioLibra() - costoLb;
  const enCuentas = PC.librasEnCuentas(suc);
  const apartado = PC.apartadoEventos(suc, hoy);
  const evHoy = PC.db.eventos.filter(e => e.suc === suc && e.estado === 'confirmado' && (e.fecha === hoy || e.fecha === PC.sumarDias(hoy, 1))).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const hay = PC.stock(suc, 'carnitas');
  const historia = Array.from({ length: 14 }, (_, k) => PC.diasAtras(13 - k)).map(f => {
    const zs = PC.delDia('cazos', suc, f).filter(z => z.estado === 'listo');
    const cr = zs.reduce((a, z) => a + z.cruda, 0), co = zs.reduce((a, z) => a + z.cocida, 0), cs = zs.reduce((a, z) => a + z.costo, 0);
    return { f, rend: cr ? co / cr : 0, costoLb: co ? cs / co : 0 };
  });
  caja.innerHTML = `
    <div class="cazo-grid">
      <div class="pila">
        ${cazos.length ? cazos.map((z, k) => `
          <article class="tarjeta">
            <div class="tarjeta-cab"><span class="cinta">${PC.icono('olla')}Carne ${k + 1}</span>
              <div class="acciones"><span class="etiqueta ${z.estado === 'listo' ? 'et-verde' : 'et-naranja'}">${z.estado === 'listo' ? 'Listo a las ' + z.horaListo : 'Cocinando desde las ' + z.hora}</span></div></div>
            <div class="tarjeta-cuerpo" style="display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center">
              <div class="olla">${PC.ollaSVG(z.estado !== 'listo')}</div>
              <div class="lineas-costo">
                <div class="l"><span>Carne cruda · ${PC.lb(z.cruda)}</span><span class="dinero">${PC.q(z.cruda * (z.costoCarne || PC.insumo('carne').costo))}</span></div>
                <div class="l"><span>Manteca · ${PC.lb(z.manteca)}</span><span class="dinero">${PC.q(z.manteca * PC.insumo('manteca').costo)}</span></div>
                <div class="l"><span>Naranja, sal y especias · ${PC.num(z.especias)} lote</span><span class="dinero">${PC.q(z.especias * PC.insumo('especias').costo)}</span></div>
                <div class="l"><span>Gas · ${PC.num(z.gas)} cilindro</span><span class="dinero">${PC.q(z.gas * PC.insumo('gas').costo)}</span></div>
                <div class="l total dinero"><span>Costo</span><span class="dinero">${PC.q(z.costo || PC.costoCazo(z))}</span></div>
                ${z.estado === 'listo'
                  ? `<div class="l"><span>Salió cocida</span><b>${PC.lb(z.cocida)} · rinde ${PC.pct(z.cocida / z.cruda)}</b></div><div class="l dinero"><span>Cada libra cocida cuesta</span><b>${PC.q(z.costoLb)}</b></div>`
                  : `<button class="btn btn-pri" data-sacar="${z.id}" title="Pesar la carne cocida">${PC.icono('bascula')}<span>Pesar</span></button>`}
              </div>
            </div>
          </article>`).join('') : `<div class="tarjeta vacio">${PC.ollaSVG(false)}<div>Hoy no se ha cocinado carne</div><button class="btn btn-pri" id="montar2" style="margin-top:12px" title="Anotar carne que se pone a cocinar">${PC.icono('fuego')}<span>Cocinar carne</span></button></div>`}
        <div class="tarjeta"><div class="tarjeta-cab"><h3>Rendimiento · 14 días</h3></div><div class="tarjeta-cuerpo">
          <div class="barras-dias">${historia.map(d => `<div title="${PC.fechaLarga(d.f)}: rinde ${PC.pct(d.rend)}, libra cocida a ${PC.q(d.costoLb)}"><i style="height:${d.rend ? Math.min(90, Math.max(8, (d.rend - 0.4) / 0.3 * 90)) : 2}%"></i><small>${Number(d.f.slice(8))}</small></div>`).join('')}</div>
          <p class="nota-suave" style="margin-top:10px">10 lb crudas ≈ ${PC.num(historia.filter(d => d.rend).reduce((a, d) => a + d.rend, 0) / Math.max(1, historia.filter(d => d.rend).length) * 10, 1)} lb cocidas</p>
        </div></div>
      </div>
      <div class="pila">
        ${evHoy.length ? `<div class="tarjeta"><div class="tarjeta-cab"><span class="cinta">${PC.icono('regalo')}Carne para eventos</span></div><div class="tarjeta-cuerpo"><div class="cuenta-lineas">${evHoy.map(e => `<div class="l"><span><b>${PC.diaRelativo(e.fecha)} ${e.hora}</b> · ${PC.esc(e.tipo)} de ${PC.esc(e.cliente)}<span class="sub">${e.personas} personas · monte unas ${PC.lb(Math.ceil(PC.librasEvento(e) / PC.RENDIMIENTO))} crudas</span></span><b>${PC.lb(PC.librasEvento(e))}</b></div>`).join('')}</div><a class="btn btn-sec btn-chico" href="#/eventos" style="margin-top:10px" title="Ver los eventos">${PC.icono('calendario')}<span>Ver eventos</span></a></div></div>` : ''}
        <div class="gran-dato dinero"><small>Libra cocida hoy</small><strong data-c="${costoLb}">${PC.q(costoLb)}</strong><span>Se vende en ${PC.q(PC.precioLibra())} · deja <b>${PC.q(ganLb)}</b> (${PC.pct(ganLb / PC.precioLibra())})</span></div>
        <div class="tarjeta"><div class="tarjeta-cab"><h3>La carne de hoy</h3></div><div class="tarjeta-cuerpo">
          <div class="rendimiento">
            <div class="lineas-costo">
              <div class="l"><span>Entró cruda</span><b>${PC.lb(cruda)}</b></div>
              <div class="l"><span>Salió cocida</span><b>${PC.lb(cocida)}</b></div>
              <div class="l"><span>Rendimiento</span><b>${PC.pct(rend)}</b></div>
            </div>
            <div class="barra-prog" title="Rendimiento"><i style="width:${Math.min(100, rend * 100)}%"></i></div>
          </div>
          <div class="lineas-costo" style="margin-top:16px">
            <div class="l"><span>Vendida hoy</span><b>${PC.lb(r.librasVendidas)}</b></div>
            <div class="l"><span>En mesas y pedidos abiertos</span><b>${PC.lb(enCuentas)}</b></div>
            ${apartado ? `<div class="l"><span>Apartada para eventos de hoy</span><b>${PC.lb(apartado)}</b></div>` : ''}
            <div class="l total"><span>${apartado ? 'Libre para vender' : 'Debería quedar'}</span><span>${PC.lb(Math.max(0, hay - enCuentas - apartado))}</span></div>
          </div>
        </div></div>
      </div>
    </div>`;
  PC.$$('[data-c]', caja).forEach(el => PC.contar(el, Number(el.dataset.c)));
  const m2 = PC.$('#montar2');
  if (m2) m2.onclick = PC.formCazo;
  PC.$$('[data-sacar]', caja).forEach(b => b.onclick = () => PC.formSacar(PC.db.cazos.find(z => z.id === b.dataset.sacar)));
};

PC.formCazo = () => {
  const suc = PC.sucActual();
  const ultimo = PC.db.cazos.filter(x => x.suc === suc).slice(-1)[0];
  const z = ultimo ? { cruda: ultimo.cruda, manteca: ultimo.manteca, especias: ultimo.especias, gas: ultimo.gas } : { cruda: 40, manteca: 8, especias: 1, gas: 0.3 };
  const { v } = PC.ventana({
    titulo: 'Cocinar carne', ancho: 520,
    cuerpo: `
      <div class="fila-campos">
        <label class="campo"><span>Carne cruda (lb)</span><input class="entrada" id="z-cruda" type="number" inputmode="decimal" min="0" step="0.5" value="${z.cruda}"></label>
        <label class="campo"><span>Manteca (lb)</span><input class="entrada" id="z-manteca" type="number" inputmode="decimal" min="0" step="0.5" value="${z.manteca}"></label>
      </div>
      <div class="fila-campos">
        <label class="campo"><span>Naranja, sal y especias (lote)</span><input class="entrada" id="z-especias" type="number" inputmode="decimal" min="0" step="0.25" value="${z.especias}"></label>
        <label class="campo"><span>Gas (parte del cilindro)</span><input class="entrada" id="z-gas" type="number" inputmode="decimal" min="0" step="0.05" value="${z.gas}"></label>
      </div>
      <div id="z-aviso"></div>
      <div class="resumen-cobro"><div class="l total dinero"><span>Costo</span><span id="z-tot"></span></div></div>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Cocinar', icono: 'fuego', clase: 'btn-pri', accion: w => {
        const n = leer(w);
        if (!(n.cruda > 0)) { PC.aviso('Escriba las libras de carne', 'error'); return false; }
        const cz = { id: PC.id('z'), suc, fecha: PC.hoy(), hora: PC.ahora(), estado: 'cocinando', costoCarne: PC.insumo('carne').costo, ...n };
        PC.montarCazo(cz);
        PC.db.cazos.push(cz);
        PC.estado.sub.cazo = 'cazo';
        PC.refrescar(); PC.aviso('Carne en el fuego: ' + PC.lb(n.cruda) + ' de carne');
      } }
    ]
  });
  const leer = w => ({ cruda: parseFloat(PC.$('#z-cruda', w).value) || 0, manteca: parseFloat(PC.$('#z-manteca', w).value) || 0, especias: parseFloat(PC.$('#z-especias', w).value) || 0, gas: parseFloat(PC.$('#z-gas', w).value) || 0 });
  let compro = false;
  const pintar = () => {
    const n = leer(v);
    PC.$('#z-tot', v).textContent = PC.q(PC.costoCazo(n));
    const usa = [['carne', n.cruda], ['manteca', n.manteca], ['especias', n.especias]].filter(([k]) => PC.insumo(k));
    const falta = usa.filter(([k, c]) => c > PC.stock(suc, k) + 0.001);
    const za = PC.$('#z-aviso', v);
    za.innerHTML = falta.length ? `<div class="z-falta">
        <div class="z-falta-cab">${PC.icono('alerta')}<span><b>No alcanza lo que dice el sistema</b><small>Anote la compra y se pone al día solo. También puede cocinar igual.</small></span></div>
        <ul>${falta.map(([k, c]) => { const i = PC.insumo(k); return `<li><span>${PC.esc(i.nombre)}</span><span>hay <b>${PC.num(Math.max(0, PC.stock(suc, k)))}${PC.uni(i)}</b> · usa ${PC.num(c)}${PC.uni(i)}</span><span class="z-faltan">faltan ${PC.num(c - Math.max(0, PC.stock(suc, k)))}${PC.uni(i)}</span></li>`; }).join('')}</ul>
        <button class="btn btn-pri btn-chico" id="z-compra" title="Anotar lo que se compró para que cuadre">${PC.icono('compras')}<span>Anotar la compra</span></button>
      </div>` : compro ? `<div class="z-ok">${PC.icono('check')}<span><b>Ya coincide</b><small>${usa.map(([k]) => PC.num(PC.stock(suc, k)) + PC.uni(PC.insumo(k)) + ' de ' + PC.insumo(k).nombre.toLowerCase()).join(' · ')}</small></span></div>` : '';
    const zc = PC.$('#z-compra', v);
    if (zc) zc.onclick = () => PC.compraRapida({ suc, titulo: 'Anotar la compra para cocinar', items: falta.map(([k, c]) => ({ ins: k, cant: Math.ceil(c - Math.max(0, PC.stock(suc, k))) })), alGuardar: () => { compro = true; pintar(); const ok = PC.$('.z-ok', v); if (ok) ok.classList.add('entra'); } });
  };
  PC.$$('input', v).forEach(i => i.oninput = pintar);
  pintar();
};

PC.formSacar = z => {
  const { v } = PC.ventana({
    titulo: 'Pesar la carne cocida', ancho: 440,
    cuerpo: `<p class="texto-ventana">Entraron <b>${PC.lb(z.cruda)}</b> de carne cruda. ¿Cuánto pesó la carne cocida?</p>
      <label class="campo"><span>Carne cocida (lb)</span><input class="entrada" id="s-coc" type="number" inputmode="decimal" min="0" step="0.1" placeholder="${PC.num(z.cruda * 0.6, 1)}"></label>
      <div class="resumen-cobro" id="s-res"></div>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: w => {
        const c = parseFloat(PC.$('#s-coc', w).value) || 0;
        if (!(c > 0)) { PC.aviso('Escriba cuánto pesó', 'error'); return false; }
        if (c > z.cruda) { PC.aviso('La carne cocida no puede pesar más que la cruda (' + PC.lb(z.cruda) + ')', 'error'); return false; }
        PC.sacarCazo(z, c);
        PC.refrescar(); PC.aviso('Salieron ' + PC.lb(c) + (PC.puede('cazo') ? ' · ' + PC.q(z.costoLb) + ' la libra' : ''));
      } }
    ]
  });
  const pintar = () => {
    const c = parseFloat(PC.$('#s-coc', v).value) || 0;
    const costo = PC.costoCazo(z);
    PC.$('#s-res', v).innerHTML = `<div class="l"><span>Rinde</span><b>${PC.pct(c / z.cruda)}</b></div><div class="l dinero"><span>Costo</span><span>${PC.q(costo)}</span></div><div class="l total dinero"><span>Cada libra cocida</span><span>${PC.q(c ? costo / c : 0)}</span></div>`;
  };
  PC.$('#s-coc', v).oninput = pintar;
  pintar();
};

PC.ultimoMov = (suc, ins) => {
  const cs = PC.db.compras.filter(c => c.suc === suc && c.insumo === ins).map(c => ({ t: c.fecha + ' ' + c.hora, fecha: c.fecha, hora: c.hora, txt: 'Compra +' + PC.num(c.cant), k: 'compra' }));
  const ct = ((PC.db.ajustes || {}).conteos || []).filter(c => c.suc === suc && c.insumo === ins).map(c => ({ t: c.fecha + ' ' + c.hora, fecha: c.fecha, hora: c.hora, txt: c.despues === 0 ? 'Se acabó' : 'Contado ' + PC.num(c.despues), k: 'conteo' }));
  const u = [...cs, ...ct].sort((a, b) => a.t < b.t ? 1 : -1)[0];
  return u ? { ...u, cuando: (PC.diaRelativo(u.fecha) || PC.diaCorto(u.fecha)) + ' ' + u.hora } : null;
};

PC.contarInsumo = (suc, id) => {
  const i = PC.insumo(id);
  const st = { real: Math.max(0, PC.stock(suc, id)), motivo: 'Conteo del día', compro: false };
  const uni = i.unidad === 'unidad' ? ' u.' : ' ' + i.unidad;
  const { v } = PC.ventana({
    titulo: 'Contar ' + i.nombre.toLowerCase(), ancho: 480, clase: 'ventana-llevar ventana-contar',
    cuerpo: `<div class="ct-cab"><div><small>En el sistema</small><b id="ct-sis"></b></div><div><small>Vale</small><b id="ct-val"></b></div></div>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">1</span>¿Hay ${PC.esc(i.nombre.toLowerCase())}?</h3>
        <div class="formas modos ct-si">
          <button class="forma" data-ct-si="1" title="Sí hay">${PC.icono('check')}<span>Sí hay</span></button>
          <button class="forma" data-ct-si="0" title="Se acabó">${PC.icono('x')}<span>Se acabó</span></button>
        </div>
        <div id="ct-cuanto" class="ct-cuanto"><label class="campo"><span>¿Cuánto hay de verdad?</span><span class="sf-caja con-uni ct-caja"><input type="number" inputmode="decimal" min="0" step="0.5" id="ct" value="${PC.num(st.real, 2).replace(/,/g, '')}"><i>${PC.esc(uni.trim())}</i></span></label>
          <div class="ct-pasos">${[-1, -0.5, 0.5, 1].map(n => `<button class="chip" data-ct-mas="${n}" title="${n > 0 ? 'Sumar' : 'Restar'} ${Math.abs(n)}">${n > 0 ? '+' : '−'}${PC.num(Math.abs(n))}</button>`).join('')}</div></div>
      </section>
      <div id="ct-dif"></div>
      <section class="ll-sec" id="ct-mot"><h3 class="ll-t"><span class="vp-n">2</span>¿Por qué cambia?</h3>
        <div class="chips">${['Conteo del día', 'Se echó a perder', 'Se usó para el personal', 'Error al anotar'].map(m => `<button class="chip ${m === st.motivo ? 'activo' : ''}" data-ct-m="${PC.esc(m)}" title="${PC.esc(m)}">${PC.esc(m)}</button>`).join('')}</div>
      </section>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: () => {
      const hay = PC.stock(suc, id);
      const n = st.real;
      if (!(n >= 0)) { PC.aviso('Escriba la cantidad', 'error'); return false; }
      if (Math.abs(n - hay) < 1e-9) { PC.refrescar(); PC.aviso(i.nombre + ': ya coincide'); return; }
      PC.db.ajustes.conteos = PC.db.ajustes.conteos || [];
      PC.db.ajustes.conteos.push({ suc, fecha: PC.hoy(), hora: PC.ahora(), insumo: id, antes: hay, despues: n, motivo: st.motivo, usuario: PC.usuario().id });
      PC.mover(suc, id, n - hay);
      PC.refrescar(); PC.aviso(n === 0 ? i.nombre + ': se acabó' : i.nombre + ': ' + PC.num(n) + uni);
    } }]
  });
  const pintar = () => {
    const hay = PC.stock(suc, id);
    PC.$('#ct-sis', v).textContent = PC.num(Math.max(0, hay)) + uni;
    PC.$('#ct-val', v).textContent = PC.q(Math.max(0, hay) * i.costo);
    PC.$$('[data-ct-si]', v).forEach(b => b.classList.toggle('activo', (b.dataset.ctSi === '1') === (st.real > 0)));
    PC.$('#ct-cuanto', v).classList.toggle('oculto', st.real <= 0);
    const d = st.real - hay;
    const ok = Math.abs(d) < 1e-9;
    PC.$('#ct-dif', v).innerHTML = ok
      ? `<div class="z-ok ${st.compro ? 'entra' : ''}">${PC.icono('check')}<span><b>Coincide con el sistema</b><small>${st.compro ? 'La compra quedó anotada y lo que hay se puso al día.' : 'No hay nada que corregir.'}</small></span></div>`
      : d > 0
        ? `<div class="z-falta ct-sobra"><div class="z-falta-cab">${PC.icono('compras')}<span><b>Hay ${PC.num(d)}${uni} más que en el sistema</b><small>Si es porque se compró, anote la compra y el gasto queda en Compras.</small></span></div>
            <div class="ct-bot"><button class="btn btn-pri btn-chico" id="ct-compra" title="Anotar lo que se compró">${PC.icono('compras')}<span>Sí, lo compré</span></button><span class="tenue">o guarde el conteo así</span></div></div>`
        : `<div class="z-falta"><div class="z-falta-cab">${PC.icono('alerta')}<span><b>Faltan ${PC.num(-d)}${uni} · ${PC.q(-d * i.costo)}</b><small>Elija el motivo y guarde el conteo.</small></span></div></div>`;
    PC.$('#ct-mot', v).classList.toggle('oculto', ok || d > 0 && st.compro);
    const cb = PC.$('#ct-compra', v);
    if (cb) cb.onclick = () => PC.compraRapida({ suc, titulo: 'Anotar la compra', items: [{ ins: id, cant: Math.round(d * 100) / 100 }], alGuardar: () => { st.compro = true; pintar(); } });
  };
  const inp = PC.$('#ct', v);
  inp.oninput = () => { st.real = Math.max(0, parseFloat(inp.value) || 0); pintar(); };
  PC.$$('[data-ct-si]', v).forEach(b => b.onclick = () => {
    if (b.dataset.ctSi === '0') st.real = 0;
    else if (st.real <= 0) st.real = Math.max(1, Math.max(0, PC.stock(suc, id)));
    inp.value = st.real; pintar(); if (st.real > 0) inp.focus();
  });
  PC.$$('[data-ct-mas]', v).forEach(b => b.onclick = () => { st.real = Math.max(0, Math.round((st.real + Number(b.dataset.ctMas)) * 100) / 100); inp.value = st.real; pintar(); });
  PC.$$('[data-ct-m]', v).forEach(b => b.onclick = () => { st.motivo = b.dataset.ctM; PC.$$('[data-ct-m]', v).forEach(x => x.classList.toggle('activo', x === b)); });
  pintar();
};

PC.subExistencias = caja => {
  const suc = PC.sucActual();
  const filas = PC.db.insumos.map(i => {
    const hay = PC.stock(suc, i.id);
    const estado = hay <= 0 ? ['et-rojo', 'Se acabó'] : hay < i.minimo ? ['et-amarillo', 'Se está acabando'] : ['et-verde', 'Hay'];
    return { i, hay, estado, k: hay <= 0 ? 'acabo' : hay < i.minimo ? 'poco' : 'hay' };
  });
  const EST = [['acabo', 'Se acabó', 'alerta'], ['poco', 'Se está acabando', 'reloj'], ['hay', 'Hay', 'check']];
  const gOrden = id => PC.GRUPOS_INSUMO.findIndex(g => g.id === id);
  const orden = [...filas].sort((x, y) => gOrden(x.i.grupo) - gOrden(y.i.grupo) || x.i.nombre.localeCompare(y.i.nombre));
  const limpio = t => (PC.sinTildes ? PC.sinTildes(t) : t).toLowerCase();
  const fila = f => {
    const hay = Math.max(0, f.hay);
    const tope = f.i.minimo > 0 ? f.i.minimo * 2 : 0;
    const pct = tope ? Math.min(100, hay / tope * 100) : hay > 0 ? 100 : 0;
    const grupo = (PC.GRUPOS_INSUMO.find(g => g.id === f.i.grupo) || {}).nombre || '';
    return `<li class="ex-fila k-${f.k}" data-buscar="${PC.esc(limpio(f.i.nombre))}">
      <span class="ex-quien"><b>${PC.esc(f.i.nombre)}</b><small>${PC.esc(f.i.nota || grupo)}</small></span>
      <span class="ex-hay"><b>${PC.num(hay)} <i>${PC.esc(f.i.unidad)}</i></b><small>${f.hay < 0 ? '<em>Hay que contarlo</em>' : f.i.minimo > 0 ? 'mínimo ' + PC.num(f.i.minimo) : 'sin mínimo'}</small></span>
      <span class="ex-nivel" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Nivel de ${PC.esc(f.i.nombre)}"><span class="ex-barra" style="width:${pct}%"></span>${tope ? '<span class="ex-min" title="Mínimo"></span>' : ''}</span>
      <span class="ex-valor"><b>${PC.q(hay * f.i.costo)}</b><small>${PC.q(f.i.costo)} por ${PC.esc(f.i.unidad)}</small></span>
      <span class="ex-acc">${(u => u ? `<small class="ex-ult k-${u.k}">${PC.icono(u.k === 'compra' ? 'compras' : 'lista')}${PC.esc(u.txt)} · ${PC.esc(u.cuando)}</small>` : '<small class="ex-ult">Sin movimientos</small>')(PC.ultimoMov(suc, f.i.id))}
        <span class="ex-bots"><button class="btn btn-sec btn-chico" data-contar="${f.i.id}" title="Contar lo que hay de ${PC.esc(f.i.nombre)}" aria-label="Contar ${PC.esc(f.i.nombre)}">${PC.icono('lista')}<span>Contar</span></button><button class="btn btn-sec btn-chico" data-compre="${f.i.id}" title="Anotar la compra de ${PC.esc(f.i.nombre)}" aria-label="Compré ${PC.esc(f.i.nombre)}">${PC.icono('compras')}<span>Compré</span></button></span></span>
    </li>`;
  };
  const bajos = filas.filter(f => f.estado[0] !== 'et-verde' && f.i.minimo > 0);
  const valor = filas.reduce((a, f) => a + Math.max(0, f.hay) * f.i.costo, 0);
  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra"><small>${PC.icono('lista')}Valor de lo que hay</small><strong>${PC.q(valor)}</strong><span>${filas.length} insumos</span></div>
      <div class="tarjeta cifra ${bajos.length ? 'ex-cif-alerta' : ''}"><small>${PC.icono('alerta')}Por comprar</small><strong>${bajos.length}</strong><span>${bajos.length ? bajos.slice(0, 3).map(f => PC.esc(f.i.nombre)).join(', ') + (bajos.length > 3 ? '…' : '') : 'Todo en orden'}</span>${bajos.length ? `<button class="btn btn-pri btn-chico ex-cif-btn" id="ex-comprar" title="Anotar la compra de lo que falta">${PC.icono('compras')}<span>Anotar la compra</span></button>` : ''}</div>
      <div class="tarjeta cifra"><small>${PC.icono('reloj')}Último conteo</small><strong class="ex-cif-txt">${(u => u ? PC.esc((PC.diaRelativo(u.fecha) || PC.diaCorto(u.fecha)) + ' ' + u.hora) : 'Sin contar')(((PC.db.ajustes || {}).conteos || []).filter(c => c.suc === suc).slice(-1)[0])}</strong><span>${((PC.db.ajustes || {}).conteos || []).filter(c => c.suc === suc && c.fecha === PC.hoy()).length} contados hoy</span></div>
    </div>
    <div class="ex-cab">
      <h2>Lo que hay en ${PC.esc(PC.suc(suc).corto)}</h2>
      <div class="acciones"><label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-ins" placeholder="Buscar insumo" aria-label="Buscar insumo"></label></div>
    </div>
    <div class="ex-grupos">${EST.map(([k, n, ic]) => {
      const fs = orden.filter(f => f.k === k);
      return fs.length ? `<section class="ex-grupo k-${k}"><h3>${PC.icono(ic)}<span>${n}</span><span class="cp-n">${fs.length}</span></h3><ul class="ex-lista">${fs.map(fila).join('')}</ul></section>` : '';
    }).join('')}<p class="cp-vacio oculto" id="ex-nada">No hay insumos con ese nombre</p></div>`;
  PC.$('#buscar-ins').oninput = e => {
    const t = PC.sinTildes ? PC.sinTildes(e.target.value.trim().toLowerCase()) : e.target.value.trim().toLowerCase();
    PC.$$('li[data-buscar]', caja).forEach(li => li.classList.toggle('oculto', !!t && !li.dataset.buscar.includes(t)));
    let alguno = false;
    PC.$$('.ex-grupo', caja).forEach(g => { const v = PC.$$('li[data-buscar]:not(.oculto)', g).length; g.classList.toggle('oculto', !v); if (v) alguno = true; });
    PC.$('#ex-nada', caja).classList.toggle('oculto', alguno);
  };
  PC.$$('[data-contar]', caja).forEach(b => b.onclick = () => PC.contarInsumo(suc, b.dataset.contar));
  PC.$$('[data-compre]', caja).forEach(b => b.onclick = () => PC.compraRapida({ suc, titulo: 'Anotar la compra', items: [{ ins: b.dataset.compre, cant: '' }] }));
  const ec = PC.$('#ex-comprar', caja);
  if (ec) ec.onclick = () => PC.compraRapida({ suc, titulo: 'Comprar lo que falta', items: bajos.map(f => ({ ins: f.i.id, cant: Math.max(1, Math.ceil(f.i.minimo * 2 - Math.max(0, f.hay))) })) });
};

PC.colorMargen = m => m >= 0.5 ? 'verde' : m >= 0.35 ? 'amarillo' : 'rojo';
PC.subPlatos = caja => {
  const lista = PC.db.productos.filter(p => !p.libre).map(p => {
    const costo = PC.costoReceta(p.receta);
    return { p, costo, gan: p.precio - costo, margen: p.precio ? (p.precio - costo) / p.precio : 0 };
  });
  const fila = f => `<li class="pl-fila k-${PC.colorMargen(f.margen)}">
      <span class="pl-quien"><b>${PC.esc(f.p.nombre)}</b><small>${Object.keys(f.p.receta).length} insumos</small></span>
      <span class="pl-dato"><small>Precio</small><b>${PC.q(f.p.precio)}</b></span>
      <span class="pl-dato"><small>Le cuesta</small><b>${PC.q(f.costo)}</b></span>
      <span class="pl-dato pl-deja"><small>Le deja</small><b>${PC.q(f.gan)}</b></span>
      <span class="pl-margen"><span class="ex-nivel" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(f.margen * 100)}" aria-label="Margen de ${PC.esc(f.p.nombre)}"><span class="ex-barra" style="width:${Math.max(0, Math.min(100, f.margen * 100))}%"></span></span><b>${PC.pct(f.margen)}</b></span>
      <button class="btn-icono pl-lapiz" data-receta="${f.p.id}" title="Cambiar la receta y el precio" aria-label="Cambiar la receta de ${PC.esc(f.p.nombre)}">${PC.icono('lapiz')}</button>
    </li>`;
  caja.innerHTML = `
    <div class="gran-dato" style="margin-bottom:18px"><small>La carne cocida se calcula a</small><strong>${PC.q(PC.insumo('carnitas').costo)} la libra</strong><span>Carne, manteca, especias y gas.</span></div>
    <div class="pl-leyenda"><span><i class="k-verde"></i>Deja 50 % o más</span><span><i class="k-amarillo"></i>De 35 a 50 %</span><span><i class="k-rojo"></i>Menos de 35 %</span></div>
    <div class="ex-grupos">${PC.CATEGORIAS.map(c => {
      const fs = lista.filter(f => f.p.cat === c.id);
      return fs.length ? `<section class="ex-grupo"><h3>${PC.icono(c.icono || 'plato')}<span>${PC.esc(c.nombre)}</span><span class="cp-n">${fs.length}</span></h3><ul class="ex-lista">${fs.map(fila).join('')}</ul></section>` : '';
    }).join('')}</div>`;
  PC.$$('[data-receta]', caja).forEach(b => b.onclick = () => PC.editarReceta(b.dataset.receta));
};

PC.editarReceta = id => {
  const p = PC.producto(id);
  let rec = Object.entries(p.receta).map(([k, c]) => ({ k, c }));
  const n = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const totales = v => {
    const costo = rec.reduce((a, r) => a + r.c * PC.insumo(r.k).costo, 0);
    const precio = n(PC.$('#rc-precio', v).value);
    const m = precio ? (precio - costo) / precio : 0;
    PC.$$('[data-t]', v).forEach(el => { const r = rec[Number(el.dataset.t)]; el.textContent = PC.q(r.c * PC.insumo(r.k).costo); });
    PC.$('#rc-tot', v).innerHTML = `<div class="l"><span>Le cuesta</span><b>${PC.q(costo)}</b></div><div class="l total"><span>Le deja</span><b class="${m < 0.35 ? 'falto' : ''}">${PC.q(precio - costo)} · ${PC.pct(m)}</b></div>`;
  };
  const pintar = v => {
    const zona = PC.$('#rc-filas', v);
    zona.innerHTML = rec.length ? rec.map((r, k) => { const i = PC.insumo(r.k); return `<div class="rc-fila">
        <span class="rc-nom"><b>${PC.esc(i.nombre)}</b><small>${PC.q(i.costo)} por ${PC.esc(i.unidad)}</small></span>
        <label class="rc-cant"><input class="entrada" type="number" inputmode="decimal" min="0" step="0.01" data-c="${k}" value="${r.c}" aria-label="Cuánto lleva de ${PC.esc(i.nombre)}"><i>${PC.esc(i.unidad)}</i></label>
        <span class="rc-t" data-t="${k}"></span>
        <button class="btn-icono" data-quitar="${k}" title="Quitar ${PC.esc(i.nombre)}" aria-label="Quitar ${PC.esc(i.nombre)}">${PC.icono('x')}</button>
      </div>`; }).join('') : '<p class="cp-vacio">Agregue lo que lleva</p>';
    const sel = PC.$('#rc-mas', v);
    sel.innerHTML = '<option value="">Agregar insumo…</option>' + PC.db.insumos.filter(i => !rec.some(r => r.k === i.id)).map(i => `<option value="${i.id}">${PC.esc(i.nombre)}</option>`).join('');
    sel.value = '';
    PC.$$('[data-c]', v).forEach(inp => inp.oninput = () => { rec[Number(inp.dataset.c)].c = Math.max(0, n(inp.value)); totales(v); });
    PC.$$('[data-quitar]', v).forEach(b => b.onclick = () => { rec.splice(Number(b.dataset.quitar), 1); pintar(v); });
    totales(v);
  };
  PC.ventana({
    titulo: p.nombre, ancho: 600,
    cuerpo: `<p class="nota-suave">Lo que lleva un ${PC.esc(p.nombre.toLowerCase())}. El costo se calcula solo.</p>
      <div id="rc-filas" class="rc-filas"></div>
      <label class="campo"><span>Agregar</span><select class="entrada" id="rc-mas" aria-label="Agregar insumo"></select></label>
      <label class="campo"><span>Lo vende en (Q)</span><input class="entrada" id="rc-precio" type="number" inputmode="decimal" min="0" step="0.5" value="${p.precio}"></label>
      <div class="lineas-costo" id="rc-tot"></div>`,
    alAbrir: v => {
      pintar(v);
      PC.$('#rc-precio', v).oninput = () => totales(v);
      PC.$('#rc-mas', v).addEventListener('change', e => { if (!e.target.value) return; rec.push({ k: e.target.value, c: 1 }); pintar(v); });
    },
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: v => {
      const precio = n(PC.$('#rc-precio', v).value);
      const r = rec.filter(x => x.c > 0);
      if (!(precio > 0)) { PC.aviso('Escriba el precio', 'error'); return false; }
      if (!r.length) { PC.aviso('Agregue lo que lleva', 'error'); return false; }
      p.receta = Object.fromEntries(r.map(x => [x.k, Math.round(x.c * 1000) / 1000]));
      p.precio = Math.round(precio * 100) / 100;
      PC.refrescar(); PC.aviso(p.nombre + ' guardado');
    } }]
  });
};
