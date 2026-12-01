# HapticBus Trainer · Entrenamiento adaptativo para técnicos
*Capacita · Practica · Soluciona* (antes "DIAGNOS"; la carpeta conserva el nombre `diagnos`)

Área evaluada: **Mantenimiento preventivo del motor diésel**. Son 9 módulos, 18 competencias y 54 preguntas, todo basado en las guías oficiales incluidas en la carpeta `manuales/`.

## Cómo correrlo

1. Descomprime el ZIP.
2. Abre la carpeta `diagnos` y da doble clic en `index.html` (con Chrome o Edge).

No se instala nada. Los manuales se abren directo desde la carpeta, en la página exacta de cada tema. Solo los videos necesitan internet.

> Si algo no carga: en una terminal, dentro de la carpeta `diagnos`, ejecuta `python -m http.server 8000` y abre http://localhost:8000
>
> **Para el modo VR, el guante y la cámara, lo más confiable es** `python servidor_vr.py` (en lugar de `http.server`): sirve la app en http://localhost:8000 y el visor del celular en https://IP:8443/vr.html.

## Cómo se navega

Arriba hay cuatro pestañas, siempre visibles cuando el técnico ya tiene curso:

| Pestaña | Qué tiene |
|---|---|
| **Mi panel** | Barra de etapas (Diagnóstico → Módulos → Prácticas → Examen final → Reporte), la tarjeta **"Tu siguiente paso"** con un solo botón, los 9 módulos en el orden personalizado y el examen final |
| **Prácticas** | Lo que se evalúa en el taller: el escenario del autobús diésel y la selección de herramientas en 3D |
| **Aprende 3D** | Material sin calificación: el **Autobús 3D por secciones** con sus guías, el **Explorador del motor** y el **Catálogo de herramientas** en 3D |
| **Reporte** | Dictamen, estadísticas y descarga del PDF |

Cada pantalla interna muestra dónde estás (Mi panel / Aprende 3D / Explorador del motor) y se puede volver con un clic. Cada módulo tiene un índice de temas y, si aplica, el botón **"Ver las partes en el motor 3D"**.

## Probar rápido

- **En cualquier examen**, los botones *Novato / Intermedio / Experto* responden lo que falta automáticamente con ese perfil.
- **En "Mi panel"**, abre "Modo prueba (para la demostración)" para completar los módulos pendientes simulando un perfil.
- **"Modo demo: desbloquear"** abre el examen final sin aprobar los 9 módulos.

## Volver durante un examen

Durante cualquier examen puedes salir con **"Volver a las lecciones y videos del módulo"** (o con cualquier pestaña del menú). El avance se guarda: aparece un aviso **"Tienes un examen en pausa"** con el botón **Continuar examen**, y sigues en la misma pregunta.

## Módulo práctico (entregable 3 del reto)

En la pestaña **Prácticas** está la práctica *Servicio preventivo a autobús diésel con luz de advertencia*. Son 10 pasos de taller (recepción, asegurar el vehículo, códigos de falla, filtro de aire, aceite, filtro, nivel, refrigerante, separador de agua y cierre), todos basados en los manuales y con su fuente y página.

- En cada paso se elige una acción y se ven la consecuencia, lo correcto y la fuente.
- Hay **3 pasos críticos de seguridad**. Un error en cualquiera de ellos **detiene la simulación**.
- Se aprueba con **80 % de pasos correctos y cero errores críticos**.
- Cada paso alimenta el Knowledge Tracing del tema correspondiente y aparece en el reporte y en el PDF.
- Si el técnico no tiene aprobada la práctica, el dictamen queda como "con observaciones".
- **Agregar escenarios** (por ejemplo, autobús eléctrico): añade otro objeto a `PRACTICAS` en `js/practica.js`.
- **Conectar el simulador de realidad virtual:** se llama a `registrarPracticaExterna("p1", [{ paso: "s2", correcta: true }, ...])` y los resultados se registran en el técnico activo.

## Control con las dos manos (modo preciso, MediaPipe)

| Pantalla | Mano izquierda | Mano derecha |
|---|---|---|
| **Selección de herramientas** | **Pellizca** una herramienta, **mantén** el pellizco, arrástrala a la zona de trabajo y **suelta** | (opcional) Mueve la herramienta tomada y déjala 1 s en la zona |
| **Explorador del motor** | Apunta y **pellizca** sobre una parte para ver su ficha | **Pellizca y mueve** para girar; **abierta y quieta** desarma, **puño quieto** arma |
| **Autobús 3D** | **Pellizca** una sección para abrir su guía; dentro, pellizca un componente | **Pellizca y mueve** para girar; **abierta y quieta** divide el autobús (o desarma la sección), **puño quieto** arma |

