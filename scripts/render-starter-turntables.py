import bpy, math, os, sys
from pathlib import Path
OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve();OUT.mkdir(parents=True,exist_ok=True)
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
pieces=[]
def mat(name,h,rough=.63,metal=0):
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 c=[x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c]
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
ivory=mat('Porcelain','EDEAE2',.49); soft=mat('Fabric','CFCFC7',.78); inset=mat('Stone','969892',.83); hard=mat('Sole','5D6366',.62); black=mat('Graphite','252B31',.45)
pack=mat('Webbing','7F8682',.86); collar=mat('Fog','B7BDB6',.77)
shell=mat('Ceramic alloy','DCE1E2',.36,.17); steel=mat('Joints','50595F',.50,.38)
panel=mat('Smoked glass','17212A',.25,.19); blue=mat('Muted ice','83C5D7',.47,.18); light=mat('Frost','DAF5F7',.43); ring=mat('Seam','A9B7BC',.45,.25)
groups={}
role=''
ox=0
def add(o,name,m):
 o.name=role+' · '+name;o.location.x+=ox
 if m:o.data.materials.append(m)
 groups.setdefault(role,[]).append(o)
 return o
def box(name,p,sz,m,bevel=.045,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p)
 o=bpy.context.object;o.dimensions=sz
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new('Form edge','BEVEL');b.width=bevel;b.segments=4
  n=o.modifiers.new('Normals','WEIGHTED_NORMAL')
 o.rotation_euler.y=rot
 return add(o,name,m)
def ell(name,p,sz,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=p);o=bpy.context.object
 o.scale=[d*.5 for d in sz]
 for f in o.data.polygons:f.use_smooth=True
 return add(o,name,m)
def bar(name,endA,endB,width,depth,m,bevel=.032):
 a,b=Vector(endA),Vector(endB); p=(a+b)*.5
 o=box(name,p,(width,depth,(b-a).length+width*.38),m,bevel)
 o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o

role='Scout';ox=-3.4
box('hood',(0,.022,1.76),(1.05,.87,.91),ivory,.235)
box('hood detail',(0,.28,1.72),(.88,.38,.83),soft,.155)
box('face plate',(0,-.394,1.742),(.74,.18,.57),ivory,.087)
for x in (-.123,.123):
 ell('eye',(x,-.491,1.771),(.058,.040,.077),black)
box('collar',(0,-.027,1.325),(.55,.51,.21),soft,.072)
box('jacket',(0,.007,.983),(.81,.57,.734),ivory,.115)
box('ribbed hem',(0,.006,.635),(.71,.50,.16),collar,.047)
box('crossbody pack',(.337,-.287,.81),(.43,.196,.302),soft,.061,rot=-.13)
box('pack flap',(.339,-.399,.864),(.41,.055,.112),inset,.028,rot=-.13)
bar('diagonal strap',(-.266,-.285,1.299),(.31,-.31,.847),.083,.044,pack,.021)
bar('strap over shoulder',(-.266,-.285,1.299),(-.243,.271,1.28),.085,.057,pack,.017)
bar('rear diagonal strap',(-.243,.280,1.28),(.31,.297,.82),.083,.046,pack,.020)
bar('bag side return',(.31,.297,.82),(.513,-.265,.81),.079,.048,pack,.018)
box('strap buckle',(.016,-.348,1.08),(.123,.030,.093),hard,.014,rot=-.85)
for sign in (-1,1):
 bar('padded sleeve',(sign*.367,.02,1.184),(sign*.500,-.027,.75),.215,.25,ivory,.078)
 box('sleeve cuff',(sign*.50,-.029,.713),(.172,.191,.098),collar,.028)
 ell('mitt',(sign*.504,-.042,.617),(.164,.175,.225),ivory)
 box('straight leg',(sign*.208,.021,.438),(.294,.31,.44),soft,.071)
 box('walker sole',(sign*.218,-.070,.065),(.356,.529,.13),hard,.035)
 box('walker toe',(sign*.218,-.105,.161),(.342,.50,.215),ivory,.052)
 box('toe seam',(sign*.218,-.237,.22),(.254,.078,.044),collar,.012)

role='Voxel';ox=0
colors={k:mat(k,h) for k,h in {
 'skin':'C28B64','skinLit':'D39B73','skinSh':'A26B4C','hair':'382821','curl':'51382B',
 'eyes':'342722','glint':'F2EBDA','mouth':'914F43','jacket':'576D65','lapel':'779188','cuff':'425450',
 'shirt':'DED5B9','trouser':'353C49','boot':'D6C4A4','solePix':'766B60','accent':'B87550','voxPack':'475961'
}.items()}
vox={};g=.072
def put(x,y,z,material):vox[x,y,z]=material
def rect(xs,ys,zs,m):
 for x in range(*xs):
  for y in range(*ys):
   for z in range(*zs):put(x,y,z,m)
