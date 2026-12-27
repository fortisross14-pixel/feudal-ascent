"""Hair and beards, sculpted as soft solid locks: every style is a volume (a close cap, locks laid along the skull, curls,
plaits) melted together, meshed, thinned, and shaded from the thick sculpt. Needs: pip install bpy scikit-image, and heads.py run first.
Men's styles are made on head m7, women's on w6; the game bends them onto everyone else."""
import math, os, sys, json, pickle
import numpy as np
from skimage.measure import marching_cubes
from meshes import thin, soft, shade, pack
here=os.path.dirname(os.path.abspath(__file__)); O=here+'/out/'
RINGS={h['n'][3:]:h for h in pickle.load(open(O+'heads.fit','rb'))}
import re
MATS=eval(re.search(r'MATS = (\[.*?\])',open(here+'/lib.py').read()).group(1))
HAIR=MATS.index('hair'); TEAM=MATS.index('team')
rad=math.radians
def ease(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
class Skull:
    """How far the head reaches in every direction from its middle, ears and nose left out."""
    def __init__(s,n):
        h=RINGS[n]; s.L=h['L']; s.D=h['D']; R=h['R']; s.C=np.array([0,1.56,-.012]); cr=s.L['crown']; s.naz,s.nel=72,49; T=np.zeros((s.nel,s.naz)); ro,an=R.shape
        def ring(y,t): u=min(max((y-1.345)/(cr-1.345),0),1)*(ro-1); i=min(ro-2,int(u)); f=u-i; a=(t/(2*math.pi)*an)%an; j=int(a)%an; g=a-int(a); k=(j+1)%an; return (R[i,j]*(1-g)+R[i,k]*g)*(1-f)+(R[i+1,j]*(1-g)+R[i+1,k]*g)*f
        for e in range(s.nel):
            el=-math.pi/2+math.pi*e/(s.nel-1)
            for a in range(s.naz):
                az=a/s.naz*2*math.pi; r=.02
                while r<.26:
                    y=s.C[1]+r*math.sin(el); q=r*math.cos(el)
                    if y>cr or y<1.345 or q>ring(y,math.pi/2-az): break
                    r+=.002
                T[e,a]=r
        for a in range(s.naz): # the crown is a dome, not the flat top of the table
            i0=int(round((rad(46)+math.pi/2)/math.pi*(s.nel-1))); r0=T[i0,a]; top=cr-s.C[1]
            for e in range(i0,s.nel): el=-math.pi/2+math.pi*e/(s.nel-1); u=(el-rad(46))/rad(44); T[e,a]=r0+(top-r0)*(3*u*u-2*u*u*u)
        for _ in range(2): T=(np.roll(T,1,1)+2*T+np.roll(T,-1,1))/4; T[1:-1]=(T[:-2]+2*T[1:-1]+T[2:])/4
        T[-1]=T[-1].mean(); T[0]=T[0].mean(); s.T=T
    def reach(s,az,el):
        a=(az/(2*math.pi)*s.naz)%s.naz; e=np.clip((el+math.pi/2)/math.pi*(s.nel-1),0,s.nel-1.001); i=e.astype(int); j=a.astype(int)%s.naz; f=e-i; g=a-a.astype(int); k=(j+1)%s.naz; T=s.T; return (T[i,j]*(1-g)+T[i,k]*g)*(1-f)+(T[i+1,j]*(1-g)+T[i+1,k]*g)*f
    def polar(s,P): q=P-s.C; r=np.linalg.norm(q,axis=-1)+1e-9; return np.arctan2(q[...,0],q[...,2]),np.arcsin(np.clip(q[...,1]/r,-1,1)),r
    def at(s,az,el,off=0): a,e=np.array([rad(az)]),np.array([rad(el)]); r=float(s.reach(a,e)[0])+off; return s.C+r*np.array([math.sin(rad(az))*math.cos(rad(el)),math.sin(rad(el)),math.cos(rad(az))*math.cos(rad(el))])
    def on(s,az,y,off=0):
        """The skin at this height."""
        lo,hi=-80,89
        for _ in range(24):
            m=(lo+hi)/2
            if s.at(az,m)[1]<y: lo=m
            else: hi=m
        return s.at(az,lo,off)
    def face(s,x,y,off=0):
        D=s.D; u=min(abs(x)/.15,1)*(D.shape[1]-1); w=min(max((y-1.335)/(s.L['crown']-.02-1.335),0),1)*(D.shape[0]-1); i=min(D.shape[1]-2,int(u)); j=min(D.shape[0]-2,int(w)); f,g=u-i,w-j; return np.array([x,y,(D[j,i]*(1-f)+D[j,i+1]*f)*(1-g)+(D[j+1,i]*(1-f)+D[j+1,i+1]*f)*g+off])
SK={'m':Skull('m7'),'f':Skull('w6')}
class Hair:
    def __init__(s,n,sex='m',low=1.3,tris=1100,d=.0045,wide=.27,mat=None):
        s.n,s.k,s.tris,s.d,s.mat=n,SK[sex],tris,d,mat if mat is not None else HAIR; s.lo=np.array([-wide,low,-.32]); hi=np.array([wide,1.84,.24]); s.N=np.ceil((hi-s.lo)/d).astype(int); ax=[s.lo[i]+np.arange(s.N[i])*d for i in range(3)]; s.ax=ax; s.F=np.full(s.N,.05); s.rng=np.random.default_rng(sum(map(ord,n))); s.P=None
    def grid(s):
        if s.P is None: s.P=np.stack(np.meshgrid(*s.ax,indexing='ij'),-1); s.az,s.el,s.r=s.k.polar(s.P); s.sd=s.r-s.k.reach(s.az,s.el)
        return s.P
    def shell(s,th,line,k=.007,upto=None,soft=.006):
        """A close cap: th thick, above a hairline given as (direction, height) from the front round to the back."""
        P=s.grid(); a=np.abs(np.degrees(s.az)); Y=np.interp(a,[q[0] for q in line],[q[1] for q in line]); d=smax(s.sd-th,(Y-P[...,1])*.8,k)
        if upto is not None: d=smax(d,(P[...,1]-upto)*.8,k)
        s.F=smin(s.F,d,soft); return s
    def lock(s,pts,w,h,ends=(.5,.15),k=.004,n=14):
        """One soft strand along pts, w wide and h thick, lying flat on the head."""
        p=np.array([np.asarray(q,float) for q in pts]); m=len(p); t=np.linspace(0,m-1-1e-9,n); i=t.astype(int); f=(t-i)[:,None]; g=lambda j:p[np.clip(j,0,m-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); X=.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3); u=np.linspace(0,1,n); S=np.minimum(1,np.minimum(ends[0]+(1-ends[0])*ease(u,0,.32),ends[1]+(1-ends[1])*(1-ease(u,.45,1.0)**1.4)))
        lo=np.maximum(0,np.floor((X.min(0)-w-.012-s.lo)/s.d).astype(int)); hi=np.minimum(s.N,np.ceil((X.max(0)+w+.012-s.lo)/s.d).astype(int)+1)
        if (hi<=lo).any(): return s
        sl=tuple(slice(a,b) for a,b in zip(lo,hi)); P=np.stack(np.meshgrid(*[s.ax[j][sl[j]] for j in range(3)],indexing='ij'),-1); best=np.full(P.shape[:3],9.)
        for j in range(n-1):
            A,B=X[j],X[j+1]; T=B-A; L=np.linalg.norm(T)
            if L<1e-6: continue
            T=T/L; M=(A+B)/2; out=M-np.array([0,min(M[1],s.k.C[1]),s.k.C[2]]); N=out-T*(out@T); ln=np.linalg.norm(N); N=N/ln if ln>1e-5 else np.array([0,0,1.]); W=np.cross(T,N); q=P-A; z=np.clip((q@T)/L,0,1); r=S[j]*(1-z)+S[j+1]*z; e=q-(z*L)[...,None]*T; bb,nn,tt=e@W,e@N,e@T; o=np.sqrt((bb/(w*r))**2+(nn/(h*r))**2+(tt/(min(w,h)*r+1e-4))**2); best=np.minimum(best,(o-1)*min(w,h)*r)
        s.F[sl]=smin(s.F[sl],best,k); return s
    def both(s,f,*a,**k):
        """Do it on the right, and mirrored on the left."""
        for g in (1,-1): f(g,*a,**k)
        return s
    def ball(s,c,r,k=.004):
        c=np.asarray(c,float); r=np.asarray(r if np.ndim(r) else [r]*3,float); lo=np.maximum(0,np.floor((c-r-.012-s.lo)/s.d).astype(int)); hi=np.minimum(s.N,np.ceil((c+r+.012-s.lo)/s.d).astype(int)+1); sl=tuple(slice(a,b) for a,b in zip(lo,hi)); P=np.stack(np.meshgrid(*[s.ax[j][sl[j]] for j in range(3)],indexing='ij'),-1); o=np.sqrt((((P-c)/r)**2).sum(-1)); s.F[sl]=smin(s.F[sl],(o-1)*r.min(),k); return s
    def plait(s,pts,r,n,end=.75):
        """Lobes that cross over each other, left and right."""
        p=np.array([np.asarray(q,float) for q in pts]); seg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; at=lambda u:np.array([np.interp(u*seg[-1],seg,p[:,i]) for i in range(3)])
        for i in range(n):
            u=i/n; c=at(u); q=at(min(1,u+1.7/n)); T=q-c; T/=np.linalg.norm(T)+1e-9; out=c-np.array([0,min(c[1],s.k.C[1]),s.k.C[2]]); N=out-T*(out@T); N/=np.linalg.norm(N)+1e-9; W=np.cross(T,N); g=1 if i%2 else -1; z=r*(1-(1-end)*u); s.lock([c+W*g*z*.75-N*z*.1,(c*.55+q*.45)+W*g*z*.42+N*z*.42,q-W*g*z*.3+N*z*.05],z*.82,z*.62,(.55,.5),.0025,7)
        return s
    def mesh(s):
        s.grid(); F=s.F; v,f,_,_=marching_cubes(np.pad(F,1,constant_values=.05),0,spacing=(s.d,)*3,gradient_direction='ascent'); v=v-s.d+s.lo; f=f.astype(int); vol=(np.cross(v[f[:,0]],v[f[:,1]])*v[f[:,2]]).sum(); f=f[:,::-1] if vol<0 else f
        # one gentle pass of smoothing takes the grid out of the surface
        E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]])
        for lam in (.6,-.62,.6,-.62,.55): a=np.zeros_like(v); c=np.zeros(len(v)); np.add.at(a,E[:,0],v[E[:,1]]); np.add.at(c,E[:,0],1); v=v+(a/c[:,None]-v)*lam
        az,el,r=s.k.polar(v); hid=(r-s.k.reach(az,el)<-.006)&(v[:,1]>1.36); F2=f[~hid[f].all(1)]; used=np.unique(F2); re=-np.ones(len(v),int); re[used]=np.arange(len(used)); v,f=v[used],re[F2]
        # crumbs out
        lab=np.arange(len(v))
        while True:
            m=lab[f].min(1); new=lab.copy(); np.minimum.at(new,f.reshape(-1),np.repeat(m,3)); new=new[new]
            if (new==lab).all(): break
            lab=new
        cnt=np.bincount(lab[f[:,0]],minlength=len(v)); f=f[cnt[lab[f[:,0]]]>60]; used=np.unique(f); re=-np.ones(len(v),int); re[used]=np.arange(len(used)); v,f=v[used],re[f]
        lv,lf=thin(v,f,np.ones(len(v)),s.tris); nn=soft(lv,v,f,.02); ao=shade(lv,nn,v,f,.05,40)*.94+.06; return dict(n=s.n,v=lv,nn=nn,ao=ao,mat=np.full(len(lv),s.mat),f=lf)
