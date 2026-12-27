"""Writes src/render/fit.gen.ts: the measures of every body and head, and of the old standard figure the clothes and hair were made on."""
import json, os, pickle, base64, re, struct
import numpy as np
from heads import rings, depth, ROWS, ANG, DX, DY
from cartoon import spray, BODIES
here=os.path.dirname(os.path.abspath(__file__)); O=here+'/out/'; blob=[]; n=0
def put(a,off=0.):
    global n
    a=np.asarray(a,float).reshape(-1); at=n; blob.append(np.clip(np.round((a+off)*40000),0,65535).astype('<u2')); n+=len(a); return at
r3=lambda q:[round(float(x),4) for x in q]
bodies=[dict(n=s['n'],J={k:r3(v) for k,v in s['J'].items()},y=r3(s['y']),Y=r3(s['Y']),nr=round(s['neckR'],4),nz=round(s['neckZ'],4),fist=r3(s['grip']),up=put(s['ups']),lo=put(s['low']),th=put(s['th']),sh=put(s['sh']),R=put(s['H']),C=put(s['C'],.5)) for s in pickle.load(open(O+'bodies.fit','rb'))]
heads={}
for h in pickle.load(open(O+'heads.fit','rb')): L=h['L']; heads[h['n'][3:]]=dict(crown=round(L['crown'],4),brow=round(L['brow'],4),eye=r3(L['eye']),nose=round(L['nose'],4),mouth=round(L['mouth'],4),mw=round(L['mw'],4),lids=r3(L['lids']),ball=r3(L['ball'][1:]),nz=round(L['neckZ'],4),nr=round(L['neckR'],4),R=put(h['R']),D=put(h['D'],.5))
# the standard heads, straight out of the people pack
ix=json.load(open(O+'people.json')); B=open(O+'people.bin','rb').read()
for k,nm in (('sm','head_m'),('sf','head_f')):
    o,nv,ni,sc=ix[nm]; a=np.frombuffer(B,np.dtype([('p','<i2',3),('r','u1',6)]),nv,o); v=a['p']*sc; f=np.frombuffer(B,'<u2',ni,o+nv*12).reshape(-1,3).astype(int); f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])]
    crown=1.726; P=spray(v,f,150000); R=rings(P,1.345,crown,-.012,ears=(1.45,1.58)); D=depth(v,f,np.linspace(0,.15,DX),np.linspace(1.335,crown-.02,DY)); D=np.where(np.isnan(D),-.05,D); heads[k]=dict(crown=crown,brow=1.605,eye=[.064,1.538,.034,.03],nose=1.487,mouth=1.433,mw=.045,lids=[.155,.155],ball=[.04,.064,1.538,.12],nz=-.01,nr=.065,R=put(R),D=put(D,.5))
w=open(here+'/wardrobe.py').read(); T=[[list(map(float,(q+(0,))[:4])) for q in eval(re.search(k+r'=(\[.*?\])\n',w).group(1))] for k in ('TM','TF')]
data=base64.b64encode(np.concatenate(blob).tobytes()).decode()
import bodies as BM
open(here+'/../../src/render/fit.gen.ts','w').write('// Written by tools/kit/fit.py from the sculpts. Do not edit by hand.\nexport const SIZES = %s as const;\nexport const TRUNK: number[][][] = %s;\nexport interface BodyFit { n: string; J: Record<\'sh\' | \'el\' | \'wr\' | \'hip\' | \'kn\' | \'an\', number[]>; y: number[]; Y: number[]; nr: number; nz: number; fist: number[]; up: number; lo: number; th: number; sh: number; R: number; C: number }\nexport interface HeadFit { crown: number; brow: number; eye: number[]; nose: number; mouth: number; mw: number; lids: number[]; ball: number[]; nz: number; nr: number; R: number; D: number }\nexport const BODY: BodyFit[] = %s;\nexport const HEAD: Record<string, HeadFit> = %s;\nexport const FITS = \'%s\';\n'%(json.dumps(dict(TR=BM.TR,TA=BM.TA,AR=BM.AR,AA=BM.AA,LR=BM.LR,LA=BM.LA,HR=ROWS,HA=ANG,DX=DX,DY=DY)),json.dumps(T),json.dumps(bodies,separators=(',',':')),json.dumps(heads,separators=(',',':')),data))
print('fit',len(bodies),'bodies',len(heads),'heads',len(data)//1024,'kb')
