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
  const pintar = () => {
    const n = leer(v);
    PC.$('#z-tot', v).textContent = PC.q(PC.costoCazo(n));
    const falta = [['carne', n.cruda], ['manteca', n.manteca]].filter(([k, c]) => c > PC.stock(suc, k) + 0.001);
    PC.$('#z-aviso', v).innerHTML = falta.length ? `<div class="diferencia neutro">${PC.icono('alerta')}<span>En el sistema hay ${falta.map(([k]) => PC.lb(PC.stock(suc, k)) + ' de ' + PC.insumo(k).nombre.toLowerCase()).join(' y ')}. Puede montar igual; recuerde anotar la compra.</span></div>` : '';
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
      <button class="btn-icono ex-lapiz" data-contar="${f.i.id}" title="Contar y corregir lo que hay" aria-label="Contar ${PC.esc(f.i.nombre)}">${PC.icono('lapiz')}</button>
    </li>`;
  };
  const bajos = filas.filter(f => f.estado[0] !== 'et-verde' && f.i.minimo > 0);
  const valor = filas.reduce((a, f) => a + Math.max(0, f.hay) * f.i.costo, 0);
  caja.innerHTML = `
    <div class="cifras">
      <div class="tarjeta cifra"><small>${PC.icono('lista')}Valor de lo que hay</small><strong>${PC.q(valor)}</strong><span>${filas.length} insumos</span></div>
      <div class="tarjeta cifra"><small>${PC.icono('alerta')}Por comprar</small><strong>${bajos.length}</strong><span>${bajos.length ? bajos.slice(0, 3).map(f => PC.esc(f.i.nombre)).join(', ') + (bajos.length > 3 ? '…' : '') : 'Todo en orden'}</span></div>
    </div>
    <div class="ex-cab">
      <h2>Lo que hay en ${PC.esc(PC.suc(suc).corto)}</h2>
      <label class="buscador">${PC.icono('buscar')}<input class="entrada" id="buscar-ins" placeholder="Buscar insumo" aria-label="Buscar insumo"></label>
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
  PC.$$('[data-contar]', caja).forEach(b => b.onclick = () => {
    const i = PC.insumo(b.dataset.contar);
    const hay = PC.stock(suc, i.id);
    PC.ventana({
      titulo: 'Contar ' + i.nombre.toLowerCase(), ancho: 440,
      cuerpo: `<p class="texto-ventana">En el sistema hay <b>${PC.num(hay)} ${i.unidad}</b>.</p>
        <label class="campo"><span>¿Cuánto hay de verdad? (${i.unidad})</span><input class="entrada" id="ct" type="number" inputmode="decimal" min="0" step="0.1" value="${PC.num(Math.max(0, hay), 2).replace(/,/g, '')}"></label>
        <label class="campo"><span>Motivo</span><select class="entrada" id="ct-m"><option>Conteo del día</option><option>Se echó a perder</option><option>Se usó para el personal</option><option>Error al anotar</option></select></label>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar conteo', icono: 'check', clase: 'btn-pri', accion: w => {
        const n = parseFloat(PC.$('#ct', w).value);
        if (!(n >= 0)) { PC.aviso('Escriba la cantidad', 'error'); return false; }
        PC.db.ajustes.conteos = PC.db.ajustes.conteos || [];
        PC.db.ajustes.conteos.push({ suc, fecha: PC.hoy(), hora: PC.ahora(), insumo: i.id, antes: hay, despues: n, motivo: PC.$('#ct-m', w).value, usuario: PC.usuario().id });
        PC.mover(suc, i.id, n - hay);
        PC.refrescar(); PC.aviso(i.nombre + ': ' + PC.num(n) + ' ' + i.unidad);
      } }]
    });
  });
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
