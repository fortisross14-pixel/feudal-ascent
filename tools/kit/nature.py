"""Trees, stones, the horse, small settlements for the map, and light figures for battles."""
from lib import *
def N(n,**k): return P(n,**{**dict(reach=1.2,ground=True,angle=2,rays=26),**k})
def trunk(p,pts,rad,seg=7,mat='trunk'): p.tube(pts,rad,mat,seg)
# ── trees, metres
for v,(h,cr) in enumerate(((5.2,1.0),(6.4,1.15),(4.2,.9))):
    p=N(f'n_oak{v}'); rn=random.Random(20+v); trunk(p,[(0,-.1,0),(.05,h*.22,0),(0,h*.55,.05)],[.42*cr,.25*cr,.16*cr]); trunk(p,[(0,h*.3,0),(.8*cr,h*.55,.25)],[.15,.09],5); trunk(p,[(0,h*.32,0),(-.75*cr,h*.56,-.3)],[.14,.08],5)
    for i in range(5): a=i*1.256+v; p.blob((math.cos(a)*1.0*cr,h*.62+rn.uniform(-.2,.25),math.sin(a)*1.0*cr),1.15*cr,('leaf','leafD','leaf')[i%3],.8,2 if i<2 else 1,.16,i+v*7,'leafL','leafD')
    p.blob((0,h*.86,0),1.35*cr,'leaf',.8,2,.15,v+3,'leafL','leafD')
for v,h in enumerate((6.6,8.2)):
    p=N(f'n_pine{v}'); trunk(p,[(0,-.1,0),(0,h*.4,0)],[.26,.14]); n=5+v
    for i in range(n):
        k=1-i/(n+.6); y=h*(.16+.8*i/n); r=1.75*k*(1+.1*v)
        p.lathe([(r*.1,h*.24*k+.5),(r*.62,.38*k+.12),(r,-.12),(r*.55,.05),(0,.16)],'leafD',9,c=(0,y,0),rot=R(y=i*.7),wob=.07,cap=False); p.paint(lambda c,n_:'leaf' if n_.y>.42 else None)
