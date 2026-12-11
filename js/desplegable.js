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
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
