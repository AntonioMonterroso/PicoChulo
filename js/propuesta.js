import { WA, FECHA, VALIDA, CUADERNO, HOJA, DIA, INCLUYE, RECUPERA, PRECIO, precioDe, INCLUIDO, EQUIPO, PASOS, FAQ, CONFIANZA } from './propuesta-contenido.js';
import { objeto, avatar, lineaComida, ANCHO_MOTIVO } from './propuesta-dibujos.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = (n) => 'Q ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fuera = (t) => 1 - Math.pow(1 - t, 4);
const suave = (t) => t * t * (3 - 2 * t);
const al = (a) => a[Math.floor(Math.random() * a.length)];
const ICONO = { sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>' };
const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[k]}</svg>`;

function tween(el, de, a, ms, fmt) {
  cancelAnimationFrame(el._t);
  if (quieto) { el.textContent = fmt(a); return; }
  const t0 = performance.now();
  const paso = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(de + (a - de) * fuera(k)); if (k < 1) el._t = requestAnimationFrame(paso); };
  el._t = requestAnimationFrame(paso);
}

const tema = () => document.documentElement.getAttribute('data-tema') || 'claro';
function pintarTema() {
  const b = $('#tema'), osc = tema() === 'oscuro';
  b.innerHTML = svg(osc ? 'sol' : 'luna');
  b.title = osc ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
}
$('#tema').addEventListener('click', () => {
  const n = tema() === 'oscuro' ? 'claro' : 'oscuro';
  const cambiar = () => {
    document.documentElement.setAttribute('data-tema', n);
    sessionStorage.setItem('picochulo.propuesta.tema', n);
    pintarTema();
    $$('.aparatos iframe').forEach((f) => { const w = f.contentWindow; if (w && w.PC) { w.PC.temaFijo = n; w.PC.aplicarTema(); } });
  };
  if (document.startViewTransition && !quieto) document.startViewTransition(cambiar); else cambiar();
});
pintarTema();

(function () {
  const h = $('#titulo'); let i = 0;
  const envolver = (n) => [...n.childNodes].forEach((x) => {
    if (x.nodeType === 3) { const f = document.createDocumentFragment(); x.textContent.split(/(\s+)/).forEach((p) => { if (!p.trim()) return f.append(p); const w = document.createElement('span'); w.className = 'w'; const s = document.createElement('span'); s.style.setProperty('--i', i++); s.textContent = p; w.append(s); f.append(w); }); x.replaceWith(f); }
    else envolver(x);
  });
  h.setAttribute('aria-label', h.textContent); envolver(h);
})();

const AREAS = DIA.map(([, t, k, h]) => [t, h, k]);
const TILES = [['La compra', 85, 'compra'], ['La carne', 55, 'carne'], ['Las mesas', 27, 'mesas'], ['Para llevar', 150, 'llevar'], ['El cierre', 300, 'cierre'], ['El dueño', 250, 'dueno']];
$('#mosaico').innerHTML = TILES.map(([t, h, k], i) => `<div class="mz" data-r style="--m:${h};--i:${i + 4}">${objeto(k, h)}${t}</div>`).join('');
$$('.etapa').forEach((et, k) => {
  $('.txt p', et).textContent = DIA[k][4];
  const c = document.createElement('div'); c.className = 'e-ed'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = objeto(DIA[k][2], DIA[k][3]); $('.txt', et).after(c);
});

const SECUENCIA = ['sombrero', 'taco', 'olla', 'jarra'];
function lineaPortada() {
  const s = $('#lineaH');
  const H = 200, W = Math.max(700, Math.round(s.clientWidth * H / Math.max(1, s.clientHeight)));
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const y = 178, hueco = W / (SECUENCIA.length + 1);
  const k = Math.min(1, hueco / 190);
  const { d, extra } = lineaComida(W, y, SECUENCIA.map((t, i) => [t, hueco * (i + 1) - (ANCHO_MOTIVO[t] * k) / 2, k]));
  s.innerHTML = `<path id="lh" d="${d}"/><path class="extra" d="${extra}"/>${quieto ? '' : `<circle r="5"><animateMotion dur="11s" repeatCount="indefinite" path="${d}"/></circle>`}`;
  return s;
}
(function () {
  const s = lineaPortada();
  if (quieto) return;
  const p = $('#lh'), L = p.getTotalLength() * (s.clientHeight / 200) * 1.05;
  p.style.strokeDasharray = L;
  const an = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 2200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'both', delay: 500 });
  an.onfinish = () => { an.cancel(); p.style.strokeDasharray = 'none'; };
  $('.linea-h .extra').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 1500, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'both' });
  let w0 = s.clientWidth;
  addEventListener('resize', () => { if (Math.abs(s.clientWidth - w0) > 40) { w0 = s.clientWidth; lineaPortada(); } });
})();

const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('ver'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
const observar = (r = document) => $$('[data-r]:not(.ver)', r).forEach((n) => io.observe(n));

const r = (a, b, cl = '') => `<div class="r ${cl}"><span>${a}</span><span>${b}</span></div>`;
$('#hoja-c').innerHTML = `<div class="tit">Jueves · Bella Aurora</div>${r('Ventas', HOJA.cuaderno[0][1])}${r('Gastos', '<s>1,690</s> 1,960')}${r('Propinas', '¿?')}${r('Quedó', '<span class="mal">2,830</span>')}<div class="nota">¿Y la carne? ¿Cuadró?</div>`;
$('#hoja-s').innerHTML = `<header>Cierre del día <span>Jueves · Bella Aurora</span></header>${HOJA.sistema.map(([a, b], i) => i === 3 ? `<div class="gran"><span>${a}</span><b>${b}</b></div>` : `<div class="fl"><span>${a}</span><b>${b}</b></div>`).join('')}<div class="ok"><i></i>Efectivo contado: cuadra</div><div class="ok r"><i></i>Carne: falta 1.5 lb (Q 70.00)</div>`;
$('#cambios').innerHTML = CUADERNO.map(([c, s, p], i) => `<li data-r style="--i:${i}"><s>${c}</s><b>${s}</b><small>${p}</small></li>`).join('');
$('.seg2').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-ver]'); if (!b) return;
  $('#hojas').dataset.ver = b.dataset.ver;
  $('.seg2').style.setProperty('--k', b.dataset.ver === 'sistema' ? 1 : 0);
  $$('.seg2 button').forEach((x) => x.setAttribute('aria-pressed', x === b));
});

const frase = $('#frase p'); const pals = [];
(function () {
  const envolver = (n) => [...n.childNodes].forEach((x) => {
    if (x.nodeType === 3) { const f = document.createDocumentFragment(); x.textContent.split(/(\s+)/).forEach((p) => { if (!p.trim()) return f.append(p); const s = document.createElement('span'); s.className = 'pal'; s.textContent = p; pals.push(s); f.append(s); }); x.replaceWith(f); }
    else envolver(x);
  });
  envolver(frase);
})();

const HORAS = DIA.map((d) => d[0]);
const XS = [90, 294, 498, 702, 906, 1110], Y0 = 168;
const MOT_R = ['taco', 'olla', 'sombrero', 'jarra', 'taco', 'sombrero'], KR = 0.42;
const lr = lineaComida(1200, Y0, XS.map((x, i) => [MOT_R[i], x - (ANCHO_MOTIVO[MOT_R[i]] * KR) / 2, KR]));
const dR = lr.d + ' ' + lr.extra;
$('#lineaB').setAttribute('d', dR); $('#lineaA').setAttribute('d', dR);
$('#nodos').innerHTML = XS.map((x, i) => `<g class="nodo"><circle cx="${x}" cy="${Y0 + 46}" r="6"/><text x="${x}" y="${Y0 + 76}">${HORAS[i]}</text></g>`).join('');
const nodos = $$('.nodo'), etapas = $$('.etapa'), ficha = $('#ficha'), corteR = $('#corteR'), viaje = $('#dia');
let actual = -1, pObj = 0, pAct = 0, corriendo = false;
const escalaFicha = () => { const w = $('#ruta').getBoundingClientRect().width || 1200; return Math.min(2.4, Math.max(1, 1200 / w * 0.62)); };
let kF = escalaFicha();
function dibujar(p) {
  const n = HORAS.length, u = Math.min(n - 0.001, p * n), s = Math.floor(u), f = u - s;
  const mov = f < 0.55 || s === n - 1 ? 0 : suave((f - 0.55) / 0.45);
  const x = XS[s] + (s < n - 1 ? (XS[s + 1] - XS[s]) * mov : 0);
  const arco = Math.sin(mov * Math.PI) * 16;
  ficha.setAttribute('transform', `translate(${x} ${Y0 - 112 - arco}) scale(${kF})`);
  corteR.setAttribute('width', x + 8);
  const e = mov > 0.5 ? Math.min(n - 1, s + 1) : s;
  if (e !== actual) {
    actual = e;
    viaje.style.setProperty('--e', AREAS[e][1]);
    etapas.forEach((t, i) => { t.classList.toggle('activa', i === e); t.classList.toggle('pasada', i < e); });
    nodos.forEach((t, i) => t.classList.toggle('paso', i <= e));
    $('#f-sol').classList.toggle('on', e < 4); $('#f-luna').classList.toggle('on', e >= 4);
    $$('[data-de]', etapas[e]).forEach((b) => tween(b, +b.dataset.de, +b.dataset.a, 1100, Q));
  }
}
function correr() {
  pAct += (pObj - pAct) * (quieto ? 1 : 0.14);
  if (Math.abs(pObj - pAct) < 0.0004) { pAct = pObj; corriendo = false; dibujar(pAct); return; }
  dibujar(pAct); requestAnimationFrame(correr);
}

const pasos = $('#tiempo'), prog = $('#progreso');
const links = $$('.bar nav a');
const SEC_NAV = { cuaderno: 'cuaderno', dia: 'dia', vivo: 'vivo', paga: 'paga', incluye: 'paga', inversion: 'inversion', pasos: 'inversion', preguntas: 'inversion' };
function alBajar() {
  const rv = viaje.getBoundingClientRect(), vh = innerHeight;
  pObj = Math.min(1, Math.max(0, -rv.top / (rv.height - vh)));
  if (!corriendo) { corriendo = true; requestAnimationFrame(correr); }
  const fr = frase.getBoundingClientRect(), k = Math.min(1, Math.max(0, (vh * 0.86 - fr.top) / (fr.height + vh * 0.45)));
  const on = Math.round(k * pals.length); pals.forEach((w, i) => w.classList.toggle('on', i < on));
  const tr = pasos.getBoundingClientRect(); pasos.style.setProperty('--t', Math.min(1, Math.max(0, (vh * 0.75 - tr.top) / tr.height)).toFixed(3));
  const max = document.documentElement.scrollHeight - vh;
  prog.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  let act = '';
  $$('main > section[id]').forEach((s) => { const b = s.getBoundingClientRect(); if (b.top < vh * 0.4 && b.bottom > vh * 0.4) act = SEC_NAV[s.id] || ''; });
  links.forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === '#' + act));
}
addEventListener('scroll', alBajar, { passive: true });
addEventListener('resize', () => { kF = escalaFicha(); actual = -1; alBajar(); ajustar(); });

const figuras = $$('#aparatos figure');
function ajustar() { figuras.forEach((f) => { const p = $('.pant-f', f), i = $('iframe', f), w = +f.dataset.w, h = +f.dataset.h; const k = p.clientWidth / w; if (!k) return; i.width = w; i.height = h; i.style.transform = `scale(${k})`; p.style.height = h * k + 'px'; }); }
ajustar();
const conTema = (src) => src.replace('#', `&tema=${tema()}#`);
const cargarVisibles = () => { figuras.forEach((f) => { const i = $('iframe', f); if (f.offsetParent && !i.getAttribute('src')) i.src = conTema(i.dataset.src); }); ajustar(); };
new IntersectionObserver((es, o) => es.forEach((x) => { if (x.isIntersecting) { o.disconnect(); cargarVisibles(); } }), { rootMargin: '400px' }).observe($('#aparatos'));
addEventListener('resize', () => { if ($('#if-dueno').getAttribute('src')) cargarVisibles(); });

