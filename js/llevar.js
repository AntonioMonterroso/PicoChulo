PC.minDeHora = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + b; };
PC.minAhora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
PC.horaMas = min => PC.horaDe(new Date(Date.now() + min * 60000));

PC.datosLlevar = (c, cambiar) => {
  const personal = PC.personalDe(c.suc);
  const st = { entrega: c.entrega || 'recoger', hora: c.horaEntrega || '', envio: c.envio != null && c.entrega === 'domicilio' ? c.envio : 15, repartidor: c.repartidor || 'externo' };
  const { v } = PC.ventana({
    titulo: 'Pedido para llevar', ancho: 540,
    clase: 'ventana-llevar',
    cuerpo: `<section class="ll-sec"><h3 class="ll-t"><span class="vp-n">1</span>¿Cómo se entrega?</h3>
      <div class="formas modos">
        <button class="forma ${st.entrega === 'recoger' ? 'activo' : ''}" data-ent="recoger" title="El cliente pasa a recoger">${PC.icono('bolsa')}<span>Pasa a recoger</span></button>
        <button class="forma ${st.entrega === 'domicilio' ? 'activo' : ''}" data-ent="domicilio" title="Se lo llevamos a su casa">${PC.icono('moto')}<span>A domicilio</span></button>
      </div></section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">2</span>¿De quién es?</h3>
      <div class="fila-campos">
        <label class="campo"><span>Nombre del cliente</span><input class="entrada" id="ll-nom" maxlength="40" value="${PC.esc(c.nombre)}" placeholder="Ej.: Don Carlos"></label>
        <label class="campo"><span>Teléfono (WhatsApp)</span><input class="entrada" id="ll-tel" inputmode="tel" maxlength="15" value="${PC.esc(c.tel)}" placeholder="5555 1234"></label>
      </div></section>
      <div id="ll-dom" class="ll-sec ${st.entrega === 'domicilio' ? '' : 'oculto'}"><h3 class="ll-t"><span class="vp-n">${PC.icono('moto')}</span>¿A dónde?</h3><div class="pila" style="gap:14px">
        <label class="campo"><span>Dirección</span><input class="entrada" id="ll-dir" maxlength="90" value="${PC.esc(c.dir || '')}" placeholder="Ej.: Colonia La Trinidad, 4a. calle 3-20"></label>
        <label class="campo"><span>Referencia (opcional)</span><input class="entrada" id="ll-ref" maxlength="80" value="${PC.esc(c.ref || '')}" placeholder="Ej.: portón negro, frente a la tienda"></label>
        <div class="fila-campos">
        <div class="campo"><span>Costo del envío</span>
          <div class="chips">${[0, 10, 15, 20].map(n => `<button class="chip ${st.envio === n ? 'activo' : ''}" data-env="${n}" title="${n ? 'Cobrar ' + PC.q(n) + ' de envío' : 'Envío gratis'}">${n ? PC.q(n) : 'Gratis'}</button>`).join('')}</div>
          <input class="entrada" id="ll-env" type="number" inputmode="decimal" min="0" step="1" value="${st.envio}" aria-label="Costo del envío en Q">
        </div>
        <label class="campo"><span>¿Quién lo lleva?</span><select class="entrada" id="ll-rep">
          <option value="externo" ${st.repartidor === 'externo' ? 'selected' : ''}>Repartidor de afuera (mototaxi o servicio)</option>
          ${personal.map(p => `<option value="${p.id}" ${st.repartidor === p.id ? 'selected' : ''}>${PC.esc(p.nombre)} · ${PC.esc(p.puesto)}</option>`).join('')}
        </select></label>
        </div>
      </div></div>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n" id="ll-num-h">${st.entrega === 'domicilio' ? 4 : 3}</span><span id="ll-hora-et">${st.entrega === 'domicilio' ? '¿Para qué hora lo quiere?' : '¿A qué hora pasa?'}</span></h3>
        <div class="chips">
          <button class="chip ${!st.hora ? 'activo' : ''}" data-h="" title="Lo antes posible">Lo antes posible</button>
          ${[15, 30, 60].map(n => `<button class="chip" data-h="${n}" title="Dentro de ${n === 60 ? 'una hora' : n + ' minutos'}">En ${n === 60 ? '1 hora' : n + ' min'}</button>`).join('')}
        </div>
        <label class="ll-exacta"><span>O a una hora exacta</span><input class="entrada" id="ll-hora" type="time" value="${st.hora}" aria-label="Hora exacta"></label>
      </section>
      <p class="ll-nota">${PC.icono('whatsapp')}<span>Con el teléfono se le avisa por WhatsApp cuando se recibe, cuando está listo y cuando va en camino.</span></p>`,
    botones: [
      { texto: 'Cancelar', clase: 'btn-sec' },
      { texto: 'Listo', icono: 'check', clase: 'btn-pri', accion: w => {
        const dir = PC.$('#ll-dir', w).value.trim();
        if (st.entrega === 'domicilio' && !dir) { PC.aviso('Escriba la dirección', 'error'); PC.$('#ll-dir', w).focus(); return false; }
        c.nombre = PC.$('#ll-nom', w).value.trim();
        c.tel = PC.$('#ll-tel', w).value.trim();
        c.entrega = st.entrega;
        c.horaEntrega = PC.$('#ll-hora', w).value;
        c.avisos = c.avisos || {};
        c.items = c.items.filter(it => !it.envio);
        if (st.entrega === 'domicilio') {
          c.dir = dir; c.ref = PC.$('#ll-ref', w).value.trim();
          c.envio = Math.max(0, parseFloat(PC.$('#ll-env', w).value) || 0);
          c.repartidor = PC.$('#ll-rep', w).value;
          if (c.envio > 0) c.items.push({ pid: 'envio', nombre: 'Envío a domicilio', precio: c.envio, cant: 1, nota: '', enviado: true, envio: true });
        } else { c.dir = ''; c.ref = ''; c.envio = 0; c.repartidor = null; }
        if (cambiar || c.tipo !== 'llevar') { c.tipo = 'llevar'; c.mesa = null; c.estado = c.estado || 'cocina'; }
        if (c.items.length || PC.db.cuentas.includes(c)) { PC.fijarCuenta(c); PC.guardar(); }
        if (PC.ruta() === 'caja') { PC.pintarProductos(); PC.pintarCuenta(); } else PC.refrescar();
      } }
    ]
  });
  const hora = PC.$('#ll-hora', v);
  PC.$$('[data-ent]', v).forEach(b => b.onclick = () => {
    st.entrega = b.dataset.ent;
    PC.$$('[data-ent]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#ll-dom', v).classList.toggle('oculto', st.entrega !== 'domicilio');
    PC.$('#ll-hora-et', v).textContent = st.entrega === 'domicilio' ? '¿Para qué hora lo quiere?' : '¿A qué hora pasa?';
    PC.$('#ll-num-h', v).textContent = st.entrega === 'domicilio' ? 4 : 3;
    if (st.entrega === 'domicilio') PC.$('#ll-dir', v).focus();
  });
  PC.$$('[data-h]', v).forEach(b => b.onclick = () => {
    PC.$$('[data-h]', v).forEach(x => x.classList.toggle('activo', x === b));
    hora.value = b.dataset.h ? PC.horaMas(Number(b.dataset.h)) : '';
  });
  hora.oninput = () => PC.$$('[data-h]', v).forEach(x => x.classList.toggle('activo', !hora.value && x.dataset.h === ''));
  PC.$$('[data-env]', v).forEach(b => b.onclick = () => {
    PC.$$('[data-env]', v).forEach(x => x.classList.toggle('activo', x === b));
    PC.$('#ll-env', v).value = b.dataset.env;
  });
  PC.$('#ll-env', v).oninput = e => PC.$$('[data-env]', v).forEach(x => x.classList.toggle('activo', Number(x.dataset.env) === Number(e.target.value)));
};

