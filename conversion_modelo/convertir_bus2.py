"""Conversión de los modelos .glb del autobús, versión 2 (mejor calidad visual)

Diferencias con la versión 1 (agrupación por rejilla):
  - Reducción con QEM (métrica de error cuadrático, Garland-Heckbert): conserva la forma
    y los detalles mucho mejor que la rejilla con el mismo número de triángulos.
  - Dos niveles de detalle: "alta" para ver una sección y "baja" para el autobús completo.
  - Normales suaves por vértice con aristas vivas (ángulo de pliegue), en vez de caras planas.
  - Oclusión ambiental (AO) calculada por vértice: sombras suaves en huecos y uniones.
  - Rugosidad y metalicidad tomadas de la textura PBR del modelo.
  - Textura limpiada (filtro de mediana) antes de pasarla a color por vértice.

Uso:  python3 convertir_bus2.py [clave ...]     (sin claves: todos)
Requiere numpy, scipy, Pillow y opencv-python.
"""
import sys, os, json, base64, time
import numpy as np, cv2
from scipy.sparse import coo_matrix
from glb import cargar

ENTRADA = os.environ.get('BUS_GLB', 'modelos_bus_glb') + '/%s.glb'
SALIDA = os.environ.get('BUS_SALIDA', '../js/modelos_bus') + '/%s.js'
MOTOR_JS = os.environ.get('MOTOR_JS', '../js/modelo_motor.js')

from convertir_bus import (r_carroceria, r_tablero, r_asientos, r_chasis, r_puerta, r_aire, r_suspension, r_rueda)

#            reglas de componentes, componentes, triángulos (alta, baja)
MODELOS = {
    'carroceria': (r_carroceria, ['frente', 'trasera', 'techo', 'ventanas', 'costado_izq', 'costado_der'], (22000, 16000)),
    'tablero':    (r_tablero, ['volante', 'ishift', 'instrumentos', 'poste_a', 'panel_central', 'mueble'], (80000, 14000)),
    'asientos':   (r_asientos, ['respaldo', 'cojin', 'descansabrazos', 'base', 'reposapies'], (60000, 5000)),
    'chasis':     (r_chasis, ['ch_frente', 'ch_delantero', 'ch_central', 'ch_trasero', 'ch_motor'], (50000, 18000)),
    'puerta':     (r_puerta, ['hoja', 'vidrio', 'pasamanos', 'cilindro', 'brazos'], (60000, 10000)),
    'aire':       (r_aire, ['cubierta', 'ventiladores', 'serpentines', 'filtros', 'bastidor'], (50000, 10000)),
    'suspension': (r_suspension, ['puente', 'diferencial', 'bolsas', 'amortiguadores', 'brazos_reaccion', 'estabilizadora', 'frenos'], (90000, 18000)),
    'rueda':      (r_rueda, ['llanta', 'rin', 'birlos', 'maza'], (45000, 6000)),
}

def t(): return time.strftime('%H:%M:%S')

# ------------------------------------------------------------------ texturas
def preparar_textura(img, mediana=5):
    a = np.asarray(img.convert('RGB'))
    a = cv2.medianBlur(a, mediana)                    # quita el moteado (puntos sueltos) de la textura
    a = cv2.bilateralFilter(a, 7, 30, 5)              # suaviza conservando bordes
    return a.astype(np.float32)

def muestrear(T, uv):
    h, w, _ = T.shape
    x = (uv[:, 0] % 1) * (w - 1); y = (uv[:, 1] % 1) * (h - 1)
    x0 = np.floor(x).astype(np.int32); y0 = np.floor(y).astype(np.int32); x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1)
    fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    return T[y0, x0] * (1 - fx) * (1 - fy) + T[y0, x1] * fx * (1 - fy) + T[y1, x0] * (1 - fx) * fy + T[y1, x1] * fx * fy

def atributos_vertice(P, UV, I, T):
    """Color (u otro canal) por vértice: promedio, ponderado por área, de 7 muestras por cara."""
    a, b, c = UV[I[:, 0]], UV[I[:, 1]], UV[I[:, 2]]
    m = (a + b + c) / 3
    S = (muestrear(T, a) + muestrear(T, b) + muestrear(T, c) + muestrear(T, (a + b) / 2) + muestrear(T, (b + c) / 2) + muestrear(T, (a + c) / 2) + 2 * muestrear(T, m)) / 8
    A = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1) + 1e-12
    n = len(P); W = np.zeros(n); C = np.zeros((n, S.shape[1]))
    for k in range(3):
        np.add.at(W, I[:, k], A)
        for ch in range(S.shape[1]): np.add.at(C[:, ch], I[:, k], A * S[:, ch])
    return C, W

