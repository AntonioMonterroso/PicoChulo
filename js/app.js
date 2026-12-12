PC.vistas = {};
PC.estado = { cat: 'tacos', cuentaId: null, sub: {} };

PC.MENU = [
  { id: 'sucursales', nombre: 'Hoy', corto: 'Hoy', icono: 'grafica' },
  { id: 'revisar', nombre: 'Revisar', corto: 'Revisar', icono: 'alerta' },
  { id: 'ajustes', nombre: 'Ajustes', corto: 'Ajustes', icono: 'ajustes' },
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

PC.AREAS = ['caja', 'compras', 'cazo', 'personal', 'eventos', 'cierre'];

PC.QUE_ES = { caja: 'Cobrar y mesas', cazo: 'Carne del día y existencias', personal: 'Asistencia, sueldos y propinas', eventos: 'Cotizar, anticipos y abonos', cierre: 'Cuadrar la caja' };

PC.ORDEN_VISTAS = ['sucursales', 'revisar', 'ajustes', 'mesero', 'cocina', 'carne', 'caja', 'compras', 'cazo', 'personal', 'eventos', 'cierre'];

PC.ROLES = {
  dueno: ['sucursales', 'revisar', 'caja', 'compras', 'cazo', 'personal', 'eventos', 'cierre', 'ajustes'],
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
  return (PC.db && PC.db.ajustes && PC.db.ajustes.tema) || 'claro';
};
PC.COLORES = [['naranja', 'Naranja', '#F28C28'], ['rojo', 'Rojo', '#E5553F'], ['verde', 'Verde', '#4FAE6C'], ['azul', 'Azul', '#4A8FD9'], ['morado', 'Morado', '#C25B9E'], ['cafe', 'Café', '#B97C46'], ['mostaza', 'Mostaza', '#DF9C16'], ['terracota', 'Terracota', '#D46A49'], ['turquesa', 'Turquesa', '#2FC6B7'], ['limon', 'Verde limón', '#89C133'], ['marino', 'Azul marino', '#6989D3'], ['vino', 'Vino', '#CD6A83'], ['grafito', 'Grafito', '#828B97'], ['dorado', 'Dorado', '#C6A82F'], ['rosa', 'Rosa', '#E35490'], ['lila', 'Lila', '#A377CF'], ['menta', 'Menta', '#40B57E']];
PC.color = () => (PC.db && PC.db.ajustes && PC.db.ajustes.color) || 'naranja';
PC.aplicarTema = () => { document.documentElement.setAttribute('data-tema', PC.tema()); document.documentElement.setAttribute('data-color', PC.color()); };
PC.ponerColor = nuevo => {
  if (PC.color() === nuevo) return;
  PC.db.ajustes.color = nuevo; PC.guardar();
  const cambiar = () => { PC.aplicarTema(); PC.pintarVista(); };
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(cambiar); else cambiar();
};
PC.ponerTema = nuevo => {
  if (PC.tema() === nuevo) return;
  PC.db.ajustes.tema = nuevo; PC.guardar();
  const cambiar = () => { PC.aplicarTema(); PC.pintarVista(); };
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

PC.SUBS = { compras: 'compras', cazo: 'cazo', eventos: 'proximos', personal: 'hoy', ajustes: 'precios' };
PC.partes = () => location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
PC.ruta = () => PC.partes()[0] || PC.inicio();
PC.subRuta = () => { try { return decodeURIComponent(PC.partes().slice(1).join('/')); } catch (e) { return ''; } };
PC.conSub = v => v === 'caja' || v === 'sucursales' || v in PC.SUBS;
PC.subDe = v => {
  if (v === 'caja') return PC.estado.cuentaId && PC.db.cuentas.some(c => c.id === PC.estado.cuentaId) ? PC.estado.cuentaId : PC.estado.rapida ? 'rapida' : '';
  if (v === 'sucursales') { const g = PC.estado.gan; return g ? g.tipo + (g.ref && g.ref !== PC.hoy() ? '-' + g.ref : '') : ''; }
  return PC.SUBS[v] ? (PC.estado.sub[v] || PC.SUBS[v]) : '';
};
PC.hashDe = (v, s) => '#/' + v + (s ? '/' + encodeURIComponent(s) : '');
PC.ponerSub = (v, s) => {
  if (v === 'caja') {
    const f = PC.estado.fijada;
    PC.estado.fijada = null;
    if (s === 'rapida' && f && PC.db.cuentas.some(c => c.id === f)) { PC.estado.cuentaId = f; PC.estado.rapida = false; if (PC.sincRuta) PC.sincRuta(); return; }
    const hay = s && PC.db.cuentas.some(c => c.id === s); PC.estado.cuentaId = hay ? s : null; PC.estado.rapida = !hay && s === 'rapida'; return;
  }
  if (v === 'sucursales') {
    if (!s) return;
    const [tipo, ...resto] = s.split('-');
    if (!['dia', 'semana', 'mes'].includes(tipo)) return;
    const ref = resto.join('-');
    PC.estado.gan = { tipo, ref: /^\d{4}-\d{2}-\d{2}$/.test(ref) && ref <= PC.hoy() ? ref : PC.hoy() };
    return;
  }
  if (s && PC.SUBS[v]) PC.estado.sub[v] = s;
};
PC.leerSub = () => { const v = PC.ruta(); if (PC.conSub(v)) PC.ponerSub(v, PC.subRuta()); };
PC.CLAVE_PASOS = 'picochulo.pasos';
PC.pasos = () => { try { return JSON.parse(sessionStorage.getItem(PC.CLAVE_PASOS) || '[]'); } catch (e) { return []; } };
PC.anotarPaso = (h, reemplazar) => {
  let p = PC.pasos();
  if (reemplazar && p.length) p[p.length - 1] = h;
  else if (PC.atras) { const k = p.lastIndexOf(h); p = k >= 0 ? p.slice(0, k + 1) : p.concat(h); }
  else if (p[p.length - 1] !== h) p.push(h);
  sessionStorage.setItem(PC.CLAVE_PASOS, JSON.stringify(p.slice(-60)));
};
PC.colaPop = [];
PC.trasVolver = fn => { if (PC.ignorarPop) PC.colaPop.push(fn); else fn(); };
PC.sincRuta = () => PC.trasVolver(() => {
  const v = PC.ruta();
  if (!PC.conSub(v) || !PC.usuario()) return;
  const h = PC.hashDe(v, PC.subDe(v));
  if (location.hash === h) return;
  const lista = PC.hashDe('caja', '');
  const p = PC.pasos();
  if (v === 'caja' && h === lista && p[p.length - 2] === lista) { PC.ignorarPop = true; history.back(); return; }
  if (v === 'caja' && location.hash === lista) { history.pushState(null, '', h); PC.anotarPaso(h); return; }
  history.replaceState(history.state, '', h); PC.anotarPaso(h, true);
});
PC.irSub = (v, s) => {
  PC.ponerSub(v, s);
  PC.limpiarVacias();
  PC.trasVolver(() => {
    const h = PC.hashDe(v, PC.subDe(v));
    if (location.hash !== h) { history.pushState(null, '', h); PC.anotarPaso(h); }
  });
  PC.pintarVista();
};
PC.volver = () => { if (PC.pasos().length > 1) history.back(); else location.hash = '#/' + PC.inicio(); };
window.addEventListener('popstate', () => { PC.atras = true; clearTimeout(PC.tAtras); PC.tAtras = setTimeout(() => { PC.atras = false; }, 80); });

PC.iniciar = () => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  PC.cargar();
  PC.aplicarTema();
  window.addEventListener('hashchange', PC.pintar);
  window.addEventListener('storage', e => {
    if (!PC.sesion()) return;
    if (e.key === PC.CLAVE_LLAMADAS) PC.llegaronLlamadas();
    if (e.key === PC.CLAVE && e.newValue) {
      try { const d = JSON.parse(e.newValue); if (d && d.version === PC.db.version) { PC.db = d; PC.aplicarSucs(d); PC.aplicarTema(); if (!PC.$('.ventana-fondo') && !PC.$('.hoja-fondo')) { document.documentElement.classList.add('repinta'); PC.pintarBarra(); PC.pintarVista(); clearTimeout(PC.tRepinta); PC.tRepinta = setTimeout(() => document.documentElement.classList.remove('repinta'), 700); } } } catch (x) {}
    }
  });
  PC.pintar();
  setInterval(() => { if (!PC.sesion() || PC.$('.ventana-fondo')) return; if (PC.ruta() === 'caja' && !PC.modoMesero()) PC.pintarAbiertas(); else if (['personal', 'mesero', 'cocina'].includes(PC.ruta())) PC.pintarVista(); }, 20000);
};

PC.limpiarVacias = () => {
  if (!PC.usuario()) return;
  const yo = PC.usuario().id;
  const sigue = PC.ruta() === 'caja' ? PC.estado.cuentaId : null;
  const vacias = PC.db.cuentas.filter(c => c.abrio === yo && !c.items.length && c.id !== sigue);
  if (!vacias.length) return;
  PC.db.cuentas = PC.db.cuentas.filter(c => !vacias.includes(c));
  if (vacias.some(c => c.id === PC.estado.cuentaId)) PC.estado.cuentaId = null;
  PC.guardar();
};
PC.pintar = () => {
  if (PC.cerrarAreas) PC.cerrarAreas();
  const hoja = document.querySelector('.hoja-fondo');
  if (hoja && PC.ruta() !== 'caja') hoja.remove();
  const s = PC.sesion();
  if (!s) return PC.pintarEntrada();
  if (!PC.$('.app')) PC.pintarApp();
  PC.leerSub();
  PC.limpiarVacias();
  PC.anotarPaso(location.hash);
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
          <span>Demo · administrador 0000 · caja 2103 · mesero 2102 · cocina 2101</span>
          <button class="btn btn-sec btn-chico" id="reiniciar" title="Borra lo que se hizo en la demo y vuelve a los datos de ejemplo">${PC.icono('repetir')}<span>Reiniciar la demo</span></button>
        </div>
      </div>
    </main>`;
  PC.$$('.sucursal-tarjeta').forEach(b => b.onclick = async () => {
    const s = PC.suc(b.dataset.suc);
    const de = t => (PC.personalDe(s.id).find(p => p.tipo === t) || {}).pin;
    const u = await PC.pedirPin({ titulo: s.nombre, texto: 'Su PIN', validar: pin => PC.entrarPorPin(pin, s.id), ayuda: `Demo: administrador 0000 · caja ${de('caja')} · mesero ${de('mesero') || '—'} · cocina ${de('cocina')}` });
    if (!u) return;
    PC.ponerSesion({ usuario: u.id, suc: s.id });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.aplicarTema();
    document.body.innerHTML = '';
    location.hash = '#/' + PC.inicio();
    PC.pintar();
    PC.aviso('Bienvenido, ' + u.nombre + ' · ' + s.corto);
  });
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
    <div class="barra-marca"><strong>El Pico Chulo</strong><small class="bm-fecha">${PC.fechaLarga(PC.hoy())}</small><small class="bm-lugar">Retalhuleu</small></div>
    ${PC.esDueno() ? `<button class="barra-suc barra-suc-adm" id="cambiar-suc" title="Cambiar de sucursal">${PC.icono('sucursal')}<span>${PC.esc(s.corto)}</span>${PC.icono('abajo')}</button>` : `<span class="barra-suc" title="Sucursal de hoy">${PC.icono('sucursal')}<span>${PC.esc(s.corto)}</span></span>`}
    <span class="barra-espacio"></span>
    ${(() => { const [a, mm, d] = PC.hoy().split('-').map(Number); const dt = new Date(a, mm - 1, d); return `<div class="barra-cal" role="img" aria-label="Hoy es ${PC.fechaLarga(PC.hoy())}" title="Hoy es ${PC.fechaLarga(PC.hoy())}"><span class="bc-mes">${PC.MESES[mm - 1].slice(0, 3)}</span><b>${d}</b><small>${PC.DIAS[dt.getDay()]}</small></div>`; })()}
    <div class="barra-acc">
    <button class="barra-usuario" id="cambiar-persona" title="Cambiar de persona con su PIN">${PC.icono('usuario')}<span>${PC.esc(u.nombre)}</span>${PC.icono('repetir')}</button>
    <button class="btn-icono" id="ayuda" title="¿Cómo funciona esta pantalla?" aria-label="Cómo funciona esta pantalla">${PC.icono('ayuda')}</button>
    ${PC.esDueno() ? `<a class="btn-icono barra-config ${r === 'ajustes' ? 'activo' : ''}" id="config" href="#/ajustes" title="Ajustes: menú, permisos, sucursales, gastos fijos y pantalla" aria-label="Ajustes">${PC.icono('engrane')}</a>` : ''}
    <button class="btn-icono" id="salir" title="Salir y volver a elegir sucursal" aria-label="Salir">${PC.icono('salir')}</button>
    </div>`;
  const nLl = (PC.pendientes ? PC.pendientes(PC.sucActual()).length : 0) + (PC.webPend ? PC.webPend().length : 0);
  const menu = PC.menuDe();
  const nTr = (PC.db.traslados || []).filter(t => t.estado === 'camino').length;
  const act = r === 'caja' && PC.modoMesero() ? 'mesero' : r;
  const enlaces = m => `<a href="#/${m.id}" class="${act === m.id ? 'activo' : ''}" title="Ir a ${m.nombre}">${PC.icono(m.icono)}${m.id === 'sucursales' && nTr ? `<b class="globo" title="${nTr} en camino">${nTr}</b>` : ''}${m.id === 'caja' && nLl ? `<b class="globo" title="${nLl} por atender">${nLl}</b>` : ''}<span>`;
  if (PC.esDueno()) {
    const m = id => PC.MENU.find(x => x.id === id);
    const area = act !== 'compras' && act !== 'caja' && PC.AREAS.includes(act) ? m(act) : null;
    const nRev = PC.alertas ? PC.alertas(PC.diasAtras(6)).length : 0;
    const a = (x, g) => `<a href="#/${x.id}" class="${act === x.id ? 'activo' : ''}" title="Ir a ${x.nombre}">${PC.icono(x.icono)}${g || ''}<span><span class="m-largo">${x.nombre}</span><span class="m-corto">${x.corto}</span></span></a>`;
    const gRev = nRev ? `<b class="globo" title="${nRev} para revisar">${nRev}</b>` : '';
    const suc = `<button class="menu-suc ${area ? 'activo' : ''}" data-areas aria-haspopup="true" aria-expanded="false" title="Vender, compras, inventario, personal, eventos y cierre de ${PC.esc(s.corto)}">${PC.icono('sucursal')}<span><span class="ms-nom">${PC.esc(s.corto)}</span>${area ? `<span class="ms-area"> · ${area.corto}</span>` : ''}</span>${PC.icono('abajo', 'ms-flecha')}</button>`;
    const vender = `<a href="#/caja" class="nav-vender ${act === 'caja' ? 'activo' : ''}" title="Vender en ${PC.esc(s.corto)}"><span class="nv-bola">${PC.icono('caja')}${nLl ? `<b class="globo" title="${nLl} por atender">${nLl}</b>` : ''}</span><span>Vender</span></a>`;
    const html = a(m('sucursales')) + a(m('compras')) + vender + a(m('revisar'), gRev) + suc;
    PC.$('#menu').innerHTML = a(m('sucursales')) + a(m('compras')) + a(m('revisar'), gRev) + '<span class="menu-sep" aria-hidden="true"></span><div class="menu-grupo" role="group" aria-label="Áreas de ${PC.esc(s.nombre)}">' + PC.AREAS.filter(id => id !== 'compras').map(id => a(m(id), id === 'caja' && nLl ? `<b class="globo" title="${nLl} por atender">${nLl}</b>` : '')).join('') + `<button class="menu-de" id="menu-de-suc" aria-haspopup="true" aria-expanded="false" title="Estas pestañas son de ${PC.esc(s.nombre)}. Toque para cambiar de sucursal">${PC.icono('sucursal')}<span><small>Sucursal</small>${PC.esc(s.corto)}</span>${PC.icono('abajo')}</button></div>`;
    PC.$('#nav-movil').innerHTML = html;
    PC.$('#nav-movil').style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
    PC.$$('.menu-suc').forEach(b => b.onclick = () => PC.abrirAreas(b));
  } else {
    PC.$('#menu').innerHTML = menu.map(m => enlaces(m) + '<span class="m-largo">' + m.nombre + '</span><span class="m-corto">' + m.corto + '</span></span></a>').join('');
    PC.$('#nav-movil').innerHTML = menu.map(m => enlaces(m) + (m.id === 'personal' && !PC.esDueno() ? 'Propinas' : m.movil || m.corto) + '</span></a>').join('');
    PC.$('#nav-movil').style.gridTemplateColumns = 'repeat(' + menu.length + ', minmax(0, 1fr))';
  }
  PC.$('#menu').classList.toggle('menu-dueno', PC.esDueno());
  PC.$('#nav-movil').classList.toggle('nav-dueno', PC.esDueno());
  PC.$('.app').classList.toggle('sin-nav', menu.length < 2);
  PC.$('#menu').classList.toggle('oculto', menu.length < 2);
  PC.$('#ayuda').onclick = () => PC.recorrido();
  PC.$('#cambiar-persona').onclick = PC.cambiarPersona;
  PC.$('#salir').onclick = () => { PC.ponerSesion(null); PC.estado.cuentaId = null; PC.estado.sueldos = null; location.hash = ''; PC.aplicarTema(); PC.pintarEntrada(); };
  PC.$$('[data-bs]').forEach(b => b.onclick = () => {
    if (b.dataset.bs === PC.sucActual()) return;
    if (PC.cerrarAreas) PC.cerrarAreas();
    PC.ponerSesion({ ...PC.sesion(), suc: b.dataset.bs });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.pintar();
    PC.aviso('Ahora en ' + PC.suc(b.dataset.bs).corto);
  });
  const cs = PC.$('#cambiar-suc');
  const md = PC.$('#menu-de-suc');
  if (md) md.onclick = () => PC.abrirAreas(md);
  if (PC.esDueno() && cs) { cs.setAttribute('data-areas', ''); cs.setAttribute('aria-haspopup', 'true'); cs.setAttribute('aria-expanded', 'false'); cs.onclick = () => PC.abrirAreas(cs); }
};

PC.abrirAreas = btn => {
  const antes = PC.$('.areas-pop');
  const mismo = antes && antes.dueno === btn;
  if (PC.cerrarAreas) PC.cerrarAreas();
  if (mismo) return;
  const s = PC.suc(PC.sucActual());
  const r = PC.ruta();
  const nLl = (PC.pendientes ? PC.pendientes(s.id).length : 0) + (PC.webPendDe ? PC.webPendDe(s.id) : 0);
  const movil = window.matchMedia('(max-width: 860px)').matches && !!btn.closest('.nav-movil');
  const pop = document.createElement('div');
  pop.className = 'areas-pop' + (movil ? ' hoja' : '');
  pop.dueno = btn;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Lo de ' + s.corto);
  pop.innerHTML = `
    <div class="ap-cambiar ap-arriba"><small>Cambiar a</small><div class="ap-sucs">${PC.SUCURSALES.map(x => `<button class="ap-suc ${x.id === s.id ? 'activo' : ''}" ${x.id === s.id ? 'aria-current="true" disabled' : `data-ir-suc="${x.id}"`} title="${x.id === s.id ? 'Ya está en ' + PC.esc(x.nombre) : 'Pasar a ' + PC.esc(x.nombre)}">${PC.icono(x.id === s.id ? 'check' : 'sucursal')}<span><b>${PC.esc(x.corto)}</b><small>${x.id === s.id ? 'Aquí está' : PC.esc(x.dir)}</small></span></button>`).join('')}</div></div>
    <div class="ap-cab"><small>Lo de</small><b>${PC.esc(s.corto)}</b></div>
    <nav class="ap-areas">${PC.AREAS.filter(id => id !== 'compras' && id !== 'caja').map(id => { const m = PC.MENU.find(x => x.id === id); return `<a href="#/${id}" class="${r === id ? 'activo' : ''}" title="Ir a ${m.nombre} de ${PC.esc(s.corto)}"><span class="ap-ico">${PC.icono(m.icono)}</span><span class="ap-txt"><b>${m.nombre}</b><small>${PC.QUE_ES[id] || ''}</small></span>${id === 'caja' && nLl ? `<b class="globo-chip">${nLl}</b>` : ''}${PC.icono('flecha', 'ap-ir')}</a>`; }).join('')}</nav>
`;
  if (!btn.classList.contains('menu-suc')) { pop.classList.add('solo-cambiar'); pop.setAttribute('aria-label', 'Cambiar de sucursal'); }
  document.body.appendChild(pop);
  if (!movil) {
    const rc = btn.getBoundingClientRect();
    const izq = Math.max(12, Math.min(rc.left, window.innerWidth - pop.offsetWidth - 12));
    pop.style.top = (rc.bottom + 6) + 'px';
    pop.style.left = izq + 'px';
    pop.style.transformOrigin = Math.round(rc.left + rc.width / 2 - izq) + 'px 0';
  }
  btn.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => pop.classList.add('ver'));
  const fuera = e => { if (!pop.contains(e.target) && !btn.contains(e.target)) PC.cerrarAreas(); };
  const tecla = e => { if (e.key === 'Escape') { PC.cerrarAreas(); btn.focus(); } };
  PC.cerrarAreas = () => {
    pop.remove();
    document.removeEventListener('pointerdown', fuera, true);
    document.removeEventListener('keydown', tecla);
    btn.setAttribute('aria-expanded', 'false');
    PC.cerrarAreas = null;
  };
  document.addEventListener('pointerdown', fuera, true);
  document.addEventListener('keydown', tecla);
  PC.$$('.ap-areas a', pop).forEach(x => x.onclick = () => { if (PC.cerrarAreas) PC.cerrarAreas(); });
  PC.$$('[data-ir-suc]', pop).forEach(b => b.onclick = () => {
    PC.cerrarAreas();
    PC.ponerSesion({ ...PC.sesion(), suc: b.dataset.irSuc });
    PC.estado.cuentaId = null; PC.estado.borrador = null;
    PC.pintar();
    PC.aviso('Ahora en ' + PC.suc(b.dataset.irSuc).corto);
  });
  const primero = PC.$('[data-ir-suc]', pop) || PC.$('.ap-areas a', pop);
  if (primero && !movil && btn.matches(':focus-visible')) primero.focus({ preventScroll: true });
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
  const nomV = ([...PC.MENU, ...PC.VISTAS_PUESTO].find(m => m.id === r) || { nombre: 'Pedido' }).nombre;
  PC.sincRuta();
  PC.pintarMigas(cont, r, nomV);
  document.title = nomV + ' · El Pico Chulo';
  if (mismo) window.scrollTo(0, y); else window.scrollTo(0, 0);
};

