# Conversión del modelo 3D (engine.glb → js/modelo_motor.js)

El original `engine.glb` (201 MB, 6.5 millones de triángulos) es una sola malla con una textura de "mosaico" y normales inconsistentes, algo típico de modelos generados por IA o por escaneo. Estos scripts lo convierten a algo ligero y limpio. Requieren `numpy`, `scipy` y `Pillow`.

1. `python3 reducir2.py 110`: reduce la malla agrupando vértices (rejilla de 110, unos 248 mil triángulos) y promedia el color de la textura sobre el área de cada triángulo. Genera `reducido2_110.npz`.
2. `python3 preparar2.py reducido2_110.npz 14`:
   - aplica 14 pasadas de suavizado de Taubin (quita los bultos sin encoger el modelo);
   - reemplaza el ruido de la textura por **materiales limpios** (pintura gris, hule negro en las zonas muy oscuras y aluminio en las muy claras);
   - divide el modelo en 7 zonas, ubica las anclas de las fallas y escribe `js/modelo_motor.js`.

En el visor (`js/motor_gl.js`), la iluminación usa la normal geométrica de cada triángulo, calculada en la tarjeta de video y orientada hacia la cámara. Por eso no importa que las normales del original vengan invertidas.

Si consiguen un modelo **separado en piezas**, se puede adaptar `preparar2.py` para usar una zona por pieza, y el desarmado sería por piezas reales.

## Modelos del autobús (convertir_bus.py)

Coloca los 8 `.glb` (carroceria, tablero, asientos, chasis, puerta, aire, suspension, rueda) en `conversion_modelo/modelos_bus_glb/` y ejecuta, desde esta carpeta:

```
python3 convertir_bus.py            # todos (incluye el motor ligero para la vista del autobús)
python3 convertir_bus.py rueda      # solo uno
```

Para cada modelo: color desde la textura, reducción por rejilla hasta el número de triángulos objetivo (`obj`), suavizado de Taubin y de color, y división en componentes con las funciones `r_<modelo>` (reglas de posición, porque cada `.glb` es una sola malla). El orden de `comps` debe coincidir con las claves de `comps` en `js/bus_contenido.js`.

## Versión 2 de los modelos del autobús (convertir_bus2.py) — la que usa la app

`python3 convertir_bus2.py` (requiere además `opencv-python`). Usa las reglas de componentes de `convertir_bus.py` y genera dos archivos por modelo:
- `js/modelos_bus/<modelo>.js`: alta calidad, para ver una sección (22 mil a 90 mil triángulos).
- `js/modelos_bus/<modelo>_lod.js`: versión ligera para el autobús completo.

Mejoras: reducción QEM (conserva la forma), normales suaves con aristas vivas, oclusión ambiental por vértice, rugosidad y metalicidad desde la textura PBR, y textura limpiada con filtro de mediana. Los triángulos de cada nivel se ajustan en `MODELOS` (alta, baja).

`python3 ao_motor.py` agrega la oclusión ambiental (campo `ao`) a `js/modelo_motor.js` del explorador del motor.