def soldar(P, I, *por_vertice):
    q = np.round(P * 2e5).astype(np.int64)
    _, primero, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    n = len(primero)
    salida = [P[primero], inv[I]]
    for arr in por_vertice:
        out = np.zeros((n,) + arr.shape[1:]); np.add.at(out, inv, arr); salida.append(out)
    return salida

# ------------------------------------------------------------------ QEM
def normales_cara(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    a = np.linalg.norm(n, axis=1); return n / (a[:, None] + 1e-20), a / 2

def cuadricas(V, F, fc):
    n, A = normales_cara(V, F); d = -(n * V[F[:, 0]]).sum(1)
    p = np.concatenate([n, d[:, None]], 1)                              # (m,4)
    Qf = (p[:, :, None] * p[:, None, :]) * A[:, None, None]
    Q = np.zeros((len(V), 4, 4))
    for k in range(3): np.add.at(Q, F[:, k], Qf)
    # aristas de borde y fronteras entre componentes: planos de penalización (conservan contornos)
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); cara = np.tile(np.arange(len(F)), 3)
    s = np.sort(e, 1); key = s[:, 0] * len(V) + s[:, 1]
    u, inv, cnt = np.unique(key, return_inverse=True, return_counts=True); inv = inv.ravel()
    borde = cnt[inv] == 1
    # frontera de componente: la misma arista con caras de componentes distintos
    cmin = np.full(len(u), 255); cmax = np.full(len(u), -1)
    np.minimum.at(cmin, inv, fc[cara]); np.maximum.at(cmax, inv, fc[cara])
    frontera = (cmin != cmax)[inv]
    sel = borde | frontera
    if sel.any():
        ea, eb, fn = e[sel, 0], e[sel, 1], n[cara[sel]]
        dirr = V[eb] - V[ea]; L = np.linalg.norm(dirr, axis=1, keepdims=True) + 1e-20
        pn = np.cross(dirr / L, fn); pn /= np.linalg.norm(pn, axis=1, keepdims=True) + 1e-20
        pd = -(pn * V[ea]).sum(1)
        pp = np.concatenate([pn, pd[:, None]], 1)
        Qe = (pp[:, :, None] * pp[:, None, :]) * (L[:, :, None] ** 2) * 20.0
        np.add.at(Q, ea, Qe); np.add.at(Q, eb, Qe)
    return Q

