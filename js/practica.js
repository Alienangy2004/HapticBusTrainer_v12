/* =====================================================================
   MÓDULO PRÁCTICO: simulación de un escenario de taller
   ---------------------------------------------------------------------
   El técnico atiende un autobús paso a paso. En cada paso elige una
   acción; las decisiones se basan en los procedimientos de los manuales
   oficiales (ver "ref"). Un error en un paso CRÍTICO (seguridad) detiene
   la simulación, como ocurriría en el taller.

   - Cada paso está ligado a una competencia (tema) y alimenta el
     Knowledge Tracing igual que una pregunta.
   - Se aprueba con 80 % de pasos correctos y CERO errores críticos.
   - Para agregar escenarios (por ejemplo, autobús eléctrico), agrega un
     objeto a PRACTICAS con el mismo formato.
   - Integración con realidad virtual: el simulador VR puede reportar sus
     resultados con registrarPracticaExterna() (ver al final).
   ===================================================================== */

const UMBRAL_PRACTICA = 0.80;

const PRACTICAS = [
  {
    id: "p1", tipo: "Autobús diésel",
    titulo: "Servicio preventivo a autobús diésel con luz de advertencia",
    vehiculo: "Autobús urbano con motor diésel. Llega a 23,500 km desde su último servicio (el intervalo básico es de 24,000 km o 4 meses).",
    queja: "El chofer reporta que una luz de advertencia se encendió en ruta y que el motor \"se siente pesado\" en las subidas.",
    pasos: [
      { id: "s1", titulo: "Recepción del vehículo", tema: "t_registros", critico: false, ref: ref("volvo", 37),
        situacion: "El autobús llega al taller y el chofer te entrega las llaves. ¿Qué haces primero?",
        opciones: [
          { t: "Documentar la orden y preguntar al chofer por ruidos, vibraciones, fugas y la luz que se encendió", ok: true, c: "Correcto: la información del chofer orienta la búsqueda del problema." },
          { t: "Subir el autobús a la fosa y empezar de inmediato el cambio de aceite", c: "Se pierde información clave: la falla reportada podría quedar sin atender." },
          { t: "Borrar los códigos de falla para entregarlo más rápido", c: "Se borra la evidencia de la falla y no se puede diagnosticar." } ] },
      { id: "s2", titulo: "Asegurar el vehículo", tema: "t_asegurar", critico: true, ref: ref("volvo", 9),
        situacion: "Vas a trabajar en el compartimiento del motor y debajo del autobús. ¿Cómo lo preparas?",
        opciones: [
          { t: "Aplicar el freno de estacionamiento, poner la transmisión en neutral, bloquear las ruedas y usar torres de soporte", ok: true, c: "Correcto: el vehículo no puede moverse ni caer." },
          { t: "Dejar el motor encendido en neutral para tener aire en los frenos y trabajar más rápido", c: "ERROR CRÍTICO: el motor en marcha y el vehículo sin bloquear pueden causar una lesión grave o la muerte." },
          { t: "Solo apagar el motor y empezar a trabajar", c: "ERROR CRÍTICO: sin freno, neutral ni calzas, el autobús puede desplazarse." } ] },
      { id: "s3", titulo: "Leer los códigos de falla", tema: "t_diagnostico", critico: false, ref: ref("volvo", 61),
        situacion: "Para investigar la luz de advertencia vas a revisar los códigos de falla del motor. ¿Cómo lo haces?",
        opciones: [
          { t: "Con el motor apagado, el freno aplicado y la llave en posición de manejo (I): leer y anotar los códigos antes de corregir", ok: true, c: "Correcto: aparece un código registrado relacionado con la restricción de la admisión de aire." },
          { t: "Borrar los códigos y esperar a ver si la luz regresa", c: "Se pierde la información para diagnosticar la causa." },
          { t: "Leerlos con el motor acelerado para que aparezcan más rápido", c: "No es el procedimiento indicado por el fabricante." } ] },
      { id: "s4", titulo: "Filtro de aire", tema: "t_filtro_aire", critico: false, ref: ref("fl", 33),
        situacion: "El código apunta a la admisión y el indicador de restricción del filtro de aire marca el máximo permisible. ¿Qué haces?",
        opciones: [
          { t: "Reemplazar el elemento por la pieza indicada para el vehículo, revisar la cubierta y reinicializar el indicador", ok: true, c: "Correcto: se recupera el flujo de aire; esto explica la pérdida de potencia." },
          { t: "Golpear el filtro para sacarle el polvo y volver a instalarlo", c: "El elemento puede dañarse y seguir restringiendo el aire." },
          { t: "Instalar un elemento genérico de posventa más barato", c: "Puede no sellar bien la cubierta y dejar pasar polvo al motor." } ] },
      { id: "s5", titulo: "Drenar el aceite del motor", tema: "t_fluidos", critico: true, ref: ref("volvo", 45),
        situacion: "Toca cambiar el aceite. El motor acaba de llegar de ruta y está muy caliente. ¿Qué haces?",
        opciones: [
          { t: "Dejar que el motor se enfríe a tibio y drenar con guantes de hule y lentes de seguridad", ok: true, c: "Correcto: el aceite tibio drena bien y evitas quemaduras." },
          { t: "Drenarlo de inmediato y sin guantes para ganar tiempo", c: "ERROR CRÍTICO: el aceite y el motor calientes causan quemaduras serias." },
          { t: "No drenarlo: solo rellenar hasta el nivel", c: "El aceite contaminado sigue en el motor; el servicio no se realiza." } ] },
      { id: "s6", titulo: "Filtro de aceite", tema: "t_cambio_aceite", critico: false, ref: ref("volvo", 46),
        situacion: "El aceite ya se drenó. ¿Qué haces con el filtro de aceite?",
        opciones: [
          { t: "Cambiarlo siempre: cubrir el empaque con aceite, apretar a mano hasta el contacto y luego 3/4 de vuelta más", ok: true, c: "Correcto: el filtro sella bien sin dañar el empaque." },
          { t: "Reutilizar el filtro porque se ve limpio", c: "Los filtros siempre se cambian con el aceite." },
          { t: "Instalar uno nuevo con el empaque seco y apretarlo al máximo con la llave", c: "Puede fugar o dañar el empaque." } ] },
      { id: "s7", titulo: "Nivel de aceite", tema: "t_consumo_aceite", critico: false, ref: ref("volvo", 46),
        situacion: "Ya cargaste el aceite nuevo y encendiste el motor para revisar fugas. ¿Cómo verificas el nivel?",
        opciones: [
          { t: "Apagar el motor, esperar cinco minutos y dejar el nivel entre las marcas de la bayoneta", ok: true, c: "Correcto: el aceite escurre al cárter y la lectura es real." },
          { t: "Llenar por arriba de la marca superior 'por si acaso'", c: "El sobrellenado puede causar problemas serios en el motor." },
          { t: "Medirlo justo al apagar el motor", c: "La lectura sale baja porque el aceite no ha escurrido." } ] },
      { id: "s8", titulo: "Refrigerante", tema: "t_refrigerante", critico: true, ref: ref("volvo", 9),
        situacion: "El nivel del tanque de expansión se ve bajo y el motor todavía marca 85 °C. ¿Qué haces?",
        opciones: [
          { t: "Esperar a que baje de 50 °C, abrir el tapón con cuidado y rellenar con la mezcla correcta (40 a 60 % de anticongelante)", ok: true, c: "Correcto. Además, registra el consumo: si sigue bajando sin fuga visible, hay un problema." },
          { t: "Abrir el tapón de inmediato para revisar", c: "ERROR CRÍTICO: el vapor y el refrigerante caliente a presión causan quemaduras graves." },
          { t: "Esperar a que se enfríe y rellenar solo con agua de la llave", c: "Nunca se opera solo con agua: se pierde la protección contra corrosión y congelamiento." } ] },
      { id: "s9", titulo: "Separador de agua del combustible", tema: "t_filtros_comb", critico: false, ref: ref("volvo", 68),
        situacion: "En este servicio no toca cambiar el filtro de combustible. ¿Qué haces con el separador de agua?",
        opciones: [
          { t: "Drenarlo en un recipiente adecuado con el motor frío y anotar la fecha y el kilometraje", ok: true, c: "Correcto: el agua en el combustible daña la bomba y los inyectores." },
          { t: "No hacer nada porque no toca el filtro", c: "Si el filtro no se cambia, el separador se drena." },
          { t: "Drenarlo directamente al piso del taller", c: "El combustible se desecha apropiadamente; nunca al suelo." } ] },
      { id: "s10", titulo: "Cierre del servicio", tema: "t_registros", critico: false, ref: ref("volvo", 102),
        situacion: "Terminaste las tareas del servicio. ¿Cómo cierras la orden?",
        opciones: [
          { t: "Prueba de manejo, revisar niveles y fugas, documentar lo encontrado y poner el engomado de servicio", ok: true, c: "Correcto: verificas la reparación y dejas trazabilidad." },
          { t: "Entregar el autobús sin prueba de manejo ni revisión de fugas", c: "No se confirma que la falla se haya corregido." },
          { t: "Marcar todo el formato como 'bien' para terminar rápido", c: "Es una 'inspección de lápiz': frustra el propósito de detectar fallas." } ] }
    ]
  }
];

