/* =====================================================================
   SIMULADOR DE SELECCIÓN DE HERRAMIENTAS (dos manos y pellizco)
   ---------------------------------------------------------------------
   Para cada tarea del taller se muestran 6 herramientas. El técnico:
     1. Apunta con la mano IZQUIERDA (o con el mouse).
     2. PELLIZCA (junta índice y pulgar) sobre una herramienta para TOMARLA.
     3. La mueve con la mano DERECHA hasta la ZONA DE TRABAJO y la deja
        ahí 1 segundo (o pellizca otra vez con la izquierda) para usarla.
     4. El sistema indica si la herramienta es correcta o incorrecta,
        con la explicación y la fuente del manual.
   Con el mouse: arrastrar y soltar en la zona de trabajo.
   Se eligen 5 tareas al azar por sesión. Se aprueba con 80 %.
   ===================================================================== */

const TAREAS_POR_SESION = 5;

/* Herramientas (el modelo 3D de cada una está en herr3d.js; "svg" queda como respaldo) */
const HERRAMIENTAS = [
  { id: "probador_tapas", nombre: "Probador de tapas de radiador", svg: '<circle cx="26" cy="26" r="16" class="h1"/><path d="M26 26l8-8" class="h2"/><rect x="38" y="34" width="20" height="10" rx="3" class="h1"/><path d="M26 42v14" class="h2"/>' },
  { id: "llave_davco", nombre: "Llave para collar DAVCO", svg: '<circle cx="22" cy="22" r="14" class="h1"/><circle cx="22" cy="22" r="7" class="h3"/><path d="M32 32l22 22" class="h4"/>' },
  { id: "hidrometro", nombre: "Hidrómetro para combustible diésel (J-38641-B)", svg: '<rect x="26" y="6" width="12" height="52" rx="6" class="h1"/><path d="M32 14v30" class="h2"/><circle cx="32" cy="48" r="5" class="h3"/>' },
  { id: "probador_aire", nombre: "Probador de presión del enfriador aire-aire (9998142)", svg: '<rect x="8" y="22" width="30" height="22" rx="4" class="h1"/><circle cx="23" cy="33" r="7" class="h3"/><path d="M38 33h18v10" class="h2"/>' },
  { id: "calibrador_banda", nombre: "Calibrador de tensión de banda (J-23600-B)", svg: '<rect x="10" y="18" width="44" height="14" rx="4" class="h1"/><path d="M18 32v14M46 32v14" class="h2"/><path d="M14 50q18-10 36 0" class="h4"/>' },
  { id: "estetoscopio", nombre: "Estetoscopio mecánico", svg: '<path d="M18 8v18a14 14 0 0 0 28 0V8" class="h2"/><path d="M32 40v10" class="h2"/><circle cx="32" cy="54" r="6" class="h1"/>' },
  { id: "vcads", nombre: "VCADS Pro (PC e interfaz de diagnóstico)", svg: '<rect x="8" y="12" width="40" height="28" rx="3" class="h1"/><rect x="4" y="40" width="48" height="6" rx="2" class="h3"/><rect x="50" y="22" width="10" height="16" rx="2" class="h1"/>' },
  { id: "cepillo", nombre: "Cepillo de alambre", svg: '<rect x="6" y="26" width="30" height="12" rx="4" class="h1"/><rect x="36" y="22" width="22" height="10" class="h3"/><path d="M38 32v10M43 32v10M48 32v10M53 32v10" class="h2"/>' },
  { id: "probador_bateria", nombre: "Probador de batería (J-44701)", svg: '<rect x="12" y="10" width="34" height="40" rx="5" class="h1"/><rect x="18" y="16" width="22" height="12" class="h3"/><path d="M46 20h10M46 40h10" class="h4"/>' },
  { id: "adaptador_refrigerante", nombre: "Adaptador para prueba de presión de refrigerante (J-42397-A)", svg: '<path d="M14 20h36v10H14z" class="h1"/><path d="M24 30v16h16V30" class="h1"/><circle cx="32" cy="52" r="6" class="h3"/>' },
  { id: "torquimetro", nombre: "Torquímetro", svg: '<rect x="6" y="28" width="44" height="8" rx="4" class="h1"/><circle cx="54" cy="32" r="6" class="h3"/><path d="M14 28v8M20 28v8" class="h2"/>' },
  { id: "multimetro", nombre: "Multímetro", svg: '<rect x="14" y="6" width="36" height="52" rx="6" class="h1"/><rect x="20" y="12" width="24" height="12" class="h3"/><circle cx="32" cy="40" r="7" class="h3"/>' },
  { id: "pinzas", nombre: "Pinzas de presión", svg: '<path d="M10 14l26 22M10 26l26 10" class="h4"/><path d="M36 36l20 18M36 36l22 8" class="h2"/>' },
  { id: "martillo", nombre: "Martillo", svg: '<rect x="12" y="10" width="28" height="12" rx="2" class="h1"/><path d="M28 22v34" class="h4"/>' },
  { id: "desarmador", nombre: "Desarmador", svg: '<rect x="8" y="26" width="22" height="12" rx="5" class="h1"/><path d="M30 32h28" class="h4"/>' },
  { id: "llave_cadena", nombre: "Llave de cadena", svg: '<path d="M8 50l30-30" class="h4"/><circle cx="44" cy="18" r="12" class="h2"/>' }
];
const herrPorId = id => HERRAMIENTAS.find(h => h.id === id);

