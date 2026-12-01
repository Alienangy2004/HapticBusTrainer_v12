/* =====================================================================
   CONTENIDO: MANTENIMIENTO PREVENTIVO DEL MOTOR DIÉSEL
   ---------------------------------------------------------------------
   Basado en las guías oficiales incluidas en la carpeta /manuales:
     - Volvo: Manual de Servicio VN/VHD, Grupo 17, Mantenimiento
       Preventivo, Servicio Básico (PV776-TSP188821)
     - Freightliner (Daimler Trucks NA): Manual de mantenimiento
       108SD y 114SD (STI-496-7.es)
     - CCDET: Mantenimiento Preventivo para Camiones Pesados
   Cada lección y pregunta indica su fuente y página (página del PDF).
   Las preguntas deben validarse con un especialista antes de usarse
   para certificar.

   Estructura:
     MODULOS   -> 9 módulos, 2 temas (competencias) cada uno.
     PREGUNTAS -> 3 por tema. "ref" = fuente y página.
     AREAS_ESTANDAR -> áreas del "Estándar de competencia: Ingeniero
                       Experto en mantenimiento diésel" (documento .docx).
   ===================================================================== */

const AREA = "Mantenimiento preventivo del motor diésel";

const DOCS = {
  volvo: { corto: "Volvo PV776", titulo: "Manual de Servicio Volvo VN/VHD · Grupo 17 · Mantenimiento Preventivo, Servicio Básico (PV776-TSP188821)", archivo: "manuales/Volvo_VN_VHD_Grupo17_Mantenimiento_Preventivo.pdf" },
  fl: { corto: "Freightliner 108SD/114SD", titulo: "Manual de mantenimiento Freightliner 108SD y 114SD (STI-496-7.es)", archivo: "manuales/Freightliner_108SD_114SD_Manual_de_Mantenimiento.pdf" },
  ccdet: { corto: "CCDET", titulo: "CCDET · Mantenimiento Preventivo para Camiones Pesados", archivo: "manuales/CCDET_Mantenimiento_Preventivo_Camiones_Pesados.pdf" }
};
// Referencia a una página de un manual oficial (abre el PDF incluido en esa página)
const man = (doc, pag, seccion) => ({ tipo: "Manual oficial", titulo: seccion, fuente: `${DOCS[doc].titulo} · pág. ${pag} del PDF`, url: `${DOCS[doc].archivo}#page=${pag}`, local: true });
// Videos oficiales enlazados en la guía de CCDET
const vid = (slug, titulo) => ({ tipo: "Video", titulo, fuente: "CCDET (video enlazado en la guía oficial)", url: `https://ccdet.org/${slug}/` });
const ref = (doc, pag) => `${DOCS[doc].corto}, pág. ${pag}`;

/* Áreas del estándar de competencia (Ingeniero Experto en mantenimiento diésel) */
const AREAS_ESTANDAR = [
  { n: 1, nombre: "Diagnóstico electrónico y resolución de fallas complejas" },
  { n: 2, nombre: "Ingeniería de confiabilidad y análisis causa raíz (RCA)" },
  { n: 3, nombre: "Diseño de planes preventivos y predictivos" },
  { n: 4, nombre: "Gestión financiera, garantías y costo por kilómetro (CPK)" },
  { n: 5, nombre: "Normatividad, seguridad y auditoría de taller" },
  { n: 6, nombre: "Liderazgo técnico y capacitación de personal" }
];

