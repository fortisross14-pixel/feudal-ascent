"""Sculpting helpers on top of Blender (bpy). Space is the game's: x sideways, y up, z forward, metres.
Every face has a material slot; the game picks the colours. Each script calls write(name) to emit one pack."""
import bpy, bmesh, math, struct, random, json, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
MATS = ['skin','hair','white','dark','iris','lip','cloth','cloth2','trim','leather','metal','gold','wood','woodD','wall','wallD','beam','roof','roofD','stone','stoneD','stoneL','win','fire','leaf','leafD','leafL','trunk','earth','hay','team','team2','red','paper','water','iron','bone','c1','c2','c3']
MI = {m:i for i,m in enumerate(MATS)}
PARTS = {}
random.seed(4)
R=lambda x=0,y=0,z=0: Matrix.Rotation(y,4,'Y')@Matrix.Rotation(x,4,'X')@Matrix.Rotation(z,4,'Z')
TAU=math.pi*2
class P:
    """A part under construction. occ: other parts that shade it. ground: the floor shades it too."""
    def __init__(s, name, occ=(), angle=42, reach=.4, ground=False, rays=40): s.name=name; s.bm=bmesh.new(); s.occ=occ; s.angle=angle; s.reach=reach; s.ground=ground; s.rays=rays; s.M=Matrix.Identity(4); s.st=[]; PARTS[name]=s
    def at(s, x=0,y=0,z=0,ry=0,k=1,rx=0,rz=0): s.st.append(s.M.copy()); s.M=s.M@Matrix.Translation((x,y,z))@R(rx,ry,rz)@Matrix.Scale(k,4); return s
    def pop(s): s.M=s.st.pop(); return s
    def _add(s, b, mat, M=None, cut=0):
        if cut: # extra rows so baked shade has somewhere to live
            for y in cut if isinstance(cut,(list,tuple)) else [cut]: bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,y,0),plane_no=(0,1,0))
        bmesh.ops.recalc_face_normals(b, faces=b.faces); b.transform(s.M@M if M is not None else s.M)
        for f in b.faces: f.material_index=MI[mat]
        me=bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); n=len(s.bm.faces); s.bm.from_mesh(me); bpy.data.meshes.remove(me); s.last=n; return s
    def paint(s, fn):
        """fn(centre, normal) -> material or None, over the faces of the last shape."""
        s.bm.faces.ensure_lookup_table(); s.bm.normal_update()
        for f in s.bm.faces[s.last:]:
            k=fn(f.calc_center_median(), f.normal)
            if k: f.material_index=MI[k]
        return s
    def ell(s, c, r, mat, seg=10, rings=7, pw=1.0, top=1.0, bot=1.0, rot=None, half=None):
        b=bmesh.new(); f=lambda v,p: math.copysign(abs(v)**p, v); rows=[]
        for i in range(rings+1):
            t=-math.pi/2+math.pi*i/rings; y=f(math.sin(t),pw); q=f(math.cos(t),pw)
            if half is not None and y<half: y=half; q=math.sqrt(max(0,1-half*half))
            k=1+(top-1)*max(0,y)+(bot-1)*max(0,-y); rows.append([b.verts.new((f(math.cos(a),pw)*q*k*r[0], y*r[1], f(math.sin(a),pw)*q*k*r[2])) for a in [TAU*(j+.5)/seg for j in range(seg)]])
        for i in range(rings):
            for j in range(seg):
                try: b.faces.new((rows[i][j],rows[i+1][j],rows[i+1][(j+1)%seg],rows[i][(j+1)%seg]))
                except ValueError: pass
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6)
        M=Matrix.Translation(c); return s._add(b, mat, M@rot if rot else M)
    def lathe(s, prof, mat, seg=10, sx=1, sz=1, c=(0,0,0), rot=None, cap=True, pw=1.0, wob=0):
        """Surface of revolution from (radius, height) or (rx, height, rz, zoff). wob pleats the cloth."""
        b=bmesh.new(); rows=[]; f=lambda v: math.copysign(abs(v)**pw, v)
        for q in prof:
            r,y=q[0],q[1]; rz=q[2] if len(q)>2 else r; zo=q[3] if len(q)>3 else 0; w=wob*(q[4] if len(q)>4 else (1 if len(q)<3 else 0)); row=[]
            for j in range(seg): a=TAU*(j+.5)/seg; k=1+w*(1 if j%2 else -1); row.append(b.verts.new((f(math.cos(a))*r*sx*k, y, f(math.sin(a))*rz*sz*k+zo)))
            rows.append(row)
        for i in range(len(rows)-1):
            for j in range(seg):
                try: b.faces.new((rows[i][j],rows[i+1][j],rows[i+1][(j+1)%seg],rows[i][(j+1)%seg]))
                except ValueError: pass
        if cap:
            for r_ in (rows[0],rows[-1]):
                try: b.faces.new(r_)
                except ValueError: pass
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); M=Matrix.Translation(c); return s._add(b, mat, M@rot if rot else M)
    def box(s, size, c, mat, bev=0.02, taper=(1,1), rot=None, cut=0, seg=1):
        """Centred box."""
        b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
        for v in b.verts: k=v.co.y+.5; v.co=Vector((v.co.x*size[0]*(1+(taper[0]-1)*k), v.co.y*size[1], v.co.z*size[2]*(1+(taper[1]-1)*k)))
        if bev: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bev,min(size)*.45), segments=seg, affect='EDGES', profile=.5)
        M=Matrix.Translation(c); return s._add(b, mat, M@rot if rot else M, cut)
    def bx(s, w,h,d, x,y,z, mat, bev=.02, ry=0, taper=(1,1), rx=0, rz=0, cut=0): return s.box((w,h,d),(x,y+h/2,z),mat,bev,taper,R(rx,ry,rz) if rx or ry or rz else None,cut)
    def cyl(s, r0,r1,h, x,y,z, mat, seg=10, cap=True): return s.lathe([(r0,0),(r1,h)],mat,seg,c=(x,y,z),cap=cap)
    def tube(s, pts, rad, mat, seg=6, flat=1.0):
        b=bmesh.new(); rows=[]; pts=[Vector(p) for p in pts]; rad=rad if isinstance(rad,(list,tuple)) else [rad]*len(pts); e=pts[-1]-pts[0]; up=Vector((0,0,1)) if e.length<1e-6 or abs(e.normalized().z)<.9 else Vector((1,0,0))
        for i,p in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=d.cross(up)
            u=u.normalized() if u.length>1e-6 else Vector((1,0,0)); v=u.cross(d); rows.append([b.verts.new(p+u*math.cos(a)*rad[i]+v*math.sin(a)*rad[i]*flat) for a in [TAU*(j+.5)/seg for j in range(seg)]])
        for i in range(len(rows)-1):
            for j in range(seg): b.faces.new((rows[i][j],rows[i][(j+1)%seg],rows[i+1][(j+1)%seg],rows[i+1][j]))
        b.faces.new(rows[0]); b.faces.new(rows[-1]); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); return s._add(b, mat)
    def beam(s, a, b_, w, mat, d=None, bev=.015):
        a=Vector(a); b_=Vector(b_); v=b_-a; q=Vector((0,1,0)).rotation_difference(v.normalized()).to_matrix().to_4x4(); return s.box((w,v.length,d or w),(a+b_)/2,mat,bev,rot=q)
    def sheet(s, grid, mat, th=0.02):
        b=bmesh.new(); V=[[b.verts.new(p) for p in r] for r in grid]
        for i in range(len(V)-1):
            for j in range(len(V[0])-1):
                try: b.faces.new((V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]))
                except ValueError: pass
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        if th: bmesh.ops.solidify(b, geom=b.faces[:], thickness=th)
        return s._add(b, mat)
    def poly(s, V, F, mat, bev=0, cut=0):
        b=bmesh.new(); vs=[b.verts.new(v) for v in V]
        for f in F: b.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        if bev: bmesh.ops.bevel(b, geom=b.edges[:], offset=bev, segments=1, affect='EDGES')
        return s._add(b, mat, None, cut)
    def slab(s, pts, y0, y1, mat, bev=.03):
        """Extruded floor plan."""
        n=len(pts); return s.poly([(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts],[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],mat,bev)
    def meta(s, balls, mat, tris=260, res=0.05, paint=None):
        mb=bpy.data.metaballs.new('m'); mb.resolution=res; mb.render_resolution=res; mb.threshold=.12; o=bpy.data.objects.new('m',mb); bpy.context.collection.objects.link(o)
        for q in balls:
            e=mb.elements.new(type='ELLIPSOID' if len(q)>4 else 'BALL'); e.co=q[:3]; e.radius=q[3]*1.55
            if len(q)>4: e.size_x,e.size_y,e.size_z=q[4:7]
        bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o2=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(o2)
        t=sum(len(p.vertices)-2 for p in me.polygons); d=o2.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/max(1,t)); d.use_symmetry=True; d.symmetry_axis='X'; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me2=bpy.data.meshes.new_from_object(o2.evaluated_get(dg))
        b=bmesh.new(); b.from_mesh(me2); s._add(b, mat)
        if paint: s.paint(paint)
        for x in (o,o2): bpy.data.objects.remove(x)
        return s
    def blob(s, c, r, mat, sy=.85, n=1, rough=.18, seed=0, top=None, under=None):
        b=bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1)
        for v in b.verts: v.co*=1+noise.noise(v.co*1.7+Vector((seed*3.1,seed,0)))*rough*2.2; v.co=Vector((v.co.x*r+c[0],v.co.y*r*sy+c[1],v.co.z*r+c[2]))
        s._add(b,mat); return s.paint(lambda q,m: top if top and m.y>.55 else under if under and m.y<-.25 else None)
    def boulder(s, c, r, seed, mat='stone', sy=.7, top='stoneL'):
        b=bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); rn=random.Random(seed)
        for _ in range(9):
            n=Vector((rn.uniform(-1,1),rn.uniform(-.25,1),rn.uniform(-1,1))).normalized(); d=rn.uniform(.62,.86); res=bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=n*d,plane_no=n,clear_outer=True); e=[x for x in res['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]
            if e: bmesh.ops.contextual_create(b,geom=e)
        o=bmesh.new(); [o.verts.new(v.co) for v in b.verts]; bmesh.ops.remove_doubles(o,verts=o.verts,dist=.4); bmesh.ops.convex_hull(o,input=o.verts); bmesh.ops.delete(o,geom=[v for v in o.verts if not v.link_faces],context='VERTS'); b.free(); bmesh.ops.dissolve_limit(o,angle_limit=.12,verts=o.verts[:],edges=o.edges[:]); bmesh.ops.bevel(o,geom=o.edges[:],offset=.05,segments=1,affect='EDGES')
        for v in o.verts: v.co=Vector((v.co.x*r+c[0],v.co.y*r*sy+c[1],v.co.z*r+c[2]))
        s._add(o,mat); return s.paint(lambda q,m: top if m.y>.72 else None)
    def mirror(s, start=0):
        """Copy faces from index start on to the other side."""
        s.bm.faces.ensure_lookup_table(); b=s.bm.copy(); b.faces.ensure_lookup_table(); bmesh.ops.delete(b,geom=b.faces[:start],context='FACES') if start else None
        for v in b.verts: v.co.x*=-1
        bmesh.ops.reverse_faces(b, faces=b.faces); me=bpy.data.meshes.new('q'); b.to_mesh(me); b.free(); s.bm.from_mesh(me); return s
    def join(s, name, x=0,y=0,z=0,ry=0,k=1):
        b=PARTS[name].bm.copy(); b.transform(s.M@Matrix.Translation((x,y,z))@R(0,ry,0)@Matrix.Scale(k,4)); me=bpy.data.meshes.new('q'); b.to_mesh(me); b.free(); s.last=len(s.bm.faces); s.bm.from_mesh(me); return s
def dirs(n):
    o=[]
    for i in range(n): y=(i+.5)/n; a=i*2.39996; q=math.sqrt(1-y*y); o.append(Vector((math.cos(a)*q,y,math.sin(a)*q)))
    return o
def bake(p):
    b=p.bm; bmesh.ops.triangulate(b, faces=b.faces[:]); bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_area()<1e-9], context='FACES'); b.normal_update()
    occ=b.copy()
    for o in p.occ: me=bpy.data.meshes.new('o'); PARTS[o].bm.to_mesh(me); occ.from_mesh(me)
    if p.ground: q=[occ.verts.new(v) for v in ((-60,-.02,-60),(60,-.02,-60),(60,-.02,60),(-60,-.02,60))]; occ.faces.new(q)
    tree=BVHTree.FromBMesh(occ); reach=p.reach; ca=math.cos(math.radians(p.angle)); D=dirs(p.rays); verts={}; V=[]; I=[]; eps=max(.0012,reach*.008)
    if getattr(p,'cull',0): # drop what nobody can ever see
        gone=[]; few=D[::3]
        for f in b.faces:
            n=f.normal; c=f.calc_center_median(); q=n.to_track_quat('Y','X').to_matrix() if n.y<.999 else None
            if all(any(True for _ in [0]) and all((tree.ray_cast(o+n*.004,(q@d if q else d),p.cull)[0] is not None) for d in few) for o in [c]+[v.co.lerp(c,.12) for v in f.verts]): gone.append(f)
        bmesh.ops.delete(b,geom=gone,context='FACES')
    for f in b.faces:
        for l in f.loops:
            v=l.vert; n=Vector((0,0,0))
            for g in v.link_faces:
                if g.normal.dot(f.normal)>ca: n+=g.normal*g.calc_area()
            n=n.normalized() if n.length>1e-12 else f.normal; key=(round(v.co.x,4),round(v.co.y,4),round(v.co.z,4),round(n.x,1),round(n.y,1),round(n.z,1),f.material_index)
            if key not in verts:
                flat=abs(n.y)>=.999; q=None if flat else n.to_track_quat('Y','X').to_matrix(); hit=0; o=v.co+n*eps
                for d in D:
                    w=(d if n.y>0 else Vector((d.x,-d.y,d.z))) if flat else q@d; r=tree.ray_cast(o+w*eps*.3, w, reach)
                    if r[0] is not None: hit+=1-(r[3]/reach)*.7
                verts[key]=len(V); V.append((v.co.copy(),n,f.material_index,max(.3,1-hit/len(D)*1.08)))
            I.append(verts[key])
    return V,I