/* Tareas basadas en los manuales oficiales */
const TAREAS_HERR = [
  { id: "h1", tarea: "Verificar que la tapa del radiador mantenga su presión de trabajo.", correcta: "probador_tapas", tema: "t_herramientas", ref: ref("fl", 45),
    explicacion: "Con el probador de tapas se verifica que la tapa mantenga la presión, con una diferencia menor al 10 % de la marcada." },
  { id: "h2", tarea: "Retirar la cubierta transparente y el collar de un filtro Davco Fuel Pro.", correcta: "llave_davco", tema: "t_herramientas", ref: ref("fl", 156),
    explicacion: "Se usa solo la llave para collar DAVCO; con otra herramienta no se aceptan reclamos de garantía por piezas rotas." },
  { id: "h3", tarea: "Revisar el combustible diésel con el instrumento recomendado por Volvo para el mantenimiento preventivo.", correcta: "hidrometro", tema: "t_herramientas", ref: ref("volvo", 19),
    explicacion: "La herramienta especial J-38641-B es el hidrómetro para combustible diésel." },
  { id: "h4", tarea: "Hacer la prueba de presión del enfriador aire-aire (interenfriador).", correcta: "probador_aire", tema: "t_herramientas", ref: ref("volvo", 19),
    explicacion: "La herramienta 9998142 es el probador de presión para el enfriador aire-aire." },
  { id: "h5", tarea: "Medir la tensión de una banda de impulsión.", correcta: "calibrador_banda", tema: "t_herramientas", ref: ref("volvo", 20),
    explicacion: "La herramienta J-23600-B es el calibrador para la tensión de banda." },
  { id: "h6", tarea: "Ubicar de qué componente viene un ruido de rodamiento cerca de las poleas.", correcta: "estetoscopio", tema: "t_diagnostico", ref: ref("fl", 27),
    explicacion: "Se coloca un estetoscopio en el componente (no en la polea) para aislar el ruido." },
  { id: "h7", tarea: "Rastrear los códigos de falla del vehículo desde una PC.", correcta: "vcads", tema: "t_diagnostico", ref: ref("volvo", 22),
    explicacion: "VCADS Pro, con su unidad de interfaz de comunicación, es el programa de diagnóstico en PC de Volvo." },
  { id: "h8", tarea: "Quitar la corrosión de los terminales de los cables de la batería.", correcta: "cepillo", tema: "t_baterias", ref: ref("fl", 41),
    explicacion: "Los terminales se limpian con un cepillo de alambre y después se aprietan y se protegen con grasa dieléctrica." },
  { id: "h9", tarea: "Probar el estado de la batería durante el mantenimiento preventivo.", correcta: "probador_bateria", tema: "t_baterias", ref: ref("volvo", 21),
    explicacion: "La herramienta J-44701 es el juego probador para batería." },
  { id: "h10", tarea: "Conectar el equipo para la prueba de presión del sistema de refrigerante.", correcta: "adaptador_refrigerante", tema: "t_radiador", ref: ref("volvo", 20),
    explicacion: "La herramienta J-42397-A es el adaptador para la prueba de presión del refrigerante." }
];

