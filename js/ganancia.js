PC.nombreMes = ym => { const [a, m] = ym.split('-').map(Number); return PC.MESES[m - 1] + ' ' + a; };
PC.FACTOR_MES = { diario: 26, semanal: 52 / 12, quincenal: 2, mensual: 1 };
PC.sueldoMes = p => PC.r2(p.salario * (PC.FACTOR_MES[p.pago] || 1));
PC.diasDelMes = f => new Date(Number(f.slice(0, 4)), Number(f.slice(5, 7)), 0).getDate();
PC.NO_REALES = ['Sueldos', 'Adelantos y préstamos', 'IGSS'];

PC.personalDia = (suc, f) => {
  const dm = PC.diasDelMes(f);
  return PC.db.personal.filter(p => p.suc === suc && p.ingreso <= f && !(p.activo === false && p.baja && p.baja < f)).reduce((t, p) => {
    const ley = (p.igss ? PC.LEY.patronal : 0) + 1 / 6;
    if (p.pago === 'diario') {
      const vino = PC.db.asistencia.some(a => a.persona === p.id && a.fecha === f);
      return t + (vino ? p.salario * (1 + ley) : 0) + PC.LEY.bonificacion / dm;
    }
    return t + (PC.sueldoMes(p) * (1 + ley) + PC.LEY.bonificacion) / dm;
  }, 0);
};

PC.fijosDe = suc => (PC.db.fijos || []).filter(x => x.suc === suc);
PC.fijosDia = (suc, f) => PC.fijosDe(suc).reduce((t, x) => t + x.monto, 0) / PC.diasDelMes(f);

PC.primerDia = () => PC.db.ventas.reduce((m, v) => v.fecha < m ? v.fecha : m, PC.hoy());

PC.ganancia = (suc, desde, hasta) => {
  const sucs = suc ? [suc] : PC.SUCURSALES.map(s => s.id);
  const hoy = PC.hoy();
  const t = { vendido: 0, eventos: 0, compras: 0, gastos: 0, personal: 0, fijos: 0, sueldosPagados: 0, fijosPagados: 0, tickets: 0, libras: 0, real: 0, dinero: 0, dias: [] };
  if (desde > hoy) return t;
  t.sinDatos = hasta < PC.primerDia();
  for (let f = desde; f <= hasta && f <= hoy; f = PC.sumarDias(f, 1)) {
    const d = { f, real: 0, dinero: 0, vendido: 0 };
    sucs.forEach(s => {
      const r = PC.resumenDia(s, f);
      const cats = new Set(PC.fijosDe(s).map(x => x.cat));
      let op = 0, sp = 0, fp = 0;
      r.gastos.forEach(g => {
        if (g.cat === 'Sueldos' || g.cat === 'Adelantos y préstamos') sp += g.monto;
        else if (g.fijo || g.cat === 'IGSS' || cats.has(g.cat)) fp += g.monto;
        else op += g.monto;
      });
      const entra = r.vendido + r.eventosCobrado;
      const pers = PC.personalDia(s, f);
      const fij = PC.fijosDia(s, f);
      t.vendido += r.vendido; t.eventos += r.eventosCobrado; t.compras += r.comprasTotal; t.gastos += op;
      t.personal += pers; t.fijos += fij; t.sueldosPagados += sp; t.fijosPagados += fp;
      t.tickets += r.tickets; t.libras += r.librasVendidas;
      d.vendido += entra;
      d.real += entra - r.comprasTotal - op - pers - fij;
      d.dinero += entra - r.comprasTotal - op - sp - fp;
    });
    t.real += d.real; t.dinero += d.dinero;
    t.dias.push(d);
  }
  ['vendido', 'eventos', 'compras', 'gastos', 'personal', 'fijos', 'sueldosPagados', 'fijosPagados', 'real', 'dinero'].forEach(k => { t[k] = PC.r2(t[k]); });
  return t;
};

PC.lunesDe = f => PC.sumarDias(f, -((PC.dow(f) + 6) % 7));
PC.finMes = f => f.slice(0, 8) + PC.pad(PC.diasDelMes(f));
PC.difDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

PC.periodoGan = (tipo, ref) => {
  const hoy = PC.hoy();
  const min = (a, b) => a < b ? a : b;
  if (tipo === 'semana') {
    const desde = PC.lunesDe(ref);
    const fin = PC.sumarDias(desde, 6);
    const hasta = min(fin, hoy);
    const parcial = hasta < fin;
    const ad = PC.sumarDias(desde, -7);
    return { desde, hasta, titulo: desde <= hoy && fin >= hoy ? 'Esta semana' : 'Semana del ' + PC.diaCorto(desde), sub: PC.diaCorto(desde) + ' al ' + PC.diaCorto(fin),
      ant: { desde: ad, hasta: PC.sumarDias(ad, PC.difDias(desde, hasta)), nombre: parcial ? 'la semana pasada, mismos días' : 'la semana anterior' }, sig: PC.sumarDias(desde, 7) };
  }
  if (tipo === 'mes') {
    const desde = ref.slice(0, 8) + '01';
    const fin = PC.finMes(ref);
    const hasta = min(fin, hoy);
    const parcial = hasta < fin;
    const ad = PC.sumarDias(desde, -1).slice(0, 8) + '01';
    const ah = min(PC.sumarDias(ad, PC.difDias(desde, hasta)), PC.finMes(ad));
    const nom = PC.MESES[Number(ad.slice(5, 7)) - 1];
    const m = PC.MESES[Number(desde.slice(5, 7)) - 1];
    return { desde, hasta, titulo: desde.slice(0, 7) === hoy.slice(0, 7) ? 'Este mes' : m.charAt(0).toUpperCase() + m.slice(1) + ' ' + desde.slice(0, 4), sub: parcial ? '1 al ' + Number(hasta.slice(8)) + ' de ' + m : 'Todo ' + m,
      ant: { desde: ad, hasta: ah, nombre: parcial ? nom + ' (1 al ' + Number(ah.slice(8)) + ')' : nom }, sig: PC.sumarDias(fin, 1) };
  }
  const rel = PC.diaRelativo(ref);
  return { desde: ref, hasta: ref, titulo: rel ? rel.charAt(0).toUpperCase() + rel.slice(1) : PC.fechaCorta(ref), sub: PC.fechaLarga(ref),
    ant: { desde: PC.sumarDias(ref, -1), hasta: PC.sumarDias(ref, -1), nombre: ref === hoy ? 'ayer' : 'el día anterior' }, sig: PC.sumarDias(ref, 1) };
};
