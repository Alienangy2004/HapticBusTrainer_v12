/* =====================================================================
   VISOR WebGL DEL MODELO REALISTA (engine.glb reducido, en modelo_motor.js)
   ---------------------------------------------------------------------
   - Dibuja ~106 mil triángulos con WebGL (tarjeta de video), sin librerías.
   - Desarmado APROXIMADO POR ZONAS: el modelo original es una sola malla
     (no trae piezas separadas), así que se dividió en 7 zonas.
   - Las fallas se agregan como objetos superpuestos en su lugar
     (tornillo salido, banda gastada, manguera rota, filtro con fuga).
   - Selección: se lanza un rayo desde el puntero y se busca el triángulo
     más cercano (funciona también con el motor desarmado).
   Usa la misma cámara que el visor simple: yaw, pitch y zoom de "insp".
   ===================================================================== */

const MotorGL = (() => {
  const OFF_ZONA = [[0, 0, 0], [0, 0.9, 0], [0, -0.7, 0], [-0.9, 0, 0], [0.9, 0, 0], [0, 0.1, 0.8], [0, 0, -0.8], [0, 0, 0]]; // 7 = sin desarmado
  const COMP_ZONA = ["z0", "z1", "z2", "z3", "z4", "z5", "z6"];
  const PISO_Y = -1.31;
  let gl = null, prog = null, cvGL = null, datos = null, falla = null, nIdx = 0, ultimoPick = null;

  const disponible = () => typeof MODELO_MOTOR !== "undefined" && !!document.createElement("canvas").getContext("webgl");
  function nombres() { // nombres de las zonas para el resto de la app
    MODELO_MOTOR.zonas.forEach((n, k) => { COMPONENTES_3D["z" + k] = n; });
  }

  /* ---------- Geometría: modelo + objetos de falla ---------- */
  function decodificar() {
    const M = MODELO_MOTOR, bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    const q = new Int16Array(bin(M.pos)), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) pos[i] = q[i] / M.escala;
    const nor = M.nor ? Float32Array.from(new Int8Array(bin(M.nor)), v => v / 127) : null; // normales del modelo original
    return { pos, nor, col: new Uint8Array(bin(M.col)), zona: new Uint8Array(bin(M.zona)), idx: new Uint32Array(bin(M.idx)), ao: M.ao ? new Uint8Array(bin(M.ao)) : null };
  }
  // Objetos superpuestos (usan caja/tubo del visor simple) -> triángulos
  function objetosFalla(f) {
    const A = MODELO_MOTOR.anclas, caras = [];
    const add = (fn, zona) => { const n0 = caras.length; fn(); for (let i = n0; i < caras.length; i++) caras[i].zona = zona; };
    const dirF = V3.norm([0.15, -0.12, -1]), pF = A.filtro_aceite.p;
    // Filtro de aceite (existe siempre; en la falla está chueco y con fuga)
    add(() => {
      const fin = f === "filtro_aceite" ? V3.add(pF, V3.add(V3.mul(dirF, 0.32), [0.07, -0.12, 0])) : V3.add(pF, V3.mul(dirF, 0.32));
      tubo(caras, V3.add(pF, V3.mul(dirF, -0.08)), fin, 0.13, "#e8e8e8", "filtro_aceite", 16);
      if (f === "filtro_aceite") {
        caja(caras, [pF[0] + 0.04, pF[1] - 0.3, pF[2] - 0.03], [0.05, 0.42, 0.03], "#111111", "filtro_aceite"); // escurrimiento sobre el bloque
        caja(caras, [pF[0] + 0.05, PISO_Y + 0.006, pF[2] - 0.45], [0.75, 0.012, 0.55], "#0b0b0b", "filtro_aceite");
      }
    }, f === "filtro_aceite" ? 6 : 6);
    // Unión de la tubería del turbo: 4 tornillos (en la falla, uno salido y hollín)
    add(() => {
      const pB = A.brida.p, n = [0, 0, 1];
      [[0.07, 0.07], [-0.07, 0.07], [-0.07, -0.07], [0.07, -0.07]].forEach(([dx, dy], i) => {
        const flojo = f === "brida" && i === 1, base = [pB[0] + dx, pB[1] + dy, pB[2] + 0.01];
        tubo(caras, base, V3.add(base, V3.mul(n, flojo ? 0.28 : 0.06)), 0.028, flojo ? "#d9a441" : "#a7acb3", "brida", 8);
      });
      if (f === "brida") caja(caras, [pB[0] - 0.12, pB[1] + 0.12, pB[2] + 0.02], [0.3, 0.2, 0.02], "#121212", "brida");
    }, 5);
    // Banda gastada: tramos claros y fibras sueltas
    if (f === "banda") add(() => {
      A.banda_puntos.forEach((p, i) => {
        caja(caras, [p[0] - 0.03, p[1], p[2]], [0.05, 0.07, 0.07], "#cdb998", "banda");
        if (i % 3 === 0) tubo(caras, [p[0] - 0.04, p[1], p[2]], [p[0] - 0.16, p[1] - 0.05, p[2] + 0.04], 0.012, "#bfa784", "banda", 5);
      });
    }, 3);
    // Manguera rota: grieta roja y goteo de refrigerante
    if (f === "manguera") add(() => {
      const p = A.manguera.p, n = A.manguera.n, c = V3.add(p, V3.mul(n, 0.02));
      caja(caras, c, [0.16, 0.05, 0.1], "#e0352b", "manguera");
      caja(caras, [p[0], p[1] - 0.18, p[2] + 0.05], [0.035, 0.22, 0.035], "#36c46b", "manguera");
      caja(caras, [p[0] + 0.05, p[1] - 0.45, p[2] + 0.08], [0.03, 0.12, 0.03], "#36c46b", "manguera");
    }, 5);
    if (f === "manguera") add(() => caja(caras, [A.manguera.p[0], PISO_Y + 0.006, A.manguera.p[2] + 0.35], [0.55, 0.012, 0.45], "#2fae5f", "manguera"), 7);
    return caras;
  }

  function construir(f) {
    const m = decodificar(), ov = objetosFalla(f);
    // triangular los polígonos superpuestos (abanico) y el piso
    const opos = [], ocol = [], ozon = [], ogrp = [], oidx = [];
    const compsOv = ["filtro_aceite", "brida", "banda", "manguera", "piso"];
    const poly = (pts, col, zona, comp) => {
      const base = opos.length / 3;
      pts.forEach(p => { opos.push(p[0], p[1], p[2]); ocol.push(col[0], col[1], col[2]); ozon.push(zona); ogrp.push(10 + compsOv.indexOf(comp)); });
      for (let k = 1; k < pts.length - 1; k++) oidx.push(base, base + k, base + k + 1);
    };
    ov.forEach(c => poly(c.pts, c.col, c.zona, c.comp));
    const NX = 30, NZ = 22; // piso: malla con sombra suave (más oscura bajo el motor)
    for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
      const x0 = -3 + 6 * i / NX, x1 = -3 + 6 * (i + 1) / NX, z0 = -2.2 + 4.4 * k / NZ, z1 = -2.2 + 4.4 * (k + 1) / NZ;
      const sombra = (x, z) => [214, 219, 226].map(v => Math.round(v * (1 - 0.38 * Math.exp(-(x * x / 2.2 + z * z / 1.1)))));
      const base = opos.length / 3, esq = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
      esq.forEach(([x, z]) => { opos.push(x, PISO_Y, z); ocol.push(...sombra(x, z)); ozon.push(7); ogrp.push(10 + compsOv.indexOf("piso")); });
      oidx.push(base, base + 1, base + 2, base, base + 2, base + 3); // color por esquina: sombra sin escalones
    }
    // unir modelo + superpuestos
    const nv = m.pos.length / 3, nvo = opos.length / 3, N = nv + nvo;
    const pos = new Float32Array(N * 3), col = new Uint8Array(N * 3), zon = new Float32Array(N), grp = new Float32Array(N);
    pos.set(m.pos); pos.set(opos, nv * 3); col.set(m.col); col.set(ocol, nv * 3);
    const ao = new Uint8Array(N).fill(255); if (m.ao) ao.set(m.ao); // oclusión ambiental (1 en los objetos agregados)
    for (let i = 0; i < nv; i++) { zon[i] = m.zona[i]; grp[i] = m.zona[i]; }
    for (let i = 0; i < nvo; i++) { zon[nv + i] = ozon[i]; grp[nv + i] = ogrp[i]; }
    const idx = new Uint32Array(m.idx.length + oidx.length); idx.set(m.idx); for (let i = 0; i < oidx.length; i++) idx[m.idx.length + i] = oidx[i] + nv;
    // normales: las del modelo original (correctas) y, para los objetos agregados, calculadas por cara
    const nor = new Float32Array(N * 3);
    if (m.nor) nor.set(m.nor);
    for (let t = m.nor ? m.idx.length : 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; }
    }
    return { pos, col, zon, grp, idx, nor, ao, compsOv, nv };
  }

  /* ---------- WebGL ---------- */
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float z; attribute float g; attribute float a;
    uniform vec3 off[8]; uniform float e; uniform mat3 R; uniform float D, F, W, H, hov, ok;
    varying vec3 vc; varying vec3 vn; varying vec3 vq; varying float vh; varying float vok; varying float va; varying float vp;
    void main() {
      vp = abs(g - 14.0) < 0.5 ? 1.0 : 0.0;
      vec3 q = R * (p + off[int(z + 0.5)] * e); vq = q; va = a;
      float w = D - q.z;
      gl_Position = vec4(q.x * F / (W * 0.5), q.y * F / (H * 0.5), (w * 20.1 - 4.0) / 19.9, w);
      vn = R * n; vc = c; vh = abs(g - hov) < 0.5 ? 1.0 : 0.0; vok = abs(g - ok) < 0.5 ? 1.0 : 0.0;
    }`;
  // Iluminación: luz principal + relleno + cielo/suelo + brillo metálico (Blinn-Phong)
  const FS = `#extension GL_OES_standard_derivatives : enable
    precision highp float; varying vec3 vc; varying vec3 vn; varying vec3 vq; varying float vh; varying float vok; varying float va; varying float vp;
    uniform float D;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      if (vp > 0.5) { gl_FragColor = vec4(vc, 1.0); return; } // piso: color con sombra ya calculada
      // El modelo original trae normales inconsistentes (zonas invertidas). Se usa la normal
      // geométrica de cada triángulo (calculada en la tarjeta de video) orientada hacia la cámara.
      vec3 n = normalize(cross(dFdx(vq), dFdy(vq))); if (n.z < 0.0) n = -n;
      vec3 V = normalize(vec3(0.0, 0.0, D) - vq);
      float ao = mix(0.35, 1.0, sqrt(va));              // oclusión ambiental por vértice (huecos más oscuros)
      vec3 L1 = normalize(vec3(0.45, 0.75, 0.55)), L2 = normalize(vec3(-0.65, 0.2, 0.35));
      float d1 = max(dot(n, L1), 0.0), d2 = max(dot(n, L2), 0.0);
      vec3 base = pow(vc, vec3(2.2));
      vec3 cielo = mix(vec3(0.16, 0.15, 0.14), vec3(0.6, 0.62, 0.66), 0.5 + 0.5 * n.y);
      vec3 col = base * cielo * ao * 0.6 + base * vec3(1.15, 1.1, 1.02) * d1 * mix(1.0, ao, 0.6) + base * vec3(0.3, 0.32, 0.38) * d2 * ao;
      float brillo = pow(max(dot(n, normalize(L1 + V)), 0.0), 40.0);
      col += vec3(0.22 * brillo) * ao;
      col += vec3(0.08, 0.1, 0.12) * pow(1.0 - max(dot(n, V), 0.0), 3.0) * ao;
      col = pow(aces(col), vec3(1.0 / 2.2));
      col *= 1.0 + 0.25 * vh;
      col = mix(col, vec3(0.62, 0.42, 1.0), 0.4 * vok);
      gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
    }`;
  function iniciar(canvasGL, f) {
    cvGL = canvasGL; falla = f; nombres();
    gl = cvGL.getContext("webgl", { antialias: true }); if (!gl) return false;
    if (!gl.getExtension("OES_element_index_uint") || !gl.getExtension("OES_standard_derivatives")) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    datos = construir(f);
    const buf = (arr, nombre, n, tipo, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, nombre); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, tipo, norm, 0, 0); };
    buf(datos.pos, "p", 3, gl.FLOAT, false); buf(datos.nor, "n", 3, gl.FLOAT, false); buf(datos.col, "c", 3, gl.UNSIGNED_BYTE, true);
    buf(datos.zon, "z", 1, gl.FLOAT, false); buf(datos.grp, "g", 1, gl.FLOAT, false); buf(datos.ao, "a", 1, gl.UNSIGNED_BYTE, true);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, datos.idx, gl.STATIC_DRAW);
    nIdx = datos.idx.length; gl.enable(gl.DEPTH_TEST);
    gl.uniform3fv(gl.getUniformLocation(prog, "off"), new Float32Array(OFF_ZONA.flat()));
    return true;
  }
  function camara(W, H) {
    const cy = Math.cos(insp.yaw), sy = Math.sin(insp.yaw), cp = Math.cos(insp.pitch), sp = Math.sin(insp.pitch);
    const e = factorDesarme(), zv = insp.zoom * (1 - 0.32 * e); // al desarmar se aleja un poco para que quepa
    return { R: [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]], e, D: 7.5 / zv, F: Math.min(W, H) * 1.25, W, H };
  }
  const aplicar = (R, v) => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
  const proyectar = (K, v) => { const q = aplicar(K.R, v), w = K.D - q[2]; return [K.W / 2 + K.F * q[0] / w, K.H / 2 - K.F * q[1] / w, q[2]]; };
  const grupoDe = comp => comp == null ? -1 : comp.startsWith("z") ? +comp.slice(1) : 10 + datos.compsOv.indexOf(comp);

  /* ---------- Dibujo (WebGL + etiquetas en el canvas 2D de arriba) ---------- */
  function dibujar(cv2d) {
    const W = cv2d.width, H = cv2d.height;
    if (cvGL.width !== W || cvGL.height !== H) { cvGL.width = W; cvGL.height = H; }
    const K = camara(W, H);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = n => gl.getUniformLocation(prog, n);
    gl.uniformMatrix3fv(u("R"), false, new Float32Array([K.R[0][0], K.R[1][0], K.R[2][0], K.R[0][1], K.R[1][1], K.R[2][1], K.R[0][2], K.R[1][2], K.R[2][2]]));
    gl.uniform1f(u("e"), K.e); gl.uniform1f(u("D"), K.D); gl.uniform1f(u("F"), K.F); gl.uniform1f(u("W"), W); gl.uniform1f(u("H"), H);
    gl.uniform1f(u("hov"), grupoDe(insp.hover)); gl.uniform1f(u("ok"), grupoDe(insp.seleccion));
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
    // capa 2D: etiquetas, texto y puntero de la mano
    const ctx = cv2d.getContext("2d"), dpr = devicePixelRatio; ctx.clearRect(0, 0, W, H);
    if (K.e > 0.12 || insp.etiquetas) etiquetas(ctx, K);
    ctx.font = `600 ${12 * dpr}px system-ui, sans-serif`; ctx.fillStyle = "rgba(15,33,64,.75)"; ctx.textBaseline = "alphabetic";
    ctx.fillText(K.e > 0 ? `Desarmado por zonas ${Math.round(K.e * 100)} %` : "Modelo realista · usa Desarmar para separar las partes", 12 * dpr, H - 12 * dpr);
    if (insp.punteroMano) { const m = insp.punteroMano; ctx.beginPath(); ctx.arc(m.x, m.y, 16 * dpr, 0, Math.PI * 2); ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "#a855f7"; ctx.stroke(); if (m.pellizco) { ctx.fillStyle = "rgba(168,85,247,.45)"; ctx.fill(); } }
    insp.proyectadas = []; // (el visor simple las usa; aquí la selección es por rayo)
  }
  function etiquetas(ctx, K) {
    const dpr = devicePixelRatio, fs = 12 * dpr, W = K.W, H = K.H;
    const lista = MODELO_MOTOR.centros.map((c, k) => ({ comp: "z" + k, p: V3.add(c, V3.mul(OFF_ZONA[k], K.e)) }))
      .concat([{ comp: "filtro_aceite", p: V3.add(MODELO_MOTOR.anclas.filtro_aceite.p, V3.mul(OFF_ZONA[6], K.e)) }, { comp: "brida", p: V3.add(MODELO_MOTOR.anclas.brida.p, V3.mul(OFF_ZONA[5], K.e)) }])
      .map(l => { const s = proyectar(K, l.p); return { comp: l.comp, x: s[0], y: s[1], z: s[2] }; }).sort((a, b) => a.z - b.z);
    ctx.font = `600 ${fs}px system-ui, sans-serif`; ctx.textBaseline = "middle"; ctx.globalAlpha = insp.etiquetas ? 1 : Math.min(1, (K.e - 0.12) / 0.3);
    const ocupados = [];
    lista.forEach(l => {
      const txt = COMPONENTES_3D[l.comp], w = ctx.measureText(txt).width + 12 * dpr, h = fs + 8 * dpr, der = l.x >= W / 2;
      let lx = Math.max(4 * dpr, Math.min(W - w - 4 * dpr, der ? l.x + 26 * dpr : l.x - 26 * dpr - w)), ly = l.y - 22 * dpr;
      for (let k = 0; k < 12 && ocupados.some(o => Math.abs(o.y - ly) < h + 2 * dpr && lx < o.x + o.w && lx + w > o.x); k++) ly += h + 2 * dpr;
      ly = Math.max(h, Math.min(H - h * 2, ly)); ocupados.push({ x: lx, y: ly, w });
      ctx.strokeStyle = "#0f2140"; ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(der ? lx : lx + w, ly); ctx.stroke();
      ctx.beginPath(); ctx.arc(l.x, l.y, 3 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#0f2140"; ctx.fill();
      ctx.fillStyle = l.comp === insp.seleccion || l.comp === insp.hover ? "#7c3aed" : "rgba(15,33,64,.88)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(lx, ly - h / 2, w, h, 6 * dpr); ctx.fill(); } else ctx.fillRect(lx, ly - h / 2, w, h);
      ctx.fillStyle = "#fff"; ctx.fillText(txt, lx + 6 * dpr, ly);
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- Selección por rayo ---------- */
  function elegir(sx, sy, W, H) {
    const K = camara(W, H), R = K.R;
    const Rt = v => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
    const o = Rt([0, 0, K.D]), d = Rt([(sx - W / 2) / K.F, -(sy - H / 2) / K.F, -1]);
    const P = datos.pos, I = datos.idx, Z = datos.zon, e = K.e;
    let mejor = Infinity, tri = -1;
    const off = OFF_ZONA.map(v => [v[0] * e, v[1] * e, v[2] * e]);
    for (let t = 0; t < I.length; t += 3) {
      const ia = I[t] * 3, ib = I[t + 1] * 3, ic = I[t + 2] * 3, of = off[Z[I[t]]];
      const ax = P[ia] + of[0], ay = P[ia + 1] + of[1], az = P[ia + 2] + of[2];
      const e1x = P[ib] - P[ia], e1y = P[ib + 1] - P[ia + 1], e1z = P[ib + 2] - P[ia + 2];
      const e2x = P[ic] - P[ia], e2y = P[ic + 1] - P[ia + 1], e2z = P[ic + 2] - P[ia + 2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
      const det = e1x * px + e1y * py + e1z * pz; if (det > -1e-9 && det < 1e-9) continue;
      const inv = 1 / det, tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az;
      const u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < 0 || u + v > 1) continue;
      const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (dist > 0 && dist < mejor) { mejor = dist; tri = t; }
    }
    if (tri < 0) return null;
    const g = datos.grp[I[tri]];
    if (g >= 10) return datos.compsOv[g - 10];
    // punto de impacto (sin desarmado) para las zonas especiales de la banda y la manguera
    const z = Z[I[tri]], hit = [o[0] + d[0] * mejor - off[z][0], o[1] + d[1] * mejor - off[z][1], o[2] + d[2] * mejor - off[z][2]];
    const A = MODELO_MOTOR.anclas, dist = p => Math.hypot(hit[0] - p[0], hit[1] - p[1], hit[2] - p[2]);
    if (z === 3 && dist(A.banda.p) < 0.32) return "banda";
    return COMP_ZONA[z];
  }
  // la selección cuesta ~100 mil pruebas: se limita la frecuencia al pasar el puntero
  function elegirRapido(sx, sy, W, H) {
    const ahora = performance.now();
    if (ultimoPick && ahora - ultimoPick.t < 90 && Math.hypot(sx - ultimoPick.x, sy - ultimoPick.y) < 6 * devicePixelRatio) return ultimoPick.r;
    const r = elegir(sx, sy, W, H); ultimoPick = { t: ahora, x: sx, y: sy, r }; return r;
  }
  // orientación inicial: la falla empieza del lado que no se ve
  const YAW_INICIAL = { brida: Math.PI, manguera: Math.PI, filtro_aceite: 0, banda: -Math.PI / 2 };

  return { disponible, iniciar, dibujar, elegir, elegirRapido, YAW_INICIAL };
})();
