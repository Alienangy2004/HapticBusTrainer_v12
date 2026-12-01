/* =====================================================================
   EXPLORADOR DEL MOTOR 3D (material de aprendizaje, no es examen)
   ---------------------------------------------------------------------
   - El operador gira el motor, lo arma y desarma, y toca cada parte para
     ver su ficha: qué es, para qué sirve, módulo donde se estudia y la
     referencia del manual.
   - Modelo realista (WebGL, motor_gl.js) o simplificado (canvas 2D propio).
   - Control con las manos (MediaPipe): mano derecha gira el motor y
     desarma (abierta) / arma (puño); mano izquierda apunta y pellizca para
     seleccionar una parte. Nada de la cámara se guarda ni se envía.
   - Para agregar una parte: su geometría en construirMotor(), su nombre en
     COMPONENTES_3D y su ficha en PARTES_INFO.
   ===================================================================== */

const COMPONENTES_3D = {
  bloque: "Bloque del motor", carter: "Cárter", culata: "Culata", tapa: "Tapa de válvulas", escape: "Múltiple de escape",
  turbo: "Turbocompresor", brida: "Brida de unión del turbo", tubo_escape: "Tubo de escape", admision: "Múltiple de admisión",
  filtro_aceite: "Filtro de aceite", filtro_comb: "Filtro de combustible / separador de agua", polea: "Poleas", alternador: "Alternador",
  bomba: "Bomba de agua", banda: "Banda de impulsión", manguera: "Manguera del radiador", volante: "Carcasa del volante", piso: "Piso del taller"
};

const PITCH_MIN = -1.1, PITCH_MAX = 1.3; // el piso solo tiene cara superior: desde abajo no tapa el motor

/* ---------------- Fichas de aprendizaje de cada parte ----------------
   modulos: dónde se estudia (botón a la lección). ref: fuente en los manuales. */
const PARTES_INFO = {
  z0: { d: "Estructura principal del motor. Dentro están los cilindros, pistones y cigüeñal; por sus conductos (galerías) circulan el aceite y el refrigerante.", modulos: ["m4", "m5"] },
  z1: { d: "La culata cierra los cilindros por arriba y aloja las válvulas y los inyectores. La tapa de válvulas la cubre y protege.", modulos: ["m6", "m4"] },
  z2: { d: "Depósito de aceite en la parte baja del motor. Ahí está el tapón de drenaje del cambio de aceite: se drena con el motor tibio, con guantes y lentes.", modulos: ["m4"], ref: ref("volvo", 45) },
  z3: { d: "Las poleas transmiten el giro del cigüeñal, por medio de la banda de impulsión, a la bomba de agua, el alternador y el ventilador. Un tensor automático mantiene la tensión de la banda.", modulos: ["m7", "m5", "m9"], ref: ref("volvo", 72) },
  z4: { d: "Cubre el volante del motor, que guarda la energía del giro y conecta con la transmisión. Por aquí se gira el motor con la herramienta de giro para posicionarlo.", modulos: ["m2"] },
  z5: { d: "El turbocompresor usa los gases de escape para comprimir el aire de admisión. Esta tubería lleva ese aire hacia el enfriador aire-aire. Se revisan fugas, grietas y abrazaderas.", modulos: ["m7", "m8"], ref: ref("volvo", 76) },
  z6: { d: "Lado de servicio con componentes del sistema de combustible, arneses eléctricos y filtros.", modulos: ["m6", "m9"] },
  banda: { d: "Banda de impulsión (serpentina): mueve los accesorios. Se revisan grietas, pérdida de material y cristalización (flancos brillantes). Nunca se usan compuestos para bandas.", modulos: ["m7"], ref: ref("fl", 27) },
  filtro_aceite: { d: "Se cambia siempre junto con el aceite. Se instala con el empaque cubierto de aceite, a mano hasta el contacto y luego 3/4 de vuelta más.", modulos: ["m4"], ref: ref("volvo", 46) },
  brida: { d: "Unión atornillada del turbo con la tubería. Un tornillo flojo provoca fuga de escape (soplido, olor y hollín). Se revisan múltiples, bridas y abrazaderas.", modulos: ["m8"], ref: ref("volvo", 86) },
  // modelo simplificado
  bloque: { d: "Estructura principal: aloja cilindros, pistones y cigüeñal.", modulos: ["m4"] },
  carter: { d: "Depósito de aceite con el tapón de drenaje.", modulos: ["m4"], ref: ref("volvo", 45) },
  culata: { d: "Cierra los cilindros por arriba; aloja válvulas e inyectores.", modulos: ["m6"] },
  tapa: { d: "Tapa de válvulas: cubre y protege la parte superior de la culata.", modulos: ["m4"] },
  escape: { d: "Múltiple de escape: recoge los gases de los cilindros y los lleva al turbo. Se revisan fugas en sus uniones.", modulos: ["m8"], ref: ref("volvo", 86) },
  turbo: { d: "Turbocompresor: usa los gases de escape para comprimir el aire de admisión. Se deja enfriar en ralentí tras trabajo intenso.", modulos: ["m7"] },
  tubo_escape: { d: "Lleva los gases hacia el postratamiento (DPF/SCR) y el silenciador.", modulos: ["m8"], ref: ref("volvo", 86) },
  admision: { d: "Múltiple de admisión: reparte el aire limpio (y comprimido por el turbo) a los cilindros.", modulos: ["m7"] },
  filtro_comb: { d: "Filtro de combustible y separador de agua: el agua se drena en un recipiente, con el motor frío.", modulos: ["m6"], ref: ref("volvo", 68) },
  polea: { d: "Poleas del cigüeñal y de los accesorios, movidas por la banda.", modulos: ["m7"] },
  alternador: { d: "Genera la corriente que carga las baterías (en sistemas de 24 V, unos 27.5 a 28.5 V).", modulos: ["m9"] },
  bomba: { d: "Bomba de agua: hace circular el refrigerante entre el motor y el radiador.", modulos: ["m5"] },
  manguera: { d: "Manguera del radiador: lleva el refrigerante. Se revisan grietas y abrazaderas; la prueba de presión es de 0.75 bar por 5 a 10 minutos.", modulos: ["m5"], ref: ref("volvo", 74) },
  volante: { d: "Carcasa del volante: cubre el volante, que conecta el motor con la transmisión.", modulos: ["m2"] }
};
const PARTES_REALISTA = ["z0", "z1", "z2", "z3", "banda", "z4", "z5", "brida", "z6", "filtro_aceite"];
const PARTES_SIMPLE = ["bloque", "culata", "tapa", "carter", "polea", "banda", "bomba", "alternador", "manguera", "escape", "turbo", "brida", "tubo_escape", "admision", "filtro_aceite", "filtro_comb", "volante"];
const partesActuales = () => insp && insp.realista ? PARTES_REALISTA : PARTES_SIMPLE;
// partes relacionadas con un módulo (para abrir el explorador desde la lección)
function partesDeModulo(idMod) { return PARTES_REALISTA.filter(k => PARTES_INFO[k] && PARTES_INFO[k].modulos[0] === idMod); }

/* =============================== MOTOR 3D =============================== */
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function caja(caras, c, s, color, comp) {
  const [x0, x1, y0, y1, z0, z1] = [c[0] - s[0] / 2, c[0] + s[0] / 2, c[1] - s[1] / 2, c[1] + s[1] / 2, c[2] - s[2] / 2, c[2] + s[2] / 2];
  const col = hex(color);
  [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
   [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
   [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]]
    .forEach(p => caras.push({ pts: p, col, comp }));
}
// Cilindro entre dos puntos a y b
function tubo(caras, a, b, r, color, comp, seg = 14) {
  const w = V3.norm(V3.sub(b, a)), tmp = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(tmp, w)), v = V3.cross(w, u), col = hex(color);
  const P = (i, base) => { const t = (i / seg) * Math.PI * 2; return V3.add(base, V3.add(V3.mul(u, r * Math.cos(t)), V3.mul(v, r * Math.sin(t)))); };
  for (let i = 0; i < seg; i++) caras.push({ pts: [P(i, a), P(i + 1, a), P(i + 1, b), P(i, b)], col, comp });
  caras.push({ pts: Array.from({ length: seg }, (_, i) => P(i, b)), col, comp });
  caras.push({ pts: Array.from({ length: seg }, (_, i) => P(seg - 1 - i, a)), col, comp });
}
const cil = (caras, c, r, largo, eje, color, comp, seg) => {
  const d = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[eje];
  tubo(caras, V3.add(c, V3.mul(d, -largo / 2)), V3.add(c, V3.mul(d, largo / 2)), r, color, comp, seg);
};

/* ---------------- Vista explosionada (armar / desarmar) ----------------
   insp.desarme va de 0 (armado) a 1 (desarmado). Se controla con el deslizador,
   los botones "Armar" / "Desarmar" o la mano derecha (abierta desarma, puño arma). */
const EXPLOSION = {
  tapa: [0, 1.1, 0], culata: [0, 0.55, 0], carter: [0, -0.6, 0], bloque: [0, 0, 0], piso: [0, 0, 0],
  escape: [0, 0.15, 0.75], turbo: [0.3, 0.2, 1.1], brida: [0.3, 0.2, 1.1], tubo_escape: [0.3, 0.1, 1.3],
  admision: [0, 0.2, -0.8], filtro_aceite: [-0.2, -0.2, -0.9], filtro_comb: [0.3, 0, -0.9],
  polea: [-0.9, 0, 0], banda: [-1.25, 0, 0], alternador: [-0.6, 0.45, -0.5], bomba: [-0.75, 0.25, 0.25],
  manguera: [-0.9, 0.5, 0.3], volante: [0.9, 0, 0]
};
const factorDesarme = () => insp ? Math.max(0, Math.min(1, insp.desarme || 0)) : 0;
function centrosComponentes(caras) {
  const acc = {};
  caras.forEach(c => { if (c.comp === "piso") return; const a = acc[c.comp] || (acc[c.comp] = [0, 0, 0, 0]); c.pts.forEach(p => { a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++; }); });
  const out = {}; Object.entries(acc).forEach(([k, a]) => out[k] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]); return out;
}

