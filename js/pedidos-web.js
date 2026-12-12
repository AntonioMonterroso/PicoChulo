PC.CLAVE_WEB = 'picochulo.pedidosWeb';
PC.webLeer = () => { try { return JSON.parse(localStorage.getItem(PC.CLAVE_WEB) || '[]'); } catch (e) { return []; } };
PC.webGuardar = l => { try { localStorage.setItem(PC.CLAVE_WEB, JSON.stringify(l.slice(-60))); } catch (e) {} };
PC.webDe = id => PC.webLeer().find(x => x.id === id) || null;
PC.WEB_ESTADOS = ['nuevo', 'cocina', 'listo', 'camino', 'entregado', 'rechazado'];
PC.webLimpio = p => {
  const t = (x, n) => String(x == null ? '' : x).slice(0, n || 140);
  const num = x => { const n = Number(x); return isFinite(n) ? n : 0; };
  const h = x => /^\d{1,2}:\d{2}$/.test(String(x || '')) ? String(x) : '';
  const o = { id: t(p.id, 40).replace(/[^\w-]/g, ''), v: num(p.v) };
  if ('estado' in p) o.estado = PC.WEB_ESTADOS.includes(p.estado) ? p.estado : 'nuevo';
  ['iso', 'cambio', 'aceptoIso'].forEach(k => { if (p[k] && !isNaN(Date.parse(p[k]))) o[k] = new Date(p[k]).toISOString(); });
  ['cuando', 'horaLista'].forEach(k => { if (k in p) o[k] = h(p[k]); });
  ['nombre', 'tel', 'dir', 'ref', 'nota', 'motivo'].forEach(k => { if (k in p) o[k] = t(p[k]); });
  if ('suc' in p) o.suc = PC.suc(p.suc) ? p.suc : PC.SUCURSALES[0].id;
  if ('entrega' in p) o.entrega = p.entrega === 'domicilio' ? 'domicilio' : 'recoger';
  if ('pago' in p) o.pago = ['efectivo', 'tarjeta', 'transferencia'].includes(p.pago) ? p.pago : 'efectivo';
  ['conCuanto', 'lat', 'lng', 'km', 'envio'].forEach(k => { if (k in p) o[k] = num(p[k]); });
  if (Array.isArray(p.items)) o.items = p.items.slice(0, 60).map(i => ({ pid: t(i.pid, 30), nombre: t(i.nombre, 80), precio: num(i.precio), cant: Math.max(1, Math.min(999, Math.round(num(i.cant)))) }));
  return o;
};
PC.webPoner = p0 => {
  if (!p0 || !p0.id) return false;
  const p = PC.webLimpio(p0);
  const l = PC.webLeer();
  const k = l.findIndex(x => x.id === p.id);
  if (k >= 0) {
    if ((l[k].v || 0) >= (p.v || 0)) return false;
    l[k] = { ...l[k], ...p };
  } else {
    if (!p.items) return false;
    l.push(p);
  }
  PC.webGuardar(l);
  return true;
};

PC.WEB_PASOS = {
  recoger: [['nuevo', 'Recibido', 'check'], ['cocina', 'Aceptado y en cocina', 'cocina'], ['listo', 'Listo para recoger', 'bolsa'], ['entregado', 'Entregado', 'check']],
  domicilio: [['nuevo', 'Recibido', 'check'], ['cocina', 'Aceptado y en cocina', 'cocina'], ['camino', 'Va en camino', 'moto'], ['entregado', 'Entregado', 'check']]
};
PC.webPaso = p => {
  const pasos = PC.WEB_PASOS[p.entrega] || PC.WEB_PASOS.recoger;
  const e = p.entrega === 'domicilio' && p.estado === 'listo' ? 'cocina' : p.estado;
  return Math.max(0, pasos.findIndex(x => x[0] === e));
};
PC.webNum = p => 'W-' + String(p.id).slice(-4).toUpperCase();
PC.webTotal = p => Math.round((p.items.reduce((a, i) => a + i.precio * i.cant, 0) + (p.envio || 0)) * 100) / 100;
PC.webPagoTxt = (p, cliente) => p.pago === 'efectivo' ? 'Efectivo' + (p.conCuanto && p.conCuanto > PC.webTotal(p) ? ' · paga con ' + PC.q(p.conCuanto) + (cliente ? ', le llevamos ' + PC.q(p.conCuanto - PC.webTotal(p)) + ' de vuelto' : ', llevar vuelto de ' + PC.q(p.conCuanto - PC.webTotal(p))) : ' · exacto') : p.pago === 'tarjeta' ? 'Tarjeta al recibir' : 'Transferencia al recibir';

