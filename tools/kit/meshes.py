"""Helpers for sculpts made elsewhere: thin them, keep their soft shading, and write them as kit parts."""
import bpy, os, math, json, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def tree(v,f): return BVHTree.FromPolygons([tuple(p) for p in v],[tuple(int(i) for i in q) for q in f])
def thin(v,f,w,tris):
    """w: 0 keeps every point, 1 lets go of them first."""
    me=bpy.data.meshes.new('a'); me.from_pydata([tuple(p) for p in v],[],[tuple(int(i) for i in t) for t in f]); me.update(); o=bpy.data.objects.new('a',me); bpy.context.collection.objects.link(o); g=o.vertex_groups.new(name='w')
    for i,x in enumerate(w): g.add([i],float(x),'REPLACE')
    d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/len(f)); d.vertex_group='w'; d.vertex_group_factor=2.0; dg=bpy.context.evaluated_depsgraph_get(); dg.update(); m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); V=np.array([p.co[:] for p in m.vertices]); F=np.array([t.vertices[:] for t in m.loop_triangles]); bpy.data.objects.remove(o); return V,F
def soft(lv,v,f,reach):
    """Normals of the thick sculpt, read at the points of the thin one."""
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); vn=np.zeros_like(v); [np.add.at(vn,f[:,k],fn) for k in range(3)]; vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12; t=tree(v,f); o=[]
    for p in lv:
        c,n,i,d=t.find_nearest(Vector(p)); q=f[i]; w=1/(np.linalg.norm(v[q]-np.array(c),axis=1)+1e-5); m=(vn[q]*w[:,None]).sum(0); o.append(m/(np.linalg.norm(m)+1e-12))
    return np.array(o)
def shade(lv,nn,v,f,reach,rays=56):
    t=tree(v,f); D=[]
    for i in range(rays): y=(i+.5)/rays; a=i*2.39996; q=math.sqrt(1-y*y); D.append(Vector((math.cos(a)*q,math.sin(a)*q,y)))
    o=[]
    for p,n in zip(lv,nn):
        n=Vector(n); m=n.to_track_quat('Z','Y').to_matrix(); s=Vector(p)+n*.0035; h=0
        for d in D:
            r=t.ray_cast(s,m@d,reach)
            if r[0] is not None: h+=1-(r[3]/reach)*.7
        o.append(max(.3,1-h/rays*1.05))
    return np.array(o)
def pack(name,parts):
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(d,exist_ok=True); buf=bytearray(); ix={}
    for p in parts:
        V=p['v']; sc=np.abs(V).max()/32000; off=len(buf)
        for c,n,m,a in zip(np.round(V/sc).astype(int),np.clip(np.round(p['nn']*127),-127,127).astype(int),p['mat'],p['ao']): buf+=struct.pack('<hhhbbbBBB',*[int(x) for x in c],*[int(x) for x in n],int(m),int(min(1,a)*255),0)
        for i in p['f'].reshape(-1): buf+=struct.pack('<H',int(i))
        while len(buf)%4: buf+=b'\0'
        ix[p['n']]=[off,len(V),int(p['f'].size),float(f'{sc:.8g}')]
    open(f'{d}/{name}.bin','wb').write(buf); json.dump(ix,open(f'{d}/{name}.json','w')); print(name,len(parts),'parts',sum(len(p['f']) for p in parts),'tris',len(buf)//1024,'kb')
