"""Heads, hair, beards, arms and legs. Adult is 1.75 m. Shoulder (.19,1.2) elbow (.245,.98) hip (.09,.8) knee (.095,.43) neck 1.32."""
from lib import *
HY=1.53
def curve(pts,rad,k=2):
    """Round off a few guide points into a soft strand."""
    P_=[Vector(p) for p in pts]; n=len(P_)
    if n<3: return pts,rad
    rad=rad if isinstance(rad,(list,tuple)) else [rad]*n; o=[]; r=[]
    for i in range(n-1):
        a,b,c,d=P_[max(0,i-1)],P_[i],P_[i+1],P_[min(n-1,i+2)]
        for j in range(k): t=j/k; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)); u=t*t*(3-2*t); r.append(rad[i]*(1-u)+rad[i+1]*u)
    return o+[P_[-1]],r+[rad[-1]]
_tube=P.tube
def tube(s,pts,rad,mat,seg=6,flat=1.0): return _tube(s,*curve(pts,rad),mat,seg,flat) if mat=='hair' else _tube(s,*curve(pts,rad,5),'hair',seg,flat) if mat=='brow' else _tube(s,pts,rad,mat,seg,flat)
P.tube=tube
def skull(p,f):
    """One smooth surface from front, back and side widths by height."""
    X=[(.196,.0,.0,.0),(.186,.058,.055,.07),(.155,.115,.103,.128),(.1,.154,.143,.166),(.04,.166,.158,.178),(-.02,.163,.161,.174),(-.065,.15,.16,.155),(-.105,.126,.155,.125),(-.14,.094,.144,.09),(-.165,.058,.126,.055),(-.176,.025,.1,.01),(-.178,.0,.06,-.06)] if f else [(.196,.0,.0,.0),(.186,.06,.055,.07),(.155,.12,.103,.13),(.1,.16,.145,.168),(.04,.171,.16,.18),(-.02,.169,.162,.178),(-.065,.161,.162,.162),(-.105,.146,.16,.14),(-.145,.118,.153,.105),(-.175,.078,.134,.065),(-.188,.035,.105,.015),(-.19,.0,.06,-.06)]
    rows=[]; N=24
    for i in range((len(X)-1)*2+1):
        u=i/2; k=min(len(X)-2,int(u)); t=u-k; q=[X[max(0,k-1)],X[k],X[k+1],X[min(len(X)-1,k+2)]]; y,x,zf,zb=[.5*((2*q[1][m])+(q[2][m]-q[0][m])*t+(2*q[0][m]-5*q[1][m]+4*q[2][m]-q[3][m])*t*t+(3*q[1][m]-q[0][m]-3*q[2][m]+q[3][m])*t**3) for m in range(4)]; x=max(0,x); r=[]
        for j in range(N): a=TAU*(j+.5)/N; c,s_=math.cos(a),math.sin(a); mid=(zf-zb)/2; hz=(zf+zb)/2; r.append(((abs(c)**.94)*math.copysign(x,c),HY+y,mid+math.copysign(abs(s_)**.94,s_)*max(0,hz)))
        rows.append(r)
    rows=[r+[r[0]] for r in rows]; p.sheet(rows,'skin',0); bmesh.ops.remove_doubles(p.bm,verts=p.bm.verts,dist=1e-4); return p
def head(n, f):
    """Skull, neck and ears only. Eyes, brows, nose and mouth are parts of their own, so no two people need share them."""
    h=P(n,reach=.09,angle=75); w=.158 if f else .163
    skull(h,f); h.lathe([(.062 if f else .078,1.23),(.05 if f else .064,1.3),(.054 if f else .068,1.4)],'skin',14,1,.95)
    for s in (1,-1):
        h.ell((s*w,HY-.016,-.008),(.017,.036,.026),'skin',seg=8,rings=6,rot=R(y=s*.35)); h.ell((s*(w+.011),HY-.016,.0),(.007,.02,.013),'lip',seg=6,rings=4)
