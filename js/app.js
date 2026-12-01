/* =====================================================================
   INTERFAZ (vistas). Sin frameworks: cada vista es una función que
   devuelve HTML. Los botones usan data-accion="..." para los eventos.
   ===================================================================== */

let db = Almacen.leer();
let estado = { vista: "inicio", examen: null, moduloAbierto: null, resultado: null };

const $app = () => document.getElementById("app");
const pct = p => Math.round(p * 100) + "%";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tecnico = () => db.tecnicos[db.actual] || null;
const guardar = () => Almacen.guardar(db);
function claseDominio(p) { return p >= UMBRAL.DOMINADO ? "verde" : p >= UMBRAL.DEBIL ? "ambar" : "rojo"; }
function barra(p, clase) { return `<div class="barra"><div class="relleno ${clase || claseDominio(p)}" style="width:${Math.max(2, p * 100)}%"></div></div>`; }
function num(n) { return `<span class="num-mod">${n}</span>`; }
function ir(vista, extra = {}) {
  if (typeof Guante !== "undefined") Guante.parar(); // al cambiar de pantalla, el guante deja de vibrar
  // al salir de una pantalla con cámara o animación 3D, se libera
  if (estado.vista === "inspeccion3d" && vista !== "inspeccion3d" && typeof salirExplorador === "function") salirExplorador();
  if (estado.vista === "selHerr" && vista !== "selHerr" && typeof hs !== "undefined" && hs) { detenerCamara(); hs = null; }
  estado = { ...estado, vista, ...extra }; render(); window.scrollTo(0, 0);
}
// Migas de pan: [["Mi panel", "curso"], ["Página actual"]]
function migas(items) {
  return `<nav class="migas" aria-label="Ubicación">${items.map(([txt, vista], i) => vista && i < items.length - 1
    ? `<button class="enlace" data-accion="ir" data-vista="${vista}">${esc(txt)}</button><span>/</span>` : `<b>${esc(txt)}</b>`).join("")}</nav>`;
}
// Pestaña activa del encabezado según la pantalla
const SECCION = { curso: "curso", modulo: "curso", resultado: "curso", examen: "curso", resultadoDiag: "curso",
  practicas: "practicas", practica: "practicas", guante: "practicas", selHerr: "practicas", resultadoPractica: "practicas",
  aprende: "aprende", inspeccion3d: "aprende", catalogoHerr: "aprende", reporte: "reporte" };

/* ------------------------------- Render ------------------------------ */
function render() {
  try { renderVista(); }
  catch (err) {
    console.error(err);
    $app().innerHTML = `<main><section class="tarjeta centro">
      <h1>Algo salió mal al mostrar esta pantalla</h1>
      <p class="muted">Puede deberse a datos guardados de una versión anterior. Puedes volver al inicio o borrar los datos guardados y empezar de nuevo.</p>
      <p class="muted"><small>Detalle técnico: ${esc(err.message)}</small></p>
      <div class="botones"><button data-accion="salir">Volver al inicio</button><button class="primario" data-accion="reiniciarTodo">Borrar datos y reiniciar</button></div>
    </section></main>`;
  }
}
function renderVista() {
  const t = tecnico();
  const vistas = { guante: vGuante, practicas: vPracticas, aprende: vAprende, catalogoHerr: vCatalogoHerr, selHerr: vSelHerr, inspeccion3d: vInspeccion3D, practica: vPractica, resultadoPractica: vResultadoPractica, inicio: vInicio, examen: vExamen, resultadoDiag: vResultadoDiag, curso: vCurso, modulo: vModulo, resultado: vResultado, reporte: vReporte };
  const cuerpo = (vistas[estado.vista] || vInicio)();
  const enExamen = estado.vista === "examen";
  $app().innerHTML = `
    <header class="top">
      <div class="franja"><div class="cont">
        <span class="franja-txt">Reto Técnicos del Mañana</span>
        ${t ? `<div class="franja-der">
          <button class="guante-btn ${Guante.conectado() ? "en-linea" : ""}" data-guante="conectar" data-guante-estado>${Guante.conectado() ? "Guante conectado" : "Conectar guante"}</button>
          <span class="usuario" title="Técnico activo"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="5" r="3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg> ${esc(t.nombre)}</span>
          <button class="sutil claro" data-accion="salir"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 2.5H3v11h3M10 5l3 3-3 3M13 8H6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg> Cambiar técnico</button>
        </div>` : ""}
      </div></div>
      <div class="barra-top"><div class="cont">
        <div class="marca" title="HapticBus Trainer · Entrenamiento adaptativo · ${esc(AREA)}"><img class="logo-volvo" src="img/volvo.png" alt="Volvo" width="122" height="12"><span class="marca-sep"></span><img class="logo-hb" src="img/hapticbus_emblema.png" alt="" height="40"><span class="nombre-hb"><b><i>Haptic</i><i class="azul">Bus</i></b><small>Trainer</small></span></div>
        ${t && t.curso && !enExamen ? `<nav><div class="tabs" role="tablist">${[["curso", "Mi panel"], ["practicas", "Prácticas"], ["aprende", "Aprende 3D"], ["reporte", "Reporte"]]
          .map(([v, txt]) => `<button role="tab" class="tab ${SECCION[estado.vista] === v ? "activa" : ""}" data-accion="ir" data-vista="${v}">${txt}</button>`).join("")}</div></nav>` : ""}
      </div></div>
    </header>
    <main>${cuerpo}</main>
    <footer class="pie"><div class="cont">
      <div class="pie-col"><b class="pie-marca">HapticBus Trainer</b><p>Entrenamiento adaptativo para técnicos de mantenimiento: diagnóstico con Knowledge Tracing, autobús y motor en 3D, control con las manos, realidad virtual y guante háptico.</p></div>
      <div class="pie-col"><b>Contenido</b><p>Basado en manuales oficiales de mantenimiento (Volvo, Freightliner, CCDET). Validar con un especialista antes de certificar.</p></div>
      <div class="pie-col"><b>Proyecto</b><p>Desarrollado para el reto Técnicos del Mañana. Proyecto académico: no es un sitio oficial de Volvo Group.</p></div>
    </div><div class="cont pie-legal">© ${new Date().getFullYear()} Equipo HapticBus Trainer</div></footer>`;
  if (estado.vista === "inspeccion3d") montarInspeccion3D();
  if (estado.vista === "selHerr") montarSelHerr();
  if (document.querySelector("canvas.herr3d")) herr3dArrancar();
  if (estado.vista === "guante") montarGuante();
  else if (estado.vista !== "guante" && typeof Guante !== "undefined") Guante.modo("HAPTICO"); // fuera de la pantalla del guante: solo pulsos
}