PC.pintarMigas = (cont, r, nomV) => {
  const viejo = PC.$(':scope > .migas', cont);
  if (viejo) viejo.remove();
  const texto = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('.m-corto, .ico, svg, .globo-chip').forEach(x => x.remove()); return c.textContent.trim(); };
  let sub = '';
  if (r === 'caja') sub = texto(PC.$('.cp-foco-cuenta .cp-txt b', cont));
  else if (r === 'sucursales') sub = texto(PC.$('.gan-barra .seg [data-gtipo].activo', cont)) + (PC.estado.gan && PC.estado.gan.ref !== PC.hoy() ? ' · ' + texto(PC.$('#gan-fecha', cont)) : '');
  else sub = texto(PC.$('.pestanas [data-sub].activo, .subtabs [data-sub].activo', cont));
  const puede = PC.pasos().length > 1 || r !== PC.inicio();
  if (!sub && !puede) return;
  cont.insertAdjacentHTML('afterbegin', `<nav class="migas" aria-label="Dónde está">
      ${puede ? `<button class="migas-atras" id="migas-atras" title="Regresar a la pantalla anterior">${PC.icono('atras')}<span>Atrás</span></button>` : ''}
      <ol><li>${PC.esc(nomV)}</li>${sub ? `<li aria-current="page"><b>${PC.esc(sub)}</b></li>` : ''}</ol>
    </nav>`);
  const b = PC.$('#migas-atras', cont);
  if (b) b.onclick = PC.volver;
};

PC.refrescar = () => { PC.guardar(); PC.pintarVista(); if (PC.mapaAbierto) PC.mapaAbierto(); };

document.addEventListener('DOMContentLoaded', PC.iniciar);
