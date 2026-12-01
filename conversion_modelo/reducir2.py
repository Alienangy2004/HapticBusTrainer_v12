import struct, json, numpy as np, io, sys, time
from PIL import Image
t0=time.time()
b=open('engine.glb','rb').read()
l0,_=struct.unpack('<I4s',b[12:20]); J=json.loads(b[20:20+l0])
off=20+l0; l1,_=struct.unpack('<I4s',b[off:off+8]); BIN=memoryview(b)[off+8:off+8+l1]
bv=J['bufferViews']
def acc(i):
    a=J['accessors'][i]; v=bv[a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    dt={5126:np.float32,5125:np.uint32}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    arr=np.frombuffer(BIN[o:o+a['count']*n*np.dtype(dt).itemsize],dtype=dt)
    return arr.reshape(-1,n) if n>1 else arr
P=acc(0).astype(np.float64); UV=acc(1).astype(np.float64); NO=acc(2).astype(np.float64); I=acc(3).reshape(-1,3).astype(np.int64)
img=bv[J['images'][0]['bufferView']]
T=np.asarray(Image.open(io.BytesIO(bytes(BIN[img['byteOffset']:img['byteOffset']+img['byteLength']]))).convert('RGB').filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(1.5))).astype(np.float32)
h,w,_=T.shape
def muestra(uv):  # bilineal
    x=(uv[:,0]%1)*(w-1); y=(uv[:,1]%1)*(h-1); x0=np.floor(x).astype(np.int32); y0=np.floor(y).astype(np.int32); x1=np.minimum(x0+1,w-1); y1=np.minimum(y0+1,h-1); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return (T[y0,x0]*(1-fx)*(1-fy)+T[y0,x1]*fx*(1-fy)+T[y1,x0]*(1-fx)*fy+T[y1,x1]*fx*fy)
# color por triángulo = promedio de 4 muestras (3 vértices + centro), ponderado por área
ua,ub,uc=UV[I[:,0]],UV[I[:,1]],UV[I[:,2]]
CT=(muestra(ua)+muestra(ub)+muestra(uc)+2*muestra((ua+ub+uc)/3))/5
A=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)+1e-12
print('colores', round(time.time()-t0,1),'s')
N=int(sys.argv[1])
mn=P.min(0); cell=(P.max(0)-mn).max()/N
q=np.floor((P-mn)/cell).astype(np.int64); key=(q[:,0]*(N+2)+q[:,1])*(N+2)+q[:,2]
uk,inv=np.unique(key,return_inverse=True); nv=len(uk)
cnt=np.bincount(inv).astype(np.float64)
NP=np.stack([np.bincount(inv,weights=P[:,k]) for k in range(3)],1)/cnt[:,None]
NN=np.stack([np.bincount(inv,weights=NO[:,k]) for k in range(3)],1); NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9  # normales originales promediadas
# color por vértice nuevo: promedio ponderado por área de los triángulos que lo tocan
TI=inv[I]
wsum=np.zeros(nv); csum=np.zeros((nv,3))
for k in range(3):
    np.add.at(wsum,TI[:,k],A); 
    for c in range(3): np.add.at(csum[:,c],TI[:,k],A*CT[:,c])
NC=csum/wsum[:,None]
ok=(TI[:,0]!=TI[:,1])&(TI[:,1]!=TI[:,2])&(TI[:,0]!=TI[:,2]); TI=TI[ok]
s=np.sort(TI,1); _,ui=np.unique(s,axis=0,return_index=True); TI=TI[np.sort(ui)]
print('grid',N,'vértices',nv,'triángulos',len(TI), round(time.time()-t0,1),'s')
np.savez('reducido2_%d.npz'%N, N=NN.astype(np.float32), P=NP.astype(np.float32), C=np.clip(NC,0,255).astype(np.uint8), I=TI.astype(np.uint32))