/* --------------------- Examen en pausa (volver y continuar) ---------- */
function tituloExamen(x) {
  return x.tipo === "diagnostico" ? "Examen diagnóstico" : x.tipo === "final" ? "Examen final" : `Examen del módulo ${numeroModulo(x.modulo)}: ${moduloPorId(x.modulo).nombre}`;
}
function bannerPausa() {
  const t = tecnico(); if (!t || !t.examenPausado) return "";
  const x = t.examenPausado;
  return `<div class="pausa"><div><b>Tienes un examen en pausa</b><span>${esc(tituloExamen(x))} · vas en la pregunta ${x.i + 1} de ${x.preguntas.length}. Tus respuestas anteriores están guardadas.</span></div>
    <button class="primario" data-accion="reanudar">Continuar examen</button></div>`;
}
// Guarda el examen en curso para poder volver a las lecciones o videos y continuar después
function pausarExamen() {
  const ex = estado.examen, t = tecnico();
  if (!ex || !t) return;
  if (ex.feedback && avanzar()) { terminarExamen(true); return; }
  t.examenPausado = { id: ex.id, tipo: ex.tipo, modulo: ex.modulo, preguntas: ex.preguntas.map(p => p.id), ordenes: ex.ordenes, i: ex.i, antes: ex.antes };
  estado.examen = null;
  guardar();
}
function reanudarExamen() {
  const t = tecnico(), x = t.examenPausado; if (!x) return;
  estado.examen = { ...x, preguntas: x.preguntas.map(preguntaPorId), sel: null, seguro: null, feedback: false, ultima: null, inicio: Date.now() };
  delete t.examenPausado; guardar();
  ir("examen");
}

/* ------------------------------- Inicio ------------------------------ */
function vInicio() {
  const lista = Object.values(db.tecnicos);
  return `
  <section class="hero hero-hb">
    <div>
      <span class="etiqueta">Área evaluada: ${esc(AREA)}</span>
      <h1>Cada técnico, su propio curso.</h1>
      <p>Un examen diagnóstico corto mide qué dominas. El algoritmo de <b>Knowledge Tracing</b> arma un curso de 9 módulos solo para ti y se ajusta con cada examen.</p>
    </div>
    <img class="hero-logo" src="img/hapticbus.jpg" alt="HapticBus Trainer · Capacita, practica, soluciona">
  </section>
  <section class="datos" aria-label="Datos sobre HapticBus Trainer">
    <h2 class="datos-tit">Datos sobre HapticBus Trainer</h2>
    <div class="datos-grid">
      <div><b>9</b><span>módulos de mantenimiento</span></div>
      <div><b>18</b><span>competencias evaluadas</span></div>
      <div><b>54</b><span>preguntas basadas en manuales</span></div>
      <div><b>9</b><span>secciones del autobús en 3D</span></div>
    </div>
  </section>
  <div class="grid2">
    <form class="tarjeta" data-form="registro">
      <h2>Nuevo técnico</h2>
      <label>Nombre completo<input name="nombre" required placeholder="Ej. Juan Pérez"></label>
      <label>Número de empleado<input name="numero" required placeholder="Ej. T-1024"></label>
      <label>Taller / sucursal<input name="taller" placeholder="Ej. Tultitlán"></label>
      <button class="primario" type="submit">Comenzar examen diagnóstico</button>
    </form>
    <div class="tarjeta">
      <h2>Técnicos registrados</h2>
      ${lista.length ? lista.map(t => `
        <div class="fila-tec">
          <div><b>${esc(t.nombre)}</b><small>${esc(t.id)} · ${esc(t.taller || "—")}</small></div>
          <div class="fila-der">${t.diagnostico ? `<span class="chip ${claseDominio(dominioGlobal(t))}">${pct(dominioGlobal(t))}</span>` : `<span class="chip">Sin diagnóstico</span>`}
          <button data-accion="seleccionar" data-id="${esc(t.id)}">Abrir</button></div>
        </div>`).join("") : `<p class="muted">Aún no hay técnicos. Registra el primero.</p>`}
      ${lista.length ? `<button class="sutil peligro" data-accion="borrarTodo">Borrar todos los datos</button>` : ""}
    </div>
  </div>
  <section class="mosaico" aria-label="Qué incluye HapticBus Trainer">
    <div class="tile foto" style="background-image:url(img/tile_motor.jpg)"><span class="tile-tit">Motor diésel en 3D</span></div>
    <div class="tile foto" style="background-image:url(img/tile_susp.jpg)"><span class="tile-tit">Guías por componente</span></div>
    <div class="tile oscuro"><small>Hardware</small><span class="tile-tit">Control con las manos y guante háptico</span></div>
    <div class="tile foto grande" style="background-image:url(img/tile_bus.jpg)"><span class="tile-tit">Autobús en 3D y realidad virtual</span></div>
    <div class="tile noticia"><small>Novedad</small><span class="tile-tit">Pregúntale a HapticBus: respuestas por voz, manos libres</span></div>
  </section>
  <div class="pasos">
    <div><b>1</b>Examen diagnóstico<small>9 preguntas, una por módulo</small></div>
    <div><b>2</b>Curso personalizado<small>9 módulos en tu orden y nivel</small></div>
    <div><b>3</b>Examen por módulo<small>Enfocado en tus temas débiles</small></div>
    <div><b>4</b>Examen final y reporte<small>Dictamen y plan de desarrollo en PDF</small></div>
  </div>`;
}

/* ------------------------------- Exámenes ---------------------------- */
// tipo: "diagnostico" | "modulo" | "final"
function iniciarExamen(tipo, idModulo) {
  const t = tecnico();
  delete t.examenPausado;
  if (tipo === "diagnostico") { // empezar limpio si quedó uno a medias
    const limpio = nuevoTecnico(t.nombre, t.id, t.taller);
    Object.assign(t, { kc: limpio.kc, vistas: {}, respuestas: [], historial: [], practicas: [], curso: null, modulos: {}, final: null, diagnostico: null });
  }
  const preguntas = tipo === "diagnostico" ? armarDiagnostico(t) : tipo === "final" ? armarExamenFinal(t) : armarExamenModulo(t, idModulo);
  const rnd = siguienteRnd(t);
  const n = t.historial.length + 1;
  const id = tipo === "diagnostico" ? "D" : tipo === "final" ? `F:${n}` : `M:${idModulo}:${n}`;
  const antes = {}; TEMAS.forEach(x => antes[x.id] = t.kc[x.id].p);
  estado.examen = { id, tipo, modulo: idModulo, preguntas, ordenes: preguntas.map(() => barajar([0, 1, 2, 3], rnd)), i: 0, sel: null, seguro: null, feedback: false, ultima: null, inicio: Date.now(), antes };
  guardar();
  ir("examen");
}