head('head_m',0); head('head_f',1)
# eyes: k size, ky height, lid thickness and drop, lashes
def eyes(n,k=1,ky=1,lid=.007,drop=0,lash=False,up=0,iris=1,occ=('head_m',)):
    h=P(n,occ=occ,reach=.09,angle=75)
    for s in (1,-1):
        h.ell((s*.064,HY+.008,.1405),(.034*k,.0385*k*ky,.019),'white',seg=12,rings=8,rot=R(y=s*.3)); h.ell((s*.061,HY+.007,.155),(.0215*k*iris,.027*k*iris*min(1,ky*1.06),.0085),'iris',seg=11,rings=7,rot=R(y=s*.26)); h.ell((s*.06,HY+.008,.1612),(.0125*k*iris,.017*k*iris*min(1,ky*1.06),.0045),'dark',seg=9,rings=6,rot=R(y=s*.2)); h.ell((s*.0535,HY+.008+.011*ky,.1655),(.0055,.0065,.002),'white',seg=6,rings=4)
        h.sheet([[(s*x,HY+.008+(y-drop*(1 if y>.03 else .4)+up*(x-.066)*4)*k*ky,z+.001),(s*x*1.01,HY+.008+(y+up*(x-.066)*4)*k*ky+.0125,z-.004)] for x,y,z in ((.027,.022,.1525),(.045,.035,.156),(.066,.039,.154),(.089,.031,.1435),(.104,.014,.13))],'dark' if lash else 'skin',lid)
        if lash: h.tube([(s*.098,HY+.03*ky,.135),(s*.116,HY+.041*ky+up*.1,.128)],[.005,.0015],'dark',4)
    return h
eyes('eye_a'); eyes('eye_b',1.0,.74,.009,.004); eyes('eye_c',1.12,1.05,.006); eyes('eye_d',.98,.86,.013,.014); eyes('eye_e',1.0,.8,.009,.004,up=.1)
eyes('eyf_a',1.14,1,.007,0,True,occ=('head_f',)); eyes('eyf_b',1.1,.78,.008,.004,True,.06,occ=('head_f',)); eyes('eyf_c',1.24,1.04,.006,0,True,occ=('head_f',)); eyes('eyf_d',1.1,.88,.012,.012,True,occ=('head_f',)); eyes('eyf_e',1.12,.84,.008,.003,True,.13,occ=('head_f',))
# brows, from a pencil line to a hedge
def brow(n,t,y0,y1,y2,x0=.03,flat=.6,z=0):
    b=P(n,occ=('head_m',),reach=.09,angle=75)
    for s in (1,-1): b.tube([(s*x0,HY+y0,.1545+z),(s*.062,HY+y1,.153+z),(s*.101,HY+y2,.131+z)],[t*1.0,t*1.25,t*.45],'brow',8,flat)
    return b
brow('brow_a',.011,.07,.079,.068); brow('brow_b',.0068,.07,.085,.069); brow('brow_c',.0155,.066,.076,.064,.024,.75,.002); brow('brow_d',.0125,.06,.078,.079,.027); brow('brow_e',.0095,.082,.08,.062); brow('brow_f',.005,.073,.094,.076)
b=brow('brow_g',.0165,.064,.073,.06,.012,.8,.003)
# mouths
def mouth(n,W,c,T,B,curve,open_=0):
    """W half width, c corner lift, T and B lip thickness, curve of the middle."""
    m=P(n,occ=('head_m',),reach=.09,angle=75); y=HY-.097
    m.tube([(-W,y+c,.1465),(-W*.42,y+curve+T*.2,.1575),(0,y+curve-T*.25,.1595),(W*.42,y+curve+T*.2,.1575),(W,y+c,.1465)],[.0015,T,T*.86,T,.0015],'lip',6,.7)
    if B: m.tube([(-W*.7,y+c*.4-.006,.1515),(0,y+curve-T-B*.75,.1578),(W*.7,y+c*.4-.006,.1515)],[.0015,B,.0015],'lip',6,.7)
    m.tube([(-W*.94,y+c,.1482),(0,y+curve-T*.7,.1625),(W*.94,y+c,.1482)],[.0012,.0019,.0012],'dark',4,.7); return m
