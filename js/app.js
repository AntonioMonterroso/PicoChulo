PC.vistas = {};
PC.estado = { cat: 'tacos', cuentaId: null, sub: {} };

PC.MENU = [
  { id: 'sucursales', nombre: 'Sucursales', corto: 'Todas', icono: 'sucursal' },
  { id: 'caja', nombre: 'Vender', corto: 'Vender', icono: 'caja' },
  { id: 'compras', nombre: 'Compras y gastos', corto: 'Compras', icono: 'compras' },
  { id: 'cazo', nombre: 'Carne e inventario', corto: 'Inventario', movil: 'Carne', icono: 'olla' },
  { id: 'personal', nombre: 'Personal y propinas', corto: 'Personal', movil: 'Equipo', icono: 'equipo' },
  { id: 'eventos', nombre: 'Eventos', corto: 'Eventos', icono: 'regalo' },
  { id: 'cierre', nombre: 'Cierre del día', corto: 'Cierre', icono: 'cuaderno' }
];

PC.VISTAS_PUESTO = [
  { id: 'mesero', nombre: 'Mesas', corto: 'Mesas', icono: 'mesa' },
  { id: 'cocina', nombre: 'Pedidos', corto: 'Pedidos', icono: 'cocina' },
  { id: 'carne', nombre: 'Carne', corto: 'Carne', icono: 'olla' }
];

PC.ORDEN_VISTAS = ['sucursales', 'mesero', 'cocina', 'carne', 'caja', 'compras', 'cazo', 'personal', 'eventos', 'cierre'];

PC.ROLES = {
  dueno: ['sucursales', 'compras', 'cazo', 'personal', 'eventos', 'cierre', 'caja'],
  caja: ['caja', 'compras', 'eventos', 'personal', 'cierre'],
  mesero: ['mesero'],
  cocina: ['cocina', 'carne']
};

PC.PERMISOS = [['caja', 'Vender'], ['cocina', 'Pedidos de cocina'], ['carne', 'Carne'], ['compras', 'Compras y gastos'], ['cazo', 'Carne e inventario'], ['personal', 'Personal y propinas'], ['eventos', 'Eventos'], ['cierre', 'Cierre del día']];

PC.fija = (() => { const q = new URLSearchParams(location.search); return q.get('como') ? { usuario: q.get('como'), suc: q.get('suc') || 'centro' } : null; })();
PC.temaFijo = new URLSearchParams(location.search).get('tema');
PC.sesion = () => { if (PC.fija) return PC.fija; try { return JSON.parse(sessionStorage.getItem('picochulo.sesion') || 'null'); } catch (e) { return null; } };
PC.ponerSesion = s => PC.fija ? (PC.fija = s || PC.fija) : s ? sessionStorage.setItem('picochulo.sesion', JSON.stringify(s)) : sessionStorage.removeItem('picochulo.sesion');
PC.usuario = () => {
  const s = PC.sesion();
  if (!s) return null;
  const u = PC.USUARIOS.find(x => x.id === s.usuario);
  if (u) return u;
  const p = PC.db && PC.db.personal.find(x => x.id === s.usuario && x.activo !== false);
  return p ? { id: p.id, nombre: p.nombre, rol: p.tipo, persona: p } : null;
};
PC.rol = () => (PC.usuario() || {}).rol;
PC.permitidas = () => {
  const u = PC.usuario();
  if (!u) return [];
  const base = PC.ROLES[u.rol] || [];
  const extra = (u.persona && u.persona.permisos) || [];
  return [...base, ...PC.ORDEN_VISTAS.filter(id => extra.includes(id) && !base.includes(id))];
};
PC.modoMesero = () => PC.rol() === 'mesero' && !PC.permitidas().includes('caja');
PC.puede = id => PC.permitidas().includes(id) || (id === 'caja' && PC.rol() === 'mesero');
PC.inicio = () => PC.permitidas()[0] || 'caja';
PC.menuDe = () => { const todas = [...PC.MENU, ...PC.VISTAS_PUESTO]; return PC.permitidas().map(id => todas.find(m => m.id === id)).filter(Boolean); };
PC.entrarPorPin = (pin, suc) => {
  const u = PC.usuarioPorPin(pin);
  if (u) return u;
  const p = PC.db.personal.find(x => x.pin === pin && x.activo !== false);
  return p ? { id: p.id, nombre: p.nombre, rol: p.tipo, persona: p } : null;
};
PC.sucActual = () => { const s = PC.sesion(); return s ? s.suc : null; };
PC.esDueno = () => { const u = PC.usuario(); return !!u && u.rol === 'dueno'; };