function vExamen() {
  const ex = estado.examen, p = ex.preguntas[ex.i], tema = temaPorId(p.tema), mod = moduloPorId(tema.modulo);
  const titulo = ex.tipo === "diagnostico" ? "Examen diagnóstico" : ex.tipo === "final" ? "Examen final" : `Examen del módulo ${numeroModulo(mod.id)}`;
  const volver = ex.tipo === "modulo" ? `<button class="sutil" data-accion="pausar" data-destino="modulo">&larr; Volver a las lecciones y videos del módulo</button>`
    : ex.tipo === "final" ? `<button class="sutil" data-accion="pausar" data-destino="curso">&larr; Volver a mi panel</button>`
    : `<button class="sutil" data-accion="pausar" data-destino="inicio">&larr; Salir</button>`;
  return `
  <div class="examen">
    <div class="barra-volver">${volver}<small class="muted">Tu avance se guarda y puedes continuar después.</small></div>
    <div class="ex-cab">
      <div><small class="muted">${titulo}</small><h3>Pregunta ${ex.i + 1} de ${ex.preguntas.length}</h3></div>
      <span class="chip">Módulo ${numeroModulo(mod.id)} · ${esc(mod.nombre)}</span>
    </div>
    <div class="progreso"><div style="width:${(ex.i / ex.preguntas.length) * 100}%"></div></div>
    <div class="tarjeta pregunta">
      <p class="texto">${esc(p.texto)}</p>
      <div class="opciones">
        ${ex.ordenes[ex.i].map((idx, k) => {
          let cls = ex.sel === idx ? "sel" : "";
          if (ex.feedback) cls = idx === p.correcta ? "ok" : (ex.sel === idx ? "mal" : "");
          return `<button class="opcion ${cls}" data-accion="opcion" data-idx="${idx}" ${ex.feedback ? "disabled" : ""}><span>${"ABCD"[k]}</span>${esc(p.opciones[idx])}</button>`;
        }).join("")}
      </div>
      ${!ex.feedback ? `
      <div class="seguridad">
        <span>¿Qué tan seguro estás de tu respuesta?</span>
        <div>
          <button class="${ex.seguro === true ? "sel" : ""}" data-accion="seguro" data-v="1">Estoy seguro</button>
          <button class="${ex.seguro === false ? "sel" : ""}" data-accion="seguro" data-v="0">No estoy seguro</button>
        </div>
      </div>
      <button class="primario ancho" data-accion="responder" ${ex.sel === null || ex.seguro === null ? "disabled" : ""}>Responder</button>`
      : `
      <div class="feedback ${ex.ultima ? "ok" : "mal"}">
        <b>${ex.ultima ? "Correcto" : (ex.seguro ? "Incorrecto, y estabas seguro: es lo más importante de corregir" : "Incorrecto")}</b>
        <p>${esc(p.explicacion)}</p>
        <small class="muted">Fuente: ${esc(p.ref)}</small>
      </div>
      <button class="primario ancho" data-accion="siguiente">${ex.i + 1 < ex.preguntas.length ? "Siguiente" : "Ver resultados"}</button>`}
    </div>
    ${ex.tipo !== "modulo" ? `<p class="muted centro">En este examen no se muestran las respuestas correctas, para medir el nivel real.</p>` : ""}
    <div class="modo-prueba">
      <span>Modo prueba: responder el resto automáticamente como</span>
      ${Object.entries(PERFILES).map(([k, v]) => `<button data-accion="simular" data-perfil="${k}">${v.nombre}</button>`).join("")}
    </div>
  </div>`;
}

function responder(elegida, seguro) {
  const ex = estado.examen, t = tecnico(), p = ex.preguntas[ex.i];
  const ms = Date.now() - ex.inicio;
  // En el diagnóstico y el final solo se MIDE; en los de módulo se aprende con la retroalimentación.
  ex.ultima = registrarRespuesta(t, p, elegida, seguro, ex.id, ex.tipo === "modulo", ms);
  guardar();
}
function avanzar() {
  const ex = estado.examen;
  if (ex.i + 1 < ex.preguntas.length) { Object.assign(ex, { i: ex.i + 1, sel: null, seguro: null, feedback: false, inicio: Date.now() }); return false; }
  return true;
}
function simular(perfil) {
  const ex = estado.examen, t = tecnico(), rnd = siguienteRnd(t);
  if (ex.feedback) { if (avanzar()) return terminarExamen(); }
  while (true) {
    const r = respuestaSimulada(perfil, ex.preguntas[ex.i], rnd);
    ex.seguro = r.seguro; ex.inicio = Date.now() - Math.round(8000 + rnd() * 20000);
    responder(r.elegida, r.seguro);
    if (avanzar()) break;
  }
  terminarExamen();
}

function terminarExamen(silencioso) {
  const ex = estado.examen, t = tecnico();
  const res = resumenExamen(t, ex.id);
  const fecha = new Date().toISOString();
  let nombre, aprobado = null;
  if (ex.tipo === "diagnostico") {
    inferirNoObservados(t);
    const dominioModulos = {}; MODULOS.forEach(m => dominioModulos[m.id] = dominioModulo(t, m.id));
    const dominioTemas = {}; TEMAS.forEach(x => dominioTemas[x.id] = t.kc[x.id].p);
    t.diagnostico = { calificacion: res.calificacion, aciertos: res.aciertos, total: res.total, fecha, dominioModulos, dominioTemas, dominioGlobal: dominioGlobal(t), peligrosos: res.peligrosos };
    nombre = "Examen diagnóstico";
    generarCurso(t);
  }
  if (ex.tipo === "modulo") {
    const reg = t.modulos[ex.modulo];
    aprobado = res.calificacion >= UMBRAL.APROBAR_MODULO;
    reg.intentos.push({ calificacion: res.calificacion, fecha, peligrosos: res.peligrosos });
    if (aprobado) reg.estado = "aprobado";
    nombre = `Módulo ${numeroModulo(ex.modulo)}: ${moduloPorId(ex.modulo).nombre}`;
    generarCurso(t); // la ruta se re-ordena con el nuevo dominio
  }
  if (ex.tipo === "final") {
    aprobado = res.calificacion >= UMBRAL.APROBAR_FINAL;
    t.final = { calificacion: res.calificacion, aciertos: res.aciertos, total: res.total, fecha, aprobado, peligrosos: res.peligrosos };
    nombre = "Examen final";
  }
  t.historial.push({ id: ex.id, tipo: ex.tipo, nombre, fecha, ...res, aprobado });
  guardar();
  estado.resultado = { tipo: ex.tipo, modulo: ex.modulo, ...res, aprobado, antes: ex.antes };
  estado.examen = null;
  if (!silencioso) ir(ex.tipo === "diagnostico" ? "resultadoDiag" : "resultado");
}