// Se registra como práctica (grupo "herr") para el reporte y el Knowledge Tracing
(function registrarPracticaHerr() {
  const pr = { id: "h_sel", oculta: true, grupo: "herr", tipo: "Selección de herramientas", titulo: "Selección de herramientas para el mantenimiento preventivo",
    vehiculo: "Autobús urbano con motor diésel en servicio preventivo.", queja: "Para cada tarea, elige la herramienta correcta.",
    pasos: TAREAS_HERR.map(t => ({ id: t.id, titulo: t.tarea, tema: t.tema, critico: false, ref: t.ref, situacion: t.tarea,
      opciones: HERRAMIENTAS.map(h => ({ t: h.nombre, ok: h.id === t.correcta, c: h.id === t.correcta ? t.explicacion : `Herramienta incorrecta. ${t.explicacion}` })) })) };
  PRACTICAS.push(pr);
  pr.pasos.forEach(p => PASOS_PRACTICA.push({ id: `${pr.id}-${p.id}`, tema: p.tema, ref: p.ref, texto: `[Herramientas] ${p.situacion}`,
    opciones: p.opciones.map(o => o.t), correcta: p.opciones.findIndex(o => o.ok), explicacion: p.opciones.find(o => o.ok).c, critico: false, practica: pr.id, paso: p.id }));
})();

/* ------------------------------ Estado ------------------------------ */
let hs = null;

function iniciarSelHerr() {
  const t = tecnico(), rnd = siguienteRnd(t);
  const tareas = barajar(TAREAS_HERR, rnd).slice(0, TAREAS_POR_SESION).map(tr => {
    const distractores = barajar(HERRAMIENTAS.filter(h => h.id !== tr.correcta), rnd).slice(0, 5).map(h => h.id);
    return { ...tr, opciones: barajar([tr.correcta, ...distractores], rnd) };
  });
  const antes = {}; TEMAS.forEach(x => antes[x.id] = t.kc[x.id].p);
  hs = { id: `H:${t.historial.length + 1}`, tareas, i: 0, decisiones: [], agarrada: null, cursor: [0.5, 0.5], feedback: null, inicio: Date.now(), antes,
    enZonaDesde: null, likeCuadros: 0, ultimoLike: 0 };
  ir("selHerr");
  leerTarea();
}

/* ---------- Voz: lee la tarea y dice si la herramienta fue correcta ---------- */
const textoTarea = () => { const T = hs.tareas[hs.i]; return `Tarea ${hs.i + 1} de ${hs.tareas.length}. ${T.tarea} Elige la herramienta y llévala a la zona de trabajo.`; };
function leerTarea() { if (hs && !hs.silencio) Voz.decir(textoTarea()); }
function textoResultadoHerr(id, correcta) {
  const T = hs.tareas[hs.i], elegida = herrPorId(id).nombre;
  return correcta ? `¡Correcto! ${elegida}. ${T.explicacion}`
    : `Incorrecto. Elegiste ${elegida}. La herramienta correcta es ${herrPorId(T.correcta).nombre}. ${T.explicacion}`;
}

