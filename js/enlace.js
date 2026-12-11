window.Enlace = (() => {
  const vistos = new Set();
  let bc = null, es = null, codigo = '', yo = '', alRecibir = () => {};
  const topic = () => 'picochulo-presenta-' + codigo;
  const recibir = m => {
    if (!m || m.de === yo || !m.id || vistos.has(m.id)) return;
    vistos.add(m.id);
    alRecibir(m);
  };
  const conectar = (cod, quien, cb, alEstado) => {
    codigo = cod; yo = quien; alRecibir = cb;
    try { bc = new BroadcastChannel(topic()); bc.onmessage = e => recibir(e.data); } catch (e) {}
    const abrir = () => {
      es = new EventSource('https://ntfy.sh/' + topic() + '/sse');
      es.onopen = () => alEstado && alEstado(true);
      es.onerror = () => alEstado && alEstado(false);
      es.onmessage = e => { try { const d = JSON.parse(e.data); if (d.event === 'message' || d.message) recibir(JSON.parse(d.message)); } catch (x) {} };
    };
    try { abrir(); } catch (e) { alEstado && alEstado(false); }
  };
  const enviar = m => {
    const msg = { ...m, de: yo, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) };
    vistos.add(msg.id);
    try { bc && bc.postMessage(msg); } catch (e) {}
    fetch('https://ntfy.sh/' + topic(), { method: 'POST', body: JSON.stringify(msg) }).catch(() => {});
  };
  const nuevoCodigo = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(6)); return Array.from(r, x => a[x % a.length]).join(''); };
  return { conectar, enviar, nuevoCodigo };
})();
