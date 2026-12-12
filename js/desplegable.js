(() => {
  let abierto = null;

  const opciones = sel => {
    const out = [];
    Array.from(sel.children).forEach(n => {
      if (n.tagName === 'OPTGROUP') {
        out.push({ grupo: n.label });
        Array.from(n.children).forEach(o => out.push({ o }));
      } else if (n.tagName === 'OPTION') out.push({ o: n });
    });
    return out;
  };

  const sinAcentos = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const pintarBoton = (sel, btn) => {
    const o = sel.options[sel.selectedIndex];
    btn.querySelector('.dd-valor').textContent = o ? o.textContent : '';
    btn.disabled = sel.disabled;
  };

  const cerrar = (devolver) => {
    if (!abierto) return;
    const { panel, btn, quitar } = abierto;
    abierto = null;
    quitar();
    btn.setAttribute('aria-expanded', 'false');
    btn.classList.remove('abierto');
    panel.classList.add('sale');
    setTimeout(() => panel.remove(), 140);
    if (devolver) btn.focus();
  };

  const abrir = (sel, btn) => {
    if (abierto) { const era = abierto.btn; cerrar(); if (era === btn) return; }
    const lista = opciones(sel);
    const nOps = lista.filter(x => x.o).length;
    const conBuscador = nOps > 6;
    const panel = document.createElement('div');
    panel.className = 'dd-panel';
    panel.setAttribute('role', 'dialog');
    panel.innerHTML = `${conBuscador ? `<label class="dd-buscar">${PC.icono('buscar')}<input type="search" placeholder="Buscar…" aria-label="Buscar en la lista" autocomplete="off"></label>` : ''}<div class="dd-lista" role="listbox"></div><p class="dd-nada" hidden>No hay nada con eso</p>`;
    document.body.appendChild(panel);
    const caja = panel.querySelector('.dd-lista');
    const input = panel.querySelector('input');
    let activo = -1;
    let visibles = [];

    const elegir = o => {
      if (o.disabled) return;
      const cambio = sel.value !== o.value;
      sel.value = o.value;
      pintarBoton(sel, btn);
      cerrar(true);
      if (cambio) sel.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const marcar = k => {
      activo = k;
      visibles.forEach((el, i) => el.classList.toggle('activo', i === k));
      if (visibles[k]) visibles[k].scrollIntoView({ block: 'nearest' });
    };

    const pintar = () => {
      const q = input ? sinAcentos(input.value.trim()) : '';
      let html = '';
      let grupo = null;
      let pend = null;
      lista.forEach((x, i) => {
        if (x.grupo !== undefined) { pend = x.grupo; return; }
        if (q && !sinAcentos(x.o.textContent).includes(q)) return;
        if (pend !== null && pend !== grupo) { html += `<div class="dd-grupo">${PC.esc(pend)}</div>`; grupo = pend; }
        const sel_ = x.o.selected;
        html += `<button type="button" class="dd-op ${sel_ ? 'elegida' : ''}" role="option" aria-selected="${sel_}" data-i="${i}" ${x.o.disabled ? 'disabled' : ''}><span>${PC.esc(x.o.textContent)}</span>${sel_ ? PC.icono('check') : ''}</button>`;
      });
      caja.innerHTML = html;
      visibles = Array.from(caja.querySelectorAll('.dd-op:not([disabled])'));
      panel.querySelector('.dd-nada').hidden = !!visibles.length;
      visibles.forEach(el => el.onclick = () => elegir(lista[el.dataset.i].o));
      const ya = visibles.findIndex(el => el.classList.contains('elegida'));
      marcar(q ? 0 : ya);
    };

    const ubicar = () => {
      const r = btn.getBoundingClientRect();
      const ancho = Math.max(r.width, 240);
      const izq = Math.min(Math.max(8, r.left), window.innerWidth - ancho - 8);
      panel.style.width = ancho + 'px';
      panel.style.left = izq + 'px';
      const abajo = window.innerHeight - r.bottom - 12;
      const arriba = r.top - 12;
      const alto = Math.min(380, Math.max(abajo, arriba));
      panel.style.maxHeight = alto + 'px';
      if (abajo >= 260 || abajo >= arriba) { panel.style.top = (r.bottom + 6) + 'px'; panel.style.bottom = 'auto'; panel.classList.remove('arriba'); }
      else { panel.style.bottom = (window.innerHeight - r.top + 6) + 'px'; panel.style.top = 'auto'; panel.classList.add('arriba'); }
    };

    const tecla = e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cerrar(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(visibles.length - 1, activo + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(0, activo - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (visibles[activo]) visibles[activo].click(); }
      else if (e.key === 'Tab') cerrar();
    };
    const fuera = e => { if (!panel.contains(e.target) && !btn.contains(e.target)) cerrar(); };
    const mover = e => { if (!panel.contains(e.target)) ubicar(); };
    panel.addEventListener('keydown', tecla);
    document.addEventListener('mousedown', fuera, true);
    document.addEventListener('touchstart', fuera, true);
    window.addEventListener('scroll', mover, true);
    window.addEventListener('resize', ubicar);
    const quitar = () => {
      document.removeEventListener('mousedown', fuera, true);
      document.removeEventListener('touchstart', fuera, true);
      window.removeEventListener('scroll', mover, true);
      window.removeEventListener('resize', ubicar);
    };
    abierto = { panel, btn, quitar };
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('abierto');
    const fondo = btn.closest('.ventana-fondo');
    panel.style.zIndex = fondo ? Number(fondo.style.zIndex || 60) + 1 : 90;
    if (input) input.oninput = pintar;
    pintar();
    ubicar();
    if (input && window.matchMedia('(pointer: fine)').matches) input.focus();
    else (visibles[activo] || visibles[0] || panel).focus();
  };

  const mejorar = sel => {
    if (sel.dataset.dd || sel.multiple) return;
    sel.dataset.dd = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd-boton ' + sel.className;
    if (sel.getAttribute('style')) btn.setAttribute('style', sel.getAttribute('style'));
    if (sel.title) btn.title = sel.title;
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span class="dd-valor"></span>${PC.icono('abajo', 'dd-flecha')}`;
    sel.classList.add('dd-oculto');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel.after(btn);
    pintarBoton(sel, btn);
    sel.addEventListener('change', () => pintarBoton(sel, btn));
    btn.addEventListener('click', e => { e.preventDefault(); abrir(sel, btn); });
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir(sel, btn); } });
    new MutationObserver(() => pintarBoton(sel, btn)).observe(sel, { childList: true, subtree: true, attributes: true });
    const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(sel, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); pintarBoton(sel, btn); } });
  };

  const revisar = raiz => {
    if (raiz.matches && raiz.matches('select.entrada')) mejorar(raiz);
    if (raiz.querySelectorAll) raiz.querySelectorAll('select.entrada').forEach(mejorar);
  };

  PC.desplegables = revisar;
  const iniciar = () => {
    revisar(document.body);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) revisar(n); }))).observe(document.body, { childList: true, subtree: true });
  };
  window.addEventListener('hashchange', () => cerrar());
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();

(() => {
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const iso = (a, m, d) => a + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const hoyIso = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };
  let abierto = null;

  const cerrar = devolver => {
    if (!abierto) return;
    const { panel, ancla, quitar } = abierto;
    abierto = null;
    quitar();
    ancla.setAttribute('aria-expanded', 'false');
    ancla.classList.remove('abierto');
    panel.classList.add('sale');
    setTimeout(() => panel.remove(), 140);
    if (devolver) ancla.focus();
  };

  PC.calendario = ({ ancla, valor, modo = 'dia', min, max, semana, alElegir }) => {
    if (abierto) { const era = abierto.ancla; cerrar(); if (era === ancla) return; }
    const hoy = hoyIso();
    const base = valor || hoy;
    let anio = Number(base.slice(0, 4));
    let mes = Number(base.slice(5, 7)) - 1;
    let vista = modo === 'mes' ? 'meses' : 'dias';
    const fuera = f => (min && f < min) || (max && f > max);
    const mesFuera = (a, m) => (min && iso(a, m, 31) < min) || (max && iso(a, m, 1) > max);
    const lunes = f => { const d = new Date(f + 'T12:00'); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };
    const semSel = semana && valor ? lunes(valor) : null;

    const panel = document.createElement('div');
    panel.className = 'pk-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', modo === 'mes' ? 'Elegir el mes' : 'Elegir la fecha');
    document.body.appendChild(panel);

    const pintar = () => {
      let cuerpo = '';
      let titulo = '';
      let antOk = true;
      let sigOk = true;
      if (vista === 'dias') {
        titulo = `${MESES[mes]} ${anio}`;
        const primero = (new Date(anio, mes, 1).getDay() + 6) % 7;
        const total = new Date(anio, mes + 1, 0).getDate();
        let celdas = '';
        for (let k = 0; k < primero; k++) celdas += '<span></span>';
        for (let d = 1; d <= total; d++) {
          const f = iso(anio, mes, d);
          const cls = [f === hoy ? 'hoy' : '', f === valor && !semana ? 'elegido' : '', semSel && lunes(f) === semSel ? 'en-semana' : ''].join(' ');
          celdas += `<button type="button" class="pk-dia ${cls}" data-f="${f}" ${fuera(f) ? 'disabled' : ''} aria-label="${d} de ${MESES[mes]} de ${anio}">${d}</button>`;
        }
        cuerpo = `<div class="pk-sem">${DIAS.map(x => `<span>${x}</span>`).join('')}</div><div class="pk-dias">${celdas}</div>`;
        antOk = !mesFuera(mes === 0 ? anio - 1 : anio, mes === 0 ? 11 : mes - 1);
        sigOk = !mesFuera(mes === 11 ? anio + 1 : anio, mes === 11 ? 0 : mes + 1);
      } else {
        titulo = String(anio);
        const sel = valor ? valor.slice(0, 7) : '';
        cuerpo = `<div class="pk-meses">${MESES.map((n, m) => `<button type="button" class="pk-mes ${iso(anio, m, 1).slice(0, 7) === sel ? 'elegido' : ''} ${iso(anio, m, 1).slice(0, 7) === hoy.slice(0, 7) ? 'hoy' : ''}" data-m="${m}" ${mesFuera(anio, m) ? 'disabled' : ''}>${n.slice(0, 3)}</button>`).join('')}</div>`;
        antOk = !mesFuera(anio - 1, 11);
        sigOk = !mesFuera(anio + 1, 0);
      }
      panel.innerHTML = `<div class="pk-cab">
          <button type="button" class="pk-flecha" data-paso="-1" ${antOk ? '' : 'disabled'} aria-label="Anterior">${PC.icono('atras')}</button>
          <button type="button" class="pk-titulo" ${modo === 'mes' && vista === 'meses' ? 'disabled' : ''} title="${vista === 'dias' ? 'Elegir otro mes' : 'Volver a los días'}">${titulo}${modo === 'dia' ? PC.icono('abajo') : ''}</button>
          <button type="button" class="pk-flecha" data-paso="1" ${sigOk ? '' : 'disabled'} aria-label="Siguiente">${PC.icono('flecha')}</button>
        </div>
        ${cuerpo}
        <div class="pk-pie"><button type="button" class="pk-hoy" ${fuera(hoy) ? 'disabled' : ''}>${modo === 'mes' ? 'Este mes' : semana ? 'Esta semana' : 'Hoy'}</button></div>`;
      PC.$$('[data-paso]', panel).forEach(b => b.onclick = () => {
        const p = Number(b.dataset.paso);
        if (vista === 'dias') { mes += p; if (mes < 0) { mes = 11; anio--; } if (mes > 11) { mes = 0; anio++; } }
        else anio += p;
        pintar();
      });
      PC.$('.pk-titulo', panel).onclick = () => { if (modo === 'mes') return; vista = vista === 'dias' ? 'meses' : 'dias'; pintar(); };
      PC.$$('[data-f]', panel).forEach(b => b.onclick = () => { cerrar(true); alElegir(b.dataset.f); });
      PC.$$('[data-m]', panel).forEach(b => b.onclick = () => {
        mes = Number(b.dataset.m);
        if (modo === 'mes') { cerrar(true); alElegir(iso(anio, mes, 1)); }
        else { vista = 'dias'; pintar(); }
      });
      PC.$('.pk-hoy', panel).onclick = () => { cerrar(true); alElegir(modo === 'mes' ? hoy.slice(0, 8) + '01' : hoy); };
      const foco = PC.$('.elegido, .en-semana, .hoy', panel) || PC.$('button:not([disabled])', panel);
      if (foco && panel.contains(document.activeElement) === false) foco.focus({ preventScroll: true });
    };

    const ubicar = () => {
      const r = ancla.getBoundingClientRect();
      const ancho = Math.min(320, window.innerWidth - 16);
      panel.style.width = ancho + 'px';
      panel.style.left = Math.min(Math.max(8, r.left + r.width / 2 - ancho / 2), window.innerWidth - ancho - 8) + 'px';
      const abajo = window.innerHeight - r.bottom - 12;
      if (abajo >= (modo === 'mes' ? 300 : 400) || abajo >= r.top) { panel.style.top = (r.bottom + 8) + 'px'; panel.style.bottom = 'auto'; panel.classList.remove('arriba'); }
      else { panel.style.bottom = (window.innerHeight - r.top + 8) + 'px'; panel.style.top = 'auto'; panel.classList.add('arriba'); }
    };

    const tecla = e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cerrar(true); return; }
      const t = document.activeElement;
      if (!t || !t.dataset || !t.dataset.f) return;
      const mover = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!mover) return;
      e.preventDefault();
      const d = new Date(t.dataset.f + 'T12:00');
      d.setDate(d.getDate() + mover);
      const f = iso(d.getFullYear(), d.getMonth(), d.getDate());
      if (fuera(f)) return;
      if (d.getMonth() !== mes || d.getFullYear() !== anio) { mes = d.getMonth(); anio = d.getFullYear(); pintar(); }
      const b = PC.$(`[data-f="${f}"]`, panel);
      if (b) b.focus();
    };
    const afuera = e => { if (!panel.contains(e.target) && !ancla.contains(e.target)) cerrar(); };
    const mov = e => { if (!panel.contains(e.target)) ubicar(); };
    panel.addEventListener('keydown', tecla);
    document.addEventListener('mousedown', afuera, true);
    document.addEventListener('touchstart', afuera, true);
    window.addEventListener('scroll', mov, true);
    window.addEventListener('resize', ubicar);
    const quitar = () => {
      document.removeEventListener('mousedown', afuera, true);
      document.removeEventListener('touchstart', afuera, true);
      window.removeEventListener('scroll', mov, true);
      window.removeEventListener('resize', ubicar);
    };
    abierto = { panel, ancla, quitar };
    ancla.setAttribute('aria-expanded', 'true');
    ancla.classList.add('abierto');
    const fondo = ancla.closest('.ventana-fondo');
    panel.style.zIndex = fondo ? Number(fondo.style.zIndex || 60) + 1 : 90;
    const r0 = ancla.getBoundingClientRect();
    const alto = modo === 'mes' ? 300 : 400;
    if (window.innerHeight - r0.bottom < alto && r0.top < alto) window.scrollBy({ top: r0.bottom - (window.innerHeight - alto - 12), behavior: 'instant' });
    pintar();
    ubicar();
  };

  PC.fechaCorta = f => { if (!f) return 'Elegir fecha'; const d = new Date(f + 'T12:00'); return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };

  const mejorarFecha = inp => {
    if (inp.dataset.cal) return;
    inp.dataset.cal = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd-boton pk-boton ' + inp.className;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `${PC.icono('calendario', 'dd-flecha')}<span class="dd-valor"></span>`;
    const pintarB = () => { btn.querySelector('.dd-valor').textContent = PC.fechaCorta(inp.value); };
    inp.classList.add('dd-oculto');
    inp.tabIndex = -1;
    inp.after(btn);
    pintarB();
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(inp, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); pintarB(); } });
    btn.addEventListener('click', e => {
      e.preventDefault();
      PC.calendario({ ancla: btn, valor: inp.value, min: inp.min || null, max: inp.max || null, alElegir: f => {
        inp.value = f;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      } });
    });
  };
  const revisar = raiz => {
    if (raiz.matches && raiz.matches('input[type="date"].entrada')) mejorarFecha(raiz);
    if (raiz.querySelectorAll) raiz.querySelectorAll('input[type="date"].entrada').forEach(mejorarFecha);
  };
  const iniciar = () => {
    revisar(document.body);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) revisar(n); }))).observe(document.body, { childList: true, subtree: true });
  };
  window.addEventListener('hashchange', () => cerrar());
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
