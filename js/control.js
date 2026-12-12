(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const est = { on: false, ritmo: 1, vista: 'todo', tema: 'oscuro', tele: false };
  const ICO = {
    play: '<path d="M7 4v16l13-8z"/>',
    pausa: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
    todo: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    caja: '<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V5h10v6"/><path d="M10 8h4"/>',
    mesero: '<path d="M3 9h18"/><path d="M5 9v10M19 9v10"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
    cocina: '<path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 8V6"/><path d="M10 6h4"/>',
    dueno: '<path d="M3 20h18"/><path d="M6 16V9M11 16V5M16 16v-5"/>',
    mesa: '<path d="M12 5v14M5 12h14"/>',
    bolsa: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    dinero: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    repetir: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'
  };
  const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
  const codigo = (new URLSearchParams(location.search).get('s') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  const aviso = t => { const a = $('#ct-aviso'); a.textContent = t; a.classList.remove('ver'); void a.offsetWidth; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), 1600); };
  const mandar = (m, texto) => { Enlace.enviar(m); if (navigator.vibrate) navigator.vibrate(12); if (texto) aviso(texto); };
  const estado = (ok, texto) => { const e = $('#ct-estado'); e.classList.toggle('ok', ok); $('span', e).textContent = texto; };

  const pintar = () => {
    $('#ct').innerHTML = `
      <section class="ct-bloque">
        <button class="ct-pico ${est.on ? 'on' : ''}" id="ct-pico">${ico(est.on ? 'pausa' : 'play')}<span><b>${est.on ? 'Pausar la hora pico' : 'Encender la hora pico'}</b><small>${est.on ? 'El restaurante está trabajando solo' : 'Pedidos, cocina y cobros solos'}</small></span></button>
        <div class="ct-seg" role="group" aria-label="Ritmo">${[[0.6, 'Tranquilo'], [1, 'Normal'], [1.8, 'A tope']].map(([v, n]) => `<button class="${est.ritmo === v ? 'activo' : ''}" data-ritmo="${v}">${n}</button>`).join('')}</div>
      </section>
      <section class="ct-bloque">
        <h2>Qué se ve en la tele</h2>
        <div class="ct-vistas">${[['todo', 'Todo'], ['caja', 'Caja'], ['mesero', 'Mesero'], ['cocina', 'Cocina'], ['dueno', 'Administrador']].map(([v, n]) => `<button class="${est.vista === v ? 'activo' : ''}" data-vista="${v}">${ico(v)}<span>${n}</span></button>`).join('')}</div>
      </section>
      <section class="ct-bloque">
        <h2>Que pase ahora</h2>
        <div class="ct-acc">
          <button data-forzar="mesa">${ico('mesa')}<span>Mesa nueva</span></button>
          <button data-forzar="llevar">${ico('bolsa')}<span>Para llevar</span></button>
          <button data-forzar="llama">${ico('campana')}<span>Llaman al mesero</span></button>
          <button data-forzar="cuenta">${ico('dinero')}<span>Piden la cuenta</span></button>
        </div>
      </section>
      <section class="ct-bloque">
        <h2>Teléfono del administrador</h2>
        <div class="ct-acc">
          <button data-dueno="hoy">${ico('dueno')}<span>Ganancia de hoy</span></button>
          <button data-dueno="mes">${ico('dueno')}<span>Ganancia del mes</span></button>
          <button data-dueno="sucs">${ico('caja')}<span>Las 3 sucursales</span></button>
          <button data-dueno="revisar">${ico('campana')}<span>Lo que revisar</span></button>
        </div>
      </section>
      <section class="ct-bloque ct-mas">
        <button data-tema="${est.tema === 'oscuro' ? 'claro' : 'oscuro'}">${ico(est.tema === 'oscuro' ? 'sol' : 'luna')}<span>${est.tema === 'oscuro' ? 'Tele en claro' : 'Tele en oscuro'}</span></button>
        <button id="ct-reiniciar">${ico('repetir')}<span>Reiniciar la demo</span></button>
      </section>`;
    $('#ct-pico').onclick = () => { est.on = !est.on; mandar({ c: 'pico', on: est.on }, est.on ? 'Hora pico encendida' : 'Hora pico en pausa'); pintar(); };
    $$('[data-ritmo]').forEach(b => b.onclick = () => { est.ritmo = Number(b.dataset.ritmo); mandar({ c: 'ritmo', v: est.ritmo }, 'Ritmo: ' + b.textContent); pintar(); });
    $$('[data-vista]').forEach(b => b.onclick = () => { est.vista = b.dataset.vista; mandar({ c: 'vista', v: est.vista }); pintar(); });
    $$('[data-forzar]').forEach(b => b.onclick = () => mandar({ c: 'forzar', v: b.dataset.forzar }, b.textContent.trim()));
    const DUENO = {
      hoy: { hash: '#/sucursales', gan: 'dia', bajar: '.gan-barra' },
      mes: { hash: '#/sucursales', gan: 'mes', bajar: '.gan-barra' },
      sucs: { hash: '#/sucursales', gan: 'dia', bajar: '.suc-grid' },
      revisar: { hash: '#/revisar' }
    };
    $$('[data-dueno]').forEach(b => b.onclick = () => mandar({ c: 'dueno', ...DUENO[b.dataset.dueno] }, b.textContent.trim()));
    $('[data-tema]').onclick = e => { est.tema = e.currentTarget.dataset.tema; document.documentElement.dataset.tema = est.tema; mandar({ c: 'tema', v: est.tema }); pintar(); };
    $('#ct-reiniciar').onclick = () => {
      const b = $('#ct-reiniciar');
      if (!b.classList.contains('confirmar')) { b.classList.add('confirmar'); $('span', b).textContent = 'Toque otra vez para reiniciar'; setTimeout(() => { if (b.isConnected) { b.classList.remove('confirmar'); $('span', b).textContent = 'Reiniciar la demo'; } }, 3000); return; }
      est.on = false; mandar({ c: 'reiniciar' }, 'Demo reiniciada'); pintar();
    };
  };

  const pedirCodigo = () => {
    $('#ct').innerHTML = `<section class="ct-bloque ct-codigo"><h2>Código de la tele</h2><p>Está abajo a la derecha, junto al QR.</p><form id="ct-form"><label for="ct-cod" class="oculto-lector">Código</label><input id="ct-cod" maxlength="6" autocomplete="off" autocapitalize="characters" inputmode="text" placeholder="ABC123"><button type="submit">Conectar</button></form></section>`;
    $('#ct-form').onsubmit = e => { e.preventDefault(); const v = $('#ct-cod').value.trim().toUpperCase(); if (v.length === 6) location.search = '?s=' + v; else aviso('Son 6 letras o números'); };
  };

  if (!codigo) { estado(false, 'Sin conectar'); pedirCodigo(); return; }
  Enlace.conectar(codigo, 'control', m => {
    if (m.c === 'estado') { Object.assign(est, { on: m.on, ritmo: m.ritmo, vista: m.vista, tema: m.tema, tele: true }); document.documentElement.dataset.tema = est.tema; estado(true, 'Conectado a la tele · ' + codigo); pintar(); }
  }, ok => { if (!est.tele) estado(ok, ok ? 'Listo · código ' + codigo : 'Sin internet, reintentando…'); });
  pintar();
  setTimeout(() => mandar({ c: 'hola' }), 700);
})();
