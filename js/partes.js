PC.PARTES = [
  { id: 'maciza', nombre: 'Maciza', ini: 12, prom: null, usa: { t2: 0.09 } },
  { id: 'costilla', nombre: 'Costilla', ini: 8, prom: '16:20', usa: {} },
  { id: 'cuero', nombre: 'Cuerito', ini: 6, prom: '15:40', usa: { t3: 0.07, c4: 0.12 } },
  { id: 'buche', nombre: 'Buche', ini: 4, prom: '13:50', usa: {} },
  { id: 'lengua', nombre: 'Lengua', ini: 2.5, prom: '12:30', usa: {} },
  { id: 'trompa', nombre: 'Trompa', ini: 2, prom: '13:15', usa: {} },
  { id: 'oreja', nombre: 'Oreja', ini: 2, prom: '14:40', usa: {} }
];
PC.ABRE = '07:00';

PC.aMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
PC.deMin = m => PC.pad(Math.floor(m / 60)) + ':' + PC.pad(Math.round(m % 60));

PC.partesHist = suc => {
  PC.db.partesHist = PC.db.partesHist || {};
  if (!PC.db.partesHist[suc]) {
    const sem = [...suc].reduce((a, c) => a + c.charCodeAt(0), 0);
    PC.db.partesHist[suc] = Array.from({ length: 14 }, (_, d) => d + 1).map(d => ({
      fecha: PC.diasAtras(d),
      acabo: Object.fromEntries(PC.PARTES.filter(p => p.prom).map((p, k) => [p.id, PC.deMin(Math.min(19 * 60, PC.aMin(p.prom) + ((sem * 7 + d * 13 + k * 29) % 70) - 35))]))
    }));
  }
  return PC.db.partesHist[suc];
};

PC.promedioAcabo = (suc, id) => {
  const hs = PC.partesHist(suc).map(h => h.acabo[id]).filter(Boolean);
  if (!hs.length) return null;
  return { hora: PC.deMin(hs.reduce((a, h) => a + PC.aMin(h), 0) / hs.length), dias: hs.length };
};

PC.partesDe = suc => {
  PC.db.partes = PC.db.partes || {};
  let d = PC.db.partes[suc];
  if (!d || d.fecha !== PC.hoy()) {
    const ahora = PC.aMin(PC.ahora());
    d = PC.db.partes[suc] = { fecha: PC.hoy(), abrio: PC.ABRE, items: {} };
    PC.PARTES.forEach(p => {
      const pr = PC.promedioAcabo(suc, p.id);
      const fin = pr ? PC.aMin(pr.hora) + (p.id === 'lengua' ? 5 : 0) : 21 * 60;
      const ab = PC.aMin(PC.ABRE);
      const fr = Math.min(1, Math.max(0, (ahora - ab) / (fin - ab)));
      const acabo = pr && ahora >= fin ? PC.deMin(fin) : null;
      d.items[p.id] = { ini: p.ini, hay: acabo ? 0 : Math.round(p.ini * (1 - fr * 0.92) * 4) / 4, acabo };
    });
    PC.guardar();
  }
  return d;
};

PC.parteDeProducto = pid => PC.PARTES.find(p => p.usa[pid]);
PC.parteAcabada = (suc, pid) => {
  const p = PC.parteDeProducto(pid);
  return p && PC.partesDe(suc).items[p.id].acabo ? p : null;
};

PC.marcarParte = (suc, id, acabo) => {
  const it = PC.partesDe(suc).items[id];
  const p = PC.PARTES.find(x => x.id === id);
  if (acabo) { it.acabo = PC.ahora(); it.hay = 0; } else { it.acabo = null; if (!(it.hay > 0)) it.hay = Math.max(0.5, Math.round(p.ini / 4 * 4) / 4); }
  PC.guardar();
  return p;
};

PC.partesTira = suc => {
  const d = PC.partesDe(suc);
  const acab = PC.PARTES.filter(p => d.items[p.id].acabo);
  return `<div class="partes-tira" aria-label="Partes de hoy">
    <span class="pt-t">${PC.icono('olla')}Partes de hoy</span>
    <div class="pt-chips">${PC.PARTES.map(p => { const it = d.items[p.id]; const poco = !it.acabo && it.hay <= p.ini * 0.2; return `<button class="pt-chip ${it.acabo ? 'acabo' : poco ? 'poco' : ''}" data-parte="${p.id}" title="${it.acabo ? 'Se acabó a las ' + it.acabo + ' · tocar si volvió a haber' : 'Tocar para marcar que se acabó'}">${PC.icono(it.acabo ? 'x' : 'check')}<span>${PC.esc(p.nombre)}</span>${it.acabo ? `<small>${it.acabo}</small>` : poco ? '<small>poco</small>' : ''}</button>`; }).join('')}</div>
    ${acab.length ? '' : '<span class="pt-ayuda">Toque una parte cuando se acabe</span>'}
  </div>`;
};

