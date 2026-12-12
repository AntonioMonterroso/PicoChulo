(() => {
  let db = null;
  try { db = JSON.parse(localStorage.getItem(PC.CLAVE) || 'null'); } catch (e) { db = null; }
  if (db) PC.aplicarSucs(db);
  const productos = (db && db.productos) || PC.PRODUCTOS;
  const paquetes = (db && db.paquetes) || PC.PAQUETES;
  const HORARIO = 'Todos los días · 8:00 a 21:00';
  const CLAVE = 'picochulo.pagina.pedido';
  const prod = id => productos.find(p => p.id === id);
  const tema = () => document.documentElement.getAttribute('data-tema');

  let st = { items: {}, suc: 'centro', entrega: 'recoger', nombre: '', dir: '', nota: '', tel: '', ref: '', pago: 'efectivo', conCuanto: 0, cuando: '', paso: 1, lat: 0, lng: 0, km: 0 };
  try { st = Object.assign(st, JSON.parse(sessionStorage.getItem(CLAVE) || '{}')); } catch (e) {}
  const ev = { paso: 1, tipo: '', personas: 30, fecha: '', hora: '12:00', paquete: 'fiesta', lugar: 'local', dir: '', suc: 'centro', nombre: '', tel: '' };
  const guardar = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(st)); } catch (e) {} };
  const lineas = () => Object.entries(st.items).filter(([id, n]) => n > 0 && prod(id)).map(([id, n]) => ({ p: prod(id), n }));
  const total = () => lineas().reduce((a, l) => a + l.p.precio * l.n, 0);
  const cuantos = () => lineas().reduce((a, l) => a + l.n, 0);

  const contador = (id, n) => n > 0
    ? `<div class="pg-cant" role="group" aria-label="Cantidad de ${PC.esc(prod(id).nombre)}">
        <button class="pg-mm" data-menos="${id}" title="Quitar uno" aria-label="Quitar uno">${PC.icono('menos')}</button>
        <input class="pg-num" type="number" min="0" max="999" step="1" inputmode="numeric" value="${n}" data-num="${id}" aria-label="Cantidad de ${PC.esc(prod(id).nombre)}" title="Escriba cuántos quiere">
        <button class="pg-mm" data-mas="${id}" title="Agregar otro" aria-label="Agregar otro">${PC.icono('mas')}</button>
      </div>`
    : `<button class="btn btn-sec btn-chico pg-agregar" data-mas="${id}" title="Agregar ${PC.esc(prod(id).nombre)} al pedido">${PC.icono('mas')}<span>Agregar</span></button>`;

  const filaProducto = p => p.libre
    ? `<li class="pg-prod libre"><div><b>Por monto</b><small>«Deme Q 40 de carnitas»: escríbalo en la nota del pedido</small></div><span class="pg-precio">${PC.q(p.precio)} lb</span><span></span></li>`
    : `<li class="pg-prod" data-fila="${p.id}"><div><b>${PC.esc(p.nombre)}</b>${p.libras ? '<small>Con tortillas, cebolla, cilantro, limón y salsa</small>' : ''}</div><span class="pg-precio">${PC.q(p.precio)}</span><span class="pg-ctl">${contador(p.id, st.items[p.id] || 0)}</span></li>`;

  const pintar = () => {
    document.getElementById('pagina').innerHTML = `
      <div class="pg-arriba"><header class="pg-cab">
        <a class="pg-logo" href="#inicio" aria-label="El Pico Chulo, inicio"><img src="img/logo-320.png" alt="" width="62" height="50"><span><b>El Pico Chulo</b><small>Retalhuleu</small></span></a>
        <nav class="pg-nav" aria-label="Secciones">
          <a href="#menu">Menú</a><a href="#sucursales">Sucursales</a><a href="#eventos">Eventos</a>
        </nav>
        <button class="btn-icono" id="pg-tema" title="Cambiar a modo ${tema() === 'oscuro' ? 'claro' : 'oscuro'}" aria-label="Cambiar tema">${PC.icono(tema() === 'oscuro' ? 'sol' : 'luna')}</button>
      </header>
      <div class="zigzag" aria-hidden="true"></div></div>
      <main>
        <section class="pg-hero" id="inicio">
          <div class="pg-hero-txt">
            <span class="pg-sello">${PC.icono('sucursal')}3 sucursales en Retalhuleu</span>
            <h1>Carnitas estilo Michoacán. <em>El mejor sabor.</em></h1>
            <p>Tacos, carnitas por libra y platos de la casa. Arme su pedido aquí y vea en vivo cuando está listo. Pasa a recogerlo o se lo llevamos.</p>
            <div class="pg-hero-btn">
              <button class="btn btn-pri btn-grande" data-abrir-cat="${PC.CATEGORIAS[0].id}" title="Abrir el menú para armar su pedido">${PC.icono('bolsa')}<span>Armar mi pedido</span></button>
              <a class="btn btn-sec btn-grande" href="#sucursales">${PC.icono('mapa')}<span>Dónde estamos</span></a>
            </div>
          </div>
          <img class="pg-hero-logo" src="img/logo-recortado.png" alt="El niño del sombrero comiendo un taco, logo de Carnitas El Pico Chulo" width="568" height="460">
        </section>
        <figure class="pg-foto"><img src="img/local.jpg" alt="Local de Carnitas El Pico Chulo, pintado de amarillo y naranja con rótulos rojos" width="1400" height="513" loading="lazy"></figure>

        <section class="pg-sec" id="menu" aria-labelledby="t-menu">
          <div class="pg-sec-cab"><h2 id="t-menu">Menú</h2><p>Elija una parte del menú, agregue lo que quiera y al final mande su pedido.</p></div>
          <div class="pg-mcats">${PC.CATEGORIAS.map((c, k) => { const ps = productos.filter(p => p.cat === c.id && !p.libre); const desde = Math.min(...ps.map(p => p.precio)); return `<button class="pg-mcat" data-abrir-cat="${c.id}" style="--i:${k}" title="Ver ${c.nombre.toLowerCase()}">
            <span class="pg-mcat-ic">${PC.icono(c.icono)}</span>
            <span class="pg-mcat-txt"><b>${c.nombre}</b><small>${ps.length} ${ps.length === 1 ? 'opción' : 'opciones'}</small><small>desde <em>${PC.q(desde)}</em></small></span>
            <span class="pg-mcat-n" data-ncat="${c.id}"></span>
            <span class="pg-mcat-ir">${PC.icono('flecha')}</span>
          </button>`; }).join('')}</div>
        </section>

        <section class="pg-sec" id="sucursales" aria-labelledby="t-suc">
          <div class="pg-sec-cab"><h2 id="t-suc">Sucursales</h2><p>Coma aquí, pase a recoger o pida a domicilio.</p></div>
          <div class="pg-sucs">${PC.SUCURSALES.map(s => `<article class="pg-suc tarjeta">
            <h3>${PC.esc(s.nombre)}</h3>
            <p>${PC.icono('mapa')}<span>${PC.esc(s.dir)}</span></p>
            <p>${PC.icono('reloj')}<span>${HORARIO}</span></p>
            <div class="pg-suc-btn">
              <a class="btn btn-sec" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Carnitas El Pico Chulo ' + (s.mapa || s.dir))}" target="_blank" rel="noopener" title="Abrir el mapa de ${PC.esc(s.nombre)}">${PC.icono('mapa')}<span>Cómo llegar</span></a>
              <button class="btn btn-pri" data-pedir="${s.id}" title="Pedir a ${PC.esc(s.nombre)}">${PC.icono('whatsapp')}<span>Pedir aquí</span></button>
            </div>
          </article>`).join('')}</div>
        </section>

        <section class="pg-sec pg-ev" id="eventos" aria-labelledby="t-ev">
          <div class="pg-sec-cab"><h2 id="t-ev">Eventos y pedidos grandes</h2><p>Cumpleaños, bodas, bautizos o la refacción de la empresa. Le llevamos las carnitas.</p></div>
          <div class="pg-ev-grid">
            <div class="pg-ev-flujo tarjeta" id="ev-flujo" aria-live="polite"></div>
            <aside class="pg-ev-res tarjeta" id="ev-res" aria-label="Su evento"></aside>
          </div>
        </section>
      </main>
      <footer class="pg-pie">
        <img src="img/logo-320.png" alt="" width="62" height="50">
        <div><b>Carnitas El Pico Chulo</b><span>${PC.SUCURSALES.map(s => PC.esc(s.corto)).join(' · ')} · Retalhuleu</span></div>
        <small>Precios, horarios y direcciones de ejemplo, por confirmar.</small>
      </footer>
      <div class="pg-barra" id="pg-barra"></div>`;
    conectar();
    barra();
  };

  const repintarFila = id => {
    const f = document.querySelector(`[data-fila="${id}"] .pg-ctl`);
    if (f) { f.innerHTML = contador(id, st.items[id] || 0); conectarCtl(f); }
  };

  const cambiar = (id, d) => {
    st.items[id] = Math.max(0, (st.items[id] || 0) + d);
    if (!st.items[id]) delete st.items[id];
    guardar(); repintarFila(id); barra();
    if (pedidoAbierto) pedidoAbierto();
    contarCats();
  };

  const contarCats = () => document.querySelectorAll('[data-ncat]').forEach(el => {
    const n = productos.filter(p => p.cat === el.dataset.ncat).reduce((a, p) => a + (st.items[p.id] || 0), 0);
    el.textContent = n || '';
    el.classList.toggle('ver', n > 0);
  });

  let hoja = null;
  const reducirMov = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const crearHoja = (titulo, extra, clase) => {
    const fondo = document.createElement('div');
    fondo.className = 'pg-hoja-fondo';
    const h = document.createElement('section');
    h.className = 'pg-hoja ' + (clase || '');
    h.setAttribute('role', 'dialog');
    h.setAttribute('aria-modal', 'true');
    h.setAttribute('aria-labelledby', 'pg-hoja-t');
    h.innerHTML = `<div class="pg-hoja-agarre"><div class="pg-hoja-asa" aria-hidden="true"><i></i></div>
        <header class="pg-hoja-cab"><h2 id="pg-hoja-t">${titulo}</h2><button class="btn-icono" data-hoja-x title="Cerrar" aria-label="Cerrar">${PC.icono('x')}</button></header></div>
      ${extra || ''}
      <div class="pg-hoja-cuerpo"></div>`;
    document.body.append(fondo, h);
    document.body.classList.add('pg-hoja-abierta');
    requestAnimationFrame(() => requestAnimationFrame(() => { fondo.classList.add('ver'); h.classList.add('ver'); }));
    const obj = { h, fondo, origen: document.activeElement, alCerrar: null };
    obj.cerrar = () => {
      if (obj.cerrada) return;
      obj.cerrada = true;
      h.classList.remove('ver'); h.classList.add('sale'); h.style.transform = '';
      fondo.classList.remove('ver');
      if (!document.querySelectorAll('.pg-hoja:not(.sale)').length) document.body.classList.remove('pg-hoja-abierta');
      setTimeout(() => { h.remove(); fondo.remove(); }, reducirMov() ? 160 : 300);
      if (obj.alCerrar) obj.alCerrar();
      if (obj.origen && document.body.contains(obj.origen)) obj.origen.focus({ preventScroll: true });
    };
    fondo.onclick = obj.cerrar;
    h.querySelector('[data-hoja-x]').onclick = obj.cerrar;
    h.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); obj.cerrar(); } });
    arrastrar(h, obj.cerrar);
    return obj;
  };
  const catHtml = (c, dir) => `<div class="pg-hoja-cat ${dir ? 'va-' + dir : ''}" role="tabpanel" aria-label="${c.nombre}">
      <ul>${productos.filter(p => p.cat === c.id).map((p, k) => filaProducto(p).replace('<li class="pg-prod', `<li style="--i:${k}" class="pg-prod`)).join('')}</ul>
    </div>`;
  const abrirMenu = (catId, origen) => {
    if (hoja) { irCat(catId); return; }
    const o = crearHoja('Menú', `<nav class="pg-hoja-tabs" role="tablist" aria-label="Partes del menú">${PC.CATEGORIAS.map(c => `<button class="chip" role="tab" data-tab="${c.id}" title="Ver ${c.nombre.toLowerCase()}">${PC.icono(c.icono)}<span>${c.nombre}</span></button>`).join('')}</nav>`, 'pg-hoja-menu');
    if (origen) o.origen = origen;
    hoja = { ...o, cat: null };
    o.alCerrar = () => { hoja = null; };
    o.h.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => irCat(b.dataset.tab));
    o.h.addEventListener('keydown', e => {
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches('[data-tab]') && hoja) {
        const ids = PC.CATEGORIAS.map(c => c.id);
        const k = (ids.indexOf(hoja.cat) + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
        irCat(ids[k]); o.h.querySelector(`[data-tab="${ids[k]}"]`).focus();
      }
    });
    irCat(catId);
    setTimeout(() => { const t = o.h.querySelector('[data-tab].activo'); if (t) t.focus({ preventScroll: true }); }, 60);
  };
  const irCat = catId => {
    if (!hoja) return;
    const ids = PC.CATEGORIAS.map(c => c.id);
    const antes = hoja.cat ? ids.indexOf(hoja.cat) : -1;
    const ahora = ids.indexOf(catId);
    if (antes === ahora) return;
    hoja.cat = catId;
    const dir = antes < 0 ? '' : ahora > antes ? 'der' : 'izq';
    hoja.h.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === catId; b.classList.toggle('activo', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducirMov() ? 'auto' : 'smooth' }); });
    const cuerpo = hoja.h.querySelector('.pg-hoja-cuerpo');
    cuerpo.innerHTML = catHtml(PC.CATEGORIAS[ahora], dir);
    cuerpo.scrollTop = 0;
    conectarCtl(cuerpo);
  };
  const cerrarMenu = () => { if (hoja) hoja.cerrar(); };
  const arrastrar = (h, cerrar) => {
    const zona = h.querySelector('.pg-hoja-agarre');
    let y0 = 0, t0 = 0, dy = 0, activo = false;
    zona.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      activo = true; y0 = e.clientY; t0 = performance.now(); dy = 0;
      zona.setPointerCapture(e.pointerId);
      h.classList.add('arrastrando');
    });
    zona.addEventListener('pointermove', e => {
      if (!activo) return;
      dy = Math.max(0, e.clientY - y0);
      h.style.transform = `translateY(${dy}px)`;
    });
    const soltar = () => {
      if (!activo) return;
      activo = false;
      h.classList.remove('arrastrando');
      const vel = dy / Math.max(1, performance.now() - t0);
      if (dy > 120 || vel > 0.6) cerrar();
      else h.style.transform = '';
    };
    zona.addEventListener('pointerup', soltar);
    zona.addEventListener('pointercancel', soltar);
  };

  const conectarCtl = cont => {
    cont.querySelectorAll('[data-mas]').forEach(b => b.onclick = () => cambiar(b.dataset.mas, 1));
    cont.querySelectorAll('[data-menos]').forEach(b => b.onclick = () => cambiar(b.dataset.menos, -1));
    cont.querySelectorAll('[data-num]').forEach(i => {
      const id = i.dataset.num;
      i.onfocus = () => i.select();
      i.oninput = () => {
        const n = Math.min(999, Math.max(0, parseInt(i.value, 10) || 0));
        if (n) st.items[id] = n; else delete st.items[id];
        guardar(); barra();
        const lp = document.querySelector(`[data-lp="${id}"]`);
        if (lp) lp.textContent = PC.q(prod(id).precio * n);
        const tt = document.getElementById('pg-ped-tot');
        if (tt) tt.textContent = PC.q(total());
      };
      i.onchange = () => { i.value = st.items[id] || 0; repintarFila(id); if (pedidoAbierto) pedidoAbierto(); };
      i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    });
  };

  const barra = () => {
    const b = document.getElementById('pg-barra');
    if (!b) return;
    const n = cuantos();
    const mp = !n && typeof miPedido === 'function' ? miPedido() : null;
    const seg = mp && activo(mp);
    b.classList.toggle('ver', n > 0 || !!seg);
    document.body.classList.toggle('con-barra', n > 0 || !!seg);
    if (n) {
      b.innerHTML = `<button class="pg-barra-btn" id="pg-ver" title="Ver y mandar mi pedido">
      <span class="pg-barra-n">${n}</span><span class="pg-barra-t">Ver mi pedido</span><b>${PC.q(total())}</b>${PC.icono('flecha')}
    </button>`;
      document.getElementById('pg-ver').onclick = () => { cerrarMenu(); abrirPedido(); };
    } else if (seg) {
      const pasos = PC.WEB_PASOS[mp.entrega] || PC.WEB_PASOS.recoger;
      const txt = mp.estado === 'rechazado' ? 'No se pudo aceptar' : mp.estado === 'nuevo' ? 'Esperando que lo acepten' : pasos[PC.webPaso(mp)][1];
      b.innerHTML = `<button class="pg-barra-btn seg e-${mp.estado}" id="pg-seg" title="Ver cómo va mi pedido">
      <span class="pg-barra-n">${PC.icono(mp.estado === 'nuevo' ? 'reloj' : mp.estado === 'rechazado' ? 'x' : pasos[PC.webPaso(mp)][2])}</span><span class="pg-barra-t"><small>Pedido ${PC.webNum(mp)}</small>${txt}</span>${PC.icono('flecha')}
    </button>`;
      document.getElementById('pg-seg').onclick = () => abrirSeguimiento();
    } else b.innerHTML = '';
  };

  let pedidoAbierto = null;
  const CLAVE_MIO = 'picochulo.miPedido';
  const miPedido = () => { try { const id = localStorage.getItem(CLAVE_MIO); return id ? PC.webDe(id) : null; } catch (e) { return null; } };
  const activo = p => p && !['entregado', 'rechazado'].includes(p.estado) || (p && Date.now() - new Date(p.cambio || p.iso).getTime() < 20 * 60000);
  const envioAct = () => st.entrega === 'domicilio' && st.lat ? PC.envioDe(st.km) : 0;
  const horasHoy = () => { const out = []; const d0 = new Date(); const ahora = d0.getHours() * 60 + d0.getMinutes() + 40; for (let m = 8 * 60; m <= 21 * 60; m += 30) if (m >= ahora) out.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00')); return out; };
  const h12 = h => { const [H, M] = h.split(':').map(Number); return (H % 12 || 12) + ':' + String(M).padStart(2, '0') + (H < 12 ? ' a. m.' : ' p. m.'); };
  const PASOS_CO = ['Su pedido', 'Entrega', 'Sus datos', 'Confirmar'];

  const textoPedido = () => {
    const s = PC.suc(st.suc);
    const l = lineas();
    const env = envioAct();
    return [
      'Hola, quiero hacer un pedido:',
      '',
      ...l.map(x => `${x.n} × ${x.p.nombre} — ${PC.q(x.p.precio * x.n)}`),
      ...(env ? ['Envío — ' + PC.q(env)] : []),
      '',
      'Total: ' + PC.q(total() + (env || 0)),
      (st.entrega === 'domicilio' ? 'A domicilio desde ' : 'Paso a recoger a ') + s.nombre,
      'Nombre: ' + st.nombre.trim(),
      st.tel ? 'Teléfono: ' + st.tel : '',
      st.entrega === 'domicilio' ? 'Dirección: ' + st.dir.trim() + (st.ref ? ' (' + st.ref.trim() + ')' : '') : '',
      st.entrega === 'domicilio' && st.lat ? 'Ubicación: ' + PC.urlMaps(st.lat.toFixed(6), st.lng.toFixed(6)) : '',
      st.nota.trim() ? 'Nota: ' + st.nota.trim() : ''
    ].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n').trim();
  };

  const abrirPedido = () => {
    cerrarMenu();
    const o = crearHoja('Mi pedido', '<div class="pg-co-pasos" id="co-pasos"></div>', 'pg-hoja-co');
    document.body.classList.add('pg-co-abierta');
    o.alCerrar = () => { pedidoAbierto = null; document.body.classList.remove('pg-co-abierta'); barra(); };
    st.paso = st.paso && st.paso <= 4 ? st.paso : 1;
    let mapa = null;
    const cuerpo = o.h.querySelector('.pg-hoja-cuerpo');
    const pintarPasos = () => { o.h.querySelector('#co-pasos').innerHTML = `<div class="pg-pasos" aria-label="Paso ${st.paso} de 4">${PASOS_CO.map((t, k) => `<span class="${k + 1 < st.paso ? 'paso-ok' : k + 1 === st.paso ? 'actual' : ''}"><i></i><small>${t}</small></span>`).join('')}</div>`; };
    const pie = (txt, ic) => `<div class="pg-co-pie">
        ${st.paso > 1 ? `<button class="btn btn-sec" data-co-atras title="Volver al paso anterior">${PC.icono('atras')}<span>Atrás</span></button>` : '<span></span>'}
        <button class="btn btn-pri btn-grande" data-co-sig title="${txt}">${ic ? PC.icono(ic) : ''}<span>${txt}</span>${ic ? '' : PC.icono('flecha')}</button>
      </div>`;
    const totalesHtml = () => {
      const env = envioAct();
      return `<div class="pg-co-tot">
        <div><span>Subtotal</span><b>${PC.q(total())}</b></div>
        ${st.entrega === 'domicilio' ? `<div><span>Envío</span><b>${st.lat ? (env == null ? 'Se lo confirmamos' : PC.q(env)) : 'Falta la ubicación'}</b></div>` : ''}
        <div class="t"><span>Total</span><b>${PC.q(total() + (env || 0))}</b></div>
      </div>`;
    };
    const pasoHtml = () => {
      if (st.paso === 1) {
        const l = lineas();
        return `<h3>Lo que va a pedir</h3>
          ${l.length ? `<ul class="pg-ped-lista">${l.map((x, k) => `<li style="--i:${k}"><div><b>${PC.esc(x.p.nombre)}</b><small>${PC.q(x.p.precio)} c/u</small></div>
            <div class="pg-cant" role="group" aria-label="Cantidad de ${PC.esc(x.p.nombre)}"><button class="pg-mm" data-menos="${x.p.id}" title="Quitar uno" aria-label="Quitar uno">${PC.icono('menos')}</button><input class="pg-num" type="number" min="0" max="999" step="1" inputmode="numeric" value="${x.n}" data-num="${x.p.id}" aria-label="Cantidad de ${PC.esc(x.p.nombre)}"><button class="pg-mm" data-mas="${x.p.id}" title="Agregar otro" aria-label="Agregar otro">${PC.icono('mas')}</button></div>
            <b class="pg-precio" data-lp="${x.p.id}">${PC.q(x.p.precio * x.n)}</b></li>`).join('')}</ul>
            <button class="pg-co-mas" data-co-menu title="Volver al menú para agregar más">${PC.icono('mas')}<span>Agregar algo más</span></button>
            <label class="campo"><span>Nota para la cocina <small class="tenue">(opcional)</small></span><input class="entrada" id="co-nota" maxlength="140" value="${PC.esc(st.nota)}" placeholder="Ej.: sin cebolla, salsa aparte"></label>
            <div class="pg-co-tot"><div class="t"><span>Subtotal</span><b id="pg-ped-tot">${PC.q(total())}</b></div></div>`
          : `<div class="vacio">${PC.icono('bolsa')}<div>Todavía no hay nada</div></div><button class="btn btn-pri" data-co-menu>${PC.icono('menu')}<span>Ver el menú</span></button>`}
          ${l.length ? pie('Siguiente') : ''}`;
      }
      if (st.paso === 2) {
        const dom = st.entrega === 'domicilio';
        const env = envioAct();
        return `<h3>¿Cómo lo quiere?</h3>
          <div class="pg-co-modos" role="radiogroup" aria-label="Entrega">
            <button class="pg-co-modo ${!dom ? 'activo' : ''}" role="radio" aria-checked="${!dom}" data-ent="recoger"><span class="ic">${PC.icono('bolsa')}</span><b>Paso a recoger</b><small>Sin costo de envío</small></button>
            <button class="pg-co-modo ${dom ? 'activo' : ''}" role="radio" aria-checked="${dom}" data-ent="domicilio"><span class="ic">${PC.icono('moto')}</span><b>A domicilio</b><small>Se lo llevamos</small></button>
          </div>
          ${dom ? `<div class="pg-co-dom">
            <div class="pg-co-mapa-cab"><span>¿Dónde se lo llevamos?</span><button class="btn btn-sec btn-chico" data-ubic title="Usar la ubicación de este celular">${PC.icono('mapa')}<span>Usar mi ubicación</span></button></div>
            <div class="pg-co-mapa ${st.lat ? '' : 'sin'}" id="co-mapa"><div class="pg-co-mapa-vacio">${PC.icono('mapa')}<span>Toque «Usar mi ubicación» o toque el mapa donde vive</span></div></div>
            <p class="pg-co-geo" id="co-geo" aria-live="polite">${st.lat ? geoHtml() : ''}</p>
            <label class="campo"><span>Dirección</span><input class="entrada" id="co-dir" maxlength="140" autocomplete="street-address" value="${PC.esc(st.dir)}" placeholder="Colonia, calle y número de casa"></label>
            <label class="campo"><span>Referencia <small class="tenue">(opcional)</small></span><input class="entrada" id="co-ref" maxlength="100" value="${PC.esc(st.ref || '')}" placeholder="Ej.: portón negro, a la par de la tienda"></label>
          </div>` : `<div class="campo"><span>¿En cuál sucursal?</span><div class="pg-co-sucs">${PC.SUCURSALES.map(s => `<button class="pg-co-suc ${st.suc === s.id ? 'activo' : ''}" data-ps="${s.id}" title="Recoger en ${PC.esc(s.nombre)}">${PC.icono('sucursal')}<span><b>${PC.esc(s.corto)}</b><small>${PC.esc(s.dir)}</small></span></button>`).join('')}</div></div>`}
          <div class="campo"><span>¿Para cuándo?</span><div class="chips"><button class="chip ${!st.cuando ? 'activo' : ''}" data-cuando="" title="Lo antes posible">${PC.icono('fuego')}<span>Lo antes posible</span></button>${horasHoy().length ? `<button class="chip ${st.cuando ? 'activo' : ''}" data-cuando="${st.cuando || horasHoy()[0]}" title="Elegir la hora">${PC.icono('reloj')}<span>Para una hora</span></button>` : ''}</div>
            ${st.cuando ? `<div class="pg-hchips pg-co-horas">${horasHoy().map(h => `<button class="pg-hora ${st.cuando === h ? 'activo' : ''}" data-hco="${h}" title="${h12(h)}">${h12(h).replace(' a. m.', '').replace(' p. m.', '')}</button>`).join('')}</div>` : ''}</div>
          ${totalesHtml()}
          ${pie('Siguiente')}`;
      }
      if (st.paso === 3) {
        const t = total() + (envioAct() || 0);
        const billetes = [...new Set([Math.ceil(t / 50) * 50, Math.ceil(t / 100) * 100, 200].filter(x => x > t))].slice(0, 3);
        return `<h3>Sus datos y cómo paga</h3>
          <div class="pg-ev-fila">
            <label class="campo"><span>Su nombre</span><input class="entrada" id="co-nom" maxlength="60" autocomplete="name" value="${PC.esc(st.nombre)}"></label>
            <label class="campo"><span>Teléfono</span><input class="entrada" id="co-tel" type="tel" inputmode="tel" maxlength="15" autocomplete="tel" value="${PC.esc(st.tel || '')}" placeholder="Para avisarle"></label>
          </div>
          <div class="campo"><span>Paga al ${st.entrega === 'domicilio' ? 'recibir' : 'recoger'} con</span>
            <div class="pg-co-pagos" role="radiogroup" aria-label="Forma de pago">${[['efectivo', 'Efectivo', 'dinero'], ['tarjeta', 'Tarjeta', 'tarjeta'], ['transferencia', 'Transferencia', 'banco']].map(([id, n, ic]) => `<button class="pg-co-pago ${st.pago === id ? 'activo' : ''}" role="radio" aria-checked="${st.pago === id}" data-pago="${id}">${PC.icono(ic)}<span>${n}</span></button>`).join('')}</div>
          </div>
          ${st.pago === 'efectivo' ? `<div class="campo pg-co-cambio"><span>¿Con cuánto paga? <small class="tenue">(para llevarle el vuelto)</small></span><div class="chips"><button class="chip ${!st.conCuanto ? 'activo' : ''}" data-cc="" title="Paga exacto">Exacto</button>${billetes.map(b => `<button class="chip ${st.conCuanto === b ? 'activo' : ''}" data-cc="${b}" title="Paga con ${PC.q(b)}">${PC.q(b)}</button>`).join('')}</div></div>` : ''}
          ${pie('Revisar mi pedido')}`;
      }
      const s = PC.suc(st.suc);
      const env = envioAct();
      return `<h3>Revise y confirme</h3>
        <div class="pg-co-res">
          <ul>${lineas().map((x, k) => `<li style="--i:${k}"><span><b>${x.n}</b> ${PC.esc(x.p.nombre)}</span><b>${PC.q(x.p.precio * x.n)}</b></li>`).join('')}</ul>
          ${st.nota.trim() ? `<p class="pg-co-nota">${PC.icono('lapiz')}<span>${PC.esc(st.nota.trim())}</span></p>` : ''}
          ${totalesHtml()}
        </div>
        <div class="pg-co-datos">
          <p>${PC.icono(st.entrega === 'domicilio' ? 'moto' : 'bolsa')}<span><small>${st.entrega === 'domicilio' ? 'A domicilio desde ' + PC.esc(s.corto) : 'Recoge en'}</small><b>${st.entrega === 'domicilio' ? PC.esc(st.dir.trim()) : PC.esc(s.nombre)}</b></span></p>
          <p>${PC.icono('reloj')}<span><small>Para</small><b>${st.cuando ? h12(st.cuando) : 'Lo antes posible'}</b></span></p>
          <p>${PC.icono('usuario')}<span><small>A nombre de</small><b>${PC.esc(st.nombre.trim())} · ${PC.esc(st.tel)}</b></span></p>
          <p>${PC.icono(st.pago === 'efectivo' ? 'dinero' : st.pago === 'tarjeta' ? 'tarjeta' : 'banco')}<span><small>Paga</small><b>${st.pago === 'efectivo' ? 'Efectivo' + (st.conCuanto ? ' · con ' + PC.q(st.conCuanto) : ' · exacto') : st.pago === 'tarjeta' ? 'Tarjeta al recibir' : 'Transferencia al recibir'}</b></span></p>
        </div>
        ${pie('Hacer mi pedido · ' + PC.q(total() + (env || 0)), 'check')}
        <button class="pg-co-wa" data-co-wa title="Mandar el pedido por WhatsApp en vez de aquí">${PC.icono('whatsapp')}<span>Prefiero mandarlo por WhatsApp</span></button>`;
    };
    const geoHtml = () => {
      const env = PC.envioDe(st.km);
      return `<span class="pg-co-geo-v">${PC.icono('sucursal')}<span>Lo lleva <b>${PC.esc(PC.suc(st.suc).corto)}</b> · ${PC.num(Math.round(st.km * 10) / 10)} km · ${env == null ? 'envío por confirmar' : 'envío ' + PC.q(env)}</span></span>`;
    };
    const ponerPunto = punto => {
      st.lat = punto[0]; st.lng = punto[1];
      const c = PC.sucCercana(punto);
      st.suc = c.s.id; st.km = c.km;
      if (mapa) mapa.pin.setOpacity(1);
      guardar();
      const g = cuerpo.querySelector('#co-geo'); if (g) g.innerHTML = geoHtml();
      const t = cuerpo.querySelector('.pg-co-tot'); if (t) t.outerHTML = totalesHtml();
      const mp = cuerpo.querySelector('#co-mapa'); if (mp) mp.classList.remove('sin');
    };
    const montarMapa = () => {
      const el = cuerpo.querySelector('#co-mapa');
      if (!el) return;
      const centro = st.lat ? [st.lat, st.lng] : [14.5363, -91.6779];
      PC.mapaEn(el, centro, { mover: true, alMover: ponerPunto, sucs: Object.keys(PC.SUC_GEO), ver: st.lat ? null : Object.values(PC.SUC_GEO) }).then(r => { mapa = r; if (!st.lat) r.pin.setOpacity(0); }).catch(() => { el.innerHTML = `<div class="pg-co-mapa-vacio">${PC.icono('alerta')}<span>No se pudo cargar el mapa. Escriba la dirección abajo.</span></div>`; });
    };
    const ubicar = b => {
      if (!navigator.geolocation) { PC.aviso('Este celular no da la ubicación. Toque el mapa donde vive.', 'error'); return; }
      b.classList.add('cargando'); b.disabled = true;
      navigator.geolocation.getCurrentPosition(pos => {
        b.classList.remove('cargando'); b.disabled = false;
        const punto = [pos.coords.latitude, pos.coords.longitude];
        ponerPunto(punto);
        if (mapa) { mapa.pin.setOpacity(1); mapa.pin.setLatLng(punto); mapa.m.flyTo(punto, 16, { duration: reducirMov() ? 0 : 0.8 }); }
        PC.aviso('Listo: ubicación tomada. Mueva el pin si no está exacto.');
      }, () => {
        b.classList.remove('cargando'); b.disabled = false;
        PC.aviso('No se pudo tomar la ubicación. Toque el mapa donde vive.', 'error');
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    };
    const validarCo = () => {
      if (st.paso === 2 && st.entrega === 'domicilio') {
        if (!st.lat) { PC.aviso('Marque su ubicación en el mapa', 'error'); return false; }
        if (!st.dir.trim()) { PC.aviso('Escriba la dirección', 'error'); const i = cuerpo.querySelector('#co-dir'); if (i) i.focus(); return false; }
      }
      if (st.paso === 3) {
        if (!st.nombre.trim()) { PC.aviso('Escriba su nombre', 'error'); cuerpo.querySelector('#co-nom').focus(); return false; }
        if (String(st.tel || '').replace(/\D/g, '').length < 8) { PC.aviso('Escriba su teléfono', 'error'); cuerpo.querySelector('#co-tel').focus(); return false; }
      }
      return true;
    };
    const ir = (n, atras) => { st.paso = n; guardar(); pintarCo(atras ? 'izq' : 'der'); cuerpo.scrollTop = 0; };
    const pintarCo = dir => {
      pintarPasos();
      mapa = null;
      cuerpo.innerHTML = `<div class="pg-co-paso ${dir ? 'va-' + dir : ''}">${pasoHtml()}</div>`;
      conectarCtl(cuerpo);
      const $ = q => cuerpo.querySelector(q);
      cuerpo.querySelectorAll('[data-co-menu]').forEach(b => b.onclick = () => { o.cerrar(); setTimeout(() => abrirMenu(PC.CATEGORIAS[0].id), 120); });
      const at = $('[data-co-atras]'); if (at) at.onclick = () => ir(st.paso - 1, true);
      const sg = $('[data-co-sig]'); if (sg) sg.onclick = () => { if (!validarCo()) return; if (st.paso === 4) mandar(sg); else ir(st.paso + 1); };
      cuerpo.querySelectorAll('[data-ent]').forEach(b => b.onclick = () => { st.entrega = b.dataset.ent; guardar(); pintarCo(); });
      cuerpo.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { st.suc = b.dataset.ps; guardar(); cuerpo.querySelectorAll('[data-ps]').forEach(x => { x.classList.toggle('activo', x === b); x.classList.toggle('pop', x === b); }); });
      cuerpo.querySelectorAll('[data-cuando]').forEach(b => b.onclick = () => { st.cuando = b.dataset.cuando; guardar(); pintarCo(); });
      cuerpo.querySelectorAll('[data-hco]').forEach(b => b.onclick = () => { st.cuando = b.dataset.hco; guardar(); cuerpo.querySelectorAll('[data-hco]').forEach(x => { x.classList.toggle('activo', x === b); x.classList.toggle('pop', x === b); }); });
      cuerpo.querySelectorAll('[data-pago]').forEach(b => b.onclick = () => { st.pago = b.dataset.pago; if (st.pago !== 'efectivo') st.conCuanto = 0; guardar(); pintarCo(); const p = cuerpo.querySelector(`[data-pago="${st.pago}"]`); if (p) p.focus({ preventScroll: true }); });
      cuerpo.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => { st.conCuanto = Number(b.dataset.cc) || 0; guardar(); cuerpo.querySelectorAll('[data-cc]').forEach(x => x.classList.toggle('activo', x === b)); });
      const ub = $('[data-ubic]'); if (ub) ub.onclick = () => ubicar(ub);
      [['#co-nota', 'nota'], ['#co-dir', 'dir'], ['#co-ref', 'ref'], ['#co-nom', 'nombre'], ['#co-tel', 'tel']].forEach(([q, k]) => { const i = $(q); if (i) i.oninput = () => { st[k] = i.value; guardar(); }; });
      cuerpo.querySelectorAll('.pg-co-paso input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter' && sg) { e.preventDefault(); sg.click(); } }));
      const wa = $('[data-co-wa]'); if (wa) wa.onclick = () => { PC.whatsapp(textoPedido(), PC.suc(st.suc).wa); };
      if (st.paso === 2 && st.entrega === 'domicilio') montarMapa();
      const f = $('h3'); if (f && dir) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
    };
    const mandar = b => {
      if (!lineas().length) { PC.aviso('Agregue algo del menú', 'error'); return; }
      b.disabled = true;
      const p = {
        id: PC.id('w'), v: 1, iso: new Date().toISOString(), estado: 'nuevo', suc: st.suc,
        items: lineas().map(x => ({ pid: x.p.id, nombre: x.p.nombre, precio: x.p.precio, cant: x.n })),
        nota: st.nota.trim(), entrega: st.entrega, cuando: st.cuando || '',
        nombre: st.nombre.trim(), tel: String(st.tel).trim(), pago: st.pago, conCuanto: st.pago === 'efectivo' ? st.conCuanto || 0 : 0,
        ...(st.entrega === 'domicilio' ? { dir: st.dir.trim(), ref: (st.ref || '').trim(), lat: Math.round(st.lat * 1e6) / 1e6, lng: Math.round(st.lng * 1e6) / 1e6, km: Math.round(st.km * 10) / 10, envio: envioAct() || 0 } : {})
      };
      PC.webPoner(p);
      PC.webEnviar({ t: 'pedido', p });
      try { localStorage.setItem(CLAVE_MIO, p.id); } catch (e) {}
      st.items = {}; st.nota = ''; st.paso = 1; st.cuando = ''; guardar();
      contarCats(); barra();
      o.cerrar();
      setTimeout(() => abrirSeguimiento(true), 200);
    };
    pedidoAbierto = () => { if (st.paso === 1) pintarCo(); };
    pintarCo();
    return o.cerrar;
  };

  let seguir = null;
  const abrirSeguimiento = nuevo => {
    const p0 = miPedido();
    if (!p0) return;
    if (seguir) { seguir.pintar(); return; }
    const o = crearHoja('Su pedido', '', 'pg-hoja-seg');
    document.body.classList.add('pg-co-abierta');
    const cuerpo = o.h.querySelector('.pg-hoja-cuerpo');
    let ultimo = '';
    const pintarSeg = () => {
      const p = miPedido();
      if (!p) return;
      const llave = p.estado + p.v;
      if (llave === ultimo) return;
      const antes = ultimo;
      ultimo = llave;
      const pasos = PC.WEB_PASOS[p.entrega] || PC.WEB_PASOS.recoger;
      const k = PC.webPaso(p);
      const s = PC.suc(p.suc);
      const hora = p.horaLista ? h12(p.horaLista) : '';
      const tit = p.estado === 'rechazado' ? 'No pudimos aceptar su pedido'
        : p.estado === 'nuevo' ? 'Esperando que la sucursal lo acepte'
        : p.estado === 'cocina' ? (p.entrega === 'domicilio' ? '¡Aceptado! Llega a eso de las ' + hora : '¡Aceptado! Estará listo a las ' + hora)
        : p.estado === 'listo' ? (p.entrega === 'domicilio' ? 'Listo, ya casi sale' : '¡Listo! Ya puede pasar por él')
        : p.estado === 'camino' ? 'Va en camino'
        : '¡Entregado! Buen provecho';
      const sub = p.estado === 'rechazado' ? PC.esc(p.motivo || 'La sucursal no lo puede preparar ahora.') : p.estado === 'nuevo' ? 'Le avisamos aquí mismo en cuanto lo vean. Normalmente es en un par de minutos.' : p.estado === 'entregado' ? 'Gracias por pedir en El Pico Chulo.' : p.estado === 'camino' && hora ? 'Llega a eso de las ' + hora + '. ' + PC.esc(s.nombre) : PC.esc(s.nombre);
      cuerpo.innerHTML = `<div class="pg-seg ${antes ? 'cambio' : ''} e-${p.estado}">
        <div class="pg-seg-cab">
          <span class="pg-seg-ic">${PC.icono(p.estado === 'rechazado' ? 'x' : p.estado === 'nuevo' ? 'reloj' : (pasos[k] || pasos[0])[2])}</span>
          <div><small>Pedido ${PC.webNum(p)} · ${PC.esc(s.corto)}</small><h3>${tit}</h3><p>${sub}</p></div>
        </div>
        ${p.estado !== 'rechazado' ? `<ol class="pg-seg-pasos">${pasos.map(([id, n, ic], i) => `<li class="${i < k || p.estado === 'entregado' ? 'ok' : i === k ? 'ahora' : ''}" style="--i:${i}"><span class="pt">${i < k || p.estado === 'entregado' ? PC.icono('check') : PC.icono(ic)}</span><span class="tx"><b>${n}</b>${i === 0 ? `<small>${PC.horaDe(new Date(p.iso))}</small>` : i === 1 && p.aceptoIso ? `<small>${PC.horaDe(new Date(p.aceptoIso))}</small>` : ''}</span></li>`).join('')}</ol>` : ''}
        <div class="pg-co-res">
          <ul>${p.items.map((x, i) => `<li style="--i:${i}"><span><b>${x.cant}</b> ${PC.esc(x.nombre)}</span><b>${PC.q(x.precio * x.cant)}</b></li>`).join('')}${p.envio ? `<li><span>Envío</span><b>${PC.q(p.envio)}</b></li>` : ''}</ul>
          <div class="pg-co-tot"><div class="t"><span>Total</span><b>${PC.q(PC.webTotal(p))}</b></div></div>
          <p class="pg-seg-pago">${PC.icono(p.pago === 'efectivo' ? 'dinero' : p.pago === 'tarjeta' ? 'tarjeta' : 'banco')}<span>${PC.esc(PC.webPagoTxt(p, true))}</span></p>
        </div>
        <div class="pg-seg-btn">
          <button class="btn btn-sec" data-seg-wa title="Escribirle por WhatsApp a ${PC.esc(s.nombre)}">${PC.icono('whatsapp')}<span>Escribirle a la sucursal</span></button>
          ${['entregado', 'rechazado'].includes(p.estado) ? `<button class="btn btn-pri" data-seg-otro title="Hacer otro pedido">${PC.icono('mas')}<span>Hacer otro pedido</span></button>` : ''}
        </div>
      </div>`;
      cuerpo.querySelector('[data-seg-wa]').onclick = () => PC.whatsapp('Hola, le escribo por mi pedido ' + PC.webNum(p) + ' a nombre de ' + p.nombre + '.', s.wa);
      const ot = cuerpo.querySelector('[data-seg-otro]');
      if (ot) ot.onclick = () => { try { localStorage.removeItem(CLAVE_MIO); } catch (e) {} o.cerrar(); barra(); setTimeout(() => abrirMenu(PC.CATEGORIAS[0].id), 120); };
    };
    seguir = { pintar: pintarSeg };
    o.alCerrar = () => { seguir = null; document.body.classList.remove('pg-co-abierta'); barra(); };
    pintarSeg();
    if (nuevo) PC.aviso('¡Pedido enviado! Aquí ve cómo va.');
  };

  const conectar = () => {
    document.getElementById('pg-tema').onclick = () => {
      const n = tema() === 'oscuro' ? 'claro' : 'oscuro';
      sessionStorage.setItem('picochulo.pagina.tema', n);
      document.documentElement.setAttribute('data-tema', n);
      const b = document.getElementById('pg-tema');
      b.innerHTML = PC.icono(n === 'oscuro' ? 'sol' : 'luna');
      b.title = 'Cambiar a modo ' + (n === 'oscuro' ? 'claro' : 'oscuro');
    };
    document.querySelectorAll('[data-abrir-cat]').forEach(b => b.onclick = () => abrirMenu(b.dataset.abrirCat, b));
    const alCambiarWeb = () => { if (seguir) seguir.pintar(); barra(); };
    window.addEventListener('storage', e => { if (e.key === PC.CLAVE_WEB) alCambiarWeb(); });
    PC.webConectar(m => {
      const mio = (() => { try { return localStorage.getItem(CLAVE_MIO); } catch (e) { return null; } })();
      if (m.t === 'estado' && m.p.id === mio && PC.webPoner(m.p)) {
        const p = miPedido();
        if (p && !seguir) PC.aviso(p.estado === 'rechazado' ? 'Su pedido no se pudo aceptar' : 'Su pedido: ' + ((PC.WEB_PASOS[p.entrega] || PC.WEB_PASOS.recoger)[PC.webPaso(p)] || [, ''])[1]);
        alCambiarWeb();
      }
    });
    contarCats();
    document.querySelectorAll('[data-pedir]').forEach(b => b.onclick = () => {
      st.suc = b.dataset.pedir; guardar();
      if (cuantos()) abrirPedido();
      else { abrirMenu(PC.CATEGORIAS[0].id, b); PC.aviso('Elija lo que quiere de ' + PC.suc(st.suc).corto); }
    });
    pintarEv(false);
  };

  const evItems = (db && db.evItems) || PC.EV_ITEMS;
  const r2 = n => Math.round(n * 100) / 100;
  const PASOS = ['Qué celebra', 'Cuántos y cuándo', 'Paquete', 'Sus datos'];
  const LUGARES_TODOS = [['local', 'En el local', 'sucursal'], ['recogen', 'Lo recogen', 'bolsa'], ['llevamos', 'Se lo llevamos', 'moto']];
  const espacios = () => PC.sucsConEspacio();
  const LUGARES = espacios().length ? LUGARES_TODOS : LUGARES_TODOS.slice(1);
  if (!espacios().length) ev.lugar = 'recogen';
  const sucFinal = () => ev.lugar === 'local' ? (espacios().some(s => s.id === ev.suc) ? ev.suc : espacios()[0].id) : PC.sucQueLleva(db);
  const viaje = evItems.find(i => i.id === 'viaje');
  const cantEv = (it, por) => {
    if (it.fijo) return 1;
    if (it.cada) return Math.max(1, Math.ceil(ev.personas / it.cada));
    const r = it.redondeo || 1;
    return Math.round(Math.ceil((ev.personas * por - 1e-9) / r) * r * 100) / 100;
  };
  const porDe = pid => { const por = { ...paquetes.find(x => x.id === pid).por }; if (ev.lugar === 'llevamos') por.viaje = 1; return por; };
  const lineasEv = pid => { const por = porDe(pid); return evItems.filter(it => por[it.id] > 0).map(it => ({ id: it.id, nombre: it.nombre, unidad: it.unidad, cant: cantEv(it, por[it.id]), precio: it.precio })); };
  const totalEv = pid => r2(lineasEv(pid).reduce((a, l) => a + l.cant * l.precio, 0));
  const hora12 = h => { const [H, M] = h.split(':').map(Number); return (H % 12 || 12) + ':' + String(M).padStart(2, '0'); };
  const horaTxt = h => hora12(h) + (Number(h.split(':')[0]) < 12 ? ' a. m.' : ' p. m.');
  const fechaTxt = () => ev.fecha ? PC.fechaLarga(ev.fecha) + (ev.hora ? ', ' + horaTxt(ev.hora) : '') : '';
  const fechaD = f => new Date(f + 'T12:00:00');
  const sumar = (f, n) => { const d = fechaD(f); d.setDate(d.getDate() + n); return PC.fechaDe(d); };
  const proximo = dia => { let f = manana(); while (fechaD(f).getDay() !== dia) f = sumar(f, 1); return f; };
  const cal = { mes: '' };
  const tope = () => sumar(PC.hoy(), 365).slice(0, 7);
  const HORAS = [['Mañana', 8, 11.5], ['Mediodía', 12, 14.5], ['Tarde y noche', 15, 21]];
  const calHtml = dir => {
    const [y, m] = cal.mes.split('-').map(Number);
    const primero = new Date(y, m - 1, 1, 12);
    const vacios = (primero.getDay() + 6) % 7;
    const dias = new Date(y, m, 0).getDate();
    const min = manana();
    const celdas = [];
    for (let k = 0; k < vacios; k++) celdas.push('<span></span>');
    for (let d = 1; d <= dias; d++) {
      const f = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const no = f < min || f.slice(0, 7) > tope();
      celdas.push(`<button class="pg-dia ${f === ev.fecha ? 'activo' : ''} ${f === PC.hoy() ? 'hoy' : ''}" data-dia="${f}" ${no ? 'disabled' : ''} aria-pressed="${f === ev.fecha}" aria-label="${PC.fechaLarga(f)}" tabindex="${f === (ev.fecha && ev.fecha.slice(0, 7) === cal.mes ? ev.fecha : '') ? 0 : -1}">${d}</button>`);
    }
    return `<div class="pg-cal-cab">
        <button class="pg-cal-fl" data-mes="-1" ${cal.mes <= PC.hoy().slice(0, 7) ? 'disabled' : ''} title="Mes anterior" aria-label="Mes anterior">${PC.icono('atras')}</button>
        <b aria-live="polite">${PC.MESES[m - 1].replace(/^./, x => x.toUpperCase())} ${y}</b>
        <button class="pg-cal-fl" data-mes="1" ${cal.mes >= tope() ? 'disabled' : ''} title="Mes siguiente" aria-label="Mes siguiente">${PC.icono('flecha')}</button>
      </div>
      <div class="pg-cal-sem" aria-hidden="true">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="pg-cal-dias ${dir ? 'va-' + dir : ''}" role="group" aria-label="Días de ${PC.MESES[m - 1]}">${celdas.join('')}</div>`;
  };
  const rapidas = () => [['Este sábado', proximo(6)], ['Este domingo', proximo(0)], ['En 15 días', sumar(PC.hoy(), 15)], ['En un mes', sumar(PC.hoy(), 30)]];
  const elegidaTxt = () => ev.fecha ? `<span class="pg-elegida-v" key="${ev.fecha}">${PC.icono('calendario')}<span>${PC.fechaLarga(ev.fecha).replace(/^./, x => x.toUpperCase())}${ev.hora ? ' · ' + horaTxt(ev.hora) : ''}</span></span>` : '<span class="pg-elegida-v vacia">Toque un día en el calendario</span>';
  const manana = () => { const d = new Date(PC.hoy() + 'T12:00:00'); d.setDate(d.getDate() + 1); return PC.fechaDe(d); };
  const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pintarRes = () => {
    const r = document.getElementById('ev-res');
    if (!r) return;
    r.classList.toggle('sin-datos', ev.paso === 1);
    const paq = paquetes.find(x => x.id === ev.paquete);
    const fila = (ic, et, val) => `<li class="${val ? '' : 'falta'}">${PC.icono(ic)}<span><small>${et}</small><b>${val ? PC.esc(val) : '—'}</b></span></li>`;
    r.innerHTML = `<h3>Su evento</h3>
      <ul>
        ${fila('regalo', 'Celebra', ev.tipo)}
        ${fila('equipo', 'Personas', ev.paso > 1 ? String(ev.personas) : '')}
        ${fila('calendario', 'Fecha', fechaTxt())}
        ${fila('plato', 'Paquete', ev.paso > 2 ? paq.nombre : '')}
        ${fila(LUGARES.find(l => l[0] === ev.lugar)[2], 'Dónde', ev.paso > 3 ? LUGARES.find(l => l[0] === ev.lugar)[1] : '')}
      </ul>
      <div class="pg-ev-tot ${ev.paso > 2 ? '' : 'oculto'}"><span>Aproximado</span><b>${PC.q(totalEv(ev.paquete))}</b><small>${PC.q(totalEv(ev.paquete) / Math.max(1, ev.personas))} por persona</small></div>`;
  };

  const pintarEv = (animar, atras) => {
    const c = document.getElementById('ev-flujo');
    if (!c) return;
    const barra = `<div class="pg-pasos" aria-label="Paso ${Math.min(ev.paso, 4)} de 4">${PASOS.map((t, k) => `<span class="${k + 1 < ev.paso ? 'paso-ok' : k + 1 === ev.paso ? 'actual' : ''}"><i></i><small>${t}</small></span>`).join('')}</div>`;
    const pie = (sig, txt, ic) => `<div class="pg-ev-pie">
      ${ev.paso > 1 ? `<button class="btn btn-sec" id="ev-atras" title="Volver al paso anterior">${PC.icono('atras')}<span>Atrás</span></button>` : '<span></span>'}
      ${sig ? `<button class="btn btn-pri" id="ev-sig" title="${txt}">${ic === 'whatsapp' ? PC.icono('whatsapp') : ''}<span>${txt}</span>${ic === 'whatsapp' ? '' : PC.icono('flecha')}</button>` : ''}
    </div>`;
    let h = '';
    if (ev.paso === 1) h = `<h3>¿Qué celebra?</h3>
      <div class="pg-tipos">${PC.TIPOS_EVENTO.map(t => `<button class="pg-tipo ${ev.tipo === t ? 'activo' : ''}" data-tipo="${t}" title="${t}">${t}</button>`).join('')}</div>`;
    else if (ev.paso === 2) h = `<h3>¿Para cuántas personas y cuándo?</h3>
      <div class="campo"><span>Personas</span>
        <div class="pg-pers">
          <div class="pg-cant grande" role="group" aria-label="Personas"><button class="pg-mm" data-pp="-5" title="5 menos" aria-label="5 menos">${PC.icono('menos')}</button><input class="pg-num" id="ev-pers" type="number" min="10" max="2000" inputmode="numeric" value="${ev.personas}" aria-label="Personas" title="Escriba cuántas personas"><button class="pg-mm" data-pp="5" title="5 más" aria-label="5 más">${PC.icono('mas')}</button></div>
          <div class="chips">${[20, 30, 50, 100].map(n => `<button class="chip ${ev.personas === n ? 'activo' : ''}" data-pn="${n}" title="${n} personas">${n}</button>`).join('')}</div>
        </div>
      </div>
      <div class="pg-cuando">
        <div class="campo"><span>Fecha</span>
          <div class="chips pg-rapidas">${rapidas().map(([t, f]) => `<button class="chip ${ev.fecha === f ? 'activo' : ''}" data-rapida="${f}" title="${PC.fechaLarga(f)}">${t}</button>`).join('')}</div>
          <div class="pg-cal" id="ev-cal">${calHtml('')}</div>
        </div>
        <div class="campo"><span>Hora</span>
          <div class="pg-horas">${HORAS.map(([t, a, b]) => { const hs = []; for (let x = a; x <= b; x += 0.5) hs.push(String(Math.floor(x)).padStart(2, '0') + ':' + (x % 1 ? '30' : '00')); return `<div class="pg-hgrupo"><small>${t}</small><div class="pg-hchips">${hs.map(h => `<button class="pg-hora ${ev.hora === h ? 'activo' : ''}" data-hora="${h}" aria-pressed="${ev.hora === h}" title="${horaTxt(h)}">${hora12(h)}</button>`).join('')}</div></div>`; }).join('')}</div>
        </div>
      </div>
      <p class="pg-elegida" id="ev-elegida" aria-live="polite">${elegidaTxt()}</p>
      ${pie(true, 'Siguiente')}`;
    else if (ev.paso === 3) h = `<h3>Elija el paquete</h3>
      <div class="pg-paqs" role="radiogroup" aria-label="Paquete">${paquetes.map(p => { const t = totalEv(p.id); return `<button class="pg-paq ${ev.paquete === p.id ? 'activo' : ''}" role="radio" aria-checked="${ev.paquete === p.id}" data-paq="${p.id}" title="Elegir el paquete ${PC.esc(p.nombre)}">
        <span class="pg-paq-txt"><b>${PC.esc(p.nombre)}</b><span>${PC.esc(p.desc)}</span></span>
        <span class="pg-paq-pre"><b>${PC.q(t)}</b><small>${PC.q(t / Math.max(1, ev.personas))} c/u</small></span>
      </button>`; }).join('')}</div>
      <p class="tenue pg-ev-nota">Precio aproximado para ${ev.personas} personas. Se lo confirmamos por WhatsApp.</p>
      ${pie(true, 'Siguiente')}`;
    else if (ev.paso === 4) h = `<h3>¿Dónde y a nombre de quién?</h3>
      <div class="campo"><span>Dónde</span><div class="chips">${LUGARES.map(([id, n, ic]) => `<button class="chip ${ev.lugar === id ? 'activo' : ''}" data-lugar="${id}" title="${n}">${PC.icono(ic)}<span>${n}${id === 'llevamos' && viaje ? ' · ' + PC.q(viaje.precio) : ''}</span></button>`).join('')}</div></div>
      ${ev.lugar === 'llevamos' ? `<label class="campo"><span>Dirección del evento</span><input class="entrada" id="ev-dir" maxlength="140" autocomplete="street-address" value="${PC.esc(ev.dir)}"></label>` : ''}
      ${ev.lugar === 'local' ? (espacios().length > 1 ? `<div class="campo"><span>¿En cuál sucursal?</span><div class="chips">${espacios().map(sc => `<button class="chip ${ev.suc === sc.id ? 'activo' : ''}" data-esuc="${sc.id}" title="${PC.esc(sc.nombre)}">${PC.esc(sc.corto)}</button>`).join('')}</div></div>` : `<p class="pg-ev-donde">${PC.icono('sucursal')}<span>En ${PC.esc(PC.suc(sucFinal()).nombre)}</span></p>`) : ''}
      <div class="pg-ev-fila">
        <label class="campo"><span>Su nombre</span><input class="entrada" id="ev-nom" maxlength="60" autocomplete="name" value="${PC.esc(ev.nombre)}"></label>
        <label class="campo"><span>Teléfono</span><input class="entrada" id="ev-tel" type="tel" inputmode="tel" maxlength="15" autocomplete="tel" value="${PC.esc(ev.tel)}"></label>
      </div>
      ${pie(true, 'Mandar por WhatsApp', 'whatsapp')}`;
    else h = `<div class="pg-ev-listo">
        <i>${PC.icono('check')}</i>
        <h3>¡Listo, ${PC.esc(ev.nombre.trim().split(' ')[0])}!</h3>
        <p>Su cotización va por WhatsApp. Le confirmamos el precio y la fecha.</p>
        <button class="btn btn-sec" id="ev-otro" title="Empezar otra cotización">${PC.icono('mas')}<span>Cotizar otro evento</span></button>
      </div>`;
    c.innerHTML = (ev.paso <= 4 ? barra : '') + `<div class="pg-ev-paso ${animar ? (atras ? 'entra-atras' : 'entra') : ''}">${h}</div>`;
    conectarEv(c);
    pintarRes();
    if (animar) {
      const top = c.getBoundingClientRect().top;
      if (top < 80 || top > innerHeight * 0.6) c.scrollIntoView({ block: 'start', behavior: reducir() ? 'auto' : 'smooth' });
      const f = c.querySelector('.pg-ev-paso h3');
      if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
    }
  };

  const irEv = (n, atras) => { ev.paso = n; if (n === 2 && !cal.mes) cal.mes = (ev.fecha || manana()).slice(0, 7); pintarEv(true, atras); };

  const validar = () => {
    if (ev.paso === 2) {
      const calF = () => { const d = document.querySelector('#ev-cal .pg-dia:not([disabled])'); if (d) d.focus(); };
      if (!(ev.personas >= 10)) { PC.aviso('Para eventos, desde 10 personas', 'error'); document.getElementById('ev-pers').focus(); return false; }
      if (!ev.fecha) { PC.aviso('Elija la fecha en el calendario', 'error'); calF(); return false; }
      if (ev.fecha <= PC.hoy()) { PC.aviso('Elija una fecha desde mañana', 'error'); calF(); return false; }
    }
    if (ev.paso === 4) {
      if (ev.lugar === 'llevamos' && !ev.dir.trim()) { PC.aviso('Escriba la dirección', 'error'); document.getElementById('ev-dir').focus(); return false; }
      if (!ev.nombre.trim()) { PC.aviso('Escriba su nombre', 'error'); document.getElementById('ev-nom').focus(); return false; }
      if (String(ev.tel).replace(/\D/g, '').length < 8) { PC.aviso('Escriba su teléfono', 'error'); document.getElementById('ev-tel').focus(); return false; }
    }
    return true;
  };

  const guardarEnSistema = () => {
    try {
      const d = JSON.parse(localStorage.getItem(PC.CLAVE) || 'null');
      if (!d || !Array.isArray(d.eventos)) return;
      const lugar = LUGARES.find(l => l[0] === ev.lugar);
      d.eventos.push({ id: PC.id('e'), suc: sucFinal(), creado: PC.hoy(), usuario: 'web', estado: 'cotizado', pagos: [], cliente: ev.nombre.trim(), tel: String(ev.tel).replace(/\D/g, ''), tipo: ev.tipo, fecha: ev.fecha, hora: ev.hora || '12:00', lugar: lugar[0], dir: ev.lugar === 'llevamos' ? ev.dir.trim() : '', personas: ev.personas, paquete: ev.paquete, cambios: false, por: porDe(ev.paquete), lineas: lineasEv(ev.paquete), otros: [], descuento: 0, nota: 'Pedida desde la página', web: true });
      localStorage.setItem(PC.CLAVE, JSON.stringify(d));
    } catch (e) {}
  };

  const mandarEv = () => {
    const paq = paquetes.find(x => x.id === ev.paquete);
    const t = totalEv(ev.paquete);
    const texto = [
      'Hola, quiero cotizar un evento:',
      '',
      'Celebramos: ' + ev.tipo,
      'Personas: ' + ev.personas,
      'Fecha: ' + fechaTxt(),
      'Paquete: ' + paq.nombre + ' (' + paq.desc.toLowerCase() + ')',
      'Dónde: ' + LUGARES.find(l => l[0] === ev.lugar)[1] + (ev.lugar === 'llevamos' ? ' · ' + ev.dir.trim() : ''),
      ...(ev.lugar === 'local' ? ['Sucursal: ' + PC.suc(sucFinal()).nombre] : []),
      '',
      'Aproximado: ' + PC.q(t) + ' (' + PC.q(t / Math.max(1, ev.personas)) + ' por persona)',
      'Nombre: ' + ev.nombre.trim(),
      'Teléfono: ' + ev.tel
    ].join('\n');
    guardarEnSistema();
    PC.whatsapp(texto, PC.suc(sucFinal()).wa);
    irEv(5);
  };

  const conectarEv = c => {
    const $ = sel => c.querySelector(sel);
    c.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { ev.tipo = b.dataset.tipo; irEv(2); });
    const at = $('#ev-atras'); if (at) at.onclick = () => irEv(ev.paso - 1, true);
    const sg = $('#ev-sig'); if (sg) sg.onclick = () => { if (!validar()) return; if (ev.paso === 4) mandarEv(); else irEv(ev.paso + 1); };
    const fijarPers = n => {
      ev.personas = Math.min(2000, Math.max(0, n));
      const i = $('#ev-pers'); if (i && document.activeElement !== i) i.value = ev.personas;
      c.querySelectorAll('[data-pn]').forEach(x => x.classList.toggle('activo', Number(x.dataset.pn) === ev.personas));
      pintarRes();
    };
    c.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => fijarPers(Math.max(10, ev.personas + Number(b.dataset.pp))));
    c.querySelectorAll('[data-pn]').forEach(b => b.onclick = () => fijarPers(Number(b.dataset.pn)));
    const pe = $('#ev-pers');
    if (pe) { pe.onfocus = () => pe.select(); pe.oninput = () => fijarPers(parseInt(pe.value, 10) || 0); pe.onchange = () => { pe.value = ev.personas; }; }
    const calEl = $('#ev-cal');
    if (calEl) {
      const elegida = () => { const e = $('#ev-elegida'); if (e) e.innerHTML = elegidaTxt(); };
      const pintarCal = dir => { calEl.innerHTML = calHtml(dir); conectarCal(); };
      const marcar = f => {
        ev.fecha = f;
        if (f.slice(0, 7) !== cal.mes) { const dir = f.slice(0, 7) > cal.mes ? 'der' : 'izq'; cal.mes = f.slice(0, 7); pintarCal(dir); }
        calEl.querySelectorAll('.pg-dia').forEach(b => { const on = b.dataset.dia === f; b.classList.toggle('activo', on); b.classList.toggle('pop', on); b.setAttribute('aria-pressed', on); b.tabIndex = on ? 0 : -1; });
        c.querySelectorAll('[data-rapida]').forEach(b => b.classList.toggle('activo', b.dataset.rapida === f));
        elegida(); pintarRes();
      };
      const conectarCal = () => {
        calEl.querySelectorAll('[data-mes]').forEach(b => b.onclick = () => {
          const [y, m] = cal.mes.split('-').map(Number);
          const d = new Date(y, m - 1 + Number(b.dataset.mes), 1, 12);
          cal.mes = PC.fechaDe(d).slice(0, 7);
          pintarCal(Number(b.dataset.mes) > 0 ? 'der' : 'izq');
        });
        const dias = [...calEl.querySelectorAll('.pg-dia')];
        if (!dias.some(b => b.tabIndex === 0)) { const p = dias.find(b => !b.disabled); if (p) p.tabIndex = 0; }
        dias.forEach(b => {
          b.onclick = () => marcar(b.dataset.dia);
          b.onkeydown = e => {
            const paso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
            if (!paso) return;
            e.preventDefault();
            const f = sumar(b.dataset.dia, paso);
            if (f < manana() || f.slice(0, 7) > tope()) return;
            if (f.slice(0, 7) !== cal.mes) { cal.mes = f.slice(0, 7); pintarCal(paso > 0 ? 'der' : 'izq'); }
            const n = calEl.querySelector(`[data-dia="${f}"]`);
            if (n) { calEl.querySelectorAll('.pg-dia').forEach(x => x.tabIndex = -1); n.tabIndex = 0; n.focus(); }
          };
        });
      };
      conectarCal();
      c.querySelectorAll('[data-rapida]').forEach(b => b.onclick = () => marcar(b.dataset.rapida));
      c.querySelectorAll('[data-hora]').forEach(b => b.onclick = () => {
        ev.hora = b.dataset.hora;
        c.querySelectorAll('[data-hora]').forEach(x => { const on = x === b; x.classList.toggle('activo', on); x.classList.toggle('pop', on); x.setAttribute('aria-pressed', on); });
        elegida(); pintarRes();
      });
    }
    c.querySelectorAll('[data-paq]').forEach(b => b.onclick = () => { ev.paquete = b.dataset.paq; c.querySelectorAll('[data-paq]').forEach(x => { const on = x === b; x.classList.toggle('activo', on); x.setAttribute('aria-checked', on); }); pintarRes(); });
    c.querySelectorAll('[data-lugar]').forEach(b => b.onclick = () => { ev.lugar = b.dataset.lugar; pintarEv(false); });
    c.querySelectorAll('[data-esuc]').forEach(b => b.onclick = () => { ev.suc = b.dataset.esuc; c.querySelectorAll('[data-esuc]').forEach(x => x.classList.toggle('activo', x === b)); });
    [['#ev-dir', 'dir'], ['#ev-nom', 'nombre'], ['#ev-tel', 'tel']].forEach(([sel, k]) => { const i = $(sel); if (i) i.oninput = () => { ev[k] = i.value; }; });
    c.querySelectorAll('.pg-ev-paso input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter' && sg) { e.preventDefault(); sg.click(); } }));
    const ot = $('#ev-otro'); if (ot) ot.onclick = () => { Object.assign(ev, { paso: 1, tipo: '', fecha: '', dir: '' }); pintarEv(true, true); };
  };

  pintar();
})();