const MODULOS = [
  {
    id: "m1", nombre: "Seguridad en el mantenimiento preventivo", critico: true, areas: [5],
    descripcion: "Cómo asegurar el vehículo y protegerse de fluidos calientes, baterías y combustible.",
    temas: [
      { id: "t_asegurar", nombre: "Asegurar el vehículo antes de trabajar", leccion: {
        resumen: "Antes de cualquier trabajo, el vehículo debe quedar inmovilizado y el motor sin posibilidad de arrancar.",
        puntos: ["Poner el freno de mano, la transmisión en neutral y bloquear las ruedas (Volvo, pág. 9).", "Antes de trabajar debajo del vehículo, colocar torres de soporte bajo los largueros del chasis (Freightliner, pág. 27).", "Al trabajar cerca del ventilador o las bandas, asegurarse de que el motor no pueda arrancar (Volvo, pág. 72).", "Nunca operar el motor diésel donde haya emanaciones de hidrocarburos: pueden sobrerrevolucionarlo (Volvo, pág. 9)."],
        ejemplo: "Un técnico revisa la banda del ventilador mientras otro da marcha para 'probar': sin bloqueo, la lesión puede ser grave.",
        error: "Trabajar bajo el vehículo apoyado solo en el gato." },
        referencias: [man("volvo", 9, "Consejo de seguridad (freno, neutral, calzas)"), man("fl", 27, "Precauciones de seguridad: torres de soporte")] },
      { id: "t_fluidos", nombre: "Fluidos calientes, baterías y combustible", leccion: {
        resumen: "Refrigerante, aceite y baterías causan quemaduras y lesiones si se manejan sin precaución.",
        puntos: ["No quitar el tapón del tanque de expansión hasta que el refrigerante esté por debajo de 50 °C (120 °F) (Volvo, pág. 9).", "Al drenar aceite, usar guantes y dejar enfriar el motor; usar guantes de hule con aceite usado (Volvo, págs. 9 y 45).", "Las baterías generan gas explosivo: no fumar ni hacer chispas, y usar careta y ropa protectora (Freightliner, pág. 41).", "Limpiar de inmediato los derrames de combustible y siempre usar protección ocular (Volvo, pág. 9)."],
        ejemplo: "Al abrir el tapón del tanque de expansión con el motor caliente, sale vapor a presión y quema al técnico.",
        error: "Abrir el sistema de enfriamiento 'rápido' con el motor caliente." },
        referencias: [man("volvo", 9, "Advertencias: tanque de expansión, aceite caliente, combustible"), man("fl", 41, "Advertencia sobre baterías")] }
    ]
  },
  {
    id: "m2", nombre: "Herramientas y equipo de diagnóstico", critico: false, areas: [1],
    descripcion: "Herramientas especiales recomendadas para el mantenimiento preventivo y equipo de diagnóstico.",
    temas: [
      { id: "t_herramientas", nombre: "Herramientas especiales de mantenimiento", leccion: {
        resumen: "Los manuales recomiendan herramientas específicas: cada una tiene una función y un número de pieza.",
        puntos: ["J-38641-B: hidrómetro para combustible diésel; 9998142: probador de presión del enfriador aire-aire (Volvo, pág. 19).", "J-42397-A: adaptador para la prueba de presión del refrigerante; J-23600-B: calibrador de tensión de banda; J-44701: probador de batería (Volvo, págs. 20 y 21).", "El probador de tapas de radiador verifica que la tapa mantenga su presión, con una diferencia menor al 10 % (Freightliner, pág. 45).", "Filtros Davco Fuel Pro: usar solo la llave para collar DAVCO; con otra herramienta no se aceptan reclamos de garantía (Freightliner, pág. 156)."],
        ejemplo: "Al quitar el collar de un Davco con pinzas, se rompe y la garantía no cubre la pieza.",
        error: "Improvisar herramientas donde el manual pide una herramienta especial." },
        referencias: [man("volvo", 17, "Herramientas especiales y equipo especial"), man("volvo", 20, "Otro equipo especial"), man("fl", 45, "Revisión de la tapa del radiador")] },
      { id: "t_diagnostico", nombre: "Equipo de diagnóstico y códigos de falla", leccion: {
        resumen: "Los códigos de falla se leen con el procedimiento correcto y se documentan antes de borrarlos.",
        puntos: ["VCADS Pro es la herramienta de diagnóstico en PC de Volvo (unidad de interfaz 9998555) (Volvo, pág. 22).", "Para leer los códigos del motor: motor apagado, freno de mano aplicado y llave en posición de manejo (I) (Volvo, pág. 61).", "Leer, anotar, corregir la falla y después eliminar los códigos (Volvo, pág. 60).", "Para ubicar un ruido de rodamiento, colocar el estetoscopio en el componente, no en la polea (Freightliner, pág. 27)."],
        ejemplo: "Un técnico borra los códigos sin anotarlos y la falla intermitente ya no se puede rastrear.",
        error: "Borrar los códigos antes de documentarlos y corregir la causa." },
        referencias: [man("volvo", 22, "Herramientas VCADS Pro"), man("volvo", 60, "Revisar los códigos de falla")] }
    ]
  },
  {
    id: "m3", nombre: "Programa e intervalos de mantenimiento", critico: false, areas: [3],
    descripcion: "Cómo se determinan los intervalos de servicio y cómo se documenta la inspección.",
    temas: [
      { id: "t_intervalos", nombre: "Intervalos y programas de servicio", leccion: {
        resumen: "El intervalo depende del tipo de operación, y los intervalos son límites, no metas.",
        puntos: ["Volvo: inspección básica a un máximo de 24,000 km (15,000 mi) o 4 meses, lo que ocurra primero (pág. 6).", "Los intervalos se tratan como límites: el servicio se hace antes o al alcanzarlos (Volvo, pág. 6).", "Freightliner: Programa I (servicio severo: polvo, clima extremo, viajes cortos, construcción) y Programa II (recorrido corto, 10,000 km o más al año) (pág. 11).", "Volvo: la inspección anual se realiza justo antes de la temporada más difícil (pág. 6)."],
        ejemplo: "Un camión de construcción con intervalos de carretera termina con desgaste prematuro: necesitaba el programa de servicio severo.",
        error: "Esperar a 'pasarse un poco' del intervalo." },
        referencias: [man("volvo", 6, "Estructura del programa e inspección básica"), man("fl", 11, "Determinación de los intervalos")] },
      { id: "t_registros", nombre: "Inspección, recepción y registros", leccion: {
        resumen: "Una inspección solo sirve si se hace de verdad y queda documentada.",
        puntos: ["'Inspección de lápiz': marcar puntos como buenos sin revisarlos; frustra el propósito de detectar fallas (Volvo, pág. 6).", "En la recepción, documentar y preguntar al cliente por desgaste de llantas, ruidos, vibraciones o fugas (Volvo, pág. 37).", "Los registros forman el expediente permanente del vehículo (Volvo, pág. 6).", "Conservar los registros de mantenimiento y las pruebas de opacidad de al menos los últimos dos años (CCDET, pág. 15)."],
        ejemplo: "Gracias al historial de fugas anotado en tres servicios, se detecta a tiempo un sello que empezaba a fallar.",
        error: "Llenar el formato al final 'de memoria'." },
        referencias: [man("volvo", 6, "Formato y registros de mantenimiento"), man("volvo", 37, "Recepción"), man("ccdet", 15, "Conserve registros de mantenimiento"), vid("video-service-records", "Registros de mantenimiento")] }
    ]
  },
  {
    id: "m4", nombre: "Aceite del motor", critico: false, areas: [2, 3],
    descripcion: "Cambio de aceite y filtros, revisión de nivel, consumo y análisis de aceite.",
    temas: [
      { id: "t_cambio_aceite", nombre: "Cambio de aceite y filtros", leccion: {
        resumen: "El aceite lubrica, sella, enfría y limpia; el tipo y la viscosidad correctos son igual de importantes (Volvo, págs. 11 y 45).",
        puntos: ["Siempre se cambian los filtros al cambiar el aceite (Volvo, págs. 12 y 45).", "Instalar el filtro: cubrir el empaque con aceite, apretar a mano hasta que haga contacto y girar 3/4 de vuelta más (Volvo, pág. 46).", "Volvo: intervalo máximo de 40,000 km con aceite que cumple VDS y 24,000 km si no lo cumple; con azufre mayor al 0.5 %, dividirlo entre dos (pág. 12).", "No mezclar aceite sintético con aceite de base de petróleo; usar solo el filtro del fabricante del motor (Volvo, págs. 12 y 46)."],
        ejemplo: "Un filtro que no cumple la especificación deja pasar aceite sin filtrar y daña cojinetes y cigüeñal.",
        error: "Cambiar el aceite y 'reusar el filtro porque se ve limpio'." },
        referencias: [man("volvo", 12, "Intervalos de cambio de aceite (motores Volvo)"), man("volvo", 45, "Cambiar aceite de motor y filtros"), man("volvo", 46, "Filtros de aceite y nivel")] },
      { id: "t_consumo_aceite", nombre: "Nivel, consumo y análisis de aceite", leccion: {
        resumen: "Vigilar el nivel y el consumo de aceite anticipa fallas del motor y del DPF.",
        puntos: ["Esperar cinco minutos después de apagar el motor antes de revisar el nivel (Volvo, pág. 46).", "El nivel debe quedar entre las marcas de la bayoneta: no sobrellenar (Volvo, pág. 46; CCDET, pág. 5).", "Un aumento del consumo indica un problema y aumenta la carga de ceniza del DPF (CCDET, pág. 5).", "Hacer un análisis de aceite en laboratorio una vez al año para detectar metales, refrigerante y otros contaminantes (CCDET, pág. 5)."],
        ejemplo: "El análisis de aceite detecta glicol (refrigerante) antes de que el motor sufra una falla mayor.",
        error: "Revisar el nivel justo después de apagar el motor." },
        referencias: [man("ccdet", 5, "Revise el aceite del motor"), vid("video-oil-consumption", "Consumo de aceite del motor"), vid("video-oil-sampling", "Toma de muestra del aceite del motor")] }
    ]
  },
  {
    id: "m5", nombre: "Sistema de enfriamiento", critico: false, areas: [3],
    descripcion: "Refrigerante, radiador, tapa, mangueras y ventilador.",
    temas: [
      { id: "t_refrigerante", nombre: "Refrigerante", leccion: {
        resumen: "El refrigerante protege contra congelamiento, ebullición, corrosión y picado de las camisas (Volvo, pág. 11).",
        puntos: ["Nunca operar el motor solo con agua; la mezcla debe tener entre 40 % y 60 % de anticongelante (Volvo, pág. 11).", "El refrigerante de vida prolongada está teñido de rojo: no se le agregan aditivos SCA (Volvo, pág. 11).", "El refrigerante se cambia cada dos años, salvo que se alcance antes el kilometraje máximo (Volvo, pág. 103).", "El consumo de refrigerante sin fuga visible indica un problema y puede contaminar el DPF (CCDET, pág. 6)."],
        ejemplo: "Rellenar con agua sola diluye la protección y aparece corrosión en las camisas de los cilindros.",
        error: "Agregar SCA a un refrigerante de vida prolongada." },
        referencias: [man("volvo", 11, "Especificaciones: refrigerante"), man("ccdet", 6, "Revise el refrigerante"), vid("video-coolant", "Consumo y contaminación del refrigerante")] },
      { id: "t_radiador", nombre: "Radiador, tapa y ventilador", leccion: {
        resumen: "Un radiador limpio, una tapa correcta y un ventilador en buen estado mantienen la temperatura de operación.",
        puntos: ["Limpiar el paquete del radiador con aire o agua desde adentro hacia afuera, sin exceder 2 bar (30 psi) (Volvo, pág. 74).", "Prueba de fugas: presurizar a 0.75 bar (11 psi) durante 5 a 10 minutos (Volvo, pág. 74).", "Claro mínimo entre los álabes del ventilador y el anillo: 3 mm en cualquier punto (Volvo, pág. 73).", "Al enjuagar el radiador, no aplicar más de 20 psi (138 kPa); al final, dejar el nivel entre MIN y MAX (Freightliner, pág. 46)."],
        ejemplo: "Al limpiar con aire a alta presión desde afuera, se doblan las aletas y el radiador pierde capacidad.",
        error: "Instalar 'cualquier' tapa de radiador: la presión de la tapa afecta la temperatura del motor (Freightliner, pág. 45)." },
        referencias: [man("volvo", 74, "Revisar el radiador, mangueras y tubos"), man("volvo", 73, "Ventilador del radiador"), man("fl", 45, "Revisión de la tapa del radiador"), man("fl", 46, "Enjuague a presión del radiador")] }
    ]
  },
  {
    id: "m6", nombre: "Sistema de combustible", critico: false, areas: [3],
    descripcion: "Filtros, separador de agua, cebado y contaminación del combustible.",
    temas: [
      { id: "t_filtros_comb", nombre: "Filtros y separador de agua", leccion: {
        resumen: "El combustible limpio y sin agua protege la bomba y los inyectores.",
        puntos: ["Si el filtro no se va a cambiar, drenar el separador de agua; anotar la fecha y el kilometraje de cada cambio de filtro (Volvo, pág. 68).", "Alliance/Racor: cubrir el anillo O con una capa fina de diésel o aceite limpio, llenar el elemento con diésel limpio y cebar (Freightliner, pág. 156).", "Davco Fuel Pro: cambiar el elemento solo cuando el combustible alcance la parte superior del elemento filtrante (Freightliner, pág. 157).", "Después del cambio: arrancar, buscar fugas y repararlas (Freightliner, pág. 156)."],
        ejemplo: "Tras cambiar el filtro sin cebarlo, el motor no arranca y se descarga la batería.",
        error: "Cambiar el elemento Davco antes de tiempo 'porque se ve oscuro'." },
        referencias: [man("volvo", 68, "Revisar el separador de agua"), man("fl", 155, "Separador de combustible y agua Alliance/Racor"), man("fl", 156, "Davco Fuel Pro 382 y 482")] },
      { id: "t_contaminacion", nombre: "Contaminación y manejo seguro del combustible", leccion: {
        resumen: "El combustible contaminado daña el motor y el DPF; además es inflamable.",
        puntos: ["Tomar una muestra de combustible para detectar contaminación; el ennegrecimiento puede indicar mezcla con aceite del motor (CCDET, pág. 7).", "Drenar el separador en un recipiente adecuado y desecharlo apropiadamente; nunca al suelo (Freightliner, pág. 155).", "No trabajar el sistema de combustible cerca de llamas o calor intenso (Freightliner, pág. 155).", "Drenar el separador solo con el motor frío: puede contener combustible o refrigerante caliente (Freightliner, pág. 156)."],
        ejemplo: "Una muestra oscura de combustible revela aceite del motor mezclado; se evita dañar el DPF.",
        error: "Drenar el separador directamente al piso." },
        referencias: [man("ccdet", 7, "Revise el sistema de combustible"), vid("video-fuel-sampling", "Toma de muestra de combustible")] }
    ]
  },
  {
    id: "m7", nombre: "Admisión de aire y bandas", critico: false, areas: [3],
    descripcion: "Filtro de aire e indicador de restricción, bandas de impulsión e interenfriador.",
    temas: [
      { id: "t_filtro_aire", nombre: "Filtro de aire e indicador de restricción", leccion: {
        resumen: "Un filtro sucio reduce el flujo de aire y el ahorro de combustible y genera más hollín (CCDET, pág. 10).",
        puntos: ["Revisar el indicador de restricción: si alcanza o supera la restricción máxima permisible, reemplazar el elemento (Freightliner, pág. 33).", "No usar elementos de posventa: pueden no sellar bien y dañar el motor; usar la pieza indicada en PartsPro (Freightliner, pág. 33).", "Inspeccionar la cubierta del filtro por grietas o fugas y reinicializar el indicador (Freightliner, pág. 33).", "Revisar el medidor de restricción mensualmente (CCDET, pág. 10)."],
        ejemplo: "Un elemento genérico que no sella deja pasar polvo y desgasta prematuramente los cilindros.",
        error: "Cambiar el filtro y olvidar reinicializar el indicador." },
        referencias: [man("fl", 33, "Inspección y reemplazo del filtro de aire"), man("ccdet", 10, "Revise el filtro de aire"), vid("video-air-filter", "Filtros de aire")] },
      { id: "t_bandas", nombre: "Bandas de impulsión e interenfriador", leccion: {
        resumen: "Las bandas desgastadas causan sobrecalentamiento o pérdida de carga; un interenfriador dañado afecta las emisiones.",
        puntos: ["Bandas EPDM: el mejor indicador de desgaste es la pérdida de material, no el agrietamiento (Freightliner, pág. 27).", "Flancos brillantes (cristalización): la banda floja resbala o hay aceite o grasa en las poleas; no usar compuestos para bandas (Freightliner, pág. 27).", "Revisar tensión, desgaste, grietas, alineación y el amortiguador de vibraciones (Volvo, pág. 72).", "No operar con el enfriador aire-aire dañado: anula la garantía y el motor no cumple emisiones; limpiarlo a 30 psi como máximo (Volvo, pág. 76)."],
        ejemplo: "Una banda cristalizada resbala, el alternador no carga y el autobús queda varado.",
        error: "Aplicar compuesto para bandas para quitar el rechinido." },
        referencias: [man("fl", 27, "Inspección de las bandas de impulsión"), man("volvo", 72, "Revisar las bandas de mando"), man("volvo", 76, "Tubos y mangueras del interenfriador")] }
    ]
  },
  {
    id: "m8", nombre: "Postratamiento: DEF, SCR y DPF", critico: false, areas: [1],
    descripcion: "Líquido de escape diésel (DEF), sistema SCR, filtro de partículas (DPF) y humo.",
    temas: [
      { id: "t_def", nombre: "DEF y sistema SCR", leccion: {
        resumen: "Los motores con SCR necesitan DEF para funcionar; sin DEF la potencia se reduce severamente (CCDET, pág. 8).",
        puntos: ["Concentración correcta del DEF: 32.5 % de urea; usar solo DEF aprobado por el fabricante (CCDET, pág. 8).", "Mantener el tanque de DEF al menos a la mitad; el tanque se identifica por su tapa azul (CCDET, pág. 8).", "El consumo de DEF suele ser cercano al 2 % del consumo de diésel; un consumo anormal indica una fuga u otro problema (CCDET, pág. 8).", "En el mantenimiento programado: revisar la concentración y las fugas del sistema DEF (CCDET, pág. 8)."],
        ejemplo: "El consumo de DEF cae casi a cero: se encuentra un dosificador tapado antes de que el motor reduzca su potencia.",
        error: "Rellenar el tanque de DEF con agua o con otro líquido." },
        referencias: [man("ccdet", 8, "Controle el nivel del DEF")] },
      { id: "t_dpf", nombre: "DPF, humo y escape", leccion: {
        resumen: "El DPF no es un dispositivo que se instala y se olvida: requiere cuidado (CCDET, pág. 1).",
        puntos: ["Un vehículo con DPF no debe echar humo; el humo negro indica problemas que se atienden de inmediato (CCDET, pág. 9).", "La ceniza del DPF es un residuo peligroso; usar solo métodos de limpieza aprobados (CCDET, pág. 14).", "Nunca limpiar el DPF a vapor, nunca golpear el elemento y no operar sin los elementos filtrantes (CCDET, pág. 14).", "Revisar fugas de escape en múltiples, bridas, abrazaderas, silenciador y filtro de partículas (Volvo, pág. 86)."],
        ejemplo: "Al golpear el DPF para 'sacar la ceniza', el sustrato se fractura y hay que reemplazarlo.",
        error: "Ignorar el humo porque 'el DPF lo atrapa'." },
        referencias: [man("ccdet", 9, "Revise que no se vea humo"), man("ccdet", 14, "Revise el DPF y el motor"), man("volvo", 86, "Revisar escape, silenciador o filtro de partículas"), vid("video-dpf", "Mantenimiento del DPF"), vid("video-smoke", "Prueba de emisiones de humo")] }
    ]
  },
  {
    id: "m9", nombre: "Electrónica del motor y sistema de carga", critico: false, areas: [1],
    descripcion: "Luces de advertencia (MIL), ECM, turbo/EGR, baterías y conexiones del sistema de carga.",
    temas: [
      { id: "t_mil", nombre: "Luces de advertencia, ECM y turbo/EGR", leccion: {
        resumen: "Las luces de advertencia avisan de problemas del motor y del DPF; ignorarlas reduce la potencia y puede anular la garantía (CCDET, pág. 12).",
        puntos: ["Nunca desconectar, cubrir con cinta ni ignorar las luces MIL (CCDET, pág. 12).", "Mantener el programa del ECM actualizado según el fabricante (CCDET, pág. 11).", "Ante pérdida de potencia o una luz MIL encendida, revisar el turbocompresor y la válvula EGR (CCDET, pág. 13).", "En la prueba de manejo, revisar la respuesta del motor y si hay humo excesivo al acelerar (Volvo, pág. 96)."],
        ejemplo: "Un chofer cubre la luz MIL con cinta y semanas después el DPF se obstruye por completo.",
        error: "Borrar los códigos para que 'se apague el foco' sin corregir la causa." },
        referencias: [man("ccdet", 12, "Revise las luces de advertencia (MIL)"), man("ccdet", 13, "Revise el turbocompresor y la EGR"), vid("video-mil", "Luces MIL"), vid("video-ecm", "Módulo de control del motor (ECM)"), vid("video-turbo-egr", "Fallas en turbocompresor y EGR")] },
      { id: "t_baterias", nombre: "Baterías y sistema de carga", leccion: {
        resumen: "Las conexiones limpias y bien apretadas evitan fallas eléctricas intermitentes.",
        puntos: ["Desconectar las baterías antes de revisar las conexiones del alternador, la batería y el arrancador (Freightliner, pág. 41).", "Apretar los cables al par especificado en la batería, generalmente de 14 a 20 N·m (10 a 15 lbf·ft) (Freightliner, pág. 41).", "Quitar la corrosión con cepillo de alambre y una solución débil de agua y bicarbonato; enjuagar y secar (Freightliner, pág. 41).", "Aplicar grasa dieléctrica a los terminales y esmalte rojo dieléctrico a las conexiones expuestas (Freightliner, págs. 41 y 42)."],
        ejemplo: "Un terminal flojo provoca códigos de falla en varios módulos; al limpiarlo y apretarlo desaparecen.",
        error: "Apretar los terminales 'a todo' y deformar el borne." },
        referencias: [man("fl", 41, "Conexiones del alternador, la batería y el arrancador"), man("volvo", 72, "Montaje del alternador y conexiones eléctricas")] }
    ]
  }
];