// Cada paso se registra como una "pregunta" para el Knowledge Tracing y el reporte
const PASOS_PRACTICA = PRACTICAS.flatMap(pr => pr.pasos.map(p => ({
  id: `${pr.id}-${p.id}`, tema: p.tema, ref: p.ref, texto: `[Práctica] ${p.titulo}: ${p.situacion}`,
  opciones: p.opciones.map(o => o.t), correcta: p.opciones.findIndex(o => o.ok),
  explicacion: p.opciones.find(o => o.ok).c, critico: p.critico, practica: pr.id, paso: p.id
})));
const practicaPorId = id => PRACTICAS.find(p => p.id === id);

/* ------------------------------ Lógica ------------------------------ */
let practicaActual = null;

function iniciarPractica(id) {
  const t = tecnico(), pr = practicaPorId(id), rnd = siguienteRnd(t);
  const n = t.historial.length + 1;
  const antes = {}; TEMAS.forEach(x => antes[x.id] = t.kc[x.id].p);
  practicaActual = { id: `P:${id}:${n}`, practica: id, i: 0, ordenes: pr.pasos.map(p => barajar(p.opciones.map((_, k) => k), rnd)), elegida: null, decisiones: [], detenida: false, inicio: Date.now(), antes };
  ir("practica");
}