PC.textoEntrega = c => {
  if (c.tipo !== 'llevar') return '';
  if (c.entrega === 'domicilio') return 'A domicilio' + (c.horaEntrega ? ' · para las ' + c.horaEntrega : '');
  return c.horaEntrega ? 'Recoge a las ' + c.horaEntrega : 'Recoge lo antes posible';
};

PC.repartidorNombre = c => c.repartidor === 'externo' || !c.repartidor ? 'Repartidor de afuera' : (PC.persona(c.repartidor) || { nombre: '' }).nombre;

PC.mensajeLlevar = (c, tipo) => {
  const t = PC.q(PC.totalItems(c.items));
  const hola = '¡Hola' + (c.nombre ? ' ' + c.nombre.split(' ')[0] : '') + '!';
  const suc = PC.suc(c.suc).corto;
  if (tipo === 'recibido') return `${hola} Recibimos su pedido en Carnitas El Pico Chulo (${suc}). ${c.entrega === 'domicilio' ? 'Se lo llevamos a ' + c.dir + (c.horaEntrega ? ' a eso de las ' + c.horaEntrega : '') : c.horaEntrega ? 'Lo tenemos listo para las ' + c.horaEntrega : 'Se lo tenemos listo en unos minutos'}. Total: ${t}. ¡Gracias!`;
  if (tipo === 'camino') return `${hola} Su pedido de Carnitas El Pico Chulo ya va en camino. Total a pagar: ${t}${c.envio ? ' (incluye envío)' : ''}. ¡Buen provecho!`;
  return `${hola} Su pedido de Carnitas El Pico Chulo (${suc}) ya está listo. Total: ${t}. ¡Lo esperamos!`;
};