mouth('mouth_a',.043,.003,.006,.0,-.005); mouth('mouth_b',.036,.003,.0075,.0085,.003); mouth('mouth_c',.052,.012,.0062,.006,-.006); mouth('mouth_d',.046,-.007,.0058,.005,.003); mouth('mouth_e',.03,.001,.0095,.0105,.002); mouth('mouth_f',.054,.0,.0048,.0,.0)
# noses
n=P('nose_a',occ=('head_m',),reach=.1,angle=70); n.ell((0,HY-.035,.172),(.024,.024,.028),'skin',9,6); n.tube([(0,HY+.02,.155),(0,HY-.028,.175)],[.013,.019],'skin',7)
n=P('nose_b',occ=('head_m',),reach=.1,angle=70); n.ell((0,HY-.036,.172),(.034,.027,.032),'skin',10,7); n.tube([(0,HY+.03,.156),(0,HY-.005,.18),(0,HY-.03,.176)],[.013,.018,.022],'skin',7)
n=P('nose_c',occ=('head_f',),reach=.1,angle=70); n.ell((0,HY-.036,.168),(.019,.017,.021),'skin',8,6); n.tube([(0,HY+.02,.152),(0,HY-.03,.166)],[.009,.014],'skin',7)
n=P('nose_d',occ=('head_m',),reach=.1,angle=70); n.tube([(0,HY+.035,.152),(0,HY-.012,.185),(0,HY-.046,.178)],[.012,.017,.019],'skin',7); n.ell((0,HY-.042,.166),(.028,.017,.02),'skin',8,5)
n=P('nose_e',occ=('head_m',),reach=.1,angle=70); n.tube([(0,HY+.04,.152),(0,HY+.012,.182),(0,HY-.02,.192),(0,HY-.052,.178)],[.013,.02,.019,.013],'skin',7); n.ell((0,HY-.044,.17),(.027,.015,.02),'skin',8,5)
n=P('nose_f',occ=('head_m',),reach=.1,angle=70); n.tube([(0,HY+.015,.151),(0,HY-.02,.166)],[.01,.015],'skin',7); n.ell((0,HY-.024,.177),(.022,.02,.022),'skin',9,6)
n=P('nose_g',occ=('head_m',),reach=.1,angle=70); n.tube([(0,HY+.03,.155),(0,HY-.028,.176)],[.016,.027],'skin',7); n.ell((0,HY-.036,.178),(.031,.03,.032),'skin',10,7)
for s in (1,-1): n.ell((s*.026,HY-.042,.163),(.017,.016,.018),'skin',7,5)
n=P('nose_h',occ=('head_m',),reach=.1,angle=70); n.tube([(0,HY+.04,.152),(0,HY-.02,.175),(0,HY-.056,.186)],[.009,.013,.012],'skin',7); n.ell((0,HY-.052,.17),(.02,.012,.02),'skin',8,5)
q=P('freckles',occ=(),reach=.1)
for i in range(22):
    s=1 if i%2 else -1; u=(i*.618)%1; w=(i*.381)%1; X=.022+u*.075; q.ell((s*X,HY-.022-w*.042,.1625-X*X*2.6-w*.004),(.0034,.0034,.0016),'lip',5,3)
q=P('mole',occ=(),reach=.1); q.ell((.06,HY-.075,.1515),(.0062,.0062,.004),'dark',6,4)
q=P('blush',occ=(),reach=.1)
for s in (1,-1): q.ell((s*.092,HY-.045,.1285),(.026,.018,.0045),'lip',9,5,rot=R(y=s*.62))
q=P('bags',occ=('head_m',),reach=.1)
for s in (1,-1): q.tube([(s*.036,HY-.03,.1595),(s*.064,HY-.039,.157),(s*.094,HY-.027,.1405)],[.002,.0045,.002],'lip',5,.6)
P('wrinkle',occ=('head_m',),reach=.1).tube([(-.06,HY+.115,.137),(0,HY+.122,.149),(.06,HY+.115,.137)],.0035,'lip',4).tube([(-.05,HY+.094,.146),(0,HY+.1,.157),(.05,HY+.094,.146)],.003,'lip',4)
for s in (1,-1): PARTS['wrinkle'].tube([(s*.046,HY-.055,.148),(s*.062,HY-.085,.138),(s*.06,HY-.11,.127)],.0035,'lip',4)
P('scar',occ=('head_m',),reach=.1).tube([(.085,HY+.085,.136),(.074,HY+.03,.1685),(.078,HY-.04,.153),(.066,HY-.085,.138)],.0045,'lip',4)
# hair: a cap cut on a tilted hairline (high at the brow, low at the nape) with swept locks on top
def H(n,occ=('head_m',),angle=80): return P(n,occ=occ,reach=.1,angle=angle)
def cap(q,k=1.0,front=.125,slope=.62,mat='hair'):
    q.ell((0,HY+.016,-.01),(.177*k,.196*k,.187*k),mat,seg=20,rings=14); b=q.bm; b.faces.ensure_lookup_table(); fs=b.faces[q.last:]; vs=list({v for f in fs for v in f.verts}); es=list({e for f in fs for e in f.edges})
    c=Vector((0,HY+front,.17)); n=Vector((0,1,-slope)).normalized(); bmesh.ops.bisect_plane(b,geom=vs+es+list(fs),plane_co=c,plane_no=-n,clear_outer=True); return q