def blob(center,r,m):
 for x in range(-10,11):
  for y in range(-9,11):
   for z in range(33):
    if sum(((q-a)/b)**2 for q,a,b in zip((x+.5,y+.5,z+.5),center,r))<=1:put(x,y,z,m)
blob((0,0,24),(6.2,5.25,6.1),'skin')
for x,y,z in list(vox):
 if z>=26 or (y>=1 and z>=23) or (abs(x)>=5 and z>=24):put(x,y,z,'hair')
for (x,y,z,dx,dz) in [(-5,-2,27,3,2),(-3,-4,28,3,3),(-1,-3,29,4,2),(2,-2,29,3,2),(4,0,28,2,2),(-3,0,29,4,2),(1,1,29,4,2),(3,3,28,3,2)]:
 rect((x,x+dx),(y,y+2),(z,z+dz),'curl' if x%2 else 'hair')
for x in [-7,6]:
 rect((x,x+1),(-1,2),(22,25),'skinSh')
 rect((x,x+1),(-2,-1),(23,25),'skinLit')
for x in [-3,2]:
 rect((x,x+1),(-6,-5),(23,25),'eyes')
 box('small eye highlight',((x+.37)*g,-6*g-.004,24.65*g),(.023,.014,.024),colors['glint'],.002)
 rect((x,x+2),(-5,-4),(25,26),'hair')
rect((-1,1),(-6,-5),(22,23),'skinLit')
rect((-1,1),(-6,-5),(21,22),'mouth')
rect((-2,2),(-2,2),(17,20),'skinSh')
rect((-5,5),(-3,3),(10,18),'jacket')
rect((-4,4),(-4,-3),(11,18),'jacket')
rect((-2,2),(-4,-3),(11,17),'shirt')
rect((-5,-3),(-4,-3),(14,17),'lapel')
rect((3,5),(-4,-3),(14,17),'lapel')
rect((-3,3),(3,6),(11,17),'voxPack')
rect((-2,2),(6,7),(12,15),'cuff')
rect((-3,3),(5,6),(16,17),'lapel')
rect((-2,2),(6,7),(14,15),'lapel')
rect((-1,0),(7,8),(14,15),'accent')
for x in (-4,3):
 rect((x,x+1),(2,4),(15,17),'lapel')
rect((-6,-4),(-4,-3),(11,13),'accent')
for sign in (-1,1):
 lo,hi=(-8,-5) if sign<0 else (5,8)
 rect((lo,hi),(-2,2),(11,17),'jacket');rect((lo,hi),(-2,2),(10,11),'cuff')
 rect((lo,hi),(-2,1),(8,10),'skin')
 lo,hi=(-5,-1) if sign<0 else (1,5)
 rect((lo,hi),(-2,3),(3,10),'trouser')
 rect((lo,hi),(-4,3),(1,4),'boot')
 rect((lo,hi),(-5,3),(0,1),'solePix')
# Surface cells are actual block geometry, not a raster texture.
verts=[]; faces=[]; inds=[];lookup={};keys=list(colors)
for pos,material in sorted(vox.items()):
 for a in range(3):
  b,c=(a+1)%3,(a+2)%3
  for sign in (-1,1):
   n=list(pos);n[a]+=sign
   if tuple(n) in vox:continue
   corners=((0,0),(1,0),(1,1),(0,1)) if sign>0 else ((0,0),(0,1),(1,1),(1,0))
   face=[]
   for u,v in corners:
    p=list(pos);p[a]+=int(sign>0);p[b]+=u;p[c]+=v;p=tuple(p)
    if p not in lookup:lookup[p]=len(verts);verts.append(tuple(i*g for i in p))
    face.append(lookup[p])
   faces.append(face);inds.append(keys.index(material))
mesh=bpy.data.meshes.new('Joined exposed voxel surfaces');mesh.from_pydata(verts,[],faces)
o=bpy.data.objects.new('Voxel · sample character',mesh);s.collection.objects.link(o);add(o,'sample character',None)
for k in keys:mesh.materials.append(colors[k])
for p,i in zip(mesh.polygons,inds):p.material_index=i
bevel=o.modifiers.new('Corner chamfer','BEVEL');bevel.width=.003;bevel.segments=1

