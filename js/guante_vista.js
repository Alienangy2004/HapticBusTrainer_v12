/* =====================================================================
   PANTALLA "GUANTE HÁPTICO" (proyecto Guante VR integrado en DIAGNOS)
   Modo 01 · Selecciona figura: elige izquierda o derecha y pasa la mano por
             el sensor; la app dice si fue el sensor correcto.
   Modo 02 · Vibración libre: enciende o apaga los cinco motores.
   La conexión es la misma de toda la app (js/guante.js).
   ===================================================================== */
let gv = { modo: null, lado: null, aciertos: 0, intentos: 0, resultado: null, motores: false };

function iniciarGuante(modo) { gv = { modo: modo || null, lado: null, aciertos: 0, intentos: 0, resultado: null, motores: false }; ir("guante"); }

function vGuante() {
  const con = Guante.conectado();
  const panelConexion = `
  <section class="tarjeta guante-con">
    <div><small class="muted">Conexión</small><h3>Conecta tu Arduino por USB</h3>
      <p class="muted">Después pulsa el botón y elige el puerto serial. Funciona en Google Chrome o Microsoft Edge en computadora. Cierra el Monitor Serial del IDE de Arduino.</p>
      <small class="muted" data-guante-version></small></div>
    <div class="botones-mini"><button class="${con ? "" : "primario"}" data-guante="conectar" data-guante-estado>${con ? "Guante conectado" : "Conectar guante"}</button>
      <button data-guante="probar" ${con ? "" : "disabled"}>Probar vibración</button></div>
  </section>`;
  if (!gv.modo) return `
  ${migas([["Mi panel", "curso"], ["Prácticas", "practicas"], ["Guante háptico"]])}
  <section class="tarjeta"><small class="muted">Guante VR · Arduino · sensores ultrasónicos · háptica</small><h1>Guante háptico</h1>
    <p class="muted">El guante tiene dos sensores ultrasónicos (izquierdo y derecho) y cinco motores de vibración. Además de estas dos modalidades, en los exploradores 3D y en la práctica de herramientas el guante <b>vibra</b> al tocar, agarrar o acertar, y sus <b>sensores sirven de botones</b>: izquierdo = armar, derecho = desarmar.</p></section>
  ${panelConexion}
  <div class="grid2">
    <button class="guante-modo" data-accion="gv-modo" data-modo="figura"><span class="gm-ico">&#9671;</span><small>MODO 01</small><b>Selecciona figura</b><span class="muted">Identifica izquierda y derecha con los sensores del guante.</span></button>
    <button class="guante-modo" data-accion="gv-modo" data-modo="vibracion"><span class="gm-ico">&#12336;</span><small>MODO 02</small><b>Vibración libre</b><span class="muted">Activa o detén los cinco motores sin acercar la mano a los sensores.</span></button>
  </div>`;
  const volver = `<button class="sutil" data-accion="gv-modo" data-modo="">&larr; Modos del guante</button>`;
  if (gv.modo === "figura") {
    const r = gv.resultado;
    return `
    ${migas([["Mi panel", "curso"], ["Prácticas", "practicas"], ["Guante háptico", "guante"], ["Selecciona figura"]])}
    ${panelConexion}
    <section class="tarjeta">${volver}<small class="muted"> · Modo 01 / Reconocimiento</small>
      <h2>Selecciona una figura</h2><p class="muted">Elige el lado que deseas comprobar. Después pasa tu mano frente al sensor correspondiente (a menos de 15 cm).</p>
      <div class="grid2 figura-opciones">
        ${[["izquierdo", "Izquierda", "SENSOR 01", "cubo"], ["derecho", "Derecha", "SENSOR 02", "esfera"]].map(([v, n, s, f]) =>
          `<button class="figura-op ${gv.lado === v ? "elegida" : ""}" data-accion="gv-lado" data-lado="${v}"><span class="figura ${f}"></span><small>${s}</small><b>${n}</b><span class="muted">Sensor ultrasónico ${v}</span></button>`).join("")}
      </div>
      <div class="gv-estado"><b>${!gv.lado ? "Esperando selección" : !r ? `Buscando sensor ${gv.lado}` : r.ok ? "Respuesta correcta" : "Respuesta incorrecta"}</b>
        <span class="muted">${!gv.lado ? "Selecciona izquierda o derecha para iniciar." : !r ? `Pasa tu mano frente al sensor ${gv.lado}.` : `Se activó el sensor ${r.sensor}. Tu selección fue ${gv.lado}.`}</span></div>
      ${r ? `<div class="gv-resultado ${r.ok ? "bien" : "mal"}">${r.ok ? `&#10003; ¡CORRECTO! Detectaste el lado ${r.sensor.toUpperCase()}.` : `&#10005; INCORRECTO. Se detectó el lado ${r.sensor.toUpperCase()}.`}</div>` : ""}
      ${gv.intentos ? `<p class="muted centro">Aciertos: <b>${gv.aciertos} de ${gv.intentos}</b></p>` : ""}
      <details class="modo-prueba"><summary>Sin guante (para la demostración)</summary><button data-accion="gv-simular" data-lado="izquierdo">Simular sensor izquierdo</button><button data-accion="gv-simular" data-lado="derecho">Simular sensor derecho</button></details>
    </section>`;
  }
  return `
  ${migas([["Mi panel", "curso"], ["Prácticas", "practicas"], ["Guante háptico", "guante"], ["Vibración libre"]])}
  ${panelConexion}
  <section class="tarjeta">${volver}<small class="muted"> · Modo 02 / Control manual</small>
    <h2>Vibración libre</h2><p class="muted">Controla los motores del guante directamente. Este modo no depende de la distancia de los sensores.</p>
    <div class="gv-motores"><div class="gv-mano ${gv.motores ? "vibrando" : ""}">&#9995;</div><span class="chip ${gv.motores ? "verde" : ""}">${gv.motores ? "MOTORES ACTIVOS" : "MOTORES APAGADOS"}</span></div>
    <div class="botones centro-botones"><button class="primario grande" data-accion="gv-vibrar">Vibrar</button><button class="grande" data-accion="gv-parar">No vibrar</button></div>
    <p class="nota">La vibración libre se mantiene activa hasta que pulses "No vibrar" o salgas de esta modalidad.</p>
  </section>`;
}