def lock(q,pts,r,mat='hair',seg=6,flat=.5): return q.tube(pts,r,mat,seg,flat)
def fringe(q,part=0.0,n=10,lift=.0,drop=.0,r=.034):
    n=max(5,round(n*.68)); r*=1.4
    """Locks swept from a parting, over the brow and down to the ears."""
    for s in (1,-1):
        for i in range(n):
            u=i/(n-1); x0=part+s*.012; top=(x0,HY+.21-.012*u,.07-.2*u); a=(.55+1.05*u)*s; mid=(x0*.5+math.sin(a)*.115,HY+.187-.02*u,.12*math.cos(a)-.01); end=(math.sin(a+s*.32)*.182,HY+.112-lift*0-.1*u-drop,.178*math.cos(a+s*.32)-.006); q.tube([top,mid,((mid[0]+end[0])*.56,(mid[1]+end[1])*.5+.018,(mid[2]+end[2])*.56),end],[r*.6,r,r*.95,r*.2],'hair',6,.5)
def nape(q,y,n=11,r=.04,wig=.0,rad=.178):
    n=max(6,round(n*.7)); r*=1.38
    for i in range(n): a=math.pi+(i-(n-1)/2)*(3.0/(n-1)); q.tube([(math.sin(a)*rad*.96,HY+.09,rad*math.cos(a)-.006),(math.sin(a)*rad*1.03,HY-.02,rad*1.02*math.cos(a)-.006),(math.sin(a)*rad*(.94 if y>-.2 else 1.04),HY+y*.75,rad*.95*math.cos(a)-.008),(math.sin(a)*rad*.85,HY+y-(i%2)*wig,rad*.8*math.cos(a)-.012)],[r*.8,r,r*.9,r*.12],'hair',6,.48)
q=H('hair_crop'); cap(q,.99,.13,.75)
for i in range(12): a=(i-5.5)*.19; q.tube([(math.sin(a)*.1,HY+.205-abs(a)*.02,.03),(math.sin(a)*.15,HY+.168-abs(a)*.03,.115*math.cos(a)),(math.sin(a)*.166,HY+.128-abs(a)*.035,.152*math.cos(a))],[.022,.024,.006],'hair',5,.5)
q=H('hair_short'); cap(q,1.01,.12); fringe(q,.05,8); nape(q,-.13,wig=.02)
q=H('hair_bowl'); cap(q,1.02,.09,.35)
for i in range(17): a=i/17*TAU+.13; y=HY+.082 if math.cos(a)>.45 else HY-.035; q.tube([(math.sin(a)*.09,HY+.19,.09*math.cos(a)-.01),(math.sin(a)*.166,HY+.135,.17*math.cos(a)-.008),(math.sin(a)*.184,y,.187*math.cos(a)-.006)],[.034,.043,.026],'hair',6,.5)
q=H('hair_long'); cap(q,1.02,.125); fringe(q,.0,9); nape(q,-.3,13,.044,.025)
for s in (1,-1): 
    for i in range(3): q.tube([(s*.168,HY+.08,.05-i*.03),(s*.186,HY-.03,.042-i*.035),(s*.18,HY-.17,.03-i*.035),(s*.165,HY-.27-.02*(i%2),.035-i*.035)],[.03,.034,.028,.005],'hair',6,.5)
q=H('hair_curly'); cap(q,.98,.13,.6)
for i in range(44):
    y=1-(i+.5)/44*1.3; a=i*2.39996; r=math.sqrt(max(0,1-y*y)); c=(math.cos(a)*r*.18,HY+.03+y*.19,math.sin(a)*r*.186-.012)
    if c[1]<HY+.13+(c[2]-.16)*.66: continue
    q.ell(c,(.045,.042,.045),'hair',6,5)
