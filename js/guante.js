/* =====================================================================
   GUANTE HÁPTICO (Arduino por USB, Web Serial)
   ---------------------------------------------------------------------
   Integra el proyecto "Guante VR": Arduino con 2 sensores ultrasónicos
   HC-SR04 y 5 motores de vibración (programa: arduino/Guante_VR/Guante_VR.ino).
   - Una sola conexión para toda la app: se conecta una vez (botón "Guante"
     del encabezado) y sigue conectada al cambiar de pantalla.
   - Comandos originales: JUEGO, LIBRE_ON, LIBRE_OFF. Nuevos: HAPTICO, PULSO,ms,int, PING.
   - Mensajes del Arduino: "izquierdo" / "derecho" cuando una mano pasa a menos
     de 15 cm de un sensor.
   - Requiere Chrome o Edge en computadora. Si la app se abre con doble clic y
     el navegador bloquea el puerto, usar el servidor local (ver README).
   ===================================================================== */
const Guante = (() => {
  let puerto = null, escritor = null, lector = null, leyendo = false, modoActual = null, version = 1;
  const oyentes = new Set();
  const cola = []; let enviando = false;

  const disponible = () => "serial" in navigator;
  const conectado = () => !!escritor;

  function pintar() {
    document.querySelectorAll("[data-guante-estado]").forEach(el => {
      el.classList.toggle("en-linea", conectado());
      el.textContent = conectado() ? "Guante conectado" : "Conectar guante";
      el.title = conectado() ? "Guante háptico (Arduino) conectado por USB" : "Conectar el guante háptico (Arduino) por USB";
    });
    document.querySelectorAll("[data-guante-version]").forEach(el => el.textContent = conectado() ? (version >= 2 ? "Programa actualizado (pulsos y botones activos)" : "Programa original: carga el .ino nuevo para usar los pulsos") : "");
  }

  async function conectar() {
    if (!disponible()) { alert("Este navegador no admite Web Serial. Abre HapticBus Trainer con Google Chrome o Microsoft Edge actualizado, en computadora."); return false; }
    if (conectado()) return true;
    try {
      puerto = await navigator.serial.requestPort();
      await puerto.open({ baudRate: 9600 });
      escritor = puerto.writable.getWriter();
      leer();
      pintar();
      await new Promise(r => setTimeout(r, 1800)); // el Arduino se reinicia al abrir el puerto
      await enviar("PING");
      await modo(modoActual || "HAPTICO", true);
      pintar();
      return true;
    } catch (e) {
      console.error(e);
      if (e && e.name !== "NotFoundError") alert("No se pudo conectar con el Arduino. Revisa el cable USB, cierra el Monitor Serial del IDE y elige el puerto correcto.");
      puerto = escritor = null; pintar(); return false;
    }
  }

  async function desconectar() {
    try { await enviar("LIBRE_OFF"); } catch (e) {}
    try { if (lector) await lector.cancel(); } catch (e) {}
    try { if (escritor) { escritor.releaseLock(); } } catch (e) {}
    try { if (puerto) await puerto.close(); } catch (e) {}
    clearTimeout(temporizador); temporizador = null; continuo = false;
    puerto = escritor = lector = null; modoActual = null; pintar();
  }

  // Envío en orden (una escritura a la vez)
  function enviar(cmd) {
    if (!escritor) return Promise.resolve(false);
    return new Promise(res => { cola.push({ cmd, res }); bombear(); });
  }
  async function bombear() {
    if (enviando) return; enviando = true;
    while (cola.length && escritor) {
      const { cmd, res } = cola.shift();
      try { await escritor.write(new TextEncoder().encode(cmd + "\n")); res(true); } catch (e) { console.error(e); res(false); }
    }
    while (cola.length) cola.shift().res(false);
    enviando = false;
  }

  async function leer() {
    if (!puerto || !puerto.readable || leyendo) return;
    leyendo = true;
    const dec = new TextDecoder(); let buf = "";
    try {
      lector = puerto.readable.getReader();
      while (true) {
        const { value, done } = await lector.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lineas = buf.split(/\r?\n/); buf = lineas.pop() || "";
        lineas.map(l => l.trim()).filter(Boolean).forEach(l => {
          if (l.startsWith("PONG")) { version = +(l.split(",")[2] || 2); pintar(); if (modoActual === "HAPTICO") enviar("HAPTICO"); return; }
          const m = l.toLowerCase();
          oyentes.forEach(fn => { try { fn(m); } catch (e) { console.error(e); } });
        });
      }
    } catch (e) { console.warn("Lectura serial:", e); }
    finally {
      try { if (lector) lector.releaseLock(); } catch (e) {}
      lector = null; leyendo = false; escritor = null; puerto = null; pintar();
    }
  }

  // Modo del Arduino: "JUEGO" (original), "LIBRE_OFF", "LIBRE_ON", "HAPTICO" (DIAGNOS)
  async function modo(m, forzar) {
    if (!forzar && m === modoActual) return;
    modoActual = m;
    // con el programa original, HAPTICO no existe: se usa LIBRE_OFF (motores apagados)
    if (conectado()) await enviar(m === "HAPTICO" && version < 2 ? "LIBRE_OFF" : m);
  }

  // Vibraciones cortas (solo con el programa nuevo)
  const pulso = (ms = 120, intensidad = 200) => { if (conectado() && version >= 2) enviar(`PULSO,${Math.round(ms)},${Math.round(intensidad)}`); };
  const patrones = {
    tocar: () => pulso(90, 170),                                    // elegir una parte
    agarrar: () => pulso(60, 140),                                  // tomar / agarrar
    abrir: () => { pulso(120, 210); setTimeout(() => pulso(120, 210), 260); },   // abrir sección
    correcto: () => pulso(260, 230),
    incorrecto: () => { pulso(110, 255); setTimeout(() => pulso(110, 255), 230); setTimeout(() => pulso(110, 255), 460); }
  };
  const vibrar = nombre => (patrones[nombre] || patrones.tocar)();

  // Vibración continua de los cinco motores (zoom del camión, pieza tomada en prácticas).
  // Mientras dura, los sensores quedan en pausa; "parar" devuelve el guante a modo sensores.
  let continuo = false, temporizador = null;
  const modoSensores = () => (version >= 2 ? "HAPTICO" : "LIBRE_OFF");
  // Si se pasa "ms", la vibración se detiene sola ese tiempo después de la última llamada
  function vibrarMientras(ms) {
    if (!conectado()) return;
    if (!continuo) { continuo = true; enviar("LIBRE_ON"); }
    clearTimeout(temporizador); temporizador = null;
    if (ms) temporizador = setTimeout(parar, ms);
  }
  // Detiene la vibración continua (si la hay) y regresa a los sensores
  function parar() {
    clearTimeout(temporizador); temporizador = null;
    if (!continuo) return;
    continuo = false;
    if (conectado()) enviar(modoSensores());
  }
  // Pellizco: solo los motores 3 y 5 vibran un instante (programa nuevo)
  const pellizco = () => { if (conectado() && version >= 2) enviar("PULSO_MOTORES,3,5,120,255"); }; // 120 ms: se apaga para escuchar la voz

  const escuchar = fn => { oyentes.add(fn); return () => oyentes.delete(fn); };

  // Botón del encabezado y del panel
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-guante]"); if (!b) return;
    const a = b.dataset.guante;
    if (a === "conectar") conectado() ? (confirm("¿Desconectar el guante?") && desconectar()) : conectar();
    if (a === "probar") vibrar("correcto");
  });
  window.addEventListener("beforeunload", () => { if (escritor) escritor.write(new TextEncoder().encode("LIBRE_OFF\n")).catch(() => {}); });
  if (disponible()) navigator.serial.addEventListener("disconnect", () => { escritor = null; pintar(); });

  return { disponible, conectado, conectar, desconectar, enviar, modo, pulso, vibrar, vibrarMientras, parar, pellizco, escuchar, pintar, version: () => version };
})();