p=N('n_birch'); trunk(p,[(0,-.1,0),(.1,2.2,.05),(.02,4.4,0)],[.17,.13,.07],7,'bone'); p.paint(lambda c,n:'dark' if (int(c.y*3.7)+int(math.atan2(c.z,c.x)*1.5))%6==0 else None)
[p.blob((math.cos(i*2.2)*.6,2.9+i*.45,math.sin(i*2.2)*.6),.95-.08*i,'leafL' if i%2 else 'leaf',1.05,1,.16,i+30,'leafL','leaf') for i in range(6)]
p=N('n_fruit'); trunk(p,[(0,-.1,0),(.08,.9,0),(0,1.7,0)],[.2,.14,.1]); [p.blob((math.cos(i*1.6)*.65,2.0+(i%2)*.3,math.sin(i*1.6)*.65),.85,'leaf',.85,1,.15,i+40,'leafL','leafD') for i in range(4)]; p.blob((0,2.7,0),.95,'leaf',.85,1,.15,44,'leafL','leafD'); [p.ell((math.cos(i*.9)*1.35,1.95+(i%3)*.33,math.sin(i*.9)*1.35),(.1,.1,.1),'red',6,4) for i in range(8)]
p=N('n_bush'); [p.blob((x,.32,z),r,m,.8,1,.18,i,'leafL','leafD') for i,(x,z,r,m) in enumerate(((0,0,.62,'leaf'),(.5,.15,.42,'leafD'),(-.45,.2,.45,'leaf')))]
p=N('n_flower'); 
for i in range(9): a=i*2.4; r=.1+.045*i; x,z=math.cos(a)*r,math.sin(a)*r; p.beam((x*.8,0,z*.8),(x,.26+.05*(i%3),z),.025,'leaf',.012,0); p.blob((x,.3+.05*(i%3),z),.065,('white','gold','team','c1')[i%4],.7,0,0,i)
p=N('n_grass'); 
for i in range(9): a=i*2.4; r=.03+.03*i; x,z=math.cos(a)*r,math.sin(a)*r; p.poly([(x-.03*math.sin(a),0,z+.03*math.cos(a)),(x+.03*math.sin(a),0,z-.03*math.cos(a)),(x*1.5,.24+.12*(i%3),z*1.5)],[(0,1,2)],'leaf' if i%2 else 'leafL')
p=N('n_reed'); 
for i in range(10): a=i*2.4; r=.05+.05*i; x,z=math.cos(a)*r,math.sin(a)*r; p.poly([(x-.03,0,z),(x+.03,0,z),(x*1.25,.8+.25*(i%3),z*1.25)],[(0,1,2)],'leafL' if i%2 else 'leaf'); (p.tube([(x*1.25,.75+.25*(i%3),z*1.25),(x*1.3,1.0+.25*(i%3),z*1.3)],.035,'trunk',5) if i%3==0 else None)
p=N('n_stone'); p.boulder((0,.18,0),.55,1); p.boulder((.62,.08,.2),.3,2); p.boulder((-.4,.06,.42),.22,3)
p=N('n_rock'); p.boulder((0,.7,0),1.7,5,'stone',.8); p.boulder((1.5,.3,.5),.9,6,'stoneD',.7); p.boulder((-1.3,.25,.7),.8,7)
p=N('n_log'); p.tube([(-1.2,.24,0),(1.2,.26,.1)],[.26,.22],'trunk',8); p.tube([(1.2,.26,.1),(1.21,.26,.1)],.18,'wood',8); p.tube([(.2,.4,.05),(.45,.8,.25)],[.08,.05],'trunk',5); p.blob((-.5,.45,0),.22,'leafD',.4,1,.2,3)
# ── animals
p=P('horse',angle=60,reach=.6,rays=30); c='c1'
p.meta([(0,1.2,.42,.3),(0,1.2,.12,.31),(0,1.17,-.2,.31),(0,1.22,-.5,.33),(0,1.33,.5,.22)],c,520,.07); p.paint(lambda q,n:'c3' if q.y<.98 and abs(q.x)<.12 and 0 else None)
[p.meta([(s*.14,1.02,.5,.15),(s*.13,.9,.5,.11)],c,60,.06) for s in (1,-1)]; [p.meta([(s*.15,1.08,-.55,.2),(s*.14,.92,-.53,.13)],c,80,.06) for s in (1,-1)]
p.tube([(0,1.38,-.78),(0,1.3,-.95),(0,.95,-1.02),(0,.6,-.98)],[.05,.085,.1,.02],'c2',8)
p=P('horse_neck',angle=60,reach=.6,rays=30); p.meta([(0,1.36,.52,.2),(0,1.52,.64,.165),(0,1.68,.75,.14),(0,1.79,.86,.135),(0,1.74,1.0,.11),(0,1.67,1.13,.09),(0,1.63,1.2,.085)],c,420,.045)
[p.ell((s*.068,1.98,.79),(.03,.085,.028),c,6,5,rot=R(z=-s*.2)) for s in (1,-1)]; [p.ell((s*.102,1.8,.93),(.018,.03,.03),'dark',7,5) for s in (1,-1)]; [p.ell((s*.05,1.655,1.265),(.016,.018,.016),'dark',6,4) for s in (1,-1)]; p.ell((0,1.61,1.24),(.075,.055,.06),'c2',8,5)
for i in range(9): t=i/8; y=1.42+.52*t; z=.38+.36*t; p.ell((.025*(1 if i%2 else -1),y+.02,z+.0),(.045,.085,.075),'c2',6,4,rot=R(x=.6))
p.ell((0,1.96,.9),(.035,.03,.1),'c2',6,4,rot=R(x=.5))
[p.tube([(s*.1,1.7,1.05),(s*.125,1.78,.86),(s*.1,1.93,.8)],.012,'leather',4) for s in (1,-1)]; p.lathe([(.1,-.012),(.112,0),(.1,.012)],'leather',9,c=(0,1.7,1.08),rot=R(x=1.25),cap=False); [p.tube([(s*.105,1.68,1.07),(s*.16,1.42,.55),(s*.1,1.5,.25)],.009,'leather',4) for s in (1,-1)]
p=P('horse_fore',angle=60,reach=.4); p.tube([(0,1.0,0),(0,.8,.01),(0,.52,0),(0,.3,-.01),(0,.14,0)],[.1,.075,.058,.042,.045],c,8); p.lathe([(.05,0),(.062,.02),(.05,.12)],'dark',8,c=(0,0,.015)); p.ell((0,.15,-.01),(.05,.045,.05),'c3',7,5)
p=P('horse_hind',angle=60,reach=.4); p.tube([(0,1.02,0),(0,.82,.02),(0,.56,-.08),(0,.32,-.06),(0,.14,0)],[.13,.09,.058,.042,.045],c,8); p.lathe([(.05,0),(.062,.02),(.05,.12)],'dark',8,c=(0,0,.015)); p.ell((0,.15,-.01),(.05,.045,.05),'c3',7,5)
p=P('horse_saddle',occ=('horse',),reach=.4); p.sheet([[(math.sin(a)*.335,1.2+math.cos(a)*.31-(.08 if abs(a)>1.5 else 0),z) for a in [-1.75+i*.35 for i in range(11)]] for z in (-.38,-.1,.2)],'team',.025); p.box((.32,.08,.46),(0,1.53,-.08),'leather',.035); p.box((.3,.12,.08),(0,1.6,-.3),'leather',.03); p.box((.16,.12,.08),(0,1.6,.13),'leather',.03); [p.tube([(s*.3,1.4,.0),(s*.34,1.0,.02)],.014,'leather',4) for s in (1,-1)]; [p.lathe([(.055,-.01),(.07,0),(.055,.01)],'metal',8,c=(s*.34,.94,.02),rot=R(z=math.pi/2),cap=False) for s in (1,-1)]
p=P('horse_cloth',occ=('horse',),reach=.4); w=lambda a:(.04 if abs(a)>1.4 else 0)
for z0,z1,m in ((-.86,-.42,'team'),(-.42,.2,'team2'),(.2,.62,'team')): p.sheet([[(math.sin(a)*(.35+w(a)),1.2+math.cos(a)*.335-(.42 if abs(a)>1.8 else .18 if abs(a)>1.5 else 0)-(.05 if i%2 and abs(a)>1.8 else 0),z) for i,a in enumerate([-1.95+j*.39 for j in range(11)])] for z in (z0,(z0+z1)/2,z1)],m,.02)
p=P('chanfron',reach=.3); p.sheet([[(x*k,y-abs(x)*.55,z) for x in (-.11,-.05,0,.05,.11)] for y,z,k in ((1.96,.86,1),(1.88,1.0,.95),(1.76,1.14,.75),(1.7,1.24,.6))],'metal',.02); p.lathe([(.01,0),(.035,.05),(.02,.2),(.0,.26)],'team',7,c=(0,1.97,.88)); p.sheet([[(math.sin(a)*.16,1.5+t*.35+math.cos(a)*.15,.5+t*.28) for a in [-1.5+i*.5 for i in range(7)]] for t in (0,.33,.66,1)],'metal',.02)
def beast(n,L,H,r,m,m2,legs=.05):
    p=P(n,angle=60,reach=.3,ground=True); p.meta([(0,H,L*.35,r*.95),(0,H,0,r),(0,H,-L*.35,r)],m,170,.06); [p.tube([(s*r*.5,H*.8,q*L*.36),(s*r*.5,0,q*L*.36)],[legs*1.2,legs*.8],m2,6) for s in (1,-1) for q in (1,-1)]; return p