- **Estabilidad (versión actual):**
  - **Girar es "agarrar":** el modelo solo gira mientras la mano derecha hace el pellizco (como el signo OK), y sigue la posición de la mano desde que pellizcaste. Al soltar se queda exactamente donde lo dejaste, así que mover la mano o abrirla ya no lo gira por accidente.
  - **Abierta / puño** solo cuentan con la mano **quieta** y sostenidos unos instantes; el puño cerrado no se confunde con un pellizco.
  - **Filtro One Euro** en las dos manos: quita el temblor cuando la mano está quieta sin agregar retraso al moverla.
  - **Puntero más estable (izquierda):** se toma de los nudillos (no de la punta del dedo, que se mueve al pellizcar), en una zona más pequeña de la imagen (menos movimiento del brazo), con **imán**: lo resaltado no cambia hasta que el puntero se queda sobre otra parte. Al pellizcar se elige lo resaltado.
  - En el recuadro de la cámara se ve qué está haciendo cada mano (por ejemplo, "DER: girando").
  - Ajustes al inicio de la sección de la cámara en `js/inspeccion3d.js`: `GIRO_POR_ANCHO`, `INCLINACION_POR_ALTO`, `ZONA_MUERTA`, `QUIETUD`, `ZONA_PUNTERO`, `CUADROS_IMAN`, `MS_ANTES_PELLIZCO`.
- Si la cámara confunde las manos, el botón **"Intercambiar izquierda / derecha"** lo corrige y la preferencia se guarda.
- Sin internet no hay modo preciso. En ese caso, la herramienta se arrastra con el mouse y el motor se gira con el movimiento de la mano o con el mouse.

## Modelo 3D realista (WebGL)

El explorador usa por defecto el **modelo realista** (`engine.glb`), dibujado con WebGL, que aprovecha la tarjeta de video. El botón **"Ver modelo simplificado / realista"** cambia entre los dos, y la preferencia se guarda. Si el navegador no soporta WebGL, se usa el simplificado automáticamente.

- El original pesaba 201 MB y tenía 6.5 millones de triángulos. Se redujo a unos **248 mil triángulos (5 MB, `js/modelo_motor.js`)**. Los scripts de conversión están en `conversion_modelo/`.
- **Limpieza visual:** la textura original era un mosaico de manchas y sus normales venían invertidas por zonas, por eso al principio se veía "derretido" y manchado. Ahora:
  - la superficie se suaviza con el algoritmo de Taubin;
  - los colores son materiales limpios: pintura, hule y aluminio;
  - la luz usa la normal geométrica de cada triángulo orientada hacia la cámara, con luz principal, luz de relleno y brillo metálico, más una sombra suave en el piso.
- Requiere WebGL con las extensiones `OES_element_index_uint` y `OES_standard_derivatives`, presentes en prácticamente cualquier navegador actual. Si faltan, se usa el modelo simplificado.
- El modelo original es **una sola malla**, sin piezas separadas, por eso el desarmado es **aproximado por 7 zonas**: frente (poleas, banda y bomba de agua), tapa de válvulas y culata, cárter, carcasa del volante, costado derecho (tubería del turbo), costado izquierdo y bloque.
- Sobre el modelo se agregan el filtro de aceite y los tornillos de la unión del turbo, para poder señalarlos como partes.
- La selección (clic o pellizco) lanza un rayo desde el puntero y busca el triángulo más cercano (~10 ms), también con el motor desarmado.
- Código: `js/motor_gl.js` (visor WebGL, selección y etiquetas).

## Autobús 3D por secciones (material de aprendizaje)

En **Aprende 3D → Autobús 3D**. No es examen.

1. **Vista del autobús completo.** Con la **mano derecha abierta** (o el botón *Separar*) el autobús se divide en sus **9 secciones** con sus nombres; con el **puño** se vuelve a armar.
2. **Elegir una sección.** Con la **mano izquierda** apunta y **pellizca** una sección (o tócala con el mouse, o elígela en la lista). Se abre su **guía de mantenimiento** debajo del visor.
3. **Dentro de la sección.** Solo se ve esa sección: la mano abierta la **desarma** y aparecen los **nombres de sus componentes**; al tocar o pellizcar un componente se ve su ficha. El botón *Autobús completo* regresa.