def join(n,*p):
    b=0; F=[]
    for q in p: F.append(q['f']+b); b+=len(q['v'])
    return dict(n=n,**{k:np.concatenate([q[k] for q in p]) for k in ('v','nn','ao','mat')},f=np.concatenate(F))
S={}
def style(f): S[f.__name__]=f; return f
# hairlines: height by direction, from the forehead (0) past the temple (60), sideburn (78) and ear (95) to the nape (180)
ML=[(0,1.652),(24,1.66),(42,1.652),(56,1.62),(66,1.565),(76,1.512),(84,1.515),(91,1.578),(108,1.575),(122,1.5),(145,1.435),(180,1.42)]
FL=[(0,1.698),(12,1.69),(28,1.667),(44,1.632),(56,1.598),(68,1.556),(78,1.535),(90,1.576),(108,1.575),(122,1.5),(145,1.435),(180,1.42)]
RING=[(0,1.8),(60,1.8),(66,1.6),(74,1.52),(83,1.51),(91,1.572),(108,1.57),(122,1.49),(145,1.43),(180,1.42)]
def nape(h,n=7,y=1.43,off=.012,w=.034,t=.016,a0=116,wig=.01,top=30):
    k=h.k
    for i in range(n): az=a0+(360-2*a0)*i/(n-1); h.lock([k.at(az,top,off*.6),k.at(az,2,off+.004),k.on(az,y+.03,off),k.on(az*.97+180*.03,y-(i%2)*wig,off*.3)],w,t,(.5,.2))
