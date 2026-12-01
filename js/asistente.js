/* =====================================================================
   ASISTENTE DE VOZ (manos libres) para el autobús y el motor en 3D
   ---------------------------------------------------------------------
   El técnico pregunta en voz alta ("¿para qué sirve el diferencial?",
   "¿cómo se revisan las llantas?", "desarma el autobús") y DIAGNOS
   contesta con voz y muestra la pieza en el modelo.

   - Oído: Deepgram (reconocimiento de voz en vivo por WebSocket, con la
     misma llave de js/config.js). Si falla, se usa el reconocimiento de
     voz del navegador (Chrome / Edge).
   - Respuestas: salen SOLO del contenido de la app (fichas, guías de
     mantenimiento y referencias a los manuales). No hay un modelo que
     invente: si algo no está en las guías, lo dice.
   - Para no responderse a sí mismo, no escucha mientras habla.
   ===================================================================== */
const Asistente = (() => {
  const CLAVE = "diagnos_asistente_v1";
  const pref = (() => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } })();
  const guardarPref = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (e) {} };

  /* ------------------------- Texto ------------------------- */
  const norm = t => sinAcento(String(t || "")).replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
  const raiz = w => (w.length > 4 ? w.replace(/(es|s)$/, "") : w);
  const palabras = t => norm(t).split(" ").filter(Boolean).map(raiz);
  const VACIAS = new Set(("el la los las lo un una unos unas de del al a en y e o u que es son se su sus para por con como cual cuales cuanto cuanta " +
    "donde esta estan este esto eso esa ese estos esas me mi mis te tu le les nos hay tiene tienen sirve sirven hace hacen debe deben " +
    "cuando cada muy mas ya si no oye diagnos dime explica explicame habla hablame cuenta cuentame quiero saber sobre acerca puede puedes " +
    "podria podrias favor porfa ok bueno haber aver ahora entonces pues tambien parte pieza componente cosa sistema autobus camion volvo pasajeros unidad").split(" ").map(raiz));
  const contenido = t => palabras(t).filter(w => !VACIAS.has(w) && w.length > 2);
  // palabras de la pregunta que no dicen QUÉ se pregunta (revisar, funcionar, pasar…)
  const GENERICAS = new Set(("revis revisa revisan revisar reviso revisas reviso mantenimiento mantener inspeccion inspecciona inspeccionar checa checar chequeo " +
    "funciona funcionan funcionar sirve sirven hace hacen hacer pasa pasar cada cuando significa importante necesita necesito necesitan").split(" ").map(raiz));
  const parecidas = (a, b) => a === b || (a.length >= 6 && b.length >= 6 && a.slice(0, 6) === b.slice(0, 6));

  /* ------------------------- Conocimiento ------------------------- */
  // Nombres extra (como los dice la gente en el taller)
  const ALIAS_SECCION = {
    carroceria: ["carroceria", "exterior del autobus", "lamina", "cuerpo del autobus"],
    tablero: ["tablero", "puesto del conductor", "cabina del conductor", "tablero digital"],
    asientos: ["asientos", "butacas"],
    chasis: ["chasis", "b13r", "estructura del autobus"],
    puerta: ["puerta", "puerta neumatica", "puerta de pasajeros"],
    aire: ["aire acondicionado", "clima", "hvac", "unidad de aire", "minisplit"],
    suspension: ["suspension", "eje motriz", "suspension neumatica", "eje trasero"],
    ruedas: ["ruedas", "rueda"],
    motor: ["motor", "motor diesel"]
  };
  const ALIAS_COMP = {
    "carroceria:frente": ["parabrisas", "faros", "espejos", "defensa delantera"],
    "carroceria:trasera": ["calaveras", "luces traseras", "tapa del motor"],
    "carroceria:costado_izq": ["lado del conductor", "bodega izquierda"],
    "carroceria:costado_der": ["lado de la puerta", "bodega derecha"],
    "tablero:ishift": ["i shift", "ishift", "aishift", "selector", "palanca de cambios", "caja de cambios", "transmision"],
    "tablero:instrumentos": ["tablero de instrumentos", "luces de advertencia", "testigos", "pantalla del tablero", "codigos de falla", "medidores"],
    "tablero:volante": ["volante", "columna de direccion", "columna"],
    "asientos:base": ["anclaje", "anclajes", "base del asiento"],
    "asientos:respaldo": ["respaldo", "reclinable", "reclinado"],
    "puerta:cilindro": ["cilindro", "actuador", "piston de la puerta", "cilindro de la puerta"],
    "puerta:hoja": ["burlete", "sello de la puerta", "hoja de la puerta"],
    "aire:serpentines": ["serpentines", "evaporador", "aletas"],
    "aire:ventiladores": ["ventiladores", "condensador", "abanicos"],
    "aire:filtros": ["filtros del aire acondicionado", "filtros del clima", "filtro del clima"],
    "suspension:bolsas": ["bolsas de aire", "bolsa de aire", "muelles neumaticos", "pulmones", "bolsas"],
    "suspension:frenos": ["frenos", "freno", "balatas", "tambor", "mazas traseras"],
    "suspension:amortiguadores": ["amortiguadores", "amortiguador"],
    "suspension:diferencial": ["diferencial", "corona"],
    "suspension:estabilizadora": ["barra estabilizadora", "estabilizadora"],
    "suspension:brazos_reaccion": ["barras tensoras", "brazos de reaccion"],
    "ruedas:llanta": ["llanta", "llantas", "neumatico", "neumaticos"],
    "ruedas:rin": ["rin", "rines"],
    "ruedas:birlos": ["birlos", "birlo", "tuercas de rueda", "tuercas", "pernos de rueda"],
    "ruedas:maza": ["maza", "baleros", "balero", "rodamientos"],
    "chasis:ch_delantero": ["eje delantero", "direccion"],
    "chasis:ch_central": ["bodegas", "bodegas de equipaje"]
  };
  const ALIAS_MOTOR = {
    turbo: ["turbo", "turbocompresor"], z5: ["tuberia del turbo"], escape: ["multiple de escape"], tubo_escape: ["tubo de escape", "escape"],
    filtro_aceite: ["filtro de aceite"], filtro_comb: ["filtro de combustible", "separador de agua", "filtro de diesel"],
    banda: ["banda", "banda serpentina", "banda de impulsion"], bomba: ["bomba de agua"], manguera: ["manguera", "radiador", "mangueras"],
    alternador: ["alternador"], carter: ["carter", "aceite del motor"], culata: ["culata", "cabeza del motor"], z1: ["tapa de valvulas"],
    bloque: ["bloque", "bloque del motor"], polea: ["poleas", "polea"], admision: ["multiple de admision", "admision"],
    brida: ["brida", "brida del turbo"], volante: ["carcasa del volante", "volante del motor"]
  };
  // En el modelo realista algunas piezas del modelo simple no existen: se muestra la zona que las contiene
  const EQUIV_REALISTA = { bloque: "z0", culata: "z1", tapa: "z1", carter: "z2", polea: "z3", bomba: "z3", alternador: "z3", manguera: "z3",
    volante: "z4", turbo: "z5", admision: "z5", tubo_escape: "z5", escape: "brida", filtro_comb: "z6" };
  const EQUIV_SIMPLE = { z0: "bloque", z1: "culata", z2: "carter", z3: "polea", z4: "volante", z5: "turbo", z6: "filtro_comb" };

  function nombreMotor(k) {
    if (/^z\d$/.test(k)) return (typeof MODELO_MOTOR !== "undefined" && MODELO_MOTOR.zonas[+k.slice(1)]) || (seccionBus("motor").comps[k] || {}).n || k;
    return COMPONENTES_3D[k] || k;
  }
  function aliasDeNombre(n) {
    const s = norm(n.replace(/\(([^)]*)\)/g, ", $1,")), out = new Set();
    const antes = norm(n.split(":")[0].split("(")[0]); if (antes) out.add(antes);
    const sinPar = norm(n.replace(/\([^)]*\)/g, "")); if (sinPar) out.add(sinPar);
    s.split(/,| y | e /).forEach(p => { p = p.trim(); if (p.length > 2) out.add(p); });
    if (n.includes(":")) n.split(":")[1].split(/,| y /).forEach(p => { p = norm(p); if (p.length > 2) out.add(p); });
    return [...out];
  }
  let ENT = null, HECHOS = null, DF = null, VOCAB = null;
  function construir() {
    if (ENT) return;
    ENT = [];
    SECCIONES_BUS.forEach(s => {
      ENT.push({ tipo: "seccion", sec: s.id, k: s.id, nombre: s.nombre, alias: [s.corto, s.nombre.split("(")[0], ...(ALIAS_SECCION[s.id] || [])] });
      if (s.id === "motor") return; // en la computadora el motor usa su explorador (piezas de PARTES_INFO)
      Object.entries(s.comps).forEach(([k, c]) => ENT.push({ tipo: "comp", sec: s.id, k, nombre: c.n, d: c.d, alias: [...aliasDeNombre(c.n), ...(ALIAS_COMP[s.id + ":" + k] || [])] }));
    });
    Object.entries(PARTES_INFO).forEach(([k, inf]) => { const n = nombreMotor(k); ENT.push({ tipo: "motor", sec: "motor", k, nombre: n, d: inf.d, ref: inf.ref, modulos: inf.modulos, alias: [...aliasDeNombre(n), ...(ALIAS_MOTOR[k] || [])] }); });
    ENT.forEach(e => {
      e.aliasN = [...new Set(e.alias.map(a => palabras(a).join(" ")).filter(a => a && !VACIAS.has(a)))];
      const cur = e.tipo === "seccion" ? ALIAS_SECCION[e.k] : e.tipo === "comp" ? ALIAS_COMP[e.sec + ":" + e.k] : ALIAS_MOTOR[e.k];
      e.curados = new Set((cur || []).map(a => palabras(a).join(" ")));
    });
    // Hechos para buscar por palabras (pasos de las guías, fichas, seguridad, herramientas)
    HECHOS = [];
    SECCIONES_BUS.forEach(s => {
      HECHOS.push({ sec: s.id, txt: `${s.nombre}. ${s.resumen}`, tipo: "resumen" });
      HECHOS.push({ sec: s.id, txt: `Objetivo del mantenimiento de ${s.corto}: ${s.guia.objetivo}`, tipo: "objetivo" });
      s.guia.pasos.forEach(p => HECHOS.push({ sec: s.id, txt: `${p.t}. ${p.d}`, ref: p.ref ? ref(p.ref[0], p.ref[1]) : "", tipo: "paso" }));
      s.guia.seguridad.forEach(x => HECHOS.push({ sec: s.id, txt: x, tipo: "seguridad" }));
      if (s.id !== "motor") Object.entries(s.comps).forEach(([k, c]) => HECHOS.push({ sec: s.id, comp: k, txt: `${c.n}. ${c.d}`, tipo: "comp" }));
    });
    Object.entries(PARTES_INFO).forEach(([k, inf]) => HECHOS.push({ sec: "motor", motor: k, txt: `${nombreMotor(k)}. ${inf.d}`, ref: inf.ref || "", tipo: "motor" }));
    HECHOS.forEach(h => { h.w = new Set(contenido(h.txt)); });
    DF = {}; HECHOS.forEach(h => h.w.forEach(w => { DF[w] = (DF[w] || 0) + 1; }));
    VOCAB = new Set(Object.keys(DF)); ENT.forEach(e => e.aliasN.forEach(a => a.split(" ").forEach(w => VOCAB.add(w))));
  }

  /* ------------------------- Entender la pregunta ------------------------- */
  function contexto() { // qué está viendo el técnico ahora
    if (!insp) return {};
    return { modo: insp.modo, sec: insp.modo === "seccion" ? insp.seccion : insp.modo === "motor" ? "motor" : null, sel: insp.seleccion, hover: insp.hover };
  }
  function buscarEntidad(texto) {
    construir();
    const t = " " + palabras(texto).join(" ") + " ", ctx = contexto();
    let mejor = null;
    ENT.forEach(e => e.aliasN.forEach(a => {
      if (!t.includes(" " + a + " ")) return;
      let p = a.length * 10 + (e.curados.has(a) ? 4 : 0);
      if (e.tipo === "comp" && e.sec === ctx.sec) p += 25;              // componente de la sección abierta
      if (e.tipo === "motor" && ctx.modo === "motor") p += 25;
      if (e.tipo === "motor" && ctx.modo === "motor" && partesActuales().includes(e.k)) p += 5;
      if (e.tipo === "motor" && ctx.modo !== "motor" && PARTES_REALISTA.includes(e.k)) p += 3;
      if (e.tipo === "seccion") p += 2;                                  // a igual nombre, la sección
      if (!mejor || p > mejor.p) mejor = { e, p };
    }));
    if (mejor) return mejor.e;
    // parecido (el reconocimiento de voz a veces cambia una terminación): mismas 6 primeras letras
    const ws = contenido(texto).filter(w => w.length >= 6);
    let cand = null;
    ENT.forEach(e => e.aliasN.forEach(a => {
      const aw = a.split(" ").filter(w => w.length >= 6 && !VACIAS.has(w));
      if (!aw.length || !aw.every(x => ws.some(w => w.slice(0, 6) === x.slice(0, 6)))) return;
      const n = aw.length;
      if (!cand || n > cand.n || (n === cand.n && e.sec === ctx.sec)) cand = { e, n };
    }));
    return cand ? cand.e : null;
  }
  const entidadDe = (tipo, sec, k) => { construir(); return ENT.find(e => e.tipo === tipo && e.sec === sec && e.k === k) || null; };
  function entidadActual() {
    const c = contexto(); if (!c.modo) return null;
    const k = c.sel || c.hover;
    if (c.modo === "bus") return k ? entidadDe("seccion", k, k) : null;
    if (c.modo === "seccion") return (k && entidadDe("comp", c.sec, k)) || entidadDe("seccion", c.sec, c.sec);
    return (k && entidadDe("motor", "motor", k)) || entidadDe("seccion", "motor", "motor");
  }
  const tiene = (t, re) => re.test(" " + norm(t) + " ");
  const INTENCIONES = [
    ["callar", /^ ?(silencio|callate|alto|detente|basta|para|ya|stop|shh) ?$|\b(callate|guarda silencio|deja de hablar)\b/],
    ["repetir", /\b(repite|repitelo|repetir|otra vez|de nuevo|no te escuche|no escuche)\b/],
    ["ayuda", /\b(ayuda|que (te )?puedo (preguntar|decir|pedir)|que sabes hacer|como te uso|instrucciones)\b/],
    ["desarmar", /\b(desarma|desarmalo|desarmala|desarmar|separa|separalo|separala|separar|despieza|despiece|explota)\b/],
    ["armar", /\b(arma|armalo|armala|armar|junta|juntalo|une|unelo|ensambla|ensamblalo|vuelve a armar)\b/],
    ["regresar", /\b(regresa|regresar|regresame|vuelve|volver|atras|autobus completo|todo el autobus|salir de la seccion)\b/],
    ["girar", /\b(gira|giralo|girala|voltea|voltealo|rota|rotalo|date la vuelta|dale la vuelta|da la vuelta)\b/],
    ["acercar", /\b(acerca(?! de\b)(?! del\b)|acercalo|acercate|zoom|mas cerca|agranda|amplia)\b/],
    ["alejar", /\b(aleja|alejalo|alejate|mas lejos|achica|reduce)\b/],
    ["centrar", /\b(centra|centrar|centralo|restablece|reinicia la vista|vista inicial)\b/],
    ["nombres_on", /\b(muestra|pon|enciende|activa|ensena) (los )?nombres\b/],
    ["nombres_off", /\b(quita|oculta|apaga|esconde) (los )?nombres\b/],
    ["componentes", /\b(que (partes|componentes|piezas) (tiene|lleva|hay)|de que (se compone|esta hecho|esta hecha|consta)|partes que tiene|cuales son (sus|las) (partes|piezas|componentes)|lista de (partes|componentes))\b/],
    ["seguridad", /\b(seguridad|riesgo|riesgos|peligro|peligroso|precaucion|precauciones|cuidado|cuidados|accidente|proteccion)\b/],
    ["herramientas", /\b(herramienta|herramientas|con que (se|lo|la)|que necesito|que ocupo|que equipo|equipo necesario)\b/],
    ["objetivo", /\b(objetivo|por que (se )?(revisa|es importante)|para que se revisa|importancia|por que importa)\b/],
    ["dato", /\b(torque|par de apriete|apriete|newton|libras|presion|psi|kpa|bar|voltaje|volts|voltios|cuanto|cuantos|cuanta|medida|kilometros|km)\b/],
    ["mantenimiento", /\b(revis\w*|mantenimiento|inspeccion|inspecciona|checa|checar|chequeo|cada cuando|cuando se|como se (cambia|revisa|limpia|lubrica|aprieta|ajusta|prueba|drena|inspecciona)|servicio|paso|pasos|procedimiento|guia|falla|fallas|problema|problemas|desgaste|dano|danos|fuga|fugas|cambiar|cambio|lubric\w*|engras\w*)\b/],
    ["mostrar", /\b(muestrame|ensename|ensena|mostrar|muestra|abre|abrir|abreme|ve a|vamos a|llevame|selecciona|elige|donde esta|donde estan|donde se encuentra|donde va|ubica|senala|senalame)\b/]
  ];
  const intencionDe = t => (INTENCIONES.find(([, re]) => tiene(t, re)) || ["descripcion"])[0];
  const pareceComando = t => palabras(t).length <= 7;
  const pareceAlgo = t => /\b(que|como|cual|cuales|cuando|donde|por que|para que|cuanto|cuantos|dime|explica|explicame|hablame|cuentame|muestrame|ensename)\b/.test(" " + norm(t) + " ");

  /* ------------------------- Respuestas ------------------------- */
  const lista = xs => xs.length <= 1 ? (xs[0] || "") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
  const sinPunto = s => String(s || "").replace(/[.\s]+$/, "");
  function buscarHechosP(texto, filtro, n = 2) { // [{h, p (puntaje), m (palabras de la pregunta que aparecen)}]
    construir();
    const ws = contenido(texto).filter(w => !GENERICAS.has(w)), N = HECHOS.length;
    const numeros = tiene(texto, /\b(torque|apriete|par|newton|libras|presion|psi|kpa|bar|voltaje|volts|voltios|cuanto|cuantos|medida|km|kilometros)\b/);
    return HECHOS.filter(h => !filtro || filtro(h)).map(h => {
      let p = 0, m = 0;
      ws.forEach(w => {
        if (h.w.has(w)) { p += Math.log(1 + N / (DF[w] || 1)); m++; }
        else if (w.length >= 6) { const x = [...h.w].find(x => parecidas(x, w)); if (x) { p += 0.7 * Math.log(1 + N / (DF[x] || 1)); m++; } }
      });
      if (numeros && /\d/.test(h.txt)) p *= 1.6;
      if (h.tipo === "paso") p *= 1.15;
      return { h, p, m };
    }).filter(x => x.p > 0.8).sort((a, b) => b.p - a.p).slice(0, n);
  }
  const buscarHechos = (texto, filtro, n = 2) => buscarHechosP(texto, filtro, n).map(x => x.h);
  const fuentesDe = hs => [...new Set(hs.map(h => h.ref).filter(Boolean))];
  function pasosDeEntidad(e, texto) {
    const sec = seccionBus(e.sec);
    if (e.tipo === "seccion") return [];
    // pasos de la guía que mencionan la pieza (con sus nombres y la pregunta)
    const soloPaso = h => h.sec === sec.id && h.tipo === "paso";
    const porPregunta = buscarHechosP(texto, soloPaso, 1)[0];            // primero, lo que se preguntó
    if (porPregunta && porPregunta.m >= 2) return [porPregunta.h];
    return buscarHechos(`${e.nombre} ${e.alias.join(" ")} ${texto}`, soloPaso, 1);
  }
  function responder(intencion, e, texto) {
    const sec = e && seccionBus(e.sec);
    if (!e) return null;
    if (intencion === "componentes") {
      const s = seccionBus(e.sec);
      if (s.id === "motor") { const ps = insp && insp.modo === "motor" ? partesActuales() : PARTES_REALISTA; return { texto: `El motor se divide en ${ps.length} partes: ${lista(ps.map(nombreMotor))}.` }; }
      const cs = Object.values(s.comps).map(c => sinPunto(c.n.split(":")[0]));
      return { texto: `${s.corto} tiene ${cs.length} componentes: ${lista(cs)}.` };
    }
    if (intencion === "seguridad") return { texto: `Seguridad en ${sec.corto}: ${sec.guia.seguridad.join(" ")}` };
    if (intencion === "herramientas") return { texto: `Para ${sec.corto} se usan: ${lista(sec.guia.herramientas)}.` };
    if (intencion === "objetivo") return { texto: `El objetivo del mantenimiento de ${sec.corto} es: ${sec.guia.objetivo}` };
    if (intencion === "mantenimiento" || intencion === "dato") {
      if (e.tipo === "seccion") {
        const especificos = intencion === "dato" || contenido(texto).some(w => !e.aliasN.some(a => a.includes(w)) && !/^(revis|mantenimiento|inspeccion|guia|paso|procedimiento|servicio)/.test(w))
          ? buscarHechos(texto, h => h.sec === sec.id && h.tipo === "paso", 1) : [];
        if (especificos.length) return { texto: especificos[0].txt, fuentes: fuentesDe(especificos) };
        const ts = sec.guia.pasos.map(p => sinPunto(p.t).toLowerCase());
        return { texto: `Mantenimiento de ${sec.corto}. Objetivo: ${sec.guia.objetivo} La guía tiene ${ts.length} pasos: ${lista(ts)}. Pregúntame por cualquiera de ellos.`, fuentes: fuentesDe(sec.guia.pasos.filter(p => p.ref).map(p => ({ ref: ref(p.ref[0], p.ref[1]) }))).slice(0, 3) };
      }
      const ps = pasosDeEntidad(e, texto);
      if (ps.length) return { texto: `${sinPunto(e.nombre)}. En el mantenimiento: ${ps.map(p => p.txt).join(" ")}`, fuentes: fuentesDe(ps) };
      return { texto: `${sinPunto(e.nombre)}. ${e.d}${e.ref ? "" : ""} La guía de ${sec.corto} no tiene un paso específico para esta pieza; revisa la guía completa de la sección.`, fuentes: e.ref ? [e.ref] : [] };
    }
    // descripción
    if (e.tipo === "seccion") {
      const cs = sec.id === "motor" ? PARTES_REALISTA.map(nombreMotor) : Object.values(sec.comps).map(c => sinPunto(c.n.split(":")[0]));
      return { texto: `${sec.nombre}. ${sec.resumen} Sus componentes son: ${lista(cs)}.` };
    }
    if (e.tipo === "motor") {
      const m = (e.modulos || [])[0];
      return { texto: `${sinPunto(e.nombre)}. ${e.d}${m ? ` Se estudia en el módulo ${numeroModulo(m)}: ${moduloPorId(m).nombre}.` : ""}`, fuentes: e.ref ? [e.ref] : [] };
    }
    const ps = pasosDeEntidad(e, texto);
    return { texto: `${sinPunto(e.nombre)}. ${e.d}${ps[0] ? ` En el mantenimiento: ${ps[0].txt}` : ""}`, fuentes: fuentesDe(ps.slice(0, 1)) };
  }

  /* ------------------------- Mostrar en el modelo ------------------------- */
  function enfocar(e, abrir) {
    if (!insp || !e) return;
    const ctx = contexto();
    if (e.tipo === "seccion") {
      if (abrir) { if (e.sec !== ctx.sec || ctx.modo === "bus") abrirSeccion(e.sec); return; }
      if (ctx.modo === "bus") { actualizarHover(e.sec); const f = document.getElementById("v3d-info"); if (f) f.innerHTML = fichaSeccion(e.sec); }
      return;
    }
    if (e.tipo === "comp") {
      if (ctx.sec !== e.sec) abrirSeccion(e.sec);
      if (insp && insp.modo === "seccion" && insp.seccion === e.sec) { seleccionarParte(e.k); if (insp.desarme < 0.5) insp.objetivo = 1; }
      return;
    }
    if (e.tipo === "motor") {
      if (ctx.modo !== "motor") abrirSeccion("motor");
      if (!insp || insp.modo !== "motor") return;
      const ps = partesActuales();
      const k = ps.includes(e.k) ? e.k : (insp.realista ? EQUIV_REALISTA[e.k] : EQUIV_SIMPLE[e.k]);
      if (k && ps.includes(k)) { seleccionarParte(k); if (insp.desarme < 0.5) insp.objetivo = 1; }
    }
  }

  /* ------------------------- Procesar lo que se dijo ------------------------- */
  let ultima = null, historial = [];
  function decir(texto) {
    ultima = texto;
    if (typeof VRpc !== "undefined" && VRpc.visorActivo()) VRpc.evento({ tipo: "decir", texto }); // con el visor puesto, habla el celular
    Voz.decir(texto);
  }
  function anotar(pregunta, r) {
    historial.unshift({ q: pregunta, a: r.texto, f: r.fuentes || [], ignorado: !!r.ignorado });
    historial = historial.slice(0, 4); pintar();
  }
  const AYUDA = "Puedes preguntarme por cualquier sección o componente: qué es, para qué sirve, cómo se revisa, qué herramientas se usan o qué cuidados de seguridad hay. Por ejemplo: para qué sirve el diferencial, o cuál es el torque de los birlos. También puedo desarmar, armar, girar, acercar o regresar al autobús completo.";
  function procesar(textoOriginal) {
    if (!insp) return null;
    let texto = String(textoOriginal || "").trim(); if (!texto) return null;
    const intencion = intencionDe(texto), corto = pareceComando(texto);
    const r = ejecutar(intencion, texto, corto);
    if (r && r.texto && !r.ignorado) decir(r.texto);
    if (r) anotar(textoOriginal, r);
    return r;
  }
  function ejecutar(intencion, texto, corto) {
    const e = buscarEntidad(texto);
    const cmd = corto || !pareceAlgo(texto);
    switch (intencion) {
      case "callar": Voz.callar(); return { texto: "", ignorado: true, accion: "callar" };
      case "repetir": return ultima ? { texto: ultima } : { texto: "Todavía no te he respondido nada." };
      case "ayuda": return { texto: AYUDA };
      case "regresar": if (cmd) { if (insp.modo === "bus") return { texto: "Ya estás viendo el autobús completo." }; volverAlBus(); return { texto: "Regresamos al autobús completo.", accion: "regresar" }; } break;
      case "desarmar": if (cmd) {
        if (e && e.tipo === "seccion" && e.sec !== contexto().sec) { abrirSeccion(e.sec); insp.objetivo = 1; return { texto: `Abriendo ${seccionBus(e.sec).corto} y desarmando.`, accion: "desarmar", ent: e }; }
        if (e && e.tipo !== "seccion") { enfocar(e, true); insp.objetivo = 1; return { texto: `Desarmando. Aquí está ${sinPunto(e.nombre)}.`, accion: "desarmar", ent: e }; }
        insp.objetivo = 1; return { texto: insp.modo === "bus" ? "Separando el autobús en sus nueve secciones." : "Desarmando.", accion: "desarmar" };
      } break;
      case "armar": if (cmd && (!e || e.tipo === "seccion")) { insp.objetivo = 0; return { texto: "Armando.", accion: "armar" }; } break;
      case "girar": if (cmd) { const n = norm(texto); const d = /izquierda/.test(n) ? -0.6 : /derecha/.test(n) ? 0.6 : Math.PI; if (/arriba/.test(n)) insp.pitch = Math.max(PITCH_MIN, insp.pitch - 0.3); else if (/abajo/.test(n)) insp.pitch = Math.min(PITCH_MAX, insp.pitch + 0.3); else insp.yaw += d; return { texto: "Listo.", accion: "girar" }; } break;
      case "acercar": if (cmd && !e) { insp.zoom = Math.min(2.6, insp.zoom * 1.3); return { texto: "Acercando.", accion: "acercar" }; } break;
      case "alejar": if (cmd && !e) { insp.zoom = Math.max(0.6, insp.zoom / 1.3); return { texto: "Alejando.", accion: "alejar" }; } break;
      case "centrar": if (cmd) { insp.yaw = insp.modo === "bus" ? -0.75 : -0.6; insp.pitch = 0.35; insp.zoom = 1; return { texto: "Vista centrada.", accion: "centrar" }; } break;
      case "nombres_on": case "nombres_off": {
        insp.etiquetas = intencion === "nombres_on"; const c = document.getElementById("v3d-etiquetas"); if (c) c.checked = insp.etiquetas;
        return { texto: insp.etiquetas ? "Mostrando los nombres." : "Nombres ocultos.", accion: intencion };
      }
      case "mostrar": {
        const obj = e || null;
        if (!obj && /\b(autobus|modelo|motor)\b/.test(norm(texto)) && cmd) { insp.objetivo = 1; return { texto: "Desarmando.", accion: "desarmar" }; }
        if (obj) {
          enfocar(obj, true);
          if (obj.tipo === "seccion") { const s = seccionBus(obj.sec); return { texto: `Aquí está ${s.corto}. ${s.resumen}`, accion: "mostrar", ent: obj }; }
          const r = responder("descripcion", obj, texto); return { ...r, texto: `Aquí está: ${r.texto}`, accion: "mostrar", ent: obj };
        }
        break;
      }
    }
    // Preguntas
    let ent = e;
    // palabras propias de la pregunta (no son el nombre de la pieza ni palabras genéricas)
    const extra = contenido(texto).filter(w => !GENERICAS.has(w) && !(ent && ent.aliasN.some(a => a.split(" ").some(x => parecidas(x, w)))));
    const deictico = /\b(esto|este|esta|eso|esa|ese|aqui|seleccionad\w*)\b/.test(norm(texto));
    const propias = !["seguridad", "herramientas", "componentes", "objetivo"].includes(intencion);
    if (propias && extra.length) {
      // se busca el dato exacto en las guías: primero en la sección de la pieza, luego en todas
      const enSec = ent || deictico ? buscarHechosP(extra.join(" "), h => h.sec === (ent || entidadActual() || {}).sec, 1)[0] : null;
      const todo = buscarHechosP(extra.join(" "), null, 1)[0];
      const mejor = enSec && todo ? (todo.h !== enSec.h && todo.p > enSec.p * 1.3 && todo.m >= enSec.m ? todo : enSec) : (enSec || todo);
      let elegido = null;
      if (mejor && mejor.m >= 1) {
        if (!ent) elegido = mejor;                                        // sin pieza nombrada: el dato que mejor coincide
        else if (mejor !== enSec) elegido = mejor.p > 2.5 ? mejor : null; // está en otra sección: solo si coincide claramente
        else elegido = mejor;
      }
      if (elegido && ent && (elegido.h.comp === ent.k || elegido.h.motor === ent.k)) elegido = null; // es la ficha de la propia pieza
      if (elegido) return respuestaDeHecho(elegido.h, ent);
      if (!ent && !deictico) {
        const conocidas = extra.filter(w => VOCAB.has(w) || [...VOCAB].some(x => parecidas(x, w)));
        if (!conocidas.length) return { texto: "", ignorado: true }; // plática alrededor: no se responde
      }
    }
    if (!ent && (deictico || !extra.length || !propias) && (pareceAlgo(texto) || deictico || !propias)) ent = entidadActual();
    if (ent) {
      const r = responder(["mostrar", "desarmar", "armar", "acercar", "alejar", "regresar", "girar"].includes(intencion) ? "descripcion" : intencion, ent, texto);
      if (e) enfocar(ent, false);
      return { ...r, ent };
    }
    if (pareceAlgo(texto)) return { texto: "No encontré eso en las guías. Pregúntame por una sección o un componente, por ejemplo: para qué sirve el diferencial." };
    return { texto: "", ignorado: true }; // plática alrededor: no se responde
  }
  function respuestaDeHecho(h, nombrada) {
    const e = h.comp ? entidadDe("comp", h.sec, h.comp) : h.motor ? entidadDe("motor", "motor", h.motor) : (nombrada && nombrada.sec === h.sec ? nombrada : null);
    if (e) enfocar(e, false);
    const s = seccionBus(h.sec);
    return { texto: h.tipo === "paso" ? `${s.corto}: ${h.txt}` : h.txt, fuentes: h.ref ? [h.ref] : [], ent: e };
  }

  /* ------------------------- Oído (reconocimiento de voz) ------------------------- */
  let activo = false, via = null, ws = null, rec = null, stream = null, grabadora = null, partes = [], oido = "", estado = "apagado";
  let ultimoHablar = 0, esperaClave = 0, reintentos = 0;
  const PALABRA_CLAVE = /^(oye |hey |ok |okey )?(h?apti(c|k|co)s? ?bus|h?aptic|diagnos|diagnosis|diagnose|diag nos|de agnos)\b/;
  setInterval(() => { if (typeof Voz !== "undefined" && Voz.estado() !== "listo") ultimoHablar = performance.now(); }, 120);
  const hablando = () => typeof Voz !== "undefined" && (Voz.estado() !== "listo" || performance.now() - ultimoHablar < 1200);
  function esEco(t) { // lo que el micrófono oyó de nuestra propia voz
    if (!ultima) return false;
    const a = contenido(t), b = new Set(contenido(ultima));
    return a.length >= 3 && a.filter(w => b.has(w)).length / a.length >= 0.6;
  }
  // quita "Oye Diagnos," del inicio, conservando acentos y signos de lo que se dijo
  const quitarClave = t => t.replace(/^\s*[¡¿]?\s*(oye|hey|ok|okey)?[\s,]*(h?[aá]pti(c|k|co)s?[\s-]?bus|h?[aá]ptic|diagn[oó]s(is|e)?|diag nos|de agnos)\b[\s,.:!?¡¿]*/i, "").trim();
  function frase(t) {
    t = String(t || "").trim(); if (!t || !activo) return;
    oido = ""; pintarOido();
    const n = norm(t);
    if (hablando()) { if (intencionDe(t) === "callar" && palabras(t).length <= 3) { Voz.callar(); anotar(t, { texto: "", ignorado: true }); } return; }
    if (esEco(t)) return;
    if (pref.clave) {
      const m = n.match(PALABRA_CLAVE);
      if (!m && performance.now() > esperaClave) return; // sin la palabra clave no se responde
      const resto = quitarClave(t);
      if (m && !norm(resto)) { esperaClave = performance.now() + 7000; decir("Te escucho."); return; }
      esperaClave = 0; t = m ? resto : t;
    } else t = quitarClave(t);
    procesar(t);
  }
  async function encender() {
    if (activo) return; if (!insp) return;
    activo = true; fijar("activando"); reintentos = 0;
    const llave = Voz.llave ? Voz.llave() : "";
    if (llave && window.MediaRecorder && navigator.mediaDevices && window.WebSocket && !pref.soloNavegador) {
      try { await iniciarDeepgram(llave); return; } catch (e) { console.warn("Deepgram (oído) no disponible:", e && e.message); }
    }
    if (!activo) return;
    iniciarNavegador();
  }
  function apagar() {
    activo = false; via = null;
    if (grabadora) { try { grabadora.stop(); } catch (e) {} grabadora = null; }
    if (ws) { try { ws.onclose = ws.onmessage = ws.onerror = null; if (ws.readyState === 1) ws.send(JSON.stringify({ type: "CloseStream" })); ws.close(); } catch (e) {} ws = null; }
    if (rec) { try { rec.onend = null; rec.abort(); } catch (e) {} rec = null; }
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    oido = ""; fijar("apagado");
  }
  const PALABRAS_CLAVE = ["diferencial:2", "I-Shift:2", "cárter:2", "culata:2", "birlos:2", "balatas:2", "amortiguadores:1", "turbocompresor:2", "chasis:1", "HapticBus:2", "háptico:1", "HVAC:2", "serpentines:1", "maza:1", "torque:1"];
  function iniciarDeepgram(llave) {
    return new Promise(async (ok, mal) => {
      try {
        if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) { fijar("sinmic"); activo = false; return mal(e); }
      const q = new URLSearchParams({ model: "nova-2", language: "es", punctuate: "true", smart_format: "true", interim_results: "true", endpointing: "450", utterance_end_ms: "1200", vad_events: "true" });
      PALABRAS_CLAVE.forEach(k => q.append("keywords", k));
      let abierto = false;
      const sock = ws = new WebSocket("wss://api.deepgram.com/v1/listen?" + q.toString(), ["token", llave]);
      const limite = setTimeout(() => { if (!abierto) { try { sock.close(); } catch (e) {} mal(new Error("tiempo de espera")); } }, 6000);
      sock.onopen = () => {
        abierto = true; clearTimeout(limite); via = "deepgram"; fijar("escuchando"); reintentos = 0;
        const tipo = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x));
        grabadora = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
        grabadora.ondataavailable = ev => { if (ev.data && ev.data.size && sock.readyState === 1) sock.send(ev.data); };
        grabadora.start(250); ok();
      };
      sock.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.type === "Results") {
          const alt = m.channel && m.channel.alternatives && m.channel.alternatives[0], tx = (alt && alt.transcript || "").trim();
          if (m.is_final) { if (tx) partes.push(tx); oido = partes.join(" "); } else oido = [...partes, tx].join(" ").trim();
          pintarOido();
          if (m.speech_final && partes.length) { const f = partes.join(" "); partes = []; frase(f); }
        } else if (m.type === "UtteranceEnd" && partes.length) { const f = partes.join(" "); partes = []; frase(f); }
      };
      sock.onerror = () => { if (!abierto) { clearTimeout(limite); mal(new Error("no se pudo conectar")); } };
      sock.onclose = ev => {
        if (grabadora) { try { grabadora.stop(); } catch (e) {} grabadora = null; }
        if (!abierto) { clearTimeout(limite); return mal(new Error("conexión cerrada (" + ev.code + ")")); }
        if (!activo || ws !== sock) return;
        ws = null;
        if (++reintentos <= 2) { fijar("reconectando"); setTimeout(() => { if (activo) iniciarDeepgram(llave).catch(() => { if (activo) iniciarNavegador(); }); }, 800); }
        else iniciarNavegador();
      };
    });
  }
  function iniciarNavegador() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (!SR) { activo = false; fijar("sinsoporte"); return; }
    via = "navegador";
    const r = rec = new SR(); r.lang = "es-MX"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = ev => {
      let inter = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const tx = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) frase(tx); else inter += tx;
      }
      oido = inter.trim(); pintarOido();
    };
    r.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") { activo = false; fijar("sinmic"); } };
    r.onend = () => { if (activo && rec === r) setTimeout(() => { try { if (activo && rec === r) r.start(); } catch (e) {} }, 250); };
    try { r.start(); fijar("escuchando"); } catch (e) { activo = false; fijar("sinsoporte"); }
  }

  /* ------------------------- Pantalla ------------------------- */
  const TEXTOS = {
    apagado: "Apagado", activando: "Activando micrófono…", escuchando: "Escuchando: pregunta en voz alta", reconectando: "Reconectando…",
    sinmic: "No se pudo usar el micrófono: permite el acceso en el navegador.", sinsoporte: "Este navegador no reconoce voz: usa Chrome o Edge."
  };
  function fijar(s) { estado = s; pintar(); }
  function pintarOido() { const o = document.getElementById("asis-oido"); if (o) o.textContent = oido ? "“" + oido + "”" : ""; }
  function pintar() {
    const c = document.getElementById("v3d-asistente"); if (!c) return;
    const b = c.querySelector("[data-asis='alternar']"); if (b) { b.textContent = activo ? "Apagar preguntas por voz" : "Activar preguntas por voz"; b.classList.toggle("primario", !activo); }
    c.classList.toggle("activo", activo && estado === "escuchando");
    const e = c.querySelector("#asis-estado");
    if (e) e.innerHTML = `<span class="asis-punto"></span>${esc(TEXTOS[estado] || "")}${activo && via ? ` <small class="muted">(${via === "deepgram" ? "Deepgram" : "voz del navegador"}${pref.clave ? " · di “HapticBus” antes de preguntar" : ""})</small>` : ""}`;
    const h = c.querySelector("#asis-chat");
    if (h) h.innerHTML = historial.filter(x => !x.ignorado).map(x => `<div class="asis-par"><div class="asis-q">${esc(x.q)}</div><div class="asis-a">${esc(x.a)}${x.f.length ? `<small class="fuente">Fuente: ${x.f.map(esc).join(" · ")}</small>` : ""}</div></div>`).join("");
    pintarOido();
  }
  function panel() {
    return `<div class="asis" id="v3d-asistente">
      <div class="asis-cab"><b>&#127908; Pregúntale a HapticBus</b><small class="muted">manos libres</small></div>
      <button class="ancho ${activo ? "" : "primario"}" data-asis="alternar">${activo ? "Apagar preguntas por voz" : "Activar preguntas por voz"}</button>
      <div class="asis-estado" id="asis-estado"></div>
      <div class="asis-oido" id="asis-oido"></div>
      <div class="asis-chat" id="asis-chat"></div>
      <label class="check"><input type="checkbox" data-asis="clave" ${pref.clave ? "checked" : ""}> Solo responder si digo “HapticBus” (para lugares con ruido)</label>
      <details class="asis-ej"><summary>¿Qué puedo preguntar?</summary><ul>
        <li>¿Para qué sirve el diferencial?</li><li>¿Cómo se revisan las llantas?</li><li>¿Cuál es el torque de los birlos?</li>
        <li>¿Qué herramientas necesito? · ¿Qué cuidados de seguridad hay?</li><li>¿Qué es esto? (la pieza seleccionada)</li>
        <li>Muéstrame el turbo · Abre la puerta neumática</li><li>Desarma · Arma · Gira a la derecha · Acerca · Regresa al autobús</li><li>Silencio · Repite</li></ul></details>
    </div>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-asis='alternar']"); if (!b) return;
    activo ? apagar() : encender();
  });
  document.addEventListener("change", e => {
    const c = e.target.closest("[data-asis='clave']"); if (!c) return;
    pref.clave = c.checked; guardarPref(); pintar();
  });
  // atajo: tecla M enciende / apaga el micrófono
  document.addEventListener("keydown", e => {
    if (!insp || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test((e.target.tagName || ""))) return;
    if (e.key === "m" || e.key === "M") { activo ? apagar() : encender(); }
  });

  return { procesar, encender, apagar, panel, pintar, activo: () => activo, buscarEntidad, intencionDe, _frase: frase };
})();