function vSelHerr() {
  const T = hs.tareas[hs.i];
  return `
  <div class="barra-volver"><button class="sutil" data-accion="hs-salir">&larr; Volver a Prácticas</button><small class="muted">Si sales, esta práctica se reinicia.</small></div>
  <div class="insp">
    <aside class="tarjeta orden">
      <small class="muted">Módulo práctico · Selección de herramientas</small>
      <h3>Tarea ${hs.i + 1} de ${hs.tareas.length}</h3>
      <p class="tarea-txt">${esc(T.tarea)}</p>
      ${Voz.controles()}
      <button class="sutil escuchar" data-voz="repetir" data-texto="${esc(hs.feedback ? textoResultadoHerr(hs.feedback.herr, hs.feedback.correcta) : textoTarea())}">&#128266; ${hs.feedback ? "Escuchar resultado" : "Escuchar tarea"}</button>
      <div class="progreso"><div style="width:${(hs.i / hs.tareas.length) * 100}%"></div></div>
      <p class="muted"><b>Mano izquierda:</b> apunta y <b>pellizca</b> (junta índice y pulgar) sobre una herramienta, <b>mantén el pellizco</b>, llévala a la zona de trabajo y <b>suelta</b>.<br><b>O con la derecha:</b> después de tomarla, muévela con la mano derecha y déjala 1 segundo en la zona.<br>Pellizca de nuevo para pasar a la siguiente tarea.<br><b>Con el mouse:</b> arrastra la herramienta a la zona de trabajo.</p>
      <div class="cam">
        <div class="cam-vista"><video id="v3d-video" playsinline muted></video><canvas id="v3d-overlay" width="240" height="180"></canvas></div>
        <button id="v3d-cam" class="primario ancho" data-accion="hs-camara">Activar control con la mano (cámara)</button>
        <small class="muted" id="v3d-cam-estado">El control con las manos necesita el modo preciso (MediaPipe, con internet). La imagen no se guarda ni se envía.</small>
        <button class="sutil" data-accion="mano-invertir">Intercambiar izquierda / derecha</button>
      </div>
      <ol class="checklist">${hs.tareas.map((x, k) => { const d = hs.decisiones[k]; return `<li class="${d ? (d.correcta ? "ok" : "mal") : k === hs.i ? "actual" : ""}"><span>Tarea ${k + 1}</span><b>${d ? (d.correcta ? "Correcta" : "Incorrecta") : k === hs.i ? "En curso" : ""}</b></li>`; }).join("")}</ol>
    </aside>
    <section class="tarjeta lienzo">
      <div id="hs-escena" class="hs-escena">
        <div id="hs-zona" class="hs-zona ${hs.feedback ? (hs.feedback.correcta ? "ok" : "mal") : ""}">
          ${hs.feedback ? `<div class="hs-usada">${iconoHerr(hs.feedback.herr)}<b>${esc(herrPorId(hs.feedback.herr).nombre)}</b></div>` : `<span>ZONA DE TRABAJO</span><small>Suelta aquí la herramienta</small><div id="hs-anillo" class="hs-anillo"></div>`}
        </div>
        <div class="hs-tablero">
          ${T.opciones.map(id => `<div class="hs-herr ${hs.agarrada === id ? "tomada" : ""}" data-herr="${id}">${iconoHerr(id)}<span>${esc(herrPorId(id).nombre)}</span></div>`).join("")}
        </div>
        <div id="hs-cursor" class="hs-cursor"></div>
        <div id="hs-flotante" class="hs-flotante"></div>
      </div>
      ${hs.feedback ? `
        <div class="feedback ${hs.feedback.correcta ? "ok" : "mal"}">
          <b>${hs.feedback.correcta ? "Herramienta correcta" : "Herramienta incorrecta"}</b>
          <p>${esc(T.explicacion)}</p>
          ${!hs.feedback.correcta ? `<p><b>La correcta era:</b> ${esc(herrPorId(T.correcta).nombre)}.</p>` : ""}
          <small class="muted">Fuente: ${esc(T.ref)}</small>
        </div>
        <button class="primario ancho" data-accion="hs-siguiente">${hs.i + 1 < hs.tareas.length ? "Siguiente tarea (o pellizca con la izquierda)" : "Ver resultado (o pellizca con la izquierda)"}</button>` : ""}
    </section>
  </div>
  <div class="modo-prueba"><span>Modo prueba: completar como</span>${Object.entries(PERFILES).map(([k, v]) => `<button data-accion="hs-simular" data-perfil="${k}">${v.nombre}</button>`).join("")}</div>`;
}
// Cada herramienta se muestra como modelo 3D girando (ver herr3d.js)
function iconoHerr(id) { return lienzoHerr(id); }

