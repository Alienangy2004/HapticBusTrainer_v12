/* =====================================================================
   VISOR VR (celular dentro de un visor tipo Cardboard, 3DOF por giroscopio)
   ---------------------------------------------------------------------
   - Imagen estéreo lado a lado (un ojo por mitad), dibujada con BusGL.
   - La cabeza mira alrededor (giroscopio del celular). El modelo flota al frente.
   - La mira (punto del centro) señala la sección o el componente.
   - Las manos se leen con la cámara de la COMPUTADORA (como en la versión normal):
       derecha: pellizcar y mover = girar; abierta quieta = separar; puño quieto = armar
       izquierda: pellizco = elegir lo que se mira; pellizco mirando al vacío = volver
     La computadora manda eso por servidor_vr.py; este visor lo consulta cada 60 ms.
   - Sin computadora: sostener la mirada 2 s, o tocar la pantalla, para elegir.
   No usa WebXR a propósito: el modo estéreo propio funciona igual en Android y
   en iPhone dentro de cualquier visor de celular, sin depender del soporte WebXR.
   ===================================================================== */
const VR_VISOR = true;
let insp = { modo: "bus", seccion: null, yaw: -0.75, pitch: 0.2, zoom: 1, desarme: 0, objetivo: null, etiquetas: true, seleccion: null, hover: null };
const factorDesarme = () => Math.max(0, Math.min(1, insp.desarme || 0));