PC.avisarLlevar = (c, tipo) => {
  c.avisos = c.avisos || {};
  c.avisos[tipo] = PC.ahora();
  PC.guardar();
  PC.whatsapp(PC.mensajeLlevar(c, tipo), c.tel);
};

PC.avisarListo = c => PC.avisarLlevar(c, 'listo');

PC.tableroLlevar = lista => {
  const ahora = PC.minAhora();
  const cols = [['cocina', 'En cocina', 'cocina'], ['listo', 'Listo', 'check'], ['camino', 'En camino', 'moto']];
  const col = c => c.estado === 'listo' ? 'listo' : c.estado === 'camino' ? 'camino' : 'cocina';
  const orden = (a, b) => (a.horaEntrega || '99') .localeCompare(b.horaEntrega || '99') || a.abierta.localeCompare(b.abierta);
  const tarjeta = c => {
    const t = PC.totalItems(c.items);
    const dom = c.entrega === 'domicilio';
    const e = col(c);
    const av = c.avisos || {};
    let hora = '';
    let tarde = false;
    if (c.tipo === 'mostrador') hora = 'En espera hace ' + PC.hace(c.abierta);
    else if (e === 'camino') hora = 'Salió' + (av.camino ? ' a las ' + av.camino : '') + (c.horaEntrega ? ' · lo esperan a las ' + c.horaEntrega : '');
    else if (c.horaEntrega) {
      const d = PC.minDeHora(c.horaEntrega) - ahora;
      tarde = e === 'cocina' && d < 0;
      hora = `${dom ? 'Para las' : 'Recoge a las'} ${c.horaEntrega} · ${d >= 0 ? 'faltan ' + d + ' min' : e === 'cocina' ? '<b class="falto">atrasado ' + (-d) + ' min</b>' : 'lo esperan desde hace ' + (-d) + ' min'}`;
    } else hora = 'Lo antes posible · pidió hace ' + PC.hace(c.abierta);
    const bot = [];
    if (c.tel && !c.web && e === 'cocina' && !av.recibido) bot.push(`<button class="btn btn-sec btn-chico" data-wa="${c.id}" data-tipo="recibido" title="Avisarle por WhatsApp que ya recibimos su pedido">${PC.icono('whatsapp')}<span>Recibido</span></button>`);
    if (e === 'cocina') bot.push(`<button class="btn btn-sec btn-chico" data-listo="${c.id}" title="Marcar que ya está listo${c.tel && !dom && !c.web ? ' y avisarle por WhatsApp' : ''}">${PC.icono('check')}<span>Ya está listo</span></button>`);
    if (e === 'listo' && dom) bot.push(`<button class="btn btn-sec btn-chico" data-sale="${c.id}" title="Marcar que salió a entregar${c.tel && !c.web ? ' y avisarle por WhatsApp' : ''}">${PC.icono('moto')}<span>Salió a entregar</span></button>`);
    if (c.tel && !c.web && (e === 'camino' || (e === 'listo' && !dom))) bot.push(`<button class="btn btn-sec btn-chico" data-wa="${c.id}" data-tipo="${e === 'camino' ? 'camino' : 'listo'}" title="Volver a avisarle por WhatsApp">${PC.icono('whatsapp')}<span>Avisar</span></button>`);
    bot.push(`<button class="btn btn-pri btn-chico" data-abrir="${c.id}" title="Abrir el pedido en la caja para cobrarlo">${PC.icono('dinero')}<span>${e === 'camino' ? 'Cobrar al regresar' : e === 'listo' && !dom ? 'Cobrar y entregar' : 'Cobrar'}</span></button>`);
    return `<article class="tarjeta llevar ${tarde ? 'tarde' : ''}">
      <div class="fila"><h3>${PC.esc(c.tipo === 'mostrador' ? 'Mostrador en espera' : c.nombre || 'Sin nombre')}</h3>
        ${c.tipo === 'llevar' ? `<span class="etiqueta ${dom ? 'et-naranja' : 'et-gris'}">${PC.icono(dom ? 'moto' : 'bolsa')}${dom ? 'A domicilio' : 'Recoge'}</span>` : ''}
        ${c.web ? `<span class="etiqueta et-verde">${PC.icono('campana')}En línea</span>` : ''}
        ${c.tipo === 'llevar' ? `<button class="btn-icono" data-datos="${c.id}" title="Cambiar nombre, teléfono, hora o dirección" aria-label="Editar datos">${PC.icono('lapiz')}</button>` : ''}</div>
      <p>${PC.icono('reloj')}${hora}</p>
      ${dom ? `<p>${PC.icono('mapa')}${PC.esc(c.dir)}${c.ref ? ' · ' + PC.esc(c.ref) : ''}</p><p>${PC.icono('moto')}${PC.esc(PC.repartidorNombre(c))} · envío ${c.envio ? PC.q(c.envio) : 'gratis'}</p>` : ''}
      ${c.web && PC.webPagoCuenta ? `<p>${PC.icono(c.pagoWeb === 'tarjeta' ? 'tarjeta' : c.pagoWeb === 'transferencia' ? 'banco' : 'dinero')}${PC.esc(PC.webPagoCuenta(c))}</p>` : ''}
      ${dom && c.lat && PC.urlMaps ? `<div class="fila llevar-ir"><a class="btn btn-sec btn-chico" href="${PC.urlMaps(c.lat, c.lng)}" target="_blank" rel="noopener" title="Abrir la ruta en Google Maps">${PC.icono('mapa')}<span>Google Maps</span></a><a class="btn btn-sec btn-chico" href="${PC.urlWaze(c.lat, c.lng)}" target="_blank" rel="noopener" title="Abrir la ruta en Waze">${PC.icono('moto')}<span>Waze</span></a></div>` : ''}
      <p class="llevar-items">${c.items.filter(i => !i.envio).map(i => i.cant + ' ' + PC.esc(i.nombre)).join(' · ')}</p>
      ${!c.web && (av.recibido || av.listo || av.camino) ? `<div class="avisos-wa">${[['recibido', 'Recibido'], ['listo', 'Listo'], ['camino', 'En camino']].filter(([k]) => av[k]).map(([k, n]) => `<span title="Avisado por WhatsApp a las ${av[k]}">${PC.icono('whatsapp')}${n} ${av[k]}</span>`).join('')}</div>` : ''}
      <div class="fila"><strong class="llevar-total">${PC.q(t)}</strong>${c.tel ? `<span class="tenue">Tel. ${PC.esc(c.tel)}</span>` : ''}</div>
      <div class="fila llevar-botones">${bot.join('')}</div>
    </article>`;
  };
  return `<div class="tablero">${cols.map(([id, n, ic]) => {
    const cs = lista.filter(c => col(c) === id).sort(orden);
    return `<div class="tablero-col"><h3 class="tablero-tit">${PC.icono(ic)}<span>${n}</span><span class="etiqueta et-gris">${cs.length}</span></h3>${cs.length ? cs.map(tarjeta).join('') : `<p class="tablero-vacio">${id === 'camino' ? 'Ningún pedido en la calle' : 'Nada por aquí'}</p>`}</div>`;
  }).join('')}</div>`;
};