function decidirPaso(k) {
  const t = tecnico(), P = practicaActual, pr = practicaPorId(P.practica), paso = pr.pasos[P.i];
  const q = PASOS_PRACTICA.find(x => x.id === `${pr.id}-${paso.id}`);
  const ok = !!paso.opciones[k].ok;
  // En la práctica no se pregunta la seguridad (seguro = null) y sí hay aprendizaje
  registrarRespuesta(t, q, k, null, P.id, true, Date.now() - P.inicio);
  P.decisiones.push({ paso: paso.id, elegida: k, correcta: ok, critico: paso.critico && !ok });
  P.elegida = k;
  if (paso.critico && !ok) P.detenida = true;
  Guante.vibrar(ok ? "correcto" : "incorrecto");
  guardar();
}

function siguientePaso() {
  const P = practicaActual, pr = practicaPorId(P.practica);
  if (P.detenida || P.i + 1 >= pr.pasos.length) return terminarPractica();
  P.i++; P.elegida = null; P.inicio = Date.now();
  render();
}

function terminarPractica(silencioso) {
  const t = tecnico(), P = practicaActual, pr = practicaPorId(P.practica);
  const correctos = P.decisiones.filter(d => d.correcta).length, total = pr.pasos.length;
  const criticos = P.decisiones.filter(d => d.critico).length;
  const calificacion = correctos / total;
  const aprobado = !P.detenida && criticos === 0 && calificacion >= UMBRAL_PRACTICA;
  const res = resumenExamen(t, P.id);
  const fecha = new Date().toISOString();
  t.practicas = t.practicas || [];
  t.practicas.push({ id: P.id, practica: P.practica, visual: P.visual || null, fecha, decisiones: P.decisiones, correctos, total, criticos, detenida: P.detenida, calificacion, aprobado });
  t.historial.push({ id: P.id, tipo: "practica", nombre: `Módulo práctico: ${pr.titulo}`, fecha, total: P.decisiones.length, aciertos: correctos, calificacion, msProm: res.msProm, peligrosos: 0, aprobado });
  guardar();
  estado.resultadoPractica = { ...t.practicas[t.practicas.length - 1], antes: P.antes };
  practicaActual = null;
  if (!silencioso) ir("resultadoPractica");
}

