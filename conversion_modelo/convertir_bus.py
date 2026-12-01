"""Convierte los modelos .glb del autobús a js/modelos_bus/<clave>.js

Para cada modelo:
  1. color por triángulo desde la textura (suavizada) y luego por vértice (promedio por área)
  2. reducción por agrupación de vértices (rejilla) hasta ~ el número de triángulos objetivo
  3. suavizado de Taubin (forma) y de color (quita el moteado de la textura)
  4. división en componentes por reglas de posición (los .glb vienen en una sola malla)
  5. salida: posiciones Int16 cuantizadas, color RGB, componente por vértice e índices

Uso: python3 convertir_bus.py [clave ...]
"""
import sys, json, base64, numpy as np
from PIL import Image, ImageFilter
from glb import cargar

ENTRADA = 'modelos_bus_glb/%s.glb'   # carpeta con los .glb originales
SALIDA = '../js/modelos_bus/%s.js'

def lum(C): return C @ np.array([0.299, 0.587, 0.114])

# ---------------- Reglas de componentes (coordenadas del modelo original) ----------------
# Cada función recibe los centroides X (n,3) y la luminancia L (n,) de los triángulos
# y regresa el índice del componente de cada triángulo (según el orden de "comps").
def r_carroceria(X, L):
    x, y, z = X.T; c = np.where(z >= 0, 4, 5)                                  # costados
    c[(y > 0.0) & (L < 95) & (np.abs(z) > 0.15)] = 3                          # ventanas laterales
    c[(y > 0.205)] = 2                                                         # techo
    c[x > 0.83] = 1                                                            # trasera
    c[x < -0.79] = 0                                                           # frente
    return c
def r_tablero(X, L):
    x, y, z = X.T; c = np.full(len(x), 5)                                      # mueble inferior
    c[(x > -0.05) & (y > -0.5)] = 4                                            # panel central
    c[(x > -0.72) & (x < -0.05) & (y > -0.36)] = 2                             # panel de instrumentos
    c[(x > -0.07) & (x < 0.24) & (z > 0.18)] = 1                               # consola I-Shift
    c[(x > -0.66) & (x < -0.08) & (y > -0.36) & (z > -0.07)] = 0               # volante y columna
    c[(x < -0.78) & (y > -0.12)] = 3                                           # poste A
    return c
def r_asientos(X, L):
    x, y, z = X.T; c = np.full(len(x), 1)                                      # cojín
    c[(y > 0.08) | ((y > -0.32) & (z < -0.12))] = 0                            # respaldo
    c[(y > -0.08) & (y < 0.17) & (z > -0.12) & ((np.abs(x) > 0.74) | (np.abs(x) < 0.12))] = 2   # descansabrazos
    c[y < -0.47] = 3                                                           # base y anclaje
    c[(y < -0.47) & (z > 0.33)] = 4                                            # reposapiés
    return c
def r_chasis(X, L):
    x = X[:, 0]; return np.digitize(x, [-0.79, -0.45, 0.38, 0.7])            # 0..4 de adelante hacia atrás
def r_puerta(X, L):
    x, y, z = X.T; c = np.zeros(len(x), int)                                   # hoja y marco
    c[(x > -0.6) & (x < 0.12) & (y > -0.7) & (y < 0.78)] = 1                   # vidrio
    c[(x > -0.09) & (x < 0.07) & (y > -0.52) & (y < 0.52) & (z > 0.11)] = 2   # pasamanos
    c[(x > 0.22)] = 4                                                          # brazos y bisagras
    c[(x > 0.22) & (x < 0.47) & (y > 0.27)] = 3                                # cilindro neumático
    return c
def r_aire(X, L):
    x, y, z = X.T; c = np.zeros(len(x), int)                                   # cubierta
    c[(x > -0.44) & (x < 0.3) & (np.abs(z) < 0.22) & (y < 0.17)] = 1           # ventiladores del condensador
    c[(np.abs(z) > 0.19) & (y > -0.03) & (y < 0.17) & (((x > -0.5) & (x < -0.1)) | ((x > 0.2) & (x < 0.6)))] = 2  # serpentines
    c[(x > 0.5) & (x < 0.8) & (np.abs(z) < 0.12) & (y > 0.05)] = 3            # tapa de servicio de filtros
    c[y < -0.06] = 4                                                           # bastidor y soportes
    return c
def r_suspension(X, L):
    x, y, z = X.T; ax = np.abs(x); c = np.zeros(len(x), int)                   # puente (funda) del eje
    c[(ax < 0.22) & (z > -0.08)] = 1                                           # diferencial
    c[(ax > 0.22) & (ax < 0.56) & (y > 0.0)] = 2                               # bolsas de aire
    c[(ax > 0.2) & (ax < 0.56) & (y > 0.0) & (z >= 0.14)] = 3                  # amortiguadores
    c[z < -0.3] = 4                                                            # brazos de reacción
    c[(z > 0.33) & (ax > 0.12)] = 5                                            # barra estabilizadora
    c[ax > 0.63] = 6                                                           # frenos y mazas
    return c