PC.conectarTablero = cont => {
  const de = id => PC.db.cuentas.find(x => x.id === id);
  PC.$$('[data-listo]', cont).forEach(b => b.onclick = () => {
    const c = de(b.dataset.listo);
    c.estado = 'listo'; PC.listosCuenta(c); PC.refrescar();
    if (c.tel && !c.web && c.entrega !== 'domicilio') PC.avisarLlevar(c, 'listo'); else PC.aviso(c.web ? 'Pedido listo: el cliente ya lo ve en su celular' : 'Pedido listo');
  });
  PC.$$('[data-sale]', cont).forEach(b => b.onclick = () => {
    const c = de(b.dataset.sale);
    c.estado = 'camino'; c.avisos = c.avisos || {};
    if (!c.tel || c.web) c.avisos.camino = PC.ahora();
    PC.refrescar();
    if (c.tel && !c.web) PC.avisarLlevar(c, 'camino'); else PC.aviso(c.web ? 'Salió a entregar: el cliente ya lo ve en su celular' : 'Salió a entregar');
    PC.pintarVista();
  });
  PC.$$('[data-wa]', cont).forEach(b => b.onclick = () => { PC.avisarLlevar(de(b.dataset.wa), b.dataset.tipo); PC.pintarVista(); });
  PC.$$('[data-datos]', cont).forEach(b => b.onclick = () => PC.datosLlevar(de(b.dataset.datos)));
  PC.$$('[data-abrir]', cont).forEach(b => b.onclick = () => PC.abrirCuenta(de(b.dataset.abrir)));
};

