"""The cartoon bodies. Finds how each sculpt is built from the marks below, lets its arms hang, and measures how far its skin
stands from every bone. The game never draws the bare sculpt: it bends each garment onto these measures. Only the hands are drawn as sculpted."""
import sys, os, math, pickle
import numpy as np
from cartoon import load, spray, BODIES, SIZE
from meshes import thin, soft, shade, pack
# marks read off front views, in metres. x,y for each joint; heights for the trunk
B=dict(
 man_thin=dict(sh=(.165,1.225),el=(.325,.98),wr=(.46,.787),hip=(.08,.78),kn=(.104,.405),an=(.117,.09),y=(.78,.93,1.13,1.225,1.33,1.39),hang=12),
 man_normal=dict(sh=(.225,1.19),el=(.355,.98),wr=(.54,.747),hip=(.112,.70),kn=(.128,.36),an=(.16,.09),y=(.70,.86,1.07,1.19,1.33,1.345),hang=16),
 man_heavy=dict(sh=(.25,1.13),el=(.43,.912),wr=(.605,.685),hip=(.155,.56),kn=(.143,.30),an=(.173,.09),y=(.56,.74,.98,1.13,1.285,1.275),hang=27),
 man_muscular=dict(sh=(.33,1.2),el=(.58,.965),wr=(.69,.685),hip=(.118,.63),kn=(.147,.33),an=(.176,.09),y=(.63,.80,1.05,1.20,1.385,1.39),hang=24),
 woman_thin=dict(sh=(.13,1.215),el=(.29,1.03),wr=(.445,.80),hip=(.075,.80),kn=(.068,.41),an=(.10,.09),y=(.80,.97,1.12,1.215,1.305,1.38),hang=12),
 woman_normal=dict(sh=(.155,1.18),el=(.315,.985),wr=(.44,.813),hip=(.09,.745),kn=(.088,.42),an=(.10,.09),y=(.745,.93,1.09,1.18,1.28,1.335),hang=15),
 woman_heavy=dict(sh=(.205,1.11),el=(.38,.95),wr=(.50,.79),hip=(.135,.61),kn=(.125,.34),an=(.125,.09),y=(.61,.80,1.02,1.11,1.24,1.27),hang=26),
 woman_curvy=dict(sh=(.155,1.175),el=(.30,.985),wr=(.45,.82),hip=(.107,.745),kn=(.107,.40),an=(.107,.09),y=(.745,.94,1.09,1.175,1.28,1.335),hang=18))
TR,TA,AR,AA,LR,LA=34,28,13,12,14,12
def frame(d):
    d=d/np.linalg.norm(d); u=np.array([1,0,0])-d*d[0]; u/=np.linalg.norm(u); return d,u,np.cross(d,u)
def tidy(R,k=1):
    """Fill gaps and take out the lumps."""
    n,m=R.shape
    for r in R:
        g=~np.isnan(r)
        if g.any() and not g.all(): A=np.arange(m); r[:]=np.interp(A,np.concatenate([A[g]-m,A[g],A[g]+m]),np.tile(r[g],3))
    for i in range(n):
        if np.isnan(R[i]).all(): j=min((j for j in range(n) if not np.isnan(R[j]).all()),key=lambda j:abs(i-j)); R[i]=R[j]
    for _ in range(k): R=.5*R+.25*(np.roll(R,1,1)+np.roll(R,-1,1)); Q=np.vstack([R[:1],R,R[-1:]]); R=.5*R+.25*(Q[:-2]+Q[2:])
    return R
def limb(P,a,b,rows,ang,t0=0,t1=1,pick=None):
    """Skin distance around the bone from a to b."""
    d,u,w=frame(b-a); L=np.linalg.norm(b-a); q=P-a; t=q@d/L; x=q@u; z=q@w; r=np.hypot(x,z); th=np.arctan2(z,x); R=np.full((rows,ang),np.nan)
    for i in range(rows):
        c=t0+(t1-t0)*i/(rows-1); m=np.abs(t-c)<max(.03,(t1-t0)/(rows-1)*.55)
        if pick is not None: m&=pick
        for k in range(ang):
            g=m&(np.abs((th-k/ang*2*math.pi+math.pi)%(2*math.pi)-math.pi)<math.pi/ang*1.1)
            if g.sum()>1: R[i,k]=np.percentile(r[g],85)
    return R