def r_rueda(X, L):
    x, y, z = X.T; r = np.hypot(x, y); c = np.zeros(len(x), int)               # llanta (neumático)
    c[r < 0.6] = 1                                                             # rin
    c[(r > 0.17) & (r < 0.34) & (z > 0.3)] = 2                                 # birlos y tuercas
    c[r < 0.17] = 3                                                            # maza y tapón
    return c

MODELOS = {
    'carroceria': dict(obj=40000, reglas=r_carroceria, comps=['frente', 'trasera', 'techo', 'ventanas', 'costado_izq', 'costado_der']),
    'tablero':    dict(obj=30000, reglas=r_tablero, comps=['volante', 'ishift', 'instrumentos', 'poste_a', 'panel_central', 'mueble']),
    'asientos':   dict(obj=20000, reglas=r_asientos, comps=['respaldo', 'cojin', 'descansabrazos', 'base', 'reposapies']),
    'chasis':     dict(obj=26000, reglas=r_chasis, comps=['ch_frente', 'ch_delantero', 'ch_central', 'ch_trasero', 'ch_motor']),
    'puerta':     dict(obj=26000, reglas=r_puerta, comps=['hoja', 'vidrio', 'pasamanos', 'cilindro', 'brazos']),
    'aire':       dict(obj=24000, reglas=r_aire, comps=['cubierta', 'ventiladores', 'serpentines', 'filtros', 'bastidor']),
    'suspension': dict(obj=36000, reglas=r_suspension, comps=['puente', 'diferencial', 'bolsas', 'amortiguadores', 'brazos_reaccion', 'estabilizadora', 'frenos']),
    'rueda':      dict(obj=18000, reglas=r_rueda, comps=['llanta', 'rin', 'birlos', 'maza']),
}

def colores_triangulo(m):
    T = np.asarray(m['tex']['base'].convert('RGB').filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32); h, w, _ = T.shape
    def mu(uv):
        x = (uv[:, 0] % 1) * (w - 1); y = (uv[:, 1] % 1) * (h - 1); return T[y.astype(int), x.astype(int)]
    U = m['UV']; I = m['I']; a, b, c = U[I[:, 0]], U[I[:, 1]], U[I[:, 2]]
    return (mu(a) + mu(b) + mu(c) + 3 * mu((a + b + c) / 3)) / 6

def reducir(P, I, CT, comp, objetivo):
    A = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1) + 1e-12
    mn = P.min(0); ext = (P.max(0) - mn).max()
    def intento(N):
        cell = ext / N; q = np.floor((P - mn) / cell).astype(np.int64)
        key = (q[:, 0] * (N + 2) + q[:, 1]) * (N + 2) + q[:, 2]
        uk, inv = np.unique(key, return_inverse=True); inv = inv.ravel()
        TI = inv[I]; ok = (TI[:, 0] != TI[:, 1]) & (TI[:, 1] != TI[:, 2]) & (TI[:, 0] != TI[:, 2])
        idx = np.nonzero(ok)[0]; s = np.sort(TI[idx], 1); _, ui = np.unique(s, axis=0, return_index=True); idx = idx[np.sort(ui)]
        return inv, len(uk), idx
    lo, hi = 20, 900
    while hi - lo > 4:
        mid = (lo + hi) // 2; _, _, idx = intento(mid)
        if len(idx) > objetivo: hi = mid
        else: lo = mid
    inv, nv, idx = intento(lo)
    cnt = np.bincount(inv, minlength=nv).astype(np.float64)
    NP = np.stack([np.bincount(inv, weights=P[:, k], minlength=nv) for k in range(3)], 1) / cnt[:, None]
    TI = inv[I]
    wsum = np.zeros(nv); csum = np.zeros((nv, 3))
    for k in range(3):
        np.add.at(wsum, TI[:, k], A)
        for ch in range(3): np.add.at(csum[:, ch], TI[:, k], A * CT[:, ch])
    NC = csum / wsum[:, None]
    return NP, NC, TI[idx], comp[idx], lo

def vecinos(T, nv):
    r = np.concatenate([T[:, 0], T[:, 1], T[:, 2], T[:, 1], T[:, 2], T[:, 0]])
    c = np.concatenate([T[:, 1], T[:, 2], T[:, 0], T[:, 0], T[:, 1], T[:, 2]])
    from scipy.sparse import coo_matrix
    M = coo_matrix((np.ones(len(r)), (r, c)), shape=(nv, nv)).tocsr(); M.data[:] = 1
    deg = np.asarray(M.sum(1)).ravel(); deg[deg == 0] = 1
    return M, deg

def suavizar(V, M, deg, lam, mu, it):
    for _ in range(it):
        V = V + lam * (M @ V / deg[:, None] - V)
        V = V + mu * (M @ V / deg[:, None] - V)
    return V

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