// Modo prueba: completa todos los módulos pendientes con un perfil simulado
function simularCurso(perfil) {
  const t = tecnico();
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    t.curso.orden.filter(id => t.modulos[id].estado !== "aprobado").forEach(id => {
      const preguntas = armarExamenModulo(t, id), rnd = siguienteRnd(t);
      const n = t.historial.length + 1;
      const antes = {}; TEMAS.forEach(x => antes[x.id] = t.kc[x.id].p);
      estado.examen = { id: `M:${id}:${n}`, tipo: "modulo", modulo: id, preguntas, i: 0, antes };
      preguntas.forEach(p => { const r = respuestaSimulada(perfil, p, rnd); registrarRespuesta(t, p, r.elegida, r.seguro, estado.examen.id, true, Math.round(8000 + rnd() * 20000)); });
      t.modulos[id].leido = true;
      terminarExamen(true);
    });
  }
  guardar(); ir("curso");
}

/* ------------------------- Resultado diagnóstico --------------------- */
function vResultadoDiag() {
  const t = tecnico(), d = t.diagnostico, fd = fortalezasYDebilidades(t);
  return `
  <section class="tarjeta">
    <small class="muted">Resultado del examen diagnóstico</small>
    <h1>${esc(t.nombre)}</h1>
    <div class="kpis">
      <div><small>Calificación</small><b>${pct(d.calificacion)}</b><small>${d.aciertos} de ${d.total} correctas</small></div>
      <div><small>Dominio estimado (BKT)</small><b>${pct(d.dominioGlobal)}</b><small>Nivel ${nivelCompetencia(d.dominioGlobal)}</small></div>
      <div><small>Errores con exceso de confianza</small><b class="${d.peligrosos ? "txt-rojo" : ""}">${d.peligrosos}</b><small>Falló estando seguro</small></div>
    </div>
    <h3>Dominio estimado por módulo</h3>
    ${MODULOS.map((m, i) => `<div class="fila-barra"><span>${num(i + 1)} ${esc(m.nombre)}</span>${barra(d.dominioModulos[m.id])}<b>${pct(d.dominioModulos[m.id])}</b></div>`).join("")}
    <div class="grid2 mt">
      <div class="caja verde"><h3>Puntos fuertes</h3>${listaTemas(fd.fortalezas, "Aún no hay temas dominados. El curso te llevará ahí.")}</div>
      <div class="caja rojo"><h3>Puntos a mejorar</h3>${listaTemas(fd.mejorar.slice(0, 6), "Sin temas débiles.")}</div>
    </div>
    ${fd.peligrosos.length ? `<div class="alerta"><b>Atención:</b> respondiste con seguridad pero de forma incorrecta en: ${fd.peligrosos.map(x => esc(x.nombre)).join(", ")}. Estos temas tienen prioridad en tu curso.</div>` : ""}
    <button class="primario ancho mt" data-accion="ir" data-vista="curso">Ver mi panel y mi curso personalizado</button>
  </section>`;
}
function listaTemas(lista, vacio) {
  if (!lista.length) return `<p class="muted">${vacio}</p>`;
  return `<ul class="temas">${lista.map(x => `<li><span>${esc(x.nombre)}</span><b class="txt-${claseDominio(x.p)}">${pct(x.p)}</b></li>`).join("")}</ul>`;
}