role='Relay';ox=3.4
box('visor shell',(0,.012,1.785),(1.18,.77,.50),shell,.128)
box('glass visor',(0,-.371,1.788),(.898,.136,.329),panel,.078)
box('optical stripe',(.014,-.443,1.793),(.51,.019,.040),blue,.013)
for x in (-.405,.405):
 box('visor corner',(x,-.424,1.788),(.051,.026,.095),ring,.01)
for x in (-.602,.602):
 box('hinge',(x,.015,1.79),(.127,.34,.285),steel,.056)
 box('hinge plate',(x*1.075,.018,1.79),(.059,.259,.194),shell,.036)
box('top ridge',(-.24,.152,2.068),(.21,.293,.105),shell,.039)
box('top marker',(-.24,.080,2.126),(.122,.118,.025),blue,.009)
box('neck swivel',(0,.04,1.463),(.31,.32,.23),steel,.079)
box('narrow chest',(0,.029,1.115),(.59,.52,.57),shell,.082)
box('chest terminal',(0,-.250,1.133),(.307,.066,.210),panel,.030)
box('status',(0,-.289,1.17),(.095,.017,.032),blue,.011)
box('waist hinge',(0,.02,.776),(.47,.39,.185),steel,.056)
box('waist case',(0,.02,.652),(.56,.464,.144),ring,.038)
box('rear service panel',(0,.379,1.767),(.58,.057,.237),ring,.043)
box('service recess',(0,.410,1.762),(.41,.027,.107),steel,.017)
box('back power pack',(0,.357,1.092),(.455,.268,.46),ring,.054)
for j in range(3):
 box('vent',(0,.500,1.00+j*.10),(.195,.02,.037),steel,.009)
for sign in (-1,1):
 x=sign*.41
 ell('shoulder swivel',(x,.016,1.273),(.253,.252,.25),steel)
 bar('forearm shell',(x,.026,1.25),(sign*.51,-.02,.88),.226,.24,shell,.056)
 box('palm',(sign*.51,-.026,.78),(.177,.203,.16),steel,.044)
 x=sign*.185
 box('shin post',(x,.016,.445),(.169,.207,.365),steel,.031)
 box('ankle case',(x,-.009,.377),(.202,.261,.175),ring,.042)
 box('wide sole',(sign*.21,-.065,.062),(.362,.517,.124),black,.039)
 box('wide boot',(sign*.21,-.104,.176),(.356,.499,.25),shell,.050)
 box('toe bumper',(sign*.21,-.343,.147),(.276,.055,.124),ring,.021)

s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=22;s.cycles.use_denoising=False
s.world=bpy.data.worlds.new('Studio neutrality');s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.10,.112,.138,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
s.view_settings.view_transform='AgX'
s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
def area(name,pos,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=pos
 return o,Vector(pos)
lights=[area('Softbox',(-3,-4,5),460,4.0,(1,.94,.87)),area('Fill',(3,-4,3),190,3.5,(.86,.93,1)),area('Edge',(1.5,3,4),450,2.6,(.86,.92,1))]
camera=bpy.data.objects.new('Studio camera',bpy.data.cameras.new('Studio camera'));s.collection.objects.link(camera);s.camera=camera;camera.data.type='ORTHO'
positions={'Scout':-3.4,'Voxel':0,'Relay':3.4}
def render(role,yaw,name):
 for k,objs in groups.items():
  for o in objs:o.hide_render=k!=role
 x=positions[role];at=Vector((x,0,1.085));a=math.radians(yaw)
 camera.location=at+Vector((math.sin(a)*5,-math.cos(a)*5,0.0))
 camera.rotation_euler=(at-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=2.66
 for l,p in lights:
  l.location=p+Vector((x,0,0));l.rotation_euler=(at-l.location).to_track_quat('-Z','Y').to_euler()
 s.render.resolution_x=216;s.render.resolution_y=240;s.render.resolution_percentage=100
 s.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
for role in positions:
 for i in range(12):render(role,i*30,f'{role.lower()}-{i:02}')
for objects in groups.values():
 for o in objects:
  o.hide_render=False
  assert o.type=='MESH'
at=Vector((0,0,1.13))
camera.location=(0,-13,2.6);camera.rotation_euler=(at-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=9.25
for l,p in lights:
 l.location=p*1.7;l.rotation_euler=(at-l.location).to_track_quat('-Z','Y').to_euler();l.data.energy*=2.6
s.render.resolution_x=1500;s.render.resolution_y=600;s.render.filepath='//Orbfolk-starter-lineup.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Orbfolk-starters-360.blend'),compress=True)
