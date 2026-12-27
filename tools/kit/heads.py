"""The cartoon heads. Each sculpted GLB is sized, given a clean neck, thinned with its fine detail kept in the shading,
and measured, so that eyes, brows, hair, beards and hats can be fitted to it in the game.
Every head stands in the same place: chin at 1.345 m, looking along +z."""
import bpy, bmesh, sys, os, math, struct, json, pickle
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from cartoon import glb, spray
from meshes import thin, soft, shade, pack, tree
CHIN=1.345; SCALE=.84
# read off front views with the crown at 1.722: middle, eye height, eye distance, half width and height of the eye, brow, nose base, mouth height and half width
MARK=dict(m1=(.001,1.485,.069,.037,.018,1.535,1.345,1.28,.062),m2=(.0015,1.532,.0715,.034,.014,1.562,1.435,1.383,.088),m3=(.0015,1.521,.0765,.035,.018,1.56,1.42,1.382,.08),m4=(0,1.499,.073,.034,.014,1.54,1.365,1.326,.057),m5=(.0015,1.495,.0735,.036,.018,1.545,1.35,1.295,.075),m6=(.0015,1.486,.0775,.038,.022,1.538,1.39,1.35,.052),m7=(.026,1.523,.066,.033,.016,1.552,1.428,1.382,.066),m8=(.02,1.523,.068,.031,.013,1.548,1.428,1.378,.076),m9=(0,1.502,.078,.037,.018,1.545,1.39,1.348,.083),
 w1=(.0015,1.493,.0755,.038,.021,1.54,1.348,1.302,.056),w2=(.0025,1.49,.0825,.043,.025,1.543,1.385,1.348,.051),w3=(.004,1.498,.079,.038,.022,1.545,1.408,1.365,.06),w4=(0,1.496,.0775,.033,.015,1.547,1.38,1.348,.062),w5=(.0055,1.501,.0725,.035,.015,1.542,1.395,1.346,.064),w6=(0,1.498,.0775,.037,.015,1.548,1.398,1.353,.054),w7=(.002,1.488,.076,.04,.017,1.54,1.375,1.332,.062),w8=(.003,1.497,.075,.037,.018,1.546,1.405,1.36,.062),w9=(.0015,1.503,.0785,.033,.014,1.547,1.4,1.362,.07))
ROWS,ANG=26,28; DX,DY=26,34
def depth(v,f,X,Y):
    """How far forward the face stands at each point, seen from the front."""
    t=BVHTree.FromPolygons([tuple(p) for p in v],[tuple(int(i) for i in q) for q in f]); o=np.zeros((len(Y),len(X)))
    for j,y in enumerate(Y):
        for i,x in enumerate(X): h=t.ray_cast(Vector((x,y,1)),Vector((0,0,-1))); o[j,i]=h[0].z if h[0] else np.nan
    return o