q=H('hair_bald'); 
for i in range(15): a=math.pi+(i-7)*.235; q.tube([(math.sin(a)*.165,HY+.05,.168*math.cos(a)),(math.sin(a)*.176,HY-.03,.176*math.cos(a)),(math.sin(a)*.158,HY-.12-(i%2)*.015,.15*math.cos(a))],[.02,.03,.006],'hair',6,.5)
q=H('hair_tonsure')
for i in range(22): a=i/22*TAU; q.tube([(math.sin(a)*.125,HY+.158,.125*math.cos(a)-.008),(math.sin(a)*.17,HY+.115,.172*math.cos(a)-.006),(math.sin(a)*.178,HY+(.08 if math.cos(a)>.4 else -.05),.18*math.cos(a)-.004)],[.01,.032,.012],'hair',5,.5)
q=H('hair_under'); nape(q,-.13,wig=.02)
for s in (1,-1): q.tube([(s*.16,HY+.09,.09),(s*.176,HY+.02,.07),(s*.168,HY-.04,.05)],[.026,.028,.006],'hair',6,.5)
F=('head_f',)
def crown_f(q,k=1.02,part=.0): cap(q,k,.13); fringe(q,part,8,r=.037)
q=H('hair_loose',F); crown_f(q,part=.03); nape(q,-.5,13,.05,.03,.182)
for s in (1,-1):
    for i in range(3): w=.014*(1 if i%2 else -1); q.tube([(s*.166,HY+.08,.055-i*.03),(s*.188,HY-.05,.05-i*.035),(s*(.182+w),HY-.2,.045-i*.04),(s*(.175-w),HY-.34,.05-i*.045),(s*.155,HY-.44-.03*(i%2),.05-i*.045)],[.032,.038,.034,.026,.005],'hair',6,.5)
q=H('hair_underf',F); nape(q,-.42,11,.048,.03,.18)
for s in (1,-1): q.tube([(s*.158,HY+.1,.095),(s*.18,HY-.03,.075),(s*.178,HY-.2,.055),(s*.16,HY-.36,.055)],[.028,.034,.028,.005],'hair',6,.5)
def plait(q,pts,r,n):
    pts=[Vector(p) for p in pts]
    for i in range(n):
        u=i/(n-1)*(len(pts)-1); k=min(len(pts)-2,int(u)); c=pts[k].lerp(pts[k+1],u-k); d=(pts[k+1]-pts[k]).normalized(); s=1 if i%2 else -1; sd=d.cross(Vector((0,0,1))); sd=sd.normalized() if sd.length>.1 else Vector((1,0,0)); q.ell(c+sd*s*r*.35,(r*.85,r*1.05,r*.8),'hair',6,4)
q=H('hair_swept'); cap(q,1.02,.125)
for i in range(11):
    u=i/10; q.tube([(-.12,HY+.12-.03*abs(u-.3),.13-.26*u),(-.05,HY+.232-.02*u,.115-.25*u),(.08,HY+.2-.02*u,.135-.27*u),(.17,HY+.07-.03*u,.1-.24*u)],[.018,.04,.038,.007],'hair',6,.5)
nape(q,-.15,wig=.02)
q=H('hair_mop'); cap(q,1.03,.11,.5)
for i in range(30): a=i*2.39996; r=.05+.12*((i*.37)%1); d=.03+.05*((i*.61)%1); x,z=math.sin(a),math.cos(a); q.tube([(x*r*.7,HY+.21,z*r*.7-.01),(x*.165,HY+.16,z*.17-.01),(x*.19,HY+.1-d,z*.19-.008)],[.022,.034,.006],'hair',5,.5)
nape(q,-.16,11,.042,.03)
q=H('hair_tail'); cap(q,1.0,.13); fringe(q,.0,8); nape(q,-.06,9,.03); q.ell((0,HY+.05,-.19),(.032,.032,.028),'team',8,6); q.tube([(0,HY+.05,-.2),(0,HY-.03,-.245),(.01,HY-.16,-.225),(.0,HY-.29,-.2)],[.03,.046,.036,.005],'hair',7,.7)
q=H('hair_thin'); nape(q,-.12,11,.034,.02)
for i in range(9): u=i/8; q.tube([(-.13+.26*u,HY+.155-.05*abs(u-.5),.07),(-.1+.2*u,HY+.2-.04*abs(u-.5),-.02),(-.11+.22*u,HY+.13,-.14)],[.004,.017,.014],'hair',5,.4)
q=H('hair_bob',F); cap(q,1.03,.1,.4); nape(q,-.14,13,.05,.0,.182)
for s in (1,-1):
    for i in range(3): q.tube([(s*.166,HY+.08,.07-i*.035),(s*.194,HY-.04,.06-i*.035),(s*.172,HY-.15,.062-i*.035)],[.034,.042,.016],'hair',6,.5)
