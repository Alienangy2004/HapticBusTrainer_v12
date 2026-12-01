# HapticBus Trainer · Entrenamiento adaptativo para técnicos
*Capacita · Practica · Soluciona*

Plataforma integral de capacitación técnica e inspección mecánica en 3D, Realidad Virtual (VR), control gestual con dos manos, asistente por voz y retroalimentación háptica mediante Arduino, enfocada en el **mantenimiento preventivo del autobús y motor diésel** (Volvo y Freightliner).

---

## Tabla de contenidos

- [1. Alcance académico y evaluación](#1-alcance-académico-y-evaluación)
- [2. Instalación y arranque rápido](#2-instalación-y-arranque-rápido)
- [3. Navegación y modos de demostración](#3-navegación-y-modos-de-demostración)
- [4. Módulo práctico de taller](#4-módulo-práctico-de-taller)
- [5. Explorador del motor y Autobús 3D (WebGL)](#5-explorador-del-motor-y-autobús-3d-webgl)
- [6. Control gestual con dos manos (MediaPipe)](#6-control-gestual-con-dos-manos-mediapipe)
- [7. Modo VR para visor de celular (3DOF)](#7-modo-vr-para-visor-de-celular-3dof)
- [8. Guante háptico (Arduino + Web Serial)](#8-guante-háptico-arduino--web-serial)
- [9. Asistente manos libres y narración por voz (Deepgram)](#9-asistente-manos-libres-y-narración-por-voz-deepgram)
- [10. Selección de herramientas en 3D](#10-selección-de-herramientas-en-3d)
- [11. Algoritmo adaptativo (Bayesian Knowledge Tracing)](#11-algoritmo-adaptativo-bayesian-knowledge-tracing)
- [12. Fuentes documentales y módulos del curso](#12-fuentes-documentales-y-módulos-del-curso)
- [13. Estructura del repositorio](#13-estructura-del-repositorio)
- [14. Historial de versiones](#14-historial-de-versiones)

---

## 1. Alcance académico y evaluación

- **Área evaluada:** Mantenimiento preventivo del motor diésel y sistemas de autobús.
- **Estructura curricular:** 9 módulos, 18 competencias y 54 preguntas basadas en los manuales oficiales incluidos en `manuales/`.
- **Identidad visual:** Diseñada bajo los lineamientos visuales de Volvo Group (paleta institucional `#003057`, tipografía *Noto Sans* con respaldo del sistema, encabezado en dos niveles y tarjetas planas en la sección *TEMA "VOLVO GROUP"* al final de `css/estilos.css`).

> **Nota sobre uso de marca y certificación:** Este es un proyecto académico desarrollado para reto técnico y no constituye un portal oficial de Volvo Group. Las preguntas y guías fueron redactadas a partir de los manuales incluidos; antes de emplearlas con fines de certificación oficial, deben ser validadas por un especialista y complementadas con el manual específico del modelo de autobús.

---

## 2. Instalación y arranque rápido

### Requisitos previos
- **Navegador:** Google Chrome o Microsoft Edge actualizado (necesarios para WebGL, micrófono y *Web Serial API* del guante).
- **Python 3.x** (librería estándar; no requiere paquetes externos para levantar el servidor local). En Windows, asegúrate de marcar *"Add python.exe to PATH"* durante la instalación.

### Ejecución estándar y con soporte VR / Guante / Voz

1. Descomprime el repositorio en una carpeta local (por ejemplo `HapticBusTrainer_v12`).
2. Para **uso completo** (VR en celular, guante háptico por USB y micrófono/voz), ejecuta el servidor local incluido:
   - **Windows:** doble clic en `INICIAR_VR.bat` (si Windows Defender solicita permisos de firewall en red privada, pulsa **Permitir**).
   - **macOS:** doble clic en `INICIAR_VR.command`.
   - **Terminal (cualquier sistema):**
     ```bash
     python servidor_vr.py
     ```
3. Abre en Chrome o Edge:
   - **Computadora:** `http://localhost:8000`
   - **Visor VR en celular:** `https://<IP-DE-TU-PC>:8443/vr.html`

> **Mantén abierta la ventana de consola** mientras uses la aplicación; si se cierra, el servidor se detiene. Si solo deseas revisar el contenido teórico sin VR, micrófono ni guante, puedes abrir `index.html` directamente o usar `python -m http.server 8000`. Los manuales PDF se abren localmente en la página exacta de cada tema; únicamente los videos de referencia y el reconocimiento gestual en la nube requieren conexión a internet.

### Configuración de voz (`js/config.js`)
Para habilitar la narración neuronal y el reconocimiento de voz con Deepgram, verifica que `js/config.js` contenga tu llave de API:

```javascript
const CONFIG_VOZ = {
  apiKey: "TU_API_KEY_DE_DEEPGRAM",
  voz: "aura-2-javier-es" // Opciones: aura-2-javier-es, aura-2-estrella-es, aura-2-luciano-es, aura-2-olivia-es
};
```
*(También puedes actualizarla en caliente desde la interfaz con el botón **Cambiar llave**, el cual la guarda en el `localStorage` del navegador).*

---

## 3. Navegación y modos de demostración

Una vez iniciado el curso, la barra superior ofrece cuatro pestañas permanentes:

| Pestaña | Contenido y función |
| :--- | :--- |
| **Mi panel** | Barra de progreso (*Diagnóstico → Módulos → Prácticas → Examen final → Reporte*), tarjeta **"Tu siguiente paso"**, los 9 módulos ordenados dinámicamente y el examen final. |
| **Prácticas** | Evaluaciones aplicadas de taller: el escenario interactivo del autobús diésel, la selección de herramientas en 3D y la prueba/calibración del guante háptico. |
| **Aprende 3D** | Material de exploración libre sin calificación: **Autobús 3D por secciones**, **Explorador del motor** y **Catálogo de herramientas 3D**. |
| **Reporte** | Dictamen técnico, estadísticas por competencia, alineación con el estándar de competencia y descarga del certificado/reporte en PDF (`js/reporte-pdf.js`). |

### Pausa de exámenes y atajos para demostración
- **Guardado automático de exámenes:** Durante cualquier evaluación puedes salir hacia las lecciones o cambiar de pestaña; el avance se conserva y muestra el aviso **"Tienes un examen en pausa"** con el botón **Continuar examen** en la misma pregunta.
- **Perfiles rápidos en examen:** Los botones *Novato / Intermedio / Experto* contestan automáticamente las preguntas restantes simulando ese nivel técnico.
- **Modo prueba en Mi panel:** Permite completar módulos pendientes con un perfil simulado y desbloquear el examen final sin cursar los 9 módulos completos (*"Modo demo: desbloquear"*).

---

## 4. Módulo práctico de taller

Ubicado en **Prácticas → Servicio preventivo a autobús diésel con luz de advertencia** (`js/practica.js`).

- Consta de **10 pasos secuenciales de taller**: recepción, aseguramiento del vehículo, lectura de códigos de falla, filtro de aire, drenado de aceite, cambio de filtro, nivel de aceite, refrigerante, separador de agua y cierre.
- Cada decisión muestra su consecuencia técnica, el procedimiento correcto y la cita exacta al manual.
- **Reglas de aprobación:** Se aprueba con **$\ge 80\%$ de pasos correctos y cero errores críticos**. Existen **3 pasos críticos de seguridad**; fallar cualquiera de ellos detiene inmediatamente la simulación.
- **Integración con el perfil:** Cada paso actualiza el *Knowledge Tracing* de su competencia y se refleja en el dictamen final (si no se aprueba, el dictamen queda *"con observaciones"*).
- **Extensibilidad y API externa:**
  - Para añadir nuevos escenarios (por ejemplo, autobús eléctrico), agrega un objeto al arreglo `PRACTICAS` en `js/practica.js`.
  - Para registrar resultados desde un simulador externo, invoca:
    ```javascript
    registrarPracticaExterna("p1", [{ paso: "s2", correcta: true }]);
    ```

---

## 5. Explorador del motor y Autobús 3D (WebGL)

Ambos visores operan sobre WebGL nativo con mapeo de tonos ACES, iluminación física y oclusión ambiental (*Ambient Occlusion*) precalculada mediante los scripts de `conversion_modelo/`.

### Explorador del motor (`js/motor_gl.js` + `js/modelo_motor.js`)
- **Optimización de malla:** El modelo original de `engine.glb` (201 MB y 6.5 millones de triángulos) fue reducido a **~248,000 triángulos (5 MB)** con suavizado de Taubin para eliminar artefactos de normales invertidas y texturas manchadas. Incluye modo de respaldo simplificado si el equipo carece de las extensiones `OES_element_index_uint` y `OES_standard_derivatives`.
- **Despiece por 7 zonas:** Frente (poleas, banda y bomba de agua), tapa de válvulas y culata, cárter, carcasa del volante, costado derecho (tubería del turbo), costado izquierdo y bloque, además de elementos agregados como el filtro de aceite y los tornillos de unión del turbo.
- **Selección y fichas:** Lanza un rayo desde el puntero (~10 ms) para identificar el triángulo más cercano incluso con el motor desarmado. Para agregar piezas nuevas, edita `construirMotor()`, `COMPONENTES_3D` y `PARTES_INFO` en `js/inspeccion3d.js`.

### Autobús 3D por secciones (`js/bus_gl.js` + `js/bus_contenido.js`)
Divide el vehículo en **9 subsistemas independientes**, cada uno con su versión ligera para vista completa (`*_lod.js`) y versión de alta calidad (hasta 90,000 triángulos) al inspeccionar la sección individualmente:

| # | Sección | Archivo fuente | Detalle técnico |
| :---: | :--- | :--- | :--- |
| 1 | Carrocería de pasajeros (Volvo 9800) | `carroceria.js` / `_lod.js` | Renderizada con su textura real UV (`convertir_textura.py`) para preservar ventanas, faros, parrilla y franjas sin sangrado de vértices. |
| 2 | Tablero digital, volante y selector I-Shift | `tablero.js` / `_lod.js` | Instrumentación y controles de cabina. |
| 3 | Asientos reclinables de pasajeros | `asientos.js` / `_lod.js` | 18 pares distribuidos en 9 filas alineadas al pasillo. |
| 4 | Chasis de autobús (Volvo B13R) | `chasis.js` / `_lod.js` | Estructura portante y largueros. |
| 5 | Puerta neumática de acceso | `puerta.js` / `_lod.js` | Mecanismo de apertura y cilindro neumático. |
| 6 | Unidad de aire acondicionado (HVAC) | `aire.js` / `_lod.js` | Módulo de climatización en techo. |
| 7 | Eje motriz y suspensión neumática | `suspension.js` / `_lod.js` | Bolsas de aire, amortiguadores y diferencial. |
| 8 | Ruedas, rines y llantas | `rueda.js` / `_lod.js` | 6 ruedas (delanteras sencillas, traseras dobles). |
| 9 | Motor diésel trasero | `modelo_motor.js` / `motor_lod.js` | Enlaza directamente con el Explorador del motor. |

- Los parámetros de armado y explosión se configuran en `INSTANCIAS_BUS`, `EXPLOSION_BUS` y `comps[].off` / `spr` dentro de `js/bus_contenido.js`.

---

## 6. Control gestual con dos manos (MediaPipe)

El seguimiento óptico funciona mediante MediaPipe descargado desde jsDelivr al activar la cámara (el video se procesa localmente en memoria y nunca se almacena ni envía). Si no hay conexión a internet, la aplicación opera normalmente con mouse.

| Pantalla | Mano izquierda (Selección) | Mano derecha (Manipulación) |
| :--- | :--- | :--- |
| **Selección de herramientas** | **Pellizca** una herramienta, mantén el pellizco, arrástrala a la zona de trabajo y **suelta**. | *(Opcional)* Mueve la herramienta tomada y déjala 1 s en la zona. |
| **Explorador del motor** | Apunta con el cursor y **pellizca** sobre una pieza o etiqueta para abrir su ficha. | **Pellizca y mueve** para rotar; **pellizca y acerca/aleja** la mano para zoom; **mano abierta** desarma; **puño** arma. |
| **Autobús 3D** | **Pellizca** una sección (o su etiqueta) para abrir su guía; dentro, pellizca un componente. | **Pellizca y mueve** para rotar; **pellizca y acerca/aleja** para zoom; **mano abierta** separa; **puño** arma. |

### Mecanismos de estabilidad y calibración (`js/inspeccion3d.js`)
- **Filtro One Euro:** Elimina el temblor natural de la mano en reposo sin introducir latencia al moverla rápido.
- **Puntero anclado a nudillos e imán:** El cursor izquierdo se calcula desde los nudillos (evitando el desplazamiento al cerrar el índice y pulgar) sobre la mitad izquierda de la cámara (`ZONA_PUNTERO`), aplicando un radio magnético (`RADIO_MANO`, 34 px) y retención de cuadros (`CUADROS_IMAN`) para facilitar el apuntado a piezas pequeñas.
- **Separación estricta de gestos:** Distingue entre pellizco (`INDICE_PELLIZCO`), puño cerrado (`INDICE_PUNO`) y mano abierta (5 dedos extendidos), bloqueando detecciones cruzadas durante ~0.45 s alrededor de cada pellizco (`PAUSA_TRAS_PELLIZCO`).
- **Inversión de cámara:** Si la webcam entrega imagen espejo invertida, el botón **"Intercambiar izquierda / derecha"** corrige la asignación y guarda la preferencia.

---

## 7. Modo VR para visor de celular (3DOF)

Permite visualizar el Autobús 3D en cualquier visor económico de celular (tipo Cardboard / VR3) con seguimiento de cabeza por giroscopio, mientras el usuario o instructor controla el modelo frente a la cámara de la computadora y el público observa en pantalla espejo.

1. Inicia `servidor_vr.py` (`INICIAR_VR.bat` o `INICIAR_VR.command`).
2. En la PC, abre `http://localhost:8000` → **Aprende 3D → Autobús 3D** → activa la **cámara** → pulsa **Modo VR**.
3. En el celular (conectado a la misma red Wi-Fi), escanea el **código QR** generado por `js/qr.js` o entra a `https://<IP-DE-LA-PC>:8443/vr.html`.
4. Acepta la advertencia del certificado autofirmado local (*Configuración avanzada → Continuar*), pulsa **Entrar al visor** y coloca el teléfono en horizontal.

### Arquitectura técnica del modo VR
- **Estereoscopía nativa sin WebXR:** `vr.html` y `js/vr.js` renderizan dos vistas lado a lado (separación interpupilar de 64 mm, FOV de $80^\circ$), garantizando compatibilidad uniforme tanto en iOS (Safari) como en Android (Chrome) sin depender del soporte irregular de WebXR en navegadores móviles.
- **HTTPS local (`vr_cert/`):** Los navegadores móviles bloquean la lectura del giroscopio en contextos HTTP no seguros; por ello `servidor_vr.py` levanta simultáneamente HTTP en el puerto `8000` y HTTPS en el puerto `8443` usando `vr_cert/certificado.pem` y `vr_cert/llave.pem`.
- **Sincronización en red local:** `js/vr_pc.js` envía estado de rotación, explosión y eventos cada 50 ms al servidor local, mientras el visor consulta cada 60 ms y devuelve hacia dónde apunta la mira central (permite seleccionar mirando 2 segundos si no hay PC). El audio de voz se redirige al celular cuando el visor está enlazado.

---

## 8. Guante háptico (Arduino + Web Serial)

Integra el guante físico desarrollado por el equipo mediante comunicación serial USB a **9600 baudios** (`arduino/Guante_VR/Guante_VR.ino` y `js/guante.js`).

### Hardware y conexión de pines
- **Sensores ultrasónicos HC-SR04:**
  - Sensor izquierdo (armar modelo): `TRIG -> D13`, `ECHO -> D12`
  - Sensor derecho (desarmar modelo): `TRIG -> D11`, `ECHO -> D8`
- **Actuadores de vibración (5 canales PWM):** Pines `D3`, `D5`, `D6`, `D9` y `D10`.

> **Advertencia eléctrica:** **Nunca conectes los motores de vibración directamente a los pines del Arduino.** Cada motor debe alimentarse desde una fuente externa de 5 V con GND común al microcontrolador, conmutado mediante un MOSFET canal N de nivel lógico (o transistor NPN), resistencia de compuerta/base y un diodo *flyback* (`1N4007`) en paralelo al motor.

### Protocolo y modos de operación
1. Carga `arduino/Guante_VR/Guante_VR.ino` en la placa y cierra el Monitor Serial del IDE de Arduino.
2. En la aplicación web, pulsa **"Conectar guante"** en el encabezado y selecciona el puerto COM/tty correspondiente.
3. **Eventos hápticos automáticos (`HAPTICO`):**
   - **Pulso de contacto:** activa los motores `D3` y `D5` al pellizcar o elegir una pieza.
   - **Vibración continua:** se activa cuando el zoom supera $1.3\times$ o mientras se sostiene una herramienta en 3D, deteniéndose al soltar o cambiar de pantalla.
   - **Patrones de evaluación:** vibración larga en acierto y tres pulsos cortos en error durante las prácticas.
4. **Compatibilidad retroactiva:** El firmware soporta tanto los comandos originales de calibración (`JUEGO`, `LIBRE_ON`, `LIBRE_OFF` disponibles en *Prácticas → Guante háptico*) como los comandos extendidos (`HAPTICO`, `PULSO,ms,intensidad`, `PING`).

---

## 9. Asistente manos libres y narración por voz (Deepgram)

- **Narración automática (`js/voz.js`):** Al seleccionar cualquier componente en el autobús, el motor o las herramientas, la aplicación sintetiza su descripción y puntos de revisión mediante **Deepgram Aura-2** vía WebSocket (`wss://api.deepgram.com/v1/speak`). Si no hay internet o la llave falla, conmuta automáticamente a la síntesis de voz nativa del navegador (*Web Speech API*).
- **Asistente conversacional (`js/asistente.js`):** Activable con el botón **Activar preguntas por voz** o la tecla **`M`** dentro de los exploradores 3D.
  - **Reconocimiento en vivo:** Emplea Deepgram `nova-2` en español (`wss://api.deepgram.com/v1/listen`) con respaldo al reconocimiento del navegador.
  - **Respuestas estrictamente documentales:** No utiliza modelos generativos abiertos; responde exclusivamente extrayendo datos de las fichas técnicas, guías de mantenimiento, seguridad y herramientas cargadas en la aplicación, citando manual y página.
  - **Control de escena por voz:** Ejecuta comandos como *"Desarma"*, *"Arma"*, *"Muéstrame el turbo"*, *"Abre la puerta neumática"*, *"Gira a la derecha"*, *"Acércalo"*, *"Regresa al autobús"*, *"Silencio"* o *"Repite"*.
  - **Filtro anti-eco y modo stand:** Pausa la escucha mientras reproduce audio para evitar retroalimentación por bocinas y ofrece el modo de palabra clave (*"HapticBus..."* o *"Diagnos..."*) para entornos ruidosos. Los sinónimos de taller se personalizan en `ALIAS_SECCION`, `ALIAS_COMP` y `ALIAS_MOTOR` al inicio de `js/asistente.js`.

> **Seguridad de credenciales:** Al ejecutarse íntegramente en el navegador, la llave configurada en `js/config.js` es visible en el código cliente. Utiliza una llave con permisos restringidos para demostraciones y **revócala al finalizar**; nunca subas llaves activas a repositorios públicos.

---

## 10. Selección de herramientas en 3D

- **Práctica evaluada (`js/herramientas.js`):** Presenta 5 tareas aleatorias (de un banco de 10 basadas en los manuales) mostrando 6 herramientas 3D giratorias por tarea. El técnico debe tomar la herramienta adecuada mediante pellizco izquierdo o arrastre con mouse y mantenerla 1 segundo en la zona de trabajo. Aprobación con $\ge 80\%$.
- **Catálogo 3D (`js/herr3d.js`):** Contiene 16 herramientas construidas proceduralmente mediante primitivas geométricas (cilindros, cajas, anillos y tubos curvos) sin librerías externas, vinculadas a su caso de uso y referencia documental.

---

## 11. Algoritmo adaptativo (Bayesian Knowledge Tracing)

Implementado en `js/motor.js`, calcula la probabilidad de dominio $P(L)$ por cada una de las 18 competencias (partiendo de un conocimiento previo inicial $P(L_0) = 0.25$).

- Incorpora el **nivel de seguridad declarada** por el técnico al responder: fallar una pregunta declarando alta seguridad penaliza y eleva la prioridad de esa competencia por exceso de confianza.
- Recalcula dinámicamente después de cada evaluación tanto el **orden de estudio** de los 9 módulos como el **nivel del curso asignado** (*Intensivo*, *Estándar* o *Repaso rápido*) según los umbrales definidos en `CONFIG` y `UMBRAL`.

---

## 12. Fuentes documentales y módulos del curso

Todos los documentos de referencia se encuentran en `manuales/` (las citas indican el número de página real del archivo PDF):

| Archivo en `manuales/` | Documento técnico |
| :--- | :--- |
| `Volvo_VN_VHD_Grupo17_Mantenimiento_Preventivo.pdf` | Manual de Servicio Volvo VN/VHD, Grupo 17, Servicio Básico (`PV776-TSP188821`) |
| `Freightliner_108SD_114SD_Manual_de_Mantenimiento.pdf` | Manual de mantenimiento Freightliner 108SD y 114SD (`STI-496-7.es`) |
| `CCDET_Mantenimiento_Preventivo_Camiones_Pesados.pdf` | CCDET, Mantenimiento Preventivo para Camiones Pesados (incluye enlaces oficiales a videos) |
| `Estandar_Competencia_Ingeniero_Experto_Diesel.docx` | Estándar de competencia: perfil de Ingeniero Experto en mantenimiento diésel |

### Temario de los 9 módulos
1. Seguridad en el mantenimiento preventivo
2. Herramientas y equipo de diagnóstico
3. Programa e intervalos de mantenimiento
4. Aceite del motor
5. Sistema de enfriamiento
6. Sistema de combustible
7. Admisión de aire y bandas
8. Postratamiento: DEF, SCR y DPF
9. Electrónica del motor y sistema de carga

*(Nota: El reporte PDF evalúa la alineación contra 4 de las 6 áreas del estándar de competencia; las áreas 4 de gestión financiera/CPK y 6 de liderazgo quedan fuera del alcance técnico de esta simulación).*

---

## 13. Estructura del repositorio

```text
HapticBusTrainer_v12/
├── index.html                  # Interfaz principal de escritorio
├── vr.html                     # Interfaz estereoscópica para visor VR móvil
├── servidor_vr.py              # Servidor dual local (HTTP :8000 + HTTPS :8443)
├── INICIAR_VR.bat              # Lanzador rápido para Windows
├── INICIAR_VR.command          # Lanzador rápido para macOS
├── README.md                   # Documentación técnica del proyecto
├── vr_cert/                    # Certificados autofirmados para giroscopio/WebXR local
│   ├── certificado.pem
│   └── llave.pem
├── css/
│   └── estilos.css             # Estilos generales y tema visual Volvo Group
├── img/                        # Logotipos, emblemas, favicon y miniaturas 3D
├── js/
│   ├── app.js                  # Controlador de vistas, navegación y pausa de exámenes
│   ├── config.js               # Configuración de credenciales y voz de Deepgram
│   ├── contenido.js            # Banco de 9 módulos, lecciones, preguntas y referencias
│   ├── motor.js                # Algoritmo Bayesian Knowledge Tracing y perfiles demo
│   ├── practica.js             # Escenarios prácticos paso a paso en taller
│   ├── inspeccion3d.js         # Lógica de despiece del motor, fichas y gestos MediaPipe
│   ├── motor_gl.js             # Renderizador WebGL y raycasting del motor
│   ├── modelo_motor.js         # Malla 3D optimizada del motor diésel (~5 MB)
│   ├── bus_contenido.js        # Definición de 9 secciones, guías y explosión del autobús
│   ├── bus_gl.js               # Renderizador WebGL del autobús (normal y modo VR)
│   ├── modelos_bus/            # Mallas 3D de alta calidad y variantes *_lod.js bajo demanda
│   ├── herr3d.js               # Modelado 3D procedural de 16 herramientas
│   ├── herramientas.js         # Práctica de selección de herramientas y catálogo
│   ├── vr.js                   # Lógica de giroscopio y selección por mirada en el visor
│   ├── vr_pc.js                # Sincronización de gestos hacia el visor y pantalla espejo
│   ├── qr.js                   # Generador de código QR para enlazar el celular
│   ├── guante.js               # Comunicación Web Serial y patrones hápticos
│   ├── guante_vista.js         # Interfaz de prueba y calibración del guante
│   ├── voz.js                  # Síntesis de voz (Deepgram WebSocket + respaldo navegador)
│   ├── asistente.js            # Asistente manos libres (STT + búsqueda documental + comandos)
│   └── reporte-pdf.js          # Generación de dictamen y reporte descargable en PDF
├── arduino/
│   └── Guante_VR/
│       └── Guante_VR.ino       # Firmware Arduino (5 motores PWM + 2 sensores HC-SR04)
├── conversion_modelo/          # Pipeline Python para optimizar mallas GLB/CAD a JS
│   ├── LEEME.md                # Guía del flujo de conversión y reducción poligonal
│   ├── convertir_bus.py        # Separación por zonas y exportación de secciones del autobús
│   ├── convertir_bus2.py       # Exportación extendida con atributos PBR
│   ├── convertir_textura.py    # Mapeo UV y extracción de textura para carrocería
│   ├── reducir2.py             # Decimación QEM para generación de niveles de detalle (LOD)
│   ├── ao_motor.py             # Cálculo de oclusión ambiental por vértice
│   ├── preparar2.py            # Limpieza y normalización de geometría
│   └── glb.py                  # Utilidades de lectura/escritura de formato glTF/GLB
├── lib/
│   └── pdf-lib.min.js          # Librería cliente para creación de PDF (Licencia MIT)
└── manuales/                   # Documentación técnica oficial en PDF y DOCX
```

---

## 14. Historial de versiones

- **v12:** Incorporación de identidad y logotipos de *HapticBus Trainer* junto al emblema Volvo; renderizado con textura UV real en la carrocería del autobús (`convertir_textura.py`) y ajuste de posición de las 9 filas de asientos dentro del habitáculo.
- **v11:** Rediseño de interfaz alineado al sistema visual de Volvo Group (`Noto Sans`, paleta `#003057`, encabezado de dos niveles y mosaicos de portada).
- **v10:** Integración del asistente manos libres por voz (*Pregúntale a HapticBus*) con reconocimiento en vivo Deepgram `nova-2`, búsqueda exacta sobre las guías y comandos de cámara/despiece.
- **v8:** Integración completa de modo VR estereoscópico para celular (`servidor_vr.py`), sincronización con el firmware del guante háptico (`Guante_VR.ino`), zoom mediante proximidad de pellizco derecho y estabilización avanzada de puntero izquierdo con imán.