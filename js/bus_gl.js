/* =====================================================================
   VISOR WebGL DEL AUTOBÚS
   ---------------------------------------------------------------------
   Dos modos (insp.modo):
   - "bus":     el autobús completo armado con sus 9 secciones. Al desarmar
                (insp.desarme) cada sección se separa (EXPLOSION_BUS).
   - "seccion": una sola sección (insp.seccion); al desarmar se separan sus
                componentes (comps[].off / spr de SECCIONES_BUS).
   Los modelos (js/modelos_bus/*.js) se cargan solo cuando se necesitan.
   La selección usa "picking" por color en la tarjeta de video: se dibuja la
   escena con un color por sección/componente y se lee el píxel del puntero.
   ===================================================================== */
const BusGL = (() => {
  let gl = null, prog = null, progP = null, cvGL = null, fbo = null, fboTam = "", listo = false;
  const mallas = {};   // buffers por modelo
  let piso = null;
  let cache = { t: 0, x: -1, y: -1, v: null };

  /* ---------- Carga de modelos (scripts bajo demanda) ---------- */
  const cargando = {};
  function cargar(claves) {
    return Promise.all(claves.map(k => {
      if (window.MODELOS_BUS && MODELOS_BUS[k]) return Promise.resolve();
      return cargando[k] || (cargando[k] = new Promise((ok, mal) => {
        const s = document.createElement("script"); s.src = `js/modelos_bus/${k}.js`;
        s.onload = ok; s.onerror = () => { delete cargando[k]; mal(new Error("No se pudo cargar el modelo " + k)); };
        document.head.appendChild(s);
      }));
    }));
  }
  // vista del autobús: versiones ligeras (_lod); vista de una sección: versión de alta calidad
  const modeloVista = clave => clave + "_lod";
  const modelosNecesarios = () => insp.modo === "bus" ? [...new Set(INSTANCIAS_BUS.map(i => modeloVista(i.modelo)))] : [modeloDeSeccion(seccionBus(insp.seccion))];

  function disponible() {
    try { const c = document.createElement("canvas").getContext("webgl"); return !!(c && c.getExtension("OES_element_index_uint")); } catch (e) { return false; }
  }

  /* ---------- Shaders ----------
     Iluminación física simplificada: color en espacio lineal, luz de cielo/suelo con oclusión
     ambiental (AO) por vértice, luz principal + relleno con brillo GGX según la rugosidad y
     metalicidad de cada vértice, luz de contorno y mapeo de tonos ACES. */
  const VS = `attribute vec3 p; attribute vec3 c; attribute float k; attribute vec3 n; attribute float a; attribute vec2 r; attribute vec2 u; varying vec2 vu;
    uniform mat3 R; uniform float D, F, W, H, uS, uE, uHov, uSel; uniform vec2 uRot; uniform vec3 uT, uC, uV;
    uniform vec3 off[12]; uniform vec3 spr[12]; uniform vec3 cen[12];
    varying vec3 vc; varying vec3 vq; varying vec3 vn; varying float vh; varying float vs; varying float vk; varying vec2 vw; varying float va; varying vec2 vr;
    void main() {
      int i = int(k + 0.5);
      vec3 m = p + (off[i] + spr[i] * sign(p - cen[i])) * uE;
      vec3 w = vec3(m.x * uRot.x + m.z * uRot.y, m.y, -m.x * uRot.y + m.z * uRot.x) * uS + uT;
      vec3 q = R * (w - uC) + uV; vq = q; vw = w.xz;
      vn = R * vec3(n.x * uRot.x + n.z * uRot.y, n.y, -n.x * uRot.y + n.z * uRot.x);
      float ww = D - q.z;
      gl_Position = vec4(q.x * F / (W * 0.5), q.y * F / (H * 0.5), (ww * 20.1 - 4.0) / 19.9, ww);
      vc = c; vk = k; va = a; vr = r; vu = u;
      vh = (uHov > 98.5 || abs(k - uHov) < 0.5) ? 1.0 : 0.0;
      vs = (uSel > 98.5 || abs(k - uSel) < 0.5) ? 1.0 : 0.0;
    }`;
  const FS = `precision highp float;
    varying vec3 vc; varying vec3 vq; varying vec3 vn; varying float vh; varying float vs; varying float vk; varying vec2 vw; varying float va; varying vec2 vr;
    uniform float uPiso, D; varying vec2 vu; uniform sampler2D uTex; uniform float uConTex;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 luz(vec3 n, vec3 V, vec3 L, vec3 col, vec3 dif, vec3 F0, float rough) {
      float NdL = max(dot(n, L), 0.0); if (NdL <= 0.0) return vec3(0.0);
      vec3 Hh = normalize(L + V); float NdH = max(dot(n, Hh), 0.0), NdV = max(dot(n, V), 0.05);
      float a2 = rough * rough * rough * rough;
      float dd = NdH * NdH * (a2 - 1.0) + 1.0; float Dg = a2 / (3.14159 * dd * dd);
      vec3 Fr = F0 + (1.0 - F0) * pow(1.0 - max(dot(Hh, V), 0.0), 5.0);
      float kk = (rough + 1.0) * (rough + 1.0) / 8.0; float G = NdL / (NdL * (1.0 - kk) + kk) * NdV / (NdV * (1.0 - kk) + kk);
      vec3 spec = Dg * Fr * G / (4.0 * NdL * NdV + 0.001);
      return (dif * (1.0 - Fr) / 3.14159 + spec) * col * NdL * 3.14159;
    }
    void main() {
      if (uPiso > 0.5) { // piso: se desvanece hacia los bordes
        float r = length(vw / vec2(1.0, 0.62));
        gl_FragColor = vec4(0.10, 0.14, 0.22, 0.42 * exp(-r * r * 2.6) + 0.06 * (1.0 - smoothstep(0.8, 2.2, r))); return; // sombra suave de contacto
      }
      vec3 V = normalize(vec3(0.0, 0.0, D) - vq);
      vec3 n = normalize(vn); if (dot(n, V) < 0.0) n = -n;
      vec3 base = uConTex > 0.5 ? pow(texture2D(uTex, vu).rgb, vec3(2.2)) : pow(vc, vec3(2.2)); // con textura: el detalle pintado del modelo
      float rough = clamp(vr.x, 0.32, 1.0), metal = clamp(vr.y, 0.0, 1.0), ao = va;
      vec3 dif = base * (1.0 - 0.85 * metal), F0 = mix(vec3(0.04), base, metal);
      vec3 cielo = mix(vec3(0.16, 0.15, 0.14), vec3(0.62, 0.68, 0.78), 0.5 + 0.5 * n.y);
      vec3 col = (dif + F0 * 0.35) * cielo * ao * 1.15;
      col += luz(n, V, normalize(vec3(0.42, 0.78, 0.55)), vec3(2.3, 2.2, 2.05), dif, F0, rough) * mix(1.0, ao, 0.5);
      col += luz(n, V, normalize(vec3(-0.7, 0.25, 0.35)), vec3(0.55, 0.62, 0.75), dif, F0, rough) * ao;
      col += vec3(0.10, 0.12, 0.15) * pow(1.0 - max(dot(n, V), 0.0), 3.0) * ao;
      col = aces(col * 1.05);
      col = pow(col, vec3(1.0 / 2.2));
      col *= 1.0 + 0.25 * vh;
      col = mix(col, vec3(0.62, 0.42, 1.0), 0.4 * vs);
      gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
    }`;
  const FSP = `precision highp float; varying vec3 vc; varying vec3 vq; varying vec3 vn; varying float vh; varying float vs; varying float vk; varying vec2 vw; varying float va; varying vec2 vr; uniform float uId;
    void main() { gl_FragColor = vec4((vk + 1.0) / 255.0, uId / 255.0, 0.0, 1.0); }`;

  function programa(fs) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, "p"); gl.bindAttribLocation(pr, 1, "c"); gl.bindAttribLocation(pr, 2, "k"); gl.bindAttribLocation(pr, 3, "n"); gl.bindAttribLocation(pr, 4, "a"); gl.bindAttribLocation(pr, 5, "r"); gl.bindAttribLocation(pr, 6, "u");
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    pr.u = {}; return pr;
  }
  const U = (pr, n) => pr.u[n] !== undefined ? pr.u[n] : (pr.u[n] = gl.getUniformLocation(pr, n));

  /* ---------- Mallas ---------- */
  function subir(clave) {
    if (mallas[clave]) return mallas[clave];
    const M = MODELOS_BUS[clave], bin = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)).buffer;
    const q = new Int16Array(bin(M.pos)), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) for (let a = 0; a < 3; a++) pos[i + a] = q[i + a] / M.escala + M.centro[a];
    const idx = M.i32 ? new Uint32Array(bin(M.idx)) : new Uint16Array(bin(M.idx));
    return (mallas[clave] = crear(pos, new Uint8Array(bin(M.col)), Float32Array.from(new Uint8Array(bin(M.comp))), idx, M,
      new Int8Array(bin(M.nor)), new Uint8Array(bin(M.ao)), new Uint8Array(bin(M.rm)), M.uv ? new Float32Array(bin(M.uv)) : null, M.tex || null));
  }
  // textura del modelo (JPEG incluido en el .js): se carga en segundo plano; mientras tanto se usa el color por vértice
  function cargarTextura(malla, url) {
    const img = new Image(), ctx = gl;
    img.onload = () => {
      if (gl !== ctx) return; // el contexto cambió (se salió del explorador)
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      const pot = (img.width & (img.width - 1)) === 0 && (img.height & (img.height - 1)) === 0;
      if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      malla.tex = tx;
    };
    img.src = url;
  }
  function crear(pos, col, comp, idx, M, nor, ao, rm, uv, tex) {
    const b = arr => { const o = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return o; };
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const malla = { bp: b(pos), bc: b(col), bk: b(comp), bn: nor ? b(nor) : null, ba: ao ? b(ao) : null, br: rm ? b(rm) : null,
      bu: uv ? b(uv) : null, tex: null, ib, n: idx.length, tipo: idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, M };
    if (uv && tex) cargarTextura(malla, tex);
    return malla;
  }
  function crearPiso() { // piso con sombra suave al centro
    const N = 28, pos = [], col = [], k = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = -3 + 6 * i / N, z = -2.4 + 4.8 * j / N; pos.push(x, 0, z);
      const r = Math.hypot(x / 1.25, z / 0.55), s = 1 - 0.22 * Math.exp(-r * r * 0.9), lejos = Math.min(1, Math.hypot(x, z) / 3);
      const g = (214 + 10 * lejos) * s; col.push(g, g + 4, g + 11); k.push(0);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, c = a + N + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    return crear(new Float32Array(pos), Uint8Array.from(col.map(v => Math.min(255, v))), new Float32Array(k), new Uint16Array(idx), null);
  }

  function iniciar(canvas) {
    listo = false; cvGL = canvas;
    gl = cvGL.getContext("webgl", { antialias: true, preserveDrawingBuffer: false }); if (!gl) return false;
    gl.getExtension("OES_element_index_uint");
    prog = programa(FS); progP = programa(FSP);
    for (const k in mallas) delete mallas[k];
    piso = crearPiso(); fbo = null; fboTam = "";
    gl.enable(gl.DEPTH_TEST);
    listo = true; return true;
  }
  const estaListo = () => listo && insp && modelosNecesarios().every(k => window.MODELOS_BUS && MODELOS_BUS[k]);

  /* ---------- Escena: lista de dibujos ---------- */
  const signo = v => v > 0 ? 1 : v < 0 ? -1 : 0;
  function explosionInst(inst, e) {
    const v = EXPLOSION_BUS[inst.sec] || [0, 0, 0];
    return [v[0] * e, v[1] * e, v[2] * e * (inst.sec === "ruedas" ? signo(inst.pos[2]) : 1)];
  }
  function compsDe(sec) { // arreglos de desplazamiento por componente (orden del modelo)
    const M = MODELOS_BUS[modeloDeSeccion(sec)], off = new Float32Array(36), spr = new Float32Array(36), cen = new Float32Array(36);
    M.comps.forEach((id, i) => {
      const c = sec.comps[id] || {}; (c.off || [0, 0, 0]).forEach((v, a) => off[i * 3 + a] = v);
      (c.spr || [0, 0, 0]).forEach((v, a) => spr[i * 3 + a] = v); M.centros[i].forEach((v, a) => cen[i * 3 + a] = v);
    });
    return { off, spr, cen };
  }
  const CERO = new Float32Array(36);
  function escena(e) {
    const L = [];
    if (insp.modo === "bus") {
      const orden = SECCIONES_BUS.map(s => s.id);
      INSTANCIAS_BUS.forEach(inst => {
        const x = explosionInst(inst, e);
        L.push({ m: subir(modeloVista(inst.modelo)), s: inst.s, rot: inst.rot, t: [inst.pos[0] + x[0], inst.pos[1] + x[1], inst.pos[2] + x[2]], e: 0, arr: null,
          hov: insp.hover === inst.sec ? 99 : -1, sel: insp.seleccion === inst.sec ? 99 : -1, id: orden.indexOf(inst.sec) + 1 });
      });
    } else {
      const sec = seccionBus(insp.seccion), m = subir(modeloDeSeccion(sec)), comps = m.M.comps;
      L.push({ m, s: 1, rot: 0, t: [-m.M.centro[0], -m.M.centro[1], -m.M.centro[2]], e, arr: compsDe(sec),
        hov: comps.indexOf(insp.hover), sel: comps.indexOf(insp.seleccion), id: 1 });
    }
    return L;
  }
  function camara(W, H) {
    const e = factorDesarme(), cy = Math.cos(insp.yaw), sy = Math.sin(insp.yaw), cp = Math.cos(insp.pitch), sp = Math.sin(insp.pitch);
    const bus = insp.modo === "bus";
    let D;
    if (bus) D = 3.3 / insp.zoom * (1 + 0.22 * e);   // al separar casi no se aleja: se aprecian mejor los componentes
    else { const M = MODELOS_BUS[modeloDeSeccion(seccionBus(insp.seccion))], r = Math.max(...[0, 1, 2].map(a => M.max[a] - M.min[a])) / 2; D = r * 3.5 / insp.zoom * (1 + 0.15 * e); }
    const C = bus ? [0, 0.16 * e, 0] : [0, 0, 0];
    return { R: [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]], e, D, F: Math.min(W, H) * 1.25, W, H, C };
  }
  function uniformesComunes(pr, K) {
    const R = K.R;
    gl.uniformMatrix3fv(U(pr, "R"), false, new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]));
    gl.uniform1f(U(pr, "D"), K.D); gl.uniform1f(U(pr, "F"), K.F); gl.uniform1f(U(pr, "W"), K.W); gl.uniform1f(U(pr, "H"), K.H);
    gl.uniform3fv(U(pr, "uC"), K.C); gl.uniform3fv(U(pr, "uV"), K.V || [0, 0, 0]); if (pr === prog) gl.uniform1f(U(pr, "D"), K.D);
  }
  function dibujarMalla(pr, d) {
    gl.uniform1f(U(pr, "uS"), d.s); gl.uniform2f(U(pr, "uRot"), Math.cos(d.rot), Math.sin(d.rot)); gl.uniform3fv(U(pr, "uT"), d.t);
    gl.uniform1f(U(pr, "uE"), d.e); gl.uniform1f(U(pr, "uHov"), d.hov); gl.uniform1f(U(pr, "uSel"), d.sel);
    const a = d.arr || { off: CERO, spr: CERO, cen: CERO };
    gl.uniform3fv(U(pr, "off"), a.off); gl.uniform3fv(U(pr, "spr"), a.spr); gl.uniform3fv(U(pr, "cen"), a.cen);
    if (pr === progP) gl.uniform1f(U(pr, "uId"), d.id);
    const m = d.m;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bp); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bc); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bk); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    if (m.bn) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bn); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.BYTE, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.ba); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.UNSIGNED_BYTE, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.br); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 2, gl.UNSIGNED_BYTE, true, 0, 0);
    } else { [3, 4, 5].forEach(l => gl.disableVertexAttribArray(l)); gl.vertexAttrib3f(3, 0, 1, 0); gl.vertexAttrib1f(4, 1); gl.vertexAttrib2f(5, 0.8, 0); }
    if (m.bu) { gl.bindBuffer(gl.ARRAY_BUFFER, m.bu); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 2, gl.FLOAT, false, 0, 0); }
    else { gl.disableVertexAttribArray(6); gl.vertexAttrib2f(6, 0, 0); }
    if (pr === prog) {
      const conTex = !!(m.bu && m.tex);
      if (conTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(U(pr, "uTex"), 0); }
      gl.uniform1f(U(pr, "uConTex"), conTex ? 1 : 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.drawElements(gl.TRIANGLES, m.n, m.tipo, 0);
  }
  function alturaPiso(e) {
    if (insp.modo === "bus") return -0.29 - 0.45 * e;
    const M = MODELOS_BUS[modeloDeSeccion(seccionBus(insp.seccion))]; return M.min[1] - M.centro[1] - 0.02 - 0.5 * e;
  }

  /* ---------- Dibujo ---------- */
  function dibujar(cv2d) {
    const W = cv2d.width, H = cv2d.height, ctx = cv2d.getContext("2d"), dpr = devicePixelRatio;
    ctx.clearRect(0, 0, W, H);
    if (!estaListo()) { ctx.font = `600 ${15 * dpr}px system-ui, sans-serif`; ctx.fillStyle = "#0f2140"; ctx.textAlign = "center"; ctx.fillText("Cargando modelos 3D…", W / 2, H / 2); ctx.textAlign = "left"; return; }
    if (cvGL.width !== W || cvGL.height !== H) { cvGL.width = W; cvGL.height = H; }
    const K = camara(W, H), L = escena(K.e);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog); uniformesComunes(prog, K);
    gl.uniform1f(U(prog, "uPiso"), 0);
    L.forEach(d => dibujarMalla(prog, d));
    // piso al final, transparente en los bordes y sin escribir profundidad
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(U(prog, "uPiso"), 1);
    dibujarMalla(prog, { m: piso, s: 1, rot: 0, t: [0, alturaPiso(K.e), 0], e: 0, arr: null, hov: -1, sel: -1 });
    gl.uniform1f(U(prog, "uPiso"), 0); gl.depthMask(true); gl.disable(gl.BLEND);
    if (K.e > 0.12 || insp.etiquetas) etiquetas(ctx, K);
    ctx.font = `600 ${12 * dpr}px system-ui, sans-serif`; ctx.fillStyle = "rgba(15,33,64,.75)"; ctx.textBaseline = "alphabetic";
    const txt = insp.modo === "bus" ? (K.e > 0 ? `Secciones separadas ${Math.round(K.e * 100)} % · toca una sección para abrir su guía` : "Abre la mano derecha (o usa Separar) para dividir el autobús en sus 9 secciones")
      : (K.e > 0 ? `${seccionBus(insp.seccion).corto} · desarmado ${Math.round(K.e * 100)} %` : `${seccionBus(insp.seccion).corto} · usa Desarmar o abre la mano para separar sus componentes`);
    ctx.fillText(txt, 12 * dpr, H - 12 * dpr);
    if (insp.punteroMano) { const m = insp.punteroMano; ctx.beginPath(); ctx.arc(m.x, m.y, 16 * dpr, 0, Math.PI * 2); ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "#a855f7"; ctx.stroke(); if (m.pellizco) { ctx.fillStyle = "rgba(168,85,247,.45)"; ctx.fill(); } }
    insp.proyectadas = [];
  }

  /* ---------- Etiquetas ---------- */
  const aplicar = (R, v) => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
  const proyectar = (K, v) => { const q = aplicar(K.R, [v[0] - K.C[0], v[1] - K.C[1], v[2] - K.C[2]]), V = K.V || [0, 0, 0];
    q[0] += V[0]; q[1] += V[1]; q[2] += V[2]; const w = K.D - q[2]; return [K.W / 2 + K.F * q[0] / w, K.H / 2 - K.F * q[1] / w, w > 0.05 ? q[2] : -1e9]; };
  const mundo = (inst, p, t) => { const c = Math.cos(inst.rot), s = Math.sin(inst.rot); return [(p[0] * c + p[2] * s) * inst.s + t[0], p[1] * inst.s + t[1], (-p[0] * s + p[2] * c) * inst.s + t[2]]; };
  // instancia que representa a cada sección en la vista del autobús (la etiqueta sale de ella)
  const REPRESENTANTE = { ruedas: 0, asientos: 8 };
  function puntosEtiqueta(K) {
    if (insp.modo === "bus") return SECCIONES_BUS.map(sec => {
      const insts = INSTANCIAS_BUS.filter(i => i.sec === sec.id), inst = insts[Math.min(insts.length - 1, REPRESENTANTE[sec.id] || 0)];
      const M = MODELOS_BUS[modeloVista(inst.modelo)], x = explosionInst(inst, K.e), t = [inst.pos[0] + x[0], inst.pos[1] + x[1], inst.pos[2] + x[2]];
      return { id: sec.id, texto: `${sec.n}. ${sec.corto}`, p: mundo(inst, M.centro, t) };
    });
    const sec = seccionBus(insp.seccion), M = MODELOS_BUS[modeloDeSeccion(sec)];
    return M.comps.map((id, i) => { const c = sec.comps[id] || {}, o = c.off || [0, 0, 0];
      return { id, texto: c.n || id, p: [M.centros[i][0] + o[0] * K.e - M.centro[0], M.centros[i][1] + o[1] * K.e - M.centro[1], M.centros[i][2] + o[2] * K.e - M.centro[2]] }; });
  }
  function etiquetas(ctx, K) {
    const dpr = devicePixelRatio, fs = (K.D === 0 ? 8.5 : 12) * dpr, W = K.W, H = K.H; // en el visor (K.D = 0) letras más pequeñas
    const lista = puntosEtiqueta(K).map(l => { const s = proyectar(K, l.p); return { ...l, x: s[0], y: s[1], z: s[2] }; }).sort((a, b) => b.y - a.y);
    ctx.font = `600 ${fs}px system-ui, sans-serif`; ctx.textBaseline = "middle"; ctx.globalAlpha = insp.etiquetas ? 1 : Math.min(1, (K.e - 0.12) / 0.3);
    const ocupados = []; if (K.D !== 0) cajasEtiquetas = [];
    lista.forEach(l => {
      const w = ctx.measureText(l.texto).width + 12 * dpr, h = fs + 8 * dpr, der = l.x >= W / 2;
      let lx = Math.max(4 * dpr, Math.min(W - w - 4 * dpr, der ? l.x + 26 * dpr : l.x - 26 * dpr - w)), ly = l.y - 18 * dpr;
      for (let k = 0; k < 14 && ocupados.some(o => Math.abs(o.y - ly) < h + 2 * dpr && lx < o.x + o.w && lx + w > o.x); k++) ly -= h + 2 * dpr;
      ly = Math.max(h, Math.min(H - h * 2, ly)); ocupados.push({ x: lx, y: ly, w });
      ctx.strokeStyle = "#0f2140"; ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(der ? lx : lx + w, ly); ctx.stroke();
      ctx.beginPath(); ctx.arc(l.x, l.y, 3 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#0f2140"; ctx.fill();
      ctx.fillStyle = l.id === insp.seleccion || l.id === insp.hover ? "#7c3aed" : "rgba(15,33,64,.88)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(lx, ly - h / 2, w, h, 6 * dpr); ctx.fill(); } else ctx.fillRect(lx, ly - h / 2, w, h);
      ctx.fillStyle = "#fff"; ctx.fillText(l.texto, lx + 6 * dpr, ly);
      if (K.D !== 0) cajasEtiquetas.push({ id: l.id, x: lx, y: ly - h / 2, w, h }); // las etiquetas también se pueden señalar
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- Selección por color ---------- */
  // ¿El puntero está sobre la etiqueta de una sección o componente? (son blancos grandes, fáciles de señalar)
  let cajasEtiquetas = [];
  function etiquetaEn(x, y, holgura) {
    if (!(insp.etiquetas || factorDesarme() > 0.12)) return null;
    for (let i = cajasEtiquetas.length - 1; i >= 0; i--) { const c = cajasEtiquetas[i];
      if (x >= c.x - holgura && x <= c.x + c.w + holgura && y >= c.y - holgura && y <= c.y + c.h + holgura) return c.id; }
    return null;
  }
  /* radio: tolerancia en píxeles. Con la mano se usa un radio grande: si el puntero cae cerca
     de una pieza (por ejemplo una llanta pequeña) la elige aunque no esté exactamente encima. */
  function elegir(x, y, W, H, radio = 0) {
    if (!estaListo()) return null;
    const enEtiqueta = etiquetaEn(x, y, radio ? 10 * devicePixelRatio : 2);
    if (enEtiqueta) return enEtiqueta;
    const tam = W + "x" + H;
    if (fboTam !== tam) {
      if (fbo) { gl.deleteFramebuffer(fbo.f); gl.deleteTexture(fbo.t); gl.deleteRenderbuffer(fbo.d); }
      const f = gl.createFramebuffer(), t = gl.createTexture(), d = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      fbo = { f, t, d }; fboTam = tam;
    }
    const K = camara(W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(progP); uniformesComunes(progP, K);
    escena(K.e).forEach(d => dibujarMalla(progP, d));
    const r = Math.round(Math.max(0, radio)), x0 = Math.max(0, Math.round(x) - r), y0 = Math.max(0, Math.round(H - y - 1) - r);
    const ancho = Math.min(W - x0, 2 * r + 1), alto = Math.min(H - y0, 2 * r + 1);
    const buf = new Uint8Array(Math.max(1, ancho * alto) * 4);
    if (ancho > 0 && alto > 0) gl.readPixels(x0, y0, ancho, alto, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // el píxel con pieza más cercano al centro
    const cx = Math.round(x) - x0, cy = Math.round(H - y - 1) - y0; let mejor = -1, dmin = Infinity;
    for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) { const k = (j * ancho + i) * 4;
      if (buf[k + 3] && buf[k + 1]) { const d = (i - cx) * (i - cx) + (j - cy) * (j - cy); if (d < dmin && d <= r * r + 0.5) { dmin = d; mejor = k; } } }
    if (mejor < 0) return null;
    const px = buf.subarray(mejor, mejor + 4);
    if (insp.modo === "bus") return (SECCIONES_BUS[px[1] - 1] || {}).id || null;
    return MODELOS_BUS[modeloDeSeccion(seccionBus(insp.seccion))].comps[px[0] - 1] || null;
  }
  function elegirRapido(x, y, W, H, radio = 0) {
    const ahora = performance.now();
    if (Math.abs(x - cache.x) < 4 && Math.abs(y - cache.y) < 4 && ahora - cache.t < 90 && cache.r === radio) return cache.v;
    cache = { t: ahora, x, y, r: radio, v: elegir(x, y, W, H, radio) }; return cache.v;
  }
  const olvidar = () => { cache = { t: 0, x: -1, y: -1, v: null }; };

  /* ---------- VR estéreo (visor tipo Cardboard) ----------
     Hinv: rotación inversa de la cabeza (giroscopio). El modelo flota frente al usuario;
     su propio giro (insp.yaw/pitch) lo controlan las manos desde la computadora. */
  const IPD = 0.064, FOV_V = 80 * Math.PI / 180;
  const mul3 = (A, B) => A.map(f => [0, 1, 2].map(j => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
  function camaraVR(W, H, ojo, Hinv) {
    const e = factorDesarme(), cy = Math.cos(insp.yaw), sy = Math.sin(insp.yaw), cp = Math.cos(insp.pitch), sp = Math.sin(insp.pitch);
    const Ro = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
    const bus = insp.modo === "bus";
    let dist;
    if (bus) dist = 2.0 / insp.zoom * (1 + 0.22 * e);
    else { const M = MODELOS_BUS[modeloDeSeccion(seccionBus(insp.seccion))], r = Math.max(...[0, 1, 2].map(a => M.max[a] - M.min[a])) / 2; dist = r * 2.2 / insp.zoom * (1 + 0.15 * e); }
    const t = aplicar(Hinv, [0, -0.15 * dist * 0.2, -dist]);
    return { R: mul3(Hinv, Ro), e, D: 0, F: (H / 2) / Math.tan(FOV_V / 2), W, H, C: bus ? [0, 0.16 * e, 0] : [0, 0, 0], V: [t[0] - ojo * IPD / 2, t[1], t[2]] };
  }
  function dibujarVR(cv2d, Hinv, hud) {
    const W = cv2d.width, H = cv2d.height, ctx = cv2d.getContext("2d"), w2 = Math.floor(W / 2);
    ctx.clearRect(0, 0, W, H);
    if (!estaListo()) { ctx.font = `600 ${18 * devicePixelRatio}px system-ui`; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; [w2 / 2, w2 + w2 / 2].forEach(x => ctx.fillText("Cargando modelos 3D…", x, H / 2)); ctx.textAlign = "left"; return; }
    if (cvGL.width !== W || cvGL.height !== H) { cvGL.width = W; cvGL.height = H; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    [-1, 1].forEach((ojo, i) => {
      const K = camaraVR(w2, H, ojo, Hinv), x0 = i * w2;
      gl.viewport(x0, 0, w2, H); gl.scissor(x0, 0, w2, H);
      gl.useProgram(prog); uniformesComunes(prog, K); gl.uniform1f(U(prog, "uPiso"), 0);
      escena(K.e).forEach(d => dibujarMalla(prog, d));
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(U(prog, "uPiso"), 1);
      dibujarMalla(prog, { m: piso, s: 1, rot: 0, t: [0, alturaPiso(K.e), 0], e: 0, arr: null, hov: -1, sel: -1 });
      gl.uniform1f(U(prog, "uPiso"), 0); gl.depthMask(true); gl.disable(gl.BLEND);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, w2, H); ctx.clip(); ctx.translate(x0, 0);
      if (K.e > 0.12 || insp.etiquetas) etiquetas(ctx, K);
      if (hud) hud(ctx, K, w2, H);
      ctx.restore();
    });
    gl.disable(gl.SCISSOR_TEST);
  }
  // Lo que está en el centro de la vista (retícula), con una imagen pequeña de 96 x 96
  let fboVR = null;
  function elegirVR(Hinv, Wojo, H) {
    if (!estaListo()) return null;
    const N = 96;
    if (!fboVR) {
      const f = gl.createFramebuffer(), t = gl.createTexture(), d = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, N, N);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      fboVR = f;
    }
    const K = camaraVR(N, N, 0, Hinv); K.F = K.F * 1; // mismo campo de visión vertical
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboVR); gl.viewport(0, 0, N, N);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(progP); uniformesComunes(progP, K);
    escena(K.e).forEach(d => dibujarMalla(progP, d));
    const px = new Uint8Array(4); gl.readPixels(N / 2, N / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!px[3] || !px[1]) return null;
    if (insp.modo === "bus") return (SECCIONES_BUS[px[1] - 1] || {}).id || null;
    return MODELOS_BUS[modeloDeSeccion(seccionBus(insp.seccion))].comps[px[0] - 1] || null;
  }

  return { cargar, modelosNecesarios, disponible, iniciar, estaListo, dibujar, elegir, elegirRapido, olvidar, dibujarVR, elegirVR };
})();