for i in range(11): x=(i-5)*.027; q.tube([(x*.5,HY+.2,.06),(x*.95,HY+.165,.135-abs(x)*.35),(x*1.05,HY+.088-abs(x)*.1,.169-abs(x)*.42)],[.02,.024,.012],'hair',5,.45)
q=H('hair_twin',F); crown_f(q,part=.0); nape(q,-.1,9,.036)
for s in (1,-1): plait(q,[(s*.165,HY-.06,.0),(s*.18,HY-.2,.03),(s*.15,HY-.36,.085),(s*.135,HY-.48,.1)],.036,10); q.lathe([(.022,0),(.03,.008),(.03,.022),(.022,.03)],'team',8,c=(s*.135,HY-.515,.1)); q.ell((s*.135,HY-.545,.1),(.021,.036,.02),'hair',7,5)
q=H('hair_sleek',F); cap(q,1.02,.14,.75); nape(q,-.42,15,.044,.0,.18)
for s in (1,-1):
    for i in range(4): q.tube([(s*.01,HY+.21-.008*i,.09-i*.05),(s*.12,HY+.16-.01*i,.12-i*.05),(s*.18,HY+.02,.05-i*.03),(s*.182,HY-.18,.04-i*.035),(s*.17,HY-.38,.04-i*.035)],[.02,.034,.034,.032,.012],'hair',6,.42)
q=H('hair_ftail',F); crown_f(q,part=.0); nape(q,-.05,9,.03); q.ell((0,HY+.13,-.17),(.036,.034,.03),'team',8,6); q.tube([(0,HY+.13,-.18),(0,HY+.08,-.26),(.01,HY-.1,-.25),(.0,HY-.3,-.21)],[.034,.056,.046,.006],'hair',8,.75)
q=H('hair_plait',F); crown_f(q,part=-.03); nape(q,-.12,9); plait(q,[(0,HY-.08,-.175),(.02,HY-.25,-.19),(.06,HY-.42,-.16),(.075,HY-.6,-.14)],.044,12); q.lathe([(.03,0),(.038,.008),(.038,.026),(.03,.034)],'team',8,c=(.075,HY-.64,-.14)); q.ell((.077,HY-.68,-.14),(.028,.05,.026),'hair',7,5)
q=H('hair_bun',F); crown_f(q); nape(q,-.1,9,.036); q.ell((0,HY+.085,-.2),(.085,.08,.07),'hair',10,7); plait(q,[(math.cos(a)*.075,HY+.085+math.sin(a)*.07,-.185) for a in [i/10*TAU for i in range(11)]],.03,14)
q=H('hair_crown',F); crown_f(q); nape(q,-.1,9,.036); plait(q,[(math.sin(a)*.166,HY+.155-.045*(1-math.cos(a)),.15*math.cos(a)-.012) for a in [i/14*TAU for i in range(15)]],.034,24)
q=H('hair_coils',F); crown_f(q); nape(q,-.09,9,.036)
for s in (1,-1): q.ell((s*.186,HY-.02,-.02),(.04,.068,.068),'hair',10,7); plait(q,[(s*.212,HY-.02+math.cos(a)*.046,-.02+math.sin(a)*.046) for a in [i/8*TAU for i in range(9)]],.025,10)
# beards
def jaw(q,n,top,bot,r,out=0,low=1.0):
    for i in range(n): a=(i-(n-1)/2)*(2.9/(n-1)); k=math.cos(a); x=math.sin(a); q.tube([(x*.166,HY+top-.055*k,.155*k*abs(k)**.2+.0),(x*.158,HY-.115-.02*k,.152*max(0,k)+.012+out),(x*.115*low,HY+bot*(.6+.4*max(0,k)),.12*max(0,k)+.03+out)],[r*.5,r,r*.16],'hair',6,.55)
def under(q,y,ry): q.ell((0,HY+y,.055),(.122,ry,.108),'hair',14,8,bot=.8,half=-.98)
def tash(q,k=1):
    for s in (1,-1): q.tube([(s*.004,HY-.07,.176),(s*.035,HY-.08,.166),(s*.075*k,HY-.1*k,.138)],[.013,.0155,.003],'hair',6,.6)
