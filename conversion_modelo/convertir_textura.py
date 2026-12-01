"""Conversión CON TEXTURA (versión 3) para modelos ligeros con mucho detalle pintado.

La carrocería original tiene pocos triángulos (22 mil) y todo su detalle (ventanas, franjas,
faros, líneas de paneles) está en la textura. Pasarla a "color por vértice" (versión 2) lo
emborrona: el negro de las ventanas se corre sobre la lámina blanca. Aquí se conserva:
  - la malla original completa (sin reducir) con sus coordenadas de textura (UV),
  - la textura de color en JPEG dentro del archivo .js (así funciona también abriendo el
    index.html con doble clic, sin problemas de origen cruzado en WebGL),
  - normales con aristas vivas y oclusión ambiental calculadas sobre la malla soldada
    (para que las costuras de la textura no se noten en la iluminación),
  - rugosidad y metalicidad por vértice desde la textura PBR.

Uso:  python3 convertir_textura.py [clave ...]      (por defecto: carroceria)
      BUS_GLB=<carpeta con los .glb>  (por defecto modelos_bus_glb)
Genera js/modelos_bus/<clave>.js y <clave>_lod.js (misma malla: ya es ligera).
"""
import sys, os, io, json, base64
import numpy as np
from PIL import Image
from glb import cargar
from convertir_bus2 import (MODELOS, preparar_textura, muestrear, soldar, normales_cara, normales_esquina,
                            oclusion, suavizar_valor, b64, SALIDA, ENTRADA, t)

TEX_LADO = 2048      # resolución de la textura en la app
TEX_CALIDAD = 86     # calidad JPEG

def jpeg_b64(img):
    img = img.convert('RGB')
    if img.size[0] != TEX_LADO: img = img.resize((TEX_LADO, TEX_LADO), Image.LANCZOS)
    buf = io.BytesIO(); img.save(buf, 'JPEG', quality=TEX_CALIDAD, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

def convertir(clave):
    reglas, comps, _ = MODELOS[clave]
    print(t(), clave, '(con textura)')
    m = cargar(ENTRADA % clave); P, I, UV = m['P'], m['I'].astype(np.int64), m['UV']
    T = preparar_textura(m['tex']['base'], 3)
    TM = preparar_textura(m['tex']['mr'], 3) if m['tex'].get('mr') is not None else None
    pbr = m['mat'].get('pbrMetallicRoughness', {})
    # componentes con las mismas reglas que la versión 2 (luminancia en el centro de cada cara)
    X = (P[I[:, 0]] + P[I[:, 1]] + P[I[:, 2]]) / 3
    lumc = muestrear(T, (UV[I[:, 0]] + UV[I[:, 1]] + UV[I[:, 2]]) / 3) @ np.array([0.299, 0.587, 0.114])
    fc = reglas(X, lumc).astype(np.int64)
    # malla soldada (por posición) para normales y oclusión sin costuras
    Vw, Fw = soldar(P, I)[:2]
    ok = (Fw[:, 0] != Fw[:, 1]) & (Fw[:, 1] != Fw[:, 2]) & (Fw[:, 0] != Fw[:, 2])
    I, Fw, fc = I[ok], Fw[ok], fc[ok]
    N = normales_esquina(Vw, Fw, 60)                                  # normal por esquina
    fn, A = normales_cara(Vw, Fw); nvx = np.zeros((len(Vw), 3))
    for k in range(3): np.add.at(nvx, Fw[:, k], fn * A[:, None])
    nvx /= np.linalg.norm(nvx, axis=1, keepdims=True) + 1e-20
    ao = suavizar_valor(Fw, oclusion(np.concatenate([P, X]), Vw, nvx, 96), len(Vw), 1)
    # vértice final = (vértice original con su UV, componente, normal cuantizada)
    orig = I.ravel(); cc = np.repeat(fc, 3); qn = np.round(N * 127).astype(np.int64)
    key = ((orig * 16 + cc) * 256 + (qn[:, 0] + 128)) * 65536 + (qn[:, 1] + 128) * 256 + (qn[:, 2] + 128)
    uk, primero, inv = np.unique(key, return_index=True, return_inverse=True); inv = inv.ravel()
    v = orig[primero]; vw = Fw.ravel()[primero]
    Nn = np.zeros((len(uk), 3)); np.add.at(Nn, inv, N); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-20
    uv = UV[v]
    col = muestrear(T, uv)                                            # color de respaldo (si la textura no carga)
    rm = (muestrear(TM, uv)[:, 1:3] if TM is not None else np.tile([[200.0, 0.0]], (len(v), 1))) * np.array([pbr.get('roughnessFactor', 1), pbr.get('metallicFactor', 1)])
    pos = P[v]; lo = pos.min(0); hi = pos.max(0); cen = (lo + hi) / 2; esc = 32000 / (hi - lo).max() * 2
    tex = jpeg_b64(m['tex']['base'])
    for nombre in (clave, clave + '_lod'):
        datos = dict(clave=nombre, v=3, escala=float(esc), centro=np.round(cen, 5).tolist(), min=np.round(lo, 4).tolist(), max=np.round(hi, 4).tolist(),
                     nVert=int(len(v)), nTri=int(len(I)), comps=comps,
                     centros=[np.round(pos[cc[primero] == k].mean(0), 4).tolist() if (cc[primero] == k).any() else cen.tolist() for k in range(len(comps))],
                     i32=bool(len(v) > 65535),
                     pos=b64(np.round((pos - cen) * esc).astype(np.int16)), nor=b64(np.round(Nn * 127).astype(np.int8)),
                     col=b64(np.clip(col, 0, 255).astype(np.uint8)), rm=b64(np.clip(rm, 0, 255).astype(np.uint8)),
                     ao=b64(np.clip(ao[vw] * 255, 0, 255).astype(np.uint8)), comp=b64(cc[primero].astype(np.uint8)),
                     uv=b64(uv.astype(np.float32)), tex=tex,
                     idx=b64(inv.reshape(-1, 3).astype(np.uint32 if len(v) > 65535 else np.uint16)))
        with open(SALIDA % nombre, 'w') as f:
            f.write('/* Modelo 3D "%s" con textura (%d triángulos). Generado con conversion_modelo/convertir_textura.py */\n' % (nombre, len(I)))
            f.write('(window.MODELOS_BUS = window.MODELOS_BUS || {})["%s"] = %s;\n' % (nombre, json.dumps(datos)))
        print('   %s -> %s: %d triángulos, %d vértices, %.2f MB' % (t(), nombre, len(I), len(v), os.path.getsize(SALIDA % nombre) / 1e6))

if __name__ == '__main__':
    for k in (sys.argv[1:] or ['carroceria']): convertir(k)
