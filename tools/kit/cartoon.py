"""The cartoon bodies: reads the eight sculpted GLB files, finds their joints, lowers the arms and measures them,
so that the game can bend each one and fit every garment to it. Space is the game's: x sideways, y up, z forward, metres."""
import json, struct, sys, os, math
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); BODIES=['man_thin','man_normal','man_heavy','man_muscular','woman_thin','woman_normal','woman_heavy','woman_curvy']
TALL=1.75
# how far the arms hang from the side, in degrees: a big belly or a big chest needs more room
HANG=dict(man_thin=12,man_normal=15,man_heavy=27,man_muscular=23,woman_thin=12,woman_normal=15,woman_heavy=25,woman_curvy=17)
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
def joints(v,f):
    P=spray(v,f); H=v[:,1].max(); X=np.abs(P[:,0]); y=P[:,1]; d=H/220; J={}
    J['crotch']=y[(X<.006*H)&(y<.6*H)].min()
    rows=np.arange(.3*H,.99*H,d); W=np.array([X[np.abs(y-q)<d].max() for q in rows])
    k=[i for i,q in enumerate(rows) if .74*H<q<.9*H]; i=min(k,key=lambda i:W[i]); J['neckY']=rows[i]; J['neckR']=W[i]; s=np.abs(y-rows[i])<d; J['neckZ']=(P[s,2].max()+P[s,2].min())/2
    # the armpit: the highest row where a gap opens between chest and arm
    for q in rows[::-1]:
        if q>rows[i]: continue
        xs=np.sort(X[np.abs(y-q)<d*.8]); g=np.diff(xs)
        if len(g) and g.max()>.012*H and xs[g.argmax()]>.03*H: J['pitY']=q; J['pitX']=xs[g.argmax()]+g.max()/2; break
    top=max(y[np.abs(X-J['pitX'])<.012*H]); up=(top+J['pitY'])/2
    # the arm's own line, from beyond the armpit to the finger tips
    arm=P[(X>J['pitX']+.012*H)&(y>J['pitY']-.42*H)&(X>J['pitX']+(J['pitY']-y)*.42)]; arm=arm.copy(); arm[:,0]=np.abs(arm[:,0]); tip=arm[arm[:,0].argmax()]; low=arm[arm[:,1]<np.percentile(arm[:,1],3)].mean(0)
    s=np.array([J['pitX'],up,arm[np.abs(arm[:,0]-J['pitX'])<.05*H][:,2].mean()]); ax=low-s; L=np.linalg.norm(ax); ax/=L; t=(arm-s)@ax; bins=np.linspace(0,L,41); C=[]; Rr=[]
    for a,b in zip(bins,bins[1:]):
        q=arm[(t>=a)&(t<b)]; 
        if len(q)<8: C.append(C[-1] if C else s); Rr.append(9); continue
        c=(q.min(0)+q.max(0))/2; C.append(c); Rr.append(np.median(np.linalg.norm((q-c)-((q-c)@ax)[:,None]*ax,axis=1)))
    C=np.array(C); Rr=np.array(Rr); w=24+int(np.argmin(Rr[24:33])); J['wrist']=C[w]; J['tip']=low; J['elbow']=C[int(round(w*.52))]; J['shoulder']=s+ax*.012*H; J['shoulder'][0]-=.008*H
    leg=P[(y<J['crotch'])&(X>.004)]; leg=leg.copy(); leg[:,0]=np.abs(leg[:,0]); mid=lambda q:(lambda r:(r.min(0)+r.max(0))/2)(leg[np.abs(leg[:,1]-q)<d*1.5])
    J['knee']=mid(J['crotch']*.53); J['ankle']=mid(J['crotch']*.13); J['hip']=mid(J['crotch']*.93); J['hip'][1]=J['crotch']+.035*H; J['H']=H; return J
if __name__=='__main__':
    for n in BODIES:
        v,f=load(f'{sys.argv[1]}/{n.replace("_","-")}.glb',SIZE[n]); J=joints(v,f); print(n,{k:(np.round(x,3).tolist() if hasattr(x,'shape') and x.shape else round(float(x),3)) for k,x in J.items()})