def write(pack):
    import pickle
    names=sorted(PARTS,key=lambda n:-len(PARTS[n].bm.faces)); d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(d,exist_ok=True); kids=[]
    for w in range(4):
        pid=os.fork()
        if pid==0:
            try: pickle.dump({n:[[(tuple(co),tuple(no),m,ao) for co,no,m,ao in V],I] for n in names[w::4] for V,I in [bake(PARTS[n])]},open(f'{d}/{pack}.{w}.tmp','wb')); os._exit(0)
            except BaseException as e: print('bake',e); os._exit(1)
        kids.append(pid)
    if any(os.waitpid(k,0)[1] for k in kids): raise SystemExit('bake failed')
    done={}
    for w in range(4): done.update(pickle.load(open(f'{d}/{pack}.{w}.tmp','rb'))); os.remove(f'{d}/{pack}.{w}.tmp')
    buf=bytearray(); ix={}; tot=0
    for n in PARTS:
        V,I=done[n]; big=max(max(abs(c) for c in v[0]) for v in V); sc=big/32000; off=len(buf)
        if len(V)>65500: raise SystemExit(f'{n} too big')
        for co,no,m,ao in V: buf+=struct.pack('<hhhbbbBBB', *[int(round(c/sc)) for c in co], *[int(max(-127,min(127,round(c*127)))) for c in no], m, int(ao*255), 0)
        for i in I: buf+=struct.pack('<H',i)
        while len(buf)%4: buf+=b'\0'
        ix[n]=[off,len(V),len(I),float(f'{sc:.8g}')]; tot+=len(I)//3
    open(f'{d}/{pack}.bin','wb').write(buf); json.dump(ix,open(f'{d}/{pack}.json','w'))
    print(pack,len(PARTS),'parts',tot,'tris',len(buf)//1024,'kb', ' '.join(f'{k}:{v}' for v,k in sorted(((v[2]//3,k) for k,v in ix.items()),reverse=True)[:60]))
