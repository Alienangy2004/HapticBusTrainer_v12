/* =====================================================================
   ANÁLISIS Y REPORTE PDF DEL TÉCNICO
   analizarTecnico(t) -> genera todos los textos e indicadores (se usa en
                         la pantalla de reporte y en el PDF).
   generarPDF(t)      -> construye el PDF con pdf-lib (incluido en /lib).
   ===================================================================== */

const P100 = p => Math.round(p * 100) + "%";
const fechaLarga = iso => new Date(iso).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
const fechaHora = iso => new Date(iso).toLocaleString("es-MX", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

function analizarTecnico(t) {
  const d = t.diagnostico, fin = t.final, fd = fortalezasYDebilidades(t), cal = calibracion(t);
  const di = d.dominioGlobal, da = dominioGlobal(t), mejora = da - di;
  const nombreExamen = id => (t.historial.find(h => h.id === id) || {}).nombre || "Evaluación";
  const conIntentos = MODULOS.filter(m => t.modulos[m.id].intentos.length);
  const primerIntento = conIntentos.filter(m => t.modulos[m.id].intentos[0].calificacion >= UMBRAL.APROBAR_MODULO).length;
  const aprobados = MODULOS.filter(m => t.modulos[m.id].estado === "aprobado").length;
  const totalResp = t.respuestas.length, aciertosTot = t.respuestas.filter(r => r.correcta).length;
  const msProm = totalResp ? t.respuestas.reduce((s, r) => s + r.ms, 0) / totalResp : 0;
  const dict = dictamen(t);

  const modulos = MODULOS.map((m, i) => {
    const reg = t.modulos[m.id], actual = dominioModulo(t, m.id), inicial = d.dominioModulos[m.id];
    const mejor = reg.intentos.length ? Math.max(...reg.intentos.map(x => x.calificacion)) : null;
    return {
      n: i + 1, id: m.id, nombre: m.nombre, nivel: NIVELES[(t.curso.nivelesIniciales || t.curso.niveles)[m.id]].nombre,
      posicion: (t.curso.ordenInicial || t.curso.orden).indexOf(m.id) + 1,
      inicial, actual, variacion: actual - inicial, intentos: reg.intentos.length, mejor,
      estado: reg.estado === "aprobado" ? "Aprobado" : reg.intentos.length ? "No aprobado aún" : "Pendiente"
    };
  });

  const temas = TEMAS.map(x => {
    const k = t.kc[x.id];
    return { ...x, p: k.p, k, inicial: d.dominioTemas[x.id], clasif: k.p >= UMBRAL.DOMINADO ? "Dominado" : k.p >= UMBRAL.DEBIL ? "En desarrollo" : "Prioritario" };
  });

  const errores = idTema => t.respuestas.filter(r => r.tema === idTema && !r.correcta).map(r => {
    const q = preguntaPorId(r.pregunta);
    return { pregunta: q.texto, respondio: q.opciones[r.elegida], correcta: q.opciones[q.correcta], seguro: r.seguro, examen: nombreExamen(r.examen) + " · " + fechaHora(r.fecha), explicacion: q.explicacion, ref: q.ref };
  });

  const fortalezas = fd.fortalezas.slice(0, 6).map(x => {
    const segOk = t.respuestas.filter(r => r.tema === x.id && r.correcta && r.seguro).length;
    const ini = d.dominioTemas[x.id];
    let texto = x.k.intentos
      ? `Respondió correctamente ${x.k.aciertos} de ${x.k.intentos} preguntas${segOk ? `, ${segOk} de ellas declarando estar seguro` : ""}. `
      : "Dominio inferido a partir de temas relacionados del mismo módulo. ";
    texto += ini < UMBRAL.DEBIL ? `Partió de ${P100(ini)} en el diagnóstico: la mejora se atribuye al curso.` : `Mostró dominio desde el diagnóstico (${P100(ini)}).`;
    return { nombre: x.nombre, modulo: moduloPorId(x.modulo).nombre, p: x.p, texto };
  });

  const oportunidades = temas.filter(x => x.p < UMBRAL.DOMINADO).sort((a, b) => a.p - b.p).map(x => {
    const pel = x.k.peligrosos, alta = x.p < UMBRAL.DEBIL || pel > 0, m = moduloPorId(x.modulo);
    const texto = (x.k.intentos ? `Respondió correctamente ${x.k.aciertos} de ${x.k.intentos} preguntas` : "Sin preguntas respondidas; dominio inferido") +
      (pel ? `; en ${pel} ${pel === 1 ? "ocasión" : "ocasiones"} falló declarando estar seguro` : "") + `. Concepto clave: ${x.leccion.resumen}`;
    return {
      nombre: x.nombre, modulo: m.nombre, nModulo: numeroModulo(m.id), p: x.p, prioridad: alta ? "Alta" : "Media", texto,
      errores: errores(x.id), referencias: x.referencias, errorComun: x.leccion.error,
      plan: {
        accion: `Estudiar el tema "${x.nombre}" (módulo ${numeroModulo(m.id)}, ${m.nombre}) en nivel ${NIVELES[nivelPorDominio(x.p)].nombre}, revisar el material de referencia y presentar de nuevo el examen del módulo. Error común a evitar: ${x.leccion.error}`,
        meta: `Alcanzar un dominio de ${P100(UMBRAL.DOMINADO)} o más y responder correctamente todas las preguntas del tema en la reevaluación.`,
        plazo: alta ? "7 días naturales, con reevaluación al término" : "15 días naturales, con reevaluación al término"
      }
    };
  });

  // Resumen ejecutivo
  const r1 = `${t.nombre} (No. ${t.id}${t.taller ? ", " + t.taller : ""}) fue evaluado en el área de ${AREA.toLowerCase()}. ` +
    `En el examen diagnóstico obtuvo ${P100(d.calificacion)} (${d.aciertos} de ${d.total} aciertos), con un dominio estimado inicial de ${P100(di)} (nivel ${nivelCompetencia(di)}). ` +
    `Con base en ese resultado se generó el curso personalizado ${t.curso.codigo}; ha aprobado ${aprobados} de ${MODULOS.length} módulos y su dominio estimado actual es de ${P100(da)} (nivel ${nivelCompetencia(da)}), ` +
    `${mejora >= 0 ? "una mejora" : "una variación"} de ${Math.round(mejora * 100)} puntos porcentuales. ` +
    (fin ? `En el examen final obtuvo ${P100(fin.calificacion)} (${fin.aciertos} de ${fin.total} aciertos). ` : "Aún no presenta el examen final. ") +
    `Dictamen: ${dict.texto}.`;
  const top = fd.fortalezas.slice(0, 3).map(x => `${x.nombre} (${P100(x.p)})`);
  const low = oportunidades.slice(0, 3).map(x => `${x.nombre} (${P100(x.p)})`);
  const r2 = (top.length ? `Sus principales fortalezas son: ${top.join(", ")}. ` : "Aún no presenta competencias con dominio alto. ") +
    (low.length ? `Las áreas que requieren atención son: ${low.join(", ")}. ` : "No presenta áreas de oportunidad pendientes. ") +
    `Se registraron ${cal.seguroMal} respuestas incorrectas declaradas con seguridad (exceso de confianza) de un total de ${cal.total}; el índice de calibración de confianza es de ${P100(cal.indice)}.`;

  const kpis = [
    ["Dominio inicial", P100(di), "Nivel " + nivelCompetencia(di)],
    ["Dominio actual", P100(da), "Nivel " + nivelCompetencia(da)],
    ["Mejora", (mejora >= 0 ? "+" : "") + Math.round(mejora * 100) + " pp", "Puntos porcentuales"],
    ["Examen diagnóstico", P100(d.calificacion), `${d.aciertos} de ${d.total} aciertos`],
    ["Examen final", fin ? P100(fin.calificacion) : "—", fin ? `${fin.aciertos} de ${fin.total} aciertos` : "No presentado"],
    ["Módulos aprobados", `${aprobados}/${MODULOS.length}`, `${t.historial.filter(h => h.tipo === "modulo").length} exámenes de módulo`],
    ["Aprobación al 1er intento", conIntentos.length ? P100(primerIntento / conIntentos.length) : "—", `${primerIntento} de ${conIntentos.length} módulos`],
    ["Exceso de confianza", String(cal.seguroMal), "Errores declarados seguros"],
    ["Aciertos totales", totalResp ? P100(aciertosTot / totalResp) : "—", `${aciertosTot} de ${totalResp} respuestas`],
    (() => { const pr = (t.practicas || []), u = pr[pr.length - 1];
      return ["Módulo práctico", u ? P100(u.calificacion) : "—", u ? (u.aprobado ? "Aprobado" : u.detenida ? "Detenida: error crítico" : "No aprobado") + ` · ${u.criticos} crítico(s)` : "No presentado"]; })()
  ];

  // Alineación con las áreas del estándar de competencia
  const areas = AREAS_ESTANDAR.map(a => {
    const mods = MODULOS.filter(m => m.areas.includes(a.n));
    const p = mods.length ? mods.reduce((s, m) => s + dominioModulo(t, m.id), 0) / mods.length : null;
    const estado = p == null ? "Fuera del alcance de esta evaluación" : p >= UMBRAL.DOMINADO ? "Competente" : p >= UMBRAL.DEBIL ? "En desarrollo" : "Prioritaria";
    return { ...a, modulos: mods.map(m => numeroModulo(m.id)), p, estado };
  });

  return { dictamen: dict, resumen: [r1, r2], kpis, areas, modulos, temas, fortalezas, oportunidades, calibracion: cal, di, da, aprobados };
}

/* =========================== PDF =========================== */
async function generarPDF(t) {
  const { PDFDocument, StandardFonts, rgb, PDFString, PDFName } = PDFLib;
  const A = analizarTecnico(t);
  const doc = await PDFDocument.create();
  doc.setTitle(`Reporte de evaluación de competencias - ${t.nombre}`);
  doc.setAuthor("HapticBus Trainer"); doc.setSubject(AREA);
  const F = await doc.embedFont(StandardFonts.Helvetica);
  const FB = await doc.embedFont(StandardFonts.HelveticaBold);
  const FI = await doc.embedFont(StandardFonts.HelveticaOblique);

  const C = {
    marino: rgb(0.06, 0.13, 0.25), azul: rgb(0.11, 0.38, 0.78), gris: rgb(0.42, 0.45, 0.5), linea: rgb(0.85, 0.87, 0.9),
    claro: rgb(0.95, 0.96, 0.975), texto: rgb(0.12, 0.14, 0.18), blanco: rgb(1, 1, 1),
    verde: rgb(0.11, 0.55, 0.31), ambar: rgb(0.8, 0.52, 0.05), rojo: rgb(0.78, 0.18, 0.16),
    verdeF: rgb(0.9, 0.96, 0.92), ambarF: rgb(0.99, 0.95, 0.87), rojoF: rgb(0.99, 0.92, 0.91), azulF: rgb(0.91, 0.94, 0.99)
  };
  const colorP = p => p >= UMBRAL.DOMINADO ? C.verde : p >= UMBRAL.DEBIL ? C.ambar : C.rojo;
  const W = 595.28, H = 841.89, M = 45, AN = W - 2 * M, PIE = 48;
  const limpio = s => String(s ?? "").replace(/[‐‑‒]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF•–—“”‘’…]/g, "").replace(/\s+/g, " ").trim();
  const emision = new Date().toISOString();

  let page, y;
  function nuevaPagina() {
    page = doc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: H - 30, width: W, height: 30, color: C.marino });
    page.drawText("HapticBus Trainer", { x: M, y: H - 20, size: 10, font: FB, color: C.blanco });
    page.drawText(limpio("Reporte de evaluación de competencias técnicas"), { x: M + FB.widthOfTextAtSize("HapticBus Trainer", 10) + 12, y: H - 20, size: 8.5, font: F, color: rgb(0.75, 0.82, 0.92) });
    const fol = limpio("Folio " + t.curso.codigo);
    page.drawText(fol, { x: W - M - FB.widthOfTextAtSize(fol, 8.5), y: H - 20, size: 8.5, font: FB, color: C.blanco });
    y = H - 58;
  }
  function espacio(alto) { if (y - alto < PIE) nuevaPagina(); }
  function txt(s, x, yy, size = 9.5, font = F, color = C.texto) { const v = limpio(s); if (v) page.drawText(v, { x, y: yy, size, font, color }); return font.widthOfTextAtSize(v, size); }
  function lineas(s, ancho, size, font) {
    const out = []; let l = "";
    limpio(s).split(" ").forEach(p => {
      const prueba = l ? l + " " + p : p;
      if (font.widthOfTextAtSize(prueba, size) > ancho && l) { out.push(l); l = p; } else l = prueba;
    });
    if (l) out.push(l); return out;
  }
  function parrafo(s, { x = M, ancho = AN, size = 9.5, font = F, color = C.texto, lh = 1.4, despues = 4 } = {}) {
    lineas(s, ancho, size, font).forEach(l => { espacio(size * lh); txt(l, x, y, size, font, color); y -= size * lh; });
    y -= despues;
  }
  function enlace(x, yy, w, h, url) {
    const a = doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [x, yy - 2, x + w, yy + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } });
    page.node.addAnnot(doc.context.register(a));
  }
  let nSec = 0;
  function seccion(titulo) {
    espacio(60); y -= 10; nSec++;
    txt(`${nSec}. ${titulo}`.toUpperCase(), M, y, 10.5, FB, C.marino);
    y -= 7; page.drawRectangle({ x: M, y, width: AN, height: 1.4, color: C.marino }); y -= 16;
  }
  function subtitulo(s) { espacio(30); txt(s, M, y, 9.8, FB, C.texto); y -= 14; }
  function barra(x, yy, w, h, p, color) {
    page.drawRectangle({ x, y: yy, width: w, height: h, color: C.linea });
    page.drawRectangle({ x, y: yy, width: Math.max(1.5, w * Math.min(1, p)), height: h, color });
  }
  /* Tabla genérica con ajuste de texto y encabezado repetido en cada página.
     cols: [{t, w, al:'l'|'c'|'r'}]; filas: [[celda...]] con celda = string | {t, color, bold, barra} */
  function tabla(cols, filas, { size = 8.2, pad = 4 } = {}) {
    const lh = size * 1.3;
    function encabezado() {
      const hh = Math.max(...cols.map(c => lineas(c.t, c.w - 2 * pad, size, FB).length)) * lh + 2 * pad;
      espacio(hh + 20);
      let x = M; page.drawRectangle({ x: M, y: y - hh + lh - 1, width: AN, height: hh, color: C.marino });
      cols.forEach(c => { lineas(c.t, c.w - 2 * pad, size, FB).forEach((l, i) => txt(l, x + pad, y - pad + 1 - i * lh, size, FB, C.blanco)); x += c.w; });
      y -= hh;
    }
    encabezado();
    filas.forEach((f, fi) => {
      const celdas = f.map(c => (typeof c === "object" && c !== null) ? c : { t: String(c ?? "") });
      const alturas = celdas.map((c, i) => c.barra != null ? 1 : lineas(c.t, cols[i].w - 2 * pad, size, c.bold ? FB : F).length);
      const rh = Math.max(...alturas) * lh + 2 * pad - 2;
      if (y - rh < PIE) { nuevaPagina(); encabezado(); }
      if (fi % 2 === 1) page.drawRectangle({ x: M, y: y - rh + lh - 1, width: AN, height: rh, color: C.claro });
      let x = M;
      celdas.forEach((c, i) => {
        const col = cols[i], font = c.bold ? FB : F, w = col.w - 2 * pad;
        if (c.barra != null) {
          barra(x + pad, y - pad - 1, w - 30, 6, c.barra, colorP(c.barra));
          txt(P100(c.barra), x + pad + w - 26, y - pad - 1, size, FB, colorP(c.barra));
        } else {
          lineas(c.t, w, size, font).forEach((l, li) => {
            const lw = font.widthOfTextAtSize(l, size);
            const xx = col.al === "r" ? x + col.w - pad - lw : col.al === "c" ? x + (col.w - lw) / 2 : x + pad;
            txt(l, xx, y - pad + 1 - li * lh - 2, size, font, c.color || C.texto);
          });
        }
        x += col.w;
      });
      y -= rh;
      page.drawLine({ start: { x: M, y: y + lh - 1 }, end: { x: M + AN, y: y + lh - 1 }, thickness: 0.4, color: C.linea });
    });
    y -= 10;
  }
  function referencias(refs, x = M + 10) {
    refs.forEach(r => {
      espacio(26);
      const tag = limpio("[" + r.tipo + "]");
      txt(tag, x, y, 8.3, FB, C.gris);
      const tx = x + FB.widthOfTextAtSize(tag, 8.3) + 5;
      const web = r.url && !r.local;
      const tit = lineas(r.titulo, M + AN - tx, 8.3, FB)[0];
      const w = txt(tit, tx, y, 8.3, FB, web ? C.azul : C.texto);
      if (web) enlace(tx, y, w, 9, r.url);
      y -= 11;
      const det = web ? `${r.fuente} · ${r.url}` : `${r.fuente} · archivo: ${r.url.split("#")[0]}`;
      const l = lineas(det, M + AN - tx, 7.5, F)[0];
      txt(l.length < limpio(det).length ? l.slice(0, -1) + "…" : l, tx, y, 7.5, F, C.gris);
      y -= 13;
    });
  }

  /* ================= PORTADA / PÁGINA 1 ================= */
  nuevaPagina();
  txt("REPORTE DE EVALUACIÓN DE COMPETENCIAS TÉCNICAS", M, y, 15, FB, C.marino); y -= 17;
  txt("Área evaluada: " + AREA, M, y, 10, F, C.gris); y -= 22;

  // Datos generales (2 columnas)
  const datos = [
    ["Técnico evaluado", t.nombre], ["Número de empleado", t.id],
    ["Taller / sucursal", t.taller || "No especificado"], ["Folio del curso", t.curso.codigo],
    ["Fecha de registro", fechaLarga(t.creado)], ["Examen diagnóstico", fechaHora(t.diagnostico.fecha)],
    ["Examen final", t.final ? fechaHora(t.final.fecha) : "No presentado"], ["Fecha de emisión", fechaHora(emision)]
  ];
  const colW = AN / 2, filaH = 25;
  page.drawRectangle({ x: M, y: y - filaH * 4 + 13, width: AN, height: filaH * 4, color: C.claro, borderColor: C.linea, borderWidth: 0.8 });
  datos.forEach((dd, i) => {
    const cx = M + 10 + (i % 2) * colW, cy = y - Math.floor(i / 2) * filaH;
    txt(dd[0].toUpperCase(), cx, cy + 2, 6.8, FB, C.gris);
    txt(dd[1], cx, cy - 9, 9.5, FB, C.texto);
  });
  y -= filaH * 4 + 8;

  // Dictamen
  const dColor = { apto: [C.verde, C.verdeF], observaciones: [C.ambar, C.ambarF], noapto: [C.rojo, C.rojoF], formacion: [C.azul, C.azulF] }[A.dictamen.clave];
  const detL = lineas(A.dictamen.detalle, AN - 32, 8.8, F);
  const dh = 40 + detL.length * 11.5;
  page.drawRectangle({ x: M, y: y - dh + 12, width: AN, height: dh, color: dColor[1], borderColor: dColor[0], borderWidth: 1.2 });
  page.drawRectangle({ x: M, y: y - dh + 12, width: 5, height: dh, color: dColor[0] });
  txt("DICTAMEN", M + 16, y - 2, 7.5, FB, C.gris);
  txt(A.dictamen.texto, M + 16, y - 20, 14, FB, dColor[0]);
  detL.forEach((l, i) => txt(l, M + 16, y - 36 - i * 11.5, 8.8, F, C.texto));
  y -= dh + 6;
  txt(`Nivel de competencia actual: ${nivelCompetencia(A.da)} (${P100(A.da)} de dominio estimado)`, M, y, 9, FB, C.texto); y -= 6;

  seccion("Resumen ejecutivo");
  A.resumen.forEach(p => parrafo(p, { despues: 6 }));

  seccion("Indicadores clave");
  const kw = (AN - 4 * 6) / 5, kh = 50;
  A.kpis.forEach((k, i) => {
    if (i % 5 === 0) { espacio(kh + 6); if (i) y -= kh + 6; }
    const x = M + (i % 5) * (kw + 6);
    page.drawRectangle({ x, y: y - kh + 10, width: kw, height: kh, color: C.claro, borderColor: C.linea, borderWidth: 0.6 });
    lineas(k[0].toUpperCase(), kw - 12, 6.5, FB).slice(0, 2).forEach((l, li) => txt(l, x + 6, y + 1 - li * 8, 6.5, FB, C.gris));
    txt(k[1], x + 6, y - 23, 15, FB, C.marino);
    txt(lineas(k[2], kw - 12, 6.6, F)[0] || "", x + 6, y - 34, 6.6, F, C.gris);
  });
  y -= kh + 10;

  /* ================= RESULTADOS POR MÓDULO ================= */
  seccion("Resultados por módulo");
  parrafo("Dominio estimado por el algoritmo de Knowledge Tracing al inicio (diagnóstico) y en la fecha de emisión. El nivel asignado y la posición corresponden al curso personalizado generado tras el diagnóstico.", { size: 8.5, color: C.gris });
  tabla([
    { t: "#", w: 16, al: "c" }, { t: "Módulo", w: 118 }, { t: "Posición en ruta", w: 38, al: "c" }, { t: "Nivel asignado", w: 50, al: "c" },
    { t: "Dominio inicial", w: 40, al: "c" }, { t: "Dominio actual", w: 68 }, { t: "Var.", w: 34, al: "c" }, { t: "Intentos", w: 36, al: "c" }, { t: "Mejor calif.", w: 38, al: "c" }, { t: "Estado", w: AN - 438 }
  ], A.modulos.map(m => [m.n, { t: m.nombre, bold: true }, m.posicion + "°", m.nivel, P100(m.inicial), { barra: m.actual },
    { t: (m.variacion >= 0 ? "+" : "") + Math.round(m.variacion * 100) + " pp", color: m.variacion >= 0 ? C.verde : C.rojo },
    m.intentos, m.mejor == null ? "—" : P100(m.mejor), { t: m.estado, color: m.estado === "Aprobado" ? C.verde : m.estado === "Pendiente" ? C.gris : C.ambar, bold: true }]));

  /* ================= MÓDULO PRÁCTICO ================= */
  seccion("Módulo práctico");
  PRACTICAS.forEach(pr => {
    const h = (t.practicas || []).filter(x => x.practica === pr.id), u = h[h.length - 1];
    if (!u && pr.oculta) return;
    parrafo(`Escenario: ${pr.titulo} (${pr.tipo}). ${pr.vehiculo} ${pr.queja} Se aprueba con ${P100(UMBRAL_PRACTICA)} de pasos correctos y sin errores críticos de seguridad.`, { size: 8.6, color: C.gris });
    if (!u) { parrafo("No presentado.", { font: FB }); return; }
    if (u.visual) parrafo(`Inspección visual 3D: ${u.visual.rendido ? "el técnico no encontró la falla y se le mostró" : "falla identificada"} en ${u.visual.segundos} s, revisando ${u.visual.revisados} componente(s), con ${u.visual.clicsErroneos} componente(s) en buen estado señalado(s) por error.`, { size: 8.8 });
    parrafo(`Último intento (${fechaHora(u.fecha)}): ${P100(u.calificacion)} · ${u.correctos} de ${u.total} pasos correctos · ${u.criticos} error(es) crítico(s) · ${u.aprobado ? "APROBADO" : u.detenida ? "DETENIDA POR ERROR CRÍTICO" : "NO APROBADO"} · ${h.length} intento(s) en total.`, { font: FB, size: 9, color: u.aprobado ? C.verde : C.rojo });
    tabla([{ t: "Paso", w: 120 }, { t: "Decisión del técnico", w: 230 }, { t: "Resultado", w: 70 }, { t: "Fuente", w: AN - 420 }],
      pr.pasos.filter(p => !u.parcial || u.decisiones.some(x => x.paso === p.id)).map(p => { const d = u.decisiones.find(x => x.paso === p.id);
        return [{ t: p.titulo + (p.critico ? " (seguridad)" : ""), bold: true }, d ? p.opciones[d.elegida].t : "No realizado (simulación detenida)",
          d ? (d.correcta ? { t: "Correcto", color: C.verde, bold: true } : d.critico ? { t: "Error crítico", color: C.rojo, bold: true } : { t: "Incorrecto", color: C.ambar, bold: true }) : { t: "—", color: C.gris }, p.ref]; }));
  });

  /* ================= ANÁLISIS POR COMPETENCIA ================= */
  seccion("Análisis por competencia");
  parrafo(`Cada módulo se compone de ${MODULOS[0].temas.length} competencias evaluadas de forma independiente. Clasificación: Dominado (${P100(UMBRAL.DOMINADO)} o más), En desarrollo (${P100(UMBRAL.DEBIL)} a ${P100(UMBRAL.DOMINADO - 0.01)}), Prioritario (menos de ${P100(UMBRAL.DEBIL)}).`, { size: 8.5, color: C.gris });
  tabla([
    { t: "Mód.", w: 26, al: "c" }, { t: "Competencia", w: 168 }, { t: "Dominio inicial", w: 46, al: "c" }, { t: "Dominio actual", w: 78 },
    { t: "Resp.", w: 32, al: "c" }, { t: "Aciertos", w: 40, al: "c" }, { t: "Exceso de confianza", w: 50, al: "c" }, { t: "Clasificación", w: AN - 440 }
  ], A.temas.map(x => [numeroModulo(x.modulo), x.nombre, P100(x.inicial), { barra: x.p }, x.k.intentos, x.k.intentos ? `${x.k.aciertos} (${P100(x.k.aciertos / x.k.intentos)})` : "—",
    { t: String(x.k.peligrosos), color: x.k.peligrosos ? C.rojo : C.gris, bold: x.k.peligrosos > 0 }, { t: x.clasif, bold: true, color: colorP(x.p) }]));

  /* ================= ALINEACIÓN CON EL ESTÁNDAR ================= */
  espacio(220);
  seccion("Alineación con el estándar de competencia");
  parrafo("Relación de los resultados con las áreas de evaluación del documento 'Estándar de competencia técnica y gestión de flotas: perfil de Experto, Ingeniero de Mantenimiento de Camiones Diésel'. Esta evaluación cubre los contenidos de mantenimiento preventivo del motor; las áreas sin módulos asociados requieren otras pruebas (caso práctico, examen financiero o entrevista).", { size: 8.5, color: C.gris });
  tabla([{ t: "Área del estándar", w: 210 }, { t: "Módulos que la evalúan", w: 110 }, { t: "Dominio", w: 80 }, { t: "Estado", w: AN - 400 }],
    A.areas.map(a => [{ t: `${a.n}. ${a.nombre}`, bold: true }, a.modulos.length ? a.modulos.map(n => "M" + n).join(", ") : "—", a.p == null ? "—" : { barra: a.p },
      { t: a.estado, bold: true, color: a.p == null ? C.gris : colorP(a.p) }]));

  /* ================= CALIBRACIÓN DE CONFIANZA ================= */
  seccion("Calibración de confianza");
  const cal = A.calibracion;
  parrafo(`En cada respuesta el técnico declaró si estaba seguro o no. La matriz compara esa declaración con el resultado real de sus ${cal.total} respuestas. Índice de calibración (declaración coincidente con el resultado): ${P100(cal.indice)}.`, { size: 8.8 });
  espacio(110);
  const celdas = [
    [cal.seguroOk, "Seguro y correcto", "Conocimiento consolidado.", C.verde, C.verdeF],
    [cal.seguroMal, "Seguro e incorrecto", "Exceso de confianza: el error más riesgoso en el taller.", C.rojo, C.rojoF],
    [cal.dudaOk, "Con duda y correcto", "Conocimiento frágil: requiere refuerzo.", C.ambar, C.ambarF],
    [cal.dudaMal, "Con duda e incorrecto", "Brecha reconocida por el técnico.", C.gris, C.claro]
  ];
  const cw = (AN - 8) / 2, ch = 44;
  celdas.forEach((c, i) => {
    const x = M + (i % 2) * (cw + 8), yy = y - Math.floor(i / 2) * (ch + 6);
    page.drawRectangle({ x, y: yy - ch + 12, width: cw, height: ch, color: c[4], borderColor: c[3], borderWidth: 0.8 });
    txt(String(c[0]), x + 10, yy - 14, 20, FB, c[3]);
    txt(`${c[1]} (${cal.total ? P100(c[0] / cal.total) : "0%"})`, x + 52, yy - 2, 9, FB, C.texto);
    lineas(c[2], cw - 62, 8, F).forEach((l, li) => txt(l, x + 52, yy - 14 - li * 10, 8, F, C.gris));
  });
  y -= 2 * (ch + 6) + 6;
  parrafo(cal.seguroMal ? `Interpretación: se detectaron ${cal.seguroMal} errores con exceso de confianza. Estos casos se priorizaron en la ruta de aprendizaje, porque un técnico que actúa con seguridad sobre un concepto equivocado no suele consultar el manual ni pedir apoyo.` : "Interpretación: no se detectaron errores con exceso de confianza.", { size: 8.8 });

  /* ================= FORTALEZAS ================= */
  seccion("Fortalezas");
  if (!A.fortalezas.length) parrafo(`Aún no hay competencias con dominio de ${P100(UMBRAL.DOMINADO)} o más.`);
  A.fortalezas.forEach(f => {
    espacio(34);
    txt(`${f.nombre}`, M + 8, y, 9.5, FB); const v = P100(f.p); txt(v, M + AN - FB.widthOfTextAtSize(v, 9.5), y, 9.5, FB, C.verde); y -= 12;
    parrafo(`Módulo: ${f.modulo}. ${f.texto}`, { x: M + 8, ancho: AN - 8, size: 8.6, color: C.gris, despues: 6 });
  });

  /* ================= ÁREAS DE OPORTUNIDAD Y PLAN ================= */
  seccion("Áreas de oportunidad y plan de desarrollo");
  if (!A.oportunidades.length) parrafo("El técnico no presenta áreas de oportunidad: todas las competencias superan el umbral de dominio. Se recomienda una reevaluación periódica para confirmar la retención.");
  A.oportunidades.forEach((o, i) => {
    espacio(90);
    const pc = o.prioridad === "Alta" ? C.rojo : C.ambar;
    page.drawRectangle({ x: M, y: y - 6, width: AN, height: 18, color: o.prioridad === "Alta" ? C.rojoF : C.ambarF });
    txt(`${i + 1}. ${o.nombre}`, M + 6, y, 9.8, FB);
    const etq = `Prioridad ${o.prioridad} · Dominio ${P100(o.p)}`;
    txt(etq, M + AN - 6 - FB.widthOfTextAtSize(etq, 8.5), y, 8.5, FB, pc);
    y -= 20;
    parrafo(`Módulo ${o.nModulo}: ${o.modulo}. ${o.texto}`, { x: M + 6, ancho: AN - 12, size: 8.8 });
    if (o.errores.length) {
      const mostrar = o.errores.slice(-3);
      subtitulo(`Respuestas incorrectas registradas: ${o.errores.length}` + (o.errores.length > 3 ? " (se muestran las 3 más recientes)" : ""));
      mostrar.forEach(e => {
        espacio(52);
        parrafo(`Pregunta: ${e.pregunta}`, { x: M + 14, ancho: AN - 20, size: 8.4, font: FB, despues: 0 });
        parrafo(`Respondió: ${e.respondio}${e.seguro ? "  (declaró estar seguro)" : ""}`, { x: M + 14, ancho: AN - 20, size: 8.4, color: C.rojo, despues: 0 });
        parrafo(`Respuesta correcta: ${e.correcta}. ${e.explicacion} (Fuente: ${e.ref})`, { x: M + 14, ancho: AN - 20, size: 8.4, color: C.verde, despues: 0 });
        parrafo(e.examen, { x: M + 14, ancho: AN - 20, size: 7.6, font: FI, color: C.gris, despues: 5 });
      });
    }
    subtitulo("Plan de acción");
    parrafo(`Acción: ${o.plan.accion}`, { x: M + 8, ancho: AN - 8, size: 8.6, despues: 1 });
    parrafo(`Meta: ${o.plan.meta}`, { x: M + 8, ancho: AN - 8, size: 8.6, despues: 1 });
    parrafo(`Plazo sugerido: ${o.plan.plazo}.`, { x: M + 8, ancho: AN - 8, size: 8.6, despues: 4 });
    subtitulo("Material de referencia");
    referencias(o.referencias);
    y -= 6;
  });

  /* ================= HISTORIAL ================= */
  seccion("Historial de evaluaciones");
  tabla([
    { t: "Fecha y hora", w: 82 }, { t: "Evaluación", w: 160 }, { t: "Preguntas", w: 48, al: "c" }, { t: "Aciertos", w: 44, al: "c" },
    { t: "Calificación", w: 52, al: "c" }, { t: "Tiempo prom.", w: 46, al: "c" }, { t: "Resultado", w: AN - 432 }
  ], t.historial.map(h => [fechaHora(h.fecha), h.nombre, h.total, h.aciertos, { t: P100(h.calificacion), bold: true, color: colorP(h.calificacion) }, Math.round(h.msProm / 1000) + " s",
    { t: h.aprobado == null ? "Diagnóstico" : h.aprobado ? "Aprobado" : "No aprobado", color: h.aprobado == null ? C.gris : h.aprobado ? C.verde : C.rojo, bold: true }]));

  /* ================= METODOLOGÍA ================= */
  seccion("Metodología y criterios");
  [
    `Modelo: Bayesian Knowledge Tracing (BKT). Para cada competencia se estima la probabilidad de dominio, con valor inicial de ${P100(BKT.P_L0)}, y se actualiza con cada respuesta. Se considera la probabilidad de acertar por adivinanza y de fallar por descuido; la seguridad declarada ajusta el peso de la evidencia. En los exámenes de módulo se incorpora la probabilidad de aprendizaje (${P100(BKT.P_T)}) porque el técnico recibe retroalimentación; en el diagnóstico y en el examen final solo se mide.`,
    `Examen diagnóstico: ${CONFIG.DIAGNOSTICO_POR_MODULO * MODULOS.length} preguntas (${CONFIG.DIAGNOSTICO_POR_MODULO} por módulo). Las competencias no evaluadas directamente se infieren a partir de las del mismo módulo.`,
    `Curso personalizado: la prioridad de cada módulo combina su falta de dominio, la presencia de errores con exceso de confianza y su criticidad (seguridad). Nivel asignado: Intensivo (menos de 45 %), Estándar (45 a 79 %) o Repaso rápido (80 % o más). La ruta se recalcula después de cada examen.`,
    `Aprobación: examen de módulo con ${P100(UMBRAL.APROBAR_MODULO)} o más; examen final con ${P100(UMBRAL.APROBAR_FINAL)} o más (${CONFIG.FINAL_POR_MODULO * MODULOS.length} preguntas). Dictamen APTO: final aprobado sin observaciones; APTO CON OBSERVACIONES: final aprobado con competencias menores a ${P100(UMBRAL.DEBIL)} o exceso de confianza en seguridad; NO APTO: final no aprobado.`,
    "Fuentes del contenido: Manual de Servicio Volvo VN/VHD, Grupo 17, Mantenimiento Preventivo, Servicio Básico (PV776-TSP188821); Manual de mantenimiento Freightliner 108SD y 114SD (STI-496-7.es); y CCDET, Mantenimiento Preventivo para Camiones Pesados. Cada pregunta indica su fuente y página. Las preguntas fueron redactadas a partir de estos documentos y deben validarse con un especialista antes de usarse para decisiones de certificación."
  ].forEach(p => parrafo(p, { size: 8.4, color: C.texto, despues: 5 }));

  /* ================= FIRMAS ================= */
  espacio(90); y -= 40;
  [["Técnico evaluado", t.nombre], ["Instructor / supervisor", "Nombre y firma"]].forEach((f, i) => {
    const x = M + i * (AN / 2) + 20, w = AN / 2 - 40;
    page.drawLine({ start: { x, y }, end: { x: x + w, y }, thickness: 0.8, color: C.texto });
    txt(f[0], x, y - 12, 8.5, FB); txt(f[1], x, y - 23, 8.2, F, C.gris);
  });

  /* ================= PIE DE PÁGINA (página X de Y) ================= */
  const paginas = doc.getPages();
  paginas.forEach((pg, i) => {
    pg.drawLine({ start: { x: M, y: 34 }, end: { x: W - M, y: 34 }, thickness: 0.5, color: C.linea });
    pg.drawText(limpio(`Generado por HapticBus Trainer el ${fechaHora(emision)} · ${t.nombre} (${t.id}) · Basado en manuales oficiales de mantenimiento`), { x: M, y: 22, size: 7, font: F, color: C.gris });
    const pgt = `Página ${i + 1} de ${paginas.length}`;
    pg.drawText(limpio(pgt), { x: W - M - F.widthOfTextAtSize(limpio(pgt), 7.5), y: 22, size: 7.5, font: FB, color: C.gris });
  });

  const bytes = await doc.save();
  const blob = new Blob([bytes], { type: "application/pdf" });
  const a = document.createElement("a");
  const hoy = new Date(), f = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  a.href = URL.createObjectURL(blob);
  a.download = `Reporte_${limpio(t.id).replace(/\s+/g, "_")}_${f}.pdf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return bytes;
}