def back(h,n=5,span=46,lift=.026,w=.034,t=.02,el=38,to=22,k0=1.75):
    """Locks combed from the forehead over the top."""
    k=h.k
    for i in range(n): u=(i-(n-1)/2)/((n-1)/2); az=u*span; h.lock([k.at(az,el-abs(u)*4,.004),k.at(az*1.05,el+16,lift),k.at(az*1.5,72,lift*1.35),k.at(180-math.copysign(max(8,(180-abs(az)*2.6)*.35),-u if u else 1)*(-1),62,lift*.7),k.at(180+u*42 if u else 180,to,.008)],w,t,(.45,.25))
@style
def hair_crop():
    h=Hair('hair_crop',tris=800); k=h.k; h.shell(.011,ML)
    for i in range(7): u=(i-3)/3; az=u*50; h.lock([k.at(az*1.3,74,.008),k.at(az*1.08,54,.013),k.at(az,39-abs(u)*5,.005)],.022,.011,(.4,.35))
    for g in (1,-1):
        for i in range(5): az=g*(66+i*26); h.lock([k.at(az,56,.008),k.at(az+g*4,30,.012),k.at(az+g*6,12 if i else 4,.004)],.03,.01,(.4,.3))
    return h
@style
def hair_short():
    h=Hair('hair_short',tris=1100); k=h.k; h.shell(.012,ML); back(h,5,40,.026,.036,.021)
    for g in (1,-1):
        h.lock([k.at(g*56,34,.006),k.at(g*82,44,.02),k.at(g*122,34,.016),k.at(g*150,14,.005)],.034,.015); h.lock([k.at(g*72,18,.006),k.at(g*96,24,.014),k.at(g*130,10,.012),k.at(g*152,-8,.004)],.03,.013)
    h.lock([k.at(-14,40,.008),k.at(-4,58,.04),k.at(24,70,.036),k.at(50,62,.012)],.032,.02); nape(h,5,1.44,.008,.036,.012,128); return h