const TEL = {
  caja: ['sistema.html?como=caja&suc=centro#/caja', 'Vender, en el teléfono de la caja'],
  cocina: ['sistema.html?como=p1&suc=centro#/cocina', 'Pedidos de cocina, en el teléfono'],
  dueno: ['sistema.html?como=dueno&suc=centro#/sucursales', 'Las sucursales, en el teléfono del dueño'],
};
$('#ver-tel').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-tel]'); if (!b) return;
  $$('#ver-tel button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const [src, cap] = TEL[b.dataset.tel];
  $('#if-dueno').src = conTema(src);
  $('#cap-tel').textContent = cap;
});

const COMBOS = [[['t1', 3], ['n1', 1]], [['p2', 1], ['g1', 2]], [['t2', 4], ['n5', 1]], [['c3', 1], ['n2', 2]], [['t5', 2], ['c4', 1], ['g1', 2]], [['c1', 2], ['n4', 2]]];
let nPed = 0;
function pedirPrueba() {
  const w = ['#if-caja', '#if-cocina', '#if-dueno'].map((id) => $(id).contentWindow).find((x) => x && x.PC && x.PC.db);
  if (!w) return;
  const P = w.PC;
  const ocupadas = P.mesasOcupadas('centro');
  const libres = Array.from({ length: 8 }, (_, i) => i + 1).filter((m) => !ocupadas.includes(m));
  const mesa = libres.length ? al(libres) : al(ocupadas);
  const items = al(COMBOS).map(([pid, cant]) => { const p = P.producto(pid); return p && { pid, nombre: p.nombre, precio: p.precio, cant, nota: '', enviado: true }; }).filter(Boolean);
  let c = P.db.cuentas.find((x) => x.suc === 'centro' && x.tipo === 'mesa' && x.mesa === mesa);
  if (!c) { c = P.nuevaCuenta('mesa', { mesa, suc: 'centro' }); P.db.cuentas.push(c); }
  c.items.push(...items);
  P.crearComanda(c, items);
  P.guardar();
  if (!w.document.querySelector('.ventana-fondo')) { P.pintarBarra(); P.pintarVista(); }
  nPed++;
  $('#nPed').textContent = nPed;
  $('#nPedT').textContent = nPed === 1 ? `pedido de prueba · Mesa ${mesa}` : `pedidos de prueba · el último a la Mesa ${mesa}`;
  const late = $('.vivo'); late.classList.remove('late'); void late.offsetWidth; late.classList.add('late');
}
$('#simular').addEventListener('click', pedirPrueba);

