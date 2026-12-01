/* =====================================================================
   HERRAMIENTAS EN 3D (modelos procedurales, sin librerías)
   ---------------------------------------------------------------------
   Cada herramienta se arma con primitivas (cajas, cilindros, anillos y
   tubos curvos) y se dibuja girando lentamente en un <canvas class="herr3d">.
   Un solo ciclo de animación dibuja todos los lienzos visibles.
   Usa V3, hex, caja y tubo de inspeccion3d.js.
   ===================================================================== */

/* ---------- Primitivas extra ---------- */
// Caja orientada: centro c, tamaño s, girada "ang" radianes sobre el eje Z (y opcionalmente "angY" sobre Y)
function cajaR(caras, c, s, color, ang = 0, angY = 0) {
  const n0 = caras.length; caja(caras, [0, 0, 0], s, color, "h");
  const cz = Math.cos(ang), sz = Math.sin(ang), cy = Math.cos(angY), sy = Math.sin(angY);
  for (let i = n0; i < caras.length; i++) caras[i].pts = caras[i].pts.map(p => {
    const x = p[0] * cz - p[1] * sz, y = p[0] * sz + p[1] * cz, z = p[2];
    return [c[0] + x * cy + z * sy, c[1] + y, c[2] - x * sy + z * cy];
  });
}
// Tubo que sigue una lista de puntos
function tuboCurvo(caras, pts, r, color, seg = 8) { for (let i = 0; i + 1 < pts.length; i++) tubo(caras, pts[i], pts[i + 1], r, color, "h", seg); }
// Anillo (toro aproximado) en el plano XY
function anillo(caras, c, R, r, color, n = 18, desde = 0, hasta = Math.PI * 2) {
  const pts = []; for (let i = 0; i <= n; i++) { const a = desde + (hasta - desde) * i / n; pts.push([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), c[2]]); }
  tuboCurvo(caras, pts, r, color, 8);
}
// Curva suave de a a b con una "panza" hacia el punto de control m
const curva = (a, m, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(k => u * u * a[k] + 2 * u * t * m[k] + t * t * b[k]); });
// Carátula de manómetro mirando hacia +Z
function manometro(caras, c, r, colorAro = "#2b2f36") {
  tubo(caras, [c[0], c[1], c[2] - 0.06], [c[0], c[1], c[2] + 0.04], r, colorAro, "h", 20);
  tubo(caras, [c[0], c[1], c[2] + 0.04], [c[0], c[1], c[2] + 0.05], r * 0.86, "#f4f4f0", "h", 20);
  cajaR(caras, [c[0] + r * 0.25, c[1] + r * 0.18, c[2] + 0.06], [r * 0.6, r * 0.07, 0.01], "#d32f2f", 0.6);
}

/* ---------- Colores ---------- */
const CH = { acero: "#b8bec7", aceroOsc: "#7d848e", negro: "#24272c", hule: "#1b1d21", rojo: "#d23a2f", amarillo: "#f2b51d", azul: "#2563eb", naranja: "#ea7a1c", madera: "#b07a45", vidrio: "#9fd3e6", blanco: "#eef1f4", verde: "#2f9e5b" };