function resultadoFigura(sensor) {
  if (estado.vista !== "guante" || gv.modo !== "figura" || !gv.lado) return;
  if (sensor !== "izquierdo" && sensor !== "derecho") return;
  const ok = sensor === gv.lado;
  gv.resultado = { ok, sensor }; gv.intentos++; if (ok) gv.aciertos++;
  render();
}
Guante.escuchar(resultadoFigura);

async function montarGuante() {
  Guante.pintar();
  if (gv.modo === "figura") await Guante.modo("JUEGO");
  else if (gv.modo === "vibracion") await Guante.modo(gv.motores ? "LIBRE_ON" : "LIBRE_OFF");
  else await Guante.modo("HAPTICO");
}

document.addEventListener("click", async e => {
  const b = e.target.closest("[data-accion^='gv-']"); if (!b) return;
  const a = b.dataset.accion;
  if (a === "gv-iniciar") return iniciarGuante(b.dataset.modo || null);
  if (a === "gv-modo") { gv.modo = b.dataset.modo || null; gv.lado = null; gv.resultado = null; gv.motores = false; return render(); }
  if (a === "gv-lado") { gv.lado = b.dataset.lado; gv.resultado = null; await Guante.modo("JUEGO", true); return render(); }
  if (a === "gv-simular") { if (!gv.lado) return alert("Primero selecciona izquierda o derecha."); return resultadoFigura(b.dataset.lado); }
  if (a === "gv-vibrar" || a === "gv-parar") {
    if (!Guante.conectado()) return alert("Primero conecta el guante con el botón \"Conectar guante\".");
    gv.motores = a === "gv-vibrar"; await Guante.modo(gv.motores ? "LIBRE_ON" : "LIBRE_OFF", true); render();
  }
});

function tarjetaGuante() {
  return `
  <div class="accion-card">
    <div class="ac-ico guante-ico">&#9995;</div>
    <div class="info"><small class="muted">Hardware · Arduino</small><b>Guante háptico (Guante VR)</b>
      <small class="muted">Conecta el guante por USB: reconoce izquierda y derecha con sus sensores, vibración libre de los cinco motores, y vibración al tocar piezas en los exploradores 3D y en la práctica de herramientas.</small>
      <small>${Guante.conectado() ? "<b>Guante conectado</b>" : "Guante sin conectar"}</small>
    </div>
    <div class="acciones"><button class="primario" data-accion="gv-iniciar">Abrir</button></div>
  </div>`;
}
