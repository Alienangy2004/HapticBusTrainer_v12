import struct, json, numpy as np, io
from PIL import Image
def cargar(path):
    b=open(path,'rb').read()
    l0,_=struct.unpack('<I4s',b[12:20]); J=json.loads(b[20:20+l0])
    off=20+l0; l1,_=struct.unpack('<I4s',b[off:off+8]); BIN=memoryview(b)[off+8:off+8+l1]
    bv=J['bufferViews']
    def acc(i):
        a=J['accessors'][i]; v=bv[a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        dt={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        st=v.get('byteStride')
        arr=np.frombuffer(BIN[o:o+a['count']*n*np.dtype(dt).itemsize],dtype=dt)
        return arr.reshape(-1,n) if n>1 else arr
    pr=J['meshes'][0]['primitives'][0]; at=pr['attributes']
    P=acc(at['POSITION']).astype(np.float64); UV=acc(at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else None
    I=acc(pr['indices']).astype(np.int64).reshape(-1,3)
    mat=J['materials'][pr.get('material',0)] if J.get('materials') else {}
    imgs=[]
    for im in J.get('images',[]):
        v=bv[im['bufferView']]; o=v.get('byteOffset',0); imgs.append(Image.open(io.BytesIO(bytes(BIN[o:o+v['byteLength']]))))
    tex={}
    pbr=mat.get('pbrMetallicRoughness',{})
    def img_of(tinfo):
        if not tinfo: return None
        return imgs[J['textures'][tinfo['index']]['source']]
    tex['base']=img_of(pbr.get('baseColorTexture')); tex['mr']=img_of(pbr.get('metallicRoughnessTexture')); tex['normal']=img_of(mat.get('normalTexture'))
    node=J['nodes'][0]
    return dict(P=P,UV=UV,I=I,tex=tex,node=node,mat=mat)