/* ---------- Modelos ---------- */
const MODELOS_HERR = {
  probador_tapas(f) { // bomba manual con manómetro, manguera y adaptador de tapa
    tubo(f, [-0.15, -0.7, 0], [-0.15, 0.35, 0], 0.17, CH.rojo, "h", 16);
    tubo(f, [-0.15, 0.35, 0], [-0.15, 0.75, 0], 0.04, CH.acero, "h", 8);
    cajaR(f, [-0.15, 0.78, 0], [0.5, 0.08, 0.1], CH.negro);
    manometro(f, [0.22, 0.05, 0.05], 0.2);
    tuboCurvo(f, curva([-0.02, -0.55, 0], [0.5, -0.9, 0.1], [0.65, -0.3, 0]), 0.04, CH.hule);
    tubo(f, [0.65, -0.3, 0], [0.65, -0.05, 0], 0.15, CH.aceroOsc, "h", 16);
    tubo(f, [0.65, -0.05, 0], [0.65, 0.02, 0], 0.18, CH.acero, "h", 16);
  },
  llave_davco(f) { // llave de collar: aro grande dentado + mango
    anillo(f, [-0.25, 0.2, 0], 0.42, 0.07, CH.azul, 22);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cajaR(f, [-0.25 + 0.33 * Math.cos(a), 0.2 + 0.33 * Math.sin(a), 0], [0.1, 0.06, 0.14], CH.azul, a); }
    cajaR(f, [0.4, -0.45, 0], [0.95, 0.16, 0.12], CH.azul, -0.78);
    cajaR(f, [0.62, -0.67, 0], [0.4, 0.2, 0.16], CH.negro, -0.78);
  },
  hidrometro(f) { // probeta de vidrio con pera de hule y flotador
    tubo(f, [0, -0.85, 0], [0, 0.45, 0], 0.16, CH.vidrio, "h", 18);
    tubo(f, [0, 0.45, 0], [0, 0.75, 0], 0.2, CH.hule, "h", 18);
    tubo(f, [0, 0.75, 0], [0, 0.9, 0], 0.1, CH.hule, "h", 12);
    tubo(f, [0, -0.85, 0], [0, -1.05, 0], 0.05, CH.hule, "h", 10);
    tubo(f, [0, -0.6, 0.02], [0, 0.2, 0.02], 0.05, CH.blanco, "h", 10);
    tubo(f, [0, -0.7, 0.02], [0, -0.55, 0.02], 0.08, CH.rojo, "h", 10);
  },
  probador_aire(f) { // regulador con manómetro, válvula y tapón de prueba
    cajaR(f, [-0.25, 0, 0], [0.5, 0.42, 0.3], CH.aceroOsc);
    manometro(f, [-0.25, 0.42, 0.02], 0.22);
    tubo(f, [-0.25, 0.2, 0], [-0.25, 0.3, 0], 0.05, CH.acero, "h", 8);
    tubo(f, [0, 0, 0], [0.35, 0, 0], 0.06, CH.acero, "h", 10);
    cajaR(f, [0.2, 0.12, 0], [0.08, 0.2, 0.05], CH.rojo);
    tuboCurvo(f, curva([0.35, 0, 0], [0.7, -0.1, 0.1], [0.55, -0.6, 0]), 0.045, CH.hule);
    tubo(f, [0.55, -0.6, 0], [0.55, -0.85, 0], 0.17, CH.negro, "h", 16);
  },
  calibrador_banda(f) { // cuerpo largo con escala, ganchos y émbolo
    cajaR(f, [0, 0.15, 0], [1.5, 0.22, 0.16], CH.amarillo);
    cajaR(f, [0.1, 0.15, 0.085], [0.8, 0.12, 0.01], CH.blanco);
    for (let i = 0; i < 9; i++) cajaR(f, [-0.28 + i * 0.095, 0.17, 0.095], [0.012, i % 2 ? 0.05 : 0.08, 0.01], CH.negro);
    cajaR(f, [-0.68, -0.08, 0], [0.08, 0.3, 0.1], CH.acero); cajaR(f, [-0.6, -0.22, 0], [0.22, 0.06, 0.1], CH.acero);
    cajaR(f, [0.68, -0.08, 0], [0.08, 0.3, 0.1], CH.acero); cajaR(f, [0.6, -0.22, 0], [0.22, 0.06, 0.1], CH.acero);
    tubo(f, [0, 0.04, 0], [0, -0.3, 0], 0.04, CH.acero, "h", 10);
    tubo(f, [0, 0.26, 0], [0, 0.45, 0], 0.07, CH.negro, "h", 12);
  },
  estetoscopio(f) { // varilla de prueba, diafragma y manguera a los auriculares
    tubo(f, [0.15, -0.95, 0], [0.15, -0.2, 0], 0.025, CH.acero, "h", 8);
    tubo(f, [0.15, -0.2, 0], [0.15, 0.05, 0], 0.17, CH.aceroOsc, "h", 18);
    tuboCurvo(f, curva([0.15, 0.05, 0], [0.1, 0.55, 0.1], [-0.2, 0.55, 0]), 0.035, CH.hule);
    tuboCurvo(f, curva([-0.2, 0.55, 0], [-0.55, 0.6, 0.2], [-0.5, 0.95, 0.2]), 0.03, CH.acero);
    tuboCurvo(f, curva([-0.2, 0.55, 0], [-0.55, 0.6, -0.2], [-0.5, 0.95, -0.2]), 0.03, CH.acero);
    tubo(f, [-0.5, 0.95, 0.2], [-0.5, 1.02, 0.2], 0.05, CH.negro, "h", 10);
    tubo(f, [-0.5, 0.95, -0.2], [-0.5, 1.02, -0.2], 0.05, CH.negro, "h", 10);
  },
  vcads(f) { // laptop + unidad de interfaz con cable
    cajaR(f, [-0.15, -0.35, 0.15], [1.1, 0.06, 0.7], CH.negro);
    cajaR(f, [-0.15, -0.31, 0.2], [0.95, 0.02, 0.45], "#3a3f47");
    cajaR(f, [-0.15, 0.03, -0.25], [1.1, 0.72, 0.05], CH.negro, 0, 0); // pantalla
    cajaR(f, [-0.15, 0.04, -0.22], [0.98, 0.6, 0.01], "#1f6fb2");
    cajaR(f, [0.72, -0.22, 0.25], [0.3, 0.32, 0.18], CH.amarillo);
    tuboCurvo(f, curva([0.4, -0.34, 0.3], [0.5, -0.4, 0.5], [0.72, -0.38, 0.3]), 0.025, CH.hule);
  },
  cepillo(f) { // mango de madera y cerdas de alambre
    cajaR(f, [-0.35, 0.05, 0], [1.1, 0.14, 0.18], CH.madera);
    cajaR(f, [0.35, -0.02, 0], [0.55, 0.12, 0.26], CH.madera);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) tubo(f, [0.14 + i * 0.08, -0.08, -0.08 + k * 0.08], [0.14 + i * 0.08, -0.3, -0.08 + k * 0.08], 0.018, CH.acero, "h", 5);
  },
  probador_bateria(f) { // equipo con pantalla, botones y dos pinzas
    cajaR(f, [0, 0.15, 0], [0.8, 0.95, 0.28], CH.rojo);
    cajaR(f, [0, 0.35, 0.145], [0.55, 0.3, 0.01], "#173d2a");
    [[-0.15, 0], [0.15, 0]].forEach(([x]) => tubo(f, [x, 0, 0.14], [x, 0, 0.18], 0.06, CH.negro, "h", 10));
    tuboCurvo(f, curva([-0.2, -0.33, 0], [-0.4, -0.8, 0.1], [-0.55, -0.7, 0.2]), 0.035, CH.rojo);
    tuboCurvo(f, curva([0.2, -0.33, 0], [0.4, -0.8, 0.1], [0.55, -0.7, 0.2]), 0.035, CH.negro);
    cajaR(f, [-0.6, -0.75, 0.2], [0.22, 0.08, 0.12], CH.rojo, 0.4); cajaR(f, [0.6, -0.75, 0.2], [0.22, 0.08, 0.12], CH.negro, -0.4);
  },
  adaptador_refrigerante(f) { // cuello de radiador con válvula y conexión
    tubo(f, [0, -0.6, 0], [0, -0.1, 0], 0.32, CH.acero, "h", 20);
    tubo(f, [0, -0.1, 0], [0, 0.02, 0], 0.38, CH.aceroOsc, "h", 20);
    tubo(f, [0, 0.02, 0], [0, 0.45, 0], 0.08, CH.acero, "h", 12);
    cajaR(f, [0, 0.3, 0], [0.32, 0.08, 0.08], CH.rojo);
    tuboCurvo(f, curva([0, 0.45, 0], [0.1, 0.9, 0.1], [0.6, 0.7, 0]), 0.045, CH.hule);
    tubo(f, [-0.38, -0.6, 0], [0.38, -0.6, 0], 0.03, CH.aceroOsc, "h", 6);
  },
  torquimetro(f) { // mango largo, escala y matraca
    tubo(f, [-0.9, 0, 0], [0.45, 0, 0], 0.07, CH.acero, "h", 12);
    tubo(f, [-0.9, 0, 0], [-0.45, 0, 0], 0.095, CH.negro, "h", 12);
    tubo(f, [0.45, 0, 0], [0.62, 0, 0], 0.09, CH.aceroOsc, "h", 12);
    tubo(f, [0.75, 0, -0.07], [0.75, 0, 0.07], 0.16, CH.acero, "h", 18);
    cajaR(f, [0.75, 0, -0.15], [0.12, 0.12, 0.12], CH.aceroOsc);
    for (let i = 0; i < 7; i++) cajaR(f, [-0.25 + i * 0.08, 0.072, 0], [0.012, 0.01, 0.1], CH.negro);
  },
  multimetro(f) { // cuerpo amarillo, pantalla, perilla y puntas
    cajaR(f, [0, 0.1, 0], [0.7, 1.05, 0.22], CH.amarillo);
    cajaR(f, [0, 0.1, 0.005], [0.6, 0.95, 0.22], CH.negro);
    cajaR(f, [0, 0.38, 0.12], [0.46, 0.24, 0.01], "#a8c4a0");
    tubo(f, [0, -0.05, 0.11], [0, -0.05, 0.17], 0.15, CH.aceroOsc, "h", 18);
    cajaR(f, [0, -0.05, 0.18], [0.04, 0.22, 0.02], CH.blanco, 0.5);
    tuboCurvo(f, curva([-0.12, -0.42, 0.05], [-0.3, -0.9, 0.2], [-0.6, -0.7, 0.2]), 0.03, CH.rojo);
    tuboCurvo(f, curva([0.12, -0.42, 0.05], [0.3, -0.9, 0.2], [0.6, -0.7, 0.2]), 0.03, CH.negro);
    tubo(f, [-0.6, -0.7, 0.2], [-0.85, -0.55, 0.2], 0.035, CH.rojo, "h", 8); tubo(f, [0.6, -0.7, 0.2], [0.85, -0.55, 0.2], 0.035, CH.negro, "h", 8);
  },
  pinzas(f) { // pinzas de presión: mandíbulas, cuerpo y palanca
    cajaR(f, [0.55, 0.1, 0], [0.4, 0.1, 0.1], CH.acero, 0.15); cajaR(f, [0.55, -0.06, 0], [0.4, 0.1, 0.1], CH.acero, -0.15);
    cajaR(f, [0, 0.05, 0], [0.8, 0.14, 0.12], CH.aceroOsc, 0.05);
    cajaR(f, [-0.25, -0.2, 0], [0.75, 0.1, 0.1], CH.aceroOsc, 0.35);
    tubo(f, [-0.42, 0.03, 0], [-0.75, 0.0, 0], 0.05, CH.acero, "h", 10);
    tubo(f, [-0.8, 0.0, 0], [-0.88, 0.0, 0], 0.08, CH.rojo, "h", 12);
    cajaR(f, [-0.55, -0.33, 0], [0.35, 0.12, 0.13], CH.rojo, 0.35);
  },
  martillo(f) { // cabeza de acero y mango de madera
    tubo(f, [0, -0.95, 0], [0, 0.45, 0], 0.07, CH.madera, "h", 12);
    tubo(f, [0, -0.95, 0], [0, -0.55, 0], 0.085, CH.negro, "h", 12);
    cajaR(f, [0, 0.55, 0], [0.75, 0.22, 0.22], CH.aceroOsc);
    tubo(f, [0.37, 0.55, 0], [0.48, 0.55, 0], 0.12, CH.acero, "h", 14);
  },
  desarmador(f) { // mango de dos colores, vástago y punta plana
    tubo(f, [-0.95, 0, 0], [-0.25, 0, 0], 0.13, CH.rojo, "h", 14);
    tubo(f, [-0.7, 0, 0], [-0.45, 0, 0], 0.135, CH.amarillo, "h", 14);
    tubo(f, [-0.25, 0, 0], [0.75, 0, 0], 0.03, CH.acero, "h", 8);
    cajaR(f, [0.82, 0, 0], [0.14, 0.07, 0.015], CH.acero);
  },
  llave_cadena(f) { // mango y cadena en lazo
    cajaR(f, [-0.25, -0.2, 0], [1.2, 0.13, 0.1], CH.aceroOsc, 0.5);
    cajaR(f, [0.27, 0.12, 0], [0.22, 0.2, 0.14], CH.acero, 0.5);
    for (let i = 0; i < 14; i++) { const a = -1.0 + i / 13 * 4.6; cajaR(f, [0.48 + 0.3 * Math.cos(a), 0.34 + 0.3 * Math.sin(a), 0], [0.1, 0.05, 0.06], i % 2 ? CH.acero : CH.aceroOsc, a + Math.PI / 2); }
  }
};

