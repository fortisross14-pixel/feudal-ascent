"""Buildings. Origin at the middle of the footprint, door towards +z. One storey is about 2.6 m; people are 1.75 m."""
from lib import *
import sys
class T(P):
    def box(s,size,c,mat,bev=.02,*a,**k): return P.box(s,size,c,mat,bev if bev>=.04 and min(size)>.24 else 0,*a,**k)
def B(n,reach=2.2,rays=24): p=T('b_'+n,reach=reach,ground=True,angle=38,rays=rays); p.cull=.7; return p
def tile(p,x0,x1,th,L,c,rot,mat):
    w=(x1-x0)/2; h=th/2; l=L/2; V=[(-w,-h,l),(w,-h,l),(w,h,l),(-w,h,l),(-w,-h,-l),(w,-h,-l),(w,h,-l),(-w,h,-l)]
    b=bmesh.new(); vs=[b.verts.new(v) for v in V]; [b.faces.new([vs[i] for i in f]) for f in ((0,1,2,3),(3,2,6,7),(1,5,6,2),(4,0,3,7))]
    p._add(b,mat,Matrix.Translation(c)@rot)
    if p.last>=0: # recalc can flip an open shell; make the top face up
        p.bm.faces.ensure_lookup_table(); f=p.bm.faces[p.last+1]; f.normal_update()
        up=(p.M.to_3x3()@rot.to_3x3())@Vector((0,1,0))
        if f.normal.dot(up)<0: bmesh.ops.reverse_faces(p.bm,faces=p.bm.faces[p.last:])
def win(p,x,y,z,ry=0,w=.62,h=.85,shut=True,arch=False,mat='beam'):
    p.at(x,y,z,ry); p.box((w,h,.06),(0,0,.0),'win',.0); 
    if arch: p.lathe([(w/2,0),(w/2,.06)],'win',14,c=(0,h/2,-.03),rot=R(x=math.pi/2),pw=1)
    f=.09
    for s in (1,-1): p.box((f,h+f,.14),(s*(w/2+f/2-.01),0,.02),mat,.015)
    if not arch: p.box((w+f*2.6,f*1.1,.18),(0,h/2+f/2,.03),mat,.02)
    else:
        for i in range(7): a=(i+.5)/7*math.pi; p.box((.13,.25,.16),(math.cos(a)*(w/2+.05),h/2+math.sin(a)*(w/2+.05),.02),mat,.02,rot=R(z=a))
    p.box((w+f*3.2,f,.24),(0,-h/2-f/2,.05),mat,.02); p.box((.045,h,.09),(0,0,.01),mat,0); p.box((w,.045,.09),(0,.06,.01),mat,0)
    if shut:
        for s in (1,-1):
            p.box((w*.52,h,.055),(s*(w*.76+f*.9),0,.07),'trim',.012,rot=R(y=-s*.12))
            for q in (.28,-.28): p.box((w*.46,.07,.075),(s*(w*.76+f*.9),q*h,.08),'woodD',.01,rot=R(y=-s*.12))
    p.pop()
def door(p,x,z,ry=0,w=1.0,h=1.95,y=0,mat='wood',arch=False,frame='beam',step=True):
    p.at(x,y,z,ry); p.box((w,h,.08),(0,h/2,0),mat,.0)
    if arch: p.lathe([(w/2,0),(w/2,.08)],mat,16,c=(0,h,-.04),rot=R(x=math.pi/2))
    n=4
    for i in range(n): p.box((w/n-.025,h+(math.sqrt(max(0,1-((i-1.5)/2)**2))*w/2*.8 if arch else 0),.05),((i-(n-1)/2)*w/n,(h+(math.sqrt(max(0,1-((i-1.5)/2)**2))*w/2*.8 if arch else 0))/2,.045),mat,.008)
    for q in (.22,.78): p.box((w*.94,.09,.03),(0,h*q,.08),'iron',.008)
    p.ell((w*.32,h*.5,.1),(.05,.05,.035),'iron',8,5)
    for s in (1,-1): p.box((.16,h+.05,.26),(s*(w/2+.07),h/2,.03),frame,.03)
    if arch:
        for i in range(9): a=(i+.5)/9*math.pi; p.box((.24,.26,.28),(math.cos(a)*(w/2+.09),h+math.sin(a)*(w/2+.09),.03),frame,.03,rot=R(z=a))
    else: p.box((w+.46,.2,.3),(0,h+.1,.04),frame,.03)
    if step: p.box((w+.5,.12,.5),(0,.06-y*0,.3),'stone',.03)
    p.pop()
def stones(p,w,h,d,y,n,mat='stoneL',mat2='stoneD',seed=1,sides=(0,1,2,3),x=0,z=0):
    """Loose proud blocks that make a plain wall read as masonry."""
    rn=random.Random(seed)
    for sd in sides:
        L=w if sd%2==0 else d; D=(d if sd%2==0 else w)/2; p.at(x,y,z,sd*math.pi/2)
        for i in range(int(n*L/6)+1): bw=rn.uniform(.28,.6); bh=rn.uniform(.17,.27); p.box((bw,bh,.1),(rn.uniform(-L/2+.35,L/2-.35),rn.uniform(.18,h-.2),D+.005),mat if rn.random()<.6 else mat2,.03)
        p.pop()
def plinth(p,w,d,h=.4,mat='stoneD',seed=1,e=.1):
    p.box((w+e*2,h,d+e*2),(0,h/2,0),mat,.05); rn=random.Random(seed)
    for sd in range(4):
        L=(w if sd%2==0 else d)+e*2; D=((d if sd%2==0 else w)+e*2)/2; p.at(0,0,0,sd*math.pi/2); x=-L/2+.05
        while x<L/2-.2: k=min(rn.uniform(.35,.7),L/2-.03-x); p.box((k-.04,h*rn.uniform(.6,.92),.1),(x+k/2,h*.46,D),'stone' if rn.random()<.7 else 'stoneL',.03); x+=k
        p.pop()
def corner(p,w,d,y0,y1,mat='stoneL'):
    n=int((y1-y0)/.36)
    for sx in (1,-1):
        for sz in (1,-1):
            for i in range(n): k=i%2; p.box((.5 if k else .34,.31,.34 if k else .5),(sx*(w/2-.1),y0+.18+i*.36,sz*(d/2-.1)),mat,.03)
def timber(p,w,h,d,y,n=3,m=2,br=True,mat='beam',t=.15,x=0,z=0,sides=(0,1,2,3)):
    """Half-timbering on a box w,h,d whose foot is at y."""
    for sd in sides:
        L=w if sd%2==0 else d; D=(d if sd%2==0 else w)/2+.015; k=n if sd%2==0 else m; p.at(x,y,z,sd*math.pi/2)
        p.box((L+.1,t,.12),(0,t/2,D),mat,.02).box((L+.1,t,.12),(0,h-t/2,D),mat,.02)
        for i in range(k+1): p.box((t,h,.12),(-L/2+t*.3+(L-t*.6)*i/k,h/2,D),mat,.02)
        if br:
            for i in (0,k-1): s=1 if i==0 else -1; a=-L/2+t+(L-t)*i/k; b=a+(L-t)/k-t*.6; p.beam((a if s>0 else b,.1,D),(b if s>0 else a,h-.1,D),t*.8,mat,.09,.015)
            if k>2: 
                for i in range(1,k-1): a=-L/2+t*.3+(L-t*.6)*i/k; p.box(((L-t)/k,t*.75,.1),(a+(L-t)/k/2,h*.5,D),mat,.015)
        p.pop()
def tiles(p,w,L,rise,mat,mat2,seed,rows=6,th=.11,eave=0):
    """One roof slope as overlapping courses. Local: x along the ridge, z down the slope from 0 (ridge) to w, falling by rise."""
    rn=random.Random(seed); sl=math.hypot(w,rise); a=math.atan2(rise,w); st=sl/rows; n=max(3,int(L/.75))
    for r in range(rows):
        off=(r%2)*.5
        for i in range(-1 if off else 0,n):
            x0=-L/2+(i+off)*L/n; x1=x0+L/n; x0=max(x0,-L/2); x1=min(x1,L/2)
            if x1-x0<.05: continue
            u=(r+.5)*st+.03; k=rn.uniform(-.015,.02); tile(p,x0,x1-.015,th,st*1.16,((x0+x1)/2,-math.sin(a)*u+math.cos(a)*(.05+k),math.cos(a)*u+math.sin(a)*(.05+k)),R(x=a+.055),mat2 if rn.random()<.2 else mat)
def gable(p,w,h,d,y,wall='wall',mat='roof',mat2='roofD',ov=.45,x=0,z=0,ry=0,seed=1,rows=None,beams=True,ends=(1,1),flare=.0):
    """Gabled roof, ridge along local z, on a w by d plan. ov is the overhang."""
    p.at(x,y,z,ry); W=w/2; H=h; k=H/W; e=ov*.8
    p.poly([(-W,0,-d/2),(W,0,-d/2),(0,H,-d/2),(-W,0,d/2),(W,0,d/2),(0,H,d/2)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(0,2,5,3)],wall)
    for s in (1,-1):
        p.at(0,H+.04,0,s*math.pi/2); tiles(p,W+e,d+ov*2,H+e*k,mat,mat2,seed+s,rows or max(4,int(math.hypot(W+e,H+e*k)/.52))); p.pop()
        # rafters' ends and barge boards
        for zz in (d/2+ov-.05,-d/2-ov+.05): p.beam((0,H+.06,zz),(s*(W+e),-e*k+.06,zz),.2,'beam',.1)
        if ov>.2:
            for i in range(int(d/.9)+1): zz=-d/2+.2+i*(d-.4)/max(1,int(d/.9)); p.box((e*1.0,.1,.1),(s*(W+e*.45),-e*k*.5-.1,zz),'beam',.01,rot=R(z=-s*math.atan(k)))
    p.tube([(0,H+.1,-d/2-ov-.03),(0,H+.1,d/2+ov+.03)],.13,mat2,7)
    if beams:
        for s,on in zip((1,-1),ends):
            if not on: continue
            z_=s*(d/2+.01); p.box((.15,H*.92,.1),(0,H*.46,z_),'beam',.02); p.box((w*.5,.13,.1),(0,H*.5,z_),'beam',.02)
            for q in (1,-1): p.beam((q*W*.5,.05,z_),(q*W*.08,H*.5,z_),.12,'beam',.08)
    p.pop()