function simularPractica(perfil) {
  const t = tecnico(), rnd = siguienteRnd(t), P = practicaActual, pr = practicaPorId(P.practica);
  if (P.elegida !== null) { if (P.detenida || P.i + 1 >= pr.pasos.length) return terminarPractica(); P.i++; P.elegida = null; }
  while (true) {
    const paso = pr.pasos[P.i];
    const acierta = rnd() < PERFILES[perfil].acierto + 0.1;
    const bueno = paso.opciones.findIndex(o => o.ok);
    const malos = paso.opciones.map((_, k) => k).filter(k => k !== bueno);
    P.inicio = Date.now() - Math.round(10000 + rnd() * 25000);
    decidirPaso(acierta ? bueno : malos[Math.floor(rnd() * malos.length)]);
    if (P.detenida || P.i + 1 >= pr.pasos.length) break;
    P.i++; P.elegida = null;
  }
  terminarPractica();
}

/* ------------------------------ Vistas ------------------------------ */
function vPractica() {
  const P = practicaActual, pr = practicaPorId(P.practica), paso = pr.pasos[P.i];
  const elegida = P.elegida, opt = elegida !== null ? paso.opciones[elegida] : null;
  return `
  <div class="barra-volver"><button class="sutil" data-accion="pr-salir">&larr; Volver a Prácticas</button><small class="muted">Si sales, la práctica se reinicia.</small></div>
  <div class="practica">
    <aside class="tarjeta orden">
      <small class="muted">Orden de trabajo · ${esc(pr.tipo)}</small>
      <h3>${esc(pr.titulo)}</h3>
      <p><b>Vehículo:</b> ${esc(pr.vehiculo)}</p>
      <p><b>Queja del chofer:</b> ${esc(pr.queja)}</p>
      <h4>Avance</h4>
      <ol class="checklist">
        ${pr.pasos.map((p, k) => {
          const d = P.decisiones.find(x => x.paso === p.id);
          const cls = d ? (d.correcta ? "ok" : d.critico ? "critico" : "mal") : k === P.i ? "actual" : "";
          return `<li class="${cls}"><span>${esc(p.titulo)}${p.critico ? ` <em>seguridad</em>` : ""}</span><b>${d ? (d.correcta ? "Correcto" : d.critico ? "Crítico" : "Error") : k === P.i ? "En curso" : ""}</b></li>`;
        }).join("")}
      </ol>
    </aside>
    <section class="tarjeta escena">
      <div class="ex-cab"><div><small class="muted">Módulo práctico</small><h3>Paso ${P.i + 1} de ${pr.pasos.length}: ${esc(paso.titulo)}</h3></div>${paso.critico ? `<span class="chip rojo">Paso crítico de seguridad</span>` : ""}</div>
      <div class="progreso"><div style="width:${(P.i / pr.pasos.length) * 100}%"></div></div>
      <p class="texto">${esc(paso.situacion)}</p>
      <div class="opciones">
        ${P.ordenes[P.i].map((k, n) => {
          let cls = "";
          if (elegida !== null) cls = paso.opciones[k].ok ? "ok" : (k === elegida ? "mal" : "");
          return `<button class="opcion ${cls}" data-accion="pr-decidir" data-k="${k}" ${elegida !== null ? "disabled" : ""}><span>${"ABCD"[n]}</span>${esc(paso.opciones[k].t)}</button>`;
        }).join("")}
      </div>
      ${opt ? `
        <div class="feedback ${opt.ok ? "ok" : "mal"}">
          <b>${opt.ok ? "Decisión correcta" : P.detenida ? "Simulación detenida: error crítico de seguridad" : "Decisión incorrecta"}</b>
          <p>${esc(opt.c)}</p>
          ${!opt.ok ? `<p><b>Lo correcto:</b> ${esc(paso.opciones.find(o => o.ok).t)}.</p>` : ""}
          <small class="muted">Fuente: ${esc(paso.ref)}</small>
        </div>
        <button class="primario ancho" data-accion="pr-siguiente">${P.detenida || P.i + 1 >= pr.pasos.length ? "Ver resultado de la práctica" : "Siguiente paso"}</button>` : ""}
    </section>
  </div>
  <div class="modo-prueba">
    <span>Modo prueba: completar la práctica como</span>
    ${Object.entries(PERFILES).map(([k, v]) => `<button data-accion="pr-simular" data-perfil="${k}">${v.nombre}</button>`).join("")}
  </div>`;
}

