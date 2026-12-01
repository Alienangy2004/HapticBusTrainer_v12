/* =====================================================================
   AUTOBÚS 3D: las 9 secciones, sus componentes y su guía de mantenimiento
   ---------------------------------------------------------------------
   - Cada sección usa un modelo de js/modelos_bus/<modelo>.js
   - comps: nombre y descripción de cada componente (en el orden en que los
     divide conversion_modelo/convertir_bus.py), y hacia dónde se separa al
     desarmar: off (desplazamiento) y spr (separación hacia ambos lados).
   - guia.pasos: con "ref" cuando el paso viene de los manuales incluidos.
     Los pasos sin "ref" son recomendaciones generales y están marcados en
     pantalla para validarlos con el manual del fabricante del autobús.
   ===================================================================== */
const GENERAL = null; // paso sin página de manual: se marca "validar"

const SECCIONES_BUS = [
  {
    id: "carroceria", n: 1, nombre: "Carrocería de autobús de pasajeros (Volvo 9800)", corto: "Carrocería", modelo: "carroceria",
    resumen: "La estructura exterior: frente con parabrisas y faros, costados con ventanas y compuertas de bodega, techo y parte trasera con la tapa del motor.",
    modulos: ["m3", "m1"],
    comps: {
      frente: { n: "Frente: parabrisas, faros y espejos", d: "Parabrisas, faros, defensa y espejos retrovisores. Los espejos deben quedar firmes en su posición y los faros encender todos.", off: [-0.35, 0, 0] },
      trasera: { n: "Parte trasera: tapa del motor y calaveras", d: "Cubre el compartimento del motor trasero; aloja calaveras (luces traseras) y rejillas de ventilación del motor.", off: [0.35, 0, 0] },
      techo: { n: "Techo", d: "Panel superior. Sobre él va la unidad de aire acondicionado; se revisan fijaciones y sellos para evitar filtraciones.", off: [0, 0.38, 0] },
      ventanas: { n: "Ventanas laterales", d: "Cristales de los costados. Se revisan grietas, sellos de hule y salidas de emergencia.", off: [0, 0.12, 0], spr: [0, 0, 0.35] },
      costado_izq: { n: "Costado izquierdo (lado del conductor)", d: "Paneles laterales y compuertas de bodega de equipaje del lado izquierdo.", off: [0, 0, 0.45] },
      costado_der: { n: "Costado derecho (lado de la puerta)", d: "Paneles laterales, compuertas de bodega y el hueco de la puerta de pasajeros.", off: [0, 0, -0.45] }
    },
    guia: {
      objetivo: "Detectar daños, fugas y fallas de iluminación antes de que el autobús salga a ruta.",
      pasos: [
        { t: "Recorrido de inspección", d: "Al recibir la unidad, camina alrededor del autobús y anota fugas, apariencia general y daños en la carrocería.", ref: ["volvo", 37] },
        { t: "Pregunta al conductor", d: "Pregunta por desgaste irregular de llantas, ruidos, vibraciones, fugas u otros problemas de operación.", ref: ["volvo", 37] },
        { t: "Lámparas externas", d: "Revisa que toda la iluminación externa funcione y que todas las lámparas estén en buenas condiciones.", ref: ["volvo", 65] },
        { t: "Espejos y reflectores", d: "Los espejos deben estar en buenas condiciones y permanecer en su posición al ajustarlos; ningún reflector debe faltar.", ref: ["volvo", 65] },
        { t: "Limpiadores y lavadores", d: "Revisa la tensión del brazo del limpiador y la condición de las plumillas.", ref: ["volvo", 66] },
        { t: "Ventanas, sellos y compuertas", d: "Revisa cristales, sellos de hule, salidas de emergencia y cierres de las compuertas de bodega.", ref: GENERAL }
      ],
      seguridad: ["Estaciona en superficie nivelada, aplica el freno de estacionamiento y bloquea las ruedas antes de trabajar.", "Usa escalera o plataforma para revisar el techo; nunca te apoyes en los paneles."],
      herramientas: ["Lámpara de inspección", "Formato de inspección de mantenimiento preventivo"]
    }
  },
  {
    id: "tablero", n: 2, nombre: "Tablero digital, volante y selector I-Shift", corto: "Tablero e I-Shift", modelo: "tablero",
    resumen: "Puesto del conductor: tablero de instrumentos digital con luces de advertencia, volante y columna de dirección, y la consola con el selector de la caja I-Shift.",
    modulos: ["m9", "m2"],
    comps: {
      volante: { n: "Volante y columna de dirección", d: "La columna se ajusta con un pedal: debe moverse a todas las posiciones sin atorarse y quedar firme al soltar el pedal.", off: [0, 0.15, 0.6] },
      ishift: { n: "Consola y selector I-Shift", d: "Selector de la caja automatizada I-Shift. Con transmisión automática, el motor solo debe arrancar con el selector en neutral (N).", off: [0.25, 0.08, 0.55] },
      instrumentos: { n: "Tablero de instrumentos digital", d: "Indicadores, medidores, luces de advertencia y pantalla de diagnóstico donde se leen los códigos de falla.", off: [0, 0.42, 0] },
      poste_a: { n: "Poste A y moldura", d: "Pilar delantero que sostiene el parabrisas; lleva molduras y en algunos casos controles o bocinas.", off: [-0.35, 0.35, -0.2] },
      panel_central: { n: "Panel central de controles", d: "Interruptores de luces, clima, puertas y accesorios. Cada interruptor neumático debe tener su bloqueo funcionando.", off: [0.45, 0.15, 0] },
      mueble: { n: "Mueble inferior del tablero", d: "Estructura que aloja arneses, módulos electrónicos y ductos de aire.", off: [0, -0.35, 0] }
    },
    guia: {
      objetivo: "Confirmar que el conductor recibe información correcta y que los controles responden.",
      pasos: [
        { t: "Prueba de focos e indicadores", d: "Con el encendido en marcha, deja que el tablero haga su ciclo de arranque y ejecuta la prueba de indicadores, chicharra, medidores y pantalla. Anota cualquier defecto.", ref: ["volvo", 59] },
        { t: "Códigos de falla", d: "Con el motor apagado, freno de mano aplicado y llave en posición de manejo (I), lee en la pantalla si hay códigos guardados. También se leen con VCADS Pro en una PC.", ref: ["volvo", 61] },
        { t: "Instrumentos y medidores", d: "Revisa que todos funcionen; si es posible, compara el odómetro contra un kilómetro medido.", ref: ["volvo", 92] },
        { t: "Columna de dirección", d: "Pisa el pedal y lleva la columna por todas sus posiciones; al soltar, debe quedar firme.", ref: ["volvo", 99] },
        { t: "Selector de cambios", d: "Comprueba que el motor solo arranque en neutral (N), que no haya juego excesivo y que el guardapolvos no esté agrietado.", ref: ["volvo", 64] },
        { t: "Luces MIL", d: "Nunca desconectes, cubras ni ignores las luces de advertencia; entiende qué significa cada una.", ref: ["ccdet", 12] },
        { t: "Selector I-Shift", d: "Revisa en la pantalla los mensajes de la transmisión y que el selector cambie de modo sin fallas.", ref: GENERAL }
      ],
      seguridad: ["Lee códigos con el freno de mano aplicado.", "No cambies módulos ni conectes equipo de diagnóstico con la llave en arranque."],
      herramientas: ["VCADS Pro (PC e interfaz de diagnóstico)", "Formato para anotar códigos de falla"]
    }
  },
  {
    id: "asientos", n: 3, nombre: "Asientos reclinables de pasajeros", corto: "Asientos", modelo: "asientos",
    resumen: "Asientos dobles reclinables con descansabrazos, reposapiés y base anclada al piso del autobús.",
    modulos: ["m3"],
    comps: {
      respaldo: { n: "Respaldo reclinable", d: "Respaldo con cabecera y mecanismo de reclinado; debe moverse suave y quedar trabado en cada posición.", off: [0, 0.3, -0.4] },
      cojin: { n: "Cojín (asiento)", d: "Base acolchada; se revisan roturas de vestidura y fijación al bastidor.", off: [0, 0.02, 0.2] },
      descansabrazos: { n: "Descansabrazos", d: "Abatibles; revisa bisagras y tornillería.", off: [0, 0.3, 0.25], spr: [0.25, 0, 0] },
      base: { n: "Base y anclaje al piso", d: "Pedestal y riel de anclaje. Un asiento flojo es un riesgo en un frenado o un accidente.", off: [0, -0.45, 0] },
      reposapies: { n: "Reposapiés", d: "Apoyo abatible para los pies del pasajero de atrás.", off: [0, -0.3, 0.45] }
    },
    guia: {
      objetivo: "Que cada asiento esté firme, funcione su reclinado y sus cinturones protejan al pasajero.",
      pasos: [
        { t: "Cinturones de seguridad", d: "Revisa cinturones, hebillas, placas de cerrojo, retractores, anclajes y guías; deben operar correctamente.", ref: ["volvo", 92] },
        { t: "Partes flojas o dañadas", d: "Sin desarmar, busca partes flojas o dañadas que impidan que el sistema de retención funcione.", ref: ["volvo", 92] },
        { t: "Anclaje al piso", d: "Mueve cada asiento con firmeza: no debe tener juego en el riel ni en los tornillos de la base.", ref: GENERAL },
        { t: "Reclinado y descansabrazos", d: "Prueba el mecanismo de reclinado en todas sus posiciones y que los descansabrazos se abatan y trabe.", ref: GENERAL }
      ],
      seguridad: ["Un cinturón dañado, aunque no se vea, puede causar lesiones graves en un accidente: reemplázalo."],
      herramientas: ["Juego de llaves y dados", "Torquímetro para los tornillos de anclaje"]
    }
  },
  {
    id: "chasis", n: 4, nombre: "Chasis de autobús (Volvo B13R)", corto: "Chasis", modelo: "chasis",
    resumen: "Estructura que soporta todo el autobús: módulo delantero (eje delantero y dirección), módulo central (bodegas) y módulo trasero (eje motriz y motor).",
    modulos: ["m1", "m3"],
    comps: {
      ch_frente: { n: "Bastidor frontal y defensa", d: "Estructura del frente donde se fija la defensa y el soporte de la carrocería delantera.", off: [-0.4, 0.05, 0] },
      ch_delantero: { n: "Módulo delantero (eje delantero y dirección)", d: "Soportes del eje delantero, de la suspensión delantera y del mecanismo de dirección.", off: [-0.2, 0.1, 0] },
      ch_central: { n: "Módulo central (bodegas de equipaje)", d: "Travesaños y refuerzos que forman las bodegas entre los ejes.", off: [0, 0.15, 0] },
      ch_trasero: { n: "Módulo trasero (eje motriz)", d: "Soportes de la suspensión trasera y del eje motriz.", off: [0.2, 0.1, 0] },
      ch_motor: { n: "Bastidor del motor", d: "Cuna donde se monta el motor trasero y sus soportes.", off: [0.4, 0.05, 0] }
    },
    guia: {
      objetivo: "Evitar daños por sujetadores flojos y detectar grietas en la estructura.",
      pasos: [
        { t: "Asegura el vehículo", d: "Antes de trabajar debajo, pon torres de soporte bajo los largueros del chasis para que el vehículo no pueda caer.", ref: ["fl", 69] },
        { t: "Par de apriete de los sujetadores", d: "Revisa el apriete de travesaños, soportes del escape, de la suspensión, del tanque de combustible y demás sujetadores del chasis. Revisa la tuerca, no la cabeza del perno.", ref: ["fl", 69] },
        { t: "Grietas y daños", d: "Al revisar los sujetadores, revisa el chasis para ver si hay grietas; repara o reemplaza cualquier componente dañado.", ref: ["fl", 69] },
        { t: "Travesaños y refuerzos", d: "Inspecciona travesaños y refuerzos angulares por desgaste, grietas u otros daños.", ref: ["fl", 83] }
      ],
      seguridad: ["Nunca trabajes debajo del vehículo sostenido solo por el gato.", "Freno de estacionamiento aplicado y llantas bloqueadas."],
      herramientas: ["Torres de soporte", "Torquímetro", "Lámpara de inspección"]
    }
  },
  {
    id: "puerta", n: 5, nombre: "Puerta neumática de acceso de pasajeros", corto: "Puerta neumática", modelo: "puerta",
    resumen: "Puerta de pasajeros accionada por aire: hoja con vidrio y pasamanos, cilindro neumático y brazos que la abren y cierran.",
    modulos: ["m3", "m1"],
    comps: {
      hoja: { n: "Hoja de la puerta y burlete", d: "Marco de la puerta con el sello de hule (burlete) que evita entrada de agua y polvo.", off: [0, 0, 0] },
      vidrio: { n: "Vidrio", d: "Cristal de la hoja; se revisan grietas y que el sello lo mantenga fijo.", off: [0, 0, 0.5] },
      pasamanos: { n: "Pasamanos", d: "Barra de apoyo para subir y bajar; debe estar firme.", off: [0, 0, 0.9] },
      cilindro: { n: "Cilindro neumático (actuador)", d: "Usa aire del sistema del autobús para mover la puerta. Una fuga de aire se escucha como siseo.", off: [0.4, 0.35, 0.2] },
      brazos: { n: "Brazos, bisagras y soportes", d: "Transmiten el movimiento del cilindro a la hoja y la guían al abrir y cerrar.", off: [0.55, 0, 0.1] }
    },
    guia: {
      objetivo: "Que la puerta abra y cierre completa, sin fugas de aire y con sello hermético.",
      pasos: [
        { t: "Sellos de la puerta", d: "Lubrica los sellos con una capa fina de lubricante que no dañe el hule. Los cierres y bisagras vienen lubricados de por vida en ese manual.", ref: ["fl", 191] },
        { t: "Mecanismo de cierre", d: "En el manual Volvo, el mecanismo de cierre se engrasa una vez al año con grasa de litio blanca.", ref: ["volvo", 33] },
        { t: "Interruptores neumáticos", d: "Con menos de aproximadamente 720 kPa (75 psi) de aire, los interruptores neumáticos no funcionan: es un bloqueo de seguridad. Verifica que el bloqueo de cada interruptor funcione.", ref: ["volvo", 99] },
        { t: "Fugas del cilindro y mangueras", d: "Con el sistema cargado, escucha y busca fugas en el cilindro, conexiones y mangueras.", ref: GENERAL },
        { t: "Apertura de emergencia", d: "Prueba la válvula de apertura de emergencia y la reversa de la puerta si encuentra un obstáculo.", ref: GENERAL }
      ],
      seguridad: ["Descarga el aire del circuito de la puerta antes de desmontar el cilindro: puede moverse de golpe.", "Mantén las manos fuera del recorrido de la hoja al probarla."],
      herramientas: ["Agua jabonosa para localizar fugas", "Grasa de litio blanca", "Lubricante para hule"]
    }
  },
  {
    id: "aire", n: 6, nombre: "Unidad de aire acondicionado de techo (HVAC)", corto: "Aire acondicionado (HVAC)", modelo: "aire",
    resumen: "Unidad montada en el techo con condensador, ventiladores, serpentines y filtros de aire; enfría y ventila la cabina de pasajeros.",
    modulos: ["m7", "m5"],
    comps: {
      cubierta: { n: "Cubierta (tapa) de la unidad", d: "Protege los componentes; se abre para dar servicio a filtros y serpentines.", off: [0, 0.6, 0] },
      ventiladores: { n: "Ventiladores del condensador", d: "Sacan el calor del condensador. Un ventilador detenido reduce mucho el enfriamiento.", off: [0, 0.32, 0] },
      serpentines: { n: "Serpentines y aletas", d: "Intercambian calor con el aire. La suciedad de la carretera en las aletas reduce el rendimiento.", off: [0, 0.15, 0], spr: [0, 0, 0.35] },
      filtros: { n: "Tapa de servicio de filtros", d: "Acceso al filtro de aire del sistema; el filtro se instala con la flecha apuntando hacia el evaporador.", off: [0.2, 0.75, 0] },
      bastidor: { n: "Bastidor y soportes de montaje", d: "Base que fija la unidad al techo; se revisan tornillos y sellos contra filtraciones.", off: [0, -0.3, 0] }
    },
    guia: {
      objetivo: "Mantener el enfriamiento y la calidad del aire para los pasajeros.",
      pasos: [
        { t: "Prueba de funcionamiento", d: "Haz funcionar la calefacción y el aire acondicionado en todas las modalidades y el ventilador en todas las velocidades.", ref: ["fl", 195] },
        { t: "Banda del compresor", d: "Inspecciona la banda de impulsión del compresor de refrigerante y el apriete de sus soportes de montaje.", ref: ["fl", 195] },
        { t: "Mangueras y arnés", d: "Revisa que las mangueras no estén agrietadas, cortadas o con abrasión y que el conector del arnés no esté dañado o flojo.", ref: ["fl", 195] },
        { t: "Limpieza del condensador", d: "Con aire a presión y una escobilla, o agua jabonosa, limpia la suciedad de las aletas sin doblarlas.", ref: ["fl", 195] },
        { t: "Filtro de aire del HVAC", d: "En ese manual se reemplaza cada seis meses o 97 000 km; la flecha del filtro debe apuntar hacia el evaporador.", ref: ["fl", 196] },
        { t: "Fijación en el techo", d: "Revisa tornillos de montaje y sellos de la unidad para evitar filtraciones de agua.", ref: GENERAL }
      ],
      seguridad: ["Estaciona en superficie nivelada, aplica los frenos de estacionamiento y bloquea las llantas.", "El refrigerante solo lo maneja personal certificado con equipo de recuperación."],
      herramientas: ["Aire a presión y escobilla", "Calibrador de hojas (embrague del compresor)", "Filtro de repuesto"]
    }
  },
  {
    id: "suspension", n: 7, nombre: "Eje motriz y suspensión neumática electrónica", corto: "Eje y suspensión", modelo: "suspension",
    resumen: "Eje trasero con diferencial, bolsas de aire (muelles neumáticos), amortiguadores, brazos de reacción, barra estabilizadora y frenos. La altura la controla el sistema de suspensión de aire.",
    modulos: ["m1", "m3"],
    comps: {
      puente: { n: "Puente (funda) del eje", d: "Carcasa que une ambos lados y aloja las flechas que mueven las ruedas.", off: [0, 0, 0] },
      diferencial: { n: "Diferencial", d: "Reparte el giro entre las ruedas. Se revisan fugas de aceite y el nivel del lubricante.", off: [0, -0.35, 0.35] },
      bolsas: { n: "Bolsas de aire (muelles neumáticos)", d: "Sostienen la carga con aire a presión. Se revisan desgarres, orificios, grietas en el pistón y fugas.", off: [0, 0.45, 0], spr: [0.1, 0, 0] },
      amortiguadores: { n: "Amortiguadores", d: "Controlan el rebote. Se revisan fugas de aceite y bujes de goma desgastados.", off: [0, 0.5, 0.25], spr: [0.2, 0, 0] },
      brazos_reaccion: { n: "Brazos de reacción (barras tensoras)", d: "Mantienen el eje en su posición. Si al moverlos con la mano tienen juego, se reemplazan; nunca se sueldan.", off: [0, 0, -0.45] },
      estabilizadora: { n: "Barra estabilizadora", d: "Reduce la inclinación en curvas. Se revisan bujes con desgaste irregular y grietas en los soportes.", off: [0, -0.2, 0.45] },
      frenos: { n: "Frenos y mazas", d: "Tambores o discos, cámaras de freno y mazas de las ruedas.", off: [0, 0, 0], spr: [0.45, 0, 0] }
    },
    guia: {
      objetivo: "Mantener la altura de manejo correcta y evitar la separación de componentes de la suspensión.",
      pasos: [
        { t: "Bolsas de aire", d: "Inspecciona desgaste y grietas en todas las bolsas de aire y que el ensamble no tenga fugas.", ref: ["volvo", 87] },
        { t: "Barras y amortiguadores", d: "Revisa desgaste y apriete de las barras de torsión y del montaje superior de los amortiguadores.", ref: ["volvo", 87] },
        { t: "Altura de viaje", d: "Revisa la altura de viaje de la suspensión de aire (sin carga en el chasis).", ref: ["volvo", 87] },
        { t: "Amortiguadores", d: "Busca fugas de aceite o bujes de goma desgastados; reemplázalos si hay daño.", ref: ["fl", 84] },
        { t: "Barras tensoras", d: "Sin separarlas, intenta moverlas con la mano; si hay movimiento, reemplaza el brazo. No se suelda por ninguna razón.", ref: ["fl", 82] },
        { t: "Apriete de los tornillos U", d: "Verifica el apriete de los tornillos U de la suspensión con el valor de la tabla del fabricante.", ref: ["volvo", 15] },
        { t: "Interruptor de nivelación", d: "Si tiene interruptor de nivelación, opéralo y verifica que baje el chasis y que el indicador encienda en el tablero.", ref: ["volvo", 99] }
      ],
      seguridad: ["Pon torres bajo los largueros antes de trabajar debajo.", "Descarga el aire de la suspensión antes de quitar una bolsa de aire."],
      herramientas: ["Torres de soporte", "Torquímetro", "Agua jabonosa para fugas"]
    }
  },
  {
    id: "ruedas", n: 8, nombre: "Ruedas, rines y llantas", corto: "Ruedas y llantas", modelo: "rueda",
    resumen: "Llantas, rines de disco, birlos con sus tuercas y mazas. El eje delantero lleva una llanta por lado y el eje motriz, llantas dobles.",
    modulos: ["m1", "m3"],
    comps: {
      llanta: { n: "Llanta (neumático)", d: "Se revisan presión, profundidad del piso, cortes, ampollas, objetos clavados y desgaste irregular.", off: [0, 0, 0] },
      rin: { n: "Rin (rueda de disco)", d: "Rin de acero o aluminio; en aluminio se revisa el desgaste de la ceja en cada cambio de llanta.", off: [0, 0, 0.55] },
      birlos: { n: "Birlos y tuercas", d: "Fijan el rin a la maza. Flojos causan vibración y rotura de birlos; demasiado apretados también los rompen.", off: [0, 0, 0.95] },
      maza: { n: "Maza y tapón central", d: "Aloja los baleros de la rueda; en mazas lubricadas con aceite se revisa el nivel.", off: [0, 0, 1.25] }
    },
    guia: {
      objetivo: "Evitar el desprendimiento de una rueda y el desgaste prematuro de las llantas.",
      pasos: [
        { t: "Apriete de las tuercas de rueda", d: "Aprieta en la secuencia en estrella del manual. Para ruedas de disco con guía en el cubo y tuercas M22 x 1.5: 610 a 678 N·m (450 a 500 lbf·ft) con la rosca lubricada.", ref: ["fl", 115] },
        { t: "Reapriete", d: "Después de instalar una rueda, revisa otra vez el apriete al recorrer de 80 a 160 km.", ref: ["fl", 115] },
        { t: "Revisión de llantas", d: "Busca ampollas, cortes que lleguen a las cuerdas, objetos punzantes, puntos planos, piso en la profundidad mínima y fugas de presión.", ref: ["fl", 115] },
        { t: "Patrón de desgaste", d: "Examina el patrón de desgaste, mide la profundidad del piso y revisa la presión. Las causas principales de desgaste son mala presión y mala alineación.", ref: ["volvo", 69] },
        { t: "Presión de inflado", d: "Mantén la presión para la carga según el fabricante o la etiqueta del vehículo.", ref: ["fl", 115] },
        { t: "Baleros de rueda", d: "Baleros mal ajustados aceleran el desgaste y en casos extremos la rueda se puede separar de la maza.", ref: ["volvo", 55] }
      ],
      seguridad: ["No lubriques los asientos de bola de las tuercas ni del rin.", "No sigas circulando con una llanta dañada."],
      herramientas: ["Torquímetro", "Calibrador de profundidad del piso", "Manómetro de llantas"]
    }
  },
  {
    id: "motor", n: 9, nombre: "Motor diésel trasero", corto: "Motor", modelo: "motor", modeloVR: "motor_lod", abreExplorador: true,
    resumen: "Motor diésel montado atrás, en el chasis B13R. Es el tema de los 9 módulos del curso; al abrir esta sección se usa el explorador detallado del motor.",
    modulos: ["m4", "m5", "m6", "m7", "m8"],
    // (en la computadora el motor se abre en su explorador detallado; en el visor VR se usa como sección)
    comps: {
      z0: { n: "Bloque del motor", d: "Estructura principal del motor. Dentro están los cilindros, pistones y cigüeñal; por sus conductos circulan el aceite y el refrigerante.", off: [0, 0, 0] },
      z1: { n: "Tapa de válvulas y culata", d: "La culata cierra los cilindros por arriba y aloja las válvulas y los inyectores. La tapa de válvulas la cubre y protege.", off: [0, 0.9, 0] },
      z2: { n: "Cárter", d: "Depósito de aceite en la parte baja del motor. Ahí está el tapón de drenaje del cambio de aceite.", off: [0, -0.7, 0] },
      z3: { n: "Frente: poleas, banda y bomba de agua", d: "Las poleas transmiten el giro del cigüeñal, por medio de la banda, a la bomba de agua, el alternador y el ventilador.", off: [-0.9, 0, 0] },
      z4: { n: "Carcasa del volante", d: "Cubre el volante del motor, que guarda la energía del giro y conecta con la transmisión.", off: [0.9, 0, 0] },
      z5: { n: "Costado derecho: tubería del turbo", d: "El turbocompresor usa los gases de escape para comprimir el aire de admisión; esta tubería lleva ese aire al enfriador.", off: [0, 0.1, 0.8] },
      z6: { n: "Costado izquierdo del bloque", d: "Lado de servicio con componentes del sistema de combustible, arneses eléctricos y filtros.", off: [0, 0, -0.8] }
    },
    guia: {
      objetivo: "Servicio preventivo del motor: aceite, refrigerante, combustible, aire y postratamiento.",
      pasos: [
        { t: "Aceite del motor", d: "Revisa el aceite diariamente o en la inspección previa al viaje y vigila que no aumente su consumo.", ref: ["ccdet", 5] },
        { t: "Refrigerante", d: "Revisa que no haya fugas de refrigerante ni consumo excesivo.", ref: ["ccdet", 6] },
        { t: "Filtro de aire", d: "Revisa el medidor de restricción del filtro de aire mensualmente.", ref: ["ccdet", 10] },
        { t: "Humo y luces MIL", d: "El humo negro indica problemas en el motor y el DPF; atiéndelos de inmediato.", ref: ["ccdet", 9] },
        { t: "Códigos de falla del motor", d: "Lee los códigos guardados en la unidad de control del motor.", ref: ["volvo", 61] }
      ],
      seguridad: ["Deja enfriar el motor antes de drenar fluidos o abrir el sistema de enfriamiento."],
      herramientas: ["Ver Módulo 2: Herramientas"]
    }
  }
];
const seccionBus = id => SECCIONES_BUS.find(s => s.id === id);
const modeloDeSeccion = sec => (sec.modeloVR && typeof VR_VISOR !== "undefined") ? sec.modeloVR : sec.modelo;

