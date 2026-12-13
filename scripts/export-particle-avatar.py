"""blender -b Particle-carved-hair.blend -t 3 --python scripts/export-particle-avatar.py -- src/assets/founder/particle.pvox"""
import collections
import gzip
import struct
import sys
from pathlib import Path

import bpy

PARTS = dict.fromkeys(("head", "jacket", "pack", "strap", "neck", "pelvis"), 0)
PARTS.update({"sleeve.left":1,"hand.left":1,"sleeve.right":2,"hand.right":2,
              "leg.left":3,"leg.right":4,"shoe.left":5,"shoe.right":6})
groups=[[] for _ in range(7)]
palette=[]
for name, part in PARTS.items():
    ob=bpy.data.objects[name]
    planes=collections.defaultdict(set)
    for p in ob.data.polygons:
        a=max(range(3),key=lambda i:abs(p.normal[i]))
        b,c=(a+1)%3,(a+2)%3
        normal=a*2+int(p.normal[a]>0)
        col=tuple(round(k*255) for k in ob.data.materials[p.material_index].diffuse_color[:3])
        if col not in palette: palette.append(col)
        v=[tuple(round(k/.027) for k in ob.data.vertices[i].co) for i in p.vertices]
        assert len({q[a] for q in v})==1 and len({q[b] for q in v})==2 and len({q[c] for q in v})==2
        u0,u1=min(q[b] for q in v),max(q[b] for q in v)
        v0,v1=min(q[c] for q in v),max(q[c] for q in v)
        plane=planes[normal,palette.index(col),v[0][a]]
        plane.update((u,w) for u in range(u0,u1) for w in range(v0,v1))
    for (direction,color,fixed), cells in sorted(planes.items()):
        a=direction//2;b,c=(a+1)%3,(a+2)%3
        for u,v in sorted(cells,key=lambda q:(q[1],q[0])):
            if (u,v) not in cells:continue
            w,h=1,1
            while (u+w,v) in cells:w+=1
            while all((u+k,v+h) in cells for k in range(w)):h+=1
            cells.difference_update((u+i,v+j) for i in range(w) for j in range(h))
            point=[0,0,0];point[a]=fixed;point[b]=u;point[c]=v
            groups[part].append((*point,w,h,color*6+direction))
raw=bytearray(b'PVX2')
raw.extend(struct.pack('<BBH',len(groups),len(palette),0))
for col in palette:raw.extend(bytes(col))
for faces in groups:
    raw.extend(struct.pack('<I',len(faces)))
    for face in faces:raw.extend(struct.pack('<3b3B',*face))
target=Path(sys.argv[sys.argv.index('--')+1])
target.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
print('PARTICLE MESH',sum(map(len,groups)),'rectangles;',len(raw),'raw bytes;',target.stat().st_size,'compressed bytes')