function vResultadoPractica() {
  const r = estado.resultadoPractica, pr = practicaPorId(r.practica), t = tecnico();
  const temas = [...new Set(pr.pasos.map(p => p.tema))];
  return `
  <section class="tarjeta centro">
    <small class="muted">Módulo práctico · ${esc(pr.titulo)}</small>
    <div class="sello ${r.aprobado ? "verde" : "rojo"}">${pct(r.calificacion)}</div>
    <h1>${r.aprobado ? "Práctica aprobada" : r.detenida ? "Práctica detenida por un error crítico" : "Práctica no aprobada"}</h1>
    <p class="muted">${r.correctos} de ${r.total} pasos correctos · ${r.criticos} error(es) crítico(s) de seguridad. Se aprueba con ${pct(UMBRAL_PRACTICA)} y sin errores críticos.</p>
  </section>
  <section class="tarjeta">
    <h3>Decisiones tomadas</h3>
    <div class="tabla-scroll"><table><tr><th>Paso</th><th>Decisión</th><th>Resultado</th><th>Fuente</th></tr>
    ${pr.pasos.filter(p => !r.parcial || r.decisiones.some(x => x.paso === p.id)).map(p => { const d = r.decisiones.find(x => x.paso === p.id);
      return `<tr><td>${esc(p.titulo)}</td><td>${d ? esc(p.opciones[d.elegida].t) : "<span class='muted'>No realizado</span>"}</td><td>${d ? (d.correcta ? "<b class='txt-verde'>Correcto</b>" : d.critico ? "<b class='txt-rojo'>Error crítico</b>" : "<b class='txt-ambar'>Incorrecto</b>") : "—"}</td><td class="muted">${esc(p.ref)}</td></tr>`; }).join("")}
    </table></div>
  </section>
  <section class="tarjeta">
    <h3>Cómo cambió tu dominio (Knowledge Tracing)</h3>
    ${temas.map(id => { const x = temaPorId(id); return `<div class="fila-barra"><span>${esc(x.nombre)}</span>${barra(t.kc[id].p)}<b>${pct(r.antes[id])} &rarr; ${pct(t.kc[id].p)}</b></div>`; }).join("")}
  </section>
  <div class="centro botones">
    ${pr.grupo === "herr" ? `<button data-accion="hs-iniciar">Nueva práctica de herramientas</button>`
      : `<button data-accion="pr-iniciar" data-id="${r.practica}">${r.aprobado ? "Repetir práctica" : "Reintentar práctica"}</button>`}
    <button data-accion="ir" data-vista="practicas">Volver a Prácticas</button>
    <button class="primario" data-accion="ir" data-vista="curso">Ir a mi panel</button>
  </div>`;
}

// Tarjeta para la sección Prácticas
function tarjetaPractica(t) {
  return PRACTICAS.filter(pr => !pr.oculta).map(pr => {
    const hist = (t.practicas || []).filter(x => x.practica === pr.id), ult = hist[hist.length - 1], ok = hist.some(x => x.aprobado);
    return `
    <div class="accion-card ${ok ? "hecha" : ""}">
      <div class="ac-ico">P</div>
      <div class="info"><small class="muted">Práctica evaluada · ${esc(pr.tipo)}</small><b>${esc(pr.titulo)}</b>
        <small class="muted">${pr.pasos.length} decisiones de taller basadas en los manuales (${pr.pasos.filter(p => p.critico).length} de seguridad). Se aprueba con ${pct(UMBRAL_PRACTICA)} y sin errores críticos.</small>
        ${ult ? `<small>Último resultado: <b>${pct(ult.calificacion)}</b> · ${ult.aprobado ? "Aprobado" : ult.detenida ? "Detenida por error crítico" : "No aprobado"} · ${hist.length} intento(s)</small>` : ""}
      </div>
      <div class="acciones">${ok ? `<span class="chip verde">Aprobada</span>` : ""}<button class="${ok ? "" : "primario"}" data-accion="pr-iniciar" data-id="${pr.id}">${ult ? "Repetir" : "Empezar"}</button></div>
    </div>`;
  }).join("");
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion^='pr-']"); if (!b || b.disabled) return;
  const a = b.dataset.accion;
  if (a === "pr-iniciar") iniciarPractica(b.dataset.id);
  if (a === "pr-decidir") { decidirPaso(+b.dataset.k); render(); }
  if (a === "pr-siguiente") siguientePaso();
  if (a === "pr-simular") simularPractica(b.dataset.perfil);
  if (a === "pr-salir") { practicaActual = null; ir("practicas"); }
});