def qem(V, F, fc, sumas, objetivo, log=''):
    """Reducción por colapso de medias aristas (el vértice que queda es uno de los originales).
       Colapsos independientes en lotes, del más barato al más caro, con control de pliegues."""
    V = V.copy(); F = F.copy(); fc = fc.copy(); sumas = [s.copy() for s in sumas]
    Q = cuadricas(V, F, fc)
    it = 0; veto = np.zeros(len(V), np.int64); sin_avance = 0
    while len(F) > objetivo and it < 80 and sin_avance < 4:
        it += 1; veto = np.maximum(veto - 1, 0)
        e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1)
        e = np.unique(e, axis=0)
        a, b = e[:, 0], e[:, 1]
        Qs = Q[a] + Q[b]
        hb = np.concatenate([V[b], np.ones((len(b), 1))], 1); ha = np.concatenate([V[a], np.ones((len(a), 1))], 1)
        cb = np.einsum('ni,nij,nj->n', hb, Qs, hb); ca = np.einsum('ni,nij,nj->n', ha, Qs, ha)
        src = np.where(cb <= ca, a, b); dst = np.where(cb <= ca, b, a); cost = np.minimum(ca, cb)
        alt = np.where(cb <= ca, a, b) == src  # (siempre verdadero; dirección elegida)
        # si la dirección barata está vetada (se plegaba), probar la otra
        vs = veto[src] > 0
        src = np.where(vs, dst, src); dst = np.where(vs, np.where(cb <= ca, a, b), dst); cost = np.where(vs, np.maximum(ca, cb), cost)
        cost = np.where(veto[src] > 0, np.inf, cost)
        orden = np.argsort(cost); orden = orden[np.isfinite(cost[orden])]
        faltan = len(F) - objetivo
        limite = min(len(orden), max(200, int(faltan * 0.6)), int(len(orden) * 0.3) + 100)
        # vecinos (para bloquear el entorno del vértice que se mueve)
        nv = len(V)
        M = coo_matrix((np.ones(2 * len(e)), (np.concatenate([a, b]), np.concatenate([b, a]))), shape=(nv, nv)).tocsr()
        ptr, ind = M.indptr, M.indices
        bloqueado = np.zeros(nv, bool); elegidos_s = []; elegidos_d = []
        for k in orden[:limite]:
            s_, d_ = src[k], dst[k]
            if bloqueado[s_] or bloqueado[d_]: continue
            elegidos_s.append(s_); elegidos_d.append(d_)
            bloqueado[s_] = bloqueado[d_] = True; bloqueado[ind[ptr[s_]:ptr[s_ + 1]]] = True
        if not elegidos_s: sin_avance += 1; continue
        mapa = np.arange(nv); mapa[np.array(elegidos_s)] = np.array(elegidos_d)
        # control de pliegues: las caras que se mueven no deben voltearse ni degenerar
        mueve = (mapa[F] != F)
        caras = np.nonzero(mueve.any(1))[0]
        Fn = mapa[F[caras]]
        viva = (Fn[:, 0] != Fn[:, 1]) & (Fn[:, 1] != Fn[:, 2]) & (Fn[:, 0] != Fn[:, 2])
        n0, _ = normales_cara(V, F[caras]); n1, a1 = normales_cara(V, Fn)
        mala = viva & (((n0 * n1).sum(1) < 0.25) | (a1 < 1e-12))
        if mala.any():
            malos_src = np.unique(F[caras[mala]][mueve[caras[mala]]])
            mapa[malos_src] = malos_src; veto[malos_src] = 3
        s_ok = np.nonzero(mapa != np.arange(nv))[0]
        if not len(s_ok): sin_avance += 1; continue
        sin_avance = 0
        d_ok = mapa[s_ok]
        np.add.at(Q, d_ok, Q[s_ok])
        for s in sumas: np.add.at(s, d_ok, s[s_ok])
        F = mapa[F]
        ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
        F = F[ok]; fc = fc[ok]
        srt = np.sort(F, 1); _, ui = np.unique(srt, axis=0, return_index=True); ui = np.sort(ui)
        F = F[ui]; fc = fc[ui]
    # compactar
    usados = np.unique(F); nuevo = np.full(len(V), -1); nuevo[usados] = np.arange(len(usados))
    print('   %s QEM %s: %d iteraciones -> %d triángulos' % (t(), log, it, len(F)))
    return V[usados], nuevo[F], fc, [s[usados] for s in sumas]

# ------------------------------------------------------------------ normales con pliegues
def normales_esquina(V, F, angulo=48, consistente=True):
    """Normal por esquina de triángulo: promedio de las caras vecinas que forman menos de 'angulo' grados
       con la cara de esa esquina (así las aristas vivas quedan marcadas y lo curvo se ve suave)."""
    fn, A = normales_cara(V, F)
    m = len(F); nv = len(V)
    fv = F.ravel()                                   # vértice de cada esquina
    o = np.argsort(fv, kind='stable'); sf = (np.arange(3 * m) // 3)[o]   # caras ordenadas por vértice
    inicio = np.searchsorted(fv[o], np.arange(nv)); deg = np.bincount(fv, minlength=nv)
    dc = deg[fv]                                     # caras alrededor del vértice de cada esquina
    rep = np.repeat(np.arange(3 * m), dc)
    off = np.arange(len(rep)) - np.repeat(np.cumsum(dc) - dc, dc)
    g = sf[inicio[fv[rep]] + off]; f = rep // 3
    dot = (fn[f] * fn[g]).sum(1); cosu = np.cos(np.radians(angulo))
    w = np.where(dot > cosu, A[g], 0.0) if consistente else np.where(np.abs(dot) > cosu, A[g], 0.0) * np.sign(dot)
    N = np.zeros((3 * m, 3))
    for ax in range(3): np.add.at(N[:, ax], rep, w * fn[g, ax])
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-20
    return N

# ------------------------------------------------------------------ oclusión ambiental
def direcciones(n):
    i = np.arange(n) + 0.5; phi = np.arccos(1 - 2 * i / n); th = np.pi * (1 + 5 ** 0.5) * i
    return np.stack([np.cos(th) * np.sin(phi), np.cos(phi), np.sin(th) * np.sin(phi)], 1)

def oclusion(puntos, receptores, normales, n_dir=72, res=420):
    ext = (puntos.max(0) - puntos.min(0)).max(); cen = (puntos.max(0) + puntos.min(0)) / 2
    pix = ext * 1.05 / res
    rec = receptores + normales * pix * 1.5
    luz = np.zeros(len(rec)); peso = np.zeros(len(rec))
    vecinos = np.array([[0, 0], [1, 0], [0, 1], [1, 1]])
    for d in direcciones(n_dir):
        u = np.cross(d, [0.0, 1.0, 0.0] if abs(d[1]) < 0.9 else [1.0, 0.0, 0.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
        q = puntos - cen
        x = np.floor((q @ u) / pix + res / 2).astype(np.int64); y = np.floor((q @ w) / pix + res / 2).astype(np.int64); z = q @ d
        buf = np.full((res + 2) * (res + 2), -1e9)
        o = np.argsort(z)
        for dx, dy in vecinos:
            idx = np.clip(y[o] + dy, 0, res + 1) * (res + 2) + np.clip(x[o] + dx, 0, res + 1)
            prev = buf[idx]; buf[idx] = np.maximum(prev, z[o])
        r = rec - cen
        rx = np.clip(np.floor((r @ u) / pix + res / 2).astype(np.int64), 0, res + 1); ry = np.clip(np.floor((r @ w) / pix + res / 2).astype(np.int64), 0, res + 1)
        rz = r @ d
        visto = rz >= buf[ry * (res + 2) + rx] - pix * 2.5
        c = normales @ d; c = np.maximum(c, 0)
        luz += visto * c; peso += c
    return luz / np.maximum(peso, 1e-9)

def suavizar_valor(F, vals, n, it=2):
    r = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]]); c = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    M = coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n)).tocsr(); M.data[:] = 1
    deg = np.asarray(M.sum(1)).ravel() + 1
    for _ in range(it): vals = (M @ vals + vals) / deg[:, None] if vals.ndim > 1 else (M @ vals + vals) / deg
    return vals

