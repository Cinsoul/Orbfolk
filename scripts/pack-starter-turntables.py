"""Pack 12 orthographic render frames per starter as local transparent WebP atlases.

  blender -b -t 6 --python-exit-code 1 --python scripts/render-starter-turntables.py -- /tmp/orbfolk-turns
  python scripts/pack-starter-turntables.py /tmp/orbfolk-turns
"""
import sys
from pathlib import Path

from PIL import Image

source=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[1]/'src/assets/avatar-library'
dest.mkdir(parents=True,exist_ok=True)
w,h=216,240
for name in ('scout','voxel','relay'):
    atlas=Image.new('RGBA',(w*4,h*3))
    poses=set()
    for step in range(12):
        im=Image.open(source/f'{name}-{step:02}.png').convert('RGBA')
        if im.size!=(w,h):
            raise ValueError(f'{name} frame {step} size mismatch')
        bounds=im.getchannel('A').getbbox()
        if not bounds or min(bounds[0],bounds[1],w-bounds[2],h-bounds[3])<3:
            raise ValueError(f'{name} frame {step} is blank or clipped: {bounds}')
        poses.add(im.tobytes())
        atlas.paste(im,(w*(step%4),h*(step//4)))
    if len(poses)!=12:
        raise ValueError(f'{name} repeats views')
    outfile=dest/f'{name}.webp'
    atlas.save(outfile,quality=73,alpha_quality=88,method=6)
    print(f'{name}: 12 distinct views, {outfile.stat().st_size:,} bytes')