function construirMotor(falla) {
  const f = [];
  f.push({ pts: [[-2.6, -1.23, 1.8], [2.6, -1.23, 1.8], [2.6, -1.23, -1.8], [-2.6, -1.23, -1.8]], col: hex("#d9dde3"), comp: "piso" }); // piso (solo cara superior)
  caja(f, [0, 0, 0], [2.4, 1.2, 1.0], "#6d7783", "bloque");
  caja(f, [0, -0.85, 0], [2.2, 0.5, 0.85], "#3d4450", "carter");
  caja(f, [0, 0.75, 0], [2.3, 0.32, 0.92], "#5b6672", "culata");
  caja(f, [0, 1.02, 0], [2.1, 0.22, 0.62], "#2f5d9a", "tapa");
  for (let i = 0; i < 6; i++) cil(f, [-0.85 + i * 0.34, 1.16, 0], 0.045, 0.08, "y", "#c9ced6", "tapa", 8);
  // Lado de escape (+z)
  caja(f, [-0.1, 0.48, 0.6], [2.0, 0.26, 0.22], "#7a4a3a", "escape");
  cil(f, [0.95, 0.55, 0.95], 0.28, 0.45, "z", "#8c7f74", "turbo", 16);
  cil(f, [0.95, 0.55, 1.22], 0.2, 0.08, "z", "#6a5f57", "brida", 14);
  const pernos = [[0.14, 0.14], [-0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]];
  pernos.forEach(([dx, dy], i) => {
    const flojo = falla === "brida" && i === 1;
    cil(f, [0.95 + dx, 0.55 + dy, flojo ? 1.38 : 1.29], 0.035, flojo ? 0.3 : 0.08, "z", flojo ? "#d9a441" : "#a7acb3", "brida", 8);
  });
  if (falla === "brida") { caja(f, [0.8, 0.72, 1.255], [0.32, 0.22, 0.02], "#151515", "brida"); caja(f, [0.75, 0.9, 1.19], [0.2, 0.2, 0.02], "#262626", "brida"); }
  tubo(f, [0.95, 0.55, 1.26], [0.95, 0.55, 1.6], 0.16, "#6e6e6e", "tubo_escape");
  tubo(f, [0.95, 0.55, 1.6], [0.95, -1.0, 1.75], 0.16, "#6e6e6e", "tubo_escape");
  // Lado de admisión (-z)
  caja(f, [0, 0.5, -0.62], [2.0, 0.3, 0.24], "#8d96a1", "admision");
  tubo(f, [-0.5, -0.38, -0.5], falla === "filtro_aceite" ? [-0.46, -0.55, -0.86] : [-0.5, -0.38, -0.88], 0.17, "#e8e8e8", "filtro_aceite", 16);
  if (falla === "filtro_aceite") {
    caja(f, [-0.47, -0.8, -0.79], [0.08, 0.5, 0.02], "#111111", "filtro_aceite");
    caja(f, [-0.4, -1.225, -0.95], [0.7, 0.012, 0.55], "#0b0b0b", "filtro_aceite");
  }
  cil(f, [0.55, 0.0, -0.72], 0.14, 0.42, "y", "#c94b3b", "filtro_comb", 14);
  // Frente (-x): poleas, banda, alternador, bomba, manguera
  const xF = -1.32, pol = [[-0.35, 0, 0.32], [0.35, 0.15, 0.2], [0.55, -0.5, 0.18]]; // [y, z, r]
  pol.forEach(([y, z, r]) => cil(f, [xF, y, z], r, 0.12, "x", "#9aa1aa", "polea", 18));
  cil(f, [-1.0, 0.55, -0.5], 0.2, 0.5, "x", "#b0b5bb", "alternador", 16);
  cil(f, [-1.22, 0.35, 0.15], 0.16, 0.18, "x", "#7d858f", "bomba", 14);
  // Banda: envolvente convexa de las tres poleas
  const pts = []; pol.forEach(([y, z, r]) => { for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; pts.push([z + (r + 0.02) * Math.cos(t), y + (r + 0.02) * Math.sin(t)]); } });
  const hull = envolvente(pts);
  hull.forEach((p, i) => {
    const q = hull[(i + 1) % hull.length];
    if (falla === "banda" && (i % 9 === 4)) return; // huecos por pérdida de material
    const malo = falla === "banda" && (i % 3 === 0);
    tubo(f, [xF - 0.07, p[1], p[0]], [xF - 0.07, q[1], q[0]], 0.035, malo ? "#c8b59a" : "#1c1c1c", "banda", 6);
  });
  // Manguera superior del radiador
  const m0 = [-1.25, 0.42, 0.18], m1 = [-1.6, 0.75, 0.25], m2 = [-1.95, 0.85, 0.3];
  tubo(f, m0, m1, 0.075, "#2b2b2b", "manguera", 12);
  tubo(f, m1, m2, 0.075, "#2b2b2b", "manguera", 12);
  if (falla === "manguera") {
    tubo(f, [-1.47, 0.63, 0.225], [-1.53, 0.69, 0.235], 0.082, "#e04a3a", "manguera", 12);
    caja(f, [-1.5, 0.45, 0.25], [0.04, 0.18, 0.04], "#36c46b", "manguera");
    caja(f, [-1.55, -1.225, 0.3], [0.6, 0.012, 0.5], "#2fae5f", "manguera");
  }
  cil(f, [1.35, -0.1, 0], 0.62, 0.25, "x", "#59616b", "volante", 20);
  return f;
}
function envolvente(p) { // casco convexo (monotone chain)
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/* =========================== ESTADO Y RENDER =========================== */
let insp = null; // estado del explorador en curso
// insp.modo: "motor" (explorador del motor), "bus" (autobús completo) o "seccion" (una sección del autobús)

let preferirRealista = (() => { try { return localStorage.getItem("diagnos_modelo") !== "simple"; } catch (e) { return true; } })();
function estadoBase(extra) {
  return { yaw: -0.6, pitch: 0.35, zoom: 1, vyaw: 0, vpitch: 0, desarme: 0, objetivo: null, etiquetas: true, seleccion: null, hover: null, proyectadas: [], ...extra };
}
function estadoMotor(parte, desdeBus) {
  const realista = preferirRealista && typeof MotorGL !== "undefined" && MotorGL.disponible();
  const caras = construirMotor(null);
  return estadoBase({ modo: "motor", realista, caras, centros: centrosComponentes(caras), seleccion: parte || null, desdeBus: !!desdeBus });
}
function iniciarInspeccion3D(parte) { insp = estadoMotor(parte, false); ir("inspeccion3d"); }
const iniciarExplorador = iniciarInspeccion3D;
function iniciarBus(seccion) {
  if (!BusGL.disponible()) { alert("Este navegador no soporta WebGL, necesario para el autobús 3D."); return; }
  insp = estadoBase({ modo: "bus", yaw: -0.75, pitch: 0.32, etiquetas: true });
  ir("inspeccion3d");
  if (seccion) setTimeout(() => abrirSeccion(seccion), 0);
}

/* ---------- Vista: estructura fija (la cámara no se vuelve a crear al cambiar de modo) ---------- */
function vInspeccion3D() {
  return `
  <div id="v3d-migas">${migasExplorador()}</div>
  <div class="insp">
    <aside class="tarjeta orden">
      <div id="v3d-vr-cont">${VRpc.activo() ? VRpc.panel() : ""}</div>
      <div id="v3d-panel">${panelExplorador()}</div>
      ${typeof Asistente !== "undefined" ? Asistente.panel() : ""}
      <details class="cam-det"><summary>Control con las manos (cámara)</summary>
      <div class="cam">
        <div class="cam-vista"><video id="v3d-video" playsinline muted></video><canvas id="v3d-overlay" width="240" height="180"></canvas></div>
        <button id="v3d-cam" class="primario ancho" data-accion="v3d-camara">Activar cámara</button>
        <small class="muted" id="v3d-cam-estado">${textoManos()} Requiere internet. La imagen no se guarda ni se envía.</small>
        <button class="sutil" data-accion="mano-invertir">Intercambiar izquierda / derecha</button>
      </div></details>
    </aside>
    <section class="tarjeta lienzo">
      <div class="lienzo-capas ${insp.realista || insp.modo !== "motor" ? "realista" : ""}"><canvas id="v3d-gl"></canvas><canvas id="v3d-canvas"></canvas></div>
      <div id="v3d-msg" class="pista">${textoPista()}</div>
      <div class="controles3d" id="v3d-controles">${controlesExplorador()}</div>
    </section>
  </div>
  <div id="v3d-guia">${guiaExplorador()}</div>`;
}
const textoPista = () => insp.modo === "bus" ? "Arrastra para girar · toca una sección para abrir su guía de mantenimiento" : "Arrastra para girar · rueda para acercar · toca una parte para ver su ficha";
function textoManos() {
  const obj = insp.modo === "bus" ? "el autobús" : insp.modo === "seccion" ? "la sección" : "el motor";
  const sel = insp.modo === "bus" ? "una sección para abrir su guía" : insp.modo === "seccion" ? "un componente para ver su ficha" : "una parte para ver su ficha";
  return `<b>Mano derecha:</b> <b>pellizca (como el signo OK) y mueve</b> para girar ${obj} (al soltar se queda quieto); con el pellizco, <b>acerca la mano a la cámara</b> para acercar y <b>aléjala</b> para alejar; <b>abierta</b> ${insp.modo === "bus" ? "lo divide en secciones" : "lo desarma"}, <b>puño</b> lo arma. <b>Mano izquierda:</b> apunta (se resalta en morado) y <b>pellizca</b> ${sel}.`;
}
function migasExplorador() {
  const base = [["Mi panel", "curso"], ["Aprende 3D", "aprende"]];
  if (insp.modo === "bus") return migas([...base, ["Autobús 3D"]]);
  if (insp.modo === "seccion") return `<nav class="migas" aria-label="Ubicación"><button class="enlace" data-accion="ir" data-vista="curso">Mi panel</button><span>/</span><button class="enlace" data-accion="ir" data-vista="aprende">Aprende 3D</button><span>/</span><button class="enlace" data-accion="v3d-bus">Autobús 3D</button><span>/</span><b>${esc(seccionBus(insp.seccion).corto)}</b></nav>`;
  if (insp.desdeBus) return `<nav class="migas" aria-label="Ubicación"><button class="enlace" data-accion="ir" data-vista="curso">Mi panel</button><span>/</span><button class="enlace" data-accion="ir" data-vista="aprende">Aprende 3D</button><span>/</span><button class="enlace" data-accion="v3d-bus">Autobús 3D</button><span>/</span><b>Motor</b></nav>`;
  return migas([...base, ["Explorador del motor"]]);
}
function controlDesarme(titulo, nombres) {
  return `<div class="desarme-ctl">
    <div class="desarme-cab"><b>${titulo}</b><span id="v3d-desarme-txt">${Math.round(insp.desarme * 100)} %</span></div>
    <input type="range" id="v3d-desarme" min="0" max="100" value="${Math.round(insp.desarme * 100)}" aria-label="${titulo}">
    <div class="botones-mini"><button data-accion="v3d-armar">Armar</button><button class="primario" data-accion="v3d-desarmar">${insp.modo === "bus" ? "Separar" : "Desarmar"}</button></div>
    <label class="check"><input type="checkbox" id="v3d-etiquetas" ${insp.etiquetas ? "checked" : ""}> ${nombres}</label>
  </div>`;
}
function panelExplorador() {
  const t = tecnico();
  if (insp.modo === "bus") {
    const vistas = (t && t.seccionesVistas) || [];
    return `<small class="muted">Material de aprendizaje · no es examen</small>
      <h3>Autobús 3D</h3>
      <p class="muted">Divide el autobús en sus <b>9 secciones</b> y elige una para abrir su guía de mantenimiento y ver sus componentes.</p>
      ${controlDesarme("Separar secciones", "Mostrar nombres de las secciones")}
      ${Voz.controles()}
      <div id="v3d-info" class="ficha">${fichaSeccion(insp.hover || insp.seleccion)}</div>
      <h4 class="sub">Secciones <small class="muted">· guías revisadas ${SECCIONES_BUS.filter(x => vistas.includes(x.id)).length} de 9</small></h4>
      <div class="secciones-lista">${SECCIONES_BUS.map(x => `<button class="sec-btn ${vistas.includes(x.id) ? "vista" : ""}" data-accion="v3d-seccion" data-sec="${x.id}"><span>${x.n}</span>${esc(x.corto)}</button>`).join("")}</div>`;
  }
  if (insp.modo === "seccion") {
    const sec = seccionBus(insp.seccion), ids = MODELOS_BUS[sec.modelo] ? MODELOS_BUS[sec.modelo].comps : Object.keys(sec.comps);
    const vistas = ((t && t.busVistas) || []).filter(k => k.startsWith(sec.id + ":")).map(k => k.split(":")[1]);
    return `<button class="sutil volver-bus" data-accion="v3d-bus">&larr; Autobús completo</button>
      <small class="muted">Sección ${sec.n} de 9</small>
      <h3>${esc(sec.nombre)}</h3>
      <p class="muted">${esc(sec.resumen)}</p>
      ${controlDesarme("Armar / desarmar la sección", "Mostrar nombres de los componentes")}
      ${Voz.controles()}
      <div id="v3d-info" class="ficha">${fichaComponente(insp.seleccion)}</div>
      <h4 class="sub">Componentes <small class="muted">· revisados ${ids.filter(k => vistas.includes(k)).length} de ${ids.length}</small></h4>
      <div class="partes">${ids.map(k => `<button class="parte ${k === insp.seleccion ? "activa" : ""} ${vistas.includes(k) ? "vista" : ""}" data-accion="v3d-parte" data-parte="${k}">${esc((sec.comps[k] || {}).n || k)}</button>`).join("")}</div>
      <a class="enlace-guia" href="#v3d-guia">Ver la guía de mantenimiento &darr;</a>`;
  }
  const vistas = (t && t.partesVistas) || [], partes = partesActuales();
  return `${insp.desdeBus ? `<button class="sutil volver-bus" data-accion="v3d-bus">&larr; Autobús completo</button><small class="muted">Sección 9 de 9</small>` : `<small class="muted">Material de aprendizaje · no es examen</small>`}
      <h3>${insp.desdeBus ? "Motor diésel trasero" : "Explorador del motor"}</h3>
      <p class="muted">Gira el motor, <b>desármalo</b> y toca cada parte para saber qué es, para qué sirve y en qué módulo se estudia.</p>
      ${controlDesarme("Armar / desarmar", "Mostrar nombres de las partes")}
      ${Voz.controles()}
      <div id="v3d-info" class="ficha">${fichaParte(insp.seleccion)}</div>
      <h4 class="sub">Partes del motor <small class="muted">· revisadas ${partes.filter(k => vistas.includes(k)).length} de ${partes.length}</small></h4>
      <div class="partes">${partes.map(k => `<button class="parte ${k === insp.seleccion ? "activa" : ""} ${vistas.includes(k) ? "vista" : ""}" data-accion="v3d-parte" data-parte="${k}">${esc(nombreParte(k))}</button>`).join("")}</div>`;
}
function controlesExplorador() {
  return `
    <button data-accion="v3d-rot" data-d="izq" title="Girar a la izquierda" aria-label="Girar a la izquierda">&#9664;</button>
    <button data-accion="v3d-rot" data-d="arr" title="Inclinar hacia arriba" aria-label="Inclinar hacia arriba">&#9650;</button>
    <button data-accion="v3d-rot" data-d="aba" title="Inclinar hacia abajo" aria-label="Inclinar hacia abajo">&#9660;</button>
    <button data-accion="v3d-rot" data-d="der" title="Girar a la derecha" aria-label="Girar a la derecha">&#9654;</button>
    <button data-accion="v3d-zoom" data-d="1.15">Acercar</button>
    <button data-accion="v3d-zoom" data-d="0.87">Alejar</button>
    <button data-accion="v3d-centrar">Centrar vista</button>
    <button class="vr-btn" data-accion="vr-alternar" title="Ver el autobús en un visor de celular tipo Cardboard">Modo VR</button>
    ${insp.modo === "motor" ? `<button class="sutil" data-accion="v3d-modelo" title="Cambiar entre el modelo realista (WebGL) y el simplificado">${insp.realista ? "Ver modelo simplificado" : "Ver modelo realista"}</button>` : ""}`;
}

/* ---------- Textos para la voz (salen de las fichas y guías de la app) ---------- */
function textoParteMotor(k) {
  const inf = PARTES_INFO[k] || {}, m = (inf.modulos || [])[0];
  return `${nombreParte(k)}. ${inf.d || ""}${m ? ` Se estudia en el módulo ${numeroModulo(m)}: ${moduloPorId(m).nombre}.` : ""}`;
}
const botonEscuchar = texto => `<button class="sutil escuchar" data-voz="repetir" data-texto="${esc(texto)}">&#128266; Escuchar</button>`;

/* ---------- Fichas ---------- */
function fichaSeccion(id) {
  const sec = id && seccionBus(id);
  if (!sec) return `<p class="muted">Pasa el puntero (o la mano) sobre una sección para ver qué es. Tócala o pellízcala para abrir su guía.</p>`;
  return `<small class="muted">Sección ${sec.n}</small><h4>${esc(sec.nombre)}</h4><p>${esc(sec.resumen)}</p>
    <button class="primario" data-accion="v3d-seccion" data-sec="${sec.id}">Abrir sección y guía</button>`;
}
function fichaComponente(k) {
  const sec = seccionBus(insp.seccion), c = k && sec.comps[k];
  if (!c) return `<p class="muted">Toca un componente en el modelo o en la lista para ver su ficha.</p>`;
  return `<small class="muted">Componente seleccionado</small><h4>${esc(c.n)}</h4><p>${esc(c.d)}</p>${botonEscuchar(textoComponente(insp.seccion, k))}`;
}
const refTexto = r => r ? ref(r[0], r[1]) : "";
function guiaExplorador() {
  const sec = insp.modo === "seccion" ? seccionBus(insp.seccion) : insp.modo === "motor" && insp.desdeBus ? seccionBus("motor") : null;
  if (insp.modo === "bus") return `<section class="tarjeta guia-intro"><h2>Guías de mantenimiento por sección</h2>
      <p class="muted">Cada sección del autobús tiene su guía con los pasos de inspección, la seguridad y las herramientas, tomados de los manuales oficiales cuando aplican.</p>
      <div class="guia-grid">${SECCIONES_BUS.map(x => `<button class="guia-sec" data-accion="v3d-seccion" data-sec="${x.id}"><b>${x.n}. ${esc(x.corto)}</b><small>${x.guia.pasos.length} pasos</small></button>`).join("")}</div></section>`;
  if (!sec) return "";
  const g = sec.guia, generales = g.pasos.filter(p => !p.ref).length;
  return `<section class="tarjeta guia">
    <div class="guia-cab"><div><small class="muted">Guía de mantenimiento · sección ${sec.n}</small><h2>${esc(sec.nombre)}</h2><p>${esc(g.objetivo)}</p></div>
      <button data-accion="v3d-guia-hecha" class="${((tecnico() || {}).seccionesVistas || []).includes(sec.id) ? "" : "primario"}">${((tecnico() || {}).seccionesVistas || []).includes(sec.id) ? "Guía revisada" : "Marcar guía como revisada"}</button></div>
    <ol class="guia-pasos">${g.pasos.map(p => `<li><b>${esc(p.t)}</b><span>${esc(p.d)}</span>
      ${p.ref ? `<a class="fuente" href="${DOCS[p.ref[0]].archivo}#page=${p.ref[1]}" target="_blank" rel="noopener">Fuente: ${esc(refTexto(p.ref))}</a>` : `<small class="validar">Recomendación general · validar con el manual del fabricante del autobús</small>`}</li>`).join("")}</ol>
    <div class="guia-pie">
      <div><h4>Seguridad</h4><ul>${g.seguridad.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><h4>Herramientas y material</h4><ul>${g.herramientas.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><h4>Se estudia en</h4>${sec.modulos.map(m => `<button class="enlace" data-accion="abrirModulo" data-id="${m}">Módulo ${numeroModulo(m)}: ${esc(moduloPorId(m).nombre)}</button>`).join("<br>")}</div>
    </div>
    ${generales ? `<p class="nota">${generales} paso(s) no aparecen en los manuales incluidos (son de camión); están marcados para validarlos con el manual del autobús.</p>` : ""}
  </section>`;
}

/* ---------- Cambio de modo sin recrear la cámara ---------- */
function rendererDe(st) { return st.modo === "motor" ? (st.realista ? "motorgl" : "simple") : "bus"; }
function cambiarModo(nuevo) {
  const antes = insp ? rendererDe(insp) : null;
  insp = nuevo;
  if (antes !== rendererDe(insp)) { // un contexto WebGL nuevo para cada visor
    const viejo = document.getElementById("v3d-gl");
    if (viejo) { const c = document.createElement("canvas"); c.id = "v3d-gl"; viejo.replaceWith(c); }
    iniciarRenderer();
  }
  refrescarExplorador();
}
function refrescarExplorador() {
  const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  set("v3d-migas", migasExplorador()); set("v3d-panel", panelExplorador()); set("v3d-controles", controlesExplorador()); set("v3d-guia", guiaExplorador());
  const est = document.getElementById("v3d-cam-estado");
  if (est) est.innerHTML = camStream ? (modoMano === "preciso" ? "<b>Modo preciso.</b> " + textoManos() : est.innerHTML) : textoManos() + " Requiere internet. La imagen no se guarda ni se envía.";
  const msg = document.getElementById("v3d-msg"); if (msg) msg.textContent = textoPista();
  const capa = document.querySelector(".lienzo-capas"); if (capa) capa.classList.toggle("realista", insp.realista || insp.modo !== "motor");
  enlazarPanel();
}
function iniciarRenderer() {
  const g = document.getElementById("v3d-gl"), cv = document.getElementById("v3d-canvas");
  if (g && cv) { g.width = cv.width; g.height = cv.height; }
  if (insp.modo === "motor") {
    if (insp.realista) {
      try { if (!MotorGL.iniciar(g, null)) throw new Error("WebGL no disponible"); }
      catch (err) { console.warn("Modelo realista no disponible, se usa el simplificado:", err); insp.realista = false; }
    }
    return;
  }
  if (!BusGL.iniciar(g)) { alert("No se pudo iniciar WebGL para el autobús."); return; }
  const st = insp;
  BusGL.cargar(BusGL.modelosNecesarios()).catch(err => { if (insp === st) { const m = document.getElementById("v3d-msg"); if (m) m.textContent = err.message; } });
}
function abrirSeccion(id) {
  const sec = seccionBus(id); if (!sec || !insp) return;
  Guante.parar();
  BusGL.olvidar();
  const conservar = { etiquetas: insp.etiquetas };
  if (VRpc.activo() && !VRpc.espejando()) VRpc.evento({ tipo: "ir", seccion: id });
  Guante.pellizco(); Voz.decir(textoSeccion(sec));
  if (sec.abreExplorador) return cambiarModo({ ...estadoMotor(null, true), ...conservar });
  cambiarModo(estadoBase({ modo: "seccion", seccion: id, yaw: -0.55, pitch: 0.3, ...conservar }));
  BusGL.cargar([sec.modelo]);
}
function volverAlBus() {
  if (!insp) return;
  if (VRpc.activo() && !VRpc.espejando()) VRpc.evento({ tipo: "ir" });
  const de = insp.modo === "seccion" ? insp.seccion : insp.desdeBus ? "motor" : null;
  cambiarModo(estadoBase({ modo: "bus", yaw: -0.75, pitch: 0.32, desarme: 0.6, etiquetas: insp.etiquetas, seleccion: de }));
}

function nombreParte(k) {
  if (insp && insp.modo === "bus") { const s = seccionBus(k); return s ? `${s.n}. ${s.nombre}` : k; }
  if (insp && insp.modo === "seccion") { const c = seccionBus(insp.seccion).comps[k]; return c ? c.n : k; }
  return (/^z\d$/.test(k) && typeof MODELO_MOTOR !== "undefined" ? MODELO_MOTOR.zonas[+k.slice(1)] : COMPONENTES_3D[k]) || k;
}
function fichaParte(k) {
  if (!k) return `<p class="muted">Toca una parte en el modelo o en la lista para ver su ficha.</p>`;
  const inf = PARTES_INFO[k] || {};
  return `<small class="muted">Parte seleccionada</small><h4>${esc(nombreParte(k))}</h4><p>${esc(inf.d || "")}</p>${botonEscuchar(textoParteMotor(k))}
    ${inf.ref ? `<small class="muted">Fuente: ${esc(inf.ref)}</small>` : ""}
    ${(inf.modulos || []).length ? `<div class="ficha-mod">Se estudia en: ${inf.modulos.map(m => `<button class="enlace" data-accion="abrirModulo" data-id="${m}">Módulo ${numeroModulo(m)}: ${esc(moduloPorId(m).nombre)}</button>`).join("")}</div>` : ""}`;
}
function seleccionarParte(k) {
  if (!insp || !k || k === "piso") return;
  Guante.parar();
  if (insp.modo === "bus") return abrirSeccion(k);
  insp.seleccion = k;
  const t = tecnico();
  if (insp.modo === "seccion") {
    const clave = insp.seccion + ":" + k;
    if (VRpc.activo() && !VRpc.espejando()) VRpc.evento({ tipo: "seleccionar", comp: k });
    if (t) { t.busVistas = t.busVistas || []; if (!t.busVistas.includes(clave)) { t.busVistas.push(clave); guardar(); } }
    const f = document.getElementById("v3d-info"); if (f) f.innerHTML = fichaComponente(k);
    Guante.pellizco(); Voz.decir(textoComponente(insp.seccion, k));
    const vistas = ((t && t.busVistas) || []).filter(x => x.startsWith(insp.seccion + ":")).map(x => x.split(":")[1]);
    document.querySelectorAll(".parte").forEach(b => { b.classList.toggle("activa", b.dataset.parte === k); if (vistas.includes(b.dataset.parte)) b.classList.add("vista"); });
    const sub = document.querySelector(".insp h4.sub small"), ids = (MODELOS_BUS[seccionBus(insp.seccion).modelo] || { comps: Object.keys(seccionBus(insp.seccion).comps) }).comps; // (el modelo puede no haber cargado aún)
    if (sub) sub.textContent = `· revisados ${ids.filter(x => vistas.includes(x)).length} de ${ids.length}`;
    return;
  }
  if (t) { t.partesVistas = t.partesVistas || []; if (!t.partesVistas.includes(k)) { t.partesVistas.push(k); guardar(); } }
  const f = document.getElementById("v3d-info"); if (f) f.innerHTML = fichaParte(k);
  Guante.pellizco(); Voz.decir(textoParteMotor(k));
  document.querySelectorAll(".parte").forEach(b => { b.classList.toggle("activa", b.dataset.parte === k); if (t && t.partesVistas.includes(b.dataset.parte)) b.classList.add("vista"); });
  const sub = document.querySelector(".insp h4.sub small"); if (sub && t) { const ps = partesActuales(); sub.textContent = `· revisadas ${ps.filter(x => t.partesVistas.includes(x)).length} de ${ps.length}`; }
}
function sincronizarDesarme() {
  const r = document.getElementById("v3d-desarme"), tx = document.getElementById("v3d-desarme-txt"), v = Math.round(insp.desarme * 100);
  if (r && +r.value !== v) r.value = v; if (tx) tx.textContent = v + " %";
}
function enlazarPanel() {
  const rango = document.getElementById("v3d-desarme"); if (rango) rango.oninput = () => { insp.objetivo = null; insp.desarme = rango.value / 100; sincronizarDesarme(); };
  const et = document.getElementById("v3d-etiquetas"); if (et) et.onchange = () => { insp.etiquetas = et.checked; };
}

let raf3d = null;
function montarInspeccion3D() {
  if (typeof Asistente !== "undefined") setTimeout(() => Asistente.pintar(), 0);
  const cv = document.getElementById("v3d-canvas"); if (!cv || !insp) return;
  const ajustar = () => { const r = cv.getBoundingClientRect(); cv.width = r.width * devicePixelRatio; cv.height = r.height * devicePixelRatio; const g = document.getElementById("v3d-gl"); if (g) { g.width = cv.width; g.height = cv.height; } };
  ajustar(); window.onresize = ajustar;
  try { iniciarRenderer(); } catch (err) { console.error("Visor 3D:", err); }
  if (insp.modo === "motor" && !insp.realista) document.querySelector(".lienzo-capas").classList.remove("realista");
  let arrastre = null;
  cv.onpointerdown = e => { arrastre = { x: e.clientX, y: e.clientY, mov: 0 }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    if (arrastre) { const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y; arrastre.mov += Math.abs(dx) + Math.abs(dy);
      insp.yaw += dx * 0.01; insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, insp.pitch + dy * 0.01)); arrastre.x = e.clientX; arrastre.y = e.clientY; }
    if (camStream && modoMano === "preciso") return; // con la cámara, el puntero lo controla la mano izquierda
    const r = cv.getBoundingClientRect(); actualizarHover(elegir((e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio));
  };
  cv.onpointerup = e => { const a = arrastre; arrastre = null; if (a && a.mov < 6) { const r = cv.getBoundingClientRect(); seleccionarParte(elegir((e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio)); } };
  cv.onpointerleave = () => { if (!(camStream && modoMano === "preciso")) actualizarHover(null); };
  enlazarPanel();
  cv.onwheel = e => { e.preventDefault(); insp.zoom = Math.max(0.6, Math.min(2.6, insp.zoom * (e.deltaY < 0 ? 1.08 : 0.93))); };
  window.onkeydown = e => { if (!insp) return; const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (k) { e.preventDefault(); insp.yaw += k[0]; insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, insp.pitch + k[1])); } };
  cancelAnimationFrame(raf3d);
  let vibrandoZoom = false;
  const ciclo = () => {
    if (!insp || !document.getElementById("v3d-canvas")) { detenerCamara(); return; }
    // Vibran los cinco motores solo mientras se hace zoom con la mano; se detiene al llegar al máximo o al dejar de mover
    const zoomConMano = performance.now() - (insp.zoomManoT || -1e9) < 350 && insp.zoom < 2.6 - 1e-6 && insp.zoom > 0.6 + 1e-6;
    if (zoomConMano !== vibrandoZoom) { vibrandoZoom = zoomConMano; if (zoomConMano) Guante.vibrarMientras(); else Guante.parar(); }
    insp.yaw += insp.vyaw; insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, insp.pitch + insp.vpitch));
    insp.vyaw *= 0.9; insp.vpitch *= 0.9;
    if (insp.objetivo != null) { // animación de armar / desarmar
      const ahoraA = performance.now(), dtA = Math.min(0.25, (ahoraA - (insp.tAnim || ahoraA)) / 1000); insp.tAnim = ahoraA;
      insp.desarme += (insp.objetivo - insp.desarme) * (1 - Math.exp(-dtA / 0.38)); // por tiempo: igual en cualquier computadora (~1.3 s, se aprecia el movimiento)
      if (Math.abs(insp.objetivo - insp.desarme) < 0.006) { insp.desarme = insp.objetivo; insp.objetivo = null; insp.tAnim = 0; }
      sincronizarDesarme();
    }
    try { dibujar(cv); } catch (err) { console.error("Dibujo 3D:", err); }
    raf3d = requestAnimationFrame(ciclo);
  };
  ciclo();
}
// En la vista del autobús, la ficha de la izquierda sigue a la sección bajo el puntero
function actualizarHover(k) {
  const antes = insp.hover; insp.hover = k; mostrarNombre(k);
  if (insp.modo === "bus" && antes !== k) { const f = document.getElementById("v3d-info"); if (f) f.innerHTML = fichaSeccion(k || insp.seleccion); }
}

