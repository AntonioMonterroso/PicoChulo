PC.CLAVE = 'picochulo.demo.v1';

PC.SUCURSALES = [
  { id: 'centro', nombre: 'Sucursal Bella Aurora', corto: 'Bella Aurora', dir: 'Bella Aurora, Retalhuleu', mapa: 'Bella Aurora Retalhuleu Guatemala', mesas: 8, fondo: 300, eventos: true },
  { id: 'calzada', nombre: 'Sucursal Santander', corto: 'Santander', dir: 'Santander, Retalhuleu', mapa: 'Santander Retalhuleu Guatemala', mesas: 6, fondo: 300 },
  { id: 'terminal', nombre: 'Sucursal San Felipe', corto: 'San Felipe', dir: 'San Felipe, Retalhuleu', mapa: 'San Felipe Retalhuleu Guatemala', mesas: 5, fondo: 200 }
];

PC.USUARIOS = [
  { id: 'dueno', nombre: 'Administrador', rol: 'dueno', pin: '0000' },
  { id: 'caja', nombre: 'Caja', rol: 'caja', pin: '1111' }
];

PC.PERSONAL = [
  { id: 'p1', nombre: 'Doña Marta', puesto: 'Cocina', tipo: 'cocina', suc: 'centro', pin: '2101', tel: '55510101', pago: 'mensual', salario: 3600, igss: true, descanso: 1, entra: '06:00', sale: '15:00', ingreso: '2023-03-01' },
  { id: 'p2', nombre: 'Luis', puesto: 'Mesero', tipo: 'mesero', suc: 'centro', pin: '2102', tel: '55510102', pago: 'semanal', salario: 750, igss: false, descanso: 2, entra: '09:00', sale: '18:00', ingreso: '2025-06-15' },
  { id: 'p3', nombre: 'Karla', puesto: 'Caja y mesas', tipo: 'caja', suc: 'centro', pin: '2103', tel: '55510103', pago: 'quincenal', salario: 1750, igss: true, descanso: 3, entra: '09:00', sale: '18:00', ingreso: '2024-01-10' },
  { id: 'p8', nombre: 'Brayan', puesto: 'Ayudante de cocina', tipo: 'cocina', suc: 'centro', pin: '2108', tel: '55510108', pago: 'diario', salario: 100, igss: false, descanso: 4, entra: '06:00', sale: '15:00', ingreso: '2026-09-01' },
  { id: 'p10', nombre: 'Sofía', puesto: 'Mesera de la tarde', tipo: 'mesero', suc: 'centro', pin: '2110', tel: '55510110', pago: 'semanal', salario: 700, igss: false, descanso: 1, entra: '13:00', sale: '22:00', ingreso: '2026-02-01' },
  { id: 'p4', nombre: 'Don Chepe', puesto: 'Cocina', tipo: 'cocina', suc: 'calzada', pin: '2104', tel: '55510104', pago: 'mensual', salario: 3400, igss: true, descanso: 1, entra: '06:00', sale: '15:00', ingreso: '2022-08-01' },
  { id: 'p5', nombre: 'Ana', puesto: 'Caja y mesas', tipo: 'caja', suc: 'calzada', pin: '2105', tel: '55510105', pago: 'semanal', salario: 720, igss: false, descanso: 2, entra: '09:00', sale: '18:00', ingreso: '2025-11-03' },
  { id: 'p9', nombre: 'Mili', puesto: 'Mesera', tipo: 'mesero', suc: 'calzada', pin: '2109', tel: '55510109', pago: 'diario', salario: 90, igss: false, descanso: 3, entra: '11:00', sale: '20:00', ingreso: '2026-10-01' },
  { id: 'p6', nombre: 'Rosa', puesto: 'Cocina', tipo: 'cocina', suc: 'terminal', pin: '2106', tel: '55510106', pago: 'quincenal', salario: 1650, igss: true, descanso: 1, entra: '06:00', sale: '15:00', ingreso: '2024-05-02' },
  { id: 'p7', nombre: 'Kevin', puesto: 'Caja y mesas', tipo: 'caja', suc: 'terminal', pin: '2107', tel: '55510107', pago: 'semanal', salario: 680, igss: false, descanso: 2, entra: '09:00', sale: '18:00', ingreso: '2025-03-17' }
];

PC.TIPOS_PUESTO = [
  { id: 'mesero', nombre: 'Meseros' },
  { id: 'cocina', nombre: 'Cocina' },
  { id: 'caja', nombre: 'Caja' }
];

PC.FORMAS_PAGO = [
  { id: 'diario', nombre: 'Diario', por: 'por día' },
  { id: 'semanal', nombre: 'Semanal', por: 'por semana' },
  { id: 'quincenal', nombre: 'Quincenal', por: 'por quincena' },
  { id: 'mensual', nombre: 'Mensual', por: 'al mes' }
];

PC.LEY = { igss: 0.0483, patronal: 0.1267, bonificacion: 250, extra: 1.5, jornada: 8, almuerzo: 60 };

PC.GRUPOS_INSUMO = [
  { id: 'cazo', nombre: 'Para cocinar la carne' },
  { id: 'producido', nombre: 'Carne cocida' },
  { id: 'mesa', nombre: 'Tacos y platos' },
  { id: 'bebidas', nombre: 'Bebidas' },
  { id: 'llevar', nombre: 'Para llevar' }
];