/* ------------------- Integración con simulador externo (VR) -------------------
   Ejemplo desde la consola o desde otra página:
     registrarPracticaExterna("p1", [{ paso: "s2", correcta: true }, { paso: "s5", correcta: false }])
   Registra las decisiones en el técnico activo como si se hubieran hecho aquí. */
function registrarPracticaExterna(idPractica, resultados) {
  const t = tecnico(); if (!t) throw new Error("No hay técnico activo");
  const pr = practicaPorId(idPractica); if (!pr) throw new Error("Práctica no encontrada: " + idPractica);
  iniciarPractica(idPractica);
  resultados.forEach(r => {
    const k = pr.pasos.findIndex(p => p.id === r.paso); if (k < 0) return;
    practicaActual.i = k;
    const paso = pr.pasos[k], bueno = paso.opciones.findIndex(o => o.ok);
    decidirPaso(r.correcta ? bueno : paso.opciones.findIndex(o => !o.ok));
  });
  terminarPractica();
}
window.registrarPracticaExterna = registrarPracticaExterna;

/* Sección del reporte en pantalla */
function vPracticaReporte(t) {
  const prs = t.practicas || [];
  return `<section class="tarjeta"><h3>Módulo práctico</h3>
  ${PRACTICAS.map(pr => {
    const h = prs.filter(x => x.practica === pr.id), ult = h[h.length - 1];
    if (!ult && pr.oculta) return "";
    if (!ult) return `<p class="muted">${esc(pr.titulo)}: no presentado.</p>`;
    const errores = pr.pasos.filter(p => !ult.parcial || ult.decisiones.some(x => x.paso === p.id)).map(p => ({ p, d: ult.decisiones.find(x => x.paso === p.id) })).filter(x => !x.d || !x.d.correcta);
    return `<p><b>${esc(pr.titulo)}</b> · último intento: <b class="txt-${ult.aprobado ? "verde" : "rojo"}">${pct(ult.calificacion)} · ${ult.aprobado ? "Aprobado" : ult.detenida ? "Detenida por error crítico" : "No aprobado"}</b> · ${ult.correctos} de ${ult.total} pasos · ${ult.criticos} crítico(s) · ${h.length} intento(s)${ult.visual ? ` · Inspección 3D: ${ult.visual.rendido ? "no encontró la falla" : "encontrada"} en ${ult.visual.segundos} s con ${ult.visual.clicsErroneos} señalamiento(s) erróneo(s)` : ""}</p>
      ${errores.length ? `<ul class="desc">${errores.map(x => `<li><b>${esc(x.p.titulo)}${x.p.critico ? " (seguridad)" : ""}</b><span>${x.d ? "Decidió: " + esc(x.p.opciones[x.d.elegida].t) + ". " : "No realizado (simulación detenida). "}Lo correcto: ${esc(x.p.opciones.find(o => o.ok).t)}. Fuente: ${esc(x.p.ref)}</span></li>`).join("")}</ul>` : `<p class="muted">Todas las decisiones fueron correctas.</p>`}`;
  }).join("")}</section>`;
}

/* Prácticas que faltan por aprobar (para el dictamen):
   - cada práctica normal debe estar aprobada
   - de cada grupo oculto (p. ej. herramientas) basta con aprobar una sesión
   (el explorador 3D del motor es material de aprendizaje y no cuenta aquí) */
function practicasPendientes(t) {
  const prs = t.practicas || [], faltan = [];
  PRACTICAS.filter(pr => !pr.oculta).forEach(pr => { if (!prs.some(x => x.practica === pr.id && x.aprobado)) faltan.push(pr.titulo); });
  const nombres = { herr: "Selección de herramientas" };
  [...new Set(PRACTICAS.filter(pr => pr.oculta && pr.grupo).map(pr => pr.grupo))].forEach(gr => {
    const ids = PRACTICAS.filter(pr => pr.grupo === gr).map(pr => pr.id);
    if (!prs.some(x => ids.includes(x.practica) && x.aprobado)) faltan.push(nombres[gr] || gr);
  });
  return faltan;
}