| # | Sección | Modelo |
|---|---|---|
| 1 | Carrocería de autobús de pasajeros (Volvo 9800) | carroceria.glb |
| 2 | Tablero digital, volante y selector I-Shift | tablero.glb |
| 3 | Asientos reclinables de pasajeros | asientos.glb (18 pares en 9 filas) |
| 4 | Chasis de autobús (Volvo B13R) | chasis.glb |
| 5 | Puerta neumática de acceso de pasajeros | puerta.glb |
| 6 | Unidad de aire acondicionado de techo (HVAC) | aire.glb |
| 7 | Eje motriz y suspensión neumática electrónica | suspension.glb |
| 8 | Ruedas, rines y llantas | rueda.glb (6 ruedas: delanteras sencillas, traseras dobles) |
| 9 | Motor diésel trasero | el modelo del motor; abre el Explorador del motor |

- **Guías:** cada paso indica su fuente (manual y página, con enlace al PDF). Los manuales incluidos son de **camión**; los pasos que no vienen en ellos (por ejemplo, I-Shift, puerta neumática del autobús, anclaje de asientos) están marcados como *recomendación general · validar con el manual del fabricante del autobús*.
- **Avance:** botón "Marcar guía como revisada" (cuenta "guías revisadas X de 9") y componentes revisados por sección.
- **Calidad visual:** cada modelo tiene dos versiones: una de **alta calidad** (hasta 90 mil triángulos) para ver una sección y una **ligera** para el autobús completo. Se redujeron con QEM (conserva la forma), con normales suaves, **oclusión ambiental** (sombras en huecos y uniones), rugosidad y metal de la textura PBR del modelo e iluminación física con mapeo de tonos ACES. El motor también tiene ahora oclusión ambiental.
- **Modelos:** los 8 `.glb` venían cada uno como **una sola malla**, por eso los componentes se separan por **zonas** (reglas de posición en `conversion_modelo/convertir_bus.py`), igual que el motor. Se redujeron de 2 millones de triángulos en total (`js/modelos_bus/*.js`, ~17 MB) y se cargan solo al abrir el autobús o la sección.
- **Código:** `js/bus_contenido.js` (secciones, componentes, guías, cómo se arma el autobús y hacia dónde se separa cada sección), `js/bus_gl.js` (visor WebGL con selección por color en la tarjeta de video).
- **Ajustes:** posición y escala de cada pieza en `INSTANCIAS_BUS`; separación en `EXPLOSION_BUS`; separación de los componentes en `comps[].off` / `spr`.
- **Rendimiento:** con tarjeta de video es fluido. En equipos sin aceleración por hardware puede ir lento, sobre todo la vista completa (≈ 250 mil triángulos dibujados en la vista completa).

## Modo VR (visor de celular tipo Cardboard / VR3)

El autobús 3D se puede ver **en un visor de celular de 3DOF** (giroscopio, sin controles 6DOF), y se sigue **controlando con las manos frente a la cámara de la computadora**, como en la versión normal.

**Cómo se usa**
1. En la carpeta `diagnos` da **doble clic en `INICIAR_VR.bat`** (Windows) o `INICIAR_VR.command` (Mac); equivale a ejecutar `python servidor_vr.py`. Se abre una ventana negra: **déjala abierta** (si la cierras, `localhost:8000` deja de abrir). Si Windows pregunta por el firewall, pulsa **Permitir**. Requiere Python instalado (python.org, con "Add python.exe to PATH").
2. En la **computadora** abre `http://localhost:8000` → Aprende 3D → Autobús 3D → activa la **cámara** → botón **Modo VR**. Aparece la liga y un **código QR**.
3. En el **celular** (misma red Wi-Fi) escanea el QR o abre `https://IP-DE-LA-PC:8443/vr.html`. Como el certificado es local, el navegador avisa: *Configuración avanzada → Continuar*. Pulsa **Entrar al visor**, pon el celular en horizontal y en el visor.
4. Listo:
   - **Cabeza:** mira alrededor (giroscopio). El punto blanco del centro es la **mira**.
   - **Mano derecha** (cámara de la PC): pellizca y mueve para **girar** el modelo; abierta lo **separa**; puño lo **arma**; pellizca y **acerca o aleja la mano de la cámara** para hacer zoom.
   - **Mano izquierda:** pellizca para **elegir lo que estás mirando** (abre la sección o la ficha del componente, con voz). Pellizca mirando al vacío para **volver al autobús**.
   - **Guante háptico:** si está conectado a la PC, vibra al elegir.
   - **Sin computadora:** sostén la mirada 2 segundos o toca la pantalla (botón del visor) para elegir; las secciones se separan solas.
   - **Recentrar:** dos dedos sobre la pantalla, o el botón *Recentrar visor* en la PC.