PC.llamadas = () => { try { return JSON.parse(localStorage.getItem(PC.CLAVE_LLAMADAS) || '[]'); } catch (e) { return []; } };
PC.guardarLlamadas = l => { try { localStorage.setItem(PC.CLAVE_LLAMADAS, JSON.stringify(l.slice(-80))); } catch (e) {} };
PC.pendientes = suc => PC.llamadas().filter(l => l.suc === suc && !l.atendida);

PC.semillaLlamadas = () => PC.guardarLlamadas([
  { id: PC.id('ll'), suc: 'centro', mesa: 7, tipo: 'mesero', iso: new Date(Date.now() - 70000).toISOString(), atendida: false }
]);

PC.atenderLlamada = id => {
  const l = PC.llamadas();
  const x = l.find(y => y.id === id);
  if (x) { x.atendida = true; x.atendio = PC.ahora(); }
  PC.guardarLlamadas(l);
};

PC.llegaronLlamadas = () => {
  const suc = PC.sucActual();
  PC.estado.llamadasVistas = PC.estado.llamadasVistas || {};
  const nuevas = PC.pendientes(suc).filter(l => !PC.estado.llamadasVistas[l.id] && Date.now() - new Date(l.iso).getTime() < 60000);
  nuevas.forEach(l => {
    PC.estado.llamadasVistas[l.id] = true;
    if (l.tipo === 'cuenta') { const c = PC.db.cuentas.find(k => k.suc === suc && k.tipo === 'mesa' && k.mesa === l.mesa); if (c) { c.pidioCuenta = true; PC.guardar(); } }
    PC.aviso('Mesa ' + l.mesa + (l.tipo === 'cuenta' ? ' pide la cuenta' : l.tipo === 'pedido' ? ' mandó su comanda' : ' llama al mesero'));
  });
  PC.pintarBarra();
  if (PC.ruta() === 'caja' && !PC.modoMesero()) PC.pintarAbiertas();
  if (PC.mapaAbierto) PC.mapaAbierto();
};