PC.webCanal = () => {
  let c = '';
  try { c = new URLSearchParams(location.search).get('c') || ''; } catch (e) {}
  c = c.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
  try { if (c) localStorage.setItem('picochulo.canal', c); else c = localStorage.getItem('picochulo.canal') || ''; } catch (e) {}
  return c || 'demo';
};
PC.webTopic = () => 'picochulo-pedidos-' + PC.webCanal();
PC.webConectar = alRecibir => {
  const vistos = new Set();
  const recibir = m => {
    if (!m || !m.p || !m.p.id) return;
    const llave = m.p.id + ':' + (m.p.v || 0);
    if (vistos.has(llave)) return;
    vistos.add(llave);
    alRecibir(m);
  };
  try { PC.webBc = new BroadcastChannel(PC.webTopic()); PC.webBc.onmessage = e => recibir(e.data); } catch (e) {}
  try {
    const es = new EventSource('https://ntfy.sh/' + PC.webTopic() + '/sse?since=45m');
    es.onmessage = e => { try { const d = JSON.parse(e.data); if (d.message) recibir(JSON.parse(d.message)); } catch (x) {} };
  } catch (e) {}
};
PC.webEnviar = m => {
  try { PC.webBc && PC.webBc.postMessage(m); } catch (e) {}
  fetch('https://ntfy.sh/' + PC.webTopic(), { method: 'POST', body: JSON.stringify(m) }).catch(() => {});
};

PC.SUC_GEO = { centro: [14.5452, -91.6735], calzada: [14.5302, -91.6818], terminal: [14.5418, -91.6912] };
PC.ENVIO_TABLA = [[2, 10], [4, 15], [6, 20]];
PC.km = (a, b) => {
  const r = x => x * Math.PI / 180;
  const dLat = r(b[0] - a[0]), dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
PC.sucCercana = punto => PC.SUCURSALES.map(s => ({ s, km: PC.km(PC.SUC_GEO[s.id] || [14.5363, -91.6779], punto) })).sort((a, b) => a.km - b.km)[0];
PC.envioDe = km => { const t = PC.ENVIO_TABLA.find(([k]) => km <= k); return t ? t[1] : null; };
PC.urlMaps = (lat, lng) => 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
PC.urlWaze = (lat, lng) => 'https://waze.com/ul?ll=' + lat + ',' + lng + '&navigate=yes';

PC.cargarMapa = () => PC.promesaMapa || (PC.promesaMapa = new Promise((ok, mal) => {
  if (window.L) return ok(window.L);
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.append(l);
  const s = document.createElement('script');
  s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  s.onload = () => ok(window.L);
  s.onerror = () => { PC.promesaMapa = null; mal(); };
  document.head.append(s);
}));
PC.pinIcono = (L, tipo) => L.divIcon({ className: 'pc-pin ' + (tipo || ''), html: '<span><i></i></span>', iconSize: [36, 46], iconAnchor: [18, 44] });
PC.mapaEn = (el, punto, op) => PC.cargarMapa().then(L => {
  const m = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView(punto, 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
  (op.sucs || []).forEach(id => { const g = PC.SUC_GEO[id]; if (g) L.marker(g, { icon: PC.pinIcono(L, 'suc'), keyboard: false }).addTo(m).bindTooltip(PC.suc(id).corto); });
  const pin = L.marker(punto, { icon: PC.pinIcono(L, 'cliente'), draggable: !!op.mover }).addTo(m);
  if (op.mover) {
    pin.on('dragend', () => { const p = pin.getLatLng(); op.alMover([p.lat, p.lng]); });
    m.on('click', e => { pin.setLatLng(e.latlng); op.alMover([e.latlng.lat, e.latlng.lng]); });
  }
  if (op.ver) { const b = L.latLngBounds([punto, ...op.ver]); m.fitBounds(b, { padding: [36, 36], maxZoom: 16 }); }
  setTimeout(() => m.invalidateSize(), 250);
  return { m, pin, L };
});

PC.sonarAviso = () => {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const ctx = PC.audioCtx || (PC.audioCtx = new C());
    [0, 0.18].forEach((t, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = k ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.18);
    });
  } catch (e) {}
};
