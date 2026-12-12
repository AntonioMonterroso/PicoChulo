PC.fechaNum = f => f.split('-').reverse().join('/');

PC.xlsx = (nombre, hojas) => {
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const hojaXml = h => {
    const filas = h.filas.map((f, r) => `<row r="${r + 1}">${f.map((c, k) => {
      const o = c && typeof c === 'object' ? c : { v: c };
      if (o.v == null || o.v === '') return '';
      const ref = col(k) + (r + 1);
      const s = o.s ? ` s="${o.s}"` : '';
      return typeof o.v === 'number' ? `<c r="${ref}"${s}><v>${o.v}</v></c>` : `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${esc(o.v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    const anchos = (h.anchos || []).map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${h.fijar ? `<pane ySplit="${h.fijar}" topLeftCell="A${h.fijar + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews>${anchos ? `<cols>${anchos}</cols>` : ''}<sheetData>${filas}</sheetData></worksheet>`;
  };
  const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Q&quot; #,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5A3419"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="2" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const archivos = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map((h, k) => `<sheet name="${esc(h.nombre.slice(0, 31))}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', estilos],
    ...hojas.map((h, k) => ['xl/worksheets/sheet' + (k + 1) + '.xml', hojaXml(h)])
  ];
  const enc = new TextEncoder();
  const tabla = PC._crc || (PC._crc = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = tabla[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const partes = [], central = [];
  let off = 0;
  archivos.forEach(([n, t]) => {
    const nb = enc.encode(n), db = enc.encode(t), c = crc(db);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, c, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nb, db);
    const d = new DataView(new ArrayBuffer(46));
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint16(10, 0, true); d.setUint16(12, 0, true); d.setUint16(14, 0x21, true);
    d.setUint32(16, c, true); d.setUint32(20, db.length, true); d.setUint32(24, db.length, true); d.setUint16(28, nb.length, true); d.setUint32(42, off, true);
    central.push(new Uint8Array(d.buffer), nb);
    off += 30 + nb.length + db.length;
  });
  const tam = central.reduce((a, x) => a + x.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true); fin.setUint32(12, tam, true); fin.setUint32(16, off, true);
  const blob = new Blob([...partes, ...central, new Uint8Array(fin.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre + '.xlsx';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

PC.PERIODOS_REP = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7', 'Últimos 7 días'], ['mes', 'Este mes'], ['mesant', 'Mes pasado'], ['elegir', 'Elegir fechas']];

PC.rangoRep = (k, desde, hasta) => {
  const hoy = PC.hoy();
  if (k === 'hoy') return [hoy, hoy];
  if (k === 'ayer') { const a = PC.sumarDias(hoy, -1); return [a, a]; }
  if (k === '7') return [PC.sumarDias(hoy, -6), hoy];
  if (k === 'mes') return [hoy.slice(0, 8) + '01', hoy];
  if (k === 'mesant') { const d = new Date(hoy.slice(0, 8) + '01T12:00:00'); d.setDate(0); const f = PC.fechaDe(d); return [f.slice(0, 8) + '01', f]; }
  return desde <= hasta ? [desde, hasta] : [hasta, desde];
};

PC.datosRep = ({ desde, hasta, que, sucs }) => {
  const en = x => x.fecha >= desde && x.fecha <= hasta && sucs.includes(x.suc);
  const filas = [];
  if (que !== 'gastos') PC.db.compras.filter(en).forEach(c => { const i = PC.insumo(c.insumo) || { nombre: c.insumo, unidad: '' }; filas.push({ fecha: c.fecha, hora: c.hora, suc: c.suc, tipo: 'Insumo', concepto: i.nombre, grupo: i.nombre, cant: PC.num(c.cant) + ' ' + (i.unidad === 'unidad' ? 'u.' : i.unidad), precio: c.costoU, total: c.total, caja: c.pagoDe === 'caja', pago: PC.pagoTxt(c.pagoDe) }); });
  if (que !== 'insumos') PC.db.gastos.filter(en).forEach(g => filas.push({ fecha: g.fecha, hora: g.hora, suc: g.suc, tipo: 'Gasto', concepto: g.desc || g.cat, grupo: g.cat, cant: '', precio: null, total: g.monto, caja: g.pagoDe === 'caja', pago: PC.pagoTxt(g.pagoDe) }));
  filas.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const sum = f => filas.filter(f).reduce((a, x) => a + x.total, 0);
  const grupos = {};
  filas.forEach(x => { const k = x.tipo + '|' + x.grupo; grupos[k] = grupos[k] || { tipo: x.tipo, nombre: x.grupo, n: 0, total: 0 }; grupos[k].n++; grupos[k].total += x.total; });
  return { filas, insumos: sum(x => x.tipo === 'Insumo'), gastos: sum(x => x.tipo === 'Gasto'), total: sum(() => true), caja: sum(x => x.caja), grupos: Object.values(grupos).sort((a, b) => b.total - a.total) };
};

PC.tituloRep = o => (o.desde === o.hasta ? PC.fechaLarga(o.desde) : PC.fechaNum(o.desde) + ' al ' + PC.fechaNum(o.hasta));
PC.sucsTxt = sucs => sucs.length === PC.SUCURSALES.length ? 'Las tres sucursales' : sucs.map(s => PC.suc(s).corto).join(', ');
PC.QUE_REP = { todo: 'Compras y gastos', insumos: 'Compras de insumos', gastos: 'Otros gastos' };

PC.excelRep = o => {
  const d = PC.datosRep(o);
  const m = v => ({ v: Math.round(v * 100) / 100, s: 2 });
  const tit = (t) => ({ v: t, s: 1 });
  const res = [
    [{ v: 'Carnitas El Pico Chulo · ' + PC.QUE_REP[o.que], s: 4 }],
    ['Período', PC.tituloRep(o)],
    ['Sucursal', PC.sucsTxt(o.sucs)],
    ['Hecho el', PC.fechaNum(PC.hoy()) + ' ' + PC.ahora()],
    [],
    [tit('Resumen'), tit('Monto')],
    ...(o.que !== 'gastos' ? [['Compras de insumos', m(d.insumos)]] : []),
    ...(o.que !== 'insumos' ? [['Otros gastos', m(d.gastos)]] : []),
    [{ v: 'Total', s: 4 }, { v: Math.round(d.total * 100) / 100, s: 3 }],
    ['Salió de la caja', m(d.caja)],
    ['Lo pagó el administrador', m(d.total - d.caja)],
    [],
    [tit('Tipo'), tit('Concepto'), tit('Veces'), tit('Total')],
    ...d.grupos.map(g => [g.tipo, g.nombre, g.n, m(g.total)])
  ];
  const det = [
    ['Fecha', 'Hora', 'Sucursal', 'Tipo', 'Concepto', 'Cantidad', 'Precio', 'Total', 'Pagó'].map(tit),
    ...d.filas.map(x => [PC.fechaNum(x.fecha), x.hora, PC.suc(x.suc).corto, x.tipo, x.concepto, x.cant, x.precio != null ? m(x.precio) : '', m(x.total), x.pago]),
    ['', '', '', '', '', '', { v: 'Total', s: 4 }, { v: Math.round(d.total * 100) / 100, s: 3 }]
  ];
  PC.xlsx(PC.nombreRep(o), [{ nombre: 'Resumen', filas: res, anchos: [26, 30, 10, 16] }, { nombre: 'Detalle', filas: det, anchos: [12, 8, 14, 10, 32, 12, 13, 14, 22], fijar: 1 }]);
  return d;
};

PC.nombreRep = o => (o.que === 'insumos' ? 'Compras' : o.que === 'gastos' ? 'Gastos' : 'Compras y gastos') + ' ' + (o.sucs.length === 1 ? PC.suc(o.sucs[0]).corto : 'Pico Chulo') + ' ' + (o.desde === o.hasta ? o.desde : o.desde + ' al ' + o.hasta);

PC.pdfRep = o => {
  const d = PC.datosRep(o);
  let st = PC.$('#estilo-papel');
  if (!st) { st = document.createElement('style'); st.id = 'estilo-papel'; document.head.appendChild(st); }
  st.textContent = '@page { size: letter; margin: 14mm 12mm; }';
  const variasSucs = o.sucs.length > 1;
  const caja = PC.$('#impresion');
  caja.innerHTML = `<div class="hoja-rep">
    <header class="hr-cab"><img src="img/logo-320.png" alt=""><div><h1>${PC.esc(PC.QUE_REP[o.que])}</h1><p>Carnitas El Pico Chulo · ${PC.esc(PC.sucsTxt(o.sucs))}</p><p>${PC.esc(PC.tituloRep(o))}</p></div><small>Hecho el ${PC.fechaNum(PC.hoy())} ${PC.ahora()}</small></header>
    <section class="hr-cifras">
      ${o.que !== 'gastos' ? `<div><small>Compras de insumos</small><b>${PC.q(d.insumos)}</b></div>` : ''}
      ${o.que !== 'insumos' ? `<div><small>Otros gastos</small><b>${PC.q(d.gastos)}</b></div>` : ''}
      <div class="hr-total"><small>Total</small><b>${PC.q(d.total)}</b></div>
      <div><small>Salió de la caja</small><b>${PC.q(d.caja)}</b></div>
    </section>
    <h2>Por concepto</h2>
    <table class="hr-tabla"><thead><tr><th>Tipo</th><th>Concepto</th><th class="der">Veces</th><th class="der">Total</th></tr></thead>
      <tbody>${d.grupos.map(g => `<tr><td>${g.tipo}</td><td>${PC.esc(g.nombre)}</td><td class="der">${g.n}</td><td class="der">${PC.q(g.total)}</td></tr>`).join('')}</tbody></table>
    <h2>Detalle</h2>
    <table class="hr-tabla"><thead><tr><th>Fecha</th><th>Hora</th>${variasSucs ? '<th>Sucursal</th>' : ''}<th>Concepto</th><th class="der">Cantidad</th><th class="der">Precio</th><th class="der">Total</th><th>Pagó</th></tr></thead>
      <tbody>${d.filas.map(x => `<tr><td>${PC.fechaNum(x.fecha)}</td><td>${x.hora}</td>${variasSucs ? `<td>${PC.esc(PC.suc(x.suc).corto)}</td>` : ''}<td>${PC.esc(x.concepto)}${x.tipo === 'Gasto' ? ' <i>gasto</i>' : ''}</td><td class="der">${PC.esc(x.cant)}</td><td class="der">${x.precio != null ? PC.q(x.precio) : ''}</td><td class="der">${PC.q(x.total)}</td><td>${PC.esc(x.pago)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="${variasSucs ? 6 : 5}">Total</td><td class="der">${PC.q(d.total)}</td><td></td></tr></tfoot></table>
  </div>`;
  const t = document.title;
  document.title = PC.nombreRep(o);
  setTimeout(() => { window.print(); setTimeout(() => { document.title = t; }, 500); }, 120);
  return d;
};

PC.reporteCompras = (inicial) => {
  const hoy = PC.hoy();
  const st = { per: 'hoy', desde: PC.sumarDias(hoy, -6), hasta: hoy, que: 'todo', todas: false, ...(inicial || {}) };
  const suc = PC.sucActual();
  const { v } = PC.ventana({
    titulo: 'Reporte de compras y gastos', ancho: 620, clase: 'ventana-llevar ventana-reporte',
    cuerpo: `<section class="ll-sec"><h3 class="ll-t"><span class="vp-n">1</span>¿De qué fechas?</h3>
        <div class="chips">${PC.PERIODOS_REP.map(([k, n]) => `<button class="chip ${st.per === k ? 'activo' : ''}" data-rp-per="${k}" title="${n}">${k === 'elegir' ? PC.icono('calendario') : ''}<span>${n}</span></button>`).join('')}</div>
        <div class="fila-campos rp-fechas ${st.per === 'elegir' ? '' : 'oculto'}" id="rp-fechas">
          <label class="campo"><span>Desde</span><input class="entrada" type="date" id="rp-desde" value="${st.desde}" max="${hoy}"></label>
          <label class="campo"><span>Hasta</span><input class="entrada" type="date" id="rp-hasta" value="${st.hasta}" max="${hoy}"></label>
        </div></section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">2</span>¿Qué lleva?</h3>
        ${PC.segPago('que', st.que, [['todo', 'Todo', 'lista'], ['insumos', 'Insumos', 'compras'], ['gastos', 'Otros gastos', 'dinero']])}</section>
      <section class="ll-sec"><h3 class="ll-t"><span class="vp-n">3</span>¿De qué sucursal?</h3>
        ${PC.segPago('suc', st.todas ? 'todas' : 'esta', [['esta', PC.suc(suc).corto, 'sucursal'], ['todas', 'Las tres', 'sucursal']])}</section>
      <div class="rp-vista" id="rp-vista"></div>`,
    botones: [
      { texto: 'Cerrar', clase: 'btn-sec' },
      { texto: 'PDF', icono: 'impresora', clase: 'btn-sec rp-btn', accion: () => { const d = PC.pdfRep(opc()); if (!d.filas.length) { PC.aviso('No hay nada en esas fechas', 'alerta'); } return false; } },
      { texto: 'Excel', icono: 'descargar', clase: 'btn-pri rp-btn', accion: () => { const o = opc(); if (!PC.datosRep(o).filas.length) { PC.aviso('No hay nada en esas fechas', 'alerta'); return false; } PC.excelRep(o); PC.aviso('Excel descargado', 'ok', PC.nombreRep(o) + '.xlsx'); return false; } }
    ]
  });
  const opc = () => {
    const [desde, hasta] = PC.rangoRep(st.per, st.desde, st.hasta);
    return { desde, hasta, que: st.que, sucs: st.todas ? PC.SUCURSALES.map(s => s.id) : [suc] };
  };
  const vista = () => {
    const o = opc();
    const d = PC.datosRep(o);
    PC.$('#rp-vista', v).innerHTML = `<div class="rp-cab"><b>${PC.esc(PC.tituloRep(o))}</b><span>${PC.esc(PC.sucsTxt(o.sucs))} · ${d.filas.length} ${d.filas.length === 1 ? 'movimiento' : 'movimientos'}</span></div>
      <div class="rp-cifras">
        ${o.que !== 'gastos' ? `<div><small>Insumos</small><b>${PC.q(d.insumos)}</b></div>` : ''}
        ${o.que !== 'insumos' ? `<div><small>Otros gastos</small><b>${PC.q(d.gastos)}</b></div>` : ''}
        <div class="rp-tot"><small>Total</small><b>${PC.q(d.total)}</b></div>
        <div><small>De la caja</small><b>${PC.q(d.caja)}</b></div>
      </div>
      ${d.grupos.length ? `<ul class="rp-top">${d.grupos.slice(0, 5).map(g => `<li><span>${PC.esc(g.nombre)}<small>${g.tipo === 'Gasto' ? 'gasto · ' : ''}${g.n} ${g.n === 1 ? 'vez' : 'veces'}</small></span><b>${PC.q(g.total)}</b></li>`).join('')}${d.grupos.length > 5 ? `<li class="rp-mas">y ${d.grupos.length - 5} más en el reporte</li>` : ''}</ul>` : '<p class="cp-vacio">No hay compras ni gastos en esas fechas</p>'}`;
  };
  PC.$$('[data-rp-per]', v).forEach(b => b.onclick = () => { st.per = b.dataset.rpPer; PC.$$('[data-rp-per]', v).forEach(x => x.classList.toggle('activo', x === b)); PC.$('#rp-fechas', v).classList.toggle('oculto', st.per !== 'elegir'); vista(); });
  PC.$('#rp-desde', v).onchange = e => { st.desde = e.target.value || hoy; vista(); };
  PC.$('#rp-hasta', v).onchange = e => { st.hasta = e.target.value || hoy; vista(); };
  PC.$$('[data-seg]', v).forEach(g => PC.$$('[data-segv]', g).forEach(b => b.onclick = () => {
    if (g.dataset.seg === 'que') st.que = b.dataset.segv; else st.todas = b.dataset.segv === 'todas';
    PC.$$('[data-segv]', g).forEach(x => x.classList.toggle('activo', x === b)); vista();
  }));
  vista();
};