p=beast('a_sheep',.7,.5,.27,'white','dark'); [p.blob((math.cos(i*2)*.12,.58,-.3+i*.11),.17,'white',.9,1,.2,i) for i in range(6)]; p.ell((0,.66,.5),(.09,.1,.14),'dark',8,6); [p.ell((s*.1,.7,.44),(.05,.025,.03),'dark',5,4) for s in (1,-1)]
p=beast('a_cow',1.3,.95,.4,'c1','c1',.08); p.blob((.18,1.05,.1),.27,'c3',1,1,.2,2); p.blob((-.2,1.1,-.4),.25,'c3',1,1,.2,4); p.meta([(0,1.2,.75,.2),(0,1.15,.95,.16)],'c1',90,.06); p.ell((0,1.1,1.06),(.1,.08,.06),'lip',8,5); [p.tube([(s*.1,1.34,.76),(s*.24,1.42,.78),(s*.26,1.54,.82)],[.035,.028,.01],'bone',5) for s in (1,-1)]; p.tube([(0,1.15,-.75),(0,.6,-.85)],[.03,.02],'c1',5); p.ell((0,.55,-.86),(.05,.09,.05),'c2',6,4)
p=beast('a_pig',.7,.42,.25,'lip','lip'); p.ell((0,.46,.42),(.14,.14,.15),'lip',8,6); p.ell((0,.43,.56),(.065,.055,.04),'skin',8,4); [p.ell((s*.09,.58,.4),(.05,.06,.02),'lip',5,4) for s in (1,-1)]
p=P('a_hen',ground=True,reach=.2); p.ell((0,.22,0),(.1,.1,.14),'white',8,6); p.ell((0,.36,.1),(.05,.06,.05),'white',7,5); p.ell((0,.42,.1),(.012,.035,.04),'red',5,4); p.lathe([(.02,0),(0,.05)],'gold',5,c=(0,.35,.14),rot=R(x=1.57)); p.ell((0,.3,-.13),(.03,.09,.06),'white',6,4,rot=R(x=-.5)); [p.beam((s*.04,.14,0),(s*.04,0,.02),.014,'gold',.014,0) for s in (1,-1)]
p=P('a_dog',ground=True,reach=.25,angle=60); p.meta([(0,.42,.2,.13),(0,.4,0,.115),(0,.42,-.2,.12),(0,.55,.3,.09),(0,.64,.38,.1),(0,.6,.5,.06)],'c1',200,.04); [p.tube([(s*.07,.38,q*.2),(s*.07,0,q*.22)],[.045,.03],'c1',6) for s in (1,-1) for q in (1,-1)]; p.tube([(0,.46,-.28),(0,.62,-.42)],[.03,.012],'c1',5); [p.ell((s*.07,.7,.34),(.02,.06,.035),'c2',5,4) for s in (1,-1)]; p.ell((0,.61,.565),(.02,.018,.02),'dark',5,4)
# ── tiny places for the map (about 3 units wide)
def M(n): p=P('m_'+n,reach=.7,ground=True,angle=30,rays=22); return p
def cot(p,x,z,ry=0,k=1,wall='wall',roof='roof'): p.at(x,0,z,ry,k); p.box((.42,.3,.32),(0,.15,0),wall,0); p.poly([(-.26,.28,-.21),(.26,.28,-.21),(.26,.28,.21),(-.26,.28,.21),(-.26,.56,0),(.26,.56,0)],[(0,1,5,4),(3,2,5,4),(0,3,4),(1,2,5),(0,1,2,3)],roof); p.box((.08,.13,.02),(.02,.07,.165),'woodD',0); p.box((.07,.07,.02),(-.12,.17,.165),'win',0); p.box((.07,.16,.07),(.14,.5,-.05),'stoneD',0); p.pop()
def tw(p,x,z,r=.13,h=.6,roof=True,mat='stoneL',y=0,rh=.32): p.lathe([(r*1.1,0),(r,.06),(r,h-.05),(r*1.2,h),(r*1.2,h+.05)],mat,9,c=(x,y,z)); (p.lathe([(r*1.4,0),(0,rh)],'roof',9,c=(x,y+h+.05,z)) if roof else [p.box((r*.5,.07,.05),(x+math.cos(a)*r*1.08,y+h+.08,z+math.sin(a)*r*1.08),mat,0,rot=R(y=-a+1.57)) for a in [i*TAU/6 for i in range(6)]])
def ring(p,R_,n,h=.26,gate=True,mat='stoneL',tr=.12,th=.55):
    P_=[(math.cos(TAU*(i+.5)/n+math.pi/2)*R_,math.sin(TAU*(i+.5)/n+math.pi/2)*R_) for i in range(n)]
    for i in range(n):
        (x0,z0),(x1,z1)=P_[i],P_[(i+1)%n]; L=math.hypot(x1-x0,z1-z0); p.at((x0+x1)/2,0,(z0+z1)/2,-math.atan2(z1-z0,x1-x0)); p.box((L,h,.1),(0,h/2,0),mat,0); [p.box((.09,.06,.1),(-L/2+.1+j*.18,h+.03,0),mat,0) for j in range(int(L/.18))]
        if i==n-1 and gate: p.box((.34,.42,.2),(0,.21,0),mat,0); p.box((.16,.24,.22),(0,.12,0),'woodD',0)
        p.pop(); tw(p,x0,z0,tr,th)
