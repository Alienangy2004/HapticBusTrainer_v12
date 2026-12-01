/* =====================================================================
   MOTOR DE APRENDIZAJE
   1) Bayesian Knowledge Tracing (BKT): estima la probabilidad de que el
      técnico DOMINE cada tema (competencia), respuesta por respuesta.
   2) Generador de curso personalizado: ordena los 9 módulos y ajusta el
      nivel de cada uno según fortalezas y debilidades.
   3) Selección de preguntas para el diagnóstico, cada módulo y el final.
   4) Indicadores para el reporte (dictamen, calibración de confianza...).
   ===================================================================== */

/* ---------- Parámetros de BKT (ajustables) ----------
   P_L0: probabilidad inicial de dominar un tema
   P_T : probabilidad de aprender el tema tras practicar con retroalimentación
   P_G : probabilidad de acertar adivinando (4 opciones)                     */
const BKT = { P_L0: 0.25, P_T: 0.12, P_G: 0.25 };

const CONFIG = {
  DIAGNOSTICO_POR_MODULO: 1,   // 9 preguntas en total (rápido de probar)
  PREGUNTAS_EXAMEN_MODULO: 4,
  FINAL_POR_MODULO: 2          // 18 preguntas en total
};

const UMBRAL = {
  DOMINADO: 0.80,       // tema dominado
  DEBIL: 0.50,          // por debajo: área de oportunidad prioritaria
  APROBAR_MODULO: 0.75, // calificación mínima del examen de módulo
  APROBAR_FINAL: 0.80   // calificación mínima del examen final
};

/* Actualiza la probabilidad de dominio con UNA respuesta.
   La seguridad declarada ajusta la evidencia:
   - acierto con duda    -> pudo ser adivinanza (G más alto)
   - error con seguridad -> evidencia fuerte de que NO domina (S más bajo) */
function bktActualizar(pL, correcta, seguro, aplicarAprendizaje = true) {
  // seguro === null: no se preguntó (módulo práctico) -> parámetros estándar
  const S = seguro == null ? 0.10 : seguro ? 0.05 : 0.15;
  const G = seguro == null ? BKT.P_G : correcta ? (seguro ? 0.15 : 0.40) : BKT.P_G;
  let post = correcta
    ? (pL * (1 - S)) / (pL * (1 - S) + (1 - pL) * G)
    : (pL * S) / (pL * S + (1 - pL) * (1 - G));
  if (aplicarAprendizaje) post = post + (1 - post) * BKT.P_T;
  return Math.min(0.99, Math.max(0.01, post));
}

