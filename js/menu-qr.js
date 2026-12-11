(() => {
  const q = new URLSearchParams(location.search);
  const suc = PC.suc(q.get('s')) ? q.get('s') : 'centro';
  const s = PC.suc(suc);
  const mesa = Math.min(s.mesas, Math.max(0, parseInt(q.get('m'), 10) || 0)) || null;
  let db = null;
  try { db = JSON.parse(localStorage.getItem(PC.CLAVE) || 'null'); } catch (e) { db = null; }
  const productos = (db && db.productos) || PC.PRODUCTOS;
  const wifi = (db && db.ajustes && db.ajustes.wifi && db.ajustes.wifi[suc]) || PC.WIFI[suc];
  const tema = () => document.documentElement.getAttribute('data-tema');

  const leer = () => { try { return JSON.parse(localStorage.getItem(PC.CLAVE_LLAMADAS) || '[]'); } catch (e) { return []; } };
  const reciente = tipo => leer().filter(l => l.suc === suc && l.mesa === mesa && l.tipo === tipo && !l.atendida && Date.now() - new Date(l.iso).getTime() < 120000).pop();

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
        ${PC.CATEGORIAS.map(c => `<section class="mq-sec" id="c-${c.id}">
          <h2>${PC.icono(c.icono)}<span>${c.nombre}</span></h2>
          <ul class="mq-lista">${productos.filter(p => p.cat === c.id).map(p => `<li>
            <span class="mq-nom">${PC.esc(p.libre ? 'Por peso o por monto' : p.nombre)}${p.libre ? '<small>Le despachamos lo que guste: «deme Q 40 de carnitas»</small>' : p.libras ? `<small>Con tortillas, cebolla, cilantro, limón y salsa</small>` : ''}</span>
            <span class="mq-pun" aria-hidden="true"></span>
            <b class="mq-pre">${p.libre ? PC.q(p.precio) + ' lb' : PC.q(p.precio)}</b>
          </li>`).join('')}</ul>
        </section>`).join('')}
        ${wifi && wifi.red ? `<section class="mq-wifi tarjeta">
          ${PC.icono('wifi')}
          <div><small>Wifi</small><b>${PC.esc(wifi.red)}</b><small>Clave</small><b>${PC.esc(wifi.clave)}</b></div>
          <button class="btn btn-sec btn-chico" id="mq-copiar" title="Copiar la clave del wifi">${PC.icono('copiar')}<span>Copiar clave</span></button>
        </section>` : ''}
        <p class="mq-nota">Precios de ejemplo, por confirmar. ${PC.esc(s.nombre)} · ${PC.esc(s.dir)}.</p>
      </main>
      ${mesa ? `<div class="mq-botones">
        <button class="btn btn-sec btn-grande" id="mq-mesero" title="Avisarle al mesero que lo necesita">${PC.icono('campana')}<span>Llamar al mesero</span></button>
        <button class="btn btn-pri btn-grande" id="mq-cuenta" title="Pedir la cuenta de la mesa ${mesa}">${PC.icono('dinero')}<span>Pedir la cuenta</span></button>
      </div>` : ''}`;
    document.getElementById('mq-tema').onclick = () => {
      const n = tema() === 'oscuro' ? 'claro' : 'oscuro';
      sessionStorage.setItem('picochulo.menu.tema', n);
      document.documentElement.setAttribute('data-tema', n);
      pintar();
    };
    const cp = document.getElementById('mq-copiar');
    if (cp) cp.onclick = async () => {
      try { await navigator.clipboard.writeText(wifi.clave); PC.aviso('Clave copiada'); } catch (e) { PC.aviso('La clave es ' + wifi.clave); }
    };
    if (mesa) { boton('mesero'); boton('cuenta'); }
  };

  const boton = tipo => {
    const b = document.getElementById('mq-' + tipo);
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

  window.addEventListener('storage', e => { if (e.key === PC.CLAVE_LLAMADAS && mesa) { boton('mesero'); boton('cuenta'); } });
  setInterval(() => { if (mesa) { boton('mesero'); boton('cuenta'); } }, 15000);
  pintar();
})();