/* ------------------------------- Curso ------------------------------- */
function razonModulo(t, m) {
  const p = dominioModulo(t, m.id), r = [];
  if (peligrososModulo(t, m)) r.push("errores con exceso de confianza");
  if (m.critico) r.push("módulo crítico de seguridad");
  r.push(p < 0.45 ? "dominio bajo" : p < UMBRAL.DOMINADO ? "dominio medio" : "ya lo dominas: solo repaso");
  return r.join(" · ");
}
/* Etapas del proceso y "siguiente paso" recomendado */
function etapas(t) {
  const aprobados = MODULOS.filter(m => t.modulos[m.id].estado === "aprobado").length;
  const pend = practicasPendientes(t), nPr = PRACTICAS.filter(pr => !pr.oculta).length + new Set(PRACTICAS.filter(p => p.oculta && p.grupo).map(p => p.grupo)).size;
  return [
    { id: "diag", nombre: "Diagnóstico", hecho: !!t.diagnostico, detalle: t.diagnostico ? pct(t.diagnostico.calificacion) : "" },
    { id: "mod", nombre: "Módulos", hecho: aprobados === MODULOS.length, detalle: `${aprobados}/${MODULOS.length}` },
    { id: "prac", nombre: "Prácticas", hecho: pend.length === 0, detalle: `${nPr - pend.length}/${nPr}` },
    { id: "final", nombre: "Examen final", hecho: !!(t.final && t.final.aprobado), detalle: t.final ? pct(t.final.calificacion) : "" },
    { id: "rep", nombre: "Reporte", hecho: !!(t.final && t.final.aprobado && pend.length === 0), detalle: "PDF" }
  ];
}
function stepper(t) {
  const E = etapas(t), actual = E.findIndex(e => !e.hecho);
  return `<ol class="stepper">${E.map((e, i) => `<li class="${e.hecho ? "hecho" : i === actual ? "actual" : ""}"><span class="bola">${e.hecho ? "&#10003;" : i + 1}</span><b>${e.nombre}</b><small>${e.detalle}</small></li>`).join("")}</ol>`;
}
function siguientePaso(t) {
  if (t.examenPausado) return { titulo: "Termina tu examen en pausa", texto: `${tituloExamen(t.examenPausado)}: vas en la pregunta ${t.examenPausado.i + 1} de ${t.examenPausado.preguntas.length}.`, boton: `<button class="primario grande" data-accion="reanudar">Continuar examen</button>` };
  const sig = t.curso.orden.find(id => t.modulos[id].estado !== "aprobado");
  if (sig) { const m = moduloPorId(sig); return { titulo: `Módulo ${numeroModulo(sig)}: ${m.nombre}`, texto: `Es el siguiente en tu ruta personalizada (${razonModulo(t, m)}). Lee las lecciones y presenta el examen del módulo.`, boton: `<button class="primario grande" data-accion="abrirModulo" data-id="${sig}">Abrir módulo</button>` }; }
  const pend = practicasPendientes(t);
  if (pend.length) return { titulo: "Completa tus prácticas", texto: `Te falta aprobar: ${pend.join(", ")}.`, boton: `<button class="primario grande" data-accion="ir" data-vista="practicas">Ir a Prácticas</button>` };
  if (!(t.final && t.final.aprobado)) return { titulo: "Presenta el examen final", texto: `${MODULOS.length * CONFIG.FINAL_POR_MODULO} preguntas de los ${MODULOS.length} módulos. Se aprueba con ${pct(UMBRAL.APROBAR_FINAL)}.`, boton: `<button class="primario grande" data-accion="final">Presentar examen final</button>` };
  return { titulo: "Proceso completo", texto: "Descarga tu reporte de competencias en PDF.", boton: `<button class="primario grande" data-accion="ir" data-vista="reporte">Ver reporte</button>` };
}
function vCurso() {
  const t = tecnico(), c = t.curso;
  const aprobados = MODULOS.filter(m => t.modulos[m.id].estado === "aprobado").length;
  const minutos = c.orden.filter(id => t.modulos[id].estado !== "aprobado").reduce((s, id) => s + NIVELES[c.niveles[id]].minutos * 2, 0);
  const siguienteId = c.orden.find(id => t.modulos[id].estado !== "aprobado");
  const finalListo = aprobados === MODULOS.length || t.finalDesbloqueado;
  const sp = siguientePaso(t);
  return `
  <section class="tarjeta panel-cab">
    <div class="curso-cab">
      <div><small class="muted">Hola, ${esc(t.nombre.split(" ")[0])} · curso personalizado ${esc(c.codigo)}</small><h1>Mi panel</h1></div>
      <div class="kpis compacto">
        <div><small>Dominio actual</small><b>${pct(dominioGlobal(t))}</b></div>
        <div><small>Módulos aprobados</small><b>${aprobados}/${MODULOS.length}</b></div>
        <div><small>Tiempo restante aprox.</small><b>${minutos} min</b></div>
      </div>
    </div>
    ${stepper(t)}
  </section>
  <section class="siguiente-paso">
    <div><small>Tu siguiente paso</small><h2>${esc(sp.titulo)}</h2><p>${esc(sp.texto)}</p></div>
    ${sp.boton}
  </section>

  <h2 class="seccion-tit" id="sec-modulos"><span>1</span> Módulos de tu ruta <small class="muted">ordenados para ti: primero lo que más necesitas</small></h2>
  <div class="ruta">
    ${c.orden.map((id, i) => {
      const m = moduloPorId(id), reg = t.modulos[id], niv = NIVELES[c.niveles[id]], p = dominioModulo(t, id);
      const aprobado = reg.estado === "aprobado", esSig = id === siguienteId;
      return `
      <div class="modulo-card ${aprobado ? "aprobado" : ""} ${esSig ? "siguiente" : ""}">
        <div class="paso">${aprobado ? "&#10003;" : i + 1}</div>
        <div class="info">
          <div class="titulo"><small class="muted">Módulo ${numeroModulo(id)}</small><b>${esc(m.nombre)}</b> ${esSig ? `<span class="chip azul">Siguiente</span>` : ""}</div>
          <small class="muted">${aprobado ? "Aprobado" : razonModulo(t, m)}</small>
          <div class="fila-barra mini">${barra(p)}<b>${pct(p)}</b></div>
        </div>
        <div class="acciones">
          <span class="chip ${niv.clase}">${niv.nombre}</span>
          <button class="${esSig ? "primario" : ""}" data-accion="abrirModulo" data-id="${id}">${aprobado ? "Repasar" : "Abrir"}</button>
        </div>
      </div>`;
    }).join("")}
  </div>

  <div class="grid2 mt">
    <div>
      <h2 class="seccion-tit"><span>2</span> Prácticas <small class="muted">evaluadas</small></h2>
      <div class="mini-card"><p class="muted">Escenario de taller con un autobús diésel y selección de herramientas en 3D. Cuentan para tu dictamen.</p>
        ${(() => { const pend = practicasPendientes(t); return pend.length ? `<p>Pendientes: <b>${pend.map(esc).join(", ")}</b></p>` : `<p class="txt-verde"><b>Todas aprobadas</b></p>`; })()}
        <button class="${siguienteId ? "" : "primario"}" data-accion="ir" data-vista="practicas">Ver prácticas</button></div>
    </div>
    <div>
      <h2 class="seccion-tit"><span>+</span> Aprende en 3D <small class="muted">sin calificación</small></h2>
      <div class="mini-card"><p class="muted">Divide el autobús en sus 9 secciones con sus guías de mantenimiento, desarma el motor y revisa el catálogo de herramientas en 3D.</p>
        <div class="botones-mini"><button class="primario" data-accion="v3d-bus-iniciar">Autobús 3D</button><button data-accion="v3d-iniciar">Motor 3D</button><button data-accion="ir" data-vista="catalogoHerr">Herramientas</button></div></div>
    </div>
  </div>

  <h2 class="seccion-tit"><span>3</span> Examen final</h2>
  <div class="modulo-card final ${finalListo ? "" : "bloqueado"}">
    <div class="paso">F</div>
    <div class="info"><b>Examen final</b><small class="muted">${MODULOS.length * CONFIG.FINAL_POR_MODULO} preguntas de los ${MODULOS.length} módulos. Se aprueba con ${pct(UMBRAL.APROBAR_FINAL)}.</small>
      ${t.final ? `<small>Último resultado: <b>${pct(t.final.calificacion)}</b> · ${t.final.aprobado ? "Aprobado" : "No aprobado"}</small>` : ""}
    </div>
    <div class="acciones">
      ${finalListo ? `<button class="primario" data-accion="final">Presentar examen final</button>`
      : `<span class="chip">Se desbloquea al aprobar los ${MODULOS.length} módulos</span><button class="sutil" data-accion="desbloquear">Modo demo: desbloquear</button>`}
    </div>
  </div>
  ${aprobados < MODULOS.length ? `<details class="modo-prueba"><summary>Modo prueba (para la demostración)</summary>
    <span>Completar los módulos pendientes como</span>
    ${Object.entries(PERFILES).map(([k, v]) => `<button data-accion="simularCurso" data-perfil="${k}">${v.nombre}</button>`).join("")}
  </details>` : ""}`;
}