function acordeon(raiz, html) {
  raiz.innerHTML = html;
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('.mod > button'); if (!b) return;
    const m = b.parentNode, abierto = m.hasAttribute('data-abierto');
    $$('.mod', raiz).forEach((x) => { x.removeAttribute('data-abierto'); $('button', x).setAttribute('aria-expanded', 'false'); });
    if (!abierto) { m.setAttribute('data-abierto', ''); b.setAttribute('aria-expanded', 'true'); }
  });
}
acordeon($('#mods'), INCLUYE.map(([t, f, xs], k) => `<div class="mod" ${k ? '' : 'data-abierto'}><button aria-expanded="${!k}" title="Muestra lo que incluye ${t.toLowerCase()}"><span>${t}<small>${f}</small></span><i></i></button><div class="cuerpo"><div><ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></div>`).join(''));
acordeon($('#faq'), FAQ.map(([q, a], k) => `<div class="mod" ${k ? '' : 'data-abierto'}><button aria-expanded="${!k}" title="Muestra la respuesta">${q}<i></i></button><div class="cuerpo"><div><p>${a}</p></div></div></div>`).join(''));

const ROLES = [
  ['Dueño', 'Las tres sucursales, el Control y los permisos de cada quien.', 'dueno', 'como=dueno&suc=centro#/sucursales'],
  ['Caja', 'Vende, cobra, compras del día y el cierre.', 'caja', 'como=caja&suc=centro#/caja'],
  ['Mesero', 'Sus mesas y los pedidos; no cobra.', 'mesero', 'como=p2&suc=centro#/mesero'],
  ['Cocina', 'Los pedidos con «Listo» y la carne, sin precios.', 'cocina', 'como=p1&suc=centro#/cocina'],
  ['Cliente', 'Ve el menú, arma su pedido y lo manda por WhatsApp.', 'cliente', ''],
];
$('#rolG').innerHTML = ROLES.map(([t, d, rol, q]) => `<a class="rol-c" href="${q ? 'sistema.html?' + q : 'pagina.html'}" target="_blank" rel="noopener" title="Abre la demo como ${t.toLowerCase()}">${avatar(rol, 50)}<div><b>${t}</b><span>${d}</span></div></a>`).join('');