PC.bannerLlamadas = suc => {
  const pend = PC.pendientes(suc);
  if (!pend.length) return '';
  return `<div class="llamadas" role="status">${pend.map(l => {
    const c = PC.db.cuentas.find(k => k.suc === suc && k.tipo === 'mesa' && k.mesa === l.mesa);
    if (l.tipo === 'pedido') {
      const n = l.items.reduce((a, i) => a + i.cant, 0);
      return `<div class="llamada pedido">
      ${PC.icono('lista')}
      <span><b>Mesa ${l.mesa}</b> mandó su comanda · ${n} ${n === 1 ? 'cosa' : 'cosas'} · ${PC.q(PC.totalItems(l.items))} <span class="tenue">· ${PC.hace(l.iso)}</span></span>
      <button class="btn btn-pri btn-chico" data-pedido="${l.id}" title="Ver lo que pidió la mesa ${l.mesa} y mandarlo a cocina">${PC.icono('ojo')}<span>Revisar</span></button>
    </div>`;
    }
    return `<div class="llamada ${l.tipo}">
      ${PC.icono(l.tipo === 'cuenta' ? 'dinero' : 'campana')}
      <span><b>Mesa ${l.mesa}</b> ${l.tipo === 'cuenta' ? 'pide la cuenta' : 'llama al mesero'} <span class="tenue">· ${PC.hace(l.iso)}</span></span>
      ${l.tipo === 'cuenta' && c && !PC.modoMesero() ? `<button class="btn btn-sec btn-chico" data-llc="${l.id}" data-k="${c.id}" title="Imprimir la cuenta de la mesa ${l.mesa}">${PC.icono('impresora')}<span>Imprimir cuenta</span></button>` : ''}
      <button class="btn btn-pri btn-chico" data-atender="${l.id}" title="Quitar el aviso: ya se atendió">${PC.icono('check')}<span>Ya voy</span></button>
    </div>`;
  }).join('')}</div>`;
};

PC.conectarLlamadas = cont => {
  PC.$$('[data-pedido]', cont).forEach(b => b.onclick = () => PC.revisarPedido(b.dataset.pedido));
  PC.$$('[data-atender]', cont).forEach(b => b.onclick = () => { PC.atenderLlamada(b.dataset.atender); PC.pintarBarra(); PC.pintarVista(); });
  PC.$$('[data-llc]', cont).forEach(b => b.onclick = () => {
    const c = PC.db.cuentas.find(k => k.id === b.dataset.k);
    PC.atenderLlamada(b.dataset.llc);
    c.pidioCuenta = true; PC.refrescar(); PC.pintarBarra();
    PC.mostrarTicket('Cuenta de la mesa ' + c.mesa, PC.ticketPrecuenta(c));
  });
};

