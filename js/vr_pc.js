/* =====================================================================
   MODO VR · lado de la computadora
   ---------------------------------------------------------------------
   La computadora lee las manos con su cámara (como siempre) y se las manda
   al celular del visor por servidor_vr.py:
     - giro, acercamiento, desarmado y nombres (cada 50 ms)
     - pellizco izquierdo = "confirmar" (el visor elige lo que está mirando)
   y refleja en su pantalla lo que hace el visor (sección abierta, parte
   elegida, lo que mira), para que el público lo vea en el proyector.
   ===================================================================== */
const VRpc = (() => {
  let activo = false, info = null, visorActivo = false, nEventos = 0, pendientes = [], espejando = false;
  let ultimoVisor = "", tEnvio = null, tLeer = null, ultimoPC = "", ultimoLatido = 0;
  const servidor = () => location.protocol.startsWith("http");

  async function cargarInfo() {
    if (!servidor()) return null;
    try { const r = await fetch("/vr/info", { cache: "no-store" }); if (r.ok) return (info = await r.json()); } catch (e) {}
    return null;
  }
  let ignorarHasta = 0; // tras navegar desde la PC, se espera a que el visor se actualice (evita ir y volver)
  function evento(ev) { if (!activo) return; pendientes.push(ev); if (ev.tipo === "ir" || ev.tipo === "seleccionar") ignorarHasta = performance.now() + 900; }

  async function enviar() {
    if (!activo || !insp) return;
    const datos = { yaw: +insp.yaw.toFixed(4), pitch: +insp.pitch.toFixed(4), zoom: +insp.zoom.toFixed(3), desarme: +insp.desarme.toFixed(3), etiquetas: !!insp.etiquetas };
    const txt = JSON.stringify(datos);
    if (txt === ultimoPC && !pendientes.length && performance.now() - ultimoLatido < 700) return; // sin cambios: solo un latido cada 0.7 s
    ultimoPC = txt; ultimoLatido = performance.now();
    const ev = pendientes; pendientes = [];
    try { await fetch("/vr/pc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...datos, eventos: ev }) }); } catch (e) {}
  }
  let leyendo = false;
  async function leer() {
    if (!activo || leyendo) return; leyendo = true;
    try {
      const r = await fetch(`/vr/estado?desde=${nEventos}`, { cache: "no-store" }); const d = await r.json();
      nEventos = d.n || nEventos;
      visorActivo = !!d.visor_activo && d.visor && d.visor.dentro !== false;
      pintar();
      if (visorActivo && insp && performance.now() > ignorarHasta) reflejar(d.visor);
    } catch (e) {}
    leyendo = false;
  }
  // Reflejar en la pantalla de la computadora lo que hace el visor
  function reflejar(v) {
    const clave = JSON.stringify([v.modo, v.seccion, v.seleccion]);
    if (clave !== ultimoVisor) {
      ultimoVisor = clave; espejando = true;
      try {
        const local = insp.modo === "bus" ? "bus" : insp.modo === "seccion" ? insp.seccion : insp.desdeBus ? "motor" : null;
        const remoto = v.modo === "bus" ? "bus" : v.seccion;
        if (remoto && remoto !== local) {
          if (remoto === "bus") volverAlBus(); else abrirSeccion(remoto); // abrirSeccion ya hace vibrar el guante
        }
        if (v.seleccion && v.seleccion !== insp.seleccion && insp.modo !== "bus") { seleccionarParte(v.seleccion); }
      } finally { espejando = false; }
    }
    if (insp.modo !== "motor" || true) { const h = v.mira || null; if (h !== insp.hover) actualizarHover(h); }
  }

  function pintar() {
    const p = document.getElementById("v3d-vr"); if (!p) return;
    const est = p.querySelector("[data-vr-estado]");
    if (est) { est.classList.toggle("ok", visorActivo); est.textContent = visorActivo ? "Visor conectado: tus manos lo controlan" : "Esperando al visor…"; }
  }
  function panel() {
    if (!servidor()) return `<div class="vr-panel" id="v3d-vr"><h4>Modo VR (visor de celular)</h4>
      <p class="muted">Ahora abriste el archivo directo, sin el servidor. Para usar el visor:</p>
      <ol><li>Cierra esta pestaña.</li><li>En la carpeta <b>diagnos</b> da <b>doble clic en INICIAR_VR.bat</b> (Windows) o <b>INICIAR_VR.command</b> (Mac). Se abre una ventana negra: <b>déjala abierta</b>.</li>
      <li>Se abrirá solo <code>http://localhost:8000</code>. Si Windows pregunta por el firewall, pulsa <b>Permitir</b> (para que el celular se conecte).</li></ol></div>`;
    const ips = (info && info.ips) || [];
    return `<div class="vr-panel" id="v3d-vr"><h4>Modo VR (visor de celular)</h4>
      <ol>
        <li>Celular y computadora en la <b>misma red Wi-Fi</b>.</li>
        <li>En el celular abre: ${ips.length ? ips.map(ip => `<b class="vr-url">https://${ip}:${info.https}/vr.html</b>`).join(" o ") : "<b>https://IP-DE-ESTA-PC:8443/vr.html</b> (la IP sale en la ventana de servidor_vr.py)"}</li>
        <li>Si avisa del certificado: <i>Configuración avanzada → Continuar</i>. Pulsa <b>Entrar al visor</b>.</li>
        <li>Activa la <b>cámara</b> aquí: derecha pellizca y mueve para girar (acerca o aleja la mano de la cámara para hacer zoom), abierta separa, puño arma; <b>izquierda pellizca</b> para elegir lo que mira el visor.</li>
      </ol>
      ${ips.length ? `<div class="vr-qr">${QR.svg(`https://${ips[0]}:${info.https}/vr.html`, 3)}<small class="muted">Escanéalo con la cámara del celular</small></div>` : ""}
      <div class="vr-estado" data-vr-estado>Esperando al visor…</div>
      <div class="botones-mini"><button data-accion="vr-recentrar">Recentrar visor</button><button data-accion="vr-apagar">Apagar modo VR</button></div>
      <small class="muted">Con el visor conectado, la voz suena en el celular.</small></div>`;
  }
  async function encender() {
    activo = true; ultimoVisor = ""; await cargarInfo();
    const cont = document.getElementById("v3d-vr-cont"); if (cont) cont.innerHTML = panel();
    Voz.silenciar(true);
    clearInterval(tEnvio); clearInterval(tLeer);
    tEnvio = setInterval(enviar, 50); tLeer = setInterval(leer, 120);
    pintar();
  }
  function apagar() {
    activo = false; visorActivo = false; clearInterval(tEnvio); clearInterval(tLeer); Voz.silenciar(false);
    const cont = document.getElementById("v3d-vr-cont"); if (cont) cont.innerHTML = "";
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-accion^='vr-']"); if (!b) return;
    const a = b.dataset.accion;
    if (a === "vr-alternar") activo ? apagar() : encender();
    if (a === "vr-apagar") apagar();
    if (a === "vr-recentrar") evento({ tipo: "recentrar" });
  });
  return { activo: () => activo, visorActivo: () => activo && visorActivo, espejando: () => espejando, evento, encender, apagar, panel };
})();