let nPaga = 3;
function recupera() {
  const dia = +$('#ventas').value, n = nPaga, v = dia * 30 * n;
  $('#ventas-t').textContent = Q(dia);
  const ls = RECUPERA.lineas.map(([id, t, f]) => [t, f(v, n)]);
  const tot = ls.reduce((a, l) => a + l[1], 0);
  const p = precioDe(n), queda = tot - p.mes;
  const meses = queda > 0 ? Math.ceil(p.ini / queda) : 0;
  $('#recibo').innerHTML = `<header>Ejemplo mensual <span>Ventas ${Q(v)}</span></header>
    ${ls.map(([t, m]) => `<div class="fl"><span>${t}</span><b>${Q(m)}</b></div>`).join('')}
    <div class="fl menos"><span>Mensualidad, ${n === 1 ? '1 sucursal' : n + ' sucursales'}</span><b>− ${Q(p.mes)}</b></div>
    <div class="gran"><span>Le queda al mes</span><b>${Q(Math.max(0, queda))}</b></div>
    <p class="pie-r">${queda > 0 ? `El arranque de ${Q(p.ini)} se recupera en ${meses === 1 ? 'un mes' : 'unos ' + meses + ' meses'}.` : 'Con estas ventas no alcanza a pagarse solo. Ahí lo que paga es el orden.'} Montos sin IVA.</p>`;
}
$('#supuestos').innerHTML = RECUPERA.lineas.map(([, t, , d], i) => `<li data-r style="--i:${i}"><b>${t}</b>${d}</li>`).join('') + '<li data-r style="--i:3"><b>Con sus números</b>Cada sucursal es distinta. En la visita hacemos esta misma cuenta con las ventas de verdad.</li>';
$('#ventas').addEventListener('input', recupera);
$('#suc-paga').addEventListener('click', (ev) => { const b = ev.target.closest('[data-n]'); if (!b) return; nPaga = +b.dataset.n; $$('#suc-paga button').forEach((x) => x.setAttribute('aria-pressed', x === b)); recupera(); });
recupera();

