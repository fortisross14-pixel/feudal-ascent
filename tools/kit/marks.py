"""What makes one place unlike the next: houses of each land, and one landmark or two for every square."""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'town.py')).read().split("p=B('house1')")[0])
pi=math.pi
exec(next(l for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'town.py')) if l.startswith('def flame')))
# ── houses of the three lands
p=B('house4',2.2); plinth(p,4.4,6.4,.5,seed=21); walls(p,4.2,1.5,6.2,.45,'stone'); stones(p,4.2,1.5,6.2,.45,14,seed=22); gable(p,4.2,3.3,6.2,1.9,'wood','leaf','leafD',.75,rows=6,seed=23,beams=False)
for z in (3.86,-3.86):
    for s in (1,-1): p.beam((s*2.75,1.15,z),(-s*.55,5.95,z),.2,'beam')
    [p.blob((s*.62,6.05,z),.17,'gold',1,1,.1,3) for s in (1,-1)]
door(p,0,3.13,w=1.15,h=1.85); [win(p,s*2.13,1.25,z,s*pi/2,.5,.5,False) for s in (1,-1) for z in (-1.7,1.5)]; win(p,0,3.55,3.13,0,.55,.6,False); chimney(p,0,4.4,-1.2,1.3,.7); barrel(p,1.7,0,3.6,.9); [p.lathe([(.16,-.7),(.16,.7)],'trunk',6,c=(-1.75,.18+.3*(i//3),3.5+.33*(i%3)-.1),rot=R(z=pi/2)) for i in range(5)]
p=B('house5',2.2); plinth(p,4.8,5.0,.35,'stoneL',seed=31); walls(p,4.6,3.0,4.8,.3,'wall'); walls(p,2.9,2.5,3.2,3.3,'wall',x=-.85,z=-.8)
def para(x0,x1,z0,z1,y,h=.38,t=.22,m='wall'):
    cx,cz=(x0+x1)/2,(z0+z1)/2; w,d=x1-x0,z1-z0; [p.box((w,h,t),(cx,y+h/2,z),m,.04) for z in (z0+t/2,z1-t/2)]; [p.box((t,h,d-2*t),(x,y+h/2,cz),m,.04) for x in (x0+t/2,x1-t/2)]; [p.box((w+.12 if a else .3,.09,.3 if a else d+.12),(cx if a else b,y+h,b if a else cz),'roof',.02) for a,b in ((1,z0+t/2),(1,z1-t/2),(0,x0+t/2),(0,x1-t/2))]
para(-2.3,2.3,-2.4,2.4,3.3); para(-2.3,.6,-2.4,.8,5.8); p.box((4.1,.06,4.3),(0,3.33,0),'stoneL',0); p.box((2.5,.06,2.8),(-.85,5.83,-.8),'stoneL',0); door(p,.2,2.43,w=1.05,h=1.9,arch=True,frame='roof'); [win(p,x,1.9,2.43,0,.5,.8,True,True,'roof') for x in (-1.35,1.6)]; win(p,-.85,4.7,.83,0,.6,.95,True,True,'roof'); [win(p,2.33,1.9,z,pi/2,.5,.75,True,True,'roof') for z in (-1.1,1.0)]; win(p,-2.33,4.6,-.8,-pi/2,.55,.8,True,True,'roof'); win(p,.63,4.6,-.9,pi/2,.55,.8,False,True,'roof')
for i in range(7): p.box((.34,.12,.12),(-1.95+i*.7,2.98,2.48),'beam',.0)
[p.tube([(x,3.35,z),(x,5.0,z)],.05,'wood',5) for x,z in ((1.0,2.0),(2.0,2.0),(2.0,-1.9),(1.0,-1.9))]; p.sheet([[(.85,5.05,2.2),(.85,4.92,0),(.85,5.05,-2.1)],[(2.2,5.0,2.2),(2.2,4.86,0),(2.2,5.0,-2.1)]],'team',.04); [p.lathe([(.2,0),(.3,.2),(.24,.42),(.27,.48)],'roof',9,c=(x,.0,z)) for x,z in ((-1.1,2.85),(2.05,2.8))]; [p.blob((x,.72,z),.3,'leaf',.9,1,.2,5,t) for x,z,t in ((-1.1,2.85,'red'),(2.05,2.8,'gold'))]
p=B('house6',2.4); plinth(p,3.8,4.8,.5,'stone',seed=41); walls(p,3.8,2.6,4.8,.45,'stone'); stones(p,3.8,2.6,4.8,.45,8,seed=42,sides=(0,1,3)); y=3.05
for k,h in ((.18,2.4),(.36,2.4)): p.box((3.8+k*2+.1,.2,4.8+k*2+.1),(0,y,0),'beam',.02); walls(p,3.8+k*2,h,4.8+k*2,y+.08); timber(p,3.8+k*2,h,4.8+k*2,y+.08,3,2,k<.3); [win(p,x,y+1.35,2.43+k,0,.6,.95) for x in (-.95,.95)]; [win(p,s*(1.93+k),y+1.35,z,s*pi/2,.5,.85,False) for s in (1,-1) for z in (-1.1,1.1)]; y+=h+.08
gable(p,4.5,3.1,5.5,y,seed=43,ov=.4); win(p,0,y+1.1,2.78,0,.6,.8,False); door(p,-.7,2.43,w=1.05,h=2.0,frame='stoneL'); win(p,.95,1.85,2.43,0,.7,.9); p.beam((0,y+2.15,2.8),(0,y+2.15,3.7),.13,'beam'); p.tube([(0,y+2.1,3.6),(0,y+1.1,3.6)],.03,'paper',4); chimney(p,1.2,y+1.0,-1.2,2.6); sign(p,1.75,2.85,2.6,0,'team')
# ── landmarks
p=B('statue',1.6); [p.lathe([(r,0),(r,.24)],'stoneL' if i%2 else 'stone',8,c=(0,i*.24,0)) for i,r in enumerate((1.7,1.4))]; p.box((1.3,1.5,1.3),(0,1.2,0),'stone',.06); p.box((1.5,.18,1.5),(0,2.0,0),'stoneL',.04); p.at(0,2.08,0); p.lathe([(.52,0),(.42,.5),(.3,1.15),(.38,1.5),(.34,1.72),(.12,1.82)],'stoneL',10,1,.8); p.ell((0,2.05,0),(.2,.25,.21),'stoneL',9,7); p.lathe([(.22,0),(.24,.14),(.2,.14)],'gold',9,c=(0,2.16,0),cap=False); [p.tube([(s*.36,1.6,0),(s*.5,1.15,.18),(s*.12,1.05,.42)],[.13,.11,.09],'stoneL',7) for s in (1,-1)]; p.box((.13,1.5,.05),(0,.62,.46),'stone',.02); p.box((.5,.1,.1),(0,1.2,.46),'gold',.02); p.pop()
p=B('maypole',1.4); p.lathe([(.9,0),(.8,.2)],'stoneL',10); p.tube([(0,0,0),(0,7.2,0)],[.14,.09],'white',8); p.paint(lambda c,n:'red' if int(c.y*1.6)%2 else None); p.lathe([(.62,-.09),(.72,0),(.62,.09)],'leaf',12,c=(0,6.4,0),cap=False); [p.blob((math.cos(a)*.68,6.42,math.sin(a)*.68),.15,t,1,1,.1,2) for a,t in ((i*TAU/6,('gold','red','white')[i%3]) for i in range(6))]; p.ell((0,7.3,0),(.17,.17,.17),'gold',8,6)
for i in range(8): a=i*TAU/8; c,s=math.cos(a),math.sin(a); q=.11; p.sheet([[(c*r-s*q,y,s*r+c*q),(c*r+s*q,y,s*r-c*q)] for r,y in ((.62,6.35),(1.5,4.4),(2.15,2.2),(2.3,.5))],('team','gold','red','team2')[i%4],.03)
p=B('stones',1.4)
for i in range(7): a=i*TAU/7+.2; h=2.3+.8*((i*5)%3)/2; p.at(math.cos(a)*2.7,0,math.sin(a)*2.7,-a+pi/2,1,.06*((i%3)-1),.05*((i%2)*2-1)); p.box((.95,h,.55),(0,h/2-.1,0),'stone' if i%2 else 'stoneD',.1,(.72,.8)); p.box((.5,.09,.02),(0,h*.55,.27),'win',0); p.box((.09,.5,.02),(0,h*.55,.27),'win',0); p.pop()
p.lathe([(.8,0),(.72,.5),(.85,.62)],'stoneL',8); flame(p,0,.6,0,1.2)
p=B('light',2.6); [p.lathe([(r,0),(r-.1,.5)],'stoneD' if i%2 else 'stone',12,c=(0,i*.5,0)) for i,r in enumerate((3.0,2.6))]; p.lathe([(1.75-.5*i/10,1.0+.76*i) for i in range(11)]+[(1.7,9.0),(1.7,9.25)],'wall',14); p.paint(lambda c,n:'team' if c.y<9 and int((c.y-1)/1.52)%2 else ('stoneL' if c.y>8.7 else None)); [p.box((.08,.6,.08),(math.cos(a)*1.6,9.55,math.sin(a)*1.6),'iron',0) for a in (i*TAU/10 for i in range(10))]; p.lathe([(1.58,.0),(1.64,.05),(1.58,.1)],'iron',14,c=(0,9.8,0),cap=False); p.lathe([(.85,0),(.85,1.5)],'win',10,c=(0,9.25,0)); [p.box((.12,1.5,.12),(math.cos(a)*.86,10,math.sin(a)*.86),'iron',0) for a in (i*TAU/5 for i in range(5))]; spire(p,1.05,1.5,0,10.75,0,seg=10); door(p,0,1.72,w=.95,h=1.8,y=.55,arch=True,frame='stoneL'); [p.box((.4,.7,.12),(0,y,1.55-(y-3)*.045),'dark',.02) for y in (4.3,6.8)]
p=B('boat',1.0)
def hull(x,z,ry,m,L=1.9):
    p.at(x,0,z,ry); g=[]
    for i in range(9): u=i/8*2-1; w=.62*(1-abs(u)**2.6)+.03; k=.12*abs(u)**2*2; g.append([(-w,.62+k,u*L),(-w*.8,.2+k*.8,u*L*.95),(0,.04+k,u*L*.9),(w*.8,.2+k*.8,u*L*.95),(w,.62+k,u*L)])
    p.sheet(g,m,.05); [p.box((1.05,.06,.24),(0,.46,q),'wood',.01) for q in (-.7,.5)]; p.pop()
hull(0,0,.2,'team'); hull(1.9,.4,-.25,'wood'); [p.beam((-1.6,0,z),(-1.6,1.9,z),.1,'wood') for z in (-1.4,1.4)]; p.beam((-1.6,1.85,-1.5),(-1.6,1.85,1.5),.08,'wood'); p.sheet([[(-1.6,1.82-.0,-1.35+i*.45),(-1.55+.12*(i%2),1.0,-1.35+i*.45),(-1.5,.45,-1.35+i*.45)] for i in range(7)],'paper',.02); [p.ell((-1.5,1.5-.28*(i%2),-1.2+i*.4),(.05,.15,.07),'iron',6,4) for i in range(7)]
p=B('belfry',2.4); plinth(p,3.2,3.2,.5,'stoneL',seed=61); walls(p,2.8,9.2,2.8,.4,'wall'); corner(p,2.8,2.8,.4,9.6); [p.box((3.1,.22,3.1),(0,y,0),'stoneL',.04) for y in (3.6,6.8,9.6)]
for sx in (1,-1):
    for sz in (1,-1): p.box((.5,2.4,.5),(sx*1.15,10.8,sz*1.15),'wall',.04)
p.box((3.2,.3,3.2),(0,12.1,0),'stoneL',.05); hip(p,2.8,2.3,2.8,12.2,seed=62); p.lathe([(.72,0),(.62,.12),(.45,.7),(.2,1.0)],'gold',12,c=(0,10.5,0)); p.ell((0,10.4,0),(.12,.18,.12),'iron',6,5); p.beam((-1.2,11.6,0),(1.2,11.6,0),.16,'beam'); door(p,0,1.43,w=1.1,h=2.0,arch=True,frame='stoneL'); [win(p,0,y,1.43,0,.45,.9,False,True,'stoneL') for y in (5.0,8.0)]; [win(p,s*1.43,8.0,0,s*pi/2,.45,.9,False,True,'stoneL') for s in (1,-1)]
p=B('vines',1.0)
for i in range(5):
    z=-3.4+i*1.7; [p.beam((x,0,z),(x,1.35,z),.09,'wood') for x in (-3.8,-1.27,1.27,3.8)]; p.tube([(-3.8,1.2,z),(3.8,1.2,z)],.03,'iron',4); [p.blob((-3.4+j*.85,1.02,z+.06*(j%2)),.42,'leaf' if j%2 else 'leafL',.75,1,.25,i*9+j) for j in range(9)]; [p.blob((-3.1+j*1.2,.7,z+.3),.13,'team' if (i+j)%2 else 'roof',1.4,1,.1,j) for j in range(6)]; p.lathe([(.34,-4),(.38,-3.6),(.38,3.6),(.34,4)],'earth',6,1,.4,c=(0,.0,z),rot=R(z=pi/2))
p=B('salt',1.0); [p.box((3.5,.16,.18),(cx,.08,cz+q*1.75),'stoneL',0) for cx in (-1.9,1.9) for cz in (-1.9,1.9) for q in (1,-1)]; [p.box((.18,.16,3.5),(cx+q*1.75,.08,cz),'stoneL',0) for cx in (-1.9,1.9) for cz in (-1.9,1.9) for q in (1,-1)]; [p.box((3.3,.04,3.3),(cx,.05,cz),m,0) for cx,cz,m in ((-1.9,-1.9,'white'),(1.9,-1.9,'water'),(-1.9,1.9,'water'),(1.9,1.9,'white'))]; [p.lathe([(.75*k,0),(.42*k,.5*k),(.06,.95*k)],'white',9,c=(x,.06,z)) for x,z,k in ((-2.4,-2.3,1),(-1.3,-1.6,.8),(2.3,2.2,1.1),(1.4,1.4,.7))]; p.beam((1.0,.1,2.6),(2.0,1.7,3.1),.06,'wood')
p=B('totem',1.4); p.lathe([(1.1,0),(1.0,.3)],'stoneD',8); 
for i,(y,m) in enumerate(((.3,'wood'),(1.7,'trunk'),(3.1,'wood'))): p.box((.9-.08*i,1.36,.8-.06*i),(0,y+.68,0),m,.09); p.box((.7,.14,.1),(0,y+1.05,.42-.03*i),'woodD',.03); [p.ell((s*.2,y+.9,.42-.03*i),(.1,.09,.06),'gold',7,5) for s in (1,-1)]; p.box((.2,.32,.24),(0,y+.68,.46-.03*i),m,.05); p.box((.5,.12,.08),(0,y+.36,.42-.03*i),'red' if i%2 else 'white',.02)
[p.at(s*.4,3.7,0,0,1,0,-s*.35).box((1.7,.5,.12),(s*.8,.1,0),'team',.04,(1,.6)).pop() for s in (1,-1)]; p.lathe([(.5,0),(.3,.35),(.05,.8)],'woodD',6,c=(0,4.45,0))
p=B('cote',1.8); p.lathe([(1.5,0),(1.42,.4),(1.35,4.4),(1.5,4.6)],'wall',14); spire(p,1.62,2.1,0,4.6,0,seg=14); door(p,0,1.4,w=.85,h=1.6,arch=True,frame='stoneL')
for j,y in enumerate((2.5,3.2,3.9)): [p.at(0,y,0,(i+.5*(j%2))/9*TAU).box((.2,.24,.06),(0,0,1.38),'dark',.0).box((.34,.05,.24),(0,-.15,1.42),'wood',0).pop() for i in range(9)]
for a,y in ((.3,2.52),(1.5,3.22),(5.4,3.92),(5.9,2.52)): p.at(0,y,0,a); p.ell((0,-.02,1.58),(.09,.09,.16),'white',7,5); p.ell((0,.08,1.72),(.055,.06,.06),'white',6,4); p.pop()
p=B('hives',1.0); p.box((4.0,.12,.9),(0,.62,0),'wood',.02); [p.box((.12,.6,.7),(x,.3,0),'woodD',.02) for x in (-1.7,0,1.7)]
for i in range(4): x=-1.5+i; p.lathe([(.4,0),(.42,.18),(.36,.45),(.22,.66),(.03,.78)],'hay',10,c=(x,.68,0)); p.paint(lambda c,n:'gold' if int((c.y-.68)/.13)%2 else None); p.box((.16,.1,.05),(x,.78,.41),'dark',0)
p=B('kiln',1.6); p.lathe([(1.7,0),(1.62,.9),(1.2,1.9),(.6,2.6),(.45,3.4),(.52,3.5),(.38,3.5)],'roof',12); p.box((1.1,1.2,.3),(0,.6,1.52),'stoneD',.05); p.box((.7,.8,.1),(0,.45,1.66),'fire',0); [p.lathe([(.18,0),(.3,.26),(.2,.55),(.24,.62)],m,9,c=(x,0,z)) for x,z,m in ((2.0,.9,'roof'),(2.4,.2,'team'),(1.95,-.4,'wall'),(-2.0,.8,'team2'),(-2.2,0,'roof'))]
p=B('timberpile',1.2)
for r,n in enumerate((5,4,3)): [p.lathe([(.3,-1.9),(.3,1.9)],'trunk',8,c=((i-(n-1)/2)*.62,.3+r*.53,0),rot=R(x=pi/2)) for i in range(n)]
p.paint(lambda c,n:'wood' if abs(c.z)>1.85 else None); [p.beam((s*1.75,0,z),(s*1.75,1.6,z),.14,'beam') for s in (1,-1) for z in (-1,1)]
p=B('shrine',1.4); [p.box((1.8-i*.4,.22,1.6-i*.4),(0,.11+i*.22,0),'stoneL' if i else 'stone',.04) for i in range(2)]; p.box((.9,1.3,.7),(0,1.05,-.1),'stone',.05); [p.box((.12,.9,.12),(s*.45,2.1,.25),'beam',.01) for s in (1,-1)]; p.box((1.0,.95,.12),(0,2.1,-.4),'wall',.02); gable(p,1.1,.7,1.0,2.55,'beam',ov=.16,seed=66,beams=False,rows=3); flame(p,0,1.7,0,.9); [p.blob((x,.62,.55),.13,t,1,1,.1,1) for x,t in ((-.4,'red'),(0,'gold'),(.4,'white'))]
p=B('stocks',1.2); p.box((3.0,.3,2.0),(0,.15,0),'wood',.03); [p.beam((s*1.0,.2,0),(s*1.0,2.0,0),.2,'beam') for s in (1,-1)]; p.box((1.9,.62,.14),(0,1.5,0),'woodD',.02); [p.lathe([(r,-.08),(r,.08)],'dark',9,c=(x,1.5,0),rot=R(x=pi/2)) for x,r in ((-.55,.09),(0,.16),(.55,.09))]
p=B('icerack',1.1); [p.beam((s*1.7,0,z),(s*1.7,2.6,0),.12,'wood') for s in (1,-1) for z in (-.8,.8)]; p.beam((-1.9,2.55,0),(1.9,2.55,0),.12,'wood'); [p.ell((-1.5+i*.43,2.05-.1*(i%2),0),(.07,.36,.13),'iron' if i%2 else 'paper',7,5) for i in range(8)]; p.box((1.6,.4,1.0),(0,.2,1.1),'wood',.03)
p=B('arbour',1.6); [p.beam((sx*1.8,0,sz*1.3),(sx*1.8,2.6,sz*1.3),.18,'stoneL') for sx in (1,-1) for sz in (1,-1)]; [p.beam((-2.2,2.65,z),(2.2,2.65,z),.14,'wood') for z in (-1.3,1.3)]; [p.beam((x,2.78,-1.7),(x,2.78,1.7),.1,'wood') for x in (-1.8,-.9,0,.9,1.8)]; [p.blob((-1.9+i*.6,2.95,-1.2+(i*7%5)*.6),.42,'leaf' if i%2 else 'leafL',.5,1,.25,i) for i in range(8)]; [p.blob((-1.6+i*.8,2.5,1.35-.5*(i%2)),.14,'team',1.5,1,.1,i) for i in range(5)]; p.box((2.8,.1,.5),(0,.5,-.9),'stoneL',.03); [p.box((.3,.5,.4),(s*1.1,.25,-.9),'stone',.03) for s in (1,-1)]
# ── trees of the south
p=T('n_palm',reach=2,ground=True,angle=50); pts=[(0,0,0),(.12,1.4,0),(.36,2.8,.05),(.74,4.2,.1)]; p.tube(pts,[.26,.2,.17,.15],'trunk',7); p.paint(lambda c,n:'woodD' if int(c.y*2.6)%2 else None)
for i in range(9):
    a=i*TAU/9; c,s=math.cos(a),math.sin(a); L=1.75+.3*(i%2); lift=.35*(i%2); g=[]
    for j in range(5): u=j/4; w=.34*math.sin(pi*min(1,u*.86+.14))+.02; r=u*L; y=4.25+lift+.42*math.sin(u*pi*.75)-1.35*u*u; g.append([(.74+c*r-s*w,y-.12*w/.34,.1+s*r+c*w),(.74+c*r,y+.07,.1+s*r),(.74+c*r+s*w,y-.12*w/.34,.1+s*r-c*w)])
    p.sheet(g,'leaf' if i%2 else 'leafL',.03)
[p.ell((.74+.2*math.cos(a),4.05,.1+.2*math.sin(a)),(.11,.13,.11),'roof',6,4) for a in (0,2.1,4.2)]
p=T('n_cypress',reach=2,ground=True,angle=50); p.cyl(.16,.12,.6,0,0,0,'trunk',7); p.lathe([(.12,.45),(.6,1.0),(.72,1.9),(.6,3.2),(.4,4.5),(.16,5.5),(.0,6.1)],'leafD',9,wob=.12); rn=random.Random(8); p.paint(lambda c,n:'leaf' if n.y>.12 or rn.random()<.35 else None)
write('marks')