PC.partesConectar = (cont, suc) => PC.$$('[data-parte]', cont).forEach(b => b.onclick = () => {
  const it = PC.partesDe(suc).items[b.dataset.parte];
  const p = PC.marcarParte(suc, b.dataset.parte, !it.acabo);
  PC.refrescar();
  if (it.acabo) PC.aviso('Se acabó ' + p.nombre.toLowerCase(), 'alerta', 'A las ' + it.acabo + (Object.keys(p.usa).length ? ' · caja ya no lo puede vender' : ' · caja ya lo ve al vender'));
  else PC.aviso('Volvió a haber ' + p.nombre.toLowerCase(), 'ok');
});

PC.partesTarjeta = suc => {
  const d = PC.partesDe(suc);
  const ab = PC.aMin(d.abrio);
  return `<div class="tarjeta partes-tarjeta" id="partes-hoy">
    <div class="tarjeta-cab"><h3>Partes de hoy</h3><button class="btn btn-sec btn-chico" id="partes-anotar" title="Anotar cuánto salió de cada parte">${PC.icono('bascula')}<span>Anotar lo que salió</span></button></div>
    <div class="tarjeta-cuerpo">
      <p class="nota-suave">Abrió a las ${d.abrio}. Toque «Se acabó» cuando ya no haya; la hora queda anotada y caja ya lo ve al vender.</p>
      <ul class="pt-lista">${PC.PARTES.map(p => {
        const it = d.items[p.id];
        const pr = PC.promedioAcabo(suc, p.id);
        const pct = it.ini ? Math.min(100, it.hay / it.ini * 100) : 0;
        const poco = !it.acabo && it.hay <= p.ini * 0.2;
        const dur = it.acabo ? PC.aMin(it.acabo) - ab : 0;
        return `<li class="pt-fila ${it.acabo ? 'acabo' : poco ? 'poco' : ''}">
          <span class="pt-nom"><b>${PC.esc(p.nombre)}</b><small>${it.acabo ? `Se acabó a las <b>${it.acabo}</b> · ${Math.floor(dur / 60)} h ${PC.pad(dur % 60)} desde abrir` : pr ? 'Suele acabarse a las ' + pr.hora : 'Casi nunca se acaba'}</small></span>
          <span class="pt-hay"><b>${it.acabo ? '0' : PC.num(it.hay)}</b><small>de ${PC.num(it.ini)} lb</small></span>
          <span class="ex-nivel pt-nivel" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Cuánto queda de ${PC.esc(p.nombre)}"><span class="ex-barra" style="width:${it.acabo ? 0 : pct}%"></span></span>
          <button class="btn btn-chico ${it.acabo ? 'btn-sec' : 'pt-acabo'}" data-parte="${p.id}" title="${it.acabo ? 'Volvió a haber ' + PC.esc(p.nombre.toLowerCase()) : 'Marcar que se acabó ' + PC.esc(p.nombre.toLowerCase())}">${PC.icono(it.acabo ? 'repetir' : 'x')}<span>${it.acabo ? 'Volvió a haber' : 'Se acabó'}</span></button>
        </li>`;
      }).join('')}</ul>
      <div class="pt-prom">
        <h4>A qué hora se acaban · últimos 14 días</h4>
        <div class="pt-prom-lista">${PC.PARTES.filter(p => p.prom).map(p => ({ p, pr: PC.promedioAcabo(suc, p.id) })).sort((a, b) => a.pr.hora < b.pr.hora ? -1 : 1).map(({ p, pr }) => { const dur = PC.aMin(pr.hora) - PC.aMin(PC.ABRE); return `<div><span>${PC.esc(p.nombre)}</span><i style="--w:${Math.min(100, dur / (12 * 60) * 100)}%"></i><b>${pr.hora}</b></div>`; }).join('')}</div>
      </div>
    </div>
  </div>`;
};