def convertir(clave):
    cfg = MODELOS[clave]; m = cargar(ENTRADA % clave)
    P, I = m['P'], m['I']
    CT = colores_triangulo(m)
    X = (P[I[:, 0]] + P[I[:, 1]] + P[I[:, 2]]) / 3
    comp = cfg['reglas'](X, lum(CT))
    NP, NC, T, tc, N = reducir(P, I, CT, comp, cfg['obj'])
    M, deg = vecinos(T, len(NP))
    NP = suavizar(NP, M, deg, 0.5, -0.53, 3)
    NC = suavizar(NC, M, deg, 0.6, 0.0, 2)          # color: solo suavizado (quita moteado)
    # duplicar vértices en las fronteras entre componentes
    par = T.ravel() * 16 + np.repeat(tc, 3)
    up, inv = np.unique(par, return_inverse=True)
    V = up // 16; cv = (up % 16).astype(np.uint8); TT = inv.reshape(-1, 3)
    pos = NP[V]; col = np.clip(NC[V], 0, 255).astype(np.uint8)
    lo = pos.min(0); hi = pos.max(0); cen = (lo + hi) / 2; esc = 32000 / (hi - lo).max() * 2
    q = np.round((pos - cen) * esc).astype(np.int16)
    i32 = len(V) > 65535
    centros = [np.round(pos[cv == k].mean(0), 4).tolist() if (cv == k).any() else cen.tolist() for k in range(len(cfg['comps']))]
    cuenta = np.bincount(tc, minlength=len(cfg['comps'])).tolist()
    datos = dict(clave=clave, escala=float(esc), centro=np.round(cen, 5).tolist(), min=np.round(lo, 4).tolist(), max=np.round(hi, 4).tolist(),
                 nVert=int(len(V)), nTri=int(len(TT)), comps=cfg['comps'], centros=centros, trisComp=cuenta, i32=bool(i32),
                 pos=b64(q), col=b64(col), comp=b64(cv), idx=b64(TT.astype(np.uint32 if i32 else np.uint16)))
    with open(SALIDA % clave, 'w') as f:
        f.write('/* Modelo 3D "%s" del autobús (%d triángulos). Generado con conversion_modelo/convertir_bus.py */\n' % (clave, len(TT)))
        f.write('(window.MODELOS_BUS = window.MODELOS_BUS || {})["%s"] = %s;\n' % (clave, json.dumps(datos)))
    print(clave, 'rejilla', N, 'tris', len(TT), 'verts', len(V), 'por componente', dict(zip(cfg['comps'], cuenta)))


# ---------------- Motor (sección 9): versión ligera del modelo del explorador ----------------
def convertir_motor(objetivo=26000):
    import re
    s = open('../js/modelo_motor.js').read()
    M = json.loads(s[s.index('{'):s.rindex('}') + 1])
    dec = lambda k, dt: np.frombuffer(base64.b64decode(M[k]), dt)
    P = dec('pos', np.int16).reshape(-1, 3).astype(np.float64) / M['escala']
    C = dec('col', np.uint8).reshape(-1, 3).astype(np.float64)
    Z = dec('zona', np.uint8).astype(int)
    I = dec('idx', np.uint32).reshape(-1, 3).astype(np.int64)
    CT = (C[I[:, 0]] + C[I[:, 1]] + C[I[:, 2]]) / 3
    zt = Z[I[:, 0]]
    NP, NC, T, tc, N = reducir(P, I, CT, zt, objetivo)
    par = T.ravel() * 16 + np.repeat(tc, 3)
    up, inv = np.unique(par, return_inverse=True)
    V = up // 16; cv = (up % 16).astype(np.uint8); TT = inv.reshape(-1, 3)
    pos = NP[V]; col = np.clip(NC[V], 0, 255).astype(np.uint8)
    lo = pos.min(0); hi = pos.max(0); cen = (lo + hi) / 2; esc = 32000 / (hi - lo).max() * 2
    q = np.round((pos - cen) * esc).astype(np.int16)
    comps = ['z%d' % k for k in range(len(M['zonas']))]
    centros = [np.round(pos[cv == k].mean(0), 4).tolist() for k in range(len(comps))]
    datos = dict(clave='motor', escala=float(esc), centro=np.round(cen, 5).tolist(), min=np.round(lo, 4).tolist(), max=np.round(hi, 4).tolist(),
                 nVert=int(len(V)), nTri=int(len(TT)), comps=comps, centros=centros, i32=len(V) > 65535,
                 pos=b64(q), col=b64(col), comp=b64(cv), idx=b64(TT.astype(np.uint32 if len(V) > 65535 else np.uint16)))
    with open(SALIDA % 'motor', 'w') as f:
        f.write('/* Motor para la vista del autobús (%d triángulos), reducido de js/modelo_motor.js */\n' % len(TT))
        f.write('(window.MODELOS_BUS = window.MODELOS_BUS || {})["motor"] = %s;\n' % json.dumps(datos))
    print('motor tris', len(TT), 'min', lo, 'max', hi)

if __name__ == '__main__':
    import os; os.makedirs('../js/modelos_bus', exist_ok=True)
    for k in (sys.argv[1:] or list(MODELOS) + ['motor']):
        convertir_motor() if k == 'motor' else convertir(k)
