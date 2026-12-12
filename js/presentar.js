(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TAM = { telefono: [390, 844], caja: [1000, 680], cocina: [1000, 640] };
  const BISEL = { telefono: 12, tableta: 14 };
  const est = { on: false, ritmo: 1, vista: 'todo', tema: 'oscuro', conectado: false, kpi: {} };
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let codigo = localStorage.getItem('picochulo.presenta.codigo');
  if (!codigo) { codigo = Enlace.nuevoCodigo(); localStorage.setItem('picochulo.presenta.codigo', codigo); }
  const urlControl = new URL('control.html?s=' + codigo, location.href).href;

  const marco = n => $(`.aparato[data-ap="${n}"] iframe`);
  const mandar = (n, msg) => { const f = marco(n); if (f && f.contentWindow) f.contentWindow.postMessage(msg, location.origin); };
  const todos = msg => ['caja', 'mesero', 'cocina', 'dueno'].forEach(n => mandar(n, msg));

  const medir = () => {
    $$('.aparato').forEach(ap => {
      if (ap.offsetParent === null) return;
      const tel = ap.classList.contains('telefono');
      const [w, h] = TAM[tel ? 'telefono' : ap.dataset.ap];
      const b = BISEL[tel ? 'telefono' : 'tableta'];
      const nom = $('.ap-nombre', ap).offsetHeight + 10;
      const esc = $('#escenario');
      let aw, ah;
      const cs = getComputedStyle(esc);
      if (tel && est.vista === 'todo') { ah = esc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - nom - 4; aw = Infinity; }
      else { aw = ap.clientWidth; ah = ap.clientHeight - nom; }
      const s = Math.max(0.2, Math.min(aw / (w + 2 * b), ah / (h + 2 * b)));
      const m = $('.ap-marco', ap), p = $('.ap-pantalla', ap);
      m.style.width = Math.round(w * s + 2 * b) + 'px';
      m.style.height = Math.round(h * s + 2 * b) + 'px';
      p.style.width = w + 'px'; p.style.height = h + 'px';
      p.style.transform = `scale(${s})`;
    });
  };

  const moneda = n => 'Q ' + n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const contar = (el, de, a, fmt) => {
    if (reducir || de === a) { el.textContent = fmt(a); return; }
    const t0 = performance.now(), dur = 700;
    const paso = t => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(de + (a - de) * e); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    el.parentElement.classList.remove('late'); void el.offsetWidth; el.parentElement.classList.add('late');
  };
  const kpis = () => {
    let d; try { d = JSON.parse(localStorage.getItem('picochulo.demo.v1') || 'null'); } catch (e) { d = null; }
    if (!d) return;
    const f = hoy();
    const ventas = d.ventas.filter(v => v.suc === 'centro' && v.fecha === f && !v.anulada);
    const mesasTot = ((d.ajustes && d.ajustes.sucs && d.ajustes.sucs.centro && d.ajustes.sucs.centro.mesas) || 8);
    const val = {
      vendido: ventas.reduce((a, v) => a + (v.subtotal - (v.descuento || 0)), 0),
      tickets: ventas.length,
      mesas: d.cuentas.filter(c => c.suc === 'centro' && c.tipo === 'mesa').length,
      cocina: (d.comandas || []).filter(k => k.suc === 'centro' && !k.listo).length,
      llevar: d.cuentas.filter(c => c.suc === 'centro' && c.tipo === 'llevar').length
    };
    const defs = [['vendido', 'Vendido hoy', moneda], ['tickets', 'Tickets', n => Math.round(n)], ['mesas', 'Mesas ocupadas', n => Math.round(n) + ' de ' + mesasTot], ['cocina', 'En cocina', n => Math.round(n)], ['llevar', 'Para llevar', n => Math.round(n)]];
    const caja = $('#kpis');
    if (!caja.children.length) caja.innerHTML = defs.map(([k, n]) => `<div class="kpi" data-k="${k}"><small>${n}</small><b></b></div>`).join('');
    defs.forEach(([k, , fmt]) => { const el = $(`[data-k="${k}"] b`, caja); const antes = est.kpi[k]; if (antes == null) el.textContent = fmt(val[k]); else if (antes !== val[k]) contar(el, antes, val[k], fmt); est.kpi[k] = val[k]; });
  };

  const NOMBRES = { caja: 'Caja', mesero: 'Mesero', cocina: 'Cocina', dueno: 'Administrador' };
  const evento = (donde, texto, tono) => {
    const ap = $(`.aparato[data-ap="${donde}"]`);
    if (ap && ap.offsetParent !== null) {
      const b = document.createElement('div');
      b.className = 'burbuja ' + (tono || '');
      b.textContent = texto;
      const cont = $('.burbujas', ap);
      cont.prepend(b);
      while (cont.children.length > 3) cont.lastChild.remove();
      setTimeout(() => { b.classList.add('sale'); setTimeout(() => b.remove(), 260); }, 3600);
    }
    const c = $('#cinta');
    const h = new Date();
    const it = document.createElement('div');
    it.className = 'ci ' + (tono || '');
    it.innerHTML = `<time>${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}</time><b>${NOMBRES[donde] || ''}</b><span></span>`;
    $('span', it).textContent = texto;
    c.prepend(it);
    while (c.children.length > 6) c.lastChild.remove();
  };

  const pintarPico = () => {
    const b = $('#es-pico');
    b.classList.toggle('on', est.on);
    $('#es-pico-txt').textContent = est.on ? 'Hora pico · en vivo' : 'Encender hora pico';
    document.body.classList.toggle('en-vivo', est.on);
  };
  const ponerPico = on => { est.on = on; mandar('caja', { pico: 'motor', on, ritmo: est.ritmo }); pintarPico(); };
  const ponerVista = v => {
    if (!['todo', 'caja', 'mesero', 'cocina', 'dueno'].includes(v)) return;
    const hacer = () => { est.vista = v; $('#escenario').dataset.vista = v; medir(); };
    if (document.startViewTransition && !reducir) document.startViewTransition(hacer); else hacer();
  };
  const ponerTema = t => { est.tema = t; document.documentElement.dataset.tema = t; todos({ pico: 'tema', v: t }); };

  const pintarQR = () => {
    const q = window.qrcode(0, 'M'); q.addData(urlControl); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    $('#es-qr').innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" aria-label="Código QR del control"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#2E1D10"/></svg>
      <div><small>${est.conectado ? 'Control conectado' : 'Controle desde su teléfono'}</small><b>${codigo}</b><a href="${urlControl}" target="_blank" rel="noopener">Abrir el control en esta compu</a></div>`;
    $('#es-qr').classList.toggle('conectado', est.conectado);
  };

  const ejecutar = m => {
    if (!est.conectado) { est.conectado = true; pintarQR(); }
    if (m.c === 'hola') { Enlace.enviar({ c: 'estado', on: est.on, ritmo: est.ritmo, vista: est.vista, tema: est.tema }); return; }
    if (m.c === 'pico') ponerPico(!!m.on);
    if (m.c === 'ritmo') { est.ritmo = Number(m.v) || 1; mandar('caja', { pico: 'motor', ritmo: est.ritmo }); }
    if (m.c === 'vista') ponerVista(m.v);
    if (m.c === 'forzar') { mandar('caja', { pico: 'forzar', v: m.v }); }
    if (m.c === 'dueno') { mandar('dueno', { pico: 'ir', hash: m.hash, gan: m.gan, sub: m.sub }); if (m.bajar) setTimeout(() => mandar('dueno', { pico: 'bajar', sel: m.bajar }), 350); if (est.vista !== 'todo' && est.vista !== 'dueno') ponerVista('dueno'); }
    if (m.c === 'tema') ponerTema(m.v === 'claro' ? 'claro' : 'oscuro');
    if (m.c === 'reiniciar') { ponerPico(false); mandar('caja', { pico: 'reiniciar' }); est.kpi = {}; setTimeout(kpis, 600); }
  };

  window.addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data || e.data.pico !== 'evento') return;
    evento(e.data.donde, e.data.texto, e.data.tono);
    kpis();
  });
  window.addEventListener('storage', e => { if (e.key === 'picochulo.demo.v1') kpis(); });
  window.addEventListener('resize', medir);
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); ponerPico(!est.on); }
    const v = { Digit0: 'todo', Digit1: 'caja', Digit2: 'mesero', Digit3: 'cocina', Digit4: 'dueno' }[e.code];
    if (v) ponerVista(v);
    if (e.key === 'f' || e.key === 'F') pantallaCompleta();
    if (e.key === 'Escape' && est.vista !== 'todo') ponerVista('todo');
  });
  const pantallaCompleta = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  $('#es-full').onclick = pantallaCompleta;
  $('#es-pico').onclick = () => ponerPico(!est.on);
  $$('.aparato').forEach(ap => $('.ap-nombre', ap).onclick = () => ponerVista(est.vista === ap.dataset.ap ? 'todo' : ap.dataset.ap));

  $$('iframe[data-src]').forEach(f => { f.src = f.dataset.src.replace('#', '&tema=' + est.tema + '#'); f.addEventListener('load', () => { if (f.closest('[data-ap="caja"]') && est.on) ponerPico(true); }); });
  document.documentElement.dataset.tema = est.tema;
  Enlace.conectar(codigo, 'tele', ejecutar);
  pintarQR(); pintarPico(); medir(); kpis();
  setInterval(kpis, 5000);
  if (document.fonts) document.fonts.ready.then(medir);
})();