PC.INSUMOS = [
  { id: 'carne', nombre: 'Carne de cerdo', unidad: 'lb', costo: 22, siempre: 40, minimo: 0, grupo: 'cazo', nota: 'pierna, costilla y cuero' },
  { id: 'manteca', nombre: 'Manteca de cerdo', unidad: 'lb', costo: 14, siempre: 8, minimo: 4, grupo: 'cazo' },
  { id: 'especias', nombre: 'Naranja, sal y especias', unidad: 'lote', costo: 35, siempre: 1, minimo: 0, grupo: 'cazo' },
  { id: 'gas', nombre: 'Gas', unidad: 'cilindro', costo: 135, siempre: 0, minimo: 0.5, grupo: 'cazo', nota: 'cilindro de 25 lb' },
  { id: 'carnitas', nombre: 'Carnitas cocidas', unidad: 'lb', costo: 44, siempre: 0, minimo: 3, grupo: 'producido', producido: true },
  { id: 'tortillas', nombre: 'Tortillas', unidad: 'unidad', costo: 0.25, siempre: 300, minimo: 60, grupo: 'mesa' },
  { id: 'cebolla', nombre: 'Cebolla', unidad: 'lb', costo: 6, siempre: 5, minimo: 1, grupo: 'mesa' },
  { id: 'cilantro', nombre: 'Cilantro', unidad: 'manojo', costo: 3, siempre: 6, minimo: 2, grupo: 'mesa' },
  { id: 'limon', nombre: 'Limón', unidad: 'unidad', costo: 0.25, siempre: 100, minimo: 30, grupo: 'mesa' },
  { id: 'chile', nombre: 'Chile y tomate para salsa', unidad: 'lb', costo: 10, siempre: 3, minimo: 1, grupo: 'mesa' },
  { id: 'pan', nombre: 'Pan para torta', unidad: 'unidad', costo: 1.5, siempre: 15, minimo: 5, grupo: 'mesa' },
  { id: 'queso', nombre: 'Queso', unidad: 'lb', costo: 30, siempre: 1, minimo: 0.5, grupo: 'mesa' },
  { id: 'frijol', nombre: 'Frijol y arroz', unidad: 'lote', costo: 40, siempre: 1, minimo: 0.2, grupo: 'mesa' },
  { id: 'fruta', nombre: 'Fruta y azúcar para naturales', unidad: 'lote', costo: 60, siempre: 1, minimo: 0.2, grupo: 'bebidas', nota: 'rinde unos 40 vasos' },
  { id: 'hielo', nombre: 'Hielo', unidad: 'bolsa', costo: 10, siempre: 3, minimo: 1, grupo: 'bebidas' },
  { id: 'gaseosa', nombre: 'Gaseosa 600 ml', unidad: 'unidad', costo: 6.5, siempre: 0, minimo: 12, grupo: 'bebidas' },
  { id: 'lata', nombre: 'Gaseosa en lata', unidad: 'unidad', costo: 5, siempre: 0, minimo: 12, grupo: 'bebidas' },
  { id: 'agua', nombre: 'Agua pura', unidad: 'unidad', costo: 3, siempre: 0, minimo: 12, grupo: 'bebidas' },
  { id: 'desechables', nombre: 'Desechables para llevar', unidad: 'paquete', costo: 30, siempre: 0, minimo: 1, grupo: 'llevar', nota: '25 juegos por paquete' }
];

PC.CATEGORIAS = [
  { id: 'tacos', nombre: 'Tacos', icono: 'taco' },
  { id: 'peso', nombre: 'Por libra', icono: 'bascula' },
  { id: 'casa', nombre: 'De la casa', icono: 'plato' },
  { id: 'naturales', nombre: 'Naturales', icono: 'vaso' },
  { id: 'gaseosas', nombre: 'Gaseosas', icono: 'botella' },
  { id: 'extras', nombre: 'Extras', icono: 'extra' }
];

PC.PRECIO_LIBRA = 95;