# ------------------------------------------------------------------ salida
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

def empaquetar(clave, V, F, fc, color, rm, ao, comps, consistente=True, nota='', angulo=60):
    N = normales_esquina(V, F, angulo, consistente=consistente)
    vert = F.ravel(); cc = np.repeat(fc, 3)
    qn = np.round(N * 127).astype(np.int64)
    key = ((vert * 16 + cc) * 256 + (qn[:, 0] + 128)) * 256 * 256 + (qn[:, 1] + 128) * 256 + (qn[:, 2] + 128)
    uk, primero, inv = np.unique(key, return_index=True, return_inverse=True); inv = inv.ravel()
    v = vert[primero]
    Nn = np.zeros((len(uk), 3)); np.add.at(Nn, inv, N); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-20
    pos = V[v]; lo = pos.min(0); hi = pos.max(0); cen = (lo + hi) / 2; esc = 32000 / (hi - lo).max() * 2
    datos = dict(clave=clave, v=2, escala=float(esc), centro=np.round(cen, 5).tolist(), min=np.round(lo, 4).tolist(), max=np.round(hi, 4).tolist(),
                 nVert=int(len(v)), nTri=int(len(F)), comps=comps,
                 centros=[np.round(pos[cc[primero] == k].mean(0), 4).tolist() if (cc[primero] == k).any() else cen.tolist() for k in range(len(comps))],
                 i32=bool(len(v) > 65535),
                 pos=b64(np.round((pos - cen) * esc).astype(np.int16)), nor=b64(np.round(Nn * 127).astype(np.int8)),
                 col=b64(np.clip(color[v], 0, 255).astype(np.uint8)), rm=b64(np.clip(rm[v], 0, 255).astype(np.uint8)),
                 ao=b64(np.clip(ao[v] * 255, 0, 255).astype(np.uint8)), comp=b64(cc[primero].astype(np.uint8)),
                 idx=b64(inv.reshape(-1, 3).astype(np.uint32 if len(v) > 65535 else np.uint16)))
    with open(SALIDA % clave, 'w') as f:
        f.write('/* Modelo 3D "%s" (%d triángulos). %sGenerado con conversion_modelo/convertir_bus2.py */\n' % (clave, len(F), nota))
        f.write('(window.MODELOS_BUS = window.MODELOS_BUS || {})["%s"] = %s;\n' % (clave, json.dumps(datos)))
    print('   %s -> %s: %d triángulos, %d vértices, %.1f MB' % (t(), clave, len(F), len(v), os.path.getsize(SALIDA % clave) / 1e6))