/* ------------------------------ Prácticas ---------------------------- */
function vPracticas() {
  const t = tecnico(), pend = practicasPendientes(t);
  return `${migas([["Mi panel", "curso"], ["Prácticas"]])}
  <section class="tarjeta">
    <small class="muted">Módulo práctico · cuenta para tu dictamen</small><h1>Prácticas</h1>
    <p class="muted">Aplica lo aprendido en situaciones del taller. Cada decisión actualiza tu dominio (Knowledge Tracing) y aparece en tu reporte.</p>
    ${pend.length ? `<p>Te falta aprobar: <b>${pend.map(esc).join(", ")}</b>.</p>` : `<p class="txt-verde"><b>Todas tus prácticas están aprobadas.</b></p>`}
  </section>
  <div class="ruta">${tarjetaPractica(t)}${tarjetaSelHerr(t)}${tarjetaGuante()}</div>
  <p class="muted centro mt">¿Quieres repasar antes? Abre <button class="enlace" data-accion="ir" data-vista="aprende">Aprende 3D</button> para ver el motor y las herramientas sin calificación.</p>`;
}

/* ------------------------------- Aprende ----------------------------- */
function vAprende() {
  const t = tecnico();
  return `${migas([["Mi panel", "curso"], ["Aprende 3D"]])}
  <section class="tarjeta">
    <small class="muted">Material de aprendizaje · sin calificación</small><h1>Aprende en 3D</h1>
    <p class="muted">Explora a tu ritmo. Nada de esta sección cuenta para tu calificación.</p>
  </section>
  <div class="ruta">
    ${tarjetaBus(t)}
    ${tarjetaExplorador(t)}
    <div class="accion-card">
      <div class="ac-ico ac-3d">${lienzoHerr("multimetro")}</div>
      <div class="info"><small class="muted">Aprende · material de consulta</small><b>Catálogo de herramientas</b>
        <small class="muted">Las ${HERRAMIENTAS.length} herramientas del simulador en 3D, con la tarea en la que se usa cada una y su fuente en el manual.</small></div>
      <div class="acciones"><button class="primario" data-accion="ir" data-vista="catalogoHerr">Ver catálogo</button></div>
    </div>
  </div>`;
}