function mostrarNombre(comp) {
  const msg = document.getElementById("v3d-msg"); if (!msg) return;
  msg.textContent = comp && comp !== "piso" ? (insp.modo === "bus" ? `${nombreParte(comp)} · toca o pellizca para abrir su guía` : `${nombreParte(comp)} · toca para ver su ficha`) : textoPista();
}
function dibujar(cv) {
  if (insp.modo !== "motor") return BusGL.dibujar(cv);
  if (insp.realista) return MotorGL.dibujar(cv);
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#eef2f7"); g.addColorStop(1, "#cfd6df"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const cy = Math.cos(insp.yaw), sy = Math.sin(insp.yaw), cp = Math.cos(insp.pitch), sp = Math.sin(insp.pitch);
  const e = factorDesarme(), zoomVisual = insp.zoom * (1 - 0.32 * e), D = 7.5 / zoomVisual, F = Math.min(W, H) * 1.25, L = V3.norm([0.35, 0.8, 0.6]);
  const D0 = [0, 0, 0];
  const rot = (p, comp) => { const o = e ? (EXPLOSION[comp] || D0) : D0; const px = p[0] + o[0] * e, py = p[1] + o[1] * e, pz = p[2] + o[2] * e;
    const x = px * cy + pz * sy, z = -px * sy + pz * cy; const y = py - 0.1; return [x, y * cp - z * sp, y * sp + z * cp]; };
  const lista = [];
  for (const c of insp.caras) {
    const r = c.pts.map(p => rot(p, c.comp));
    const n = V3.norm(V3.cross(V3.sub(r[1], r[0]), V3.sub(r[2], r[0])));
    const cam = V3.sub([0, 0, D], r[0]);
    if (V3.dot(n, cam) <= 0) continue; // cara trasera
    const s = r.map(p => [W / 2 + F * p[0] / (D - p[2]), H / 2 - F * p[1] / (D - p[2])]);
    const prof = r.reduce((a, p) => a + p[2], 0) / r.length;
    let luz = 0.38 + 0.62 * Math.max(0, V3.dot(n, L));
    if (c.comp === insp.seleccion) luz = Math.min(1.4, luz + 0.35);
    else if (c.comp === insp.hover && c.comp !== "piso") luz = Math.min(1.35, luz + 0.22);
    lista.push({ s, prof, col: c.col.map(k => Math.min(255, Math.round(k * luz))), comp: c.comp });
  }
  lista.sort((a, b) => a.prof - b.prof);
  for (const f of lista) {
    ctx.beginPath(); f.s.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.fillStyle = `rgb(${f.col})`; ctx.fill();
    ctx.strokeStyle = f.comp === insp.seleccion ? "#7c3aed" : "rgba(0,0,0,.18)"; ctx.lineWidth = f.comp === insp.seleccion ? 2.5 : 0.6; ctx.stroke();
  }
  insp.proyectadas = lista;
  // Nombres de las piezas (al desarmar o si están activados)
  if ((e > 0.12 || insp.etiquetas) && insp.centros) {
    const dpr = devicePixelRatio, fs = 12 * dpr;
    ctx.font = `600 ${fs}px system-ui, sans-serif`; ctx.textBaseline = "middle";
    const etiquetas = Object.entries(insp.centros).map(([comp, c]) => {
      const r = rot(c, comp); return { comp, z: r[2], x: W / 2 + F * r[0] / (D - r[2]), y: H / 2 - F * r[1] / (D - r[2]) };
    }).sort((a, b) => a.z - b.z);
    ctx.globalAlpha = insp.etiquetas ? 1 : Math.min(1, (e - 0.12) / 0.3);
    const ocupados = [];
    etiquetas.forEach(l => {
      const txt = COMPONENTES_3D[l.comp], w = ctx.measureText(txt).width + 12 * dpr, h = fs + 8 * dpr;
      const der = l.x >= W / 2;
      let lx = der ? l.x + 26 * dpr : l.x - 26 * dpr - w, ly = l.y - 22 * dpr;
      lx = Math.max(4 * dpr, Math.min(W - w - 4 * dpr, lx));
      for (let k = 0; k < 12 && ocupados.some(o => Math.abs(o.y - ly) < h + 2 * dpr && lx < o.x + o.w && lx + w > o.x); k++) ly += h + 2 * dpr; // evitar que se encimen
      ly = Math.max(h, Math.min(H - h * 2, ly)); ocupados.push({ x: lx, y: ly, w });
      ctx.strokeStyle = "#0f2140"; ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(der ? lx : lx + w, ly); ctx.stroke();
      ctx.beginPath(); ctx.arc(l.x, l.y, 3 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#0f2140"; ctx.fill();
      ctx.fillStyle = l.comp === insp.seleccion || l.comp === insp.hover ? "#7c3aed" : "rgba(15,33,64,.88)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(lx, ly - h / 2, w, h, 6 * dpr); ctx.fill(); } else ctx.fillRect(lx, ly - h / 2, w, h);
      ctx.fillStyle = "#fff"; ctx.fillText(txt, lx + 6 * dpr, ly);
    });
    ctx.globalAlpha = 1;
  }
  // Indicador de zoom / desarmado
  ctx.font = `600 ${12 * devicePixelRatio}px system-ui, sans-serif`; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "rgba(15,33,64,.75)";
  ctx.fillText(`Modelo simplificado · desarmado ${Math.round(e * 100)} %`, 12 * devicePixelRatio, H - 12 * devicePixelRatio);
  if (insp.punteroMano) { // puntero de la mano izquierda
    const m = insp.punteroMano; ctx.beginPath(); ctx.arc(m.x, m.y, 16 * devicePixelRatio, 0, Math.PI * 2);
    ctx.lineWidth = 3 * devicePixelRatio; ctx.strokeStyle = "#a855f7"; ctx.stroke();
    if (m.pellizco) { ctx.fillStyle = "rgba(168,85,247,.45)"; ctx.fill(); }
  }
}
function elegir(x, y, radio = 0) { // el polígono visible más cercano bajo el puntero (radio: tolerancia para la mano)
  if (insp.modo !== "motor") { const cv = document.getElementById("v3d-canvas"); return BusGL.elegirRapido(x, y, cv.width, cv.height, radio); }
  if (insp.realista) { const cv = document.getElementById("v3d-canvas"); return MotorGL.elegirRapido(x, y, cv.width, cv.height); }
  const L = insp.proyectadas;
  for (let i = L.length - 1; i >= 0; i--) if (dentro(x, y, L[i].s)) return L[i].comp;
  return null;
}
function dentro(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }

/* ======================= CONTROL CON LA MANO (webcam) =======================
   Control directo: subes la mano -> el motor sube; la bajas -> baja; a los lados -> gira.
   Si la mano llega al borde de la imagen, el motor sigue girando hacia ese lado.

   MODO PRECISO (MediaPipe Hands, requiere internet la primera vez):
     detecta los 21 puntos de la mano. Mano abierta = acercar, puño = alejar.
   MODO BÁSICO (sin internet): sigue el movimiento de la mano. Gira igual,
     pero no detecta los dedos; el zoom se hace con la rueda o los botones.
   La imagen de la cámara no se guarda ni se envía.                              */
const MP_VERSION = "0.10.14";
const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MP_MODULO = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`;
const MP_MODELO = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
// Sensibilidad (más bajo = más estable)
/* ---------------- Ajustes del control con la mano (estabilidad) ----------------
   Girar: solo mientras la mano DERECHA está en PELLIZCO ("agarras" el modelo).
   El giro sigue la posición de la mano desde que pellizcaste (no su velocidad),
   así que al soltar el modelo se queda quieto exactamente donde lo dejaste. */
const GIRO_POR_ANCHO = 4.6;       // radianes de giro al cruzar todo el ancho de la imagen (más alto = menos movimiento del brazo)
const INCLINACION_POR_ALTO = 3.2; // radianes de inclinación al recorrer todo el alto
const ZONA_MUERTA = 0.003;        // movimiento menor a esto (desde el último giro) se ignora: temblor
const SUAVIZADO = 0.25;           // (modo básico) 0-1: menor = más suave
const GIRO_MAX_CUADRO = 0.035;    // (modo básico) giro máximo por cuadro
const GANANCIA_GIRO = 3.0, GANANCIA_INCLINACION = 2.2; // (modo básico)
// Abierta / puño: solo cuentan con la mano casi quieta y sostenidos varios cuadros
const QUIETUD = 0.05;             // la mano cuenta como "quieta" mientras no se aleje más que esto de donde la abriste o cerraste
const ZOOM_POR_PROFUNDIDAD = 1.6;  // pellizco + acercar la mano a la cámara = acercar el modelo (exponente del cambio de tamaño de la mano)
const ZONA_MUERTA_ZOOM = 0.10;     // la mano debe cambiar de tamaño más de 10 % para empezar a hacer zoom (evita zoom "raro" por temblor)
const PAUSA_TRAS_PELLIZCO = 450;   // ms: después de pellizcar o soltar, abierta/puño no cuentan (es la transición de la mano)
const PASO_DESARME = 0.06;        // (ya no se usa: al abrir o cerrar la mano el modelo se anima solo hasta el final)
// Puntero (mano izquierda): zona útil de la imagen; más pequeña = menos movimiento del brazo
// Zona de la imagen que recorre cada mano (la izquierda se ve en la mitad izquierda de la cámara y la derecha en la derecha)
const ZONA_PUNTERO = [0.05, 0.12, 0.62, 0.8];          // mano izquierda: x0, y0, x1, y1 (más pequeña = menos movimiento del brazo)
const ZONA_PUNTERO_DER = [0.38, 0.12, 0.95, 0.8];      // mano derecha (al mover una herramienta)
const RADIO_MANO = 34;            // px: con la mano, elige la pieza más cercana dentro de este radio (imán)
const CUADROS_IMAN = 2;           // la parte resaltada cambia solo si el puntero se queda 3 detecciones sobre otra
const MS_ANTES_PELLIZCO = 140;    // al pellizcar se usa dónde estaba el puntero 140 ms antes (al cerrar los dedos la mano se mueve)

/* Filtro "One Euro": quita el temblor cuando la mano está quieta y casi no agrega retraso al moverla rápido */
function filtroEuro(minCorte = 1.0, beta = 6, dCorte = 1.0) {
  let x = null, dx = 0, t0 = 0;
  const alfa = (corte, dt) => { const r = 2 * Math.PI * corte * dt; return r / (r + 1); };
  return {
    f(v, t) {
      if (x === null) { x = v.slice(); t0 = t; return x.slice(); }
      const dt = Math.max(1e-3, (t - t0) / 1000); t0 = t;
      const vel = Math.hypot(v[0] - x[0], v[1] - x[1]) / dt;
      dx = dx + alfa(dCorte, dt) * (vel - dx);
      const a = alfa(minCorte + beta * dx, dt);
      x = [x[0] + a * (v[0] - x[0]), x[1] + a * (v[1] - x[1])];
      return x.slice();
    },
    reset() { x = null; dx = 0; }
  };
}
const aZonaPuntero = (v, zona = ZONA_PUNTERO) => { const [x0, y0, x1, y1] = zona; return [Math.max(0, Math.min(1, (v[0] - x0) / (x1 - x0))), Math.max(0, Math.min(1, (v[1] - y0) / (y1 - y0)))]; };
const ZOOM_PASO = 0.012, CUADROS_GESTO = 5; // desarmado gradual: el gesto debe sostenerse
const CONEXIONES_MANO = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

let camStream = null, camRaf = null, detectorMano = null, modoMano = null;

async function cargarMediaPipe() {
  if (detectorMano) return detectorMano;
  const tiempo = new Promise((_, rej) => setTimeout(() => rej(new Error("tiempo agotado")), 12000));
  const carga = (async () => {
    const { FilesetResolver, HandLandmarker } = await import(MP_MODULO);
    const vision = await FilesetResolver.forVisionTasks(MP_WASM);
    const opciones = d => ({ baseOptions: { modelAssetPath: MP_MODELO, delegate: d }, runningMode: "VIDEO", numHands: 2,
      minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    try { return await HandLandmarker.createFromOptions(vision, opciones("GPU")); }
    catch (e) { return await HandLandmarker.createFromOptions(vision, opciones("CPU")); }
  })();
  detectorMano = await Promise.race([carga, tiempo]);
  return detectorMano;
}

function estadoCam(txt) { const e = document.getElementById("v3d-cam-estado"); if (e) e.innerHTML = txt; }
const limitar = (v, m) => Math.max(-m, Math.min(m, v));
function moverConMano(dx, dy) { // dx, dy: desplazamiento de la mano (0 a 1 del ancho/alto de la imagen)
  if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) return; // saltos bruscos (detección falsa): se ignoran
  if (Math.abs(dx) > ZONA_MUERTA) insp.yaw += limitar(dx * GANANCIA_GIRO, GIRO_MAX_CUADRO);
  if (Math.abs(dy) > ZONA_MUERTA) insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, insp.pitch - limitar(dy * GANANCIA_INCLINACION, GIRO_MAX_CUADRO)));
}
function bordes(x, y) { // en el borde de la imagen sigue girando, despacio
  if (x > 0.92) insp.vyaw = 0.02; else if (x < 0.08) insp.vyaw = -0.02;
  if (y < 0.08) insp.vpitch = 0.015; else if (y > 0.92) insp.vpitch = -0.015;
}
/* Gestos a partir de los 21 puntos (coordenadas ya en espejo, y hacia abajo) */
function analizarMano(P) {
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const palma = d(0, 9) || 0.001;
  const apertura = [8, 12, 16, 20].reduce((a, k) => a + d(0, k), 0) / 4 / palma;
  const doblados = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([tip, pip]) => d(tip, 0) < d(pip, 0) * 1.08).length;
  const minOtros = Math.min(...[5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 18, 20].map(k => P[k][1]));
  const like = doblados >= 3 && P[4][1] < P[3][1] && P[3][1] < P[2][1] && P[4][1] < minOtros - palma * 0.25 && d(4, 5) > palma * 0.55;
  const centro = [[0, 5, 9, 13, 17].reduce((a, k) => a + P[k][0], 0) / 5, [0, 5, 9, 13, 17].reduce((a, k) => a + P[k][1], 0) / 5];
  const pinch = d(4, 8) / palma; // distancia pulgar-índice relativa al tamaño de la palma
  const apunta = [(P[5][0] + P[9][0]) / 2, (P[5][1] + P[9][1]) / 2]; // nudillos del índice y del medio: casi no se mueven al pellizcar
  const t = Math.max(0, Math.min(1, (apertura - 1.05) / 0.85));
  // Para distinguir pellizco de puño: en el pellizco la punta del índice queda LEJOS de la muñeca
  // (se estira para tocar el pulgar); en el puño queda metida en la palma, cerca de la muñeca.
  const indiceExt = d(8, 0) / palma;
  const otrosDoblados = [[12, 10], [16, 14], [20, 18]].filter(([tip, pip]) => d(tip, 0) < d(pip, 0) * 1.05 || d(tip, 0) < palma * 1.1).length; // medio, anular y meñique
  const pellizcoValido = indiceExt > INDICE_PELLIZCO;                                  // índice estirado hacia el pulgar
  const cerrada = otrosDoblados >= 2 && indiceExt < INDICE_PUNO && t < 0.4;            // puño de verdad
  const abiertaClara = t > 0.6 && pinch > PINCH_ABRIR && otrosDoblados === 0 && indiceExt > 1.3; // dedos extendidos
  // tamaño de la palma en la imagen (crece al acercar la mano a la cámara): triángulo muñeca-índice-meñique
  const tam = (d(0, 5) + d(0, 17) + d(5, 17)) / 3;
  return { apertura, t, like, centro, palma, pinch, nudillo: P[5], apunta, cerrada, pellizcoValido, abiertaClara, indiceExt, otrosDoblados, tam };
}
/* Pellizco con histéresis: se activa por debajo de 0.33 (2 cuadros seguidos) y se suelta por arriba de 0.5 */
const PINCH_CERRAR = 0.33, PINCH_ABRIR = 0.5, PINCH_CUADROS = 2;
const INDICE_PELLIZCO = 1.0, INDICE_PUNO = 0.95; // punta del índice a la muñeca (en tamaños de palma): pellizco > 1.0, puño < 0.95
function nuevoPellizco() { return { on: false, n: 0 }; }
function actualizarPellizco(pz, P, estricto = false) {
  if (!P) { const fin = pz.on; pz.on = false; pz.n = 0; return fin ? "fin" : null; }
  const g = analizarMano(P), r = !estricto || (g.pellizcoValido && !g.cerrada) ? g.pinch : 9; // con el índice metido (puño) no cuenta como pellizco
  if (!pz.on) { pz.n = r < PINCH_CERRAR ? pz.n + 1 : 0; if (pz.n >= PINCH_CUADROS) { pz.on = true; pz.n = 0; return "inicio"; } }
  else if (r > PINCH_ABRIR) { pz.on = false; return "fin"; }
  return null;
}
/* Separa las manos en izquierda y derecha.
   MediaPipe etiqueta las manos suponiendo una imagen en espejo; como la cámara
   se analiza sin espejo, por defecto se invierten las etiquetas. Si en tu cámara
   salen al revés, usa el botón "Intercambiar izquierda / derecha". */
const CLAVE_MANOS = "diagnos_manos_v2";
let invertirManos = (() => { try { return localStorage.getItem(CLAVE_MANOS) === "1"; } catch (e) { return false; } })();
function leerManos(r) {
  const out = { izq: null, der: null };
  if (!r || !r.landmarks) return out;
  const lados = r.handedness || r.handednesses || [];
  r.landmarks.forEach((lm, i) => {
    const P = lm.map(p => [1 - p.x, p.y]); // espejo: como verse en un espejo
    const cat = lados[i] && lados[i][0];
    let izq = cat ? cat.categoryName === "Left" : P[0][0] < 0.5;
    if (cat && invertirManos) izq = !izq;
    const k = izq ? "izq" : "der", otro = izq ? "der" : "izq";
    if (!out[k]) out[k] = P; else if (!out[otro]) out[otro] = P;
  });
  return out;
}
function dibujarMano(octx, ov, P, color = "#22c55e", etiqueta = "") {
  octx.strokeStyle = color; octx.lineWidth = 2;
  CONEXIONES_MANO.forEach(([a, b]) => { octx.beginPath(); octx.moveTo(P[a][0] * ov.width, P[a][1] * ov.height); octx.lineTo(P[b][0] * ov.width, P[b][1] * ov.height); octx.stroke(); });
  octx.fillStyle = "#ffffff"; P.forEach(p => { octx.beginPath(); octx.arc(p[0] * ov.width, p[1] * ov.height, 2, 0, Math.PI * 2); octx.fill(); });
  if (etiqueta) { octx.fillStyle = color; octx.font = "bold 12px sans-serif"; octx.fillText(etiqueta, P[0][0] * ov.width - 10, Math.min(ov.height - 18, P[0][1] * ov.height + 16)); }
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion='mano-invertir']"); if (!b) return;
  invertirManos = !invertirManos; try { localStorage.setItem(CLAVE_MANOS, invertirManos ? "1" : "0"); } catch (err) {}
  b.textContent = "Intercambiado. Si sigue al revés, presiona de nuevo";
});

async function activarCamara() {
  const btn = document.getElementById("v3d-cam");
  if (camStream) { detenerCamara(); btn.textContent = "Activar control con la mano (cámara)"; estadoCam("Cámara apagada."); return; }
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false }); }
  catch (e) { estadoCam("No se pudo activar la cámara (" + e.name + "). Usa el mouse, los botones o las flechas. Si abriste el archivo directamente, prueba con el servidor local (ver README)."); return; }
  const video = document.getElementById("v3d-video"); video.srcObject = camStream; await video.play();
  btn.textContent = "Apagar cámara";
  estadoCam("Cargando el detector de mano (MediaPipe)...");
  try {
    await cargarMediaPipe();
    modoMano = "preciso";
    estadoCam("<b>Modo preciso.</b> " + textoManos());
    cicloPreciso(video);
  } catch (e) {
    console.warn("MediaPipe no disponible:", e);
    modoMano = "basico";
    estadoCam("<b>Modo básico</b> (no se pudo cargar MediaPipe; requiere internet). Sube, baja o mueve la mano a los lados para girar. El zoom es con la rueda o los botones.");
    cicloBasico(video);
  }
}

/* ---- Modo preciso: dos manos ----
   Mano DERECHA:  PELLIZCA y mueve para girar (como agarrar el modelo); suelta para dejarlo.
                  Abierta y quieta = desarmar / separar.  Puño quieto = armar.
   Mano IZQUIERDA: apunta (nudillos) y PELLIZCA para elegir lo que está resaltado. */
function cicloPreciso(video) {
  const ov = document.getElementById("v3d-overlay"), octx = ov.getContext("2d");
  let ultimoVideo = -1, gesto = 0;
  const pzD = nuevoPellizco(), pzI = nuevoPellizco();
  const fD = filtroEuro(1.2, 8), fI = filtroEuro(0.9, 10);
  let agarre = null, anteriorD = null, ultimoGiro = null, ancla = null, tPellizcoD = -1e9, ultimoGesto = null;
  const fTam = filtroEuro(0.8, 4);
  const historia = []; // posiciones recientes del puntero (para el pellizco)
  let candidato = null, nCand = 0;
  const ciclo = () => {
    if (!camStream || !insp || !document.getElementById("v3d-overlay")) return;
    const ahora = performance.now();
    if (video.readyState >= 2 && video.currentTime !== ultimoVideo) { // solo cuando hay un cuadro nuevo de la cámara
      ultimoVideo = video.currentTime;
      octx.save(); octx.scale(-1, 1); octx.drawImage(video, -ov.width, 0, ov.width, ov.height); octx.restore();
      const M = leerManos(detectorMano.detectForVideo(video, ahora));
      let estadoD = "";
      // ---- Derecha: agarrar para girar, abierta/puño para desarmar/armar ----
      if (M.der) {
        const g = analizarMano(M.der), c = fD.f(g.centro, ahora);
        const ev = actualizarPellizco(pzD, M.der, true); // derecha: el puño no cuenta como pellizco
        const tamF = fTam.f([g.tam, 0], ahora)[0];
        if (ev === "inicio") {
          // si un abrir/cerrar se disparó justo antes (era la mano cerrándose para pellizcar), se deshace
          if (ultimoGesto && ahora - ultimoGesto.t < 700) insp.objetivo = ultimoGesto.desarme; else insp.objetivo = null;
          ultimoGesto = null;
          agarre = { c, yaw: insp.yaw, pitch: insp.pitch, tam: tamF, zoom: insp.zoom, enZoom: false }; ultimoGiro = c; Guante.pellizco(); tPellizcoD = ahora;
        }
        if (ev === "fin") { agarre = null; tPellizcoD = ahora; }
        if (agarre) {
          if (Math.hypot(c[0] - ultimoGiro[0], c[1] - ultimoGiro[1]) > ZONA_MUERTA) {
            ultimoGiro = c;
            insp.yaw = agarre.yaw + (c[0] - agarre.c[0]) * GIRO_POR_ANCHO;
            insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, agarre.pitch - (c[1] - agarre.c[1]) * INCLINACION_POR_ALTO));
          }
          // acercar la mano a la cámara (la mano se ve más grande) = acercar el modelo; alejarla = alejar
          const rel = tamF / agarre.tam;
          if (!agarre.enZoom && Math.abs(rel - 1) > ZONA_MUERTA_ZOOM) { agarre.enZoom = true; agarre.tam = tamF; agarre.zoom = insp.zoom; }
          if (agarre.enZoom) { insp.zoom = Math.max(0.6, Math.min(2.6, agarre.zoom * Math.pow(tamF / agarre.tam, ZOOM_POR_PROFUNDIDAD))); insp.zoomManoT = ahora; }
          insp.vyaw = insp.vpitch = 0; gesto = 0; ancla = null; estadoD = agarre.enZoom ? "girando y acercando" : "girando";
        } else {
          // Abierta o puño: se toma como referencia dónde se abrió / cerró la mano ("ancla").
          // Solo cuentan si la mano no se aleja de ahí, se sostienen unos cuadros y no se acaba de pellizcar.
          const abierta = g.abiertaClara, puno = g.cerrada && !(g.pinch < PINCH_CERRAR && g.pellizcoValido);
          const tipo = ahora - tPellizcoD < PAUSA_TRAS_PELLIZCO ? null : abierta ? "abierta" : puno ? "puno" : null;
          if (!tipo) { ancla = null; gesto = 0; estadoD = ahora - tPellizcoD < PAUSA_TRAS_PELLIZCO ? "…" : "pellizca para girar"; }
          else {
            if (!ancla || ancla.tipo !== tipo) { ancla = { tipo, c }; gesto = 0; }
            const lejos = Math.hypot(c[0] - ancla.c[0], c[1] - ancla.c[1]);
            if (lejos < QUIETUD) {
              gesto = tipo === "abierta" ? Math.max(1, gesto + 1) : Math.min(-1, gesto - 1);
              const meta = gesto >= CUADROS_GESTO ? 1 : gesto <= -CUADROS_GESTO ? 0 : null;
              if (meta !== null && insp.objetivo !== meta && Math.abs(insp.desarme - meta) > 0.001) {
                ultimoGesto = { t: ahora, desarme: insp.desarme }; insp.objetivo = meta;
              }
              if (tipo === "abierta" && gesto >= CUADROS_GESTO) { insp.zoom = Math.min(2.6, insp.zoom + ZOOM_PASO); insp.zoomManoT = ahora; }
              if (tipo === "puno" && gesto <= -CUADROS_GESTO) { insp.zoom = Math.max(0.6, insp.zoom - ZOOM_PASO); insp.zoomManoT = ahora; }
              estadoD = tipo === "abierta" ? "abierta: acercando y desarmando" : "puño: alejando y armando";
            } else { gesto = 0; estadoD = "mano en movimiento"; }
          }
        }
        anteriorD = c;
        dibujarMano(octx, ov, M.der, agarre ? "#f59e0b" : "#22c55e", "DER");
        dibujarZoom(octx, ov, gesto, estadoD);
      } else { anteriorD = null; agarre = null; ancla = null; gesto = 0; fD.reset(); actualizarPellizco(pzD, null); }
      // ---- Izquierda: apuntar con imán y pellizcar ----
      const cv = document.getElementById("v3d-canvas");
      if (M.izq && cv) {
        const g = analizarMano(M.izq), p = aZonaPuntero(fI.f(g.apunta, ahora));
        historia.push({ t: ahora, p }); while (historia.length && ahora - historia[0].t > 400) historia.shift();
        const px = p[0] * cv.width, py = p[1] * cv.height;
        const bajo = elegir(px, py, RADIO_MANO * devicePixelRatio);
        // imán: el resaltado cambia solo si el puntero se queda sobre otra parte varias detecciones
        if (VRpc.visorActivo()) { /* el resaltado lo da la mira del visor */ }
        else if (bajo !== insp.hover) { if (bajo === candidato) nCand++; else { candidato = bajo; nCand = 1; } if (nCand >= CUADROS_IMAN || insp.hover == null) actualizarHover(bajo); }
        else { candidato = null; nCand = 0; }
        const ev = actualizarPellizco(pzI, M.izq);
        insp.punteroMano = { x: px, y: py, pellizco: pzI.on, cargando: !pzI.on && pzI.n > 0 };
        if (ev === "inicio" && VRpc.visorActivo()) { VRpc.evento({ tipo: "confirmar" }); Guante.pellizco(); }
        else if (ev === "inicio") {
          // se elige lo resaltado; si no hay nada, lo que estaba bajo el puntero un instante antes de cerrar los dedos
          const antes = historia.find(h => ahora - h.t <= MS_ANTES_PELLIZCO) || historia[0];
          const objetivo = insp.hover || (antes ? elegir(antes.p[0] * cv.width, antes.p[1] * cv.height, RADIO_MANO * devicePixelRatio) : null);
          if (objetivo) seleccionarParte(objetivo);
        }
        dibujarMano(octx, ov, M.izq, "#a855f7", "IZQ");
      } else { insp.punteroMano = null; fI.reset(); historia.length = 0; actualizarPellizco(pzI, null); }
    }
    camRaf = requestAnimationFrame(ciclo);
  };
  ciclo();
}
function dibujarZoom(octx, ov, gesto, estado) {
  const t = Math.min(1, Math.abs(gesto) / CUADROS_GESTO);
  octx.fillStyle = "rgba(0,0,0,.55)"; octx.fillRect(4, ov.height - 16, ov.width - 8, 12);
  octx.fillStyle = gesto < 0 ? "#38bdf8" : "#22c55e"; octx.fillRect(4, ov.height - 16, (ov.width - 8) * t, 12);
  octx.fillStyle = "#fff"; octx.font = "bold 9px sans-serif"; octx.fillText("DER: " + estado, 8, ov.height - 7);
}

/* ---- Modo básico: seguimiento del movimiento ---- */
function cicloBasico(video) {
  const ov = document.getElementById("v3d-overlay"), octx = ov.getContext("2d");
  const W = 80, H = 60, pc = document.createElement("canvas"); pc.width = W; pc.height = H;
  const pctx = pc.getContext("2d", { willReadFrequently: true });
  let previoImg = null, suave = null, previo = null;
  const ciclo = () => {
    if (!camStream || !insp || !document.getElementById("v3d-overlay")) return;
    pctx.save(); pctx.scale(-1, 1); pctx.drawImage(video, -W, 0, W, H); pctx.restore();
    const d = pctx.getImageData(0, 0, W, H).data, gris = new Float32Array(W * H);
    for (let i = 0; i < gris.length; i++) gris[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    let n = 0, sx = 0, sy = 0;
    if (previoImg) for (let i = 0; i < gris.length; i++) if (Math.abs(gris[i] - previoImg[i]) > 26) { n++; sx += i % W; sy += Math.floor(i / W); }
    previoImg = gris;
    octx.save(); octx.scale(-1, 1); octx.drawImage(video, -ov.width, 0, ov.width, ov.height); octx.restore();
    if (n > 30 && n < W * H * 0.45) {
      const c = [sx / n / W, sy / n / H];
      suave = suave ? [suave[0] + (c[0] - suave[0]) * SUAVIZADO, suave[1] + (c[1] - suave[1]) * SUAVIZADO] : c;
      if (previo) moverConMano((suave[0] - previo[0]) * 0.7, (suave[1] - previo[1]) * 0.7);
      previo = suave; bordes(suave[0], suave[1]);
      octx.fillStyle = "#22c55e"; octx.beginPath(); octx.arc(suave[0] * ov.width, suave[1] * ov.height, 7, 0, Math.PI * 2); octx.fill();
    } else previo = null;
    camRaf = requestAnimationFrame(ciclo);
  };
  ciclo();
}
function detenerCamara() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } cancelAnimationFrame(camRaf); }

/* =============================== Eventos =============================== */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion^='v3d-']"); if (!b) return;
  const a = b.dataset.accion;
  if (a === "v3d-iniciar") return iniciarInspeccion3D(b.dataset.parte || null);
  if (a === "v3d-bus-iniciar") return iniciarBus(b.dataset.sec || null);
  if (!insp) return;
  if (a === "v3d-seccion") { e.preventDefault(); abrirSeccion(b.dataset.sec); document.querySelector(".insp").scrollIntoView({ behavior: "smooth", block: "start" }); }
  if (a === "v3d-bus") volverAlBus();
  if (a === "v3d-guia-hecha") { const t = tecnico(), id = insp.modo === "seccion" ? insp.seccion : "motor"; if (t) { t.seccionesVistas = t.seccionesVistas || []; if (!t.seccionesVistas.includes(id)) t.seccionesVistas.push(id); guardar(); } b.textContent = "Guía revisada"; b.classList.remove("primario"); }
  if (a === "v3d-camara") activarCamara();
  if (a === "v3d-rot") { const k = { izq: [-0.3, 0], der: [0.3, 0], arr: [0, -0.2], aba: [0, 0.2] }[b.dataset.d]; insp.yaw += k[0]; insp.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, insp.pitch + k[1])); }
  if (a === "v3d-zoom") insp.zoom = Math.max(0.6, Math.min(2.6, insp.zoom * +b.dataset.d));
  if (a === "v3d-centrar") { insp.yaw = insp.modo === "bus" ? -0.75 : -0.6; insp.pitch = 0.35; insp.zoom = 1; }
  if (a === "v3d-armar") insp.objetivo = 0;
  if (a === "v3d-desarmar") insp.objetivo = 1;
  if (a === "v3d-parte") seleccionarParte(b.dataset.parte);
  if (a === "v3d-modelo") {
    preferirRealista = !insp.realista; try { localStorage.setItem("diagnos_modelo", preferirRealista ? "realista" : "simple"); } catch (err) {}
    if (preferirRealista && !(typeof MotorGL !== "undefined" && MotorGL.disponible())) { alert("Este navegador no soporta WebGL: se usa el modelo simplificado."); return; }
    cambiarModo({ ...insp, realista: preferirRealista, hover: null, seleccion: null });
  }
});
function salirExplorador() { if (typeof Asistente !== "undefined") Asistente.apagar(); VRpc.apagar(); Voz.callar(); detenerCamara(); cancelAnimationFrame(raf3d); insp = null; window.onkeydown = null; }

/* Tarjeta de acceso al explorador */
function tarjetaExplorador(t) {
  const n = (t.partesVistas || []).filter(k => PARTES_REALISTA.includes(k)).length;
  return `
  <div class="accion-card explorador-card">
    <div class="ac-ico">3D</div>
    <div class="info"><small class="muted">Aprende · material de consulta</small><b>Explorador del motor</b>
      <small class="muted">Arma y desarma un motor diésel en 3D y conoce cada parte: qué es, para qué sirve y en qué módulo se estudia. No es examen.</small>
      <small>Partes revisadas: <b>${n} de ${PARTES_REALISTA.length}</b></small>
    </div>
    <div class="acciones"><button class="primario" data-accion="v3d-iniciar">Abrir explorador</button></div>
  </div>`;
}

/* Tarjeta de acceso al autobús 3D */
function tarjetaBus(t) {
  const n = (t.seccionesVistas || []).length;
  return `
  <div class="accion-card explorador-card bus-card">
    <div class="ac-ico">BUS</div>
    <div class="info"><small class="muted">Aprende · material de consulta</small><b>Autobús 3D por secciones</b>
      <small class="muted">Divide el autobús en sus 9 secciones con la mano abierta, elige una con un pellizco y abre su guía de mantenimiento; dentro de cada sección, desarma sus componentes.</small>
      <small>Guías revisadas: <b>${Math.min(n, 9)} de 9</b></small>
    </div>
    <div class="acciones"><button class="primario" data-accion="v3d-bus-iniciar">Abrir autobús 3D</button></div>
  </div>`;
}

/* Sensores del guante como botones en los exploradores 3D: izquierdo = armar, derecho = desarmar */
Guante.escuchar(m => {
  if (estado.vista !== "inspeccion3d" || !insp) return;
  if (m === "izquierdo") { insp.objetivo = 0; Guante.pellizco(); }
  if (m === "derecho") { insp.objetivo = 1; Guante.pellizco(); }
});