def rings(P,y0,y1,zc,rows=ROWS,ang=ANG,ears=None):
    """Distance from the middle line by height and direction, ears left out."""
    Y=np.linspace(y0,y1,rows); th=np.arctan2(P[:,2]-zc,P[:,0]); r=np.hypot(P[:,0],P[:,2]-zc); R=np.zeros((rows,ang)); d=(y1-y0)/(rows-1)
    for i,y in enumerate(Y):
        m=np.abs(P[:,1]-y)<d*.45
        for a in range(ang):
            t=a/ang*2*math.pi; q=m&(np.abs((th-t+math.pi)%(2*math.pi)-math.pi)<math.pi/ang*1.1); R[i,a]=np.percentile(r[q],90) if q.sum()>2 else np.nan
        if np.isnan(R[i]).all(): R[i]=R[i-1] if i else 0
        elif np.isnan(R[i]).any(): k=~np.isnan(R[i]); A=np.arange(ang); R[i]=np.interp(A,np.concatenate([A[k]-ang,A[k],A[k]+ang]),np.tile(R[i][k],3))
        if ears and ears[0]<y<ears[1]:
            for c in (0,ang//2): # right and left side
                w=2; a,b=(c-w-1)%ang,(c+w+1)%ang
                for k in range(-w,w+1): u=(k+w+1)/(2*w+2); R[i,(c+k)%ang]=min(R[i,(c+k)%ang],R[i,a]*(1-u)+R[i,b]*u+.012*math.sin(math.pi*u))
    return R
def head(n,path):
    v,f=glb(path); v=np.stack([-v[:,2],v[:,1],v[:,0]],1); f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    P=spray(v,f,60000); top=v[:,1].max(); X=np.abs(P[:,0]); s=np.abs(P[:,1]-(top-.18))<.01; w=X[s].max()*2; z=P[s][:,2]; k=(.335*.35/(w*(z.max()-z.min())))**.5; mid,ey,ex,ew,eh,by,ny,my,mw=MARK[n]
    q=v*k; q[:,1]+=1.722-top*k; q[:,0]-=mid; q[:,2]-=(z.max()+z.min())/2*k
    # the chin: below the mouth, the lowest point before the profile falls back to the throat
    ys=np.arange(my-.02,1.08,-.003); D=depth(q,f,[0],ys)[:,0]; D=np.where(np.isnan(D),-1,D); tip=np.nanmax(D[:12]); c=my-.03
    for i,y in enumerate(ys):
        if i>3 and D[i]<max(D[:i].max()-.05,0): c=ys[i-1]; break
    m=lambda y:(y-c)*SCALE+CHIN; q=q*SCALE; q[:,1]+=CHIN-c*SCALE; E=[ex*SCALE,m(ey),ew*SCALE,eh*SCALE]; L=dict(crown=float(q[:,1].max()),brow=m(by),eye=E,nose=m(ny),mouth=m(my),mw=mw*SCALE,chin=CHIN)
    # neck: cut on a slope under the jaw, then carry it straight down
    Q=spray(q,f,60000); s=np.abs(Q[:,1]-1.36)<.008; bk=Q[s&(np.abs(Q[:,0])<.03)][:,2].min(); low=Q[(np.abs(Q[:,1]-1.335)<.01)&(np.abs(Q[:,0])<.02)]; fz=low[:,2].max() if len(low) else .06
    n0=Vector((0,-1,.62)).normalized(); bm=bmesh.new(); vs=[bm.verts.new(p) for p in q]
    for t in f:
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); ay=1.338
    # how low the sculpted throat can be trusted: above a ragged nape, and above where it opens into shoulders
    nape=[y for y in np.arange(1.30,1.47,.006) if ((np.abs(Q[:,1]-y)<.005)&(np.abs(Q[:,0])<.025)&(Q[:,2]<bk+.05)).sum()>2]; ay=max(ay,(min(nape) if nape else 1.33)+.014)
    ys2=np.arange(1.25,1.42,.006); wd=[]
    for y in ys2: s=(np.abs(Q[:,1]-y)<.005)&(Q[:,2]<bk+.13)&(Q[:,2]>bk-.05); wd.append(np.percentile(np.abs(Q[s][:,0]),97) if s.sum()>8 else 9)
    ay=min(max(ay,float(ys2[int(np.argmin(wd))])+.026),1.42); back=Q[(np.abs(Q[:,1]-ay)<.006)&(np.abs(Q[:,0])<.03)][:,2]; bk=float(back.min()) if len(back) else bk
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,ay,bk),plane_no=(0,-1,-.42),clear_outer=True)
    # keep the one big piece, drop loose crumbs
    seen=set(); best=[]
    for v0 in bm.verts:
        if v0 in seen: continue
        st=[v0]; seen.add(v0); c0=[]
        while st:
            a=st.pop(); c0.append(a)
            for e in a.link_edges:
                b=e.other_vert(a)
                if b not in seen: seen.add(b); st.append(b)
        if len(c0)>len(best): best=c0
    keep=set(best); bmesh.ops.delete(bm,geom=[x for x in bm.verts if x not in keep],context='VERTS'); bm.verts.ensure_lookup_table()
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=9); bm.verts.ensure_lookup_table()
    hv=np.array([x.co[:] for x in bm.verts]); bm.verts.index_update(); bmesh.ops.triangulate(bm,faces=bm.faces[:]); hf=np.array([[x.index for x in t.verts] for t in bm.faces]); rim=[e for e in bm.edges if e.is_boundary and max(abs((x.co.y-ay)+.42*(x.co.z-bk)) for x in e.verts)<1e-4]
    rv=np.array([x.co[:] for x in {x for e in rim for x in e.verts}]); bm.free()
    return dict(n=n,v=hv,f=hf,rim=rv,L=L,slope=(ay,bk))