/* Banco de preguntas (3 por tema). "correcta" = índice de la opción correcta. */
const PREGUNTAS = [
  // M1 · Asegurar el vehículo
  { id: "q01", tema: "t_asegurar", ref: ref("volvo", 9), texto: "Antes de trabajar en un vehículo, según el Consejo de Seguridad de Volvo, debes:", opciones: ["Poner el freno de mano, la transmisión en neutral y bloquear las ruedas", "Dejar el motor en ralentí para tener presión de aire", "Poner la transmisión en primera velocidad", "Solo apagar el motor"], correcta: 0, explicacion: "Así se evita que el vehículo se desplace de forma inesperada." },
  { id: "q02", tema: "t_asegurar", ref: ref("fl", 27), texto: "Antes de trabajar debajo del vehículo, el manual de Freightliner indica:", opciones: ["Colocar torres de soporte debajo de los largueros del chasis", "Apoyarlo solo en el gato hidráulico", "Desinflar las llantas", "Levantarlo con la suspensión de aire"], correcta: 0, explicacion: "Las torres aseguran que el vehículo no pueda caer." },
  { id: "q03", tema: "t_asegurar", ref: ref("volvo", 72), texto: "Al revisar las bandas o el ventilador del motor, ¿qué debes asegurar?", opciones: ["Que el motor no pueda arrancar", "Que el motor esté en ralentí", "Que el aire acondicionado esté encendido", "Que el radiador esté lleno"], correcta: 0, explicacion: "Un arranque inesperado puede causar lesiones graves o la muerte." },
  // M1 · Fluidos
  { id: "q04", tema: "t_fluidos", ref: ref("volvo", 9), texto: "¿Cuándo se puede quitar el tapón del tanque de expansión?", opciones: ["Cuando el refrigerante esté por debajo de 50 °C (120 °F)", "Con el motor en marcha", "Inmediatamente después de apagar el motor", "Cuando la aguja de temperatura esté a la mitad"], correcta: 0, explicacion: "El vapor y el fluido caliente pueden escapar y causar lesiones graves." },
  { id: "q05", tema: "t_fluidos", ref: ref("fl", 41), texto: "Al trabajar cerca de las baterías:", opciones: ["No fumar ni hacer chispas, y usar careta y ropa protectora", "Solo usar guantes de tela", "Encender el motor para ventilar", "No hace falta protección"], correcta: 0, explicacion: "Las baterías generan gas explosivo y su ácido daña los ojos y la piel." },
  { id: "q06", tema: "t_fluidos", ref: ref("volvo", 45), texto: "Al drenar el aceite del motor:", opciones: ["Usar guantes y dejar que el motor se enfríe", "Drenarlo con el motor en marcha", "Hacerlo sin guantes para sentir la temperatura", "Calentarlo al máximo antes"], correcta: 0, explicacion: "El aceite y el motor calientes causan quemaduras serias." },
  // M2 · Herramientas
  { id: "q07", tema: "t_herramientas", ref: ref("volvo", 19), texto: "La herramienta Volvo J-38641-B es:", opciones: ["Un hidrómetro para combustible diésel", "Un probador de batería", "Una llave para filtros de aceite", "Un calibrador de tensión de banda"], correcta: 0, explicacion: "El manual la identifica como hidrómetro para combustible diésel." },
  { id: "q08", tema: "t_herramientas", ref: ref("fl", 45), texto: "Con el probador de tapas de radiador, la tapa se reemplaza si:", opciones: ["No mantiene la presión con una diferencia menor al 10 % de la marcada", "Tiene más de un año", "Su color está desgastado", "Nunca se reemplaza"], correcta: 0, explicacion: "La presión de la tapa afecta la temperatura de funcionamiento del motor." },
  { id: "q09", tema: "t_herramientas", ref: ref("fl", 156), texto: "Para retirar la cubierta y el collar de un filtro Davco Fuel Pro se usa:", opciones: ["La llave para collar DAVCO", "Pinzas de presión", "Una llave de cadena", "Un desarmador como palanca"], correcta: 0, explicacion: "Con otra herramienta, no se aceptan reclamos de garantía por piezas rotas." },
  // M2 · Diagnóstico
  { id: "q10", tema: "t_diagnostico", ref: ref("volvo", 22), texto: "¿Cuál es la herramienta de diagnóstico en PC de Volvo para rastrear códigos de falla?", opciones: ["VCADS Pro", "PartsPro", "EZWiring", "Ninguna, solo el tablero"], correcta: 0, explicacion: "VCADS Pro se conecta mediante la unidad de interfaz de comunicación." },
  { id: "q11", tema: "t_diagnostico", ref: ref("volvo", 61), texto: "Para leer los códigos de falla del ECU del motor, las condiciones son:", opciones: ["Motor apagado, freno de mano aplicado y llave en posición de manejo (I)", "Motor en marcha y vehículo en movimiento", "Llave fuera y baterías desconectadas", "Motor acelerado a 2,000 rpm"], correcta: 0, explicacion: "Es el procedimiento indicado en el manual de servicio." },
  { id: "q12", tema: "t_diagnostico", ref: ref("volvo", 60), texto: "Después de leer los códigos de falla, el orden correcto es:", opciones: ["Anotarlos, corregir las fallas y después eliminarlos", "Borrarlos de inmediato", "Ignorarlos si el motor arranca", "Borrarlos y ver si regresan"], correcta: 0, explicacion: "Documentar antes de borrar permite rastrear la falla." },
  // M3 · Intervalos
  { id: "q13", tema: "t_intervalos", ref: ref("volvo", 6), texto: "La inspección básica de Volvo se realiza a un máximo de:", opciones: ["24,000 km (15,000 mi) o 4 meses, lo que ocurra primero", "100,000 km o 2 años", "Solo cuando falla algo", "50,000 km sin importar el tiempo"], correcta: 0, explicacion: "Es el límite del programa de servicio básico." },
  { id: "q14", tema: "t_intervalos", ref: ref("volvo", 6), texto: "Los intervalos de mantenimiento programados se deben tratar como:", opciones: ["Límites: el servicio se hace antes o al alcanzarlos", "Sugerencias que se pueden rebasar", "Metas mínimas a superar", "Referencias sin importancia"], correcta: 0, explicacion: "El manual indica que los intervalos son límites." },
  { id: "q15", tema: "t_intervalos", ref: ref("fl", 11), texto: "Un camión que trabaja en zonas de construcción y con viajes cortos frecuentes usa, según Freightliner:", opciones: ["El Programa I (servicio severo), con intervalos más cortos", "El Programa II (recorrido corto)", "El mismo intervalo que uno de carretera", "Ningún programa"], correcta: 0, explicacion: "Esas condiciones corresponden al servicio severo." },
  // M3 · Registros
  { id: "q16", tema: "t_registros", ref: ref("volvo", 6), texto: "¿Qué es la 'inspección de lápiz'?", opciones: ["Marcar los puntos como buenos sin inspeccionarlos realmente", "Un formato de inspección oficial", "Inspeccionar con una linterna tipo lápiz", "Anotar las fallas a lápiz"], correcta: 0, explicacion: "Es una causa principal de fallas: frustra la detección de problemas." },
  { id: "q17", tema: "t_registros", ref: ref("volvo", 37), texto: "En la recepción del vehículo, el técnico debe:", opciones: ["Documentar y preguntar al cliente por ruidos, vibraciones, fugas o desgaste de llantas", "Empezar a trabajar sin preguntar", "Solo pedir las llaves", "Revisar únicamente el aceite"], correcta: 0, explicacion: "La información del cliente orienta la búsqueda de problemas." },
  { id: "q18", tema: "t_registros", ref: ref("ccdet", 15), texto: "¿Cuánto tiempo se conservan los registros de las pruebas de opacidad del humo, según CCDET?", opciones: ["Al menos los últimos dos años", "Un mes", "No se conservan", "Solo el último resultado"], correcta: 0, explicacion: "Ayuda a mantener la garantía y documentar el cumplimiento." },
  // M4 · Cambio de aceite
  { id: "q19", tema: "t_cambio_aceite", ref: ref("volvo", 45), texto: "Al cambiar el aceite del motor, los filtros de aceite:", opciones: ["Siempre se cambian", "Se cambian cada dos cambios de aceite", "Solo si se ven sucios", "Se limpian y se reutilizan"], correcta: 0, explicacion: "El manual indica cambiar siempre los filtros con el aceite." },
  { id: "q20", tema: "t_cambio_aceite", ref: ref("volvo", 46), texto: "Para instalar un filtro de aceite nuevo, Volvo indica:", opciones: ["Cubrir el empaque con aceite, apretar a mano hasta el contacto y girar 3/4 de vuelta más", "Apretarlo con llave al máximo", "Instalarlo con el empaque seco", "Aplicar sellador en el empaque"], correcta: 0, explicacion: "Así sella correctamente sin dañar el empaque." },
  { id: "q21", tema: "t_cambio_aceite", ref: ref("volvo", 12), texto: "En motores Volvo, el intervalo máximo de cambio con aceite que cumple VDS es:", opciones: ["40,000 km (25,000 mi); si no cumple VDS, 24,000 km", "100,000 km", "10,000 km siempre", "No hay intervalo"], correcta: 0, explicacion: "Con azufre mayor al 0.5 % en peso, los intervalos se dividen entre dos." },
  // M4 · Consumo y análisis
  { id: "q22", tema: "t_consumo_aceite", ref: ref("volvo", 46), texto: "Después de apagar el motor, ¿cuánto se espera para revisar el nivel de aceite?", opciones: ["Cinco minutos", "Nada, se revisa de inmediato", "Una hora", "Se revisa con el motor encendido"], correcta: 0, explicacion: "Así el aceite escurre al cárter y la lectura es correcta." },
  { id: "q23", tema: "t_consumo_aceite", ref: ref("ccdet", 5), texto: "Un aumento en el consumo de aceite del motor:", opciones: ["Indica un problema y aumenta la carga de ceniza del DPF", "Es normal y no importa", "Mejora la lubricación", "Solo afecta el color del humo"], correcta: 0, explicacion: "La ceniza del aceite se acumula en el DPF y obliga a limpiarlo con más frecuencia." },
  { id: "q24", tema: "t_consumo_aceite", ref: ref("ccdet", 5), texto: "¿Con qué frecuencia recomienda CCDET el análisis de aceite en laboratorio?", opciones: ["Anualmente", "Cada 10 años", "Nunca", "Solo cuando el motor falla"], correcta: 0, explicacion: "El análisis detecta metales, refrigerante y contaminantes antes de una falla catastrófica." },
  // M5 · Refrigerante
  { id: "q25", tema: "t_refrigerante", ref: ref("volvo", 11), texto: "¿Qué proporción de anticongelante indica Volvo para el refrigerante?", opciones: ["Entre 40 % y 60 % de anticongelante; nunca solo agua", "100 % agua", "100 % anticongelante", "10 % de anticongelante"], correcta: 0, explicacion: "Es el rango que protege contra congelamiento, ebullición y corrosión." },
  { id: "q26", tema: "t_refrigerante", ref: ref("volvo", 11), texto: "El refrigerante de vida prolongada (color rojo):", opciones: ["No lleva aditivos SCA, aunque las pruebas indiquen que no los tiene", "Se mezcla con aditivos SCA cada mes", "Es igual al verde convencional", "Se rellena con agua sola"], correcta: 0, explicacion: "Así lo indica la advertencia del manual." },
  { id: "q27", tema: "t_refrigerante", ref: ref("ccdet", 6), texto: "Un consumo de refrigerante sin fuga visible:", opciones: ["Indica un problema y puede contaminar el DPF", "Es normal por evaporación", "Se corrige rellenando con agua", "No tiene consecuencias"], correcta: 0, explicacion: "El refrigerante consumido por el motor puede obstruir el DPF." },
  // M5 · Radiador
  { id: "q28", tema: "t_radiador", ref: ref("volvo", 74), texto: "Para limpiar el núcleo del radiador y del enfriador aire-aire con aire comprimido:", opciones: ["Desde adentro hacia afuera, sin exceder 2 bar (30 psi)", "Desde afuera, a la máxima presión", "Con vapor a alta presión", "Con un cepillo de alambre"], correcta: 0, explicacion: "Una presión mayor daña las aletas del núcleo." },
  { id: "q29", tema: "t_radiador", ref: ref("volvo", 73), texto: "Claro mínimo entre las puntas de los álabes del ventilador y el anillo:", opciones: ["3 mm (0.12 in) en cualquier punto", "0.5 mm", "Ningún claro", "3 cm"], correcta: 0, explicacion: "Es la distancia mínima indicada por el manual." },
  { id: "q30", tema: "t_radiador", ref: ref("fl", 46), texto: "Al enjuagar el radiador con pistola de enjuague, la presión de aire no debe superar:", opciones: ["20 psi (138 kPa)", "120 psi", "200 psi", "No hay límite"], correcta: 0, explicacion: "Una presión excesiva puede dañar el radiador o el panal de calefacción." },
  // M6 · Filtros de combustible
  { id: "q31", tema: "t_filtros_comb", ref: ref("volvo", 68), texto: "Si en el servicio no se va a cambiar el filtro de combustible:", opciones: ["Se drena el separador de agua", "No se hace nada", "Se golpea el filtro para limpiarlo", "Se agrega aditivo"], correcta: 0, explicacion: "Además, se anota la fecha y el kilometraje de cada cambio de filtro." },
  { id: "q32", tema: "t_filtros_comb", ref: ref("fl", 156), texto: "Al instalar el elemento del separador Alliance/Racor:", opciones: ["Cubrir el anillo O con una capa fina de diésel o aceite limpio y llenar el elemento con diésel limpio", "Instalarlo seco y arrancar de inmediato", "Apretarlo con llave de cadena", "Reutilizar el anillo O viejo sin revisar"], correcta: 0, explicacion: "Después se ceba el separador y se buscan fugas." },
  { id: "q33", tema: "t_filtros_comb", ref: ref("fl", 157), texto: "El elemento del filtro Davco Fuel Pro se cambia cuando:", opciones: ["El nivel de combustible alcanza la parte superior del elemento filtrante", "Se ve oscuro", "Cada semana", "Nunca"], correcta: 0, explicacion: "No hay restricción significativa hasta que el elemento está obstruido." },
  // M6 · Contaminación
  { id: "q34", tema: "t_contaminacion", ref: ref("ccdet", 7), texto: "Un ennegrecimiento del combustible puede indicar:", opciones: ["Que se mezcló con aceite del motor", "Que el combustible es de mejor calidad", "Exceso de DEF", "Nada importante"], correcta: 0, explicacion: "El combustible contaminado puede dañar el motor y el DPF." },
  { id: "q35", tema: "t_contaminacion", ref: ref("fl", 155), texto: "El líquido drenado del separador de combustible y agua:", opciones: ["Se recoge en un recipiente adecuado y se desecha apropiadamente", "Se tira al suelo", "Se regresa al tanque", "Se usa para limpiar piezas"], correcta: 0, explicacion: "Además, algunas jurisdicciones multan por drenarlo al suelo." },
  { id: "q36", tema: "t_contaminacion", ref: ref("fl", 156), texto: "¿Cuándo se drena el separador de combustible y agua que calienta el combustible?", opciones: ["Solo con el motor y los líquidos fríos", "Con el motor caliente para que fluya mejor", "Con el motor en marcha", "En cualquier momento"], correcta: 0, explicacion: "Puede contener combustible o refrigerante caliente y causar quemaduras." },
  // M7 · Filtro de aire
  { id: "q37", tema: "t_filtro_aire", ref: ref("fl", 33), texto: "¿Cómo se determina si el filtro de aire debe cambiarse?", opciones: ["Con el indicador de restricción: si alcanza o supera la restricción máxima permisible", "Por el kilometraje únicamente", "Golpeándolo para ver si sale polvo", "Por el color exterior"], correcta: 0, explicacion: "El indicador mide la restricción del flujo de aire." },
  { id: "q38", tema: "t_filtro_aire", ref: ref("fl", 33), texto: "¿Se pueden usar elementos de filtro de aire de posventa, según Freightliner?", opciones: ["No: pueden no sellar bien y dañar el motor; se usa la pieza indicada en PartsPro", "Sí, cualquiera que entre", "Sí, si son más baratos", "Solo en invierno"], correcta: 0, explicacion: "Un elemento que no sella deja pasar polvo al motor." },
  { id: "q39", tema: "t_filtro_aire", ref: ref("ccdet", 10), texto: "¿Con qué frecuencia recomienda CCDET revisar el medidor de restricción del filtro de aire?", opciones: ["Mensualmente", "Cada 5 años", "Nunca", "Solo al cambiar el motor"], correcta: 0, explicacion: "Un filtro sucio reduce el flujo de aire y aumenta el hollín." },
  // M7 · Bandas
  { id: "q40", tema: "t_bandas", ref: ref("fl", 27), texto: "En bandas de impulsión EPDM, el mejor indicador de desgaste es:", opciones: ["La pérdida de material", "El agrietamiento", "El color", "El olor"], correcta: 0, explicacion: "Las bandas EPDM resisten mejor el agrietamiento que las de neopreno." },
  { id: "q41", tema: "t_bandas", ref: ref("fl", 27), texto: "Flancos brillantes (cristalización) en una banda indican:", opciones: ["Que una banda floja resbala en las poleas, o hay aceite o grasa", "Que la banda es nueva", "Que está bien lubricada", "Que la tensión es correcta"], correcta: 0, explicacion: "No se deben usar compuestos para bandas." },
  { id: "q42", tema: "t_bandas", ref: ref("volvo", 76), texto: "Si el enfriador aire-aire (interenfriador) está dañado:", opciones: ["No se debe operar el vehículo: anula la garantía y el motor no cumple emisiones", "Se puede operar con normalidad", "Se tapa con cinta", "Solo afecta el aire acondicionado"], correcta: 0, explicacion: "Así lo indica la nota del manual de Volvo." },
  // M8 · DEF
  { id: "q43", tema: "t_def", ref: ref("ccdet", 8), texto: "La concentración correcta del DEF es:", opciones: ["32.5 % de urea", "100 % de urea", "50 % de urea", "Agua destilada sola"], correcta: 0, explicacion: "La concentración y la pureza son importantes para el sistema SCR." },
  { id: "q44", tema: "t_def", ref: ref("ccdet", 8), texto: "¿Hasta qué nivel se recomienda mantener el tanque de DEF?", opciones: ["Al menos la mitad", "Casi vacío", "Solo se llena cuando enciende la alerta", "No importa"], correcta: 0, explicacion: "Así el sistema SCR funciona de manera apropiada." },
  { id: "q45", tema: "t_def", ref: ref("ccdet", 8), texto: "El consumo típico de DEF es aproximadamente:", opciones: ["El 2 % del consumo de diésel", "El 50 % del consumo de diésel", "Igual al de diésel", "Cero"], correcta: 0, explicacion: "Un consumo muy alto o muy bajo indica una fuga u otro problema." },
  // M8 · DPF
  { id: "q46", tema: "t_dpf", ref: ref("ccdet", 14), texto: "Al limpiar un DPF, está prohibido:", opciones: ["Limpiarlo a vapor y golpear el elemento filtrante", "Usar un servicio de limpieza aprobado", "Revisar la opacidad del humo", "Instalarlo correctamente"], correcta: 0, explicacion: "Esas prácticas dañan el filtro." },
  { id: "q47", tema: "t_dpf", ref: ref("ccdet", 14), texto: "La ceniza que se retira del DPF se maneja como:", opciones: ["Residuo peligroso, con un método de limpieza aprobado", "Basura común", "Abono", "Se tira al drenaje"], correcta: 0, explicacion: "El propietario es responsable de su eliminación adecuada." },
  { id: "q48", tema: "t_dpf", ref: ref("ccdet", 9), texto: "Un vehículo con DPF echa humo por el escape. Esto significa:", opciones: ["Que hay un problema que debe atenderse de inmediato", "Que el DPF se está regenerando y es normal siempre", "Que el motor está muy potente", "Nada"], correcta: 0, explicacion: "Los vehículos con DPF no deben echar humo." },
  // M9 · MIL
  { id: "q49", tema: "t_mil", ref: ref("ccdet", 12), texto: "Respecto a las luces de advertencia (MIL):", opciones: ["Nunca se desconectan, se cubren con cinta ni se ignoran", "Se pueden cubrir si molestan", "Solo importan en carretera", "Se desconectan durante el servicio"], correcta: 0, explicacion: "Operar ignorándolas puede dañar el DPF y el motor y anular la garantía." },
  { id: "q50", tema: "t_mil", ref: ref("ccdet", 11), texto: "¿Por qué se mantiene actualizado el programa del ECM?", opciones: ["Para que el motor y el control de emisiones funcionen según el fabricante", "Para aumentar la velocidad máxima", "Para borrar los códigos de falla", "No es necesario"], correcta: 0, explicacion: "Se actualiza según lo requiera el fabricante del motor." },
  { id: "q51", tema: "t_mil", ref: ref("ccdet", 13), texto: "Ante pérdida de potencia o luz MIL encendida, CCDET recomienda revisar:", opciones: ["El turbocompresor y la válvula EGR", "Las luces de la cabina", "La presión de las llantas solamente", "El limpiaparabrisas"], correcta: 0, explicacion: "Un turbo o una EGR dañados producen fallas y obstruyen el DPF." },
  // M9 · Baterías
  { id: "q52", tema: "t_baterias", ref: ref("fl", 41), texto: "Antes de revisar las conexiones del alternador, la batería y el arrancador:", opciones: ["Se desconectan las baterías", "Se arranca el motor", "Se mojan los terminales", "No hace falta preparación"], correcta: 0, explicacion: "Es el primer paso del procedimiento 15-01." },
  { id: "q53", tema: "t_baterias", ref: ref("fl", 41), texto: "Par de apriete típico de los cables en los terminales de la batería:", opciones: ["14 a 20 N·m (10 a 15 lbf·ft)", "200 N·m", "1 a 2 N·m", "Lo más fuerte posible"], correcta: 0, explicacion: "Siempre se respeta el par especificado en la batería." },
  { id: "q54", tema: "t_baterias", ref: ref("fl", 41), texto: "Para quitar la corrosión del ensamble retenedor de las baterías:", opciones: ["Cepillo de alambre y solución débil de agua y bicarbonato; enjuagar y secar", "Gasolina", "Lija y aceite", "Agua a alta presión con las baterías conectadas"], correcta: 0, explicacion: "Después se pinta el ensamble si hace falta para impedir la oxidación." }
];
