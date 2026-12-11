const K = 0.866, S = 0.5;
let caja0 = null;
const P = (x, y, z = 0) => [(x - y) * K, (x + y) * S - z];
const medir = (a) => { if (!caja0) return; a.forEach(([x, y]) => { caja0[0] = Math.min(caja0[0], x); caja0[1] = Math.min(caja0[1], y); caja0[2] = Math.max(caja0[2], x); caja0[3] = Math.max(caja0[3], y); }); };
const pts = (a) => { medir(a); return a.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '); };
const pol = (a, f) => `<polygon points="${pts(a)}" fill="${f}"/>`;
const col = (h, l, c = 0.03) => `oklch(${l}% ${c} ${h})`;

function caja(x, y, z, w, d, h, o = {}) {
  const hue = o.hue ?? 60, c = o.c ?? 0.01, L = o.l ?? 96;
  const t = o.techo || col(hue, L - 6, c + 0.03);
  return pol([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], o.a || col(hue, L - 9, c))
    + pol([P(x + w, y + d, z), P(x + w, y, z), P(x + w, y, z + h), P(x + w, y + d, z + h)], o.b || col(hue, L - 19, c))
    + pol([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], t);
}
const qa = (x0, x1, z0, z1, y, f) => pol([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], f);
const qt = (x0, x1, y0, y1, z, f) => pol([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], f);
const sombra = (w, d, dx = 0, dy = 0) => pol([P(dx, dy), P(dx + w + 12, dy), P(dx + w + 12, dy + d + 12), P(dx, dy + d + 12)], 'oklch(35% .03 55 / .12)');
function elipse(x, y, z, rx, f) {
  const [a, b] = P(x, y, z);
  medir([[a - rx, b - rx * 0.6], [a + rx, b + rx * 0.6]]);
  return `<ellipse cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" rx="${rx}" ry="${(rx * 0.58).toFixed(1)}" fill="${f}"/>`;
}
function cilindro(x, y, z, r, h, f1, f2, f3) {
  const [a, b] = P(x, y, z);
  medir([[a - r, b - h - r * 0.6], [a + r, b + r * 0.6]]);
  const ry = r * 0.58;
  return `<path d="M${a - r} ${b} v${-h} a${r} ${ry} 0 0 1 ${2 * r} 0 v${h} a${r} ${ry} 0 0 1 ${-2 * r} 0z" fill="${f1}"/><path d="M${a} ${b - h - ry} a${r} ${ry} 0 0 1 ${r} ${ry} v${h} a${r} ${ry} 0 0 1 ${-r} ${ry}z" fill="${f2}"/><ellipse cx="${a}" cy="${b - h}" rx="${r}" ry="${ry}" fill="${f3}"/>`;
}
const madera = (l = 70) => ({ hue: 60, l, c: 0.05 });
const acero = (l = 92) => ({ hue: 250, l, c: 0.006 });
const carne = (i) => col(45 + (i % 3) * 6, 52 + (i % 2) * 8, 0.1 + (i % 3) * 0.02);

const OBJ = {
  compra: (h) => {
    let s = sombra(96, 56);
    s += caja(0, 0, 0, 96, 56, 30, madera(78));
    s += caja(6, 6, 30, 50, 44, 8, { ...madera(72), techo: col(25, 80, 0.06) });
    [[12, 12], [26, 14], [40, 12], [14, 30], [30, 32], [44, 30]].forEach(([x, y], i) => { s += elipse(x + 4, y + 4, 40, 7.5, col(20, 72 + (i % 2) * 6, 0.08)) + elipse(x + 4, y + 4, 41, 4.4, col(15, 84, 0.05)); });
    s += caja(64, 12, 30, 26, 30, 6, acero(86));
    s += caja(70, 18, 36, 14, 18, 3, acero(74));
    s += caja(66, 40, 36, 22, 3, 22, { hue: 250, l: 34, c: 0.01 }) + qa(68, 86, 46, 54, 40, col(140, 70, 0.14));
    [[0, 0], [93, 0], [0, 53], [93, 53]].forEach(([x, y]) => { s += caja(x, y, 30, 3, 3, 40, madera(60)); });
    for (let i = 0; i < 8; i++) s += qt(-4 + i * 13, -4 + (i + 1) * 13, -6, 62, 70, i % 2 ? col(h, 97, 0.01) : col(h, 60, 0.15));
    s += qa(-4, 100, 64, 70, 62, col(h, 50, 0.14));
    return s;
  },
  carne: (h) => {
    let s = sombra(80, 80, -4, -4);
    s += caja(0, 0, 0, 72, 72, 22, { hue: 250, l: 46, c: 0.008 });
    s += elipse(36, 36, 22, 30, col(250, 26, 0.01));
    [0, 1, 2, 3, 4, 5].forEach((i) => { const a = (i / 6) * Math.PI * 2; s += elipse(36 + Math.cos(a) * 14, 36 + Math.sin(a) * 14, 22.4, 5, col(35, 66, 0.2)); });
    s += cilindro(36, 36, 22, 31, 30, col(45, 58, 0.12), col(45, 46, 0.11), col(45, 66, 0.11));
    s += elipse(36, 36, 52, 25, col(55, 50, 0.1));
    [[26, 30], [40, 26], [34, 44], [48, 38], [22, 42], [44, 50]].forEach(([x, y], i) => { s += elipse(x, y, 53, 6.6, carne(i)); });
    const [a, b] = P(36, 36, 88);
    s += `<path d="M${a - 14} ${b + 22} c-7 -9 7 -14 0 -24 M${a + 2} ${b + 18} c-7 -9 7 -14 0 -26 M${a + 18} ${b + 22} c-7 -9 7 -14 0 -24" fill="none" stroke="${col(250, 76, 0.01)}" stroke-width="2.4" stroke-linecap="round"/>`;
    s += caja(78, 20, 0, 22, 22, 26, { hue: h, l: 84, c: 0.06 }) + qa(80, 98, 8, 18, 42, col(h, 60, 0.12));
    return s;
  },
  mesas: (h) => {
    let s = sombra(70, 70, -6, -6);
    s += caja(-8, 28, 0, 14, 16, 20, madera(66)) + caja(-8, 28, 20, 3, 16, 24, madera(58));
    [[4, 4], [53, 4], [4, 53], [53, 53]].forEach(([x, y]) => { s += caja(x, y, 0, 3, 3, 30, madera(58)); });
    s += caja(-2, -2, 30, 64, 64, 4, { hue: 27, l: 62, c: 0.17, techo: col(27, 58, 0.18), a: col(27, 48, 0.16), b: col(27, 40, 0.14) });
    for (let i = 0; i < 4; i++) s += qt(-2 + i * 16, 6 + i * 16, -2, 62, 34.05, col(27, 66, 0.15));
    s += elipse(20, 28, 34, 14, col(60, 99, 0)) + elipse(20, 28, 35, 10, col(70, 90, 0.04));
    [[15, 26], [21, 30], [26, 26]].forEach(([x, y]) => { s += elipse(x, y, 36, 4.6, col(75, 86, 0.08)) + elipse(x, y, 37, 2.6, col(40, 58, 0.14)); });
    s += cilindro(46, 18, 34, 6, 16, col(85, 96, 0.03), col(85, 88, 0.03), col(85, 99, 0.02));
    s += cilindro(44, 44, 34, 5, 9, col(60, 96, 0.01), col(60, 86, 0.01), col(25, 50, 0.14));
    s += caja(54, 66, 0, 16, 14, 20, madera(66)) + caja(54, 77, 20, 16, 3, 24, madera(58));
    return s;
  },
  llevar: (h) => {
    let s = sombra(80, 50);
    s += caja(0, 0, 0, 80, 50, 26, madera(80));
    s += caja(8, 10, 26, 28, 20, 32, { hue: 70, l: 84, c: 0.06 });
    s += qa(14, 30, 40, 52, 30, col(h, 60, 0.14));
    s += caja(40, 14, 26, 20, 16, 14, { hue: 70, l: 90, c: 0.04 });
    s += caja(64, 12, 26, 12, 22, 2, { hue: 250, l: 28, c: 0.01 });
    s += pol([P(64.5, 13, 28.2), P(75.5, 13, 28.2), P(75.5, 33, 28.2), P(64.5, 33, 28.2)], col(150, 86, 0.06));
    s += pol([P(66, 16, 28.4), P(73, 16, 28.4), P(73, 22, 28.4), P(66, 22, 28.4)], col(150, 70, 0.12));
    s += pol([P(67, 24, 28.4), P(74, 24, 28.4), P(74, 30, 28.4), P(67, 30, 28.4)], col(250, 98, 0));
    return s;
  },
  cierre: (h) => {
    let s = sombra(92, 42);
    s += caja(0, 0, 0, 92, 42, 32, { hue: h, l: 90, c: 0.05 });
    s += qa(0, 92, 30, 32, 42, col(h, 58, 0.12));
    s += caja(10, 6, 32, 30, 26, 6, { hue: 250, l: 40, c: 0.01 });
    s += caja(14, 8, 38, 22, 4, 22, { hue: 250, l: 34, c: 0.01 });
    s += qa(16, 34, 41, 58, 12, col(h, 72, 0.1));
    s += caja(10, 30, 20, 30, 16, 8, { hue: 250, l: 48, c: 0.01 });
    [[13, 33, 140], [24, 33, 140], [13, 40, 90]].forEach(([x, y, hh]) => { s += qt(x, x + 9, y, y + 5, 28.2, col(hh, 72, 0.08)); });
    s += caja(52, 8, 32, 16, 22, 3, { l: 99, c: 0 }) + caja(53, 9, 35, 14, 20, 3, { l: 99, c: 0 });
    [[74, 12], [80, 20], [74, 26]].forEach(([x, y]) => { s += cilindro(x, y, 32, 4, 4, col(85, 74, 0.1), col(85, 62, 0.1), col(85, 82, 0.1)); });
    return s;
  },
  dueno: (h) => {
    let s = sombra(96, 50);
    [[4, 4], [89, 4], [4, 43], [89, 43]].forEach(([x, y]) => { s += caja(x, y, 0, 3, 3, 30, madera(56)); });
    s += caja(0, 0, 30, 96, 50, 4, madera(72));
    s += caja(18, 16, 34, 16, 28, 2, { hue: 250, l: 28, c: 0.01 });
    s += pol([P(19, 17, 36.2), P(33, 17, 36.2), P(33, 43, 36.2), P(19, 43, 36.2)], col(h, 94, 0.03));
    [[21, 0.4], [24.5, 0.7], [28, 1]].forEach(([x, k]) => { s += pol([P(x, 38, 36.4), P(x + 2.5, 38, 36.4), P(x + 2.5, 38 - 16 * k, 36.4), P(x, 38 - 16 * k, 36.4)], col(h, 56, 0.15)); });
    s += cilindro(62, 30, 34, 6, 10, col(25, 96, 0.01), col(25, 86, 0.01), col(45, 36, 0.06));
    s += caja(48, 8, 34, 30, 10, 2, { hue: 85, l: 92, c: 0.04 });
    s += caja(76, 28, 34, 12, 12, 7, { hue: 27, l: 62, c: 0.15 });
    return s;
  },
};

export function objeto(k, h) {
  caja0 = [Infinity, Infinity, -Infinity, -Infinity];
  const cuerpo = OBJ[k](h);
  const [x0, y0, x1, y1] = caja0.map((v) => +v.toFixed(1));
  caja0 = null;
  const pad = 6;
  return `<svg class="obj" viewBox="${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}" aria-hidden="true">${cuerpo}</svg>`;
}

const PIEL = ['oklch(70% .08 55)', 'oklch(60% .08 48)', 'oklch(76% .07 62)'];
const PELO = ['oklch(24% .02 50)', 'oklch(34% .05 45)', 'oklch(55% .01 250)'];
const FONDO = { dueno: 55, caja: 27, mesero: 85, cocina: 150, cliente: 200 };
const CUERPO = 'M14 96c2-20 16-30 34-30s32 10 34 30z';
const ROPA = {
  dueno: () => `<path d="${CUERPO}" fill="oklch(36% .04 55)"/><path d="M40 66l8 14 8-14z" fill="oklch(97% 0 0)"/>`,
  caja: () => `<path d="${CUERPO}" fill="oklch(52% .16 27)"/><rect x="54" y="76" width="14" height="9" rx="2" fill="oklch(97% 0 0)"/>`,
  mesero: () => `<path d="${CUERPO}" fill="oklch(30% .02 55)"/><path d="M30 96v-22h36v22z" fill="oklch(66% .15 55)"/>`,
  cocina: () => `<path d="${CUERPO}" fill="oklch(98% 0 0)"/><path d="M34 96v-24h28v24z" fill="oklch(70% .14 55)"/>`,
  cliente: () => `<path d="${CUERPO}" fill="oklch(70% .1 200)"/>`,
};
const CABEZA = {
  cocina: () => `<path d="M28 40c0-12 9-20 20-20s20 8 20 20z" fill="oklch(66% .15 55)"/><rect x="27" y="36" width="42" height="6" rx="3" fill="oklch(52% .14 50)"/>`,
  dueno: (p) => `<path d="M30 42c0-15 8-24 18-24s18 9 18 24c-3-7-9-11-18-11s-15 4-18 11z" fill="${p}"/><path d="M14 36c10 4 58 4 68 0-4 6-14 8-20 8H34c-6 0-16-2-20-8z" fill="oklch(78% .1 80)"/><path d="M34 36c0-12 6-20 14-20s14 8 14 20z" fill="oklch(82% .1 80)"/><path d="M34 32h28" stroke="oklch(48% .14 27)" stroke-width="3"/>`,
};
const ORDEN = { dueno: [0, 0], caja: [1, 0], mesero: [2, 1], cocina: [1, 2], cliente: [2, 1] };
let nAv = 0;
export function avatar(rol, t = 48) {
  const [pi, pe] = ORDEN[rol] || [0, 0];
  const piel = PIEL[pi], pelo = PELO[pe];
  const id = `av${nAv++}`;
  const cabeza = CABEZA[rol] ? CABEZA[rol](pelo) : `<path d="M30 42c0-15 8-24 18-24s18 9 18 24c-3-7-9-11-18-11s-15 4-18 11z" fill="${pelo}"/>`;
  return `<svg class="avatar" width="${t}" height="${t}" viewBox="0 0 96 96" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="48" cy="48" r="48"/></clipPath></defs><g clip-path="url(#${id})"><rect width="96" height="96" fill="oklch(93% .04 ${FONDO[rol] ?? 55})"/>${ROPA[rol] ? ROPA[rol]() : ''}<rect x="42" y="56" width="12" height="12" fill="${piel}"/><ellipse cx="48" cy="46" rx="16" ry="18" fill="${piel}"/>${cabeza}<circle cx="42" cy="49" r="1.6" fill="oklch(25% .02 50)"/><circle cx="54" cy="49" r="1.6" fill="oklch(25% .02 50)"/><path d="M43 56c3 2.4 7 2.4 10 0" fill="none" stroke="oklch(40% .06 30)" stroke-width="1.8" stroke-linecap="round"/></g></svg>`;
}

const MOTIVO = {
  sombrero: { w: 140, f: (p) => [
    `L${p(0, 0)} Q${p(2, -10)} ${p(6, -14)} Q${p(20, -4)} ${p(44, -8)} C${p(46, -40)} ${p(54, -58)} ${p(70, -58)} C${p(86, -58)} ${p(94, -40)} ${p(96, -8)} Q${p(120, -4)} ${p(134, -14)} Q${p(138, -10)} ${p(140, 0)}`,
    `M${p(47, -22)} Q${p(70, -15)} ${p(93, -22)}`,
  ] },
  taco: { w: 130, f: (p) => [
    `L${p(5, 0)} A${p.r(60)} ${p.r(60)} 0 0 1 ${p(125, 0)} L${p(130, 0)}`,
    `M${p(19, 0)} A${p.r(46)} ${p.r(46)} 0 0 1 ${p(111, 0)} M${p(24, -18)} Q${p(30, -34)} ${p(40, -30)} Q${p(46, -46)} ${p(58, -40)} Q${p(66, -54)} ${p(76, -44)} Q${p(88, -52)} ${p(92, -36)} Q${p(104, -34)} ${p(106, -18)} M${p(46, -64)} L${p(48, -60)} M${p(84, -62)} L${p(82, -58)} M${p(28, -50)} L${p(31, -47)}`,
  ] },
  olla: { w: 140, f: (p) => [
    `L${p(14, 0)} L${p(16, -56)} L${p(0, -56)} L${p(0, -66)} L${p(140, -66)} L${p(140, -56)} L${p(124, -56)} L${p(126, 0)} L${p(140, 0)}`,
    `M${p(46, -78)} c${p.r(-8)} ${p.r(-10)} ${p.r(8)} ${p.r(-16)} 0 ${p.r(-28)} M${p(70, -82)} c${p.r(-8)} ${p.r(-10)} ${p.r(8)} ${p.r(-16)} 0 ${p.r(-28)} M${p(94, -78)} c${p.r(-8)} ${p.r(-10)} ${p.r(8)} ${p.r(-16)} 0 ${p.r(-28)} M${p(30, -30)} L${p(110, -30)}`,
  ] },
  jarra: { w: 96, f: (p) => [
    `L${p(12, 0)} C${p(8, -30)} ${p(12, -62)} ${p(6, -76)} L${p(60, -76)} L${p(61, -66)} C${p(86, -64)} ${p(86, -26)} ${p(60, -22)} L${p(58, 0)} L${p(96, 0)}`,
    `M${p(6, -76)} L${p(0, -84)} M${p(14, -50)} L${p(56, -50)} M${p(22, -38)} L${p(26, -38)} M${p(36, -30)} L${p(40, -30)}`,
  ] },
};
export const ANCHO_MOTIVO = Object.fromEntries(Object.entries(MOTIVO).map(([k, v]) => [k, v.w]));
export function lineaComida(ancho, y, tramos) {
  let d = `M0 ${y} `, extra = '';
  tramos.forEach(([tipo, x0, k]) => {
    const m = MOTIVO[tipo];
    const p = (dx, dy) => `${(x0 + dx * k).toFixed(1)} ${(y + dy * k).toFixed(1)}`;
    p.r = (v) => (v * k).toFixed(1);
    const [a, b] = m.f(p);
    d += `L${x0.toFixed(1)} ${y} ${a} `;
    extra += b + ' ';
  });
  d += `L${ancho} ${y}`;
  return { d, extra };
}