PC.PRODUCTOS = [
  { id: 't1', cat: 'tacos', nombre: 'Taco de carnitas', precio: 8, receta: { carnitas: 0.08, tortillas: 2, cebolla: 0.01, cilantro: 0.04, limon: 0.5, chile: 0.01 } },
  { id: 't2', cat: 'tacos', nombre: 'Taco de maciza', precio: 9, receta: { carnitas: 0.09, tortillas: 2, cebolla: 0.01, cilantro: 0.04, limon: 0.5, chile: 0.01 } },
  { id: 't3', cat: 'tacos', nombre: 'Taco de cuerito', precio: 7, receta: { carnitas: 0.07, tortillas: 2, cebolla: 0.01, cilantro: 0.04, limon: 0.5, chile: 0.01 } },
  { id: 't4', cat: 'tacos', nombre: 'Taco surtido', precio: 8, receta: { carnitas: 0.08, tortillas: 2, cebolla: 0.01, cilantro: 0.04, limon: 0.5, chile: 0.01 } },
  { id: 't5', cat: 'tacos', nombre: 'Orden de 3 tacos', precio: 22, receta: { carnitas: 0.24, tortillas: 6, cebolla: 0.03, cilantro: 0.12, limon: 1.5, chile: 0.03 } },
  { id: 'p1', cat: 'peso', nombre: 'Libra de carnitas', precio: 95, libras: 1, receta: { carnitas: 1, tortillas: 20, cebolla: 0.1, cilantro: 0.3, limon: 4, chile: 0.06 } },
  { id: 'p2', cat: 'peso', nombre: 'Media libra', precio: 50, libras: 0.5, receta: { carnitas: 0.5, tortillas: 10, cebolla: 0.05, cilantro: 0.15, limon: 2, chile: 0.03 } },
  { id: 'p3', cat: 'peso', nombre: 'Cuarto de libra', precio: 26, libras: 0.25, receta: { carnitas: 0.25, tortillas: 5, cebolla: 0.03, cilantro: 0.08, limon: 1, chile: 0.02 } },
  { id: 'pl', cat: 'peso', nombre: 'Peso libre', precio: 95, libre: true, receta: { carnitas: 1, tortillas: 20, cebolla: 0.1, cilantro: 0.3, limon: 4, chile: 0.06 } },
  { id: 'c1', cat: 'casa', nombre: 'Torta de carnitas', precio: 25, receta: { carnitas: 0.15, pan: 1, cebolla: 0.02, chile: 0.02 } },
  { id: 'c2', cat: 'casa', nombre: 'Quesadilla con carnitas', precio: 28, receta: { carnitas: 0.12, queso: 0.1, tortillas: 2 } },
  { id: 'c3', cat: 'casa', nombre: 'Plato de carnitas', precio: 45, receta: { carnitas: 0.3, tortillas: 6, frijol: 0.04, cebolla: 0.03, limon: 1 } },
  { id: 'c4', cat: 'casa', nombre: 'Orden de chicharrón', precio: 20, receta: { carnitas: 0.12, limon: 1, chile: 0.02 } },
  { id: 'n1', cat: 'naturales', nombre: 'Horchata', precio: 10, receta: { fruta: 0.025, hielo: 0.04 } },
  { id: 'n2', cat: 'naturales', nombre: 'Jamaica', precio: 10, receta: { fruta: 0.025, hielo: 0.04 } },
  { id: 'n3', cat: 'naturales', nombre: 'Tamarindo', precio: 10, receta: { fruta: 0.025, hielo: 0.04 } },
  { id: 'n4', cat: 'naturales', nombre: 'Limonada', precio: 10, receta: { limon: 3, fruta: 0.01, hielo: 0.04 } },
  { id: 'n5', cat: 'naturales', nombre: 'Jarra natural', precio: 30, receta: { fruta: 0.09, hielo: 0.12 } },
  { id: 'g1', cat: 'gaseosas', nombre: 'Gaseosa 600 ml', precio: 10, receta: { gaseosa: 1 } },
  { id: 'g2', cat: 'gaseosas', nombre: 'Gaseosa en lata', precio: 8, receta: { lata: 1 } },
  { id: 'g3', cat: 'gaseosas', nombre: 'Agua pura', precio: 6, receta: { agua: 1 } },
  { id: 'e1', cat: 'extras', nombre: 'Tortillas extra (5)', precio: 3, receta: { tortillas: 5 } },
  { id: 'e2', cat: 'extras', nombre: 'Consomé', precio: 12, receta: { carnitas: 0.02, cebolla: 0.02, cilantro: 0.1, limon: 1 } },
  { id: 'e3', cat: 'extras', nombre: 'Salsa extra', precio: 3, receta: { chile: 0.05 } },
  { id: 'e4', cat: 'extras', nombre: 'Cebolla y cilantro extra', precio: 3, receta: { cebolla: 0.05, cilantro: 0.15 } }
];

PC.CATS_GASTO = ['Sueldos', 'Adelantos y préstamos', 'IGSS', 'Eventos', 'Luz', 'Agua', 'Alquiler', 'Internet', 'Transporte', 'Mantenimiento', 'Limpieza', 'Varios'];

PC.DIAS_HISTORIA = 40;

PC.FIJOS = {
  centro: [['Alquiler', 'Alquiler', 4500, 1], ['Luz', 'Luz', 1350, 9], ['Agua', 'Agua', 180, 12], ['Teléfono e internet', 'Internet', 320, 5]],
  calzada: [['Alquiler', 'Alquiler', 3500, 1], ['Luz', 'Luz', 980, 9], ['Agua', 'Agua', 150, 12], ['Teléfono e internet', 'Internet', 320, 5]],
  terminal: [['Alquiler', 'Alquiler', 2800, 1], ['Luz', 'Luz', 760, 9], ['Agua', 'Agua', 120, 12], ['Teléfono e internet', 'Internet', 320, 5]]
};