def hip(p,w,h,d,y,mat='roof',mat2='roofD',ov=.4,k=.35,x=0,z=0,seed=1,ry=0,rows=None):
    """Hipped roof; k is the ridge length as a share of d."""
    p.at(x,y,z,ry); W=w/2+ov; D=d/2+ov; r=d/2*k; e=ov*h/(w/2)*.8; V=lambda s,t,u:None
    R_=rows or max(4,int(math.hypot(W,h+e)/.52)); rn=random.Random(seed)
    def slope(A,B_,C_,D_): # eave A-B, ridge D-C
        A,B_,C_,D_=map(Vector,(A,B_,C_,D_)); nn=(B_-A).cross(D_-A if (D_-A).length>.01 else C_-A).normalized(); nn=nn if nn.y>0 else -nn
        for i in range(R_):
            u0=i/R_; u1=min(1.0,(i+1.12)/R_); a0=A.lerp(D_,u0); b0=B_.lerp(C_,u0); a1=A.lerp(D_,u1); b1=B_.lerp(C_,u1); n=max(1,int((b0-a0).length/.75)); o=(i%2)*.5
            for j in range(-1 if o else 0,n):
                s0=max(0,(j+o)/n); s1=min(1,(j+1+o)/n)
                if s1-s0<.03: continue
                g=.008/max(.1,(b0-a0).length); q=[a0.lerp(b0,s0+g)+nn*.13,a0.lerp(b0,s1-g)+nn*.13,a1.lerp(b1,s1-g)+nn*.04,a1.lerp(b1,s0+g)+nn*.04]; lo=[v-nn*.09 for v in q]
                if (q[2]-q[3]).length<.02: q=q[:3]; lo=lo[:3]
                m=len(q); p.poly(q+lo,[list(range(m))]+[[t,(t+1)%m,m+(t+1)%m,m+t] for t in range(m) if m==3 or t!=0],mat2 if rn.random()<.2 else mat)
    c=[(-W,-e,D),(W,-e,D),(W,-e,-D),(-W,-e,-D)]; t1=(0,h,r); t2=(0,h,-r)
    slope(c[0],c[1],t1,t1); slope(c[1],c[2],t2,t1); slope(c[2],c[3],t2,t2); slope(c[3],c[0],t1,t2)
    p.poly([(-W+.05,-e,-D+.05),(W-.05,-e,-D+.05),(W-.05,-e,D-.05),(-W+.05,-e,D-.05),(0,h-.05,r),(0,h-.05,-r)],[(0,1,2,3),(3,2,4),(2,1,5,4),(1,0,5),(0,3,4,5)],'beam')
    for q,t in zip(c,(t1,t1,t2,t2)): p.tube([Vector(q)+Vector((0,.1,0)),Vector(t)+Vector((0,.1,0))],.1,mat2,6)
    if r>.05: p.tube([(0,h+.1,r),(0,h+.1,-r)],.12,mat2,7)
    p.pop()
def spire(p,r,h,x,y,z,mat='roof',mat2='roofD',seg=10,fl=1.18,ball=True):
    prof=[(r*fl,-.12),(r*fl*1.02,-.02)]; n=max(4,int(h/.6))
    for i in range(n): u=i/n; v=(i+1)/n; q=lambda t:r*fl*(1-t)**1.12; prof+=[(q(u)+.03,h*u+.02),(q(v)+.075 if i<n-1 else .02,h*v-.02)]
    p.lathe(prof,mat,seg,c=(x,y,z),cap=True); p.paint(lambda c,nn:mat2 if (int((c.y-y)/h*n)+int(math.atan2(c.z-z,c.x-x)*2))%5==0 else None)
    if ball: p.ell((x,y+h+.05,z),(.09,.11,.09),'gold',8,6); p.lathe([(.022,0),(.006,.5)],'gold',5,c=(x,y+h+.1,z))
def tower(p,r,h,x=0,y=0,z=0,mat='stone',seg=12,top='merlon',roofh=2.6,band=True,slits=3,seed=1,flare=1.15):
    p.lathe([(r*1.14,0),(r*1.12,.35),(r*1.02,.6),(r,h*.35),(r*.985,h*.7),(r*.98,h-.7),(r*flare,h-.15),(r*flare,h)],mat,seg,c=(x,y,z)); rn=random.Random(seed)
    if band: p.lathe([(r*.99,-.09),(r*1.06,-.05),(r*1.06,.05),(r*.99,.09)],'stoneL',seg,c=(x,y+h*.55,z),cap=False)
    for i in range(int(h*r*2.6)): a=rn.uniform(0,TAU); yy=rn.uniform(.7,h-1); p.at(x,y+yy,z,a).box((rn.uniform(.3,.5),.22,.12),(0,0,r*.985),'stoneL' if rn.random()<.5 else 'stoneD',.03).pop()
    for i in range(slits): a=i*TAU/max(1,slits)+.4; p.at(x,y+h*(.4+.22*(i%2)),z,a).box((.16,.7,.1),(0,0,r*1.0),'dark',.0).box((.34,.12,.16),(0,.42,r*1.0),'stoneL',.02).box((.34,.1,.16),(0,-.4,r*1.0),'stoneL',.02).pop()
    if top=='merlon':
        n=max(6,int(r*5)); p.lathe([(r*flare,0),(r*flare,.35),(r*flare-.25,.35),(r*flare-.25,.02)],mat,seg,c=(x,y+h,z),cap=False)
        for i in range(n): p.at(x,y+h+.35,z,(i+.5)/n*TAU).box((TAU*r*flare/n*.58,.5,.28),(0,.24,r*flare-.13),mat,.035).pop()
    elif top: p.lathe([(r*.99,0),(r*.99,.7)],'wall' if top=='cap' else mat,seg,c=(x,y+h,z)); [p.at(x,y+h+.33,z,(i+.5)/6*TAU).box((.34,.4,.08),(0,0,r*.98),'win',0).pop() for i in range(6)]; spire(p,r*1.02,roofh,x,y+h+.68,z,seg=seg)
def chimney(p,x,y,z,h=1.5,w=.62): p.box((w,h,w),(x,y+h/2,z),'stoneD',.04,cut=[0]); p.box((w+.16,.14,w+.16),(x,y+h,z),'stone',.03); [p.box((.16,.3,.16),(x+q*.14,y+h+.18,z),'roofD',.02) for q in (1,-1)]; rn=random.Random(int(x*9)); [p.box((.26,.16,.05),(x+rn.uniform(-.12,.12),y+rn.uniform(.2,h-.2),z+w/2),'stoneL',.02) for _ in range(4)]
def sign(p,x,y,z,ry,mat='team',shape='box'):
    p.at(x,y,z,ry); p.beam((0,0,0),(0,0,.95),.08,'iron',.06); p.beam((0,-.4,0),(0,0,.6),.05,'iron',.04)
    if shape=='box': p.box((.09,.62,.62),(0,-.42,.6),'wood',.02); p.box((.12,.46,.46),(0,-.42,.6),mat,.02)
    elif shape=='mug': p.lathe([(.18,-.22),(.2,-.2),(.18,.2),(.13,.2)],'wood',10,c=(0,-.42,.55)); p.ell((0,-.2,.55),(.18,.08,.18),'white',10,5); p.tube([(0,-.28,.74),(0,-.32,.9),(0,-.5,.9),(0,-.55,.74)],.035,'wood',5)
    elif shape=='anvil': p.box((.16,.16,.62),(0,-.3,.6),'iron',.03); p.box((.12,.22,.26),(0,-.48,.6),'iron',.02); p.box((.2,.12,.42),(0,-.64,.6),'iron',.03)
    p.pop()
def banner(p,x,y,z,ry,w=.8,h=2): p.at(x,y,z,ry); p.tube([(-w/2-.12,0,.12),(w/2+.12,0,.12)],.04,'wood',6); p.sheet([[(-w/2,-.02,.13),(0,-.02,.13),(w/2,-.02,.13)],[(-w/2,-h*.8,.15),(0,-h*.8,.17),(w/2,-h*.8,.15)],[(-w/2,-h,.14),(0,-h*.84,.17),(w/2,-h,.14)]],'team',.03); p.box((w*.96,.09,.05),(0,-h*.12,.15),'gold',.01); p.box((w*.96,.07,.05),(0,-h*.7,.165),'gold',.01); p.ell((0,-h*.42,.17),(w*.22,w*.26,.03),'team2',10,6); p.pop()
def barrel(p,x,y,z,k=1): p.lathe([(.26*k,0),(.34*k,.25*k),(.36*k,.42*k),(.34*k,.6*k),(.27*k,.85*k)],'wood',11,c=(x,y,z)); [p.lathe([(.33*k,-.03),(.36*k,0),(.33*k,.03)],'iron',11,c=(x,y+q*k,z),cap=False) for q in (.18,.68)]
def crate(p,x,y,z,s=.7,ry=0): p.at(x,y,z,ry); p.box((s,s,s),(0,s/2,0),'wood',.02); [p.box((s+.04,.09,s+.04),(0,q*s,0),'woodD',.015) for q in (.08,.92)]; [p.box((.09,s,s+.04),(q*s*.46,s/2,0),'woodD',.015) for q in (1,-1)]; p.pop()
def sack(p,x,y,z,k=1): p.ell((x,y+.24*k,z),(.28*k,.3*k,.24*k),'paper',9,6,pw=.85,bot=1.1); p.lathe([(.1*k,0),(.06*k,.07*k),(.12*k,.16*k)],'paper',8,c=(x,y+.5*k,z))
def walls(p,w,h,d,y,mat='wall',x=0,z=0,bev=.03): p.box((w,h,d),(x,y+h/2,z),mat,bev,cut=[-h*.3,h*.3])
HOUSES=1
# ── homes
p=B('house1'); plinth(p,4.2,5.2,.45); walls(p,4.2,2.5,5.2,.4); timber(p,4.2,2.5,5.2,.4,3,3); gable(p,4.2,2.7,5.2,2.9); door(p,-.75,2.62); win(p,1.05,1.85,2.63); win(p,0,4.1,2.63,0,.5,.6,False); win(p,2.13,1.85,-.9,math.pi/2); win(p,-2.13,1.85,.8,-math.pi/2); win(p,0,1.85,-2.63,math.pi); chimney(p,1.3,3.2,-1.3,2.4); barrel(p,1.75,0,3.05); sack(p,2.35,0,2.9,.8)
p=B('house2'); plinth(p,4.6,4.6,.45,seed=5); walls(p,4.6,2.3,4.6,.4,'stone'); stones(p,4.6,2.3,4.6,.4,9,seed=3); p.box((5.2,.24,5.2),(0,2.78,0),'beam',.03); walls(p,5.0,2.3,5.0,2.85); timber(p,5.0,2.3,5.0,2.85,4,3); gable(p,5.0,2.8,5.0,5.1,seed=4)
for i in range(6): p.box((.16,.16,.5),(-2.2+i*.88,2.66,2.45),'beam',.02)
door(p,.9,2.33,w=1.05); win(p,-1.05,1.7,2.33,w=.8); [win(p,x,4.0,2.53) for x in (-1.25,1.25)]; win(p,0,6.3,2.53,0,.55,.6,False); [win(p,2.53,4.0,z,math.pi/2) for z in (-1.1,1.1)]; [win(p,-2.53,4.0,z,-math.pi/2) for z in (-1.1,1.1)]; win(p,2.33,1.7,0,math.pi/2); chimney(p,-1.6,5.4,-1.2,2.7); crate(p,-2.0,0,2.95,.7,.2); barrel(p,2.1,0,2.75,.95)
p=B('house3'); plinth(p,5.6,4.0,.45,seed=8); walls(p,5.6,2.5,4.0,.4); timber(p,5.6,2.5,4.0,.4,4,2); gable(p,4.0,2.6,5.6,2.9,ry=math.pi/2,seed=7); gable(p,2.0,1.35,1.8,3.15,x=1.2,z=1.55,seed=9,ov=.3); walls(p,1.9,.9,1.2,2.5,x=1.2,z=1.55); door(p,-1.2,2.03); [win(p,x,1.85,2.03) for x in (.55,2.0)]; win(p,1.2,3.35,2.47,0,.6,.7,False); win(p,2.83,1.85,0,math.pi/2); win(p,-2.83,1.85,0,-math.pi/2); chimney(p,-1.8,3.4,-.7,2.3); p.bx(1.5,.45,.5,1.2,0,2.4,'wood',.03); [p.blob((.65+i*.37,.58,2.42),.22,'leafL' if i%2 else 'leaf',.9,1,.2,i,'red' if i%2 else 'gold') for i in range(4)]
p=B('cottage'); plinth(p,3.8,4.6,.35,seed=2); walls(p,3.8,1.9,4.6,.3,'wallD'); timber(p,3.8,1.9,4.6,.3,2,2,False); gable(p,3.8,2.5,4.6,2.15,'wallD','hay','hay',.6,rows=5); door(p,0,2.32,w=.95,h=1.65); win(p,1.3,1.35,2.33,0,.45,.55,False); win(p,1.93,1.4,.3,math.pi/2,.55,.6,False); win(p,-1.93,1.4,.3,-math.pi/2,.55,.6,False); chimney(p,1.1,2.5,-1.3,2.1,.55); sack(p,-1.45,0,2.85,.85); [p.tube([(-1.95,.1,2.0-i*.24),(-1.95,.1,.9-i*.02)],.1,'trunk',7) for i in range(1)]; [p.lathe([(.12,-.5),(.12,.5)],'trunk',7,c=(-2.35,.14+j*.22,-.4+(i-.5*j)*.26),rot=R(x=math.pi/2)) for j in range(3) for i in range(4-j)]
# ── trades
p=B('smithy'); plinth(p,5.0,4.4,.35,seed=3); walls(p,5.0,2.7,4.4,.3,'stone'); stones(p,5.0,2.7,4.4,.3,11,seed=6); gable(p,4.4,2.4,5.0,3.0,'wall',ry=math.pi/2,seed=3); door(p,-1.5,2.22,w=1.1,frame='stoneL'); win(p,.6,1.8,2.23,w=.7,mat='stoneL',shut=False); chimney(p,1.5,2.4,-.6,3.6,1.1)
for x in (3.0,5.4):
    for z in (2.0,-1.8): p.box((.22,2.7,.22),(x,1.35,z),'beam',.03); p.beam((x,2.1,z),(x+(.6 if x<4 else -.6),2.7,z),.12,'beam')
