PC.pintarMapa = cont => {
  const suc = PC.sucActual();
  const s = PC.suc(suc);
  const cuentas = PC.db.cuentas.filter(c => c.suc === suc);
  const mesas = cuentas.filter(c => c.tipo === 'mesa');
  const llevar = cuentas.filter(c => c.tipo === 'llevar');
  const mostrador = cuentas.filter(c => c.tipo === 'mostrador');
  const abiertoQ = cuentas.reduce((a, c) => a + PC.totalItems(c.items), 0);
  const ocupadas = mesas.length;
  const llamadas = PC.pendientes(suc);
  cont.innerHTML = `
    <div class="fila mapa-cab"><span class="tenue">${ocupadas} de ${s.mesas} ocupadas · ${PC.q(abiertoQ)} por cobrar</span>
      <button class="btn btn-sec btn-chico" id="tarjetas-qr" title="Ver e imprimir las tarjetas con el QR del menú y del wifi">${PC.icono('qr')}<span>Tarjetas QR</span></button></div>
    <div class="mesas-grid" id="mesas">
      ${Array.from({ length: s.mesas }, (_, k) => k + 1).map(m => {
        const c = mesas.find(x => x.mesa === m);
        const llama = llamadas.find(l => l.mesa === m);
        const globo = llama ? `<span class="globo-mesa ${llama.tipo}" title="${llama.tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama al mesero'}">${PC.icono(llama.tipo === 'cuenta' ? 'dinero' : 'campana')}</span>` : '';
        if (!c) return `<button class="mesa libre ${llama ? 'llama' : ''}" data-libre="${m}" title="Abrir la mesa ${m}">${globo}<span class="num">${m}</span><span class="estado etiqueta et-verde">Libre</span><span class="monto">${PC.icono('mas')} Abrir mesa</span></button>`;
        const t = PC.totalItems(c.items);
        const n = c.items.reduce((a, i) => a + i.cant, 0);
        const at = PC.persona(c.atendio);
        const sin = c.items.filter(i => !i.enviado).length;
        return `<div class="mesa ${c.pidioCuenta ? 'cuenta-pedida' : 'ocupada'} ${llama ? 'llama' : ''}" data-cuenta="${c.id}" role="button" tabindex="0" title="Abrir la cuenta de la mesa ${m}">
          ${globo}<span class="num">${m}</span>
          <span class="estado etiqueta ${c.pidioCuenta ? 'et-rojo' : 'et-naranja'}">${c.pidioCuenta ? 'Pidió la cuenta' : 'Comiendo'}</span>
          <span class="det">${PC.icono('reloj')}${PC.hace(c.abierta)}${at ? ' · ' + PC.esc(at.nombre) : ''}</span>
          <span class="det">${PC.icono('taco')}<span>${n} ${n === 1 ? 'producto' : 'productos'}${sin ? ' · <b style="color:var(--rojo)">' + sin + ' sin mandar</b>' : ''}</span></span>
          <span class="monto">${PC.q(t)}</span>
          <div class="mesa-acc">
            <button class="btn btn-sec" data-mover="${c.id}" title="Pasar esta cuenta a otra mesa libre">${PC.icono('mover')}<span>Mover</span></button>
            <button class="btn btn-sec" data-juntar="${c.id}" title="Juntar esta cuenta con otra mesa">${PC.icono('juntar')}<span>Juntar</span></button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <section class="seccion">
      <div class="fila-tit"><span class="cinta">${PC.icono('bolsa')}Para llevar y a domicilio</span><span class="tenue">${llevar.length + mostrador.length} ${llevar.length + mostrador.length === 1 ? 'pedido' : 'pedidos'} · ${llevar.filter(c => c.entrega === 'domicilio').length} a domicilio</span></div>
      ${PC.tableroLlevar([...llevar, ...mostrador])}
    </section>`;

  PC.$$('[data-libre]', cont).forEach(b => b.onclick = () => {
    const c = PC.nuevaCuenta('mesa', { mesa: Number(b.dataset.libre), abrio: PC.usuario().id });
    PC.db.cuentas.push(c); PC.guardar();
    PC.abrirCuenta(c);
  });
  PC.$$('[data-cuenta]', cont).forEach(el => {
    const abrir = e => { if (e.target.closest('button')) return; PC.abrirCuenta(PC.db.cuentas.find(x => x.id === el.dataset.cuenta)); };
    el.onclick = abrir;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(e); } };
  });
  PC.conectarTablero(cont);
  PC.conectarLlamadas(cont);
  PC.$('#tarjetas-qr').onclick = PC.tarjetasQR;
  PC.$$('[data-mover]', cont).forEach(b => b.onclick = () => {
    const c = PC.db.cuentas.find(x => x.id === b.dataset.mover);
    const antes = c.mesa;
    PC.ventana({
      titulo: 'Mover la mesa ' + antes + ' a…', ancho: 500,
      cuerpo: `<div class="mesas-grid" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr))">${Array.from({ length: s.mesas }, (_, k) => k + 1).filter(m => !PC.mesasOcupadas(suc).includes(m)).map(m => `<button class="mesa libre" style="min-height:84px;align-items:center;justify-content:center" data-m="${m}" title="Mover a la mesa ${m}"><span class="num">${m}</span></button>`).join('') || '<p class="vacio">No hay mesas libres</p>'}</div>`,
      alAbrir: (v, cerrar) => PC.$$('[data-m]', v).forEach(x => x.onclick = () => { c.mesa = Number(x.dataset.m); cerrar(); PC.refrescar(); PC.aviso('Mesa ' + antes + ' pasó a la ' + c.mesa); })
    });
  });
  PC.$$('[data-juntar]', cont).forEach(b => b.onclick = () => {
    const c = PC.db.cuentas.find(x => x.id === b.dataset.juntar);
    const otras = mesas.filter(x => x !== c);
    PC.ventana({
      titulo: 'Juntar la mesa ' + c.mesa + ' con…', ancho: 500,
      cuerpo: otras.length ? `<p class="texto-ventana">Todo lo de la mesa ${c.mesa} pasa a la mesa que elija.</p><div class="mesas-grid" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr))">${otras.map(o => `<button class="mesa ocupada" style="min-height:84px;align-items:center;justify-content:center" data-m="${o.id}" title="Juntar con la mesa ${o.mesa}"><span class="num">${o.mesa}</span><span class="det">${PC.q(PC.totalItems(o.items))}</span></button>`).join('')}</div>` : '<p class="vacio">No hay otra mesa abierta para juntar</p>',
      alAbrir: (v, cerrar) => PC.$$('[data-m]', v).forEach(x => x.onclick = () => {
        const d = PC.db.cuentas.find(k => k.id === x.dataset.m);
        d.items.push(...c.items);
        PC.db.cuentas = PC.db.cuentas.filter(k => k !== c);
        cerrar(); PC.refrescar(); PC.aviso('Mesa ' + c.mesa + ' junta con la ' + d.mesa);
      })
    });
  });
};