PC.EV_ITEMS = [
  { id: 'carnitas', nombre: 'Carnitas', unidad: 'lb', precio: 90, redondeo: 0.5, receta: { carnitas: 1 } },
  { id: 'tortillas', nombre: 'Tortillas', unidad: 'unidad', precio: 0.5, redondeo: 10, receta: { tortillas: 1 } },
  { id: 'salsas', nombre: 'Salsas, cebolla, cilantro y limón', unidad: 'persona', precio: 3, receta: { cebolla: 0.02, cilantro: 0.05, limon: 1, chile: 0.02 } },
  { id: 'frijol', nombre: 'Frijol y arroz', unidad: 'porción', precio: 8, receta: { frijol: 0.04 } },
  { id: 'chicharron', nombre: 'Chicharrón', unidad: 'porción', precio: 10, receta: { carnitas: 0.12, limon: 1 } },
  { id: 'bebida', nombre: 'Bebida natural', unidad: 'vaso', precio: 8, receta: { fruta: 0.025, hielo: 0.04 } },
  { id: 'consome', nombre: 'Consomé', unidad: 'vaso', precio: 10, receta: { carnitas: 0.02, cebolla: 0.02, cilantro: 0.1, limon: 1 } },
  { id: 'desechables', nombre: 'Platos, vasos y servilletas', unidad: 'juego', precio: 3, receta: { desechables: 0.04 } },
  { id: 'mesero', nombre: 'Mesero para servir', unidad: 'mesero', precio: 150, cada: 25 },
  { id: 'viaje', nombre: 'Llevarlo al lugar', unidad: 'viaje', precio: 75, fijo: true }
];

PC.PAQUETES = [
  { id: 'sencillo', nombre: 'Sencillo', desc: 'Tacos para armar: carnitas, tortillas y salsas', por: { carnitas: 0.25, tortillas: 6, salsas: 1, desechables: 1 } },
  { id: 'fiesta', nombre: 'Fiesta', desc: 'Lo sencillo, más frijol con arroz y una bebida natural', por: { carnitas: 0.33, tortillas: 8, salsas: 1, frijol: 1, bebida: 1, desechables: 1 } },
  { id: 'completo', nombre: 'Completo', desc: 'Todo lo de Fiesta, más chicharrón, consomé y meseros', por: { carnitas: 0.4, tortillas: 10, salsas: 1, frijol: 1, chicharron: 1, bebida: 1, consome: 1, desechables: 1, mesero: 1 } }
];

PC.TIPOS_EVENTO = ['Cumpleaños', 'Boda', 'Bautizo', 'Primera comunión', 'Empresa', 'Pedido grande', 'Otro'];

PC.WIFI = {
  centro: { red: 'PicoChulo-BellaAurora', clave: 'carnitas2026' },
  calzada: { red: 'PicoChulo-Santander', clave: 'carnitas2026' },
  terminal: { red: 'PicoChulo-SanFelipe', clave: 'carnitas2026' }
};

PC.CLAVE_LLAMADAS = 'picochulo.llamadas';

PC.formaNombre = id => id === 'mixto' ? 'Mixto' : (PC.FORMAS.find(f => f.id === id) || {}).nombre || '';
PC.cantTxt = n => Math.abs(n - Math.round(n)) < 0.001 ? String(Math.round(n)) : Math.abs(n - 0.5) < 0.001 ? '½' : PC.num(n, 2);
PC.FORMAS = [
  { id: 'efectivo', nombre: 'Efectivo', icono: 'dinero' },
  { id: 'transferencia', nombre: 'Transferencia', icono: 'banco' },
  { id: 'tarjeta', nombre: 'Tarjeta', icono: 'tarjeta' }
];

PC.db = null;

PC.guardar = () => { try { localStorage.setItem(PC.CLAVE, JSON.stringify(PC.db)); } catch (e) { PC.aviso('No se pudo guardar en este aparato', 'error'); } };

PC.cargar = () => {
  try { PC.db = JSON.parse(localStorage.getItem(PC.CLAVE) || 'null'); } catch (e) { PC.db = null; }
  if (!PC.db || PC.db.version !== 8 || PC.db.creado !== PC.hoy()) { PC.db = PC.semilla(); PC.guardar(); PC.semillaLlamadas(); }
  const adm = (PC.db.personal || []).find(p => p.id === 'dueno');
  if (adm && adm.nombre === 'Due\u00f1o') { adm.nombre = 'Administrador'; PC.guardar(); }
  PC.aplicarSucs(PC.db);
};

PC.reiniciar = () => { PC.db = PC.semilla(); PC.guardar(); PC.semillaLlamadas(); PC.aplicarSucs(PC.db); };

PC.SUCS_BASE = JSON.parse(JSON.stringify(PC.SUCURSALES));
PC.aplicarSucs = db => {
  const o = (db && db.ajustes && db.ajustes.sucs) || {};
  PC.SUCURSALES.forEach(s => Object.assign(s, PC.SUCS_BASE.find(b => b.id === s.id), o[s.id] || {}));
};
try { PC.aplicarSucs(JSON.parse(localStorage.getItem(PC.CLAVE) || 'null')); } catch (e) {}

PC.usuarioPorPin = pin => PC.USUARIOS.find(u => u.pin === pin) || null;
PC.suc = id => PC.SUCURSALES.find(s => s.id === id);
PC.sucsConEspacio = () => PC.SUCURSALES.filter(s => s.eventos);
PC.sucQueLleva = db => { const id = db && db.ajustes && db.ajustes.sucEventos; return PC.suc(id) ? id : (PC.sucsConEspacio()[0] || PC.SUCURSALES[0]).id; };
PC.insumo = id => PC.db.insumos.find(i => i.id === id);
PC.producto = id => PC.db.productos.find(p => p.id === id);
PC.persona = id => PC.db.personal.find(p => p.id === id);
PC.personalDe = suc => PC.db.personal.filter(p => p.suc === suc && p.activo !== false);