**Qué ve el público:** la pantalla de la computadora **refleja** lo que hace la persona con el visor (sección abierta, componente elegido, lo que está mirando y la guía de mantenimiento), ideal para proyectar durante la presentación. Con el visor conectado, la **voz** suena en el celular.

**Detalles técnicos**
- Imagen estéreo lado a lado (un ojo por mitad, separación de 64 mm, campo de visión de 80°), con la misma calidad de modelos que la versión normal. El motor se ve como la sección 9 con su versión ligera.
- No usa WebXR a propósito: el modo estéreo propio funciona igual en Android y en iPhone con cualquier visor de celular (el soporte de WebXR para visores Cardboard en los navegadores de celular es irregular).
- El celular necesita **HTTPS** para leer el giroscopio; por eso `servidor_vr.py` sirve también en el puerto 8443 con un certificado autofirmado (`vr_cert/`, solo para uso local).
- Comunicación: la PC manda giro, desarmado y eventos (pellizco) cada 50 ms; el visor consulta cada 60 ms y avisa en qué sección está y qué mira. Todo pasa por `servidor_vr.py` dentro de la red local; nada sale a internet.
- Código: `vr.html` + `js/vr.js` (visor), `js/vr_pc.js` (lado PC), `js/bus_gl.js` (`dibujarVR`, `elegirVR`), `js/qr.js` (código QR), `servidor_vr.py`.

## Versión 8: VR + lógica del guante del equipo + control más fácil

- **Arduino:** se usa el programa y la conexión del compañero (`arduino/Guante_VR/Guante_VR.ino`, `js/guante.js`): pulso solo en los **motores 3 y 5** al pellizcar (`PULSO_MOTORES`), **vibración continua** mientras el modelo está muy acercado (zoom > 1.3) o mientras cargas una herramienta, y el guante **deja de vibrar** al cambiar de pantalla, al elegir o al soltar.
- **VR:** todo lo que haces con las manos se ve **al mismo tiempo en la computadora y en el visor** (girar, separar, armar, acercar).
- **Control más fácil (mano derecha):**
  - **Girar:** pellizca y mueve; necesitas mover menos el brazo que antes (`GIRO_POR_ANCHO` 4.6, `INCLINACION_POR_ALTO` 3.2).
  - **Separar / desarmar:** abre la mano. Ya no hace falta tenerla perfectamente quieta: basta con no alejarla más de ~5 % de la imagen de donde la abriste (`QUIETUD`), y responde más rápido (`CUADROS_GESTO` 5, `PASO_DESARME`).
  - **Acercar / alejar:** **pellizca y acerca la mano a la cámara** para acercar, o **aléjala** para alejar (después de un cambio de ~10 % en el tamaño de la mano, `ZONA_MUERTA_ZOOM`). La mano abierta ya **no** hace zoom: subirla o bajarla causaba el "zoom raro" cuando la mano se movía sola. También funcionan la rueda del mouse y los botones.
  - **Pellizco ≠ puño ≠ abierta:** en el pellizco la punta del índice queda estirada hacia el pulgar (`INDICE_PELLIZCO`); en el puño queda metida en la palma junto con los demás dedos (`INDICE_PUNO`); la mano abierta exige los cinco dedos extendidos y el pulgar separado. Durante ~0.45 s antes y después de pellizcar se ignoran abierta y puño (`PAUSA_TRAS_PELLIZCO`), y si un gesto se disparó justo antes de un pellizco se deshace.
  - **Armar:** puño.