/* ---------- Textos para la voz (salen de las fichas y guías) ---------- */
const sinAcento = x => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function pasoRelacionado(sec, nombre) { // paso de la guía que menciona al componente (p. ej. "Bolsas de aire")
  const palabras = sinAcento(nombre).split(/[^a-z]+/).filter(w => w.length >= 5).map(w => w.replace(/(es|s)$/, ""));
  return sec.guia.pasos.find(p => palabras.some(w => sinAcento(p.t + " " + p.d).includes(w)));
}
function textoComponente(secId, k) {
  const sec = seccionBus(secId), c = sec.comps[k]; if (!c) return "";
  const p = pasoRelacionado(sec, c.n);
  return `${c.n}. ${c.d}${p ? ` En el mantenimiento: ${p.t}. ${p.d}` : ""}`;
}
function textoSeccion(sec, vr) {
  const accion = vr ? "Mira un componente y pellizca con la mano izquierda, o sostén la mirada, para escucharlo." : sec.abreExplorador ? "Abre la mano para desarmar el motor y pellizca una parte para escucharla." : "Abre la mano para desarmarla y pellizca un componente para escucharlo.";
  return `Sección ${sec.n}: ${sec.nombre}. ${sec.resumen} Su guía de mantenimiento tiene ${sec.guia.pasos.length} pasos. ${accion}`;
}