PC.partesAnotar = suc => {
  const d = PC.partesDe(suc);
  const { v } = PC.ventana({
    titulo: 'Anotar lo que salió de cada parte', ancho: 480,
    cuerpo: `<p class="texto-ventana">Libras de cada parte al abrir. Las ventas de tacos de maciza, cuerito y chicharrón las bajan solas.</p>
      <div class="cr-filas">${PC.PARTES.map(p => `<div class="cr-fila pt-anota"><span class="cr-nom"><b>${PC.esc(p.nombre)}</b><small>Hay ${PC.num(d.items[p.id].hay)} lb</small></span><label class="sf-campo"><span>Salió</span><span class="sf-caja con-uni"><input type="number" inputmode="decimal" min="0" step="0.25" data-pa="${p.id}" value="${d.items[p.id].ini}"><i>lb</i></span></label></div>`).join('')}</div>`,
    botones: [{ texto: 'Cancelar', clase: 'btn-sec' }, { texto: 'Guardar', icono: 'check', clase: 'btn-pri', accion: w => {
      PC.$$('[data-pa]', w).forEach(x => {
        const it = d.items[x.dataset.pa];
        const n = Math.max(0, parseFloat(x.value) || 0);
        const usado = it.ini - it.hay;
        it.ini = n; it.hay = Math.max(0, n - usado);
        if (it.hay > 0) it.acabo = null;
      });
      PC.guardar(); PC.refrescar(); PC.aviso('Partes anotadas');
    } }]
  });
  return v;
};

(() => {
  const venta = PC.aplicarVenta;
  PC.aplicarVenta = (v, signo) => {
    venta(v, signo);
    if ((signo || -1) > 0 || v.fecha && v.fecha !== PC.hoy() || !PC.db || !(PC.db.ventas || []).includes(v)) return;
    const d = PC.partesDe(v.suc);
    (v.items || []).forEach(it => {
      const p = PC.parteDeProducto(it.pid);
      if (!p) return;
      const x = d.items[p.id];
      if (x.acabo) return;
      x.hay = Math.max(0, Math.round((x.hay - p.usa[it.pid] * it.cant) * 100) / 100);
      if (x.hay <= 0) { x.acabo = PC.ahora(); PC.aviso('Se acabó ' + p.nombre.toLowerCase(), 'alerta', 'A las ' + x.acabo + ' · ya no se puede vender'); }
    });
  };
  const agregar = PC.agregar;
  PC.agregar = (p, extra) => {
    const c = PC.cuentaActiva && PC.cuentaActiva();
    const pa = c && PC.parteAcabada(c.suc || PC.sucActual(), p.id);
    if (pa) { PC.aviso('Ya no hay ' + pa.nombre.toLowerCase(), 'error', 'Se acabó a las ' + PC.partesDe(c.suc || PC.sucActual()).items[pa.id].acabo + ' · ofrezca otra cosa'); return; }
    return agregar(p, extra);
  };
  const pintar = PC.pintarProductos;
  PC.pintarProductos = (...a) => {
    pintar(...a);
    const suc = PC.sucActual();
    PC.$$('#productos [data-p]').forEach(b => {
      const pa = PC.parteAcabada(suc, b.dataset.p);
      b.classList.toggle('agotado', !!pa);
      if (pa && !PC.$('.agot', b)) b.insertAdjacentHTML('beforeend', `<span class="agot">Se acabó ${PC.partesDe(suc).items[pa.id].acabo}</span>`);
    });
    const zona = PC.$('#productos');
    const d = PC.partesDe(suc);
    const ac = PC.PARTES.filter(p => d.items[p.id].acabo);
    if (zona && ac.length) zona.insertAdjacentHTML('afterbegin', `<div class="agot-tira">${PC.icono('alerta')}<span><b>Ya no hay:</b> ${ac.map(p => PC.esc(p.nombre.toLowerCase()) + ' <small>desde ' + d.items[p.id].acabo + '</small>').join(' · ')}</span></div>`);
  };
  const sub = PC.subCazo;
  PC.subCazo = caja => {
    sub(caja);
    const suc = PC.sucActual();
    const pilas = PC.$$('.cazo-grid > .pila', caja);
    const dest = pilas[1] || pilas[0];
    if (!dest) return;
    dest.insertAdjacentHTML('afterbegin', PC.partesTarjeta(suc));
    PC.partesConectar(dest, suc);
    PC.$('#partes-anotar', dest).onclick = () => PC.partesAnotar(suc);
  };
})();