- **Abrir y cerrar:** basta con abrir la mano un instante para que el modelo se **separe completo** (y el puño lo **arma completo**), con una animación suave de ~1.3 s que va igual en cualquier computadora (constante 0.38 de la animación en `js/inspeccion3d.js`). Al separar, la cámara casi no se aleja y las piezas se separan menos, para apreciar mejor los componentes. Para dejarlo a medias usa el deslizador.
- **Mano izquierda, más fácil de elegir:**
  - El puntero recorre la **mitad izquierda** de la imagen de la cámara, donde está naturalmente tu mano izquierda (`ZONA_PUNTERO`); la derecha usa la mitad derecha (`ZONA_PUNTERO_DER`).
  - **Imán:** si el puntero queda cerca de una pieza pequeña (una llanta, el chasis), la resalta aunque no esté exactamente encima (`RADIO_MANO`, 34 px).
  - **Las etiquetas también se pueden señalar:** apunta al nombre ("8. Ruedas y llantas", "4. Chasis") y pellizca.
  - Pellizcar elige siempre lo que está resaltado en morado.

## Versión 12: logotipo HapticBus Trainer y autobús con textura

- **Nombre y logotipo del proyecto:** en el encabezado va el logotipo de Volvo y, a su lado, el emblema de HapticBus Trainer (guante + autobús) con el nombre; en la portada, el logotipo completo. También cambia el nombre en el título de la pestaña, el pie, el reporte PDF, el visor VR y el asistente de voz ("Pregúntale a HapticBus"; la palabra clave opcional es "HapticBus" y sigue entendiendo "Diagnos"). Archivos en `img/` (`hapticbus.jpg`, `hapticbus_emblema.png`, `favicon.png`).
- **Carrocería con su textura real:** antes el color de la textura se pasaba a cada vértice y, como la carrocería tiene pocos vértices, el negro de las ventanas se corría sobre la lámina (manchas). Ahora se dibuja con la textura original (ventanas, franjas grises, faros, parrilla, compuertas y luces laterales). Script: `conversion_modelo/convertir_textura.py`; el visor (`js/bus_gl.js`) usa la textura cuando el modelo la trae y, si no, el color por vértice como antes.
- **Asientos dentro de la carrocería:** se acercaron al pasillo (antes se salían por los costados).

## Versión 11: diseño al estilo Volvo Group