PC.revisarPedido = id => {
  const l0 = PC.llamadas().find(x => x.id === id);
  if (!l0 || l0.atendida) { PC.aviso('Esa comanda ya se atendió'); PC.pintarVista(); return; }
  const items = l0.items.map(i => ({ ...i }));
  const filas = () => items.length ? items.map((i, n) => `<div class="rp-fila">
      <div class="rp-cant"><button class="btn-icono" data-menos="${n}" title="Uno menos" aria-label="Uno menos de ${PC.esc(i.nombre)}">${PC.icono('menos')}</button><b>${i.cant}</b><button class="btn-icono" data-mas="${n}" title="Uno más" aria-label="Uno más de ${PC.esc(i.nombre)}">${PC.icono('mas')}</button></div>
      <span>${PC.esc(i.nombre)}</span><b class="num">${PC.q(i.precio * i.cant)}</b>
    </div>`).join('') + `<div class="rp-total"><span>Total</span><b class="num">${PC.q(PC.totalItems(items))}</b></div>` : '<p class="nota-suave">Ya no queda nada en la comanda.</p>';
  const { v } = PC.ventana({
    titulo: 'Comanda de la mesa ' + l0.mesa, ancho: 480, clase: 'rev-pedido',
    cuerpo: `<p class="nota-suave">La mandó la mesa desde el QR ${PC.hace(l0.iso)}. Puede cambiar cantidades antes de mandarla.</p>
      <div class="rp-lista" id="rp-lista">${filas()}</div>
      ${l0.nota ? `<p class="rp-nota">${PC.icono('lapiz')}<span>${PC.esc(l0.nota)}</span></p>` : ''}`,
    botones: [
      { texto: 'No mandar', icono: 'x', titulo: 'Quitar la comanda sin mandarla; pase a la mesa', accion: () => {
        const l = PC.llamadas(); const x = l.find(y => y.id === id);
        if (x) { x.atendida = true; x.estado = 'rechazado'; x.atendio = PC.ahora(); x.atendioIso = new Date().toISOString(); }
        PC.guardarLlamadas(l); PC.pintarBarra(); PC.pintarVista(); PC.aviso('Comanda quitada: pase a la mesa ' + l0.mesa);
      } },
      { texto: 'Mandar a cocina', icono: 'cocina', clase: 'btn-pri', titulo: 'Agregar a la cuenta de la mesa y mandar a cocina', accion: () => {
        if (!items.length) { PC.aviso('No queda nada que mandar', 'error'); return false; }
        const l = PC.llamadas(); const x = l.find(y => y.id === id);
        if (!x || x.atendida) { PC.aviso('Esa comanda ya se atendió'); PC.pintarVista(); return; }
        let c = PC.db.cuentas.find(k => k.suc === x.suc && k.tipo === 'mesa' && k.mesa === x.mesa);
        if (!c) { c = PC.nuevaCuenta('mesa', { mesa: x.mesa, suc: x.suc }); PC.db.cuentas.push(c); }
        const nuevos = items.map((i, n) => ({ pid: i.pid, nombre: i.nombre, precio: i.precio, cant: i.cant, nota: n === 0 && x.nota ? x.nota : '', enviado: true, desdeMesa: true }));
        c.items.push(...nuevos);
        const k = PC.crearComanda(c, nuevos);
        k.quien = 'Desde la mesa' + (k.quien ? ' · ' + k.quien : '');
        x.atendida = true; x.estado = 'cocina'; x.comanda = k.id; x.atendio = PC.ahora();
        PC.guardar(); PC.guardarLlamadas(l);
        PC.pintarBarra(); PC.pintarVista(); if (PC.mapaAbierto) PC.mapaAbierto();
        PC.aviso('Mesa ' + x.mesa + ': mandado a cocina', 'ok');
      } }
    ]
  });
  const lista = PC.$('#rp-lista', v);
  lista.onclick = e => {
    const b = e.target.closest('[data-mas],[data-menos]');
    if (!b) return;
    const n = +(b.dataset.mas ?? b.dataset.menos);
    if (b.dataset.mas !== undefined) items[n].cant++;
    else if (--items[n].cant <= 0) items.splice(n, 1);
    lista.innerHTML = filas();
  };
};

PC.qrSVG = (texto, tam, color) => {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, 'M');
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" width="${tam}" height="${tam}" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="${color || '#2E1D10'}"/></svg>`;
};

PC.urlMenu = (suc, mesa) => new URL('menu.html?s=' + suc + (mesa ? '&m=' + mesa : ''), location.href).href;
PC.wifiQR = w => 'WIFI:T:WPA;S:' + w.red.replace(/([\\;,:"])/g, '\\$1') + ';P:' + w.clave.replace(/([\\;,:"])/g, '\\$1') + ';;';