PC.tema = () => {
  if (PC.temaFijo) return PC.temaFijo;
  const u = PC.usuario();
  const p = u && PC.db.prefs[u.id];
  if (p && p.tema) return p.tema;
  return sessionStorage.getItem('picochulo.tema') || 'claro';
};
PC.aplicarTema = () => document.documentElement.setAttribute('data-tema', PC.tema());
PC.cambiarTema = () => {
  const u = PC.usuario();
  const nuevo = PC.tema() === 'oscuro' ? 'claro' : 'oscuro';
  if (u) { PC.db.prefs[u.id] = { ...(PC.db.prefs[u.id] || {}), tema: nuevo }; PC.guardar(); }
  else { sessionStorage.setItem('picochulo.tema', nuevo); document.documentElement.setAttribute('data-tema', nuevo); }
  const cambiar = () => { if (u) PC.aplicarTema(); PC.pintarBarra(); };
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(cambiar); else cambiar();
};

PC.cambiarPersona = async () => {
  const suc = PC.sucActual();
  const otro = await PC.pedirPin({ titulo: 'Cambiar de persona', texto: 'PIN de quien va a usar el aparato', validar: pin => PC.entrarPorPin(pin, suc) });
  if (!otro) return;
  PC.ponerSesion({ usuario: otro.id, suc });
  PC.estado.cuentaId = null; PC.estado.borrador = null; PC.estado.sueldos = null; PC.estado.sub = {};
  PC.aplicarTema();
  location.hash = '#/' + PC.inicio();
  PC.pintarBarra(); PC.pintarVista();
  PC.aviso('Hola, ' + otro.nombre);
};

PC.ruta = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || PC.inicio());

PC.iniciar = () => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  PC.cargar();
  PC.aplicarTema();
  window.addEventListener('hashchange', PC.pintar);
  window.addEventListener('storage', e => {
    if (!PC.sesion()) return;
    if (e.key === PC.CLAVE_LLAMADAS) PC.llegaronLlamadas();
    if (e.key === PC.CLAVE && e.newValue) {
      try { const d = JSON.parse(e.newValue); if (d && d.version === PC.db.version) { PC.db = d; if (!PC.$('.ventana-fondo') && !PC.$('.hoja-fondo')) { PC.pintarBarra(); PC.pintarVista(); } } } catch (x) {}
    }
  });
  PC.pintar();
  setInterval(() => { if (!PC.sesion() || PC.$('.ventana-fondo')) return; if (PC.ruta() === 'caja' && !PC.modoMesero()) PC.pintarAbiertas(); else if (['personal', 'mesero', 'cocina'].includes(PC.ruta())) PC.pintarVista(); }, 20000);
};

PC.pintar = () => {
  const s = PC.sesion();
  if (!s) return PC.pintarEntrada();
  if (!PC.$('.app')) PC.pintarApp();
  PC.pintarBarra();
  PC.pintarVista();
};