@style
def hair_swept():
    h=Hair('hair_swept',tris=1200); k=h.k; h.shell(.013,ML)
    for i in range(6): u=i/5; f=k.at(-38-u*62,44+u*18-u*u*24,.004); h.lock([f,k.at(-16-u*90,66+u*10-u*u*8,.034),k.at(36+u*42,64-u*6,.036),k.at(58+u*58,30-u*8,.022),k.at(68+u*74,6-u*12,.006)],.034,.021,(.4,.18))
    for i in range(3): h.lock([k.at(-44-i*30,42-i*2,.004),k.at(-64-i*28,26,.014),k.at(-80-i*30,6-i*6,.004)],.034,.013)
    nape(h,6,1.43,.012,.036,.015); return h
@style
def hair_bowl():
    h=Hair('hair_bowl',tris=1000); k=h.k; line=[(0,1.618),(50,1.61),(80,1.565),(110,1.545),(150,1.52),(180,1.515)]; h.shell(.02,line,.01)
    for i in range(17): az=i*360/17; y=float(np.interp(abs((az+180)%360-180),[q[0] for q in line],[q[1] for q in line])); h.lock([k.at(az,84,.014),k.at(az,58,.024),k.on(az,y+.045,.03),k.on(az,y-.006,.022)],.036,.017,(.3,.72))
    return h
@style
def hair_mop():
    h=Hair('hair_mop',tris=1300); k=h.k; h.shell(.018,ML); R=h.rng
    for j,(el,n,L) in enumerate(((66,7,34),(40,11,30),(16,12,26))):
        for i in range(n):
            az=(i+j*.5)*360/n+R.uniform(-7,7); s=R.choice([-1,1])*R.uniform(8,20); a=abs((az+180)%360-180)
            if a<64 and el<20: continue
            e1=max(el-L,33 if a<50 else -8 if a<112 else -40); h.lock([k.at(az,min(86,el+16),.014),k.at(az+s*.3,el,.036),k.at(az+s,(el+e1)/2,.032),k.at(az+s*1.7,e1,.01 if a<50 else .018)],.032,.02,(.4,.12))
    return h