def one(a):
    n,path=a; v,f=load(path,SIZE[n]); m=B[n]; P=spray(v,f,140000); P[:,0]=np.abs(P[:,0])
    def z(x,y,w=.035,h=.012): s=(np.abs(P[:,0]-x)<w)&(np.abs(P[:,1]-y)<h); q=P[s][:,2]; return float((q.max()+q.min())/2) if s.sum()>3 else 0.
    J={k:np.array([m[k][0],m[k][1],z(*m[k])]) for k in ('sh','el','wr','hip','kn','an')}; z0=J['hip'][2]*.6+J['an'][2]*.2+z(0.02,m['y'][4])*.2
    for q in J.values(): q[2]-=z0
    v[:,2]-=z0; P[:,2]-=z0
    # arm and trunk part along a line from the armpit up over the shoulder
    s,e,w=J['sh'],J['el'],J['wr']; ax=(e-s)/np.linalg.norm(e-s); perp=np.array([-ax[1],ax[0]])  # points up and out
    pit=None; gy=np.arange(w[1]-.32,s[1]+.02,.006); gx=[]
    for y in gy: # below the armpit there is air between arm and trunk
        xs=np.sort(P[np.abs(P[:,1]-y)<.004][:,0]); d=np.diff(xs); k=[i for i in np.nonzero(d>.0085)[0] if xs[i]>.075 and xs[i+1]>.12]; gx.append((xs[k[0]]+xs[k[0]+1])/2 if k else np.nan)
    gx=np.array(gx); ok=np.nonzero(~np.isnan(gx))[0]; pit=ok.max(); gx[:pit]=np.interp(np.arange(pit),ok,gx[ok]); py,px=gy[pit],gx[pit]; print(n,'armpit',round(px,3),round(py,3))
    def arm(Q): X=np.abs(Q[:,0]); return X>np.interp(Q[:,1],np.concatenate([gy[:pit+1],[s[1]+.03,s[1]+.2]]),np.concatenate([gx[:pit+1],[max(px,s[0])+.005,s[0]+.0]]))
    isarm=arm(P); T=P[~isarm]; A=P[isarm]
    # let the arm hang: swing it about the shoulder
    now=math.atan2(w[0]-s[0],s[1]-w[1]); g=-(now-math.radians(m['hang'])); cg,sg=math.cos(g),math.sin(g); s0=s.copy()
    def swing(Q): x,y=Q[:,0]-s0[0],Q[:,1]-s0[1]; return np.stack([s0[0]+x*cg-y*sg,s0[1]+x*sg+y*cg,Q[:,2]],1)
    A=swing(A); J['el'],J['wr']=swing(np.array([e]))[0],swing(np.array([w]))[0]; e,w=J['el'],J['wr']
    ups=limb(A,s,e,AR,AA,0,1); low=limb(A,e,w,AR,AA,0,1)
    # near the shoulder the inner side is chest: take the outer side for both
    for i in range(6):
        k=i/6
        for j in range(AA):
            o=(AA//2-j)%AA
            if math.cos(j/AA*2*math.pi)<-.1: ups[i,j]=ups[i,j]*k+np.nanmin([ups[i,o],np.nanmedian(ups[6])*1.25])*(1-k) if not np.isnan(ups[i,j]) else ups[i,o]
    ups,low=tidy(ups),tidy(low)
    lg=T[T[:,1]<J['hip'][1]+.02]; th=tidy(limb(lg,J['hip'],J['kn'],LR,LA)); sh=tidy(limb(lg,J['kn'],J['an'],LR,LA))
    # trunk, measured about a middle line that follows the posture; below the hips it wraps both legs
    Y=np.linspace(.05,m['y'][5]+.03,TR); F=np.concatenate([T,T*[-1,1,1]]); C=[]; R=np.full((TR,TA),np.nan)
    for i,y in enumerate(Y):
        s_=(np.abs(F[:,1]-y)<.016)&(np.abs(F[:,0])<.12 if y>m['y'][0] else True); q=F[s_][:,2]; C.append((np.percentile(q,99)+np.percentile(q,1))/2)
    for i,y in enumerate(Y): # beside the chin only the sides of the neck can be trusted
        if y>m['y'][4]-.035: q=F[np.abs(F[:,1]-y)<.012]; X=np.abs(q[:,0]); C[i]=float(np.median(q[(X>X.max()*.8)&(X<X.max()*.98)][:,2])) if y<m['y'][4]+.02 else C[i-1]
    C=np.array(C)
    for _ in range(3): Q=np.concatenate([C[:1],C,C[-1:]]); C=.5*C+.25*(Q[:-2]+Q[2:])
    for i,y in enumerate(Y):
        q=F[np.abs(F[:,1]-y)<.016]; tt=np.arctan2(q[:,2]-C[i],q[:,0]); r=np.hypot(q[:,0],q[:,2]-C[i])
        for k in range(TA):
            t=k/TA*2*math.pi; g=np.abs((tt-t+math.pi)%(2*math.pi)-math.pi)<math.pi/TA*1.1
            if y<m['y'][0]: # cloth spans the gap between the legs: farthest reach in this direction
                R[i,k]=(q[:,0]*math.cos(t)+(q[:,2]-C[i])*math.sin(t)).max()
            elif g.sum()>1: R[i,k]=np.percentile(r[g],88)
    for i,y in enumerate(Y):
        if y>m['y'][4]+.02: R[i]=R[i-1]
        elif y>m['y'][4]-.03:
            for k in range(1,TA//2): R[i,k]=min(R[i,k],R[i,TA-k])
    R=tidy(R); H=R.copy()  # H: cloth hangs from the widest point above
    for i in range(TR-2,-1,-1): H[i]=np.maximum(H[i],H[i+1]-(Y[i+1]-Y[i])*.22)
    # hand and forearm, as sculpted
    vm=v.copy(); vm[:,0]=v[:,0]; pos=v[:,0]>0; ia=arm(v)&pos; sv=v.copy(); sv[ia]=swing(v[ia]); d,_,_=frame(w-e); t=(sv-e)@d; keep=ia&(t>-.035); fk=f[keep[f].all(1)]; used=np.unique(fk); re=-np.ones(len(v),int); re[used]=np.arange(len(used)); hv=sv[used]; hf=re[fk]
    # biggest piece only
    par=np.arange(len(hv))
    def root(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for t3 in hf:
        a0,b0,c0=root(t3[0]),root(t3[1]),root(t3[2]); par[b0]=a0; par[root(c0)]=a0
    ro=np.array([root(i) for i in range(len(hv))]); big=np.bincount(ro).argmax(); fk=hf[ro[hf[:,0]]==big]; used=np.unique(fk); re=-np.ones(len(hv),int); re[used]=np.arange(len(used)); hv=hv[used]; hf=re[fk]
    lw=np.linalg.norm(w-e); tt=((hv-e)@d)/lw; wt=np.where(tt>.95,.35,.9); lv,lf=thin(hv,hf,wt,520); nn=soft(lv,hv,hf,.02); ao=shade(lv,nn,hv,hf,.07,40)
    palm=hv[tt>1.02]; fist=palm.mean(0); st=dict(ups=ups,low=low,th=th,sh=sh,R=R,H=H,C=C,Y=(float(Y[0]),float(Y[-1])),J={k:q.tolist() for k,q in J.items()},y=m['y'],fist=fist.tolist(),neckZ=z(0.02,m['y'][4])-z0,n=n)
    i=int(round((m['y'][4]-Y[0])/(Y[1]-Y[0]))); st['neckR']=float(R[i].mean()); st['neckZ']=float(C[i]); tc=((lv[lf].mean(1)-e)@d)/lw; parts=[]
    for nm,k in (('hand_',tc>=.84),('fore_',tc<.84)): ff=lf[k]; used=np.unique(ff); re=-np.ones(len(lv),int); re[used]=np.arange(len(used)); parts.append(dict(n=nm+n,v=lv[used],nn=nn[used],ao=ao[used],mat=np.zeros(len(used),int),f=re[ff]))
    # the same hand closed round a handle: everything past the knuckles rolls in towards the thigh
    fr,uu,ww=frame(w-e); Q=lv-w; a=Q@fr; u=Q@uu; q=Q@ww; far=a.max(); kn=far*.46; mid=float(np.median(u[a>kn])); A=2.9; s2=np.clip(a-kn,0,None); ph=s2/(far-kn)*A; rad=(far-kn)/A; thumb=(q>np.percentile(q[a>0],80))&(a<far*.75)
    nu=u-mid; b2=np.where(a>kn,kn+(rad+nu)*np.sin(ph),a); c2=np.where(a>kn,mid-rad+(rad+nu)*np.cos(ph),u); th2=np.clip((a-far*.25)/(far*.4),0,1)*thumb; b2=np.where(thumb,a,b2); c2=np.where(thumb,u-.02*th2,c2); FV=w+b2[:,None]*fr+c2[:,None]*uu+(q-np.where(thumb,.012*th2,0))[:,None]*ww
    c,sn=np.cos(ph)*(~thumb)+thumb,np.sin(ph)*(~thumb); na,nb,nc=nn@fr,nn@uu,nn@ww; FN=(na*c+nb*sn)[:,None]*fr+(nb*c-na*sn)[:,None]*uu+nc[:,None]*ww
    ff=lf[tc>=.84]; used=np.unique(ff); re=-np.ones(len(lv),int); re[used]=np.arange(len(used)); parts.append(dict(n='fist_'+n,v=FV[used],nn=FN[used],ao=ao[used],mat=np.zeros(len(used),int),f=re[ff])); g=w+fr*(kn+.0)+uu*(mid-rad)+ww*float(np.median(q[a>kn*.5])); st['grip']=g.tolist()
    return parts,st
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as p: out=p.map(one,[(n,f'{sys.argv[1]}/{n.replace("_","-")}.glb') for n in BODIES],1)
    for h,s in out: print(s['n'],'hand',sum(len(q['f']) for q in h),{k:np.round(q,3).tolist() for k,q in s['J'].items()},'fist',np.round(s['fist'],3).tolist(),'neck %.3f z %.3f'%(s['neckR'],s['neckZ']),'trunk',[round(float(s['R'][int((y-s['Y'][0])/(s['Y'][1]-s['Y'][0])*(TR-1))][0]),3) for y in s['y']],'arm',np.round(s['ups'].mean(1)[::3],3).tolist(),np.round(s['low'].mean(1)[::3],3).tolist())
    pack('hands',[q for h,_ in out for q in h]); pickle.dump([s for _,s in out],open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')+'/bodies.fit','wb'))
