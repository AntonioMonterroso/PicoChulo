(() => {
  const q = new URLSearchParams(location.search);
  const suc = PC.suc(q.get('s')) ? q.get('s') : 'centro';
  const s = PC.suc(suc);
  const mesa = Math.min(s.mesas, Math.max(0, parseInt(q.get('m'), 10) || 0)) || null;
  const leerDb = () => { try { return JSON.parse(localStorage.getItem(PC.CLAVE) || 'null'); } catch (e) { return null; } };
  const db = leerDb();
  const productos = (db && db.productos) || PC.PRODUCTOS;
  const prod = id => productos.find(p => p.id === id);
  const wifi = (db && db.ajustes && db.ajustes.wifi && db.ajustes.wifi[suc]) || PC.WIFI[suc];
  const tema = () => document.documentElement.getAttribute('data-tema');
  const CLAVE_C = 'picochulo.comanda.' + suc + '.' + mesa;

  let carrito = {};
  try { carrito = JSON.parse(sessionStorage.getItem(CLAVE_C) || '{}'); } catch (e) { carrito = {}; }
  Object.keys(carrito).forEach(k => { if (!prod(k) || prod(k).libre || !(carrito[k] > 0)) delete carrito[k]; });
  let nota = '';
  const guardarC = () => { try { sessionStorage.setItem(CLAVE_C, JSON.stringify(carrito)); } catch (e) {} };
  const lineas = () => Object.keys(carrito).map(k => { const p = prod(k); return { pid: p.id, nombre: p.nombre, precio: p.precio, cant: carrito[k] }; });
  const cuantos = () => Object.values(carrito).reduce((a, n) => a + n, 0);

  const leer = () => { try { return JSON.parse(localStorage.getItem(PC.CLAVE_LLAMADAS) || '[]'); } catch (e) { return []; } };
  const reciente = tipo => leer().filter(l => l.suc === suc && l.mesa === mesa && l.tipo === tipo && !l.atendida && Date.now() - new Date(l.iso).getTime() < 120000).pop();

  const ultimoPedido = () => {
    const l = leer().filter(x => x.suc === suc && x.mesa === mesa && x.tipo === 'pedido' && Date.now() - new Date(x.iso).getTime() < 4 * 3600000).pop();
    if (!l) return null;
    let paso = 1;
    if (l.estado === 'rechazado') {
      if (Date.now() - new Date(l.atendioIso || l.iso).getTime() > 20 * 60000) return null;
      return { l, paso: -1 };
    }
    if (l.estado === 'cocina') {
      paso = 2;
      const d = leerDb();
      const k = d && (d.comandas || []).find(m => m.id === l.comanda);
      if (k && k.listo) {
        if (Date.now() - new Date(k.listo).getTime() > 30 * 60000) return null;
        paso = 3;
      }
    }
    return { l, paso };
  };

  const control = p => {
    if (p.libre) return '<span class="mq-ctl"></span>';
    const n = carrito[p.id] || 0;
    return n
      ? `<span class="mq-ctl"><button class="mq-b" data-menos="${p.id}" title="Uno menos" aria-label="Uno menos de ${PC.esc(p.nombre)}">${PC.icono('menos')}</button><b>${n}</b><button class="mq-b" data-mas="${p.id}" title="Uno más" aria-label="Uno más de ${PC.esc(p.nombre)}">${PC.icono('mas')}</button></span>`
      : `<span class="mq-ctl"><button class="mq-b mq-b-sola" data-mas="${p.id}" title="Apuntar en la comanda" aria-label="Apuntar ${PC.esc(p.nombre)} en la comanda">${PC.icono('mas')}</button></span>`;
  };

  const pintar = () => {
    document.getElementById('menu-qr').innerHTML = `
      <header class="mq-cab">
        <img src="img/logo-320.png" alt="Carnitas El Pico Chulo" width="74" height="64">
        <div class="mq-marca"><h1>El Pico Chulo</h1><p>Carnitas estilo Michoacán · ${PC.esc(s.corto)}</p></div>
        ${mesa ? `<span class="mq-mesa">Mesa<b>${mesa}</b></span>` : ''}
        <button class="btn-icono" id="mq-tema" title="Cambiar a modo ${tema() === 'oscuro' ? 'claro' : 'oscuro'}" aria-label="Cambiar tema">${PC.icono(tema() === 'oscuro' ? 'sol' : 'luna')}</button>
      </header>
      <div class="zigzag" aria-hidden="true"></div>
      <nav class="mq-cats" aria-label="Partes del menú">${PC.CATEGORIAS.map(c => `<a class="chip" href="#c-${c.id}">${PC.icono(c.icono)}<span>${c.nombre}</span></a>`).join('')}</nav>
      <main class="mq-cuerpo">
        ${mesa ? '<p class="mq-guia">Toque + para apuntar en su comanda. El mesero la revisa y la manda a la cocina.</p>' : ''}
        ${PC.CATEGORIAS.map(c => `<section class="mq-sec" id="c-${c.id}">
          <h2>${PC.icono(c.icono)}<span>${c.nombre}</span></h2>
          <ul class="mq-lista ${mesa ? 'pide' : ''}">${productos.filter(p => p.cat === c.id).map(p => `<li data-fila="${p.id}">
            <span class="mq-nom">${PC.esc(p.libre ? 'Por peso o por monto' : p.nombre)}${p.libre ? `<small>${mesa ? 'Pídaselo al mesero: «deme Q 40 de carnitas»' : 'Le despachamos lo que guste: «deme Q 40 de carnitas»'}</small>` : p.libras ? '<small>Con tortillas, cebolla, cilantro, limón y salsa</small>' : ''}</span>
            <span class="mq-pun" aria-hidden="true"></span>
            <b class="mq-pre">${p.libre ? PC.q(p.precio) + ' lb' : PC.q(p.precio)}</b>
            ${mesa ? control(p) : ''}
          </li>`).join('')}</ul>
        </section>`).join('')}
        ${wifi && wifi.red ? `<section class="mq-wifi tarjeta">
          ${PC.icono('wifi')}
          <div><small>Wifi</small><b>${PC.esc(wifi.red)}</b><small>Clave</small><b>${PC.esc(wifi.clave)}</b></div>
          <button class="btn btn-sec btn-chico" id="mq-copiar" title="Copiar la clave del wifi">${PC.icono('copiar')}<span>Copiar clave</span></button>
        </section>` : ''}
        <p class="mq-nota">Precios de ejemplo, por confirmar. ${PC.esc(s.nombre)} · ${PC.esc(s.dir)}.</p>
      </main>
      ${mesa ? '<div class="mq-dock" id="mq-dock"></div>' : ''}`;
    document.getElementById('mq-tema').onclick = () => {
      const n = tema() === 'oscuro' ? 'claro' : 'oscuro';
      sessionStorage.setItem('picochulo.menu.tema', n);
      document.documentElement.setAttribute('data-tema', n);
      const y = window.scrollY;
      pintar();
      window.scrollTo(0, y);
    };
    const cp = document.getElementById('mq-copiar');
    if (cp) cp.onclick = async () => {
      try { await navigator.clipboard.writeText(wifi.clave); PC.aviso('Clave copiada'); } catch (e) { PC.aviso('La clave es ' + wifi.clave); }
    };
    if (mesa) {
      document.querySelector('.mq-cuerpo').onclick = e => {
        const b = e.target.closest('[data-mas],[data-menos]');
        if (!b) return;
        const id = b.dataset.mas || b.dataset.menos;
        cambiar(id, b.dataset.mas ? 1 : -1);
        const nb = document.querySelector(`[data-fila="${id}"] [data-${b.dataset.menos && carrito[id] ? 'menos' : 'mas'}]`);
        if (nb) nb.focus({ preventScroll: true });
      };
      pintarDock();
    }
  };

  const cambiar = (id, d) => {
    carrito[id] = (carrito[id] || 0) + d;
    if (carrito[id] <= 0) delete carrito[id];
    guardarC();
    const c = document.querySelector(`[data-fila="${id}"] .mq-ctl`);
    if (c) c.outerHTML = control(prod(id));
    if (document.getElementById('mq-libreta')) pintarLibreta();
    pintarDock();
  };

  const PASOS = [['Recibida', 'El mesero la revisa'], ['En cocina', 'Ya la están preparando'], ['Lista', 'Ya se la llevan']];

  const pintarDock = () => {
    const dock = document.getElementById('mq-dock');
    if (!dock) return;
    const up = ultimoPedido();
    const n = cuantos();
    const estado = !up ? '' : up.paso === -1
      ? `<div class="mq-estado no">${PC.icono('campana')}<span><b>Su comanda no se mandó</b><small>El mesero pasa a su mesa.</small></span></div>`
      : `<div class="mq-estado" role="status"><small class="mq-est-tit">Su comanda</small><ol>${PASOS.map(([t, d], i) => {
          const k = i + 1, hecho = k < up.paso || up.paso === 3;
          return `<li class="${hecho ? 'hecho' : ''} ${k === up.paso ? 'ahora' : ''}"><i>${hecho ? PC.icono('check') : k}</i><span><b>${t}</b>${k === up.paso ? `<small>${d}</small>` : ''}</span></li>`;
        }).join('')}</ol></div>`;
    dock.innerHTML = estado + (n
      ? `<button class="mq-barra" id="mq-ver" title="Ver la comanda y mandarla">
          <span class="mq-barra-ico">${PC.icono('lista')}<i>${n}</i></span>
          <span class="mq-barra-txt"><small>Su comanda · Mesa ${mesa}</small><b>${PC.q(PC.totalItems(lineas()))}</b></span>
          <span class="btn btn-pri">Ver y mandar</span>
        </button>`
      : `<div class="mq-botones">
          <button class="btn btn-sec btn-grande" id="mq-mesero" title="Avisarle al mesero que lo necesita">${PC.icono('campana')}<span>Llamar al mesero</span></button>
          <button class="btn btn-pri btn-grande" id="mq-cuenta" title="Pedir la cuenta de la mesa ${mesa}">${PC.icono('dinero')}<span>Pedir la cuenta</span></button>
        </div>`);
    document.body.style.setProperty('--dock', dock.offsetHeight + 'px');
    if (n) document.getElementById('mq-ver').onclick = abrirLibreta;
    else { boton('mesero'); boton('cuenta'); }
  };

  const esc = e => { if (e.key === 'Escape') cerrarLibreta(); };

  const abrirLibreta = () => {
    if (document.getElementById('mq-libreta')) return;
    const f = document.createElement('div');
    f.className = 'mq-hoja-fondo';
    f.innerHTML = '<section class="mq-libreta" id="mq-libreta" role="dialog" aria-modal="true" aria-label="Su comanda"></section>';
    document.body.appendChild(f);
    document.body.classList.add('mq-quieto');
    f.addEventListener('mousedown', e => { if (e.target === f) cerrarLibreta(); });
    document.addEventListener('keydown', esc);
    pintarLibreta();
  };

  const cerrarLibreta = () => {
    const f = document.querySelector('.mq-hoja-fondo');
    if (!f || f.classList.contains('sale')) return;
    document.removeEventListener('keydown', esc);
    f.classList.add('sale');
    document.body.classList.remove('mq-quieto');
    setTimeout(() => f.remove(), 200);
  };

  const pintarLibreta = () => {
    const el = document.getElementById('mq-libreta');
    if (!el) return;
    const ls = lineas();
    if (!ls.length) { cerrarLibreta(); return; }
    const h = new Date();
    el.innerHTML = `
      <header class="lb-cab">
        <div><span class="lb-tit">Comanda</span><small>${PC.esc(s.corto)} · ${PC.pad(h.getHours())}:${PC.pad(h.getMinutes())}</small></div>
        <span class="lb-mesa">Mesa ${mesa}</span>
        <button class="btn-icono" id="lb-cerrar" title="Seguir viendo el menú" aria-label="Cerrar la comanda">${PC.icono('x')}</button>
      </header>
      <div class="lb-hoja">
        <ul class="lb-lista">${ls.map(i => `<li>
          <span class="lb-cant"><button class="mq-b" data-lmenos="${i.pid}" title="Uno menos" aria-label="Uno menos de ${PC.esc(i.nombre)}">${PC.icono('menos')}</button><b>${i.cant}</b><button class="mq-b" data-lmas="${i.pid}" title="Uno más" aria-label="Uno más de ${PC.esc(i.nombre)}">${PC.icono('mas')}</button></span>
          <span class="lb-nom">${PC.esc(i.nombre)}</span>
          <b class="lb-pre">${PC.q(i.precio * i.cant)}</b>
        </li>`).join('')}</ul>
        <label class="lb-nota"><span>Algo para la cocina</span><input class="entrada" id="lb-nota" maxlength="120" placeholder="Sin cebolla, salsa aparte…" value="${PC.esc(nota)}"></label>
        <div class="lb-total"><span>Total</span><b>${PC.q(PC.totalItems(ls))}</b></div>
      </div>
      <footer class="lb-pie">
        <button class="btn btn-sec btn-grande" id="lb-seguir" title="Volver al menú para apuntar algo más">${PC.icono('mas')}<span>Algo más</span></button>
        <button class="btn btn-pri btn-grande" id="mq-mandar" title="Mandar la comanda al mesero">${PC.icono('check')}<span>Mandar al mesero</span></button>
      </footer>`;
    el.querySelector('#lb-cerrar').onclick = cerrarLibreta;
    el.querySelector('#lb-seguir').onclick = cerrarLibreta;
    el.querySelector('#lb-nota').oninput = e => { nota = e.target.value; };
    el.querySelector('.lb-lista').onclick = e => {
      const b = e.target.closest('[data-lmas],[data-lmenos]');
      if (b) cambiar(b.dataset.lmas || b.dataset.lmenos, b.dataset.lmas ? 1 : -1);
    };
    el.querySelector('#mq-mandar').onclick = mandar;
  };

  const mandar = () => {
    const ls = lineas();
    if (!ls.length) return;
    const l = leer();
    l.push({ id: PC.id('ll'), suc, mesa, tipo: 'pedido', iso: new Date().toISOString(), atendida: false, estado: 'nuevo', items: ls, nota: nota.trim() });
    try { localStorage.setItem(PC.CLAVE_LLAMADAS, JSON.stringify(l.slice(-80))); } catch (e) {}
    carrito = {}; nota = ''; guardarC();
    cerrarLibreta();
    document.querySelectorAll('[data-fila]').forEach(li => { const c = li.querySelector('.mq-ctl'); if (c) c.outerHTML = control(prod(li.dataset.fila)); });
    pintarDock();
    PC.aviso('Listo: el mesero ya tiene su comanda', 'ok');
  };

  const boton = tipo => {
    const b = document.getElementById('mq-' + tipo);
    if (!b) return;
    const r = reciente(tipo);
    const span = b.querySelector('span');
    if (r) {
      b.disabled = true;
      span.textContent = tipo === 'cuenta' ? 'Ya va su cuenta' : 'Ya viene el mesero';
      b.title = 'Le avisamos hace ' + PC.hace(r.iso);
    } else {
      b.disabled = false;
      span.textContent = tipo === 'cuenta' ? 'Pedir la cuenta' : 'Llamar al mesero';
    }
    b.onclick = () => {
      if (reciente(tipo)) return;
      const l = leer();
      l.push({ id: PC.id('ll'), suc, mesa, tipo, iso: new Date().toISOString(), atendida: false });
      try { localStorage.setItem(PC.CLAVE_LLAMADAS, JSON.stringify(l.slice(-80))); } catch (e) {}
      PC.aviso(tipo === 'cuenta' ? 'Listo: ya le llevan la cuenta' : 'Listo: el mesero ya viene');
      boton(tipo);
    };
  };

  window.addEventListener('storage', e => { if (mesa && (e.key === PC.CLAVE_LLAMADAS || e.key === PC.CLAVE)) pintarDock(); });
  window.addEventListener('resize', () => { const d = document.getElementById('mq-dock'); if (d) document.body.style.setProperty('--dock', d.offsetHeight + 'px'); });
  setInterval(() => { if (mesa) pintarDock(); }, 15000);
  pintar();
})();