/* ---------- Utilidades ---------- */
function hash(str) { // FNV-1a
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function aleatorio(semilla) { // mulberry32: aleatorio reproducible por técnico
  let a = semilla >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function barajar(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const TEMAS = MODULOS.flatMap(m => m.temas.map(t => ({ ...t, modulo: m.id })));
const temaPorId = id => TEMAS.find(t => t.id === id);
const moduloPorId = id => MODULOS.find(m => m.id === id);
const preguntaPorId = id => PREGUNTAS.find(p => p.id === id) || (typeof PASOS_PRACTICA !== "undefined" ? PASOS_PRACTICA.find(p => p.id === id) : undefined);
const preguntasDeTema = id => PREGUNTAS.filter(p => p.tema === id);
const numeroModulo = id => MODULOS.findIndex(m => m.id === id) + 1;

/* ---------- Estado inicial de un técnico ---------- */
function nuevoTecnico(nombre, numero, taller) {
  const kc = {};
  TEMAS.forEach(t => { kc[t.id] = { p: BKT.P_L0, intentos: 0, aciertos: 0, peligrosos: 0, observado: false }; });
  return {
    id: numero, nombre, taller, creado: new Date().toISOString(),
    semilla: hash(numero + nombre + Date.now()),
    contador: 0,       // para generar exámenes distintos cada vez
    kc,                // dominio por tema (BKT)
    diagnostico: null, // {calificacion, fecha, dominioModulos, dominioTemas, dominioGlobal}
    curso: null,       // {codigo, generado, orden:[], niveles:{}, nivelesIniciales:{}}
    modulos: {},       // {idModulo: {estado, intentos:[{calificacion, fecha}], leido}}
    final: null,       // {calificacion, fecha, aprobado}
    vistas: {},        // {idPregunta: veces}
    respuestas: [],    // detalle de cada respuesta (para el reporte)
    historial: []      // resumen de cada examen
  };
}

function siguienteRnd(tec) { tec.contador++; return aleatorio(tec.semilla + tec.contador * 7919); }

function dominioModulo(tec, idModulo) {
  const m = moduloPorId(idModulo);
  return m.temas.reduce((s, t) => s + tec.kc[t.id].p, 0) / m.temas.length;
}
function dominioGlobal(tec) {
  return TEMAS.reduce((s, t) => s + tec.kc[t.id].p, 0) / TEMAS.length;
}

/* ---------- Registrar una respuesta ---------- */
function registrarRespuesta(tec, pregunta, elegida, seguro, examen, aplicarAprendizaje, ms) {
  const correcta = elegida === pregunta.correcta;
  const k = tec.kc[pregunta.tema];
  const antes = k.p;
  k.p = bktActualizar(k.p, correcta, seguro, aplicarAprendizaje);
  k.intentos++; if (correcta) k.aciertos++;
  if (!correcta && seguro === true) k.peligrosos++; // exceso de confianza
  k.observado = true;
  tec.vistas[pregunta.id] = (tec.vistas[pregunta.id] || 0) + 1;
  tec.respuestas.push({ examen, pregunta: pregunta.id, tema: pregunta.tema, elegida, correcta, seguro, ms: ms || 0, antes, despues: k.p, fecha: new Date().toISOString() });
  return correcta;
}

/* Temas que el diagnóstico no midió: se infieren de los temas del mismo
   módulo (mitad valor inicial, mitad promedio de lo observado). */
function inferirNoObservados(tec) {
  MODULOS.forEach(m => {
    const obs = m.temas.filter(t => tec.kc[t.id].observado);
    if (!obs.length) return;
    const prom = obs.reduce((s, t) => s + tec.kc[t.id].p, 0) / obs.length;
    m.temas.filter(t => !tec.kc[t.id].observado).forEach(t => { tec.kc[t.id].p = 0.5 * BKT.P_L0 + 0.5 * prom; });
  });
}

/* ---------- Selección de preguntas ---------- */
// Prioriza preguntas que el técnico NO ha visto, luego las menos vistas.
function elegirDeTema(tec, idTema, rnd, excluir) {
  const opciones = barajar(preguntasDeTema(idTema).filter(p => !excluir.has(p.id)), rnd);
  opciones.sort((a, b) => (tec.vistas[a.id] || 0) - (tec.vistas[b.id] || 0));
  return opciones[0] || null;
}
function armarDiagnostico(tec) {
  const rnd = siguienteRnd(tec), usadas = new Set(), lista = [];
  MODULOS.forEach(m => {
    barajar(m.temas, rnd).slice(0, CONFIG.DIAGNOSTICO_POR_MODULO).forEach(t => {
      const p = elegirDeTema(tec, t.id, rnd, usadas); if (p) { usadas.add(p.id); lista.push(p); }
    });
  });
  return lista; // en orden de módulo: más fácil de seguir
}
// Examen de módulo: prioriza el tema más débil
function armarExamenModulo(tec, idModulo) {
  const rnd = siguienteRnd(tec), m = moduloPorId(idModulo), usadas = new Set(), lista = [];
  const temas = m.temas.slice().sort((a, b) => tec.kc[a.id].p - tec.kc[b.id].p);
  for (let i = 0; i < CONFIG.PREGUNTAS_EXAMEN_MODULO; i++) {
    const t = temas[i % temas.length];
    const p = elegirDeTema(tec, t.id, rnd, usadas) || temas.map(x => elegirDeTema(tec, x.id, rnd, usadas)).find(Boolean);
    if (p) { usadas.add(p.id); lista.push(p); }
  }
  return barajar(lista, rnd);
}
function armarExamenFinal(tec) {
  const rnd = siguienteRnd(tec), usadas = new Set(), lista = [];
  MODULOS.forEach(m => {
    const temas = m.temas.slice().sort((a, b) => tec.kc[a.id].p - tec.kc[b.id].p);
    for (let i = 0; i < CONFIG.FINAL_POR_MODULO; i++) {
      const p = elegirDeTema(tec, temas[i % temas.length].id, rnd, usadas); if (p) { usadas.add(p.id); lista.push(p); }
    }
  });
  return barajar(lista, rnd);
}

/* ---------- Curso personalizado ----------
   Prioridad = (1 - dominio) + 0.25 si hubo exceso de confianza + 0.15 si es crítico
   Nivel: < 45 % Intensivo · < 80 % Estándar · >= 80 % Repaso rápido        */
function nivelPorDominio(p) { return p < 0.45 ? "intensivo" : p < UMBRAL.DOMINADO ? "estandar" : "repaso"; }
const NIVELES = {
  intensivo: { nombre: "Intensivo", minutos: 8, clase: "rojo" },
  estandar: { nombre: "Estándar", minutos: 5, clase: "ambar" },
  repaso: { nombre: "Repaso rápido", minutos: 2, clase: "verde" }
};
function peligrososModulo(tec, m) { return m.temas.reduce((s, t) => s + tec.kc[t.id].peligrosos, 0); }
function prioridadModulo(tec, m) {
  return (1 - dominioModulo(tec, m.id)) + (peligrososModulo(tec, m) > 0 ? 0.25 : 0) + (m.critico ? 0.15 : 0);
}
function generarCurso(tec) {
  MODULOS.forEach(m => { if (!tec.modulos[m.id]) tec.modulos[m.id] = { estado: "pendiente", intentos: [], leido: false }; });
  const pendientes = MODULOS.filter(m => tec.modulos[m.id].estado !== "aprobado");
  const aprobados = MODULOS.filter(m => tec.modulos[m.id].estado === "aprobado");
  pendientes.sort((a, b) => prioridadModulo(tec, b) - prioridadModulo(tec, a));
  const niveles = {}; MODULOS.forEach(m => { niveles[m.id] = nivelPorDominio(dominioModulo(tec, m.id)); });
  const primera = !tec.curso;
  const huella = TEMAS.map(t => Math.round(tec.kc[t.id].p * 20)).join("") + tec.id;
  tec.curso = {
    codigo: primera ? ("DX-" + hash(huella + tec.semilla).toString(16).toUpperCase().padStart(8, "0").slice(0, 4) + "-" + (tec.semilla % 9000 + 1000)) : tec.curso.codigo,
    generado: primera ? new Date().toISOString() : tec.curso.generado,
    actualizado: new Date().toISOString(),
    orden: pendientes.map(m => m.id).concat(aprobados.map(m => m.id)),
    ordenInicial: primera ? pendientes.map(m => m.id) : tec.curso.ordenInicial,
    niveles,
    nivelesIniciales: primera ? { ...niveles } : tec.curso.nivelesIniciales
  };
  return tec.curso;
}

/* ---------- Indicadores para el reporte ---------- */
function fortalezasYDebilidades(tec) {
  const lista = TEMAS.map(t => ({ ...t, p: tec.kc[t.id].p, k: tec.kc[t.id], peligrosos: tec.kc[t.id].peligrosos }));
  return {
    fortalezas: lista.filter(t => t.p >= UMBRAL.DOMINADO).sort((a, b) => b.p - a.p),
    mejorar: lista.filter(t => t.p < UMBRAL.DEBIL).sort((a, b) => a.p - b.p),
    enProceso: lista.filter(t => t.p >= UMBRAL.DEBIL && t.p < UMBRAL.DOMINADO).sort((a, b) => a.p - b.p),
    peligrosos: lista.filter(t => t.peligrosos > 0).sort((a, b) => b.peligrosos - a.peligrosos)
  };
}
function nivelCompetencia(p) {
  if (p >= 0.90) return "Experto";
  if (p >= UMBRAL.DOMINADO) return "Avanzado";
  if (p >= 0.60) return "Intermedio";
  if (p >= 0.40) return "Básico";
  return "Inicial";
}
// Matriz de calibración: ¿la seguridad declarada coincide con el resultado?
function calibracion(tec) {
  const r = tec.respuestas.filter(x => x.seguro === true || x.seguro === false); // la práctica no declara seguridad
  const c = { seguroOk: 0, seguroMal: 0, dudaOk: 0, dudaMal: 0, total: r.length };
  r.forEach(x => { if (x.seguro) x.correcta ? c.seguroOk++ : c.seguroMal++; else x.correcta ? c.dudaOk++ : c.dudaMal++; });
  c.indice = c.total ? (c.seguroOk + c.dudaMal) / c.total : 0;
  return c;
}
/* Dictamen:
   EN FORMACIÓN            -> no ha presentado el examen final
   NO APTO                 -> final < 80 %
   APTO CON OBSERVACIONES  -> final >= 80 % pero con temas < 50 % o exceso de confianza en seguridad
   APTO                    -> final >= 80 % sin observaciones                                    */
function dictamen(tec) {
  if (!tec.final) return { clave: "formacion", texto: "EN FORMACIÓN", detalle: "El técnico aún no presenta el examen final." };
  const fd = fortalezasYDebilidades(tec);
  const pelSeg = MODULOS.filter(m => m.critico).reduce((s, m) => s + peligrososModulo(tec, m), 0);
  if (!tec.final.aprobado) return { clave: "noapto", texto: "NO APTO", detalle: `Calificación final menor al ${Math.round(UMBRAL.APROBAR_FINAL * 100)} % requerido.` };
  const obs = [];
  if (fd.mejorar.length) obs.push(`${fd.mejorar.length} competencia(s) con dominio menor al ${Math.round(UMBRAL.DEBIL * 100)} %`);
  const prs = tec.practicas || [];
  if (typeof practicasPendientes === "function") { const f = practicasPendientes(tec); if (f.length) obs.push("práctica(s) sin aprobar: " + f.join(", ")); }
  if (pelSeg) obs.push(`${pelSeg} error(es) con exceso de confianza en el módulo de seguridad`);
  if (obs.length) return { clave: "observaciones", texto: "APTO CON OBSERVACIONES", detalle: "Aprobó el examen final, pero presenta: " + obs.join(" y ") + "." };
  return { clave: "apto", texto: "APTO", detalle: "Aprobó el examen final sin observaciones críticas." };
}
function resumenExamen(tec, examenId) {
  const r = tec.respuestas.filter(x => x.examen === examenId);
  const ok = r.filter(x => x.correcta).length;
  return { total: r.length, aciertos: ok, calificacion: r.length ? ok / r.length : 0, msProm: r.length ? r.reduce((s, x) => s + x.ms, 0) / r.length : 0, peligrosos: r.filter(x => !x.correcta && x.seguro).length };
}

/* ---------- Perfiles simulados (para probar rápido) ---------- */
const PERFILES = {
  novato: { nombre: "Novato", acierto: 0.25, seguro: 0.70 },
  intermedio: { nombre: "Intermedio", acierto: 0.60, seguro: 0.50 },
  experto: { nombre: "Experto", acierto: 0.92, seguro: 0.85 }
};
function respuestaSimulada(perfil, pregunta, rnd) {
  const P = PERFILES[perfil];
  const acierta = rnd() < P.acierto;
  const incorrectas = [0, 1, 2, 3].filter(i => i !== pregunta.correcta);
  return { elegida: acierta ? pregunta.correcta : incorrectas[Math.floor(rnd() * 3)], seguro: rnd() < (acierta ? P.seguro : P.seguro * 0.8) };
}

/* ---------- Almacenamiento local (funciona sin internet) ---------- */
const CLAVE = "diagnos_mantenimiento_v3";
// Un técnico es compatible si tiene datos para todos los temas y módulos actuales
function tecnicoCompatible(t) {
  try {
    if (!t || !t.kc || !Array.isArray(t.historial) || !Array.isArray(t.respuestas)) return false;
    if (!TEMAS.every(x => t.kc[x.id] && typeof t.kc[x.id].p === "number")) return false;
    if (t.curso && !MODULOS.every(m => t.modulos && t.modulos[m.id])) return false;
    if (t.examenPausado && !t.examenPausado.preguntas.every(id => preguntaPorId(id))) delete t.examenPausado;
    return true;
  } catch (e) { return false; }
}
const Almacen = {
  leer() {
    try {
      const db = JSON.parse(localStorage.getItem(CLAVE)) || { tecnicos: {}, actual: null };
      Object.keys(db.tecnicos || {}).forEach(id => { if (!tecnicoCompatible(db.tecnicos[id])) delete db.tecnicos[id]; });
      if (!db.tecnicos[db.actual]) db.actual = null;
      return db;
    } catch (e) { return { tecnicos: {}, actual: null }; }
  },
  guardar(db) { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch (e) { console.warn("No se pudo guardar", e); } }
};