PC.stock = (suc, ins) => (PC.db.stock[suc] && PC.db.stock[suc][ins]) || 0;
PC.mover = (suc, ins, cant) => {
  PC.db.stock[suc] = PC.db.stock[suc] || {};
  PC.db.stock[suc][ins] = Math.round(((PC.db.stock[suc][ins] || 0) + cant) * 1000) / 1000;
};

PC.costoReceta = receta => Object.entries(receta || {}).reduce((a, [k, c]) => a + c * ((PC.insumo(k) || {}).costo || 0), 0);

PC.costoItem = it => {
  const p = PC.producto(it.pid);
  if (!p) return 0;
  const factor = p.libre ? (it.libras || 0) : 1;
  return PC.costoReceta(p.receta) * factor * it.cant;
};

PC.recetaItem = it => {
  const p = PC.producto(it.pid);
  if (!p) return {};
  const factor = (p.libre ? (it.libras || 0) : 1) * it.cant;
  const r = {};
  Object.entries(p.receta || {}).forEach(([k, c]) => r[k] = c * factor);
  return r;
};

PC.totalItems = items => items.reduce((a, it) => a + it.precio * it.cant, 0);

PC.aplicarVenta = (v, signo) => {
  const s = signo || -1;
  v.items.forEach(it => Object.entries(PC.recetaItem(it)).forEach(([k, c]) => PC.mover(v.suc, k, s * c)));
  if (v.tipo === 'llevar') PC.mover(v.suc, 'desechables', s * 0.04 * v.items.filter(it => !it.envio).reduce((a, it) => a + it.cant, 0));
};

PC.aplicarCompra = (c, signo) => {
  PC.mover(c.suc, c.insumo, (signo || 1) * c.cant);
  if ((signo || 1) > 0 && c.costoU > 0) { const i = PC.insumo(c.insumo); if (i) i.costo = c.costoU; }
};

PC.costoCazo = z => {
  const c = k => (PC.insumo(k) || {}).costo || 0;
  return (z.cruda * (z.costoCarne != null ? z.costoCarne : c('carne'))) + z.manteca * c('manteca') + z.especias * c('especias') + z.gas * c('gas');
};

PC.montarCazo = z => {
  PC.mover(z.suc, 'carne', -z.cruda);
  PC.mover(z.suc, 'manteca', -z.manteca);
  PC.mover(z.suc, 'especias', -z.especias);
  PC.mover(z.suc, 'gas', -z.gas);
};

PC.sacarCazo = (z, cocida) => {
  z.cocida = cocida;
  z.estado = 'listo';
  z.horaListo = PC.ahora();
  z.costo = PC.costoCazo(z);
  z.costoLb = cocida > 0 ? z.costo / cocida : 0;
  const antes = PC.stock(z.suc, 'carnitas');
  const ins = PC.insumo('carnitas');
  const total = antes + cocida;
  if (total > 0 && z.costoLb > 0) ins.costo = Math.round(((Math.max(0, antes) * ins.costo + cocida * z.costoLb) / total) * 100) / 100;
  PC.mover(z.suc, 'carnitas', cocida);
};

PC.delDia = (lista, suc, fecha) => PC.db[lista].filter(x => (!suc || x.suc === suc) && x.fecha === fecha);