/* ------------------------- Interacción común ------------------------- */
function escenaRect() { const e = document.getElementById("hs-escena"); return e ? e.getBoundingClientRect() : null; }
function posCursor() { const r = escenaRect(); return r ? [r.left + hs.cursor[0] * r.width, r.top + hs.cursor[1] * r.height] : [0, 0]; }
function herrBajo(x, y) { const el = document.elementsFromPoint(x, y).find(e => e.classList && e.classList.contains("hs-herr")); return el ? el.dataset.herr : null; }
function enZona(x, y) { const z = document.getElementById("hs-zona"); if (!z) return false; const r = z.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }

function actualizarCursor() {
  const c = document.getElementById("hs-cursor"), fl = document.getElementById("hs-flotante"), r = escenaRect(); if (!c || !r) return;
  const x = hs.cursor[0] * r.width, y = hs.cursor[1] * r.height;
  c.style.transform = `translate(${x - 14}px, ${y - 14}px)`;
  if (hs.agarrada) {
    if (fl.dataset.herr !== hs.agarrada) { fl.innerHTML = iconoHerr(hs.agarrada); fl.dataset.herr = hs.agarrada; herr3dArrancar(); }
    fl.style.display = "flex"; fl.style.transform = `translate(${x - 48}px, ${y - 40}px)`;
  } else { fl.style.display = "none"; fl.dataset.herr = ""; }
  const [px, py] = posCursor();
  document.querySelectorAll(".hs-herr").forEach(el => el.classList.toggle("encima", el.dataset.herr === herrBajo(px, py) && !hs.agarrada));
  const zona = document.getElementById("hs-zona"); if (zona) zona.classList.toggle("activa", !!hs.agarrada && enZona(px, py));
}
function tomar(id) { if (hs.feedback || !id) return; Guante.vibrarMientras(); hs.agarrada = id; document.querySelectorAll(".hs-herr").forEach(el => el.classList.toggle("tomada", el.dataset.herr === id)); actualizarCursor(); }
function soltar() { Guante.parar(); hs.agarrada = null; hs.enZonaDesde = null; document.querySelectorAll(".hs-herr").forEach(el => el.classList.remove("tomada")); actualizarCursor(); }