La interfaz se adaptó al estilo visual de volvogroup.com y del Volvo Group Design System:
- Paleta: blanco, texto casi negro, azul marino de marca (#003057) y grises neutros.
- Tipografía **Noto Sans** (es el respaldo oficial de Volvo Novum, que es exclusiva de Volvo). Se carga de Google Fonts; sin internet usa la fuente del sistema.
- Encabezado en dos niveles (franja marino + barra blanca con navegación subrayada), portada con titular grande y "Datos sobre DIAGNOS" en números grandes, tarjetas planas con esquinas casi rectas y pie de página oscuro.
- Encabezado como el de volvogroup.com: fondo blanco, enlaces pequeños grises arriba a la derecha, logotipo de Volvo (`img/volvo.png`, proporcionado por el equipo) junto a "DIAGNOS" y el menú a su lado; el elemento activo lleva un bloque gris claro.
- Portada con mosaicos de imagen y texto blanco (imágenes tomadas de los propios modelos 3D de la app en `img/`) y un mosaico gris azulado de "Novedad".
- El pie indica que es un proyecto académico para el reto y no un sitio oficial de Volvo Group. Confirmen con Volvo que pueden usar su logotipo en la presentación.
- Todo el tema está al final de `css/estilos.css` (sección *TEMA "VOLVO GROUP"*): se puede ajustar o quitar sin tocar lo demás.

## Versión 10: pregúntale a DIAGNOS (manos libres, solo con la voz)

En el autobús 3D, en cualquier sección y en el motor, el técnico puede **preguntar en voz alta** y DIAGNOS contesta con voz y **muestra la pieza** en el modelo (abre su sección, la selecciona y desarma si hace falta).

1. Abre el autobús 3D y presiona **Activar preguntas por voz** (o la tecla **M**). El navegador pide permiso del micrófono.
2. Pregunta normalmente, sin tocar nada:
   - *¿Para qué sirve el diferencial?* · *¿Qué es esto?* (la pieza seleccionada)
   - *¿Cómo se revisan las llantas?* · *¿Cuál es el torque de los birlos?* · *¿Cada cuándo se revisa el aceite del motor?*
   - *¿Qué herramientas necesito?* · *¿Qué cuidados de seguridad hay?* · *¿Qué componentes tiene?*
   - *¿Por qué suena un siseo en la puerta?* · *¿Con qué presión dejan de funcionar los interruptores neumáticos?*
   - Comandos: *Desarma* · *Arma* · *Muéstrame el turbo* · *Abre la puerta neumática* · *Gira a la derecha* · *Acércalo* · *Regresa al autobús* · *Silencio* · *Repite*
3. Las últimas preguntas y respuestas se ven en el panel, con la **fuente** (manual y página) cuando la hay.

Cómo funciona:
- **Oído:** reconocimiento de voz en vivo de **Deepgram** (`wss://api.deepgram.com/v1/listen`, modelo nova-2 en español), con la misma llave de `js/config.js`. Si la llave no tiene permiso de reconocimiento de voz o no hay conexión con Deepgram, usa el reconocimiento de voz del navegador (Chrome / Edge, requiere internet). El panel indica cuál se está usando.
- **Respuestas:** salen **solo del contenido de la app** (fichas de cada pieza, guías de mantenimiento con sus páginas de los manuales, seguridad y herramientas de cada sección). No hay una IA que invente: si algo no está en las guías, lo dice. Primero busca el dato exacto que se preguntó (por ejemplo "siseo" → cilindro de la puerta) y si no, describe la pieza.
- **No se responde a sí mismo:** no escucha mientras habla, e ignora lo que oiga igual a su última respuesta (eco de las bocinas). Mientras habla, "silencio" o "alto" lo callan.
- **Lugares con ruido (stand):** activa *Solo responder si digo "Diagnos"*: entonces se pregunta "Diagnos, ¿qué es el chasis?" (o se dice "Diagnos", contesta "Te escucho" y la siguiente frase cuenta). Sin esa opción, las frases que no tienen que ver con el autobús se ignoran.
- **Con el visor VR conectado**, la respuesta se escucha en el celular.
- El micrófono se apaga al salir del explorador. El audio no se guarda.
- Para agregar nombres como los dicen en el taller, edita `ALIAS_SECCION`, `ALIAS_COMP` y `ALIAS_MOTOR` al inicio de `js/asistente.js`.
- Usa la página desde `INICIAR_VR` / `servidor_vr.py` (http://localhost:8000): el micrófono del navegador requiere una dirección segura o localhost.

## Guante háptico (Arduino · proyecto Guante VR)

Integra el guante del equipo: Arduino con **2 sensores ultrasónicos HC-SR04** y **5 motores de vibración**, conectado por USB con **Web Serial**.

- **Conectar:** botón **"Conectar guante"** del encabezado (o en Prácticas → Guante háptico) y elige el puerto. La conexión sigue activa en todas las pantallas. Requiere Chrome o Edge en computadora; cierra el Monitor Serial del IDE. Si el navegador no deja usar el puerto con el archivo abierto con doble clic, usa el servidor local (`python -m http.server 8000` y abre `http://localhost:8000`).
- **Prácticas → Guante háptico** (las dos modalidades originales):
  - **Selecciona figura:** eliges izquierda o derecha y pasas la mano frente al sensor (< 15 cm). Muestra CORRECTO / INCORRECTO y cuenta los aciertos. Hay botones para simularlo sin guante.
  - **Vibración libre:** VIBRAR / NO VIBRAR enciende o apaga los cinco motores.
- **Dentro de DIAGNOS** (programa nuevo del Arduino):
  - El guante **vibra** al elegir una parte o componente, al abrir una sección del autobús, al agarrar con la mano derecha para girar, al tomar una herramienta, y con patrones distintos para **acierto** (vibración larga) y **error** (tres cortas) en la práctica de herramientas y en el escenario del autobús.
  - Los **sensores sirven de botones** en los exploradores 3D: mano frente al sensor **izquierdo = armar**, **derecho = desarmar**.
- **Programa del Arduino:** `arduino/Guante_VR/Guante_VR.ino`. Es el del compañero con comandos nuevos y **compatible con el original** (`JUEGO`, `LIBRE_ON`, `LIBRE_OFF` funcionan igual). Nuevos: `HAPTICO` (motores solo con pulsos y sensores como botones), `PULSO,ms,intensidad` y `PING`. Si el Arduino tiene el programa original, las dos modalidades funcionan, pero no los pulsos ni los botones: la app lo avisa ("carga el .ino nuevo").
- **Conexiones:** sensor izquierdo TRIG D13 / ECHO D12; sensor derecho TRIG D11 / ECHO D8; motores D3, D5, D6, D9, D10 (PWM). Serial a 9600 baudios.
- ⚠ **No conectes los motores directo a los pines:** cada motor necesita su etapa de potencia (MOSFET lógico o transistor), resistencia de compuerta y diodo de protección, con fuente propia y GND común con el Arduino.
- **Código:** `js/guante.js` (conexión serial, comandos y patrones de vibración), `js/guante_vista.js` (pantalla del guante).

## Voz: narración de cada parte (Deepgram)

En los exploradores 3D (autobús, secciones y motor), al **elegir un componente** (clic, lista o pellizco) la app lo **lee en voz alta**: qué es, qué hace y, si la guía lo menciona, qué se revisa en el mantenimiento. Al abrir una sección narra su resumen. El texto sale de las fichas y guías de la app (basadas en los manuales), no de una IA que invente.

- **Proveedor:** Deepgram Aura-2, voz en español de México (Javier por defecto; también Estrella, Luciano u Olivia en el selector "Voz").
- **Cómo se conecta:** por WebSocket (`wss://api.deepgram.com/v1/speak`), porque la API REST de Deepgram no acepta llamadas desde el navegador. El audio empieza a sonar mientras llega.
- **La llave** está en `js/config.js` (`CONFIG_VOZ.apiKey`). También se puede cambiar desde la app con el botón **Cambiar llave** (se guarda solo en ese navegador).
- **Sin internet o si la llave falla:** se usa automáticamente la voz del propio navegador, para que la demostración no se caiga.
- **Práctica de selección de herramientas:** la voz **lee cada tarea** al presentarla y, al dejar la herramienta en la zona de trabajo, dice **"¡Correcto!"** o **"Incorrecto"** (con la herramienta correcta y la explicación del manual). Al final dice cuántas acertaste. En el modo prueba (simulación) no habla.
- Controles: casilla para activar o desactivar la voz, **Detener** y **Escuchar** (repite la ficha). En las herramientas, **Escuchar tarea / Escuchar resultado**.
- ⚠ **Seguridad:** la llave queda visible para cualquiera que abra los archivos de la página. Úsala solo para la demostración, con permisos limitados, y **revócala o cámbiala al terminar** (en el panel de Deepgram). No subas `js/config.js` con la llave a un repositorio público.

## Explorador del motor (material de aprendizaje)

En **Aprende 3D → Explorador del motor**. No es examen y no cuenta para la calificación ni el dictamen.

- **Armar y desarmar:** deslizador, botones **Armar / Desarmar** (con animación) o la mano derecha (abierta desarma, puño arma). Cada parte se separa en su dirección.
- **Nombres:** casilla "Mostrar nombres de las partes" (activada por defecto).
- **Ficha de cada parte:** al tocarla en el modelo, en la lista o con un pellizco, se muestra qué es, para qué sirve, la fuente del manual y los botones a los **módulos donde se estudia**.
- **Avance:** contador "revisadas X de N"; las partes ya vistas se marcan en verde.
- Las fichas están en `PARTES_INFO` (`js/inspeccion3d.js`). Para agregar una parte: su geometría en `construirMotor()`, su nombre en `COMPONENTES_3D` y su ficha en `PARTES_INFO`.
- **Estabilidad de la mano** (inicio de la sección de la cámara en `js/inspeccion3d.js`): `GANANCIA_GIRO`, `GANANCIA_INCLINACION`, `ZONA_MUERTA`, `SUAVIZADO`, `GIRO_MAX_CUADRO`. El desarmado con la mano es gradual: el gesto se sostiene `CUADROS_GESTO` cuadros y avanza `ZOOM_PASO` por cuadro.
- El modo preciso descarga MediaPipe desde jsDelivr al activar la cámara. La imagen no se guarda ni se envía.

## Selección de herramientas (herramientas en 3D)

En la pestaña **Prácticas** está **Elige la herramienta correcta**. Por sesión salen 5 tareas al azar, de 10 basadas en los manuales, y cada una muestra 6 herramientas **modeladas en 3D que giran**. Se toma la herramienta (pellizco con la izquierda o arrastrando con el mouse), se lleva a la **zona de trabajo** y se deja ahí 1 segundo. El sistema indica si es **correcta o incorrecta**, con la explicación y la fuente. Se aprueba con 80 %, y el resultado va al Knowledge Tracing, al reporte y al dictamen.

- Las 16 herramientas se construyen con primitivas 3D (cajas, cilindros, anillos y tubos curvos) en `js/herr3d.js` y se dibujan sin librerías. Para agregar una herramienta: su entrada en `HERRAMIENTAS` (`js/herramientas.js`) y su función de modelo en `MODELOS_HERR`.
- **Catálogo de herramientas** (Aprende 3D): las 16 herramientas en 3D con la tarea donde se usa cada una y su fuente.

## Fuentes del contenido (carpeta manuales/)

| Archivo | Documento |
|---|---|
| `Volvo_VN_VHD_Grupo17_Mantenimiento_Preventivo.pdf` | Manual de Servicio Volvo VN/VHD, Grupo 17, Servicio Básico (PV776-TSP188821) |
| `Freightliner_108SD_114SD_Manual_de_Mantenimiento.pdf` | Manual de mantenimiento 108SD y 114SD (STI-496-7.es) |
| `CCDET_Mantenimiento_Preventivo_Camiones_Pesados.pdf` | CCDET, Mantenimiento Preventivo para Camiones Pesados |
| `Estandar_Competencia_Ingeniero_Experto_Diesel.docx` | Estándar de competencia: perfil de Ingeniero Experto en mantenimiento diésel |

- Cada lección y cada pregunta indica su manual y su página. La página corresponde a la página del PDF, no a la numeración impresa.
- Los videos son los enlaces oficiales de CCDET que aparecen en su guía.
- El reporte incluye la **alineación con las 6 áreas del estándar de competencia**. Las áreas 4 (gestión financiera y CPK) y 6 (liderazgo) no se cubren con esta evaluación.

## Módulos

1. Seguridad en el mantenimiento preventivo
2. Herramientas y equipo de diagnóstico
3. Programa e intervalos de mantenimiento
4. Aceite del motor
5. Sistema de enfriamiento
6. Sistema de combustible
7. Admisión de aire y bandas
8. Postratamiento: DEF, SCR y DPF
9. Electrónica del motor y sistema de carga

## Algoritmo (js/motor.js)

**Bayesian Knowledge Tracing** por competencia, con valor inicial de 0.25. La seguridad declarada ajusta la evidencia, y el tema donde el técnico falla estando seguro (exceso de confianza) sube de prioridad. El orden y el nivel del curso (Intensivo, Estándar o Repaso rápido) se recalculan después de cada examen.

- Tamaño de los exámenes: `CONFIG`
- Umbrales: `UMBRAL`

## Estructura

```
index.html
css/estilos.css
js/contenido.js     Módulos, lecciones, preguntas y referencias  ← aquí se agrega contenido
js/motor.js         BKT, curso personalizado, dictamen, perfiles de prueba
js/practica.js      Módulo práctico (escenarios paso a paso)
js/inspeccion3d.js  Explorador del motor 3D (armar/desarmar, fichas), gestos de la mano
js/motor_gl.js      Visor WebGL del modelo realista
js/bus_contenido.js Autobús: 9 secciones, componentes, guías de mantenimiento y armado
js/bus_gl.js        Visor WebGL del autobús (vista completa y por sección)
js/config.js        Llave y voz de Deepgram para la narración
vr.html             Visor VR para el celular (estéreo, giroscopio)
js/vr.js            Lógica del visor VR
js/vr_pc.js         Modo VR del lado de la computadora (manos -> visor, espejo)
js/qr.js            Código QR de la liga del visor
servidor_vr.py      Servidor local (HTTP 8000 + HTTPS 8443) para PC y visor
js/guante.js        Guante háptico: conexión con Arduino (Web Serial) y vibraciones
js/guante_vista.js  Pantalla del guante (Selecciona figura, Vibración libre)
arduino/Guante_VR/  Programa del Arduino (compatible con el original)
js/voz.js           Narración en voz alta (Deepgram por WebSocket, con respaldo de la voz del navegador)
js/asistente.js     Preguntas por voz manos libres: reconocimiento (Deepgram / navegador), respuestas desde las guías y comandos
js/modelos_bus/     Modelos del autobús convertidos (se cargan bajo demanda)
js/modelo_motor.js  Modelo realista convertido (engine.glb)
js/herr3d.js        Modelos 3D de las herramientas y su animación
js/herramientas.js  Selección de herramientas (pellizco / arrastre) y catálogo
js/app.js           Interfaz (incluye pausa y reanudación de exámenes)
js/reporte-pdf.js   Análisis y PDF
lib/pdf-lib.min.js  Librería PDF (licencia MIT)
manuales/           Guías oficiales
```

⚠ Las preguntas se redactaron a partir de los manuales. Antes de usarlas para certificar, hay que validarlas con un especialista. El manual de Volvo corresponde a VN/VHD (2003): para autobuses, conviene sumar el manual del modelo específico.