PC.resumenDia = (suc, fecha) => {
  const ventas = PC.delDia('ventas', suc, fecha).filter(v => !v.anulada);
  const anuladas = PC.delDia('ventas', suc, fecha).filter(v => v.anulada);
  const compras = PC.delDia('compras', suc, fecha);
  const gastos = PC.delDia('gastos', suc, fecha);
  const cazos = PC.delDia('cazos', suc, fecha);
  const r = {
    ventas, anuladas, compras, gastos, cazos,
    vendido: 0, propinas: 0, descuentos: 0, costoVendido: 0,
    porForma: { efectivo: 0, transferencia: 0, tarjeta: 0 }, efMeseros: {},
    propinaForma: { efectivo: 0, transferencia: 0, tarjeta: 0 },
    propinaPor: {},
    comprasTotal: 0, comprasCaja: 0, gastosTotal: 0, gastosCaja: 0,
    librasVendidas: 0, librasCocidas: 0, tickets: ventas.length,
    porProducto: {}
  };
  ventas.forEach(v => {
    const neto = v.subtotal - (v.descuento || 0);
    r.vendido += neto;
    r.descuentos += v.descuento || 0;
    r.propinas += v.propina || 0;
    const partes = v.pagos && v.pagos.length ? v.pagos : [{ forma: v.forma, monto: v.total }];
    const base = partes.reduce((a, x) => a + x.monto, 0) || 1;
    partes.forEach(x => {
      const peso = x.monto / base;
      r.porForma[x.forma] = (r.porForma[x.forma] || 0) + neto * peso;
      r.propinaForma[x.forma] = (r.propinaForma[x.forma] || 0) + (v.propina || 0) * peso;
      const quien = PC.persona(v.usuario);
      if (x.forma === 'efectivo' && quien && quien.tipo === 'mesero') r.efMeseros[quien.id] = (r.efMeseros[quien.id] || 0) + x.monto;
    });
    if (v.propina) r.propinaPor[v.atendio || 'sin'] = (r.propinaPor[v.atendio || 'sin'] || 0) + v.propina;
    v.items.forEach(it => {
      r.costoVendido += it.costo != null ? it.costo : PC.costoItem(it);
      r.librasVendidas += PC.recetaItem(it).carnitas || 0;
      const k = it.pid;
      r.porProducto[k] = r.porProducto[k] || { nombre: it.nombre, cant: 0, total: 0 };
      r.porProducto[k].cant += it.cant;
      r.porProducto[k].total += it.precio * it.cant;
    });
  });
  compras.forEach(c => { r.comprasTotal += c.total; if (c.pagoDe === 'caja') r.comprasCaja += c.total; });
  gastos.forEach(g => { r.gastosTotal += g.monto; if (g.pagoDe === 'caja') r.gastosCaja += g.monto; });
  cazos.forEach(z => { r.librasCocidas += z.cocida || 0; });
  const s = PC.suc(suc);
  r.fondo = s ? s.fondo : 0;
  r.reparto = PC.db.repartos.find(x => x.suc === suc && x.fecha === fecha) || null;
  r.propinasEntregadas = r.reparto ? r.reparto.total : 0;
  r.sueldos = gastos.filter(g => g.pago).reduce((a, g) => a + g.monto, 0);
  r.envios = ventas.reduce((a, v) => a + v.items.filter(it => it.envio).reduce((b, it) => b + it.precio * it.cant, 0), 0);
  r.eventosPagos = (PC.db.eventos || []).filter(e => !suc || e.suc === suc).flatMap(e => e.pagos.filter(p => p.fecha === fecha).map(p => ({ ...p, ev: e })));
  r.eventosCobrado = r.eventosPagos.reduce((a, p) => a + p.monto, 0);
  r.eventosForma = { efectivo: 0, transferencia: 0, tarjeta: 0 };
  r.eventosPagos.forEach(p => { r.eventosForma[p.forma] = (r.eventosForma[p.forma] || 0) + p.monto; });
  r.efectivoEsperado = r.fondo + r.porForma.efectivo + r.propinaForma.efectivo + r.eventosForma.efectivo - r.comprasCaja - r.gastosCaja - r.propinasEntregadas;
  r.quedo = r.vendido + r.eventosCobrado - r.comprasTotal - r.gastosTotal;
  r.gananciaRecetas = r.vendido - r.costoVendido - r.gastosTotal;
  return r;
};

PC.semillaFijos = db => {
  PC.SUCURSALES.forEach(sc => (PC.FIJOS[sc.id] || []).forEach(([nombre, cat, monto, dia], k) => db.fijos.push({ id: 'f' + sc.id + k, suc: sc.id, nombre, cat, monto, dia })));
  const desde = PC.diasAtras(PC.DIAS_HISTORIA);
  const hoy = PC.hoy();
  const meses = [...new Set(Array.from({ length: PC.DIAS_HISTORIA + 1 }, (_, k) => PC.diasAtras(k).slice(0, 7)))];
  meses.forEach(mes => {
    db.fijos.forEach(fj => {
      const f = mes + '-' + PC.pad(fj.dia);
      if (f < desde || f > hoy) return;
      db.gastos.push({ id: PC.id('g'), suc: fj.suc, fecha: f, hora: '10:00', cat: fj.cat, desc: fj.nombre + ' del mes', monto: fj.monto, pagoDe: 'dueno', fijo: fj.id });
    });
    const f = mes + '-18';
    if (f < desde || f > hoy) return;
    const [a, m] = mes.split('-').map(Number);
    const ant = (m === 1 ? (a - 1) + '-12' : a + '-' + PC.pad(m - 1));
    PC.SUCURSALES.forEach(sc => {
      const monto = PC.r2(db.personal.filter(p => p.suc === sc.id && p.igss).reduce((t, p) => t + PC.sueldoMes(p) * (PC.LEY.igss + PC.LEY.patronal), 0));
      if (monto > 0) db.gastos.push({ id: PC.id('g'), suc: sc.id, fecha: f, hora: '11:00', cat: 'IGSS', desc: 'IGSS de ' + PC.nombreMes(ant), monto, pagoDe: 'dueno' });
    });
  });
};