def ch(p,x,z,k=1,sp=1): p.at(x,0,z,0,k); p.box((.4,.42,.8),(0,.21,0),'stoneL',0); p.poly([(-.24,.4,-.42),(.24,.4,-.42),(.24,.4,.42),(-.24,.4,.42),(0,.74,-.42),(0,.74,.42)],[(0,3,5,4),(1,2,5,4),(0,1,4),(3,2,5)],'roof'); [p.box((.06,.2,.02),(s*.205,.22,z_),'win',0,rot=R(y=1.57)) for s in (1,-1) for z_ in (-.2,.05,.3)]; [(p.box((.2,.8,.2),(q,.4,.46),'stoneL',0),p.lathe([(.16,0),(0,.42)],'roof',4,c=(q,.8,.46))) for q in ((.13,-.13) if sp>1 else (0,))]; p.ell((0,1.26 if sp<2 else .82,.46),(.035,.05,.035),'fire',6,4); p.pop()
p=M('city'); ring(p,1.35,8); [cot(p,math.cos(a)*r,math.sin(a)*r,a*2,.9) for a,r in [(i*TAU/9+.2,.98) for i in range(9)]]; [cot(p,math.cos(a)*.6,math.sin(a)*.6,a,1,'wall','roofD' if i%2 else 'roof') for i,a in enumerate([j*TAU/5+.5 for j in range(5)])]; ch(p,0,-.05,.85,2)
p=M('capital'); ring(p,1.6,9,.3,True,'stoneL',.14,.62); [cot(p,math.cos(a)*r,math.sin(a)*r,a*2,.95) for a,r in [(i*TAU/11+.2,1.2) for i in range(11)]]; p.lathe([(.85,0),(.7,.25),(.65,.27)],'stone',10); p.at(0,.25,0); p.box((.8,.6,.55),(0,.3,0),'stoneL',0); p.poly([(-.44,.6,-.32),(.44,.6,-.32),(.44,.6,.32),(-.44,.6,.32),(-.44,.95,0),(.44,.95,0)],[(0,1,5,4),(3,2,5,4),(0,3,4),(1,2,5)],'roof'); [tw(p,sx*.45,sz*.33,.13,.85,rh=.4) for sx in (1,-1) for sz in (1,-1)]; tw(p,0,-.2,.15,1.25,rh=.5); p.box((.16,.26,.04),(0,.13,.28),'woodD',0); [p.box((.07,.16,.03),(x,.38,.28),'win',0) for x in (-.22,0,.22)]; p.pop()
p=M('town'); [cot(p,x,z,r,1.05,'wall','roof' if i%3 else 'roofD') for i,(x,z,r) in enumerate(((-.8,-.3,.3),(-.35,-.7,0),(.3,-.75,-.2),(.85,-.35,-.6),(.9,.3,1.2),(-.85,.35,1.7),(-.4,.75,3.1),(.5,.75,2.9)))]; ch(p,0,-.05,.7)
p=M('village'); [cot(p,x,z,r,1.0,'wallD','hay') for x,z,r in ((-.55,-.2,.4),(.1,-.55,-.2),(.6,0,1.3),(-.15,.45,2.9))]; [p.box((.12,.03,.7),(-1.1+i*.15,.02,.55),'hay' if i%2 else 'gold',0) for i in range(5)]; [p.box((.12,.03,.7),(.7+i*.15,.02,.65),'leaf' if i%2 else 'leafL',0) for i in range(4)]
p=M('castle'); p.lathe([(1.15,0),(.95,.22),(.9,.24)],'leafD',11,wob=.03); p.at(0,.22,0); ring(p,.75,6,.3,True,'stone',.14,.62); p.box((.55,.75,.5),(0,.37,-.05),'stone',0); [tw(p,sx*.28,-.05+sz*.25,.11,.95,mat='stone') for sx in (1,-1) for sz in (1,-1)]; p.pop()
p=M('fortress'); ring(p,.95,5,.4,True,'stoneD',.19,.75); p.box((.7,.55,.6),(0,.27,0),'stoneD',0); tw(p,0,0,.2,1.15,False,'stoneD'); p.tube([(0,1.2,0),(0,1.75,0)],.02,'wood',4); p.poly([(0,1.72,0),(0,1.45,0),(.4,1.58,0)],[(0,1,2)],'team')
p=M('abbey'); ch(p,0,-.1,1.15); [p.box(s,c,'stoneL',0) for s,c in (((1.0,.24,.24),(.75,.12,-.45)),((.24,.24,.9),(1.15,.12,.05)),((1.0,.24,.24),(.75,.12,.5)))]; [p.box(s,c,'roof',0) for s,c in (((1.1,.07,.34),(.75,.27,-.45)),((.34,.07,1.0),(1.15,.27,.05)),((1.1,.07,.34),(.75,.27,.5)))]; [p.blob((-.75+.25*(i%2),.14,-.4+i*.28),.17,'leaf',1,1,.1,i,'leafL') for i in range(4)]
p=M('port'); [cot(p,x,z,r,1.0,'wall','roof' if i%2 else 'roofD') for i,(x,z,r) in enumerate(((-.8,-.4,.2),(-.3,-.7,0),(.3,-.65,-.2),(.85,-.35,-.4),(0,-.2,.1)))]; tw(p,1.25,.1,.12,.95); p.box((2.2,.1,.3),(0,.08,.3),'wood',0); [p.box((.16,.1,1.0),(x,.08,.8),'wood',0) for x in (-.7,.1,.8)]
def boat(p,x,z,ry,k=1): p.at(x,0,z,ry,k); p.poly([(-.12,.16,-.35),(.12,.16,-.35),(.15,.16,0),(0,.2,.42),(-.15,.16,0),(0,-.04,-.28),(0,-.04,.2)],[(0,1,2,3,4),(0,5,1),(1,5,6,2),(2,6,3),(3,6,4),(4,6,5,0)],'wood'); p.tube([(0,.1,0),(0,.85,0)],.018,'woodD',4); p.sheet([[(-.24,.78,.03),(0,.78,.1),(.24,.78,.03)],[(-.26,.28,.03),(0,.28,.13),(.26,.28,.03)]],'paper',.02); p.box((.12,.5,.02),(0,.53,.13),'team',0); p.pop()
boat(p,-.35,.95,.2); boat(p,.48,1.05,-.3)
p=M('ship'); boat(p,0,0,0,1.4)
p=M('mine'); [p.boulder((x,y,z),r,60+i,'stoneD',.9,'stone') for i,(x,y,z,r) in enumerate(((0,.25,-.55,.75),(-.65,.1,-.35,.5),(.65,.12,-.4,.5)))]; p.box((.3,.34,.1),(0,.17,.16),'dark',0); [p.box((.07,.4,.1),(s*.18,.2,.2),'beam',0) for s in (1,-1)]; p.box((.5,.07,.12),(0,.42,.2),'beam',0); cot(p,.75,.35,-.5,.95,'wallD','woodD'); cot(p,-.75,.4,.5,.95,'wallD','woodD'); p.box((.16,.12,.22),(.05,.08,.55),'woodD',0)
def peak(n,pk,seed,snow):
    p=P('m_'+n,reach=.7,angle=2,ground=True,rays=22); b=bmesh.new(); g=13; S=1.35; V=[]
    for i in range(g):
        for j in range(g):
            x=(i/(g-1)*2-1)*S+(0 if i in (0,g-1) else random.Random(i*31+j+seed*7).uniform(-.05,.05)); z=(j/(g-1)*2-1)*S+(0 if j in (0,g-1) else random.Random(i*17+j*3+seed).uniform(-.05,.05)); y=-.03
            for px,pz,ph,pr in pk: d=math.hypot(x-px,z-pz)/pr; y=max(y,ph*max(0,1-d)**1.05*(1+.25*noise.noise(Vector((x*3.2+seed,z*3.2,seed)))))
            V.append(b.verts.new((x,y,z)))
    for i in range(g-1):
        for j in range(g-1):
            a,c_,d,e=V[i*g+j],V[(i+1)*g+j],V[(i+1)*g+j+1],V[i*g+j+1]
            if max(v.co.y for v in (a,c_,d,e))<=-.02: continue
            for f in ((a,c_,d),(a,d,e)) if (i+j)%2 else ((a,c_,e),(c_,d,e)): b.faces.new(f)
    p._add(b,'stone'); p.bm.normal_update()
    for f in p.bm.faces:
        if f.normal.y<0: f.normal_flip()
    top=max(v.co.y for v in p.bm.verts); p.paint(lambda c,n_:'white' if snow and c.y>top*(.42+.12*noise.noise(c*4)) and n_.y>.3 else 'leafD' if c.y<top*.16 and not snow else 'stoneL' if n_.x>.35 else 'stoneD' if n_.x<-.35 else None)