function usarHerramienta(id) {
  const t = tecnico(), T = hs.tareas[hs.i], pr = practicaPorId("h_sel");
  const paso = pr.pasos.find(p => p.id === T.id), q = PASOS_PRACTICA.find(x => x.id === `h_sel-${T.id}`);
  const k = paso.opciones.findIndex(o => o.t === herrPorId(id).nombre);
  const correcta = registrarRespuesta(t, q, k, null, hs.id, true, Date.now() - hs.inicio);
  Guante.parar();
  Guante.vibrar(correcta ? "correcto" : "incorrecto");
  if (!hs.silencio) Voz.decir(textoResultadoHerr(id, correcta));
  hs.decisiones.push({ paso: T.id, elegida: k, correcta, critico: false });
  hs.feedback = { herr: id, correcta }; hs.agarrada = null; hs.enZonaDesde = null;
  guardar(); render();
}
function siguienteTarea() {
  if (!hs.feedback) return;
  if (hs.i + 1 >= hs.tareas.length) return terminarSelHerr();
  hs.i++; hs.feedback = null; hs.inicio = Date.now(); render();
  leerTarea();
}
function terminarSelHerr(silencioso) {
  const t = tecnico(), correctos = hs.decisiones.filter(d => d.correcta).length, total = hs.decisiones.length;
  const calificacion = total ? correctos / total : 0, aprobado = calificacion >= UMBRAL_PRACTICA, fecha = new Date().toISOString();
  const res = resumenExamen(t, hs.id);
  t.practicas = t.practicas || [];
  t.practicas.push({ id: hs.id, practica: "h_sel", parcial: true, visual: null, fecha, decisiones: hs.decisiones, correctos, total, criticos: 0, detenida: false, calificacion, aprobado });
  t.historial.push({ id: hs.id, tipo: "practica", nombre: "Módulo práctico: selección de herramientas", fecha, total, aciertos: correctos, calificacion, msProm: res.msProm, peligrosos: 0, aprobado });
  guardar();
  estado.resultadoPractica = { ...t.practicas[t.practicas.length - 1], antes: hs.antes };
  const callado = hs.silencio;
  detenerCamara(); hs = null;
  if (!silencioso && !callado) Voz.decir(`Terminaste la práctica. ${correctos} de ${total} herramientas correctas. ${aprobado ? "Práctica aprobada." : "No aprobada: repasa el catálogo de herramientas y vuelve a intentarlo."}`);
  if (!silencioso) ir("resultadoPractica");
}
function simularSelHerr(perfil) {
  const rnd = siguienteRnd(tecnico());
  hs.silencio = true; Voz.callar();
  if (hs.feedback) { if (hs.i + 1 >= hs.tareas.length) return terminarSelHerr(); hs.i++; hs.feedback = null; }
  while (true) {
    const T = hs.tareas[hs.i], ok = rnd() < PERFILES[perfil].acierto + 0.1;
    const malos = T.opciones.filter(id => id !== T.correcta);
    hs.inicio = Date.now() - Math.round(6000 + rnd() * 15000);
    usarHerramienta(ok ? T.correcta : malos[Math.floor(rnd() * malos.length)]);
    if (hs.i + 1 >= hs.tareas.length) break;
    hs.i++; hs.feedback = null;
  }
  terminarSelHerr();
}

/* Se llama después de cada render de esta vista */
function montarSelHerr() {
  const escena = document.getElementById("hs-escena"); if (!escena || !hs) return;
  actualizarCursor(); herr3dArrancar();
  // Al redibujar la pantalla se crea un <video> nuevo: se le reconecta la cámara
  if (camStream) {
    const v = document.getElementById("v3d-video"); v.srcObject = camStream; v.play().catch(() => {});
    const btn = document.getElementById("v3d-cam"); if (btn) btn.textContent = "Apagar cámara";
    estadoCam("<b>Modo preciso.</b> <b>Mano izquierda:</b> pellizca una herramienta, mantén el pellizco, arrástrala a la zona de trabajo y suelta. También puedes moverla con la mano derecha y dejarla 1 segundo en la zona. Pellizca de nuevo para pasar a la siguiente tarea.");
  }
  // Mouse / dedo: arrastrar y soltar
  escena.onpointerdown = e => { const id = herrBajo(e.clientX, e.clientY); if (id && !hs.feedback) { moverCursorA(e.clientX, e.clientY); tomar(id); escena.setPointerCapture(e.pointerId); } };
  escena.onpointermove = e => { if (hs && !camStream) { moverCursorA(e.clientX, e.clientY); } };
  escena.onpointerup = e => { if (!hs || !hs.agarrada || camStream) return; if (enZona(e.clientX, e.clientY)) usarHerramienta(hs.agarrada); else soltar(); };
}
function moverCursorA(x, y) { const r = escenaRect(); if (!r) return; hs.cursor = [(x - r.left) / r.width, (y - r.top) / r.height]; actualizarCursor(); }