PC.semilla = () => {
  let s = 20261210;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const elegir = arr => arr[Math.floor(rnd() * arr.length)];
  const db = {
    version: 8, creado: PC.hoy(), comandas: [], traslados: [], fijos: [],
    personal: JSON.parse(JSON.stringify(PC.PERSONAL)), asistencia: [], pagos: [], adelantos: [], repartos: [],
    insumos: JSON.parse(JSON.stringify(PC.INSUMOS)),
    productos: JSON.parse(JSON.stringify(PC.PRODUCTOS)),
    stock: {}, ventas: [], compras: [], gastos: [], cazos: [], cuentas: [], cierres: [],
    eventos: [], evItems: JSON.parse(JSON.stringify(PC.EV_ITEMS)), paquetes: JSON.parse(JSON.stringify(PC.PAQUETES)), foliosEv: {},
    folios: {}, ajustes: { ancho: 80, propinaSugerida: 10, propinas: { modo: 'iguales', pct: { mesero: 60, cocina: 30, caja: 10 } }, wifi: JSON.parse(JSON.stringify(PC.WIFI)) }, prefs: {}
  };
  const anterior = PC.db;
  PC.db = db;

  const pesos = [
    ['t1', 10], ['t2', 6], ['t3', 4], ['t4', 5], ['t5', 7], ['p1', 6], ['p2', 8], ['p3', 6], ['c1', 4], ['c2', 3], ['c3', 4], ['c4', 2],
    ['n1', 8], ['n2', 6], ['n3', 4], ['n4', 4], ['n5', 2], ['g1', 8], ['g2', 4], ['g3', 3], ['e1', 3], ['e2', 2], ['e3', 2]
  ];
  const sumaPesos = pesos.reduce((a, p) => a + p[1], 0);
  const sacar = () => { let r = rnd() * sumaPesos; for (const [id, w] of pesos) { r -= w; if (r <= 0) return id; } return 't1'; };

  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

  const dia = (suc, fecha, esHoy, factor) => {
    const base = { centro: 1, calzada: 0.8, terminal: 0.65 }[suc] * factor;
    const hora = (h, m) => PC.pad(h) + ':' + PC.pad(m);
    const siempre = db.insumos.filter(i => i.siempre > 0);
    siempre.forEach(i => {
      const cant = i.id === 'carne' ? Math.round(i.siempre * base) : Math.max(1, Math.round(i.siempre * Math.min(1, base) * (i.unidad === 'lote' ? 1 : 1) * 10) / 10);
      const crudo = i.costo * (0.96 + rnd() * 0.08);
      const costoU = i.costo >= 5 ? Math.round(crudo * 2) / 2 : Math.round(crudo * 20) / 20;
      const c = { id: PC.id('c'), suc, fecha, hora: hora(6, 10 + Math.floor(rnd() * 30)), insumo: i.id, cant, costoU, total: Math.round(cant * costoU * 100) / 100, pagoDe: 'caja' };
      db.compras.push(c);
      if (esHoy) PC.aplicarCompra(c);
    });
    if (rnd() < 0.35) {
      const i = PC.insumo('gaseosa');
      const c = { id: PC.id('c'), suc, fecha, hora: hora(10, 15), insumo: 'gaseosa', cant: 24, costoU: i.costo, total: 24 * i.costo, pagoDe: 'dueno', proveedor: 'Distribuidora' };
      db.compras.push(c); if (esHoy) PC.aplicarCompra(c);
    }
    const cruda = Math.round(40 * base);
    const z = { id: PC.id('z'), suc, fecha, hora: '07:00', cruda, manteca: Math.round(8 * base), especias: 1, gas: 0.3, estado: 'cocinando' };
    if (esHoy) PC.montarCazo(z);
    const rend = 0.56 + rnd() * 0.08;
    const cocida = Math.round(cruda * rend * 10) / 10;
    if (esHoy) PC.sacarCazo(z, cocida); else { z.cocida = cocida; z.estado = 'listo'; z.horaListo = '09:30'; z.costo = PC.costoCazo(z); z.costoLb = z.costo / cocida; }
    z.horaListo = '09:30';
    db.cazos.push(z);

    const g = [{ cat: 'Varios', desc: 'Bolsas y servilletas', monto: 25 }];
    if (rnd() < 0.3) g.push({ cat: 'Transporte', desc: 'Flete de la carne', monto: 30 });
    g.forEach((x, k) => db.gastos.push({ id: PC.id('g'), suc, fecha, hora: hora(7 + k, 20), ...x, pagoDe: 'caja' }));

    const personal = PC.personalDe(suc).filter(p => p.tipo !== 'cocina');
    const n = Math.round((40 + rnd() * 14) * base);
    let libras = 0;
    for (let k = 0; k < n; k++) {
      const min = 9 * 60 + Math.floor((k / n) * (12 * 60)) + Math.floor(rnd() * 15);
      if (esHoy && min > minAhora - 5) break;
      const items = [];
      const lineas = 1 + Math.floor(rnd() * 3);
      for (let l = 0; l < lineas; l++) {
        const p = PC.producto(sacar());
        if (p.receta.carnitas && libras + p.receta.carnitas * 2 > cocida - 1.5) continue;
        const cant = p.cat === 'tacos' && !/Orden/.test(p.nombre) ? 2 + Math.floor(rnd() * 3) : 1 + (rnd() < 0.2 ? 1 : 0);
        const ya = items.find(i => i.pid === p.id);
        if (ya) { ya.cant += cant; continue; }
        items.push({ pid: p.id, nombre: p.nombre, precio: p.precio, cant });
        libras += (p.receta.carnitas || 0) * cant;
      }
      if (!items.length) continue;
      items.forEach(it => it.costo = PC.costoItem(it));
      const subtotal = PC.totalItems(items);
      const forma = rnd() < 0.68 ? 'efectivo' : (rnd() < 0.7 ? 'transferencia' : 'tarjeta');
      const tipo = rnd() < 0.42 ? 'llevar' : 'mesa';
      const propina = tipo === 'mesa' && rnd() < 0.45 ? Math.round(subtotal * 0.1) : 0;
      db.folios[suc] = (db.folios[suc] || 0) + 1;
      const v = {
        id: PC.id('v'), folio: db.folios[suc], suc, fecha, hora: PC.pad(Math.floor(min / 60)) + ':' + PC.pad(min % 60),
        tipo, mesa: tipo === 'mesa' ? 1 + Math.floor(rnd() * PC.suc(suc).mesas) : null,
        nombre: tipo === 'llevar' ? elegir(['Don Carlos', 'Doña Lety', 'Mario', 'Sra. Pérez', 'Javier', 'Lucía', '']) : '',
        items, subtotal, descuento: 0, propina, total: subtotal + propina, forma,
        recibido: forma === 'efectivo' ? Math.ceil((subtotal + propina) / 50) * 50 : 0,
        atendio: personal.length ? elegir(personal).id : null, usuario: 'caja'
      };
      db.ventas.push(v);
      if (esHoy) PC.aplicarVenta(v);
    }
  };

  PC.SUCURSALES.forEach(sc => {
    db.stock[sc.id] = {};
    db.insumos.forEach(i => {
      const base = { carne: 4, manteca: 3, especias: 0, gas: 1.2, carnitas: 2.5, tortillas: 80, cebolla: 2, cilantro: 2, limon: 40, chile: 1.5, pan: 6, queso: 1, frijol: 0.6, fruta: 0.4, hielo: 1, gaseosa: 30, lata: 18, agua: 20, desechables: 3 }[i.id] || 0;
      db.stock[sc.id][i.id] = base;
    });
  });
  for (let d = PC.DIAS_HISTORIA; d >= 1; d--) {
    const f = PC.diasAtras(d);
    const dow = new Date(f + 'T12:00:00').getDay();
    const factor = dow === 0 ? 1.3 : dow === 6 ? 1.15 : dow === 1 ? 0.85 : 1;
    PC.SUCURSALES.forEach(sc => dia(sc.id, f, false, factor));
  }
  PC.SUCURSALES.forEach(sc => dia(sc.id, PC.hoy(), true, 1));
  PC.semillaPersonal(db, rnd);
  PC.semillaEventos(db);
  PC.semillaFijos(db);

  const ts = m => new Date(Date.now() - m * 60000).toISOString();
  const cuenta = (suc, mesa, items, min, atendio, pidio) => ({
    id: PC.id('k'), suc, tipo: 'mesa', mesa, nombre: '', tel: '', abierta: ts(min), atendio, pidioCuenta: !!pidio,
    items: items.map(([pid, cant, nota]) => { const p = PC.producto(pid); return { pid, nombre: p.nombre, precio: p.precio, cant, nota: nota || '', enviado: true }; })
  });
  db.cuentas.push(cuenta('centro', 2, [['t1', 4], ['t2', 2], ['n1', 2]], 18, 'p2'));
  db.cuentas.push(cuenta('centro', 5, [['p2', 1], ['e1', 2], ['g1', 3], ['c4', 1]], 41, 'p3', true));
  db.cuentas.push(cuenta('centro', 7, [['t5', 2], ['n5', 1]], 6, 'p2'));
  const enMin = m => PC.horaDe(new Date(Date.now() + m * 60000));
  const llevar = (items, min, datos) => { const c = cuenta('centro', null, items, min, 'p3'); Object.assign(c, { tipo: 'llevar', avisos: {} }, datos); db.cuentas.push(c); return c; };
  llevar([['p1', 1], ['n5', 1], ['e3', 1, 'Bien picante']], 12, { nombre: 'Don Carlos', tel: '55551234', estado: 'cocina', entrega: 'recoger', horaEntrega: enMin(15), avisos: { recibido: enMin(-11) } });
  llevar([['t5', 3], ['g1', 3]], 6, { nombre: 'Lucía', tel: '55553311', estado: 'cocina', entrega: 'recoger', horaEntrega: '' });
  llevar([['p2', 2], ['e1', 2], ['n1', 2]], 25, { nombre: 'Javier', tel: '55557788', estado: 'listo', entrega: 'recoger', horaEntrega: enMin(-3), avisos: { recibido: enMin(-24), listo: enMin(-4) } });
  const dom = llevar([['p1', 1], ['c1', 2], ['g1', 2]], 34, { nombre: 'Sra. Pérez', tel: '55559090', estado: 'camino', entrega: 'domicilio', horaEntrega: enMin(6), dir: 'Colonia La Trinidad, 4a. calle 3-20', ref: 'Portón negro, frente a la tienda', envio: 15, repartidor: 'externo', avisos: { recibido: enMin(-33), camino: enMin(-8) } });
  dom.items.push({ pid: 'envio', nombre: 'Envío a domicilio', precio: 15, cant: 1, nota: '', enviado: true, envio: true });
  db.cuentas.push(cuenta('calzada', 1, [['t1', 3], ['g1', 1]], 9, 'p5'));
  db.cuentas.push(cuenta('terminal', 3, [['c3', 2], ['n2', 2]], 22, 'p7'));
  PC.semillaComandas(db);
  PC.semillaTraslados(db);
  PC.semillaControl(db, rnd);

  PC.db = anterior;
  return db;
};