PC.pintarEntrada = () => {
  document.body.innerHTML = `
    <main class="entrada-pantalla">
      <div class="entrada-caja">
        <img class="entrada-logo" src="img/logo-recortado.png" alt="Carnitas El Pico Chulo">
        <div>
          <p class="entrada-lema">Carnitas estilo Michoacán</p>
          <p class="entrada-sub">Elija la sucursal</p>
        </div>
        <div class="sucursales">
          ${PC.SUCURSALES.map(s => {
            const abiertas = PC.db.cuentas.filter(c => c.suc === s.id).length;
            return `<button class="sucursal-tarjeta" data-suc="${s.id}" title="Entrar a ${PC.esc(s.nombre)}">
              <h3>${PC.esc(s.nombre)}</h3>
              <p>${PC.esc(s.dir)}</p>
              <div class="datos"><span class="etiqueta et-naranja">${s.mesas} mesas</span><span class="etiqueta ${abiertas ? 'et-rojo' : 'et-verde'}">${abiertas ? abiertas + (abiertas === 1 ? ' cuenta abierta' : ' cuentas abiertas') : 'Sin cuentas abiertas'}</span></div>
            </button>`;
          }).join('')}
        </div>
        <div class="entrada-pie">
          <span>Demo · dueño 0000 · caja 2103 · mesero 2102 · cocina 2101</span>
          <button class="btn btn-sec btn-chico" id="tema-entrada" title="Cambiar entre claro y oscuro">${PC.icono(PC.tema() === 'oscuro' ? 'sol' : 'luna')}<span>${PC.tema() === 'oscuro' ? 'Claro' : 'Oscuro'}</span></button>
          <button class="btn btn-sec btn-chico" id="reiniciar" title="Borra lo que se hizo en la demo y vuelve a los datos de ejemplo">${PC.icono('repetir')}<span>Reiniciar la demo</span></button>
        </div>
      </div>
    </main>`;
  PC.$$('.sucursal-tarjeta').forEach(b => b.onclick = async () => {
    const s = PC.suc(b.dataset.suc);
    const de = t => (PC.personalDe(s.id).find(p => p.tipo === t) || {}).pin;
    const u = await PC.pedirPin({ titulo: s.nombre, texto: 'Su PIN', validar: pin => PC.entrarPorPin(pin, s.id), ayuda: `Demo: dueño 0000 · caja ${de('caja')} · mesero ${de('mesero') || '—'} · cocina ${de('cocina')}` });
    if (!u) return;
    PC.ponerSesion({ usuario: u.id, suc: s.id });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.aplicarTema();
    document.body.innerHTML = '';
    location.hash = '#/' + PC.inicio();
    PC.pintar();
    PC.aviso('Bienvenido, ' + u.nombre + ' · ' + s.corto);
  });
  PC.$('#tema-entrada').onclick = () => { PC.cambiarTema(); PC.pintarEntrada(); };
  PC.$('#reiniciar').onclick = async () => {
    if (await PC.preguntar({ titulo: 'Reiniciar la demo', texto: 'Se borra lo que se hizo y vuelven los datos de ejemplo de hoy.', si: 'Reiniciar' })) { PC.reiniciar(); PC.pintarEntrada(); PC.aviso('Demo reiniciada'); }
  };
};

PC.pintarApp = () => {
  document.body.innerHTML = `
    <div class="app">
      <header class="barra">
        <div class="barra-fila" id="barra"></div>
        <nav class="menu" id="menu" aria-label="Secciones"></nav>
        <div class="zigzag" aria-hidden="true"></div>
      </header>
      <main class="contenido" id="vista"></main>
    </div>
    <nav class="nav-movil" id="nav-movil" aria-label="Secciones"></nav>
    <div id="impresion"></div>`;
};

