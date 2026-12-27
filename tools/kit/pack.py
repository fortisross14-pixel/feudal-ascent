"""Joins the sculpted packs into src/render/kit.gen.ts."""
import json, base64, glob, os, re, zlib
here=os.path.dirname(os.path.abspath(__file__)); src=open(here+'/lib.py').read(); mats=eval(re.search(r"MATS = (\[.*?\])",src).group(1)); buf=bytearray(); ix={}
for f in sorted(glob.glob(here+'/out/*.json')):
    off=len(buf); j=json.load(open(f)); buf+=open(f[:-4]+'bin','rb').read()
    old=('head_','eye_','eyf_','nose_','mouth_','hair_','beard_') if f.endswith('people.json') else () # the first, plain people: replaced by heads.py and hair.py
    for k,v in j.items():
        if not k.startswith(old or '-'): ix[k]=[v[0]+off]+v[1:]
def split(buf,ix):
    # same bytes, regrouped column by column: packs to about half the size
    out=bytearray()
    for o,n,ni,sc in ix.values():
        v=buf[o:o+n*12]
        for k in range(12): out+=v[k::12]
        i=buf[o+n*12:o+n*12+ni*2]; q=[i[j]|i[j+1]<<8 for j in range(0,len(i),2)]; d=[(b-a)&65535 for a,b in zip([0]+q,q)]; out+=bytes(x&255 for x in d); out+=bytes(x>>8 for x in d)
    return bytes(out)
s='// Written by tools/kit from Blender. Do not edit by hand.\nexport const MATS = %s as const;\nexport const INDEX: Record<string, [number, number, number]> = %s;\nexport const DATA = \'%s\';\n'%(json.dumps(mats),json.dumps({k:v[1:] for k,v in ix.items()},separators=(',',':')),base64.b64encode(zlib.compress(split(buf,ix),9)).decode())
open(here+'/../../src/render/kit.gen.ts','w').write(s); print('kit',len(ix),'parts',len(s)//1024,'kb')