/* ------------------------------- Módulo ------------------------------ */
function vReferencias(refs) {
  return `<div class="refs"><h4>Material de referencia</h4>
    ${refs.map(r => `<div class="ref ${r.local ? "local" : ""}">
      <span class="chip tipo-${esc(r.tipo).toLowerCase()}">${esc(r.tipo)}</span>
      <div>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.titulo)}</a>` : `<b>${esc(r.titulo)}</b>`}<small class="muted">${esc(r.fuente)}</small></div>
    </div>`).join("")}</div>`;
}
function vModulo() {
  const t = tecnico(), m = moduloPorId(estado.moduloAbierto), reg = t.modulos[m.id], niv = NIVELES[t.curso.niveles[m.id]];
  const pausadoAqui = t.examenPausado && t.examenPausado.tipo === "modulo" && t.examenPausado.modulo === m.id;
  return `${bannerPausa()}
  ${migas([["Mi panel", "curso"], [`Módulo ${numeroModulo(m.id)}: ${m.nombre}`]])}
  <section class="tarjeta">
    <div class="curso-cab">
      <div><small class="muted">Módulo ${numeroModulo(m.id)} · nivel ${niv.nombre}</small><h1>${esc(m.nombre)}</h1><p class="muted">${esc(m.descripcion)}</p>
      <p class="muted"><b>Área del estándar de competencia:</b> ${m.areas.map(a => esc(AREAS_ESTANDAR[a - 1].n + ". " + AREAS_ESTANDAR[a - 1].nombre)).join(" · ")}</p></div>
      <div class="kpis compacto"><div><small>Tu dominio</small><b class="txt-${claseDominio(dominioModulo(t, m.id))}">${pct(dominioModulo(t, m.id))}</b></div>
      <div><small>Intentos</small><b>${reg.intentos.length}</b></div></div>
    </div>
    <p class="nota">El contenido se ajusta a tu dominio en cada tema: más profundidad donde lo necesitas y solo los puntos clave en lo que ya sabes.</p>
    <div class="indice-mod"><span class="muted">En este módulo:</span> ${m.temas.map((x, i) => `<a href="#tema-${i + 1}">Tema ${i + 1}. ${esc(x.nombre)}</a>`).join("")}<a href="#examen-mod">Examen del módulo</a>
      ${partesDeModulo(m.id).length ? `<button class="sutil" data-accion="v3d-iniciar" data-parte="${partesDeModulo(m.id)[0]}">Ver las partes en el motor 3D</button>` : ""}</div>
  </section>
  ${m.temas.map((tema, i) => {
    const p = t.kc[tema.id].p, nivel = nivelPorDominio(p), L = tema.leccion;
    const puntos = nivel === "repaso" ? L.puntos.slice(0, 2) : L.puntos;
    return `
    <article class="tarjeta leccion" id="tema-${i + 1}">
      <div class="lec-cab"><h2>Tema ${i + 1}. ${esc(tema.nombre)}</h2><div><span class="chip ${NIVELES[nivel].clase}">${NIVELES[nivel].nombre}</span> <span class="chip">Dominio ${pct(p)}</span></div></div>
      <p class="resumen">${esc(L.resumen)}</p>
      <ul>${puntos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      ${nivel === "intensivo" ? `<div class="caja azul"><b>Caso en el taller</b><p>${esc(L.ejemplo)}</p></div>` : ""}
      ${nivel !== "repaso" ? `<div class="caja rojo"><b>Error común</b><p>${esc(L.error)}</p></div>` : ""}
      ${t.kc[tema.id].peligrosos ? `<div class="alerta">Fallaste en este tema estando seguro (${t.kc[tema.id].peligrosos} ${t.kc[tema.id].peligrosos === 1 ? "vez" : "veces"}). Revísalo con atención.</div>` : ""}
      ${vReferencias(tema.referencias)}
    </article>`;
  }).join("")}
  <section class="tarjeta centro" id="examen-mod">
    <h2>Examen del módulo</h2>
    <p class="muted">${CONFIG.PREGUNTAS_EXAMEN_MODULO} preguntas elegidas según tus temas más débiles. Se aprueba con ${pct(UMBRAL.APROBAR_MODULO)}.</p>
    ${reg.intentos.length ? `<p>Intentos: ${reg.intentos.map(x => `<span class="chip ${x.calificacion >= UMBRAL.APROBAR_MODULO ? "verde" : "rojo"}">${pct(x.calificacion)}</span>`).join(" ")}</p>` : ""}
    ${pausadoAqui ? `<button class="primario" data-accion="reanudar">Continuar examen (pregunta ${t.examenPausado.i + 1} de ${t.examenPausado.preguntas.length})</button>
      <button class="sutil" data-accion="examenModulo" data-id="${m.id}">Empezar uno nuevo</button>`
    : `<button class="primario" data-accion="examenModulo" data-id="${m.id}">Presentar examen</button>`}
  </section>`;
}

/* ------------------------------ Resultado ---------------------------- */
function vResultado() {
  const r = estado.resultado, t = tecnico();
  const temas = r.tipo === "modulo" ? moduloPorId(r.modulo).temas : TEMAS;
  const titulo = r.tipo === "final" ? "Examen final" : `Módulo ${numeroModulo(r.modulo)}: ${moduloPorId(r.modulo).nombre}`;
  return `
  <section class="tarjeta centro">
    <small class="muted">${esc(titulo)}</small>
    <div class="sello ${r.aprobado ? "verde" : "rojo"}">${pct(r.calificacion)}</div>
    <h1>${r.aprobado ? "Aprobado" : "Aún no aprobado"}</h1>
    <p class="muted">${r.aciertos} de ${r.total} correctas${r.peligrosos ? ` · <b class="txt-rojo">${r.peligrosos} error(es) con exceso de confianza</b>` : ""}</p>
    ${!r.aprobado && r.tipo === "modulo" ? `<p>Repasa los temas y vuelve a intentarlo: el nuevo examen trae preguntas distintas, enfocadas en lo que te falta.</p>` : ""}
  </section>
  <section class="tarjeta">
    <h3>Cómo cambió tu dominio (Knowledge Tracing)</h3>
    ${temas.map(x => `<div class="fila-barra"><span>${esc(x.nombre)}</span>${barra(t.kc[x.id].p)}<b>${pct(r.antes[x.id])} &rarr; ${pct(t.kc[x.id].p)}</b></div>`).join("")}
  </section>
  <div class="centro botones">
    ${r.tipo === "modulo" && !r.aprobado ? `<button data-accion="abrirModulo" data-id="${r.modulo}">Repasar el módulo</button><button class="primario" data-accion="examenModulo" data-id="${r.modulo}">Reintentar</button>` : ""}
    <button ${r.tipo === "modulo" && r.aprobado ? `class="primario"` : ""} data-accion="ir" data-vista="curso">Ir a mi panel</button>
    ${r.tipo === "final" ? `<button class="primario" data-accion="ir" data-vista="reporte">Ver reporte y descargar PDF</button>` : ""}
  </div>`;
}

/* ------------------------------- Reporte ----------------------------- */
function vReporte() {
  const t = tecnico(), A = analizarTecnico(t);
  const cal = A.calibracion;
  return `${bannerPausa()}
  <section class="tarjeta">
    <div class="curso-cab">
      <div><small class="muted">Reporte de evaluación de competencias técnicas · ${esc(AREA)}</small><h1>${esc(t.nombre)}</h1>
      <p class="muted">No. empleado ${esc(t.id)} · ${esc(t.taller || "—")} · Folio ${esc(t.curso.codigo)}</p></div>
      <button class="primario" data-accion="pdf">Descargar reporte PDF</button>
    </div>
    <div class="dictamen ${A.dictamen.clave}"><small>Dictamen</small><b>${A.dictamen.texto}</b><span>${esc(A.dictamen.detalle)}</span></div>
    <h3>Resumen ejecutivo</h3>
    ${A.resumen.map(x => `<p>${esc(x)}</p>`).join("")}
    <div class="kpis cinco">${A.kpis.map(k => `<div><small>${esc(k[0])}</small><b>${esc(k[1])}</b><small>${esc(k[2] || "")}</small></div>`).join("")}</div>
  </section>
  <section class="tarjeta">
    <h3>Resultados por módulo</h3>
    <div class="tabla-scroll"><table>
      <tr><th>#</th><th>Módulo</th><th>Nivel asignado</th><th>Dominio inicial</th><th>Dominio actual</th><th>Variación</th><th>Intentos</th><th>Mejor calif.</th><th>Estado</th></tr>
      ${A.modulos.map(m => `<tr><td>${m.n}</td><td>${esc(m.nombre)}</td><td>${esc(m.nivel)}</td><td>${pct(m.inicial)}</td><td><b class="txt-${claseDominio(m.actual)}">${pct(m.actual)}</b></td><td>${m.variacion >= 0 ? "+" : ""}${Math.round(m.variacion * 100)} pp</td><td>${m.intentos}</td><td>${m.mejor == null ? "—" : pct(m.mejor)}</td><td>${esc(m.estado)}</td></tr>`).join("")}
    </table></div>
  </section>
  ${vPracticaReporte(t)}
  <section class="tarjeta">
    <h3>Alineación con el estándar de competencia (Ingeniero Experto en mantenimiento diésel)</h3>
    <div class="tabla-scroll"><table><tr><th>Área del estándar</th><th>Módulos que la evalúan</th><th>Dominio</th><th>Estado</th></tr>
    ${A.areas.map(a => `<tr><td>${a.n}. ${esc(a.nombre)}</td><td>${a.modulos.length ? a.modulos.map(n => "Módulo " + n).join(", ") : "—"}</td><td>${a.p == null ? "—" : `<b class="txt-${claseDominio(a.p)}">${pct(a.p)}</b>`}</td><td>${esc(a.estado)}</td></tr>`).join("")}</table></div>
  </section>
  <section class="tarjeta">
    <h3>Calibración de confianza</h3>
    <p class="muted">Compara lo que el técnico declaró (seguro / no seguro) con el resultado real de sus ${cal.total} respuestas. Índice de calibración: <b>${pct(cal.indice)}</b>.</p>
    <div class="matriz">
      <div class="verde"><b>${cal.seguroOk}</b>Seguro y correcto<small>Conocimiento consolidado</small></div>
      <div class="rojo"><b>${cal.seguroMal}</b>Seguro e incorrecto<small>Exceso de confianza (riesgo)</small></div>
      <div class="ambar"><b>${cal.dudaOk}</b>Con duda y correcto<small>Conocimiento frágil</small></div>
      <div class="gris"><b>${cal.dudaMal}</b>Con duda e incorrecto<small>Brecha reconocida</small></div>
    </div>
  </section>
  <div class="grid2">
    <section class="tarjeta caja verde"><h3>Fortalezas</h3>${A.fortalezas.length ? `<ul class="desc">${A.fortalezas.map(f => `<li><b>${esc(f.nombre)} (${pct(f.p)})</b><span>${esc(f.texto)}</span></li>`).join("")}</ul>` : `<p class="muted">Aún no hay competencias con dominio de ${pct(UMBRAL.DOMINADO)} o más.</p>`}</section>
    <section class="tarjeta caja rojo"><h3>Áreas de oportunidad</h3>${A.oportunidades.length ? `<ul class="desc">${A.oportunidades.map(o => `<li><b>${esc(o.nombre)} (${pct(o.p)})</b><span>${esc(o.texto)}</span></li>`).join("")}</ul>` : `<p class="muted">Sin áreas de oportunidad.</p>`}</section>
  </div>
  ${A.oportunidades.length ? `<section class="tarjeta">
    <h3>Plan de desarrollo recomendado</h3>
    ${A.oportunidades.map((o, i) => `<div class="plan">
      <div class="plan-cab"><b>${i + 1}. ${esc(o.nombre)}</b><span class="chip ${o.prioridad === "Alta" ? "rojo" : "ambar"}">Prioridad ${o.prioridad}</span></div>
      <p><b>Acción:</b> ${esc(o.plan.accion)}<br><b>Meta:</b> ${esc(o.plan.meta)}<br><b>Plazo sugerido:</b> ${esc(o.plan.plazo)}</p>
      ${o.errores.length ? `<details><summary>${o.errores.length} respuesta(s) incorrecta(s) registradas</summary>${o.errores.map(e => `<div class="error-det"><p><b>Pregunta:</b> ${esc(e.pregunta)}</p><p><b>Respondió:</b> ${esc(e.respondio)} ${e.seguro ? `<span class="chip rojo">declaró estar seguro</span>` : ""}</p><p><b>Respuesta correcta:</b> ${esc(e.correcta)}</p><p class="muted">Fuente: ${esc(e.ref)}</p><p class="muted">${esc(e.examen)}</p></div>`).join("")}</details>` : ""}
      ${vReferencias(o.referencias)}
    </div>`).join("")}
  </section>` : ""}
  <section class="tarjeta">
    <h3>Historial de evaluaciones</h3>
    <div class="tabla-scroll"><table><tr><th>Fecha</th><th>Evaluación</th><th>Aciertos</th><th>Calificación</th><th>Tiempo prom.</th><th>Resultado</th></tr>
    ${t.historial.map(h => `<tr><td>${new Date(h.fecha).toLocaleString("es-MX")}</td><td>${esc(h.nombre)}</td><td>${h.aciertos}/${h.total}</td><td><b>${pct(h.calificacion)}</b></td><td>${Math.round(h.msProm / 1000)} s</td><td>${h.aprobado == null ? "Diagnóstico" : h.aprobado ? "Aprobado" : "No aprobado"}</td></tr>`).join("")}</table></div>
  </section>`;
}

/* ------------------------------- Eventos ----------------------------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion]"); if (!b || b.disabled) return;
  const a = b.dataset.accion, t = tecnico();
  if (a === "ir") { if (estado.vista === "examen") pausarExamen(); ir(b.dataset.vista); }
  if (a === "pausar") { const ex = estado.examen, mod = ex.modulo; pausarExamen(); if (b.dataset.destino === "modulo") ir("modulo", { moduloAbierto: mod }); else if (b.dataset.destino === "inicio") { db.actual = null; guardar(); ir("inicio"); } else ir("curso"); }
  if (a === "reanudar") reanudarExamen();
  if (a === "seleccionar") { db.actual = b.dataset.id; guardar(); const x = tecnico(); x.examenPausado ? reanudarExamen() : x.curso ? ir("curso") : iniciarExamen("diagnostico"); }
  if (a === "salir") { try { if (estado.vista === "examen") pausarExamen(); } catch (e) {} db.actual = null; guardar(); ir("inicio"); }
  if (a === "reiniciarTodo") { try { localStorage.removeItem(CLAVE); } catch (e) {} db = { tecnicos: {}, actual: null }; estado = { vista: "inicio", examen: null, moduloAbierto: null, resultado: null }; render(); return; }
  if (a === "borrarTodo" && confirm("¿Borrar todos los técnicos y sus resultados?")) { db = { tecnicos: {}, actual: null }; guardar(); ir("inicio"); }
  if (a === "opcion") { estado.examen.sel = +b.dataset.idx; render(); }
  if (a === "seguro") { estado.examen.seguro = b.dataset.v === "1"; render(); }
  if (a === "responder") {
    const ex = estado.examen; responder(ex.sel, ex.seguro);
    if (ex.tipo === "modulo") { ex.feedback = true; render(); } else if (avanzar()) terminarExamen(); else render();
  }
  if (a === "siguiente") { if (avanzar()) terminarExamen(); else render(); }
  if (a === "simular") simular(b.dataset.perfil);
  if (a === "simularCurso") simularCurso(b.dataset.perfil);
  if (a === "abrirModulo") { if (!t.curso) return; t.modulos[b.dataset.id].leido = true; guardar(); ir("modulo", { moduloAbierto: b.dataset.id }); }
  const reemplazaPausa = () => !t.examenPausado || confirm("Tienes otro examen en pausa. Si empiezas uno nuevo, se descarta. ¿Continuar?");
  if (a === "examenModulo" && reemplazaPausa()) iniciarExamen("modulo", b.dataset.id);
  if (a === "final" && reemplazaPausa()) iniciarExamen("final");
  if (a === "desbloquear") { t.finalDesbloqueado = true; guardar(); render(); }
  if (a === "pdf") generarPDF(t).catch(err => { console.error(err); alert("No se pudo generar el PDF: " + err.message); });
});

document.addEventListener("submit", e => {
  if (e.target.dataset.form !== "registro") return;
  e.preventDefault();
  const f = new FormData(e.target);
  const nombre = f.get("nombre").trim(), numero = f.get("numero").trim(), taller = f.get("taller").trim();
  if (db.tecnicos[numero] && !confirm("Ya existe un técnico con ese número. ¿Reemplazarlo?")) return;
  db.tecnicos[numero] = nuevoTecnico(nombre, numero, taller);
  db.actual = numero; guardar();
  iniciarExamen("diagnostico");
});

(function arrancar() {
  const t = tecnico();
  if (t && t.curso) estado.vista = "curso"; else { db.actual = null; estado.vista = "inicio"; }
  render();
})();
