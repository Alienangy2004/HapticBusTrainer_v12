"""Agrega oclusión ambiental por vértice (campo "ao") a js/modelo_motor.js"""
import json, base64, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from convertir_bus2 import oclusion, suavizar_valor, normales_cara
RUTA = os.environ.get('MOTOR_JS', '../js/modelo_motor.js')
s = open(RUTA).read(); i = s.index('{'); j = s.rindex('}') + 1
M = json.loads(s[i:j])
dec = lambda k, dt: np.frombuffer(base64.b64decode(M[k]), dt)
V = dec('pos', np.int16).reshape(-1, 3).astype(np.float64) / M['escala']
F = dec('idx', np.uint32).reshape(-1, 3).astype(np.int64)
fn, A = normales_cara(V, F); n = np.zeros_like(V)
for k in range(3): np.add.at(n, F[:, k], fn * A[:, None])
n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20
X = (V[F[:, 0]] + V[F[:, 1]] + V[F[:, 2]]) / 3
pts = np.concatenate([V, X])
# caras con orientación mezclada: se promedia la oclusión hacia ambos lados y se queda la mayor
a1 = oclusion(pts, V, n, 64); a2 = oclusion(pts, V, -n, 64)
ao = np.maximum(a1, a2) * 0.75 + np.minimum(a1, a2) * 0.25
ao = suavizar_valor(F, ao, len(V), 2)
print('AO motor: media %.2f, p10 %.2f' % (ao.mean(), np.percentile(ao, 10)))
M['ao'] = base64.b64encode(np.clip(ao * 255, 0, 255).astype(np.uint8).tobytes()).decode()
open(RUTA, 'w').write(s[:i] + json.dumps(M) + s[j:])