PC.tarjetaMesa = (suc, m) => {
  const w = PC.db.ajustes.wifi[suc];
  return `<div class="tarjeta-mesa">
    <div class="tm-cab"><img src="img/logo-320.png" alt=""><div><b>El Pico Chulo</b><small>Carnitas estilo Michoacán</small></div><span class="tm-num">Mesa<b>${m}</b></span></div>
    <div class="tm-qr">${PC.qrSVG(PC.urlMenu(suc, m), 150)}</div>
    <p class="tm-txt">Menú · llamar al mesero · pedir la cuenta</p>
    ${w && w.red ? `<div class="tm-wifi">${PC.qrSVG(PC.wifiQR(w), 62)}<div><small>Wifi</small><b>${PC.esc(w.red)}</b><small>Clave</small><b>${PC.esc(w.clave)}</b></div></div>` : ''}
  </div>`;
};

PC.tarjetasQR = () => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const pintar = v => {
    const w = PC.db.ajustes.wifi[suc] || { red: '', clave: '' };
    PC.$('#tq-wifi', v).innerHTML = `${PC.icono('wifi')}<span>Wifi de ${PC.esc(s.corto)}: <b>${PC.esc(w.red || 'sin wifi')}</b>${w.clave ? ' · clave <b>' + PC.esc(w.clave) + '</b>' : ''}</span><button class="btn-icono" id="tq-edit" title="Cambiar el nombre y la clave del wifi" aria-label="Editar wifi">${PC.icono('lapiz')}</button>`;
    PC.$('#tq-grid', v).innerHTML = Array.from({ length: s.mesas }, (_, k) => k + 1).map(m => `<div class="tq-item">${PC.tarjetaMesa(suc, m)}<a class="btn btn-sec btn-chico" href="${PC.urlMenu(suc, m)}" target="_blank" rel="noopener" title="Abrir lo que ve el cliente de la mesa ${m}">${PC.icono('qr')}<span>Probar la mesa ${m}</span></a></div>`).join('');
    PC.$('#tq-edit', v).onclick = () => PC.ventana({
      titulo: 'Wifi de ' + s.corto, ancho: 420,
      cuerpo: `<label class="campo"><span>Nombre de la red</span><input class="entrada" id="wf-red" maxlength="32" value="${PC.esc(w.red)}"></label><label class="campo"><span>Clave</span><input class="entrada" id="wf-cl" maxlength="40" value="${PC.esc(w.clave)}"></label><p class="nota-suave">Deje el nombre vacío si no quiere que salga el wifi en las tarjetas.</p>`,
      botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: x => { PC.db.ajustes.wifi[suc] = { red: PC.$('#wf-red', x).value.trim(), clave: PC.$('#wf-cl', x).value.trim() }; PC.guardar(); pintar(v); PC.aviso('Wifi guardado'); } }]
    });
  };
  PC.ventana({
    titulo: 'Tarjetas QR de las mesas', ancho: 980,
    cuerpo: `
      <div class="diferencia neutro tq-wifi" id="tq-wifi"></div>
      <div class="tq-grid" id="tq-grid"></div>`,
    botones: [
      { texto: 'Cerrar', clase: 'btn-sec' },
      { texto: 'Imprimir las ' + s.mesas, icono: 'impresora', clase: 'btn-pri', titulo: 'Imprimir todas las tarjetas en hojas tamaño carta', accion: () => { PC.imprimirHoja(Array.from({ length: s.mesas }, (_, k) => PC.tarjetaMesa(suc, k + 1)).join('')); return false; } }
    ],
    alAbrir: v => pintar(v)
  });
};

PC.imprimirHoja = html => {
  let st = PC.$('#estilo-papel');
  if (!st) { st = document.createElement('style'); st.id = 'estilo-papel'; document.head.appendChild(st); }
  st.textContent = '@page { size: letter; margin: 12mm; }';
  PC.$('#impresion').innerHTML = `<div class="hoja-tarjetas">${html}</div>`;
  setTimeout(() => window.print(), 120);
};