/* ---------- Cómo se arma el autobús (unidades del modelo de la carrocería) ----------
   s: escala del modelo, rot: giro sobre el eje vertical, pos: posición.
   La carrocería mide 1.9 de largo; el frente está hacia -X y la puerta del lado -Z. */
const PISO_BUS = -0.13;
const INSTANCIAS_BUS = (() => {
  const L = [
    { sec: "carroceria", modelo: "carroceria", s: 1, rot: 0, pos: [0, 0, 0] },
    { sec: "chasis", modelo: "chasis", s: 0.86, rot: 0, pos: [0, -0.17, 0] },
    { sec: "suspension", modelo: "suspension", s: 0.22, rot: Math.PI / 2, pos: [0.49, -0.194, 0] },
    { sec: "motor", modelo: "motor", s: 0.112, rot: Math.PI, pos: [0.76, -0.1, 0] },
    { sec: "tablero", modelo: "tablero", s: 0.14, rot: Math.PI / 2, pos: [-0.82, PISO_BUS + 0.88 * 0.14, 0.1] },
    { sec: "puerta", modelo: "puerta", s: 0.15, rot: 0, pos: [-0.71, -0.13, -0.255] },
    { sec: "aire", modelo: "aire", s: 0.21, rot: 0, pos: [0.12, 0.315, 0] }
  ];
  // ruedas: delanteras sencillas y traseras dobles (el rin mira hacia afuera)
  const yR = -0.2155, sR = 0.072;
  [[-0.49, 0.229], [0.49, 0.229], [0.49, 0.176]].forEach(([x, z]) => {
    L.push({ sec: "ruedas", modelo: "rueda", s: sR, rot: 0, pos: [x, yR, z] });
    L.push({ sec: "ruedas", modelo: "rueda", s: sR, rot: Math.PI, pos: [x, yR, -z] });
  });
  // asientos: 9 filas, dos pares por fila, mirando hacia el frente
  for (let i = 0; i < 9; i++) [0.11, -0.11].forEach(z => L.push({ sec: "asientos", modelo: "asientos", s: 0.08, rot: -Math.PI / 2, pos: [-0.56 + i * 0.125, PISO_BUS + 0.076, z] }));
  return L;
})();
// Hacia dónde se separa cada sección al abrir la mano (vista del autobús completo)
const EXPLOSION_BUS = {
  carroceria: [0, 0.6, 0], aire: [0, 0.9, 0], tablero: [-0.4, 0.1, 0], asientos: [0, 0.08, 0], puerta: [-0.1, 0.0, -0.4],
  chasis: [0, -0.2, 0], suspension: [0.1, -0.38, 0], ruedas: [0, -0.08, 0.34], motor: [0.5, 0, 0]
};
