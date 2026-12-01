/* =====================================================================
   VOZ: lee en voz alta la ficha de la parte seleccionada
   ---------------------------------------------------------------------
   - Deepgram Aura-2 por WebSocket (wss://api.deepgram.com/v1/speak).
     Su API REST no permite llamadas desde el navegador (CORS), el
     WebSocket sí: la llave va en el subprotocolo ["token", llave].
   - El audio llega en trozos PCM de 16 bits a 24 kHz y se reproduce con
     Web Audio a medida que llega (empieza a sonar antes de terminar).
   - Si no hay llave, no hay internet o Deepgram falla, se usa la voz del
     propio navegador (speechSynthesis) para que la demostración no se caiga.
   - El texto sale de las fichas de la app (contenido basado en los
     manuales), no de un modelo que invente información.
   ===================================================================== */
const Voz = (() => {
  const CLAVE = "diagnos_voz_v1";
  const pref = (() => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } })();
  const conf = () => ({ activa: pref.activa !== false, voz: pref.voz || (typeof CONFIG_VOZ !== "undefined" && CONFIG_VOZ.voz) || "aura-2-javier-es",
    llave: pref.llave || (typeof CONFIG_VOZ !== "undefined" && CONFIG_VOZ.apiKey) || "", velocidad: (typeof CONFIG_VOZ !== "undefined" && CONFIG_VOZ.velocidad) || 1 });
  const guardarPref = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (e) {} };
  const SR = 24000;
  let ctx = null, ws = null, fuentes = [], siguiente = 0, turno = 0, estado = "listo", deepgramFalla = 0, silencio = false;
  const avisar = () => document.querySelectorAll("[data-voz-estado]").forEach(e => {
    e.textContent = estado === "hablando" ? "Hablando…" : estado === "cargando" ? "Preparando voz…" : estado === "navegador" ? "Hablando (voz del navegador)…" : "";
    e.classList.toggle("activo", estado !== "listo");
  });
  const fijar = s => { estado = s; avisar(); };

  // El audio del navegador solo se puede iniciar después de un clic: se desbloquea con el primero
  function audio() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  document.addEventListener("pointerdown", () => audio(), { capture: true });

  function callar() {
    turno++;
    if (ws) { try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(); } catch (e) {} ws = null; }
    fuentes.forEach(s => { try { s.stop(); } catch (e) {} }); fuentes = [];
    if (window.speechSynthesis) speechSynthesis.cancel();
    fijar("listo");
  }

  function reproducirPCM(buf, sobrante) {
    let bytes = new Uint8Array(buf);
    if (sobrante.b) { const u = new Uint8Array(sobrante.b.length + bytes.length); u.set(sobrante.b); u.set(bytes, sobrante.b.length); bytes = u; sobrante.b = null; }
    if (bytes.length % 2) { sobrante.b = bytes.slice(bytes.length - 1); bytes = bytes.slice(0, bytes.length - 1); }
    if (!bytes.length) return;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = bytes.length / 2;
    const ab = ctx.createBuffer(1, n, SR), ch = ab.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
    const src = ctx.createBufferSource(); src.buffer = ab; src.connect(ctx.destination);
    const t0 = Math.max(ctx.currentTime + 0.06, siguiente); src.start(t0); siguiente = t0 + ab.duration;
    fuentes.push(src);
    src.onended = () => { fuentes = fuentes.filter(f => f !== src); if (!fuentes.length && estado === "hablando" && ctx.currentTime >= siguiente - 0.05) fijar("listo"); };
  }

  function porNavegador(texto) {
    if (!window.speechSynthesis) { fijar("listo"); return; }
    const u = new SpeechSynthesisUtterance(texto); u.lang = "es-MX"; u.rate = 1;
    const v = speechSynthesis.getVoices().find(x => /es[-_]MX/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^es/i.test(x.lang));
    if (v) u.voice = v;
    u.onend = u.onerror = () => fijar("listo");
    fijar("navegador"); speechSynthesis.speak(u);
  }

  function decir(texto) {
    const c = conf(); if (!c.activa || !texto || silencio) return;
    callar();
    const mio = ++turno;
    if (!c.llave || !audio() || deepgramFalla >= 2) return porNavegador(texto);
    fijar("cargando");
    let recibido = false;
    const plan_b = setTimeout(() => { if (mio === turno && !recibido) { deepgramFalla++; callar(); turno = mio; porNavegador(texto); } }, 5000);
    try {
      const url = `wss://api.deepgram.com/v1/speak?model=${encodeURIComponent(c.voz)}&encoding=linear16&sample_rate=${SR}&speed=${c.velocidad}`;
      const sock = ws = new WebSocket(url, ["token", c.llave]); sock.binaryType = "arraybuffer";
      const sobrante = { b: null };
      sock.onopen = () => { if (mio !== turno) return; sock.send(JSON.stringify({ type: "Speak", text: texto.slice(0, 1900) })); sock.send(JSON.stringify({ type: "Flush" })); };
      sock.onmessage = ev => {
        if (mio !== turno) return;
        if (typeof ev.data === "string") {
          let m = {}; try { m = JSON.parse(ev.data); } catch (e) {}
          if (m.type === "Flushed") { try { sock.send(JSON.stringify({ type: "Close" })); } catch (e) {} }
          if (m.type === "Error" || m.type === "Warning") console.warn("Deepgram:", m);
          return;
        }
        if (!recibido) { recibido = true; deepgramFalla = 0; clearTimeout(plan_b); siguiente = 0; fijar("hablando"); }
        reproducirPCM(ev.data, sobrante);
      };
      sock.onerror = () => { if (mio === turno && !recibido) { clearTimeout(plan_b); deepgramFalla++; console.warn("No se pudo usar la voz de Deepgram; se usa la del navegador."); ws = null; porNavegador(texto); } };
      sock.onclose = () => { if (mio === turno && ws === sock) ws = null; };
    } catch (e) { clearTimeout(plan_b); porNavegador(texto); }
  }

  /* ---------- Controles en pantalla ---------- */
  function controles() {
    const c = conf();
    return `<div class="voz-ctl">
      <label class="check"><input type="checkbox" data-voz="activa" ${c.activa ? "checked" : ""}> Voz: leer en voz alta</label>
      <div class="voz-fila">
        <select data-voz="voz" aria-label="Voz">${[["aura-2-javier-es", "Javier (México)"], ["aura-2-estrella-es", "Estrella (México)"], ["aura-2-luciano-es", "Luciano (México)"], ["aura-2-olivia-es", "Olivia (México)"]]
          .map(([v, n]) => `<option value="${v}" ${v === c.voz ? "selected" : ""}>${n}</option>`).join("")}</select>
        <button class="sutil" data-voz="callar">Detener</button>
        <button class="sutil" data-voz="llave">Cambiar llave</button>
      </div>
      <small class="voz-estado" data-voz-estado></small>
    </div>`;
  }
  document.addEventListener("change", e => {
    const el = e.target.closest("[data-voz]"); if (!el) return;
    if (el.dataset.voz === "activa") { pref.activa = el.checked; if (!el.checked) callar(); }
    if (el.dataset.voz === "voz") { pref.voz = el.value; deepgramFalla = 0; }
    guardarPref();
  });
  document.addEventListener("click", e => {
    const el = e.target.closest("button[data-voz]"); if (!el) return;
    if (el.dataset.voz === "callar") callar();
    if (el.dataset.voz === "llave") {
      const v = prompt("Llave (API key) de Deepgram para la voz. Se guarda solo en este navegador. Déjala vacía para usar la de js/config.js.", pref.llave || "");
      if (v !== null) { pref.llave = v.trim() || undefined; deepgramFalla = 0; guardarPref(); }
    }
    if (el.dataset.voz === "repetir") decir(el.dataset.texto || "");
  });

  // silenciar: cuando el visor VR está conectado, la voz suena en el celular y no en la computadora
  const silenciar = v => { silencio = !!v; if (v) callar(); };
  return { decir, callar, controles, silenciar, estado: () => estado, activa: () => conf().activa, llave: () => conf().llave };
})();