const VR = (() => {
  const cvGL = document.getElementById("vr-gl"), cvHud = document.getElementById("vr-hud");
  let dentro = false, raf = null, mira = null, miraDesde = 0, bloqueoMira = null, ultimaMira = 0;
  let pcActivo = false, nEventos = 0, ultimoEnvio = "", destino = { yaw: insp.yaw, pitch: insp.pitch, desarme: 0, zoom: 1 };
  const MS_MIRADA = 2000;

  /* ---------------- Orientación de la cabeza (giroscopio) ---------------- */
  let q = null, yaw0 = 0, conGiro = false, arrastre = { yaw: 0, pitch: 0 };
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qMat = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
  function quatDispositivo(alpha, beta, gamma, orient) { // como DeviceOrientationControls de three.js
    const d = Math.PI / 180, x = beta * d, y = alpha * d, z = -gamma * d;
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    let r = [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3]; // Euler YXZ
    r = qMul(r, [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);                     // la cámara mira por la parte de atrás del celular
    const o = -orient * d / 2; r = qMul(r, [0, 0, Math.sin(o), Math.cos(o)]); // orientación de la pantalla
    return r;
  }
  window.addEventListener("deviceorientation", e => {
    if (e.alpha == null) return;
    conGiro = true;
    const orient = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    q = quatDispositivo(e.alpha, e.beta, e.gamma, orient);
  });
  function matrizCabeza() { // cámara -> mundo, ya recentrada
    let M;
    if (q) M = qMat(q);
    else { const cy = Math.cos(arrastre.yaw), sy = Math.sin(arrastre.yaw), cp = Math.cos(arrastre.pitch), sp = Math.sin(arrastre.pitch); M = [[cy, sy * sp, sy * cp], [0, cp, -sp], [-sy, cy * sp, cy * cp]]; }
    const c = Math.cos(-yaw0), s = Math.sin(-yaw0), Ry = [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return Ry.map(f => [0, 1, 2].map(j => f[0] * M[0][j] + f[1] * M[1][j] + f[2] * M[2][j]));
  }
  function recentrar() {
    yaw0 = 0; const M = matrizCabeza(), f = [-M[0][2], -M[1][2], -M[2][2]];
    yaw0 = Math.atan2(-f[0], -f[2]);
  }
  const transpuesta = M => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];

  /* ---------------- Comunicación con la computadora ---------------- */
  let enCurso = false, primeraVez = true, ultimoPCvisto = -1e9, ultimoLatido = 0;
  const sinPC = () => !pcActivo && performance.now() - ultimoPCvisto > 4000; // la mirada sostenida solo elige si no hay computadora
  async function sincronizar() {
    if (enCurso) return; enCurso = true;
    try {
      const r = await fetch(`/vr/estado?desde=${nEventos}`, { cache: "no-store" }); if (!r.ok) throw 0;
      const d = await r.json();
      pcActivo = !!d.pc_activo; if (pcActivo) ultimoPCvisto = performance.now();
      if (pcActivo && d.pc) {
        ["yaw", "pitch", "zoom", "desarme"].forEach(k => { if (typeof d.pc[k] === "number") destino[k] = d.pc[k]; });
        if (typeof d.pc.etiquetas === "boolean") insp.etiquetas = d.pc.etiquetas;
      }
      if (primeraVez) primeraVez = false;                 // al conectarse no se repiten eventos viejos
      else (d.eventos || []).filter(ev => ev.de === "pc").forEach(eventoPC);
      nEventos = d.n || nEventos;
    } catch (e) { pcActivo = false; primeraVez = false; }
    enCurso = false;
    pintarEstado();
    // el visor avisa en qué sección está y qué mira (la computadora lo refleja en su pantalla)
    const msg = JSON.stringify({ modo: insp.modo, seccion: insp.seccion, seleccion: insp.seleccion, mira, dentro });
    if (msg !== ultimoEnvio || performance.now() - ultimoLatido > 700) { ultimoEnvio = msg; ultimoLatido = performance.now(); fetch("/vr/visor", { method: "POST", headers: { "Content-Type": "application/json" }, body: msg }).catch(() => {}); }
  }
  function eventoPC(ev) {
    if (ev.tipo === "confirmar") actuar(mira, true);
    if (ev.tipo === "ir") { if (ev.seccion) abrirSeccion(ev.seccion); else volverBus(); }
    if (ev.tipo === "seleccionar" && insp.modo === "seccion") seleccionar(ev.comp);
    if (ev.tipo === "recentrar") recentrar();
    if (ev.tipo === "decir" && ev.texto) Voz.decir(ev.texto); // respuesta del asistente de voz de la computadora
  }
  function pintarEstado() {
    const e = document.getElementById("estado-pc"); if (!e) return;
    e.classList.toggle("ok", pcActivo);
    e.querySelector("span").textContent = pcActivo ? "Computadora conectada: tus manos controlan el modelo" : "Sin computadora: usa la mirada (2 s) o toca la pantalla";
  }

  /* ---------------- Acciones ---------------- */
  function abrirSeccion(id) {
    const sec = seccionBus(id); if (!sec) return;
    insp = { ...insp, modo: "seccion", seccion: id, seleccion: null, hover: null, desarme: 0, yaw: -0.55, pitch: 0.3, zoom: 1 };
    destino = { yaw: insp.yaw, pitch: insp.pitch, desarme: 0, zoom: 1 };
    BusGL.olvidar(); BusGL.cargar(BusGL.modelosNecesarios()).then(() => { if (!pcActivo) destino.desarme = 0.85; });
    Voz.decir(textoSeccion(sec, true));
  }
  function volverBus() {
    insp = { ...insp, modo: "bus", seccion: null, seleccion: null, hover: null, desarme: 0.6, yaw: -0.75, pitch: 0.2, zoom: 1 };
    destino = { yaw: insp.yaw, pitch: insp.pitch, desarme: 0.6, zoom: 1 };
    BusGL.olvidar(); BusGL.cargar(BusGL.modelosNecesarios());
    Voz.decir("Autobús completo. Mira una sección y elígela para abrir su guía.");
  }
  function seleccionar(k) {
    if (!k) return;
    insp.seleccion = k;
    Voz.decir(textoComponente(insp.seccion, k));
  }
  function actuar(objetivo, conMano) {
    if (insp.modo === "bus") { if (objetivo) abrirSeccion(objetivo); return; }
    if (objetivo) seleccionar(objetivo);
    else if (conMano || !pcActivo) volverBus(); // pellizco (o toque) mirando al vacío = volver
  }

  /* ---------------- HUD por ojo: mira, avance de la mirada y ficha ---------------- */
  function envolver(ctx, txt, ancho) {
    const pal = txt.split(" "), lineas = []; let l = "";
    pal.forEach(p => { const t = l ? l + " " + p : p; if (ctx.measureText(t).width > ancho && l) { lineas.push(l); l = p; } else l = t; });
    if (l) lineas.push(l); return lineas;
  }
  function hud(ctx, K, W, H) {
    const dpr = Math.min(2, devicePixelRatio || 1), cx = W / 2, cy = H / 2;
    // mira
    ctx.lineWidth = 2.5 * dpr; ctx.strokeStyle = "rgba(255,255,255,.9)";
    ctx.beginPath(); ctx.arc(cx, cy, 7 * dpr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, 2 * dpr, 0, Math.PI * 2); ctx.fill();
    if (mira && sinPC() && bloqueoMira !== mira) { // avance de la mirada sostenida
      const p = Math.min(1, (performance.now() - miraDesde) / MS_MIRADA);
      ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 4 * dpr; ctx.beginPath(); ctx.arc(cx, cy, 13 * dpr, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    // nombre de lo que se mira
    const nombre = mira ? (insp.modo === "bus" ? `${seccionBus(mira).n}. ${seccionBus(mira).corto}` : (seccionBus(insp.seccion).comps[mira] || {}).n) : (insp.modo === "seccion" ? "Pellizca aquí para volver al autobús" : "");
    if (nombre) {
      ctx.font = `700 ${12 * dpr}px system-ui`; const w = ctx.measureText(nombre).width + 16 * dpr;
      ctx.fillStyle = mira ? "rgba(124,58,237,.92)" : "rgba(15,33,64,.6)"; ctx.fillRect(cx - w / 2, cy + 26 * dpr, w, 20 * dpr);
      ctx.fillStyle = "#fff"; ctx.fillText(nombre, cx, cy + 36 * dpr);
    }
    // encabezado
    ctx.font = `600 ${10 * dpr}px system-ui`; ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.fillText(insp.modo === "bus" ? "Autobús 3D · mira una sección" : `Sección ${seccionBus(insp.seccion).n}: ${seccionBus(insp.seccion).corto}`, cx, 18 * dpr);
    ctx.fillStyle = pcActivo ? "rgba(52,211,153,.95)" : "rgba(251,191,36,.95)";
    ctx.fillText(pcActivo ? "● manos activas (PC)" : "● sin PC: mirada 2 s o toque", cx, 32 * dpr);
    // ficha del componente elegido
    const c = insp.modo === "seccion" && insp.seleccion && seccionBus(insp.seccion).comps[insp.seleccion];
    if (c) {
      const ancho = Math.min(W * 0.78, 300 * dpr), x = cx - ancho / 2;
      ctx.font = `400 ${10 * dpr}px system-ui`; const lineas = envolver(ctx, c.d, ancho - 16 * dpr).slice(0, 4);
      const alto = (24 + lineas.length * 13) * dpr, y = H - alto - 14 * dpr;
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(x, y, ancho, alto);
      ctx.fillStyle = "#7c3aed"; ctx.fillRect(x, y, 4 * dpr, alto);
      ctx.textAlign = "left"; ctx.fillStyle = "#0f2140"; ctx.font = `700 ${11 * dpr}px system-ui`; ctx.fillText(c.n, x + 12 * dpr, y + 12 * dpr);
      ctx.font = `400 ${10 * dpr}px system-ui`; ctx.fillStyle = "#334155";
      lineas.forEach((l, i) => ctx.fillText(l, x + 12 * dpr, y + (27 + i * 13) * dpr));
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }

  /* ---------------- Ciclo ---------------- */
  function ajustar() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    [cvGL, cvHud].forEach(c => { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); });
  }
  function ciclo() {
    if (!dentro) return;
    // suavizado hacia lo que manda la computadora (o el desarmado automático)
    const a = 0.25;
    insp.yaw += (destino.yaw - insp.yaw) * a; insp.pitch += (destino.pitch - insp.pitch) * a;
    insp.zoom += (destino.zoom - insp.zoom) * a; insp.desarme += (destino.desarme - insp.desarme) * 0.12;
    const Hinv = transpuesta(matrizCabeza());
    const ahora = performance.now();
    if (ahora - ultimaMira > 120) {
      ultimaMira = ahora;
      const m = BusGL.elegirVR(Hinv);
      if (m !== mira) { mira = m; miraDesde = ahora; if (bloqueoMira && m !== bloqueoMira) bloqueoMira = null; }
      insp.hover = mira;
    }
    if (mira && sinPC() && primeraVez === false && bloqueoMira !== mira && ahora - miraDesde >= MS_MIRADA) { bloqueoMira = mira; actuar(mira, false); }
    BusGL.dibujarVR(cvHud, Hinv, hud);
    raf = requestAnimationFrame(ciclo);
  }

  async function entrar() {
    // permisos (iPhone pide permiso para el giroscopio), pantalla completa, horizontal y pantalla encendida
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); } catch (e) {}
    try { await screen.orientation.lock("landscape"); } catch (e) {}
    try { if (navigator.wakeLock) await navigator.wakeLock.request("screen"); } catch (e) {}
    document.getElementById("inicio").style.display = "none"; mostrarSalir();
    dentro = true; ajustar();
    if (!BusGL.iniciar(cvGL)) { alert("Este celular no soporta WebGL."); return; }
    BusGL.cargar(BusGL.modelosNecesarios());
    setTimeout(recentrar, 400);
    if (!pcActivo) destino.desarme = 0.6;
    ciclo();
    Voz.decir("Autobús completo. Mira una sección y elígela para abrir su guía.");
  }
  function salir() {
    dentro = false; cancelAnimationFrame(raf); Voz.callar();
    document.getElementById("inicio").style.display = "flex"; document.getElementById("salir").style.display = "none";
    try { document.exitFullscreen(); } catch (e) {}
    fetch("/vr/visor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dentro: false }) }).catch(() => {});
  }

  let tSalir = null;
  function mostrarSalir() { const b = document.getElementById("salir"); b.style.display = "block"; clearTimeout(tSalir); tSalir = setTimeout(() => { if (dentro) b.style.display = "none"; }, 4000); }
  // Toques: uno = elegir (botón del visor); dos dedos = recentrar. Sin giroscopio: arrastrar para mirar.
  let toque = null;
  document.getElementById("escena").addEventListener("pointerdown", e => { if (dentro) mostrarSalir(); toque = { x: e.clientX, y: e.clientY, mov: 0, t: performance.now() }; });
  document.getElementById("escena").addEventListener("pointermove", e => {
    if (!toque) return; const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque.mov += Math.abs(dx) + Math.abs(dy);
    if (!conGiro) { arrastre.yaw -= dx * 0.005; arrastre.pitch = Math.max(-1.2, Math.min(1.2, arrastre.pitch - dy * 0.005)); }
    toque.x = e.clientX; toque.y = e.clientY;
  });
  document.getElementById("escena").addEventListener("pointerup", () => { if (toque && toque.mov < 10) actuar(mira, false); toque = null; });
  document.getElementById("escena").addEventListener("touchstart", e => { if (e.touches.length >= 2) recentrar(); }, { passive: true });
  document.getElementById("entrar").onclick = entrar;
  document.getElementById("salir").onclick = salir;
  document.getElementById("recentrar").onclick = recentrar;
  const casilla = document.getElementById("voz-activa");
  casilla.onchange = () => { try { const p = JSON.parse(localStorage.getItem("diagnos_voz_v1") || "{}"); p.activa = casilla.checked; localStorage.setItem("diagnos_voz_v1", JSON.stringify(p)); } catch (e) {} if (!casilla.checked) Voz.callar(); location.reload(); };
  try { casilla.checked = JSON.parse(localStorage.getItem("diagnos_voz_v1") || "{}").activa !== false; } catch (e) {}
  window.addEventListener("resize", () => { if (dentro) ajustar(); });
  setInterval(sincronizar, 60); sincronizar();

  return { entrar, salir, recentrar, estado: () => ({ mira, pcActivo, insp, conGiro }) };
})();