/* ------------------------- Control con la mano ------------------------- */
async function activarCamaraHerr() {
  const btn = document.getElementById("v3d-cam");
  if (camStream) { detenerCamara(); btn.textContent = "Activar control con la mano (cámara)"; estadoCam("Cámara apagada."); return; }
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false }); }
  catch (e) { estadoCam("No se pudo activar la cámara (" + e.name + "). Usa el mouse: arrastra la herramienta a la zona de trabajo."); return; }
  const video = document.getElementById("v3d-video"); video.srcObject = camStream; await video.play();
  btn.textContent = "Apagar cámara"; estadoCam("Cargando el detector de mano (MediaPipe)...");
  try { await cargarMediaPipe(); }
  catch (e) { detenerCamara(); btn.textContent = "Activar control con la mano (cámara)"; estadoCam("<b>No se pudo cargar MediaPipe</b> (requiere internet). Usa el mouse: arrastra la herramienta a la zona de trabajo."); return; }
  estadoCam("<b>Modo preciso.</b> <b>Mano izquierda:</b> pellizca una herramienta, mantén el pellizco, arrástrala a la zona de trabajo y suelta. También puedes moverla con la mano derecha y dejarla 1 segundo en la zona. Pellizca de nuevo para pasar a la siguiente tarea.");
  cicloHerr();
}
/* Mano IZQUIERDA: apunta (nudillo del índice) y PELLIZCA para tomar la herramienta,
                 usarla en la zona de trabajo o pasar a la siguiente tarea.
   Mano DERECHA:   mueve la herramienta tomada (si no se ve la derecha, la mueve la izquierda).
   Dejar la herramienta 1 s en la zona de trabajo también la usa.                       */
const PERMANENCIA_ZONA = 1000;
function cicloHerr() {
  let ultimoVideo = -1, inicioPellizco = 0, teniaAntes = false;
  const pz = nuevoPellizco(), fI = filtroEuro(0.9, 10), fD = filtroEuro(1.0, 8);
  const ciclo = () => {
    if (!camStream || !hs || !document.getElementById("hs-escena")) return;
    // los elementos se buscan en cada cuadro porque la pantalla se redibuja entre tareas
    const video = document.getElementById("v3d-video"), ov = document.getElementById("v3d-overlay"), octx = ov.getContext("2d");
    const ahora = performance.now();
    if (video.readyState >= 2 && video.currentTime !== ultimoVideo) {
      ultimoVideo = video.currentTime;
      octx.save(); octx.scale(-1, 1); octx.drawImage(video, -ov.width, 0, ov.width, ov.height); octx.restore();
      const M = leerManos(detectorMano.detectForVideo(video, ahora));
      const pI = M.izq ? aZonaPuntero(fI.f(analizarMano(M.izq).apunta, ahora)) : (fI.reset(), null);
      const pD = M.der ? aZonaPuntero(fD.f(analizarMano(M.der).centro, ahora), ZONA_PUNTERO_DER) : (fD.reset(), null);
      // ¿Qué guía al cursor? Mientras pellizcas con la izquierda, la izquierda (arrastrar).
      // Con herramienta tomada y sin pellizco, la mano derecha la mueve. Sin herramienta, la izquierda apunta.
      const objetivo = hs.agarrada ? (pz.on && pI ? pI : pD || pI) : pI;
      if (objetivo) hs.cursor = objetivo; // ya viene filtrado (sin temblor)
      actualizarCursor();
      const cur = document.getElementById("hs-cursor"); if (cur) cur.classList.toggle("pellizco", pz.on);
      const [px, py] = posCursor();
      const ev = actualizarPellizco(pz, M.izq);
      if (ev === "inicio") {
        inicioPellizco = ahora; teniaAntes = !!hs.agarrada;
        if (hs.feedback) siguienteTarea();
        else if (!hs.agarrada) tomar(herrBajo(px, py));
      }
      if (ev === "fin" && hs && hs.agarrada && !hs.feedback) {
        if (enZona(px, py)) usarHerramienta(hs.agarrada);           // soltar el pellizco dentro de la zona = usarla
        else if (teniaAntes && ahora - inicioPellizco < 350) soltar(); // pellizco corto con la herramienta en la mano = soltarla
      }
      // dejar la herramienta 1 s en la zona = usarla
      if (hs && hs.agarrada && enZona(px, py)) {
        hs.enZonaDesde = hs.enZonaDesde || Date.now();
        const avance = (Date.now() - hs.enZonaDesde) / PERMANENCIA_ZONA, an = document.getElementById("hs-anillo");
        if (an) an.style.setProperty("--p", Math.min(1, avance));
        if (avance >= 1) usarHerramienta(hs.agarrada);
      } else if (hs) { hs.enZonaDesde = null; const an = document.getElementById("hs-anillo"); if (an) an.style.setProperty("--p", 0); }
      if (M.izq) dibujarMano(octx, ov, M.izq, "#a855f7", "IZQ");
      if (M.der) dibujarMano(octx, ov, M.der, "#22c55e", "DER");
      if (pz.on) { octx.fillStyle = "#a855f7"; octx.font = "bold 13px sans-serif"; octx.fillText(hs && hs.agarrada ? "ARRASTRANDO" : "PELLIZCO", 8, 18); }
    }
    camRaf = requestAnimationFrame(ciclo);
  };
  ciclo();
}