PC.pintarBarra = () => {
  const u = PC.usuario();
  const s = PC.suc(PC.sucActual());
  const r = PC.ruta();
  PC.$('#barra').innerHTML = `
    <img class="barra-logo" src="img/logo-320.png" alt="">
    <div class="barra-marca"><strong>El Pico Chulo</strong><small>${PC.fechaLarga(PC.hoy())}</small></div>
    <button class="barra-suc" id="cambiar-suc" ${PC.esDueno() ? 'title="Cambiar de sucursal"' : 'disabled title="Solo el dueño cambia de sucursal"'}>${PC.icono('sucursal')}<span>${PC.esc(s.corto)}</span></button>
    <span class="barra-espacio"></span>
    <button class="barra-usuario" id="cambiar-persona" title="Cambiar de persona con su PIN">${PC.icono('usuario')}<span>${PC.esc(u.nombre)}</span>${PC.icono('repetir')}</button>
    <button class="btn-icono" id="ayuda" title="¿Cómo funciona esta pantalla?" aria-label="Cómo funciona esta pantalla">${PC.icono('ayuda')}</button>
    <button class="btn-icono" id="tema" title="Cambiar a modo ${PC.tema() === 'oscuro' ? 'claro' : 'oscuro'}" aria-label="Cambiar tema">${PC.icono(PC.tema() === 'oscuro' ? 'sol' : 'luna')}</button>
    <button class="btn-icono" id="salir" title="Salir y volver a elegir sucursal" aria-label="Salir">${PC.icono('salir')}</button>`;
  const nLl = PC.pendientes ? PC.pendientes(PC.sucActual()).length : 0;
  const menu = PC.menuDe();
  const nTr = (PC.db.traslados || []).filter(t => t.estado === 'camino').length;
  const act = r === 'caja' && PC.modoMesero() ? 'mesero' : r;
  const enlaces = m => `<a href="#/${m.id}" class="${act === m.id ? 'activo' : ''}" title="Ir a ${m.nombre}">${PC.icono(m.icono)}${m.id === 'sucursales' && nTr ? `<b class="globo" title="${nTr} en camino">${nTr}</b>` : ''}${m.id === 'caja' && nLl ? `<b class="globo" title="${nLl} ${nLl === 1 ? 'mesa llama' : 'mesas llaman'}">${nLl}</b>` : ''}<span>`;
  PC.$('#menu').innerHTML = menu.map(m => enlaces(m) + '<span class="m-largo">' + m.nombre + '</span><span class="m-corto">' + m.corto + '</span></span></a>').join('');
  PC.$('#nav-movil').innerHTML = menu.map(m => enlaces(m) + (m.movil || m.corto) + '</span></a>').join('');
  PC.$('#nav-movil').style.gridTemplateColumns = 'repeat(' + menu.length + ', minmax(0, 1fr))';
  PC.$('.app').classList.toggle('sin-nav', menu.length < 2);
  PC.$('#menu').classList.toggle('oculto', menu.length < 2);
  PC.$('#tema').onclick = PC.cambiarTema;
  PC.$('#ayuda').onclick = () => PC.recorrido();
  PC.$('#cambiar-persona').onclick = PC.cambiarPersona;
  PC.$('#salir').onclick = () => { PC.ponerSesion(null); PC.estado.cuentaId = null; PC.estado.sueldos = null; location.hash = ''; PC.aplicarTema(); PC.pintarEntrada(); };
  const cs = PC.$('#cambiar-suc');
  if (PC.esDueno()) cs.onclick = () => {
    PC.ventana({
      titulo: 'Cambiar de sucursal', ancho: 460,
      cuerpo: '<div class="pila" style="gap:10px">' + PC.SUCURSALES.map(x => `<button class="btn ${x.id === s.id ? 'btn-pri' : 'btn-sec'} btn-ancho" data-s="${x.id}" title="Trabajar en ${PC.esc(x.nombre)}">${PC.icono('sucursal')}<span>${PC.esc(x.nombre)}</span></button>`).join('') + '</div>',
      alAbrir: (v, cerrar) => PC.$$('[data-s]', v).forEach(b => b.onclick = () => {
        PC.ponerSesion({ ...PC.sesion(), suc: b.dataset.s });
        PC.estado.cuentaId = null;
        cerrar(); PC.pintar(); PC.aviso('Ahora está en ' + PC.suc(b.dataset.s).corto);
      })
    });
  };
};

PC.pintarVista = () => {
  const r = PC.ruta();
  if (!PC.usuario()) { PC.ponerSesion(null); return PC.pintarEntrada(); }
  if (!PC.puede(r) || !PC.vistas[r]) { location.replace('#/' + PC.inicio()); return; }
  document.documentElement.classList.toggle('sin-dinero', !PC.puede('cazo'));
  const v = PC.vistas[r];
  const cont = PC.$('#vista');
  if (!cont) return;
  const y = window.scrollY;
  const mismo = cont.dataset.vista === r;
  cont.dataset.vista = r;
  v(cont);
  if (['carne', 'cazo', 'compras', 'cocina'].includes(r) && PC.bannerTraslados) {
    const b = PC.bannerTraslados(PC.sucActual());
    const cab = PC.$('.cabeza', cont);
    if (b && cab) { cab.insertAdjacentHTML('afterend', b); PC.conectarRecibir(cont); }
  }
  document.title = ([...PC.MENU, ...PC.VISTAS_PUESTO].find(m => m.id === r) || { nombre: 'Pedido' }).nombre + ' · El Pico Chulo';
  if (mismo) window.scrollTo(0, y); else window.scrollTo(0, 0);
};

PC.refrescar = () => { PC.guardar(); PC.pintarVista(); if (PC.mapaAbierto) PC.mapaAbierto(); };

document.addEventListener('DOMContentLoaded', PC.iniciar);
