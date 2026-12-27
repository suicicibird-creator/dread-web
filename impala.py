"""Offline converter for the optional, locally supplied Impala mesh."""
import bpy, pathlib, sys, json
root=pathlib.Path(sys.argv[sys.argv.index('--')+1])
dest=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(root/'Exp1.fbx'),use_image_search=False,use_anim=False,use_custom_props=False)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
def xyz(v):return (v.x,v.z,-v.y)
data={}
for o in objs:
 m=o.data
 mat=m.materials[0].name
 name=o.name.split('_LP')[0]
 norm=o.matrix_world.to_3x3().inverted().transposed()
 pos=[xyz(o.matrix_world@v.co) for v in m.vertices]
 uv=m.uv_layers.active.data
 normals=m.corner_normals
 table={};P=[];N=[];U=[];I=[]
 for tri in m.loop_triangles:
  for i in tri.loops:
   p=pos[m.loops[i].vertex_index]
   n=xyz((norm@normals[i].vector).normalized())
   t=tuple(uv[i].uv)
   key=p+n+t
   if key not in table:
    table[key]=len(table)
    P.extend(round(f*1e6) for f in p)
    N.extend(round(f*32767) for f in n)
    U.extend(round(f*65535) for f in t)
   I.append(table[key])
 if name in data: raise ValueError('Duplicate part: '+name)
 data[name]=dict(m=mat,p=P,n=N,u=U,i=I)
 print(name,mat.split('_')[0],len(I)//3,*['%.3f..%.3f'%(min(a)*1000,max(a)*1000) for a in zip(*pos)])
print('Triangles:',sum(len(v['i'])//3 for v in data.values()))
(dest/'local-impala.js').write_text(json.dumps(data,separators=(',',':')))
# Store occlusion, roughness and metallic in one linear ORM texture.
import numpy as np
for mat in sorted(set(o['m'] for o in data.values())):
    size=2048 if mat in ['UpCar_M1','Indoor_M','wheel_M','FrontChromes_M'] else 1024
    def load(channel):
        im=bpy.data.images.load(str(root/(mat+'_'+channel+'.png')),check_existing=False)
        if channel!='Base_Color':im.colorspace_settings.name='Non-Color'
        if im.size[0]!=size:im.scale(size,size)
        return im
    def save(im,key):
        im.filepath_raw=str(dest/('local-'+mat+'-'+key+'.jpg'))
        im.file_format='JPEG'
        im.save(quality=94)
        bpy.data.images.remove(im)
    save(load('Base_Color'),'base')
    save(load('Normal_DirectX'),'normal')
    buf=np.empty(size*size*4,dtype=np.float32)
    orm=np.ones_like(buf)
    for channel,key in enumerate(['Mixed_AO','Roughness','Metallic']):
        im=load(key)
        im.pixels.foreach_get(buf)
        orm[channel::4]=buf[0::4]
        if channel<2:bpy.data.images.remove(im)
    im.pixels.foreach_set(orm)
    im.update()
    save(im,'orm')
    print(mat,size)