/* ------------------------------ Eventos ------------------------------ */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion^='hs-']"); if (!b) return;
  const a = b.dataset.accion;
  if (a === "hs-iniciar") return iniciarSelHerr();
  if (!hs) return;
  if (a === "hs-camara") activarCamaraHerr();
  if (a === "hs-siguiente") siguienteTarea();
  if (a === "hs-simular") simularSelHerr(b.dataset.perfil);
  if (a === "hs-salir") { Voz.callar(); detenerCamara(); hs = null; ir("practicas"); }
});

/* ------------------ Catálogo de herramientas (aprendizaje) ------------------ */
function vCatalogoHerr() {
  return `${migas([["Mi panel", "curso"], ["Aprende 3D", "aprende"], ["Catálogo de herramientas"]])}
  <section class="tarjeta"><small class="muted">Material de aprendizaje</small><h1>Catálogo de herramientas</h1>
    <p class="muted">Pasa el cursor sobre una herramienta para girarla más rápido. Debajo está la tarea del taller en la que se usa, según los manuales.</p></section>
  <div class="catalogo">${HERRAMIENTAS.map(h => {
    const tareas = TAREAS_HERR.filter(x => x.correcta === h.id);
    return `<div class="cat-herr">${lienzoHerr(h.id)}<b>${esc(h.nombre)}</b>
      ${tareas.length ? tareas.map(x => `<small>${esc(x.explicacion)}</small><small class="muted">Fuente: ${esc(x.ref)}</small>`).join("") : `<small class="muted">Herramienta general de taller. En el simulador aparece como distractor: no es la indicada por el manual para las tareas evaluadas.</small>`}
    </div>`; }).join("")}</div>`;
}

function tarjetaSelHerr(t) {
  const h = (t.practicas || []).filter(x => x.practica === "h_sel"), u = h[h.length - 1];
  return `
  <div class="accion-card ${u && u.aprobado ? "hecha" : ""}">
    <div class="ac-ico ac-3d">${lienzoHerr("torquimetro")}</div>
    <div class="info"><small class="muted">Práctica evaluada · Herramientas</small><b>Elige la herramienta correcta</b>
      <small class="muted">${TAREAS_POR_SESION} tareas del taller con herramientas en 3D. Tómala con un pellizco (mano izquierda) o arrástrala con el mouse hasta la zona de trabajo. Se aprueba con ${pct(UMBRAL_PRACTICA)}.</small>
      ${u ? `<small>Último resultado: <b>${pct(u.calificacion)}</b> · ${u.aprobado ? "Aprobado" : "No aprobado"} · ${h.length} intento(s)</small>` : ""}
    </div>
    <div class="acciones">${u && u.aprobado ? `<span class="chip verde">Aprobada</span>` : ""}<button class="${u && u.aprobado ? "" : "primario"}" data-accion="hs-iniciar">${u ? "Practicar de nuevo" : "Empezar"}</button></div>
  </div>`;
}