@style
def hair_long():
    h=Hair('hair_long',low=1.18,tris=1400); k=h.k; h.shell(.013,ML)
    def side(g):
        for i in range(4): u=i/3; h.lock([k.at(g*3,46+u*42,.008),k.at(g*(40+u*50),52+u*4,.026),k.at(g*(72+u*42),22,.02),k.at(g*(96+u*40),-6,.024),[g*(.152-u*.035),1.42,-.05-u*.045],[g*(.158-u*.05),1.33,-.045-u*.05],[g*(.135-u*.05),1.235-.01*(i%2),-.04-u*.05]],.034,.021,(.4,.14),n=18)
        h.lock([k.at(g*5,40,.006),k.at(g*34,48,.024),k.at(g*62,26,.012),k.at(g*88,18,.016),k.at(g*110,0,.02)],.028,.016)
    h.both(side)
    for i in range(3): x=(i-1)*.055; h.lock([k.at(180+(1-i)*22,60,.012),k.at(180+(1-i)*24,14,.02),[x,1.42,-.135],[x*1.05,1.32,-.13],[x*.9,1.225,-.115]],.038,.02,(.5,.2))
    return h
@style
def hair_curly():
    h=Hair('hair_curly',tris=1500); k=h.k; h.shell(.014,ML); n=95; R=h.rng
    for i in range(n):
        y=1-(i+.5)/n*1.5; el=math.degrees(math.asin(y)); az=(i*137.508)%360; a=abs((az+180)%360-180); p=k.at(az,el)
        if p[1]>np.interp(a,[q[0] for q in ML],[q[1] for q in ML])+.012: h.ball(k.at(az,el,.02),R.uniform(.024,.033),.0035)
    return h
def horseshoe(h,off=.013):
    k=h.k; h.shell(.011,RING,upto=1.625)
    for g in (1,-1):
        for i in range(4): az=g*(74+i*30); h.lock([k.at(az-g*8,20,.004),k.at(az+g*6,10,off),k.at(az+g*16,-6 if i else 2,off),k.at(az+g*22,-22 if i>1 else -8,.004)],.028,.013)
@style
def hair_bald():
    h=Hair('hair_bald',tris=620); horseshoe(h); nape(h,5,1.435,.009,.034,.012,136,top=8); return h
@style
def hair_thin():
    h=Hair('hair_thin',tris=800); k=h.k; horseshoe(h)
    for i in range(5): u=i/4; h.lock([k.at(-78-u*22,30,.004),k.at(-40-u*80,62+u*6,.008),k.at(38+u*66,66,.008),k.at(74+u*26,34,.003)],.012,.008,(.5,.3))
    nape(h,5,1.435,.009,.034,.012,136,top=8); return h
@style
def hair_tonsure():
    h=Hair('hair_tonsure',tris=900); k=h.k; L=[(0,1.635),(50,1.625),(66,1.58),(76,1.52),(84,1.52),(91,1.575),(108,1.57),(122,1.49),(180,1.43)]; h.shell(.014,L,upto=1.683)
    for i in range(19): az=i*360/19; a=abs((az+180)%360-180); y=max(np.interp(a,[q[0] for q in L],[q[1] for q in L]),1.5); h.lock([k.on(az,1.688,.004),k.on(az,(1.675+y)/2,.024),k.on(az,y-.004,.01)],.031,.015,(.55,.4))
    return h
@style
def hair_tail():
    h=Hair('hair_tail',low=1.2,tris=1200); k=h.k; h.shell(.012,ML); knot=k.at(180,-8,.022)
    for i in range(9): u=(i-4)/4; az=u*62; h.lock([k.at(az,36-abs(u)*16,.004),k.at(az*1.25,58-abs(u)*26,.018),k.at(180-(180-abs(az)*1.75)*.42 if u>=0 else -180+(180-abs(az)*1.75)*.42,46-abs(u)*34,.015),knot],.03,.014,(.45,.45))
    x,y,z=knot; h.lock([knot,[0,y-.02,z-.035],[.006,y-.12,z-.04],[0,y-.24,z-.012],[0,y-.3,z]],.036,.03,(.6,.12)); h.lock([knot,[.012,y-.03,z-.03],[.024,y-.13,z-.026],[.012,y-.25,z]],.022,.022,(.6,.12)); r=Hair('t','m',d=.004,tris=120,mat=TEAM); r.ball([x,y-.004,z-.012],[.034,.017,.032]); return h,r
@style
def hair_under():
    h=Hair('hair_under',tris=700); horseshoe(h); nape(h,7,1.42,.012,.034,.014,118,top=10); return h