q=H('beard_short'); jaw(q,13,-.03,-.2,.03); under(q,-.13,.066); tash(q)
q=H('beard_full'); jaw(q,13,-.02,-.29,.036,.004); under(q,-.145,.09); tash(q,1.12)
q=H('beard_long'); jaw(q,13,-.02,-.29,.036,.004); under(q,-.15,.09); tash(q,1.15)
for i in range(7): x=(i-3)/3; q.tube([(x*.1,HY-.16,.13-.03*x*x),(x*.095,HY-.3,.15-.03*x*x),(x*.045,HY-.46+.05*x*x,.14)],[.034,.038,.005],'hair',6,.55)
q=H('beard_chin'); jaw(q,13,-.05,-.17,.017)
q=H('beard_fork'); jaw(q,13,-.02,-.24,.034,.004); under(q,-.14,.08); tash(q,1.3)
for s in (1,-1): q.tube([(s*.03,HY-.17,.135),(s*.04,HY-.27,.145),(s*.05,HY-.37,.13)],[.034,.032,.005],'hair',6,.6)
tash(H('beard_tash'),1.22)
q=H('beard_goat'); q.ell((0,HY-.17,.128),(.042,.04,.03),'hair',9,6)
for x in (-.02,0,.02): q.tube([(x*1.2,HY-.15,.155),(x,HY-.21,.15),(x*.2,HY-.27,.125)],[.016,.02,.004],'hair',6,.6)
tash(q)
# ── arms, right side (+x); the game mirrors them. au_ upper (bone at shoulder), af_ fore (bone at elbow)
SX,EX,HX=.195,.245,.262
def hand(p,m='skin'):
    p.ell((HX+.002,.765,.004),(.03,.045,.04),m,9,6,pw=.85); p.ell((HX-.006,.722,.012),(.024,.033,.036),m,8,5,pw=.8,rot=R(x=-.25)); p.tube([(HX-.016,.775,.035),(HX-.022,.74,.052),(HX-.024,.715,.05)],[.014,.0135,.009],m,6)
def upper(n,mat,k=1,shoulder=True):
    p=P('au_'+n,occ=(),reach=.12); 
    p.tube([(SX-.045,1.232,0),(SX-.03,1.224,0),(SX-.008,1.198,0),(SX+.01,1.15,0),(SX+.028,1.09,-.002),(EX,.98,-.004)],[.012*k,.04*k,.058*k,.059*k,.053*k,.047*k],mat,11)
    if mat=='skin': p.ell((EX,.98,-.004),(.047*k,.047*k,.047*k),mat,9,6) # a sleeve ends in a hem; the elbow under it belongs to the forearm
    return p
def fore(n,mat,k=1,cuff=None,h='skin'):
    p=P('af_'+n,occ=(),reach=.12); p.ell((EX,.98,-.004),(.046*k,.046*k,.046*k),mat,9,6); p.tube([(EX,.98,-.004),(EX+.01,.9,.002),(HX,.8,.006)],[.046*k,.043*k,.035*k],mat,10); hand(p,h)
    if cuff: p.lathe([(.036*k,-.012),(.043*k,-.008),(.044*k,.022),(.04*k,.028)],cuff,10,c=(HX-.002,.805,.006),cap=False)
    return p
