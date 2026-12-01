import numpy as np, base64, json
import sys
from scipy.sparse import coo_matrix, diags
d=np.load(sys.argv[1]); P=d['P'].astype(np.float64); C=d['C'].astype(np.float64); I=d['I'].astype(np.int64)
# ---- suavizado de Taubin (quita bultos sin encoger) y suavizado de color ----
V=len(P); r=np.concatenate([I[:,0],I[:,1],I[:,2],I[:,1],I[:,2],I[:,0]]); c_=np.concatenate([I[:,1],I[:,2],I[:,0],I[:,0],I[:,1],I[:,2]])
Adj=coo_matrix((np.ones(len(r)),(r,c_)),shape=(V,V)).tocsr(); Adj.data[:]=1; L=diags(1/np.maximum(Adj.sum(1).A1,1))@Adj
for _ in range(int(sys.argv[2]) if len(sys.argv)>2 else 8):
    P=P+0.55*(L@P-P); P=P-0.58*(L@P-P)
for _ in range(10): C=0.5*C+0.5*(L@C)
# ---- Materiales limpios en lugar del ruido de la textura ----
lumC=C.mean(1); p_osc,p_cla=np.percentile(lumC,18),np.percentile(lumC,94)
def suave(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
PINTURA=np.array([108,116,126.]); HULE=np.array([38,40,44.]); ALUMINIO=np.array([196,200,206.])
t_osc=1-suave(lumC,p_osc-14,p_osc+10); t_cla=suave(lumC,p_cla-8,p_cla+12)
var=((lumC-lumC.mean())/lumC.std()).clip(-2,2)[:,None]*5   # variación muy ligera para que no se vea plano
C=PINTURA*(1-t_osc[:,None])+HULE*t_osc[:,None]; C=C*(1-t_cla[:,None])+ALUMINIO*t_cla[:,None]; C=C+var
C=np.clip(C,0,255).astype(np.uint8)
c=(P.min(0)+P.max(0))/2; s=2.6/(P.max(0)-P.min(0)).max(); P=(P-c)*s
lum=lumC.copy()  # brillo original (suavizado) para ubicar banda y tuberías
# normales por vértice
a,b,cc=P[I[:,0]],P[I[:,1]],P[I[:,2]]
N=d['N'].astype(np.float64)
for _ in range(3): N=L@N  # suavizar normales
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
# ---- Zonas por triángulo (centroide) ----
ZONAS=["Bloque del motor","Tapa de válvulas y culata","Cárter","Frente: poleas, banda y bomba de agua","Carcasa del volante","Costado derecho: tubería del turbo","Costado izquierdo del bloque"]
G=(a+b+cc)/3
z=np.zeros(len(I),dtype=np.int64)
z[G[:,2]<-0.38]=6; z[G[:,2]>0.42]=5; z[G[:,1]<-0.62]=2; z[G[:,1]>0.62]=1; z[G[:,0]>0.88]=4; z[G[:,0]<-0.92]=3
print('triángulos por zona',np.bincount(z,minlength=7).tolist())
# duplicar vértices por zona
clave=I*8+z[:,None]; uk,inv=np.unique(clave.ravel(),return_inverse=True)
v_orig=uk//8; v_zona=uk%8
P2=P[v_orig]; C2=C[v_orig]; I2=inv.reshape(-1,3)
centros=[P[I[z==k]].reshape(-1,3).mean(0).round(3).tolist() for k in range(7)]
# ---- Anclas de las fallas ----
def cercano(mask, objetivo):
    idx=np.where(mask)[0]; j=idx[np.argmin(np.linalg.norm(P[idx]-objetivo,axis=1))]; return j
tub=(lum>np.percentile(lum,92))&(P[:,2]>0.4)&(P[:,1]>0.0)
j_m=cercano(tub,np.array([0.4,0.6,0.85]))
j_u=cercano(tub&(P[:,1]<0.45)&(P[:,0]>0.0),np.array([0.6,0.25,0.75]))
j_f=cercano((np.abs(P[:,0]-0.15)<0.12)&(np.abs(P[:,1]+0.3)<0.12),np.array([0.15,-0.3,-1.5]))
banda=(lum<np.percentile(lum[P[:,0]<-1.08],25))&(P[:,0]<-1.08)
j_b=cercano(banda&(P[:,1]>-0.1)&(P[:,1]<0.5),np.array([-1.3,0.25,0.1]))
cerca=np.where(banda)[0]; cerca=cerca[np.linalg.norm(P[cerca]-P[j_b],axis=1)<0.45]
rng=np.random.default_rng(3); muestras=P[rng.choice(cerca,size=min(10,len(cerca)),replace=False)]
anc=lambda j: {"p":P[j].round(3).tolist(),"n":N[j].round(3).tolist()}
anclas={"manguera":anc(j_m),"brida":anc(j_u),"filtro_aceite":anc(j_f),"banda":anc(j_b),"banda_puntos":muestras.round(3).tolist()}
print(json.dumps(anclas))
q=np.round(P2*8000).astype(np.int16)
B=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
js=("/* Modelo 3D del motor: engine.glb (6.5 M triángulos) reducido a %d triángulos por agrupación de vértices.\n"
    "   Color tomado de la textura original. Dividido en zonas para el desarmado aproximado.\n"
    "   Generado con conversion_modelo/preparar2.py */\n"%len(I2))
js+="const MODELO_MOTOR = "+json.dumps({"escala":8000,"nVert":len(P2),"nTri":len(I2),"zonas":ZONAS,"centros":centros,"anclas":anclas,
     "pos":B(q),"col":B(C2.astype(np.uint8)),"zona":B(v_zona.astype(np.uint8)),"idx":B(I2.astype(np.uint32))},ensure_ascii=False)+";\n"
open('../js/modelo_motor.js','w').write(js)
print('vértices',len(P2),'triángulos',len(I2),'tamaño JS',len(js)//1024,'KB')
