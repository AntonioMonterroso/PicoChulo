window.PC = window.PC || {};

PC.$ = (s, r) => (r || document).querySelector(s);
PC.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));

PC.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

PC.q = n => {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? '− ' : '') + 'Q ' + s;
};

PC.num = (n, d = 2) => {
  const v = Number(n) || 0;
  return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
};

PC.lb = n => PC.num(n, 2) + ' lb';

PC.pct = n => (Number.isFinite(n) ? Math.round(n * 100) : 0) + ' %';

PC.id = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

PC.pad = n => String(n).padStart(2, '0');

PC.fechaDe = d => d.getFullYear() + '-' + PC.pad(d.getMonth() + 1) + '-' + PC.pad(d.getDate());

PC.hoy = () => PC.fechaDe(new Date());

PC.horaDe = d => PC.pad(d.getHours()) + ':' + PC.pad(d.getMinutes());

PC.ahora = () => PC.horaDe(new Date());

PC.diasAtras = n => { const d = new Date(); d.setDate(d.getDate() - n); return PC.fechaDe(d); };

PC.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
PC.DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

PC.fechaLarga = f => {
  const [y, m, d] = f.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return PC.DIAS[dt.getDay()] + ' ' + d + ' de ' + PC.MESES[m - 1];
};

PC.fechaCorta = f => {
  const [y, m, d] = f.split('-').map(Number);
  return PC.pad(d) + '/' + PC.pad(m) + '/' + y;
};

PC.minutosDesde = iso => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

PC.hace = iso => {
  const m = PC.minutosDesde(iso);
  if (m < 1) return 'recién';
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + PC.pad(m % 60) + ' min';
};

PC.html = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? (vals[i] == null ? '' : vals[i]) : ''), '');

PC.aviso = (texto, tipo, detalle) => {
  let caja = PC.$('#avisos');
  if (!caja) { caja = document.createElement('div'); caja.id = 'avisos'; caja.setAttribute('role', 'status'); document.body.appendChild(caja); }
  const t = tipo || 'ok';
  let tit = String(texto), det = detalle || '';
  if (!det && tit.includes(' · ')) { const i = tit.indexOf(' · '); det = tit.slice(i + 3); tit = tit.slice(0, i); }
  const ms = t === 'error' ? 4200 : 3200;
  const a = document.createElement('div');
  a.className = 'aviso ' + t;
  a.innerHTML = `<span class="av-ico">${PC.icono(t === 'error' ? 'x' : t === 'alerta' ? 'alerta' : 'check')}</span><span class="av-txt"><b>${PC.esc(tit)}</b>${det ? `<small>${PC.esc(det)}</small>` : ''}</span><i class="av-barra" style="animation-duration:${ms}ms"></i>`;
  caja.appendChild(a);
  while (caja.children.length > 3) caja.firstElementChild.remove();
  requestAnimationFrame(() => a.classList.add('ver'));
  setTimeout(() => { a.classList.remove('ver'); a.classList.add('sale'); setTimeout(() => a.remove(), 240); }, ms);
};

PC.ventana = ({ titulo, cuerpo, botones, ancho, alAbrir, clase }) => {
  const fondo = document.createElement('div');
  fondo.className = 'ventana-fondo';
  const pila = PC.$$('.ventana-fondo').length;
  fondo.style.zIndex = 60 + pila * 2;
  fondo.innerHTML = `
    <div class="ventana ${clase || ''}" role="dialog" aria-modal="true" aria-label="${PC.esc(titulo)}" style="${ancho ? 'max-width:' + ancho + 'px' : ''}">
      <header class="ventana-cab">
        <h2>${PC.esc(titulo)}</h2>
        <button class="btn-icono" data-cerrar title="Cerrar esta ventana (Esc)" aria-label="Cerrar">${PC.icono('x')}</button>
      </header>
      <div class="ventana-cuerpo">${cuerpo || ''}</div>
      ${botones && botones.length ? '<footer class="ventana-pie"></footer>' : ''}
    </div>`;
  document.body.appendChild(fondo);
  const v = fondo.querySelector('.ventana');
  const vid = PC.ventanaN = (PC.ventanaN || 0) + 1;
  fondo.dataset.vid = vid;
  history.pushState({ ventana: vid }, '', location.href);
  let cerrada = false;
  const cerrar = porAtras => {
    if (cerrada) return;
    cerrada = true;
    fondo.classList.add('sale');
    document.removeEventListener('keydown', tecla);
    setTimeout(() => fondo.remove(), 200);
    if (porAtras !== true) setTimeout(() => { if (history.state && history.state.ventana === vid) { PC.ignorarPop = true; history.back(); } }, 0);
  };
  fondo._cerrar = cerrar;
  const tecla = e => { if (e.key === 'Escape' && fondo === PC.$$('.ventana-fondo').pop()) cerrar(); };
  document.addEventListener('keydown', tecla);
  fondo.addEventListener('mousedown', e => { if (e.target === fondo) cerrar(); });
  fondo.querySelector('[data-cerrar]').onclick = () => cerrar();
  if (botones) {
    const pie = v.querySelector('.ventana-pie');
    botones.forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.clase || 'btn-sec');
      el.innerHTML = (b.icono ? PC.icono(b.icono) : '') + '<span>' + PC.esc(b.texto) + '</span>';
      if (b.titulo) el.title = b.titulo;
      el.onclick = () => {
        const r = b.accion ? b.accion(v, cerrar) : true;
        if (r && typeof r.then === 'function') r.then(x => { if (x !== false) cerrar(); });
        else if (r !== false) cerrar();
      };
      pie.appendChild(el);
    });
  }
  requestAnimationFrame(() => fondo.classList.add('ver'));
  if (alAbrir) alAbrir(v, cerrar);
  const primero = v.querySelector('input:not([type=hidden]),select,textarea');
  if (primero && window.matchMedia('(pointer: fine)').matches) setTimeout(() => primero.focus(), 60);
  return { v, cerrar };
};