for i,k in enumerate((((0,0,1.7,1.0),(.5,.4,.9,.75),(-.55,-.3,.8,.7)),((-.2,.1,1.3,.95),(.5,-.2,1.05,.8),(.1,.7,.5,.5)),((0,0,1.0,1.1),(-.5,.5,.7,.6),(.6,-.4,.6,.6)))): peak(f'peak{i}',k,i*2.3+1,0); peak(f'snowpeak{i}',k,i*2.3+1,1)
p=M('oak'); trunk(p,[(0,0,0),(0,.3,0)],[.05,.035],5); p.blob((0,.42,0),.24,'leaf',.95,1,.15,1,'leafL','leafD')
p=M('pine'); trunk(p,[(0,0,0),(0,.2,0)],[.04,.03],5); [p.lathe([(.0,.3-.03*i),(.2-.05*i,0)],'leafD',6,c=(0,.14+i*.17,0)) for i in range(3)]; p.paint(lambda c,n:'leaf' if n.x>.2 else None)
p=M('cloud'); [p.blob((x,y,z),r,'white',.6,1,.1,i) for i,(x,y,z,r) in enumerate(((0,0,0,.9),(.9,-.1,.1,.65),(-.95,-.1,0,.6),(.35,.25,-.3,.6)))]
p=M('camp'); [(p.lathe([(.3,0),(0,.42)],'team' if i%2 else 'team2',6,c=(math.cos(i*2.1)*.5,0,math.sin(i*2.1)*.5))) for i in range(3)]; p.ell((0,.06,0),(.09,.1,.09),'fire',6,4)
p=M('windmill'); p.lathe([(.2,0),(.15,.5)],'stoneL',8); p.lathe([(.19,0),(0,.22)],'roof',8,c=(0,.5,0)); [p.box((.05,.42,.02),(math.sin(a)*.21,.52+math.cos(a)*.21,.2),'paper',0,rot=R(z=-a)) for a in [i*math.pi/2+.4 for i in range(4)]]
# ── light figures for battles, on the same rig
L=lambda n:P('lo_'+n,reach=.25,angle=50,rays=20)
p=L('torso'); p.lathe([(.2,.52,.17),(.17,.7,.14),(.135,.86,.105),(.17,1.1,.125),(.12,1.26,.09),(.05,1.33,.05)],'cloth',7); p.lathe([(.145,-.03),(.15,.02)],'leather',7,1,.8,c=(0,.86,0),cap=False); p.poly([(-.12,1.2,.115),(.12,1.2,.115),(.11,.62,.18),(-.11,.62,.18)],[(0,1,2,3)],'team')
p=L('head'); p.ell((0,1.5,.01),(.12,.15,.13),'skin',7,5); p.box((.13,.022,.02),(0,1.52,.135),'dark',0)
p=L('helm'); p.lathe([(.145,1.5),(.14,1.6),(.09,1.7),(0,1.76)],'metal',7,cap=False); p.box((.03,.12,.03),(0,1.52,.14),'metal',0)
p=L('kettle'); p.lathe([(.25,1.575),(.15,1.63),(.13,1.7),(0,1.76)],'metal',8,cap=False)
p=L('great'); p.lathe([(.135,1.36),(.15,1.5),(.14,1.68),(.06,1.73)],'metal',7); p.box((.17,.02,.03),(0,1.555,.14),'dark',0); p.lathe([(.02,0),(.05,.1),(0,.24)],'team',5,c=(0,1.72,-.02))
p=L('hood'); p.lathe([(.17,1.26),(.155,1.5),(.13,1.64),(0,1.74)],'cloth2',7,cap=False,c=(0,0,-.03))
p=L('au'); p.tube([(.17,1.2,0),(.245,.98,0)],[.065,.05],'cloth',5)
p=L('af'); p.tube([(.245,.98,0),(.262,.72,.01)],[.05,.035],'cloth2',5); p.ell((.264,.73,.01),(.035,.05,.04),'skin',5,3)
p=L('lu'); p.tube([(.09,.8,0),(.095,.43,0)],[.085,.06],'cloth2',5)
p=L('ls'); p.tube([(.095,.43,0),(.097,.06,0)],[.06,.045],'leather',5); p.box((.09,.08,.22),(.097,.04,.04),'leather',0)
p=L('sword'); p.box((.035,.8,.012),(.265,1.18,.02),'metal',0); p.box((.17,.03,.03),(.265,.79,.02),'gold',0)
p=L('spear'); p.tube([(.265,-.3,.02),(.265,2.1,.02)],.016,'wood',4); p.lathe([(.035,0),(0,.22)],'metal',4,c=(.265,2.1,.02))
p=L('axe'); p.tube([(.265,.4,.02),(.265,1.3,.02)],.018,'wood',4); p.poly([(.265,1.3,.02),(.265,1.08,.02),(.265,1.04,.24),(.265,1.34,.24)],[(0,1,2,3)],'metal')
p=L('bow'); p.tube([(-.265,.1,.02),(-.265,.4,.16),(-.265,.75,.2),(-.265,1.1,.16),(-.265,1.4,.02)],[.01,.018,.02,.018,.01],'wood',4)
p=L('shield'); p.sheet([[(-.3-.0,1.05,-.13),(-.345,1.05,.02),(-.3,1.05,.17)],[(-.3,.78,-.12),(-.35,.78,.02),(-.3,.78,.16)],[(-.31,.5,.0),(-.325,.46,.02),(-.31,.5,.04)]],'team',.02); p.box((.02,.12,.12),(-.36,.86,.02),'team2',0)
p=L('lance'); p.tube([(.265,.2,.0),(.265,3.1,.0)],[.035,.014],'team2',5); p.lathe([(.03,0),(0,.16)],'metal',4,c=(.265,3.1,0)); p.lathe([(.04,0),(.13,.05),(.05,.2)],'metal',7,c=(.265,.86,0))
p=L('horse'); p.tube([(0,1.18,.62),(0,1.2,.35),(0,1.17,-.1),(0,1.22,-.55),(0,1.15,-.8)],[.14,.29,.29,.31,.16],'c1',7); p.tube([(0,1.36,-.78),(0,.7,-.98)],[.06,.05],'c2',4); p.sheet([[(math.sin(a)*.36,1.2+math.cos(a)*.33-(.3 if abs(a)>1.5 else 0),z) for a in (-1.8,-.9,0,.9,1.8)] for z in (-.7,.45)],'team',0)
p=L('neck'); p.tube([(0,1.25,.45),(0,1.6,.7),(0,1.84,.84)],[.2,.14,.11],'c1',6); p.tube([(0,1.84,.8),(0,1.72,1.02),(0,1.62,1.22)],[.12,.1,.07],'c1',6); p.tube([(0,1.45,.42),(0,1.95,.76)],[.07,.06],'c2',4)
p=L('leg'); p.tube([(0,1.0,0),(0,.5,0),(0,.1,0)],[.1,.055,.045],'c1',5); p.lathe([(.06,0),(.05,.12)],'dark',5)
p=P('arrow',reach=.1); p.tube([(0,0,-.4),(0,0,.4)],.01,'wood',4); p.lathe([(.025,0),(0,.08)],'metal',4,c=(0,0,.4),rot=R(x=math.pi/2)); [p.box((.004,.07,.14),(0,0,-.34),'white',0,rot=R(z=a)) for a in (0,1.57)]
write('nature')