upper('plain','cloth',1.06); fore('plain','cloth',1.06,'trim')
upper('roll','cloth',1.08); p=fore('roll','skin',.86); p.lathe([(.044,-.02),(.056,-.014),(.057,.03),(.048,.036)],'cloth',10,c=(EX+.004,.93,0),cap=False)
upper('bare','skin',.92); fore('bare','skin',.86)
p=P('au_puff',reach=.12); p.ell((SX+.018,1.155,0),(.086,.092,.088),'cloth',12,8); 
for i in range(6): a=i/6*TAU; p.tube([(SX+.01+math.cos(a)*.03,1.235,math.sin(a)*.03),(SX+.02+math.cos(a)*.09,1.155,math.sin(a)*.09),(SX+.03+math.cos(a)*.048,1.075,math.sin(a)*.048)],[.008,.012,.008],'trim',5)
p.tube([(SX+.03,1.09,0),(EX,.98,-.004)],[.05,.046],'cloth2',10)
fore('puff','cloth2',1,'trim')
upper('bell','cloth',1.04); p=P('af_bell',reach=.16); p.tube([(EX,.98,-.004),(EX+.01,.9,.002),(HX,.8,.006)],[.043,.04,.035],'cloth2',10); hand(p); p.lathe([(.05,.98,.052),(.062,.88,.075,-.012),(.074,.78,.12,-.05),(.078,.7,.135,-.075),(.07,.7,.126,-.075),(.055,.86,.07,-.012)],'cloth',12,c=(EX,0,0),cap=False); p.lathe([(.0755,.72,.13,-.073),(.0815,.716,.139,-.074),(.081,.694,.139,-.076),(.07,.694,.128,-.076)],'trim',12,c=(EX,0,0),cap=False)
upper('wide','cloth',1.2); p=fore('wide','cloth',1.0); p.lathe([(.05,.98),(.062,.88),(.074,.79),(.066,.79),(.05,.87)],'cloth',12,c=(EX+.006,0,0),cap=False); p.lathe([(.071,.805),(.078,.802),(.0785,.782),(.07,.782)],'trim',12,c=(EX+.007,0,0),cap=False)
p=upper('mail','metal',1.12); fore('mail','metal',1.1,'leather','leather'); 
for k in range(3): p.lathe([(.056-.002*k,-.006),(.0625-.002*k,0),(.056-.002*k,.006)],'iron',10,c=(SX+.016+k*.012,1.11-k*.045,0),cap=False)
p=upper('plate','metal',1.05); p.ell((SX+.012,1.205,0),(.088,.075,.09),'metal',12,8,half=-.35); p.lathe([(.082,-.01),(.09,-.004),(.088,.01),(.08,.014)],'gold',12,1,1.03,c=(SX+.013,1.178,0),cap=False); p.ell((SX+.02,1.15,0),(.075,.045,.076),'metal',12,6)
p=fore('plate','metal',1.12,'gold','iron'); p.ell((EX+.005,.982,0),(.058,.05,.058),'metal',9,6); p.lathe([(.04,-.04),(.056,0),(.05,.03)],'metal',10,c=(HX-.002,.83,.006),cap=False)
upper('fur','cloth',1.12); p=fore('fur','cloth',1.08); 
for i in range(9): a=i/9*TAU; p.ell((HX-.002+math.cos(a)*.04,.81,.006+math.sin(a)*.04),(.024,.03,.024),'white',6,4)
# ── legs, right side. lu_ thigh (bone at hip) ls_ shin and foot (bone at knee)
def thigh(n,mat,k=1): p=P('lu_'+n,occ=(),reach=.15); p.tube([(.088,.82,0),(.093,.64,.004),(.095,.43,0)],[.083*k,.072*k,.056*k],mat,11); p.ell((.095,.43,0),(.056*k,.056*k,.056*k),mat,9,6); return p
def foot(p,mat,k=1): p.ell((.097,.045,.035),(.05*k,.045,.115*k),mat,11,7,pw=.75,half=-.95); p.box((.092*k,.02,.215*k),(.097,.01,.036),'dark',.008)
def shin(n,mat,k=1): p=P('ls_'+n,occ=(),reach=.15,ground=True); p.ell((.095,.43,0),(.055*k,.055*k,.055*k),mat,9,6); p.tube([(.095,.43,0),(.096,.3,-.008),(.097,.1,0)],[.055*k,.056*k,.036*k],mat,11); return p
thigh('hose','cloth2'); p=shin('hose','cloth2'); foot(p,'leather'); p.lathe([(.043,.07),(.05,.075),(.049,.11),(.041,.115)],'leather',10,c=(.097,0,0),cap=False)
p=shin('boots','cloth2',.84); foot(p,'leather',1.06); p.lathe([(.042,.06),(.052,.1),(.062,.24),(.07,.36),(.063,.365)],'leather',11,c=(.096,0,-.003),cap=False); p.lathe([(.064,.335),(.075,.34),(.076,.375),(.065,.38)],'trim',11,c=(.096,0,-.003),cap=False)
p=shin('wrap','cloth2',.88); foot(p,'leather',.98)
for k in range(5): p.lathe([(.042+k*.0045,-.014),(.05+k*.0045,-.008),(.05+k*.0045,.01),(.042+k*.0045,.016)],'paper',9,c=(.0965,.12+k*.05,-.002-k*.0015),rot=R(z=.18 if k%2 else -.18),cap=False)
p=thigh('plate','metal',1.04); p.lathe([(.068,.55),(.082,.56),(.09,.72),(.08,.74)],'metal',11,c=(.092,0,0),cap=False)
p=shin('plate','metal',1.12); foot(p,'metal',1.05); p.ell((.095,.435,.022),(.062,.056,.056),'metal',10,7); p.ell((.095,.435,.07),(.02,.03,.016),'gold',7,5); p.lathe([(.061,.375),(.068,.38),(.067,.392),(.06,.396)],'gold',11,c=(.095,0,0),cap=False)
write('people')