PC.preguntar = ({ titulo, texto, si, no, peligro }) => new Promise(res => {
  PC.ventana({
    titulo, ancho: 440,
    cuerpo: '<p class="texto-ventana">' + texto + '</p>',
    botones: [
      { texto: no || 'Cancelar', clase: 'btn-sec', accion: () => res(false) },
      { texto: si || 'Sí', clase: peligro ? 'btn-peligro' : 'btn-pri', accion: () => res(true) }
    ]
  });
});

PC.pedirPin = ({ titulo, texto, rol, validar, ayuda }) => new Promise(res => {
  let pin = '';
  let listo = false;
  const { v, cerrar } = PC.ventana({
    titulo: titulo || 'PIN del administrador', ancho: 360, clase: 'ventana-pin',
    cuerpo: `<p class="texto-ventana">${texto || 'Esta acción necesita el PIN del administrador.'}</p>
      <div class="pin-puntos" aria-live="polite"><i></i><i></i><i></i><i></i></div>
      <div class="pin-teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(n => n === '' ? '<span></span>' : `<button class="tecla" data-n="${n}" title="${n === '⌫' ? 'Borrar el último número' : 'Escribir ' + n}">${n}</button>`).join('')}</div>
      <p class="pin-ayuda">${PC.esc(ayuda || 'Demo: administrador 0000')}</p>`
  });
  const puntos = PC.$$('.pin-puntos i', v);
  const pintar = () => puntos.forEach((p, i) => p.classList.toggle('lleno', i < pin.length));
  const probar = () => {
    const u = validar ? validar(pin) : PC.usuarioPorPin(pin);
    if (u && (validar || !rol || u.rol === rol)) { listo = true; cerrar(); res(u); }
    else { v.querySelector('.pin-puntos').classList.add('mal'); setTimeout(() => { pin = ''; pintar(); v.querySelector('.pin-puntos').classList.remove('mal'); }, 420); }
  };
  const poner = n => {
    if (n === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += n;
    pintar();
    if (pin.length === 4) setTimeout(probar, 120);
  };
  PC.$$('.tecla', v).forEach(b => b.onclick = () => poner(b.dataset.n));
  const tecla = e => { if (/^\d$/.test(e.key)) poner(e.key); if (e.key === 'Backspace') poner('⌫'); };
  document.addEventListener('keydown', tecla);
  const obs = new MutationObserver(() => { if (!document.body.contains(v)) { document.removeEventListener('keydown', tecla); obs.disconnect(); if (!listo) res(null); } });
  obs.observe(document.body, { childList: true });
});

PC.contar = (el, hasta, formato) => {
  if (!el) return;
  const f = formato || PC.q;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = f(hasta); return; }
  const t0 = performance.now();
  const dur = 700;
  const paso = t => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = f(hasta * e);
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
};

PC.whatsapp = (texto, tel) => {
  const n = String(tel || '').replace(/\D/g, '');
  const num = n ? (n.length === 8 ? '502' + n : n) : '';
  window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
};

window.addEventListener('popstate', e => {
  if (PC.ignorarPop) { PC.ignorarPop = false; const cola = PC.colaPop || []; PC.colaPop = []; cola.forEach(fn => fn()); return; }
  const tope = e.state && e.state.ventana ? e.state.ventana : 0;
  const abiertas = PC.$$('.ventana-fondo').filter(f => !f.classList.contains('sale') && Number(f.dataset.vid) > tope);
  abiertas.forEach(f => f._cerrar && f._cerrar(true));
  if (!abiertas.length && tope && !PC.$$('.ventana-fondo').some(f => Number(f.dataset.vid) === tope)) { PC.ignorarPop = false; history.back(); }
});

['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