def convertir(clave):
    reglas, comps, (alta, baja) = MODELOS[clave]
    print(t(), clave)
    m = cargar(ENTRADA % clave); P, I, UV = m['P'], m['I'], m['UV']
    T = preparar_textura(m['tex']['base'])
    TM = preparar_textura(m['tex']['mr'], 3) if m['tex']['mr'] is not None else None
    pbr = m['mat'].get('pbrMetallicRoughness', {})
    C, W = atributos_vertice(P, UV, I, T)
    RM = atributos_vertice(P, UV, I, TM)[0][:, 1:3] if TM is not None else np.tile([[200, 0]], (len(P), 1)) * W[:, None]
    RM = RM * np.array([pbr.get('roughnessFactor', 1), pbr.get('metallicFactor', 1)])
    # componentes (reglas sobre el modelo original)
    X = (P[I[:, 0]] + P[I[:, 1]] + P[I[:, 2]]) / 3
    lumc = (C[I].sum(1) / np.maximum(W[I].sum(1), 1e-12)[:, None]) @ np.array([0.299, 0.587, 0.114])
    fc = reglas(X, lumc).astype(np.int64)
    V, F, Cs, Ws, RMs = soldar(P, I, C, W[:, None], RM)
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; fc = fc[ok]
    puntos = np.concatenate([P, X])      # oclusores: la malla original completa
    for nivel, objetivo in (('alta', alta), ('baja', baja)):
        Vr, Fr, fcr, (Csr, Wsr, RMsr) = qem(V, F, fc, [Cs, Ws, RMs], objetivo, '%s %s' % (clave, nivel))
        col = Csr / np.maximum(Wsr, 1e-12); rm = RMsr / np.maximum(Wsr, 1e-12)
        col = suavizar_valor(Fr, col, len(Vr), 1)
        # oclusión ambiental con normales suaves por vértice
        fn, A = normales_cara(Vr, Fr); nvx = np.zeros((len(Vr), 3))
        for k in range(3): np.add.at(nvx, Fr[:, k], fn * A[:, None])
        nvx /= np.linalg.norm(nvx, axis=1, keepdims=True) + 1e-20
        ao = oclusion(puntos, Vr, nvx, 72 if nivel == 'alta' else 40)
        ao = suavizar_valor(Fr, ao, len(Vr), 2)
        empaquetar(clave if nivel == 'alta' else clave + '_lod', Vr, Fr, fcr, col, rm, ao, comps, angulo=60 if nivel == 'alta' else 75)

def convertir_motor():
    print(t(), 'motor (vista del autobús)')
    s = open(MOTOR_JS).read(); M = json.loads(s[s.index('{'):s.rindex('}') + 1])
    dec = lambda k, dt: np.frombuffer(base64.b64decode(M[k]), dt)
    V = dec('pos', np.int16).reshape(-1, 3).astype(np.float64) / M['escala']
    C = dec('col', np.uint8).reshape(-1, 3).astype(np.float64)
    Z = dec('zona', np.uint8).astype(np.int64)
    F = dec('idx', np.uint32).reshape(-1, 3).astype(np.int64)
    fc = Z[F[:, 0]]
    W = np.ones((len(V), 1)); RM = np.tile([[110.0, 120.0]], (len(V), 1))
    X = (V[F[:, 0]] + V[F[:, 1]] + V[F[:, 2]]) / 3
    Vr, Fr, fcr, (Csr, Wsr, RMsr) = qem(V, F, fc, [C, W, RM], 22000, 'motor')
    col = Csr / Wsr; rm = RMsr / Wsr
    fn, A = normales_cara(Vr, Fr); nvx = np.zeros((len(Vr), 3))
    # el motor original tiene caras con orientación mezclada: normales sin signo
    for k in range(3): np.add.at(nvx, Fr[:, k], fn * A[:, None])
    nvx /= np.linalg.norm(nvx, axis=1, keepdims=True) + 1e-20
    ao = 0.5 * oclusion(np.concatenate([V, X]), Vr, nvx, 40) + 0.5 * oclusion(np.concatenate([V, X]), Vr, -nvx, 40)
    ao = suavizar_valor(Fr, ao, len(Vr), 2)
    empaquetar('motor_lod', Vr, Fr, fcr, col, rm, np.clip(ao * 1.3, 0, 1), ['z%d' % k for k in range(len(M['zonas']))], consistente=False, angulo=70)

if __name__ == '__main__':
    os.makedirs(os.path.dirname(SALIDA % 'x'), exist_ok=True)
    for k in (sys.argv[1:] or list(MODELOS) + ['motor']):
        convertir_motor() if k == 'motor' else convertir(k)