p.at(3.95,2.9,.1); [p.box((3.4,.1,.62),(0,-(i-3.5)*.0+.12-(i*.0),-2.2+i*.6),'woodD' if i%3==0 else 'wood',.02,rot=R(z=-.13)) for i in range(8)]; p.pop()
p.box((1.5,.95,1.2),(4.3,.47,-1.2),'stoneD',.05); p.box((1.1,.1,.8),(4.3,.97,-1.2),'fire',.02); [p.ell((3.95+i*.22,1.02,-1.25+.12*(i%2)),(.12,.08,.12),'dark' if i%2 else 'fire',6,4) for i in range(4)]; p.box((1.5,.5,.4),(4.3,1.9,-1.7),'stoneD',.04); p.box((.5,1.6,.4),(4.3,2.8,-1.75),'stoneD',.04)
p.lathe([(.3,0),(.26,.55)],'trunk',9,c=(4.1,0,.9)); p.box((.26,.2,.3),(4.1,.65,.9),'iron',.03); p.box((.3,.14,.75),(4.1,.82,.9),'iron',.04,taper=(1,1)); p.tube([(4.1,.84,1.2),(4.1,.86,1.52)],[.09,.015],'iron',7); barrel(p,3.25,0,1.6,.8); sign(p,-.55,2.75,2.25,0,shape='anvil'); [p.box((.05,.7,.12),(2.55,1.7,-.8+i*.35),'iron',.01) for i in range(5)]
p=B('workshop'); plinth(p,5.6,4.6,.4,seed=4); walls(p,5.6,2.6,4.6,.35); timber(p,5.6,2.6,4.6,.35,4,3); gable(p,4.6,2.6,5.6,2.95,ry=math.pi/2,seed=12); door(p,-1.4,2.33,w=1.7,h=2.1); p.box((1.8,1.2,.07),(1.3,1.75,2.33),'win',0); p.box((2.1,.14,.7),(1.3,1.1,2.6),'wood',.03); [p.box((.1,1.2,.14),(1.3+q,1.75,2.36),'beam',.01) for q in (-.9,-.3,.3,.9)]; p.sheet([[(.1,2.75,2.3),(2.5,2.75,2.3)],[(.1,2.35,3.25),(2.5,2.35,3.25)]],'team',.05); win(p,2.83,1.8,0,math.pi/2); win(p,-2.83,1.8,0,-math.pi/2); chimney(p,1.9,3.3,-.9,2.4)
p.at(-3.6,0,.5); [p.box((.35,.12,3.2),(q*.4,.18+.0,0),'wood',.02) for q in (-1,0,1)]; [p.box((.3,.12,3.0),(q*.38-.1,.34,0),'wood',.02) for q in (-.6,.5)]; [p.box((1.5,.12,.16),(0,.06,q),'beam',.01) for q in (1.1,-1.1)]; p.pop(); p.lathe([(.55,-.09),(.6,-.05),(.6,.05),(.55,.09)],'wood',14,c=(3.05,.62,2.3),rot=R(z=math.pi/2,y=.3),cap=False); [p.box((.07,1.1,.07),(3.05,.62,2.3),'woodD',.01,rot=R(x=i*math.pi/3)) for i in range(3)]
p=B('tailor'); plinth(p,4.6,4.8,.4,seed=6); walls(p,4.6,2.4,4.8,.35); timber(p,4.6,2.4,4.8,.35,3,3,False); p.box((5.1,.22,5.3),(0,2.85,0),'beam',.03); walls(p,4.9,2.1,5.1,2.9,'wall'); timber(p,4.9,2.1,5.1,2.9,4,3); gable(p,4.9,2.7,5.1,4.95,seed=15); door(p,-1.2,2.43); p.box((1.7,1.15,.07),(1.0,1.7,2.43),'win',0); p.box((2.0,.12,.55),(1.0,1.08,2.65),'wood',.03); [p.box((.32,.14,.42),(.4+i*.4,1.2,2.68),m,.05) for i,m in enumerate(('red','team','gold','water'))]; p.sheet([[(-.1,2.75,2.45),(1.0,2.8,2.45),(2.1,2.75,2.45)],[(-.1,2.3,3.4),(1.0,2.36,3.45),(2.1,2.3,3.4)]],'team',.05); [win(p,x,3.95,2.58) for x in (-1.2,1.2)]; [win(p,2.48,3.95,z,math.pi/2) for z in (-1.1,1.1)]; [win(p,-2.48,3.95,z,-math.pi/2) for z in (-1.1,1.1)]; chimney(p,1.5,5.4,-1.4,2.4); p.tube([(-2.8,.0,1.6),(-2.8,2.0,1.6)],.05,'wood',5); p.tube([(-2.8,.0,-.8),(-2.8,2.0,-.8)],.05,'wood',5); p.tube([(-2.8,1.9,1.7),(-2.8,1.9,-.9)],.03,'wood',5); [p.sheet([[(-2.8,1.9,.95-i*.8),(-2.8,1.9,.35-i*.8)],[(-2.74,.8,.97-i*.8),(-2.74,.85,.33-i*.8)]],m,.04) for i,m in enumerate(('red','water'))]
p=B('tavern'); plinth(p,6.8,5.4,.45,seed=9); walls(p,6.8,2.6,5.4,.4,'stone'); stones(p,6.8,2.6,5.4,.4,10,seed=8); p.box((7.4,.26,6.0),(0,3.08,0),'beam',.03); walls(p,7.2,2.3,5.8,3.15); timber(p,7.2,2.3,5.8,3.15,5,3); gable(p,5.8,3.1,7.2,5.4,ry=math.pi/2,seed=21); gable(p,2.4,1.6,2.0,5.7,x=-1.9,z=2.2,seed=22,ov=.35); gable(p,2.4,1.6,2.0,5.7,x=1.9,z=2.2,seed=23,ov=.35)
door(p,0,2.73,w=1.3,h=2.1,arch=True,frame='stoneL'); [win(p,x,1.85,2.73,w=.85,mat='stoneL',shut=False) for x in (-2.2,2.2)]; [win(p,x,4.25,2.93) for x in (-2.4,0,2.4)]; [win(p,x,6.35,3.23,0,.55,.65,False) for x in (-1.9,1.9)]; [win(p,3.63,4.25,z,math.pi/2) for z in (-1.4,1.4)]; [win(p,-3.63,4.25,z,-math.pi/2) for z in (-1.4,1.4)]; chimney(p,2.5,6.0,-1.3,3.2,.8); sign(p,1.05,3.0,2.75,0,shape='mug'); [barrel(p,-3.0+i*.75,0,3.35) for i in range(2)]; barrel(p,-2.6,.85,3.35,.9)
p.bx(1.7,.12,.7,2.4,.72,3.9,'wood',.03); [p.bx(.12,.72,.5,2.4+s*.6,0,3.9,'woodD',.02) for s in (1,-1)]; [p.bx(1.6,.1,.3,2.4,.42,3.9+s*.62,'wood',.03) for s in (1,-1)]; [p.bx(.1,.42,.26,2.4+a*.6,0,3.9+s*.62,'woodD',.01) for s in (1,-1) for a in (1,-1)]; [p.lathe([(.07,0),(.08,.18),(.05,.18)],'wood',8,c=(2.1+i*.5,.84,3.9),cap=True) for i in range(2)]
p=B('market',1.6)
def stall(p,x,z,ry,a,b,goods):
    p.at(x,0,z,ry); [p.box((.12,2.3+(.35 if s<0 else 0),.12),(q*1.25,1.15+(.17 if s<0 else 0),s*.75),'beam',.02) for q in (1,-1) for s in (1,-1)]; p.box((2.7,.1,1.1),(0,.95,.35),'wood',.02); p.box((2.6,.75,.06),(0,.55,.85),'woodD',.02)
    n=7
    for i in range(n): xx=-1.45+i*2.9/n; m=a if i%2 else b; p.sheet([[(xx,2.72,-.95),(xx+2.9/n,2.72,-.95)],[(xx,2.62,0),(xx+2.9/n,2.62,0)],[(xx,2.32,1.15),(xx+2.9/n,2.32,1.15)],[(xx+.02,2.08,1.2),(xx+2.9/n-.02,2.08,1.2)]],m,.04)
    rn=random.Random(int(x*7+z))
    for k,m in enumerate(goods):
        cx=-.9+k*.9; p.box((.75,.16,.8),(cx,1.07,.35),'woodD',.02)
        for i in range(8): p.ell((cx-.22+(i%4)*.15,1.18+(.06 if i>5 else 0),.12+(i//4)*.4+rn.uniform(-.05,.05)),(.1,.09,.1),m,7,5)
    p.pop()
stall(p,-2.3,.4,.25,'team','paper',('red','leafL','gold')); stall(p,2.2,.2,-.3,'paper','leafD',('hay','red','trunk')); stall(p,0,-2.6,math.pi*0,'water','paper',('gold','bone','red')); crate(p,.1,0,.9,.6,.4); sack(p,-.65,0,1.0); sack(p,-.45,0,.45,.9); barrel(p,.55,0,.25,.9); crate(p,3.9,0,-1.5,.7,.1); crate(p,3.95,.7,-1.45,.55,.5); barrel(p,-3.9,0,-1.3)
p=B('hall',2.6); plinth(p,7.4,6.0,.6,seed=11); walls(p,7.4,3.2,6.0,.5,'stone'); stones(p,7.4,3.2,6.0,.5,9,seed=12); corner(p,7.4,6.0,.5,3.7); p.box((7.9,.28,6.5),(0,3.78,0),'stoneL',.04); walls(p,7.4,2.7,6.0,3.9); timber(p,7.4,2.7,6.0,3.9,6,4); gable(p,6.0,3.4,7.4,6.6,ry=math.pi/2,seed=31)
[win(p,x,2.2,3.03,w=.8,h=1.2,arch=True,shut=False,mat='stoneL') for x in (-2.6,2.6)]; door(p,0,3.05,w=1.6,h=2.0,y=.3,arch=True,frame='stoneL'); [p.bx(2.8-i*.5,.2,.5,0,i*.2,3.9-i*.4,'stone',.03) for i in range(2)]; [win(p,x,5.2,3.03,w=.7,h=1.1,shut=False) for x in (-2.7,-.9,.9,2.7)]; [win(p,s*3.73,y,z,s*math.pi/2,w=.7,shut=False) for s in (1,-1) for z in (-1.5,1.5) for y in (2.2,5.2)]
walls(p,2.2,3.6,2.2,9.0,'wall'); timber(p,2.2,1.6,2.2,9.4,1,1,True); p.box((2.7,.25,2.7),(0,9.3,0),'stoneL',.04); p.lathe([(.72,0),(.72,.08)],'paper',18,c=(0,11.75,1.1),rot=R(x=math.pi/2)); p.lathe([(.7,0),(.8,.03),(.8,.12),(.7,.14)],'gold',18,c=(0,11.75,1.1),rot=R(x=math.pi/2),cap=False); p.box((.07,.55,.05),(0,11.97,1.22),'dark',.01); p.box((.4,.07,.05),(.17,11.75,1.22),'dark',.01); hip(p,2.2,2.8,2.2,12.6,ov=.3,k=0); p.lathe([(.05,0),(.02,1.1)],'gold',6,c=(0,15.4,0)); banner(p,-1.75,6.1,3.05,0,.75,1.9); banner(p,1.75,6.1,3.05,0,.75,1.9); chimney(p,2.7,8.0,-1.4,2.2)
p=B('guild',2.4); plinth(p,6.2,6.6,.5,seed=13); walls(p,6.2,3.0,6.6,.4,'stone'); stones(p,6.2,3.0,6.6,.4,9,seed=14); p.box((6.8,.26,7.2),(0,3.5,0),'beam',.03); walls(p,6.6,2.5,7.0,3.6); timber(p,6.6,2.5,7.0,3.6,5,4); p.box((7.2,.24,7.5),(0,6.2,0),'beam',.03); walls(p,6.9,2.2,7.3,6.3); timber(p,6.9,2.2,7.3,6.3,5,4,False); gable(p,6.9,3.9,7.3,8.5,seed=41); door(p,0,3.33,w=1.5,h=2.0,arch=True,frame='stoneL'); [win(p,x,1.95,3.33,w=.75,h=1.1,mat='stoneL',shut=False) for x in (-2.0,2.0)]; [win(p,x,4.9,3.53,w=.65) for x in (-2.2,0,2.2)]; [win(p,x,7.45,3.68,w=.6,h=.8,shut=False) for x in (-2.2,-.75,.75,2.2)]; win(p,0,10.1,3.68,0,.7,.9,False); [win(p,s*(3.33+q),y,z,s*math.pi/2,shut=False) for s in (1,-1) for z in (-2,0,2) for y,q in ((4.9,0),(7.45,.14))]; banner(p,-1.1,6.0,3.55,0,.8,2.0); banner(p,1.1,6.0,3.55,0,.8,2.0); p.lathe([(.5,0),(.55,.05),(.5,.14)],'gold',16,c=(0,6.35,3.75),rot=R(x=math.pi/2)); chimney(p,2.2,9.6,-1.6,2.6,.8)
p=B('bank',2.4); plinth(p,6.6,6.4,.9,seed=15); walls(p,6.4,4.6,6.0,.8,'stoneL'); corner(p,6.4,6.0,.8,5.4,'stone'); p.box((7.0,.36,6.6),(0,5.5,0),'stone',.05); hip(p,6.4,2.4,6.0,5.7,ov=.35,k=.4,seed=16); [p.bx(4.4-i*.0,.3,.42*(3-i),0,i*.3,3.2+.21*(3-i),'stone',.03) for i in range(3)]
for x in (-1.9,-.95,.95,1.9): p.lathe([(.34,0),(.34,.14),(.25,.22),(.22,1.6),(.2,3.0),(.32,3.2),(.34,3.34)],'stone',12,c=(x,.9,3.7))
p.box((4.7,.4,1.2),(0,4.45,3.6),'stone',.04); gable(p,4.7,1.25,1.1,4.65,'stoneL',z=3.6,ov=.12,beams=False,seed=17); p.lathe([(.36,0),(.4,.05),(.36,.1)],'gold',14,c=(0,5.15,4.15),rot=R(x=math.pi/2)); door(p,0,3.05,w=1.3,h=2.0,y=.9,arch=True,frame='stone',mat='woodD',step=False); [win(p,s*3.23,y,z,s*math.pi/2,w=.6,h=1.0,arch=True,shut=False,mat='stone') for s in (1,-1) for z in (-1.6,1.6) for y in (2.4,)]; [win(p,x,2.4,-3.03,math.pi,w=.6,h=1,shut=False,mat='stone') for x in (-1.6,1.6)]
# ── faith and learning
def nave(p,w,h,d,y,z=0,n=3,rh=3.4,wall='stoneL',seed=50,ends=(1,1),but=True):
    walls(p,w,h,d,y,wall,z=z); gable(p,w,rh,d,y+h,wall,z=z,ov=.25,beams=False,seed=seed,ends=ends)
    for s in (1,-1):
        for i in range(n):
            zz=z-d/2+d*(i+.5)/n; win(p,s*(w/2+.02),y+h*.5,zz,s*math.pi/2,w=.7,h=h*.42,arch=True,shut=False,mat='stone')
        if but:
            for i in range(n+1): zz=z-d/2+.3+(d-.6)*i/n; p.box((.75,h*.55,.55),(s*(w/2+.3),y+h*.275,zz),'stone',.04); p.box((.45,h*.4,.45),(s*(w/2+.18),y+h*.7,zz),'stone',.04); p.box((.85,.14,.65),(s*(w/2+.33),y+h*.56,zz),'stoneD',.03,rot=R(z=-s*.35))
def rose(p,x,y,z,r): 
    p.lathe([(r,0),(r,.06)],'win',20,c=(x,y,z-.02),rot=R(x=math.pi/2)); p.lathe([(r-.03,0),(r+.14,.02),(r+.14,.14),(r-.03,.18)],'stone',20,c=(x,y,z-.03),rot=R(x=math.pi/2),cap=False); [p.box((.07,r*2,.1),(x,y,z+.05),'stone',.0,rot=R(z=i*math.pi/4)) for i in range(4)]; p.lathe([(r*.35,0),(r*.45,.03),(r*.45,.1),(r*.35,.12)],'stone',12,c=(x,y,z),rot=R(x=math.pi/2),cap=False)
def flame(p,x,y,z,k=1): p.lathe([(.0,0),(.16*k,.02),(.2*k,.16*k),(.07*k,.2*k),(.055*k,.4*k)],'gold',9,c=(x,y,z)); p.lathe([(.05*k,.0),(.15*k,.16*k),(.11*k,.34*k),(.0,.62*k)],'fire',8,c=(x,y+.38*k,z))
p=B('chapel',2.4); plinth(p,4.8,7.2,.5,seed=51); nave(p,4.6,3.2,7.0,.4,0,3,3.0); door(p,0,5.72,w=1.2,h=1.7,arch=True,frame='stone',y=.1); walls(p,2.6,6.6,2.4,.0,'stoneL',z=4.5); corner(p,2.6,2.4,.0,6.6,'stone') if 0 else None; p.box((3.0,.24,2.8),(0,6.7,4.5),'stone',.04); [win(p,0,5.5,5.72,0,.6,1.1,False,True,'stone')]; [win(p,s*1.32,5.5,4.5,s*math.pi/2,.6,1.1,False,True,'stone') for s in (1,-1)]; spire(p,1.62,4.2,0,6.85,4.5,seg=8,ball=False); flame(p,0,10.9,4.5,1.5); rose(p,0,3.0+.6,5.72,.42)
p=B('cathedral',3.2,26); plinth(p,8.6,15,.7,seed=52); nave(p,7.4,7.2,14.4,.6,0,5,4.4,seed=53)
for s in (1,-1): walls(p,2.6,3.6,13.0,.6,'stoneL',x=s*5.0,z=-.4); p.at(s*5.0,4.2,-.4,s*math.pi/2); tiles(p,2.9,13.2,1.5,'roof','roofD',54+s,6); p.pop(); p.poly([(s*3.7,4.2,-6.9),(s*6.3,4.2,-6.9),(s*3.7,5.7,-6.9),(s*3.7,4.2,6.1),(s*6.3,4.2,6.1),(s*3.7,5.7,6.1)],[(0,1,2),(3,4,5),(1,4,5,2),(0,3,4,1),(0,2,5,3)],'stoneL')
for s in (1,-1):
    for i in range(5): zz=-5.8+i*2.75; win(p,s*6.32,2.4,zz,s*math.pi/2,w=.7,h=1.4,arch=True,shut=False,mat='stone')
    for i in range(6): zz=-6.7+i*2.55; p.box((.8,3.6,.6),(s*6.55,2.0,zz),'stone',.05); p.lathe([(.3,0),(.02,1.1)],'stone',4,c=(s*6.55,3.8,zz)); p.beam((s*6.4,3.7,zz),(s*3.75,6.6,zz),.4,'stone',.35)
    walls(p,3.4,13.5,3.4,0,'stoneL',x=s*3.7,z=7.6); [p.box((3.8,.28,3.8),(s*3.7,y,7.6),'stone',.05) for y in (4.6,9.0,13.5)]
    for sx in (1,-1):
        for sz in (1,-1): p.box((.6,13.2,.6),(s*3.7+sx*1.6,6.6,7.6+sz*1.6),'stone',.05); p.lathe([(.34,0),(.02,1.7)],'stone',4,c=(s*3.7+sx*1.6,13.6,7.6+sz*1.6))
    win(p,s*3.7,11.0,9.32,0,.95,2.2,False,True,'stone'); win(p,s*3.7,6.6,9.32,0,.8,1.6,False,True,'stone'); win(p,s*5.42,11.0,7.6,s*math.pi/2,.95,2.2,False,True,'stone'); win(p,s*3.7,11.0,5.88,math.pi,.95,2.2,False,True,'stone'); door(p,s*3.7,9.34,w=1.0,h=1.6,y=.1,arch=True,frame='stone',step=False); spire(p,2.0,6.8,s*3.7,13.7,7.6,seg=8)
walls(p,4.2,9.0,1.2,0,'stoneL',z=8.2); p.poly([(-2.1,9,7.7),(2.1,9,7.7),(0,11.6,7.7),(-2.1,9,8.7),(2.1,9,8.7),(0,11.6,8.7)],[(0,1,2),(3,5,4),(1,4,5,2),(0,2,5,3),(0,3,4,1)],'stoneL'); rose(p,0,7.0,8.82,1.35); door(p,0,8.85,w=2.0,h=2.2,y=.1,arch=True,frame='stone'); flame(p,0,11.5,8.2,2.2); [p.box((.2,1.1,.2),(x,5.0,8.85),'stone',.04) for x in (-1.2,-.6,0,.6,1.2)]
hip(p,2.6,5.4,2.6,11.6,ov=.2,k=0,z=-3.2,seed=60); p.ell((0,17.1,-3.2),(.2,.24,.2),'gold',9,7); [p.bx(5-i*.8,.22,.7,0,i*.2-.1,10.6-i*.55,'stone',.04) for i in range(3)]
p=B('library',2.4); plinth(p,6.6,5.6,.6,seed=61); walls(p,6.4,5.4,5.4,.5,'stoneL'); corner(p,6.4,5.4,.5,5.9,'stone'); p.box((6.8,.2,5.8),(0,3.3,0),'stone',.04); gable(p,5.4,3.2,6.4,5.9,'stoneL',ry=math.pi/2,seed=62,beams=False,ov=.3); [win(p,x,2.0,2.72,0,.75,1.2,False,True,'stone') for x in (-2.2,2.2)]; [win(p,x,4.5,2.72,0,.7,1.3,False,True,'stone') for x in (-2.2,-.75,.75,2.2)]; door(p,0,2.73,w=1.3,h=1.8,y=.35,arch=True,frame='stone'); [win(p,s*3.22,y,z,s*math.pi/2,.7,1.2,False,True,'stone') for s in (1,-1) for z in (-1.3,1.3) for y in (2.0,4.5)]; tower(p,1.3,8.6,3.3,0,-2.5,'stoneL',10,'cone',2.8,slits=4,seed=63); p.bx(1.0,.5,.8,0,6.9-.2,2.75,'stone',.04) if 0 else None; rose(p,0,7.3,2.74,.01) if 0 else None
p=B('infirmary',2.2); plinth(p,7.0,4.8,.45,seed=64); walls(p,7.0,2.7,4.8,.4,'wall'); corner(p,7.0,4.8,.4,3.1,'stone'); gable(p,4.8,2.8,7.0,3.1,'wall',ry=math.pi/2,seed=65); gable(p,2.4,1.5,1.6,2.9,z=2.7,seed=66,ov=.3,beams=False); [p.box((.2,2.9,.2),(s*1.05,1.45,3.4),'beam',.03) for s in (1,-1)]; door(p,0,2.43,w=1.2); [win(p,x,1.85,2.43) for x in (-2.4,2.4)]; [win(p,s*3.53,1.85,0,s*math.pi/2) for s in (1,-1)]; chimney(p,-2.3,3.8,-1.0,2.4); p.sheet([[(1.5,3.1,2.47),(1.5+.01,2.3,2.47)],[(2.1,3.1,2.47),(2.1,2.3,2.47)]],'white',.0) if 0 else None
[ (p.box((1.6,.4,.8),(-2.3+i*4.6,.2,3.5),'woodD',.03), [p.blob((-2.8+i*4.6+j*.35,.5,3.5+.1*(j%2)),.2,('leaf','leafL','leafD')[j%3],.9,1,.25,j+i*5,'team' if j%2 else 'white') for j in range(4)]) for i in range(2)]
# ── war
p=B('barracks',2.2); plinth(p,8.6,5.0,.45,seed=70); walls(p,8.6,3.0,5.0,.4,'stone'); stones(p,8.6,3.0,5.0,.4,11,seed=71); corner(p,8.6,5.0,.4,3.4); gable(p,5.0,2.7,8.6,3.4,'wall',ry=math.pi/2,seed=72); door(p,0,2.53,w=1.6,h=2.0,arch=True,frame='stoneL'); [win(p,x,2.0,2.53,w=.6,h=.7,shut=False,mat='stoneL') for x in (-3.2,-1.9,1.9,3.2)]; [win(p,s*4.33,2.0,z,s*math.pi/2,w=.6,h=.7,shut=False,mat='stoneL') for s in (1,-1) for z in (-1.2,1.2)]; banner(p,-1.25,3.5,2.6,0,.6,1.5); banner(p,1.25,3.5,2.6,0,.6,1.5); chimney(p,2.8,4.0,-1.0,2.4)
p.at(3.3,0,3.4); p.box((2.2,.1,.1),(0,1.25,0),'wood',.02); p.box((2.2,.1,.1),(0,.35,.12),'wood',.02); [p.box((.1,1.35,.4),(s*1.05,.67,.05),'beam',.02) for s in (1,-1)]; [(p.beam((-.8+i*.4,.1,.35),(-.8+i*.4,2.3,-.1),.05,'wood',None,0),p.lathe([(.05,0),(.09,.08),(.0,.4)],'metal',4,c=(-.8+i*.4,2.3,-.1))) for i in range(5)]; p.pop()
p=B('yard',1.4)
def fence(p,pts,h=1.0):
    for a,b in zip(pts,pts[1:]):
        a=Vector((a[0],0,a[1])); b=Vector((b[0],0,b[1])); L=(b-a).length; n=max(1,int(L/1.6))
        for i in range(n+1): q=a.lerp(b,i/n); p.box((.14,h+.15,.14),(q.x,(h+.15)/2,q.z),'beam',.02)
        for y in (.42*h,.88*h): p.beam(a+Vector((0,y,0)),b+Vector((0,y,0)),.09,'wood',.06,.01)
fence(p,[(-3.6,3.0),(-3.6,-3.0),(3.6,-3.0),(3.6,3.0)]); fence(p,[(-3.6,3.0),(-1.2,3.0)]); fence(p,[(1.2,3.0),(3.6,3.0)])
p.slab([(-3.3,-2.7),(3.3,-2.7),(3.3,2.7),(-3.3,2.7)],.0,.04,'earth',0)
for x,z in ((-2.0,-1.2),(0,-1.7),(2.0,-1.2)): p.box((.14,1.8,.14),(x,.9,z),'beam',.02); p.beam((x-.65,1.35,z),(x+.65,1.35,z),.1,'wood'); p.ell((x,1.2,z),(.27,.4,.22),'hay',9,7); p.ell((x,1.78,z),(.18,.2,.18),'paper',9,7); [p.lathe([(.28,-.03),(.3,0),(.28,.03)],'leather',9,c=(x,q,z),cap=False) for q in (1.05,1.35)]
p.at(-2.7,0,1.7,.5); p.lathe([(.55,0),(.55,.2)],'hay',16,c=(0,1.2,0),rot=R(x=math.pi/2-.2)); [p.lathe([(r,0),(r,.03)],m,16,c=(0,1.2-.0,.2+i*.012),rot=R(x=math.pi/2-.2)) for i,(r,m) in enumerate(((.45,'white'),(.3,'red'),(.14,'gold')))]; [p.beam((s*.4,0,.2),(0,1.6,-.1),.08,'beam') for s in (1,-1)]; p.beam((0,0,-.7),(0,1.4,-.1),.08,'beam'); p.pop()
p.at(2.8,0,1.6,-.5); [p.box((.09,1.2,.35),(s*.75,.6,0),'beam',.02) for s in (1,-1)]; p.box((1.6,.08,.08),(0,1.1,0),'wood',.01); [p.box((.05,.95,.02),(-.55+i*.28,.62,.1),'metal',.005,rot=R(x=-.12)) for i in range(5)]; p.pop()
def horsebox(p,x,z): pass
p=B('stables',2.2); plinth(p,8.0,4.4,.3,seed=74); walls(p,8.0,2.7,1.8,.3,'wallD',z=-1.3); timber(p,8.0,2.7,1.8,.3,5,1,True,z=-1.3); gable(p,4.4,2.4,8.0,3.0,'wallD',ry=math.pi/2,seed=75)
for i in range(5): x=-3.85+i*1.925; p.box((.22,2.8,.22),(x,1.6,2.1),'beam',.03); p.box((.12,1.2,2.4),(x,.9,.85),'wood',.02); 
for i in range(4): x=-2.89+i*1.925; p.box((1.6,1.0,.1),(x,.85,2.1),'wood',.02); p.beam((x-.7,.42,2.17),(x+.7,1.28,2.17),.1,'woodD'); p.ell((x,.5,.3),(.7,.25,.6),'hay',8,5); p.box((1.7,.12,.12),(x,2.6,2.1),'beam',.02)
p.box((2.0,.5,.7),(-3.0,.25,3.3),'woodD',.04); p.box((1.8,.05,.5),(-3.0,.46,3.3),'water',0); [p.lathe([(.55,-.5),(.6,-.45),(.6,.45),(.55,.5)],'hay',12,c=(2.6+i*1.2*(i<2)-(.6 if i==2 else 0)*0,.58+(1.0 if i==2 else 0),3.5),rot=R(x=0,z=math.pi/2)) for i in range(2)]
p=B('keep',3.4,26); plinth(p,8.6,8.6,1.0,seed=80); walls(p,8.4,10.5,8.4,.8,'stone'); stones(p,8.4,10.2,8.4,.9,30,seed=81); [p.box((8.8,.34,8.8),(0,y,0),'stoneL',.05) for y in (4.6,8.0)]; p.box((9.2,.6,9.2),(0,11.4,0),'stone',.05)
for sd in range(4):
    p.at(0,0,0,sd*math.pi/2); [p.box((.75,.75,.4),(-3.9+i*1.3,12.05,4.4),'stone',.04) for i in range(7)]; [p.box((.3,.5,.45),(-3.8+i*.95,10.95,4.35),'stoneL',.03) for i in range(9)]; p.pop()
    if sd: [win(p,math.sin(sd*math.pi/2)*4.22+math.cos(sd*math.pi/2)*x,y,math.cos(sd*math.pi/2)*4.22-math.sin(sd*math.pi/2)*x,sd*math.pi/2,.6,1.1,False,True,'stoneL') for x in (-2,2) for y in (6.3,9.3)]
for sx in (1,-1):
    for sz in (1,-1): tower(p,1.35,13.2,sx*4.1,0,sz*4.1,'stone',12,'cone',3.6,slits=3,seed=int(82+sx+sz*2))
[win(p,x,6.3,4.23,0,.75,1.4,False,True,'stoneL') for x in (-1.7,1.7)]; win(p,0,9.3,4.23,0,1.0,1.4,False,True,'stoneL'); door(p,0,4.25,w=2.0,h=2.0,y=.9,arch=True,frame='stoneL',mat='woodD',step=False); [p.bx(3.2,.3,.5*(3-i),0,i*.3,4.6+.25*(3-i),'stone',.04) for i in range(3)]; banner(p,-1.75+0,4.4,4.4,0,.9,2.4); banner(p,1.75,4.4,4.4,0,.9,2.4)
walls(p,4.6,2.2,4.6,11.6,'stoneL'); hip(p,4.6,3.6,4.6,13.8,ov=.35,k=.2,seed=88)
p=B('greathall',2.8); plinth(p,6.8,10.4,.7,seed=90); walls(p,6.6,4.4,10.2,.6,'stoneL'); corner(p,6.6,10.2,.6,5.0,'stone'); gable(p,6.6,4.2,10.2,5.0,'wall',seed=91); [(win(p,s*3.32,3.0,-3.6+i*2.4,s*math.pi/2,.8,1.6,False,True,'stone'),p.box((.7,3.4,.6),(s*3.55,2.2,-2.4+i*2.4),'stone',.05)) for s in (1,-1) for i in range(4)]; door(p,0,5.13,w=1.8,h=2.1,y=.5,arch=True,frame='stone'); [p.bx(3.0,.25,.5*(2-i),0,i*.25,5.4+.25*(2-i),'stone',.03) for i in range(2)]; win(p,0,6.6,5.13,0,1.1,1.3,False,True,'stone'); banner(p,-2.1,4.6,5.2,0,.9,2.4); banner(p,2.1,4.6,5.2,0,.9,2.4); chimney(p,1.9,6.6,-2.6,3.2,.9); chimney(p,-1.9,6.6,1.6,3.2,.9)
p=B('palace',3.4,26); plinth(p,14.6,8.6,.9,seed=92); walls(p,14.4,7.6,8.4,.8,'stoneL'); corner(p,14.4,8.4,.8,8.4,'stone'); [p.box((14.8,.3,8.8),(0,y,0),'stone',.05) for y in (4.4,8.3)]; gable(p,8.4,4.6,14.4,8.4,'stoneL',ry=math.pi/2,seed=93,beams=False,ov=.35)
for x in (-5.6,-3.6,3.6,5.6): win(p,x,2.7,4.22,0,.9,1.5,False,True,'stone'); win(p,x,6.4,4.22,0,.9,1.7,False,True,'stone')
walls(p,4.8,9.6,1.6,.4,'stoneL',z=4.6); gable(p,4.8,2.6,2.2,10.0,'stoneL',z=4.4,ov=.25,beams=False,seed=94); door(p,0,5.42,w=2.2,h=2.3,y=.8,arch=True,frame='stone',step=False); rose(p,0,7.4,5.42,1.05); [p.bx(5.4-i*.4,.27,.5*(3-i),0,i*.27,5.6+.25*(3-i),'stone',.04) for i in range(3)]; banner(p,-1.85,6.2,5.42,0,.7,2.6); banner(p,1.85,6.2,5.42,0,.7,2.6)
for s in (1,-1): tower(p,1.9,12.5,s*7.3,0,4.0,'stoneL',14,'cone',5.0,slits=4,seed=95+s); tower(p,1.6,10.5,s*7.2,0,-4.0,'stoneL',12,'cone',4.2,slits=3,seed=98+s); chimney(p,s*3.4,10.6,-1.6,3.0,.9); [win(p,s*x,6.4,-4.22,math.pi,.9,1.7,False,True,'stone') for x in (2,5)]
tower(p,2.0,17.5,0,0,-3.6,'stoneL',14,'cone',5.6,slits=5,seed=101)
# walls and gate, built along x, 8 m long
p=B('wall',2.4); p.box((8.05,4.2,1.7),(0,2.1,0),'stone',.0,cut=[-1.2,1.2]); stones(p,8,4.0,1.7,.1,22,seed=110,sides=(0,2)); p.box((8.05,.3,2.2),(0,4.3,0),'stoneL',.0); [p.box((.8,.8,.42),(-3.4+i*1.36,4.8,.88),'stone',.04) for i in range(6)]; p.box((8.05,.45,.36),(0,4.6,.9),'stone',0); p.box((8.05,.5,.3),(0,4.6,-.92),'stone',0); [p.box((.28,.45,.34),(-3.6+i*.9,3.95,1.0),'stoneD',.03) for i in range(9)]; p.box((8.05,.5,2.1),(0,.25,0),'stoneD',0)
p=B('tower',2.6); tower(p,2.0,7.4,seg=14,seed=111,slits=4); 
p=B('towerc',2.6); tower(p,2.0,7.0,seg=14,top='cone',roofh=3.4,seed=112,slits=4)
p=B('gate',2.8); [tower(p,1.8,8.4,s*3.6,0,.2,seg=14,seed=113+s,slits=3) for s in (1,-1)]; p.box((5.6,3.6,2.8),(0,6.2,0),'stone',.03); [p.box((.75,.75,.4),(-2.0+i*1.33,8.45,1.3),'stone',.04) for i in range(4)]; p.box((5.6,.4,3.2),(0,8.0,0),'stoneL',.03); [p.box((1.2,4.6,2.8),(s*2.3,2.3,0),'stone',.03) for s in (1,-1)]
for i in range(11): a=(i+.5)/11*math.pi; p.box((.5,.62,3.0),(math.cos(a)*1.85,3.0+math.sin(a)*1.55,0),'stoneL',.05,rot=R(z=a))
[p.box((.12,2.4,.12),(-1.5+i*.5,4.0,.9),'iron',.01) for i in range(7)]; [p.box((3.2,.12,.12),(0,3.3+i*.55,.9),'iron',.01) for i in range(3)]; banner(p,0,7.6,1.45,0,1.3,2.4); 
for s in (1,-1): p.at(s*1.55,0,-1.6,s*1.25); p.box((1.7,3.6,.16),(-s*.85,1.8,0),'woodD',.02); [p.box((1.7,.16,.06),(-s*.85,y,.1),'iron',.01) for y in (.7,1.8,2.9)]; p.pop()
p=B('palisade',1.6); rn=random.Random(3); [p.lathe([(.2,0),(.19,2.3),(.02,2.75)],'trunk' if i%3 else 'wood',7,c=(-3.8+i*.4,rn.uniform(-.15,.1),rn.uniform(-.04,.04))) for i in range(20)]; [p.box((8,.16,.14),(0,y,-.2),'beam',.02) for y in (.8,1.9)]
p=B('watch',2.2); [p.beam((sx*1.5,0,sz*1.5),(sx*1.0,6.0,sz*1.0),.26,'beam') for sx in (1,-1) for sz in (1,-1)]; [p.beam((sx*1.42,1.0,1.42*sz) if a else (1.42*sz,1.0,sx*1.42),(-sx*1.2,3.8,1.2*sz) if a else (1.2*sz,3.8,-sx*1.2),.14,'beam') for sx in (1,-1) for sz in (1,-1) for a in (0,1)]; p.box((3.0,.2,3.0),(0,6.0,0),'wood',.03); [p.at(0,6.1,0,i*math.pi/2).box((3.0,.9,.1),(0,.5,1.45),'wood',.02).pop() for i in range(4)]; [p.box((.16,2.2,.16),(sx*1.3,7.1,sz*1.3),'beam',.02) for sx in (1,-1) for sz in (1,-1)]; hip(p,2.8,1.8,2.8,8.2,ov=.4,k=0,seed=115); p.box((.5,6.0,.08),(0,3.0,1.6),'wood',.0) if 0 else None; [p.beam((s*.28,0,2.2),(s*.28,6.1,1.5),.09,'wood') for s in (1,-1)]; [p.box((.6,.06,.08),(0,.4+i*.5,2.15-i*.057),'wood',.01) for i in range(12)]
# ── land and work
p=B('farm',2.4); plinth(p,6.4,5.0,.4,seed=120); walls(p,6.4,3.0,5.0,.35,'red'); [p.box((.07,3.0,.05),(-3.1+i*.62,1.85,2.52),'woodD',0) for i in range(11)]; [p.at(0,.35,0,sd*math.pi/2).box((.16,3.0,.12),(sg*((6.4 if sd%2==0 else 5.0)/2-.06),1.5,(5.0 if sd%2==0 else 6.4)/2),'wall',.02).pop() for sd in range(4) for sg in (1,-1)]; gable(p,5.0,3.0,6.4,3.35,'red',ry=math.pi/2,seed=121,beams=False); p.box((2.4,2.6,.12),(0,1.65,2.54),'woodD',.02); [p.box((.16,2.7,.1),(x,1.7,2.62),'wall',.02) for x in (-1.2,0,1.2)]; p.box((2.5,.16,.1),(0,3.0,2.62),'wall',.02); [p.beam((s*1.1,.45,2.62),(s*.1,2.9,2.62),.12,'wall',.06) for s in (1,-1)]; p.box((.9,.9,.1),(3.24,4.3,0),'woodD',.02,rot=R(y=math.pi/2)); [p.lathe([(.6,-.55),(.65,-.5),(.65,.5),(.6,.55)],'hay',14,c=(-4.2+(i%2)*.1,.62+(i//2)*1.1,1.4-(i%2)*1.3-(.65 if i>1 else 0)),rot=R(z=math.pi/2)) for i in range(3)]; p.at(4.3,0,1.6,.4); p.box((1.3,.12,2.2),(0,.75,0),'wood',.02); [p.box((.08,.5,2.2),(s*.62,1.0,0),'wood',.02) for s in (1,-1)]; [p.lathe([(.45,-.05),(.5,-.03),(.5,.03),(.45,.05)],'woodD',14,c=(s*.76,.5,-.3),rot=R(z=math.pi/2),cap=False) for s in (1,-1)]; [p.box((.05,.95,.07),(s*.76,.5,-.3),'woodD',0,rot=R(x=i*math.pi/3)) for s in (1,-1) for i in range(3)]; [p.beam((s*.5,.75,1.1),(s*.4,.25,2.4),.08,'wood') for s in (1,-1)]; p.ell((0,.95,-.1),(.55,.4,.95),'hay',9,6); p.pop()
p=B('field',1.0)
for i in range(9): z=-3.8+i*.95; p.lathe([(.3,-4),(.34,-3.6),(.34,3.6),(.3,4)],'earth',6,1,.55,c=(0,.02,z),rot=R(z=math.pi/2))
rn=random.Random(5); [p.lathe([(.05,0),(.13,.45),(.17,.68),(.0,.95)],'hay' if rn.random()<.75 else 'gold',5,c=(-3.7+j*.5+rn.uniform(-.1,.1),.1,-3.8+i*.95+rn.uniform(-.08,.08))) for i in range(9) for j in range(16)]
p=B('fieldg',1.0); [p.lathe([(.3,-4),(.34,-3.6),(.34,3.6),(.3,4)],'earth',6,1,.55,c=(0,.02,-3.8+i*.95),rot=R(z=math.pi/2)) for i in range(9)]; [p.blob((-3.6+j*.8,.25,-3.8+i*.95),.24,'leafL' if (i//3)%2 else 'leafD',.85,1,.2,i*j%9,'leaf') for i in range(9) for j in range(10)]
p=B('mill',2.6); tower(p,2.3,6.4,seg=14,mat='stoneL',top=None,seed=122,slits=0,flare=1.0,band=False); p.lathe([(2.3*1.0,0),(2.42,.08),(2.42,.24),(2.2,.3)],'beam',14,c=(0,6.3,0),cap=False); spire(p,2.35,2.6,0,6.6,0,seg=14,fl=1.1); door(p,0,2.45,w=1.1,h=1.8,frame='beam'); [win(p,math.sin(a)*2.3,3.7,math.cos(a)*2.3,a,.55,.7,False) for a in (0,2.1,4.2)]; p.tube([(0,6.2,1.9),(0,6.3,3.0)],.17,'beam',8); sack(p,1.6,0,2.6); sack(p,2.0,0,2.2,.9); sack(p,1.75,.45,2.4,.8)
p=B('rotor',1.0); p.ell((0,0,0),(.32,.32,.25),'beam',9,6)
for i in range(4): p.at(0,0,.05,0,1,0,i*math.pi/2+.2); p.box((.17,4.6,.14),(0,2.3,0),'beam',.02); [p.box((1.15,.06,.06),(.42,.9+j*.62,0),'wood',0) for j in range(7)]; [p.box((.06,3.8,.06),(x,2.75,0),'wood',0) for x in (.4,.95)]; p.sheet([[(.05,.85,.06),(.98,.85,-.04)],[(.05,4.6,.06),(.98,4.6,-.04)]],'paper',.03); p.pop()
p=B('manor',2.6); plinth(p,8.8,6.0,.6,seed=125); walls(p,8.8,3.0,6.0,.5,'stone'); stones(p,8.8,3.0,6.0,.5,10,seed=126); corner(p,8.8,6.0,.5,3.5); p.box((9.3,.24,6.5),(0,3.55,0),'beam',.03); walls(p,9.0,2.6,6.2,3.6); timber(p,9.0,2.6,6.2,3.6,6,3); gable(p,6.2,3.4,9.0,6.2,ry=math.pi/2,seed=127); walls(p,3.4,6.6,2.0,0,'stone',x=-2.6,z=3.3); gable(p,3.4,2.5,2.4,6.6,x=-2.6,z=3.1,seed=128,ov=.35); door(p,.8,3.03,w=1.4,h=2.0,y=.3,arch=True,frame='stoneL'); win(p,-2.6,2.0,4.32,0,1.0,1.2,False,True,'stoneL'); win(p,-2.6,5.0,4.32,0,1.0,1.2,False,True,'stoneL'); win(p,3.2,2.1,3.03,w=.8,h=1.0,shut=False,mat='stoneL'); [win(p,x,4.9,3.13) for x in (.8,3.2)]; [win(p,s*(4.43+q),y,z,s*math.pi/2,shut=False) for s in (1,-1) for z in (-1.4,1.4) for y,q in ((2.1,0),(4.9,.1))]; chimney(p,3.0,7.4,-1.4,3.0,.8); chimney(p,-.4,8.2,-1.4,2.4,.8); banner(p,2.0,6.0,3.15,0,.7,1.7)
p=B('docks',2.0); [p.box((.5,.14,9.4),(-2.2+i*.55,.55,3.0),'wood' if i%3 else 'woodD',.02) for i in range(9)]; [p.lathe([(.17,-1.6),(.17,1.15)],'trunk',8,c=(s*2.45,0,-1.2+i*2.9)) for s in (1,-1) for i in range(4)]; [p.lathe([(.2,1.1),(.23,1.14),(.2,1.25)],'iron',8,c=(s*2.45,0,-1.2+i*2.9)) for s in (1,-1) for i in range(4)]; crate(p,-1.4,.62,.2,.8,.2); crate(p,-1.35,1.42,.2,.6,.5); barrel(p,1.6,.62,.6); barrel(p,1.2,.62,1.3); sack(p,1.7,.62,2.0); p.box((.3,4.4,.3),(-1.9,2.7,5.4),'beam',.03); p.beam((-1.9,4.7,5.4),(1.5,5.6,5.4),.22,'beam'); p.beam((-1.9,3.6,5.4),(-.2,5.1,5.4),.14,'beam'); p.tube([(1.4,5.5,5.4),(1.4,2.6,5.4)],.03,'paper',4); crate(p,1.4,1.9,5.4,.7)
p=B('warehouse',2.4); plinth(p,8.0,6.2,.5,seed=130); walls(p,8.0,3.8,6.2,.4,'wallD'); timber(p,8.0,3.8,6.2,.4,5,4); gable(p,6.2,3.4,8.0,4.2,'wallD',ry=math.pi/2,seed=131); door(p,-1.6,3.13,w=2.2,h=2.4); [win(p,x,2.2,3.13,shut=False) for x in (1.2,2.9)]; p.beam((4.0,6.4,0),(5.2,6.4,0),.2,'beam'); p.tube([(5.1,6.3,0),(5.1,3.6,0)],.03,'paper',4); sack(p,5.1,3.0,0,1.1); crate(p,1.2,0,3.8,.9,.1); crate(p,2.2,0,3.9,.8,.4); crate(p,1.6,.9,3.8,.7,.3); [barrel(p,3.2+i*.72,0,3.8) for i in range(2)]
p=B('ship',2.0); hull=[]
for z,w,y0,yt in ((-5.4,1.1,-.1,2.6),(-4.4,1.75,-.6,2.2),(-2.4,2.1,-.9,1.7),(0,2.2,-1.0,1.5),(2.4,1.95,-.9,1.65),(4.4,1.2,-.5,2.1),(5.6,.4,.2,2.8),(6.1,.06,.9,3.1)): hull.append([(math.sin(a)*w*(1 if abs(a)>1.3 else .97),y0+(yt-y0)*(1-math.cos(a)) if abs(a)<1.57 else yt,z) for a in (-1.571,-1.15,-.75,-.35,0,.35,.75,1.15,1.571)])
p.sheet(hull,'wood',.14); p.paint(lambda c,n:'woodD' if int((c.y+3)*2.2)%3==0 else None); [p.tube([Vector(r[i])+Vector((0,.06,0)) for r in hull],.12,'team' if 0 else 'beam',6) for i in (0,8)]; p.slab([(h[0][0]*.94,h[0][2]) for h in hull[:-1]]+[(h[8][0]*.94,h[8][2]) for h in hull[:-1]][::-1],.8,.92,'wood',0); p.box((3.2,.9,2.2),(0,2.2,-4.3),'wood',.04); p.box((3.5,.14,2.5),(0,2.7,-4.3),'woodD',.03); p.tube([(0,.8,.3),(0,9.6,.3)],[.2,.12],'beam',9); p.tube([(-3.2,8.0,.45),(3.2,8.0,.45)],.1,'beam',7); p.sheet([[(x*(2.9+.25*v),7.9-v*4.6,.55+1.15*math.sin(v*2.6)*(1-.35*x*x)) for x in (-1,-.6,-.2,.2,.6,1)] for v in (0,.2,.4,.6,.8,1)],'paper',.05); p.paint(lambda c,n:'team' if abs(c.x)<.65 or abs(abs(c.x)-2.2)<.25 else None); [p.tube([(s*2.1,1.6,.2),(0,9.2,.3)],.03,'dark',4) for s in (1,-1)]; p.tube([(0,1.0,5.8),(0,9.2,.3)],.03,'dark',4); p.lathe([(.55,0),(.7,.1),(.75,.8),(.6,.8)],'woodD',10,c=(0,8.4,.3)); p.sheet([[(0,9.7,.3),(0,9.3,.3)],[(.1,9.65,-.6),(.1,9.3,-.6)],[(-.05,9.5,-1.6),(-.05,9.45,-1.6)]],'team',.03)
p=B('adit',2.4)
for i,(x,y,z,r) in enumerate(((0,1.6,-3.2,4.6),(-4.2,.6,-1.8,3.0),(4.3,.7,-2.0,3.1),(-2.2,3.2,-4.0,3.2),(2.6,3.0,-4.4,3.4),(0,5.0,-5.0,2.8),(-6.2,0,-2.4,2.0),(6.3,0,-2.2,1.9))): p.boulder((x,y,z),r,140+i,'stone',.9,'leafD' if i in (3,4,5) else 'stoneL')
p.box((2.5,2.8,.4),(0,1.4,.95),'dark',0); [p.box((.4,2.9,.5),(s*1.35,1.45,1.2),'beam',.04) for s in (1,-1)]; p.box((3.6,.45,.6),(0,3.05,1.25),'beam',.04); [p.beam((s*1.3,2.2,1.4),(s*.6,2.95,1.4),.2,'beam') for s in (1,-1)]; [p.box((.09,.09,6.0),(s*.45,.16,3.9),'iron',.01) for s in (1,-1)]; [p.box((1.5,.1,.24),(0,.08,1.4+i*.75),'woodD',.02) for i in range(8)]; p.box((1.1,.65,1.5),(0,.72,4.0),'woodD',.03,taper=(1.18,1.12)); [p.blob((-.25+(i%2)*.5,1.1,3.6+(i//2)*.4),.28,'stoneD',.8,1,.3,i,'iron') for i in range(5)]; [p.lathe([(.2,-.05),(.2,.05)],'iron',9,c=(s*.45,.3,3.5+q),rot=R(z=math.pi/2)) for s in (1,-1) for q in (0,1.0)]; [flame(p,s*1.75,2.1,1.35,.55) for s in (1,-1)]
p=B('headframe',2.0); [p.beam((sx*1.7,0,sz*1.5),(sx*.5,6.4,sz*.5),.26,'beam') for sx in (1,-1) for sz in (1,-1)]; [p.beam((sx*1.35,1.9,sz*1.2),(-sx*.95,4.2,sz*.85),.15,'beam') for sx in (1,-1) for sz in (1,-1)]; p.box((1.6,.3,1.6),(0,6.4,0),'beam',.03); p.lathe([(.85,-.1),(.95,-.08),(.95,.08),(.85,.1)],'iron',16,c=(0,7.2,0),rot=R(z=math.pi/2),cap=False); [p.box((.09,1.7,.09),(0,7.2,0),'woodD',0,rot=R(x=i*math.pi/3)) for i in range(3)]; [p.box((.14,1.5,.2),(s*.4,7.0,0),'beam',.02) for s in (1,-1)]; p.tube([(0,7.2,.9),(0,.6,.6)],.035,'paper',4); p.box((2.4,.5,2.4),(0,.25,0),'woodD',.03); p.box((1.6,.1,1.6),(0,.5,0),'dark',0); p.lathe([(.3,0),(.42,.1),(.45,.7),(.38,.7)],'wood',11,c=(0,.9,.6)); [p.blob((2.6+math.cos(i*2)*.7,.3,.6+math.sin(i*2)*.7),.5-.03*i,'stoneD',.7,1,.3,i,'stone') for i in range(6)]
p=B('smelter',2.4); plinth(p,5.0,4.4,.4,seed=150); walls(p,5.0,3.0,4.4,.35,'stoneD'); stones(p,5.0,3.0,4.4,.35,14,'stone','stoneL',151); gable(p,4.4,2.0,5.0,3.35,'stoneD',ry=math.pi/2,seed=152,beams=False); door(p,-1.3,2.23,w=1.3,frame='stoneL'); p.lathe([(1.3,0),(1.2,1.2),(.8,4.5),(.75,7.0),(.95,7.2),(.95,7.5)],'stone',12,c=(3.4,0,0)); p.lathe([(.7,7.42),(.7,7.52)],'fire',12,c=(3.4,0,0)); p.box((.9,.9,.3),(3.4,.75,1.12),'fire',.0); [p.box((.3,.34,.4),(3.4+math.cos(a)*.58,1.0+math.sin(a)*.58,1.2),'stoneL',.03,rot=R(z=a)) for a in [i*math.pi/6 for i in range(7)]]; [p.box((.5,.14,.24),(1.3+(i%3)*.28,.1+(i//3)*.15,3.0),'iron',.03) for i in range(8)]
# ── small things about town
p=B('well',1.0); p.lathe([(1.0,0),(1.0,.85),(.72,.85),(.72,.2)],'stone',14,cap=False); p.lathe([(.96,.83),(1.08,.86),(1.08,.98),(.68,.98),(.68,.84)],'stoneL',14,cap=False); p.lathe([(.72,.35),(.72,.36)],'water',14); [p.box((.16,2.2,.16),(s*.95,1.2,0),'beam',.02) for s in (1,-1)]; p.tube([(-1.0,1.9,0),(1.15,1.9,0)],.07,'wood',7); p.tube([(0,1.9,0),(0,1.2,0)],.025,'paper',4); p.lathe([(.15,0),(.2,.3),(.16,.3)],'wood',9,c=(0,.95,0)); gable(p,1.5,.85,2.1,2.2,'beam',ry=math.pi/2,ov=.12,beams=False,seed=160,rows=3)
rn=random.Random(9); [p.at(0,.15+rn.random()*.5,0,rn.uniform(0,TAU)).box((.32,.2,.08),(0,0,1.0),'stoneL' if i%2 else 'stoneD',.03).pop() for i in range(12)]
p=B('fountain',1.4); p.lathe([(2.3,0),(2.3,.55),(2.0,.55),(2.0,.3)],'stoneL',12,cap=False); p.lathe([(2.02,.44),(2.02,.45)],'water',12); p.lathe([(2.25,.52),(2.4,.56),(2.4,.68),(1.95,.68),(1.95,.54)],'stone',12,cap=False); p.lathe([(.5,.3),(.4,.5),(.28,1.5),(.34,1.65),(1.05,1.8),(1.1,1.95),(.95,1.95),(.9,1.86)],'stone',12,cap=False); p.lathe([(.93,1.88),(.93,1.89)],'water',12); p.lathe([(.22,1.85),(.16,2.5),(.24,2.6),(.24,2.7)],'stone',10); flame(p,0,2.7,0,1.3)
p=B('cart',1.2); p.box((1.5,.12,2.6),(0,.9,0),'wood',.02); [p.box((.1,.55,2.6),(s*.72,1.2,0),'wood',.02) for s in (1,-1)]; p.box((1.5,.55,.1),(0,1.2,-1.28),'wood',.02); [p.lathe([(.52,-.06),(.6,-.04),(.6,.04),(.52,.06)],'woodD',16,c=(s*.88,.6,-.3),rot=R(z=math.pi/2),cap=False) for s in (1,-1)]; [p.box((.06,1.12,.08),(s*.88,.6,-.3),'woodD',0,rot=R(x=i*math.pi/4)) for s in (1,-1) for i in range(4)]; [p.beam((s*.6,.88,1.3),(s*.5,.35,3.0),.09,'wood') for s in (1,-1)]; sack(p,-.3,.95,-.7); sack(p,.32,.95,-.6); sack(p,0,.95,.1); barrel(p,.3,.95,.75,.75); crate(p,-.35,.95,.75,.5)
p=B('fence',1.0); fence(p,[(-2,0),(2,0)])
p=B('hay',1.2); p.lathe([(1.2,0),(1.35,.7),(1.15,1.5),(.55,2.3),(.05,2.7)],'hay',11,wob=.03); p.tube([(0,2.4,0),(0,3.1,0)],.05,'wood',5)
p=B('grave',.8); p.box((.7,.95,.18),(0,.45,0),'stone',.05); p.lathe([(.35,-.09),(.35,.09)],'stone',14,c=(0,.92,0),rot=R(x=math.pi/2)); p.box((.9,.16,.4),(0,.06,0),'stoneD',.03); p.lathe([(.12,0),(.14,.02),(.12,.04)],'gold',10,c=(0,.9,.08),rot=R(x=math.pi/2)); p.blob((0,.05,.8),.5,'leafD',.3,1,.1,3)
p=B('banner',1.0); p.tube([(0,0,0),(0,5.2,0)],[.09,.06],'wood',7); p.ell((0,5.28,0),(.12,.14,.12),'gold',8,6); p.lathe([(.3,0),(.3,.2),(.16,.3)],'stone',8)
p=B('tent',1.8); p.lathe([(2.1,0),(2.0,1.9)],'team2',12,wob=.02,cap=False); p.paint(lambda c,n:'team' if int((math.atan2(c.z,c.x)+math.pi)/TAU*12)%2 else None); p.lathe([(2.35,1.82),(2.3,1.95),(1.1,3.2),(.12,4.4)],'team2',12,cap=False); p.paint(lambda c,n:'team' if int((math.atan2(c.z,c.x)+math.pi)/TAU*12)%2==0 else None); p.tube([(0,4.2,0),(0,5.3,0)],.05,'wood',5); p.sheet([[(0,5.3,0),(0,4.85,0)],[(.5,5.2,.04),(.5,4.9,.04)],[(1.1,5.08,0),(1.1,5.06,0)]],'team',.03); p.box((.9,1.7,.06),(0,.85,2.0),'dark',0); [p.sheet([[(s*.45,1.8,2.05),(s*.5,0,2.08)],[(s*.95,1.75,2.0),(s*1.0,0,2.0)]],'team2',.05) for s in (1,-1)]
p=B('stand',2.0); 
for i in range(4): p.box((9,.14,1.0),(0,.5+i*.5,-i*.95),'wood',.02); p.box((9,.5,.1),(0,.3+i*.5,.45-i*.95),'woodD',.02)
[p.box((.2,2.4+(1.9 if k else 0),.2),(x,1.2+(.95 if k else 0),-3.3 if k else .5),'beam',.02) for x in (-4.4,0,4.4) for k in (0,1)]; [p.box((.2,2.4,.2),(x,2.9,.5),'beam',.02) for x in (-4.4,0,4.4)]; [p.sheet([[(-4.6+i*.92,4.5,-3.5),(-3.68+i*.92,4.5,-3.5)],[(-4.6+i*.92,4.25,-1.4),(-3.68+i*.92,4.25,-1.4)],[(-4.6+i*.92,4.05,.8),(-3.68+i*.92,4.05,.8)],[(-4.5+i*.92,3.6,.85),(-3.78+i*.92,3.6,.85)]],'team' if i%2 else 'team2',.05) for i in range(10)]
p=B('tilt',1.0); [p.box((.14,1.35,.14),(-11+i*2,.67,0),'beam',.02) for i in range(12)]; [p.box((1.96,.95,.06),(-10+i*2,.8,0),'team' if i%2 else 'team2',.02) for i in range(11)]; p.box((22.2,.12,.16),(0,1.32,0),'wood',.02)
p=B('bridge',2.0); [p.box((3.4,.16,.42),(0,1.2*math.cos((i-9)/9*1.2)-.2,-3.9+i*.43),'wood' if i%4 else 'woodD',.02) for i in range(19)]; [p.box((.16,1.0,.16),(s*1.6,1.2*math.cos((i*3-9)/9*1.2)+.35,-3.9+i*3*.43),'beam',.02) for s in (1,-1) for i in range(7)]; [p.tube([(s*1.6,1.2*math.cos((i-9)/9*1.2)+.75,-3.9+i*.43) for i in range(0,19,3)],.07,'beam',6) for s in (1,-1)]
p=B('stump',.8); p.lathe([(.5,0),(.38,.12),(.34,.42)],'trunk',9); p.lathe([(.32,.41),(.32,.43)],'wood',9); p.beam((.1,.4,0),(.5,1.0,.1),.05,'wood'); p.box((.05,.2,.28),(.14,.48,0),'iron',.01,rot=R(z=-.7))
p=B('cloister',2.0); [p.box((.8,.5,6.4),(s*3.0,.25,0),'stone',.03) for s in (1,-1)]; [p.box((6.8,.5,.8),(0,.25,s*3.0),'stone',.03) for s in (-1,)]
for (x0,z0),(x1,z1) in (((-3,3),(-3,-3)),((-3,-3),(3,-3)),((3,-3),(3,3))):
    for i in range(5): p.lathe([(.24,0),(.16,.12),(.14,1.6),(.26,1.85)],'stoneL',9,c=(x0+(x1-x0)*i/4,.5,z0+(z1-z0)*i/4))
[p.box((1.2,.3,7.2),(s*3.0,2.5,0),'stone',.03) for s in (1,-1)]; p.box((7.2,.3,1.2),(0,2.5,-3.0),'stone',.03); [(p.at(s*3.0,3.5,0,s*math.pi/2),tiles(p,1.0,7.6,.85,'roof','roofD',160+s,3),p.pop(),p.at(s*3.0,3.5,0,-s*math.pi/2),tiles(p,1.0,7.6,.85,'roof','roofD',163+s,3),p.pop()) for s in (1,-1)]; p.at(0,3.5,-3.0,0); tiles(p,1.0,7.0,.85,'roof','roofD',166,3); p.pop(); p.at(0,3.5,-3.0,math.pi); tiles(p,1.0,7.0,.85,'roof','roofD',167,3); p.pop()
p.slab([(-2.4,-2.4),(2.4,-2.4),(2.4,2.6),(-2.4,2.6)],0,.1,'leafD',.02); [p.blob((x,.35,z),.45,'leaf',.8,1,.2,int(x*3+z),t) for x,z,t in ((-1.6,-1.6,'white'),(1.6,-1.6,'team'),(-1.6,1.4,'gold'),(1.6,1.4,'white'))]; p.join('b_well',0,0,0,0,.7)
write('town')
