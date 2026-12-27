"""Reads the sculpted GLB files of the cartoon people (plain, uncompressed ones)."""
import json, struct, os
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); BODIES=['man_thin','man_normal','man_heavy','man_muscular','woman_thin','woman_normal','woman_heavy','woman_curvy']
TALL=1.75
SIZE=dict(man_thin=1.05,man_normal=1,man_heavy=.97,man_muscular=1.03,woman_thin=1.04,woman_normal=1,woman_heavy=.96,woman_curvy=1)
def glb(path):
    b=open(path,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); B=b[28+l:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; T={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
        w=np.dtype(T).itemsize*k; s=v.get('byteStride',w); return np.array([np.frombuffer(B,T,k,o+n*s) for n in range(a['count'])])
    p=j['meshes'][0]['primitives'][0]; return acc(p['attributes']['POSITION']).astype(float),acc(p['indices']).reshape(-1,3).astype(int)
def load(path,k):
    v,f=glb(path); v=np.stack([-v[:,2],v[:,1],v[:,0]],1); q=np.round(v,6); u,i,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); v=v[i]; f=inv.reshape(-1)[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    v[:,1]-=v[:,1].min(); return v*TALL*k/v[:,1].max(),f
def spray(v,f,n=160000,seed=1):
    """Even dots all over the skin: easier to measure than triangles."""
    r=np.random.default_rng(seed); a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1); i=r.choice(len(f),n,p=A/A.sum()); s=np.sqrt(r.random(n))[:,None]; t=r.random(n)[:,None]; return a[i]*(1-s)+b[i]*s*(1-t)+c[i]*s*t