# ── women
def parted(h,n=5,lift=.024,line=FL,end=(150,-14),w=.033,x=3.5,th=.007,wave=0):
    """Combed down from a middle parting to the back of the head."""
    k=h.k; h.shell(th,line)
    def side(g):
        for i in range(n): u=i/(n-1); h.lock([k.at(g*x if u<.75 else g*(180-x),42+u*62 if u<.75 else 88-(u-.75)*110,.006),k.at(g*(34+u*68),48+u*10-u*u*8,lift),k.at(g*(64+u*62),24+u*6,lift*.9),k.at(g*(100+u*44),8-u*2,lift*.8),k.at(g*end[0],end[1],.01)],w,.019,(.35,.3),.003)
    h.both(side); return k
@style
def hair_loose():
    h=Hair('hair_loose','f',low=1.06,tris=1500); k=h.k; h.shell(.008,FL)
    def side(g):
        for i in range(5): u=i/4; s=1 if i%2 else -1; h.lock([k.at(g*2,44+u*44,.007),k.at(g*(36+u*54),50+u*6,.026),k.at(g*(66+u*52),20,.022),k.at(g*(84+u*56),-8,.026+.006*s),[g*(.146-u*.045+.008*s),1.4,-.0-u*.09],[g*(.152-u*.055-.01*s),1.28,.012-u*.1],[g*(.138-u*.05+.01*s),1.17,.02-u*.1],[g*(.12-u*.05),1.1+.012*(i%2),.03-u*.1]],.034,.023,(.4,.14),n=20)
    h.both(side)
    for i in range(3): x=(i-1)*.05; h.lock([k.at(180+(1-i)*20,60,.01),k.at(180+(1-i)*24,10,.02),[x,1.4,-.135],[x*1.2,1.27,-.14],[x*.9,1.12,-.12]],.038,.021,(.5,.18))
    return h
@style
def hair_sleek():
    h=Hair('hair_sleek','f',low=1.06,tris=1300); k=parted(h,5,.02,end=(140,-24))
    for i in range(6): u=(i-2.5)/2.5; a=180-u*62; p=k.at(a,-20,.014); h.lock([k.at(a,24,.008),p,[p[0]*.96,1.36,p[2]*.94-.01],[p[0]*.9,1.22,p[2]*.92-.008],[p[0]*.86,1.085,p[2]*.9]],.036,.017,(.5,.5))
    return h
@style
def hair_plait():
    h=Hair('hair_plait','f',low=.86,tris=1500); k=parted(h,5,.02,end=(168,-24)); h.lock([k.at(150,6,.01),k.at(178,-16,.02),k.at(-150,-24,.02),[-.118,1.415,-.055],[-.13,1.36,.0]],.04,.024,(.4,.6))
    h.plait([[-.125,1.385,-.02],[-.134,1.31,.035],[-.128,1.2,.075],[-.12,1.06,.085],[-.118,.955,.085]],.034,11,.72); h.lock([[-.118,.95,.085],[-.118,.915,.087],[-.117,.875,.085]],.021,.02,(.6,.12)); r=Hair('t','f',low=.85,d=.0045,tris=110,mat=TEAM); r.ball([-.118,.952,.085],[.024,.012,.023]); return h,r
@style
def hair_twin():
    h=Hair('hair_twin','f',low=.93,tris=1700); k=parted(h,5,.02,end=(118,-16)); r=Hair('t','f',low=.9,d=.0045,tris=200,mat=TEAM)
    def side(g): h.lock([k.at(g*170,30,.008),k.at(g*146,-2,.018),k.at(g*120,-18,.02),[g*.128,1.42,-.015]],.036,.018); h.plait([[g*.13,1.425,-.025],[g*.138,1.34,.02],[g*.128,1.22,.07],[g*.12,1.1,.08],[g*.118,1.03,.08]],.029,10,.75); h.lock([[g*.118,1.03,.08],[g*.118,.995,.082],[g*.117,.955,.08]],.018,.017,(.6,.12)); r.ball([g*.118,1.03,.08],[.021,.011,.02])
    h.both(side); return h,r
@style
def hair_bun():
    h=Hair('hair_bun','f',tris=1300); k=h.k; h.shell(.0125,FL); knot=k.at(180,34,.03)
    for i in range(11): u=(i-5)/5; az=u*66; h.lock([k.at(az,40-abs(u)*20,.004),k.at(az*1.2,60-abs(u)*24,.022),k.at(math.copysign(180-(180-abs(az)*1.6)*.4,u) if u else 180,62-abs(u)*38,.016),knot],.029,.014,(.45,.5))
    for i in range(6): a=180+(i-2.5)*24; h.lock([k.on(a,1.43,.004),k.at(a*.6+72,-4,.014),knot],.03,.013,(.3,.5))
    c=knot+np.array([0,.006,-.02]); h.ball(c,[.058,.055,.045],.003)
    for i in range(7): a=i/7*2*math.pi; b=a+1.5; h.lock([c+np.array([math.cos(a)*.058,math.sin(a)*.055,-.008]),c+np.array([math.cos(a+.8)*.044,math.sin(a+.8)*.042,-.036]),c+np.array([math.cos(b)*.012,math.sin(b)*.012,-.05])],.02,.014,(.6,.4))
    return h