/* ---------- Mallas (se construyen una vez, centradas y escaladas) ---------- */
const mallasHerr = {};
function mallaHerr(id) {
  if (mallasHerr[id]) return mallasHerr[id];
  const caras = []; (MODELOS_HERR[id] || (f => cajaR(f, [0, 0, 0], [0.8, 0.8, 0.8], CH.aceroOsc)))(caras);
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  caras.forEach(c => c.pts.forEach(p => { for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); } }));
  const cen = [0, 1, 2].map(k => (min[k] + max[k]) / 2), r = Math.max(...[0, 1, 2].map(k => max[k] - min[k])) / 2 || 1;
  caras.forEach(c => { c.pts = c.pts.map(p => [(p[0] - cen[0]) / r, (p[1] - cen[1]) / r, (p[2] - cen[2]) / r]); });
  return (mallasHerr[id] = caras);
}

/* ---------- Dibujo de una herramienta ---------- */
const LUZ_H = V3.norm([0.4, 0.75, 0.6]);
function dibujarHerr3D(cv, id, yaw, pitch) {
  const dpr = devicePixelRatio || 1, W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext("2d"); ctx.clearRect(0, 0, W, H);
  // sombra suave en el "piso"
  const g = ctx.createRadialGradient(W / 2, H * 0.86, 2, W / 2, H * 0.86, W * 0.38);
  g.addColorStop(0, "rgba(15,33,64,.22)"); g.addColorStop(1, "rgba(15,33,64,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.86, W * 0.38, H * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), D = 4.2, F = Math.min(W, H) * 1.95;
  const rot = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
  const lista = [];
  for (const c of mallaHerr(id)) {
    const r = c.pts.map(rot);
    let n = V3.cross(V3.sub(r[1], r[0]), V3.sub(r[2], r[0]));
    if (Math.hypot(n[0], n[1], n[2]) < 1e-9 && r.length > 3) n = V3.cross(V3.sub(r[2], r[0]), V3.sub(r[3], r[0]));
    n = V3.norm(n);
    if (V3.dot(n, V3.sub([0, 0, D], r[0])) <= 0) continue;
    const dif = Math.max(0, V3.dot(n, LUZ_H)), h = V3.norm(V3.add(LUZ_H, [0, 0, 1])), esp = Math.pow(Math.max(0, V3.dot(n, h)), 24);
    const luz = 0.42 + 0.62 * dif;
    lista.push({ s: r.map(p => [W / 2 + F * p[0] / (D - p[2]), H * 0.47 - F * p[1] / (D - p[2])]), z: r.reduce((a, p) => a + p[2], 0) / r.length,
      col: c.col.map(k => Math.min(255, Math.round(k * luz + 150 * esp))) });
  }
  lista.sort((a, b) => a.z - b.z);
  for (const f of lista) {
    ctx.beginPath(); f.s.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = `rgb(${f.col})`; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke();
  }
}

/* ---------- Ciclo de animación compartido ---------- */
let rafHerr = null;
const iniHerr = performance.now();
function herr3dCiclo() {
  const lienzos = document.querySelectorAll("canvas.herr3d");
  if (!lienzos.length) { rafHerr = null; return; }
  const t = (performance.now() - iniHerr) / 1000;
  lienzos.forEach((cv, i) => {
    const rapido = cv.closest(".tomada, .encima, .hs-flotante, .hs-usada") || cv.matches(":hover");
    const fase = cv._fase ?? (cv._fase = i * 0.9);
    cv._ang = (cv._ang ?? fase) + (rapido ? 0.045 : 0.012);
    dibujarHerr3D(cv, cv.dataset.herr, cv._ang, 0.32 + 0.08 * Math.sin(t * 0.7 + fase));
  });
  rafHerr = requestAnimationFrame(herr3dCiclo);
}
function herr3dArrancar() { if (!rafHerr) rafHerr = requestAnimationFrame(herr3dCiclo); }
const lienzoHerr = (id, cls = "") => `<canvas class="herr3d ${cls}" data-herr="${id}" aria-hidden="true"></canvas>`;