let nPlan = 3, v1 = 0, v2 = 0;
const iva = () => ($('#iva').checked ? 1.12 : 1);
function precios(animar = true) {
  const k = iva(), p = precioDe(nPlan), a = p.ini * k, b = p.mes * k, txt = k > 1 ? 'con IVA' : 'más IVA';
  if (animar) { tween($('#m1'), v1, a, 520, Q); tween($('#m2'), v2, b, 520, Q); } else { $('#m1').textContent = Q(a); $('#m2').textContent = Q(b); }
  v1 = a; v2 = b;
  $('#pPara').textContent = `La primera sucursal: ${Q(PRECIO.ini * k)} y ${Q(PRECIO.mes * k)} al mes. Cada sucursal más: ${Q(PRECIO.iniMas * k)} y ${Q(PRECIO.mesMas * k)} al mes. Montos ${txt}.`;
  $('#incl').innerHTML = INCLUIDO.map((t) => `<li>${t}</li>`).join('');
  $('#anio').textContent = `El primer año suma ${Q(a + b * 12)} ${txt}. Pueden empezar con una sucursal y sumar las demás después. Sin comisión por venta y sin contrato de años.`;
  const cual = nPlan === 1 ? 'una sucursal' : nPlan === 2 ? 'dos sucursales' : 'las tres sucursales';
  $('#plan-wa').href = `https://wa.me/${WA}?text=${encodeURIComponent(`Hola Antonio, vi la propuesta del sistema para El Pico Chulo. Nos interesa con ${cual}: ${Q(a)} de arranque y ${Q(b)} al mes ${txt}. ¿Cuándo podemos vernos?`)}`;
  const porSuc = EQUIPO.reduce((t, e) => t + e[2], 0);
  $('#equipo').innerHTML = EQUIPO.map(([n, d, m]) => `<li><span><b>${n}.</b> ${d}</span><em>${Q(m)}</em></li>`).join('') + `<li class="tot"><span><b>Todo, por sucursal</b>${nPlan > 1 ? ` · para ${nPlan === 2 ? 'dos' : 'las tres'}: ${Q(porSuc * nPlan)}` : ''}</span><em>${Q(porSuc)}</em></li>`;
}
$('.seg').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-n]'); if (!b) return;
  nPlan = +b.dataset.n;
  $('.seg').style.setProperty('--k', nPlan - 1);
  $$('.seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  precios();
});
$('#iva').addEventListener('change', () => precios());
precios(false);

$('#tiempo').innerHTML = PASOS.map(([t, d]) => `<li data-r><b>${t}</b>${d}</li>`).join('');
$('#compromisos').innerHTML = CONFIANZA.map((t) => `<li>${t}</li>`).join('');
$('#cierre-wa').href = `https://wa.me/${WA}?text=${encodeURIComponent('Hola Antonio, vi la propuesta del sistema para El Pico Chulo. Quiero agendar la visita.')}`;
$('#pie').textContent = `Propuesta del ${FECHA}, válida hasta el ${VALIDA}. Montos en quetzales, más IVA. La demo usa datos de ejemplo; el menú, los precios y las ventas son de muestra.`;

observar();
alBajar();