@style
def hair_crown():
    h=Hair('hair_crown','f',tris=1700); k=parted(h,5,.018,end=(172,-20)); nape(h,5,1.43,.01,.036,.013,136); h.plait([k.at(a,46-14*(1-math.cos(rad(a)))/2,.024) for a in np.linspace(0,360,25)],.027,21,1); return h
@style
def hair_coils():
    h=Hair('hair_coils','f',tris=1600); k=parted(h,5,.02,end=(104,2)); nape(h,5,1.43,.01,.036,.013,136)
    def side(g):
        c=k.at(g*96,-4,.03); h.ball(c,[.026,.05,.05],.003)
        for i in range(9): a=i/9*2*math.pi; q=lambda t,r,o:c+np.array([g*o,math.cos(t)*r,math.sin(t)*r]); h.lock([q(a,.056,.0),q(a+.5,.05,.017),q(a+1.1,.034,.026)],.019,.013,(.6,.5))
        h.ball(c+np.array([g*.022,0,0]),[.012,.022,.022],.003)
    h.both(side); return h
@style
def hair_bob():
    h=Hair('hair_bob','f',tris=1300); k=h.k; line=[(0,1.612),(40,1.605),(54,1.58),(62,1.42),(90,1.41),(180,1.41)]; h.shell(.018,line,.012)
    for i in range(7): u=(i-3)/3; az=u*44; h.lock([k.at(az*.8,80,.012),k.at(az,58,.026),k.on(az,1.655,.026),k.on(az,1.604+abs(u)*.004,.014)],.024,.014,(.35,.6))
    def side(g):
        for i in range(6): az=g*(60+i*23); p=k.on(az,1.5,.03); h.lock([k.at(az,78,.012),k.at(az,40,.028),p,[p[0]*1.0,1.44,p[2]],[p[0]*.88,1.395,p[2]*.9+.004]],.034,.021,(.35,.5))
    h.both(side); return h
@style
def hair_ftail():
    h=Hair('hair_ftail','f',low=1.16,tris=1300); k=h.k; h.shell(.0125,FL); knot=k.at(180,48,.022)
    for i in range(11): u=(i-5)/5; az=u*68; h.lock([k.at(az,40-abs(u)*22,.004),k.at(az*1.2,60-abs(u)*24,.018),k.at(math.copysign(180-(180-abs(az)*1.6)*.4,u) if u else 180,66-abs(u)*34,.014),knot],.029,.013,(.45,.45))
    for i in range(6): a=180+(i-2.5)*24; h.lock([k.on(a,1.43,.004),k.at(a*.6+72,4,.013),knot],.031,.013,(.3,.4))
    x,y,z=knot
    for i in range(3): s=(i-1)*.022; h.lock([knot,[s*.8,y+.02,z-.05],[s*1.4,y-.06,z-.085],[s*1.2,y-.2,z-.07],[s*.6,y-.36+abs(s),z-.03]],.03,.024,(.55,.1),n=18)
    r=Hair('t','f',d=.0045,tris=110,mat=TEAM); r.ball([x,y+.008,z-.016],[.032,.03,.018]); return h,r
@style
def hair_underf():
    h=Hair('hair_underf','f',low=1.1,tris=1000); k=h.k; h.shell(.013,RING,upto=1.625)
    def side(g):
        for i in range(4): u=i/3; h.lock([k.at(g*(66+u*66),20,.008),k.at(g*(78+u*62),-6,.02),[g*(.14-u*.045),1.4,.0-u*.09],[g*(.146-u*.05),1.28,.01-u*.1],[g*(.12-u*.04),1.15,.02-u*.1]],.034,.021,(.5,.16))
    h.both(side); return h