def finish(h,tris=2250):
    v,f,L,n=h['v'],h['f'],h['L'],h['n']; ex,ey,ew,eh=L['eye']
    # eyes: a ball whose front sits level with the rim of the lids, so the lids cut its edge
    A=np.linspace(0,2*math.pi,25)[:-1]; rim=float(np.nanmedian([depth(v,f,[q*ex+math.cos(t)*ew*1.15],[ey+math.sin(t)*eh*1.15])[0,0] for t in A for q in (1,-1)])); R=ew*1.4; L['lids']=[rim,rim]; L['ball']=[0.,R,ex+.002,ey,rim+.0008-R]
    # take out sculpted eyeballs: the game puts a coloured one there
    g=v[f].mean(1); ax=np.abs(g[:,0]); gone=((ax-ex)**2/(ew*.96)**2+(g[:,1]-ey)**2/(eh*.96)**2<1)&(g[:,2]>.03)&(g[:,2]<rim+.0095); f=f[~gone]; used=np.unique(f); re=-np.ones(len(v),int); re[used]=np.arange(len(used)); v=v[used]; f=re[f]
    # looks
    wt=np.ones(len(v))*.8; face=(v[:,2]>.02)&(v[:,1]>1.33); wt[face]=.45; W=np.percentile(np.abs(v[(v[:,1]>L['brow'])][:,0]),98); wt[(np.abs(v[:,0])>W*1.02)&(v[:,1]>L['nose']-.07)&(v[:,1]<ey+.07)&(np.abs(v[:,2])<.09)]=.22; wt[(np.hypot((np.abs(v[:,0])-ex)/ew,(v[:,1]-ey)/eh/1.6)<1.7)&face]=.04; wt[(np.abs(v[:,0])<L['mw']*1.1)&(np.abs(v[:,1]-L['mouth'])<.03)&face]=.05; wt[(np.abs(v[:,0])<.045)&(v[:,1]<ey)&(v[:,1]>L['nose']-.02)&face]=.18
    ay,bk=h['slope']; wt[np.abs((v[:,1]-ay)+.42*(v[:,2]-bk))<.004]=.25
    lv,lf=thin(v,f,wt,tris); z0=bk+.075; nn=soft(lv,v,f,.02); ao=shade(lv,nn,v,f,.1); mat=np.zeros(len(lv),int); edge=np.clip(1-((lv[:,1]-ay)+.42*(lv[:,2]-bk))/.016,0,1); lv[:,0]*=1-.1*edge; lv[:,2]=z0+(lv[:,2]-z0)*(1-.1*edge)
    lip=(np.abs(lv[:,0])<L['mw']*.97)&(lv[:,2]>.05)&(np.abs(lv[:,1]-L['mouth']+.001)<(.0125 if n[0]=='w' else .0085)*(1.05-(np.abs(lv[:,0])/L['mw'])**2*.7)); mat[lip]=5
    # the neck: a clean tube that starts on the sculpted throat and runs down to a round base
    ay,bk=h['slope']; t=tree(v,f); n24=26; zc=bk+.075; fr=[t.ray_cast(Vector((0,ay-.42*(z-bk)+.004,.4)),Vector((0,0,-1))) for z in (.02,.04,.06)]; fr=[q[0].z for q in fr if q[0] and q[0].z<bk+.22]
    if fr: zc=(bk+min(fr))/2
    if not -.09<zc<.03: zc=-.045
    top=[]
    for a in range(n24):
        th=a/n24*2*math.pi; d=Vector((math.cos(th),0,math.sin(th))); hit=None; r=.085
        for up in np.arange(.006,.07,.008):
            y=ay-.42*(zc+r*d.z-bk)+.008+up; q=t.ray_cast(Vector((0,y,zc)),d,.16)
            if q[0]: hit=(q[3],y,q[1] if q[1].dot(d)>0 else -q[1]); break
        top.append(hit)
    ok=[a for a in range(n24) if top[a]]; md=np.median([top[a][0] for a in ok])
    for a in range(n24):
        if top[a] is None or top[a][0]>md*1.45: near=[b for b in sorted(ok,key=lambda b:min((a-b)%n24,(b-a)%n24)) if top[b] and top[b][0]<=md*1.45][:2]; top[a]=(np.mean([top[b][0] for b in near]),np.mean([top[b][1] for b in near]),top[near[0]][2])
    R0=float(np.mean([q[0] for q in top])); L['neckZ']=float(zc); L['neckR']=R0; V=list(lv); N=list(nn); A=list(ao); M=list(mat); F=[]; V=[]; N=[]; A=[]; M=[]; base=0; us=(0,.3,.65,1)
    for u in us:
        for a in range(n24):
            th=a/n24*2*math.pi; r,y,no=top[a]; c,s_=math.cos(th),math.sin(th); R=r*(1-u)+R0*u; k=min(1,u*2.2); m=np.array(no[:])*(1-k)+np.array([c,0,s_])*k; V.append(np.array([c*(R+.0008),y*(1-u)+1.2*u,zc+s_*(R+.0008)])); N.append(m/np.linalg.norm(m)); A.append(.84-.2*max(0,s_)*(1-u)-.1*u); M.append(0)
    for i in range(len(us)-1):
        for a in range(n24): p0,p1=base+i*n24+a,base+i*n24+(a+1)%n24; F+=[(p0,p1,p1+n24),(p0,p1+n24,p0+n24)]
    loop=top
    S=spray(v,f,150000); zc0=-.012; L['zc']=zc0; R=rings(S,CHIN,L['crown'],zc0,ears=(L['nose']-.06,ey+.05)); fx=np.linspace(0,.15,DX); fy=np.linspace(CHIN-.01,L['crown']-.02,DY); D=(depth(v,f,fx,fy)+depth(v,f,-fx,fy))/2
    # the nose is no place for hair: bridge it from the cheeks
    for i,y in enumerate(np.linspace(CHIN,L['crown'],ROWS)):
        if L['nose']-.004<y<L['brow']+.01:
            c=ANG//4; w=3
            for k in range(-w+1,w): u=(k+w)/(2*w); R[i,c+k]=min(R[i,c+k],R[i,c-w]*(1-u)+R[i,c+w]*u+.012*math.sin(math.pi*u))
    for r in D:
        k=~np.isnan(r); r[:]=np.interp(np.arange(DX),np.arange(DX)[k],r[k]) if k.any() else -.05
    return dict(n='hd_'+n,v=lv,nn=nn,ao=ao,mat=mat,f=lf,L=L,R=R,D=D,rim=len(loop),neck=dict(n='nk_'+n,v=np.array(V),nn=np.array(N),ao=np.array(A),mat=np.array(M),f=np.array(F)))
def job(a): return finish(head(*a))
if __name__=='__main__':
    from multiprocessing import Pool
    src=sys.argv[1]; J=[(k,f'{src}/face-{"man" if k[0]=="m" else "woman"}-{k[1]}.glb') for k in MARK]
    with Pool(4) as p: out=p.map(job,J,1)
    for o in out: L=o['L']; print(o['n'],'tris',len(o['f']),'verts',len(o['v']),'rim',o['rim'],'crown %.3f neckR %.3f neckZ %.3f'%(L['crown'],L['neckR'],L['neckZ']),'ball',[round(x,4) for x in L['ball']],'eye',[round(x,4) for x in L['eye']],'lids',[round(x,4) for x in L['lids']])
    pack('heads',out+[o['neck'] for o in out]); d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); pickle.dump([{k:o[k] for k in ('n','L','R','D')} for o in out],open(d+'/heads.fit','wb'))