# ── beards, on the same head
def chops(h,th=.012,cheek=0,back=82,low=None):
    """Cheeks and jaw, up to the sideburns, with the mouth left free."""
    P=h.grid(); a=np.abs(np.degrees(h.az)); L=h.k.L; top=np.interp(a,[0,16,28,44,60,72,back,back+6],[L['mouth']-.016,L['mouth']-.012,L['mouth']+.012+cheek,L['mouth']+.03+cheek,1.49+cheek,1.535,1.56,1.2]); h.F=smin(h.F,smax(smax(h.sd-th,(P[...,1]-top)*.75,.012),(1.35-P[...,1]),.01),.006); return h
def tash(h,w=.014,t=.012,out=.075,drop=.028,curl=0):
    k=h.k; m=k.L['mouth']; y=m+.02
    def side(g): h.lock([k.face(g*.004,y+.004,.006),k.face(g*.024,y+.001,.011),k.face(g*.05,y-.012,.008),k.face(g*out,y-drop,.004+curl*.4),k.face(g*(out+.012),y-drop+curl,.006)],w,t,(.7,.12),.002)
    h.both(side)
def fall(h,n,y1,z1,sp=62,w=.026,t=.02,narrow=.45,off=.016,y0=.0,tipz=0):
    """Locks that start on the jaw and hang to y1, drawn together."""
    k=h.k
    for i in range(n): u=(i-(n-1)/2)/((n-1)/2); az=u*sp; p=k.on(az,1.405+abs(u)*.05,off); q=k.on(az*.96,1.365+abs(u)*.02,off+.006); e=[p[0]*narrow,y1+abs(u)**1.6*(1.33-y1)*.62+(i%2)*.006,z1-abs(u)*.05+tipz]; mid=[(q[0]*.62+e[0]*.38)*1.06,q[1]*.5+e[1]*.5,(q[2]*.5+e[2]*.5)+.006]; h.lock([p,q,mid,e],w,t,(.55,.16))
@style
def beard_short(): h=Hair('beard_short',tris=560); chops(h,.014); tash(h,.012,.010,.062,.024); return h
@style
def beard_full(): h=Hair('beard_full',low=1.2,tris=900); chops(h,.021); fall(h,9,1.278,.105,64,.027,.02,.55); tash(h,.0155,.013,.07,.026); return h
@style
def beard_long(): h=Hair('beard_long',low=1.0,tris=1000); chops(h,.021); fall(h,9,1.08,.12,64,.029,.021,.3); tash(h,.016,.014,.078,.036); return h
@style
def beard_fork():
    h=Hair('beard_fork',low=1.1,tris=950); chops(h,.017); fall(h,7,1.31,.1,64,.027,.019,.7); k=h.k
    def side(g): h.lock([k.on(g*16,1.4,.014),k.on(g*18,1.36,.02),[g*.04,1.3,.115],[g*.05,1.23,.118],[g*.036,1.165,.105]],.029,.024,(.6,.1)); h.lock([k.on(g*36,1.4,.014),[g*.066,1.325,.09],[g*.056,1.26,.1],[g*.044,1.2,.1]],.024,.02,(.6,.12))
    h.both(side); tash(h,.015,.013,.074,.03); return h
@style
def beard_tash(): h=Hair('beard_tash',tris=300,d=.0035); tash(h,.016,.014,.088,.036,.016); return h
@style
def beard_goat():
    h=Hair('beard_goat',low=1.18,tris=520,d=.004); k=h.k
    for i in range(3): x=(i-1)*.024; h.lock([k.face(x,1.408,.006),k.face(x*1.1,1.375,.014),[x*1.0,1.33,k.face(0,1.36)[2]+.004],[x*.4,1.262,k.face(0,1.36)[2]-.008]],.021,.017,(.6,.12))
    tash(h,.0115,.010,.056,.022); return h
@style
def beard_chin():
    h=Hair('beard_chin',low=1.24,tris=620); chops(h,.013,-.02); fall(h,7,1.3,.1,58,.026,.017,.7); return h
def job(n):
    r=S[n](); r=r if isinstance(r,tuple) else (r,); m=[x.mesh() for x in r]; return m[0] if len(m)==1 else join(n,*m)
if __name__=='__main__':
    from multiprocessing import Pool
    want=sys.argv[1:] or list(S)
    with Pool(4) as p: out=p.map(job,want,1)
    old=O+'hair.pkl'; keep=pickle.load(open(old,'rb')) if sys.argv[1:] and os.path.exists(old) else {}; keep.update({o['n']:o for o in out}); pickle.dump(keep,open(old,'wb')); pack('hair',list(keep.values()))
    print(' '.join(f"{o['n']}:{len(o['f'])}" for o in out))
