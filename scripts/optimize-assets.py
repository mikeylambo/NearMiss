#!/usr/bin/env python3
"""Shrink shipped art without changing what it looks like.

  python3 scripts/optimize-assets.py athletes   # art/characters/rigged/*-rigged.glb -> public/athletes/*.glb (WebP textures)
  python3 scripts/optimize-assets.py textures   # public/textures/*/*.jpg -> .webp (albedo 2048, normal/roughness/opacity 1024)

Athletes keep every mesh, bone and animation byte-for-byte; only the three embedded 2048 JPEGs are re-encoded as WebP
(EXT_texture_webp, which three's GLTFLoader reads natively). Needs Pillow with WebP.
"""
import io, json, struct, sys, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent

def webp(im, q, size=None):
    if size and im.width > size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()

def athlete(src, dst):
    b = src.read_bytes(); jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20+jl]); base = 20 + jl + 8; blob = b[base:base+struct.unpack('<I', b[20+jl:24+jl])[0]]
    images = {i['bufferView'] for i in j['images']}
    # Material order in the atlas: baseColor (albedo) keeps full resolution and quality; normal and ORM are data textures.
    mat = j['materials'][0]; tex = j['textures']
    role = {}
    pbr = mat.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr: role[tex[pbr['baseColorTexture']['index']]['source']] = ('albedo', 84)
    if 'normalTexture' in mat: role[tex[mat['normalTexture']['index']]['source']] = ('normal', 88)
    if 'metallicRoughnessTexture' in pbr: role[tex[pbr['metallicRoughnessTexture']['index']]['source']] = ('orm', 82)
    new = {}
    for idx, im in enumerate(j['images']):
        v = j['bufferViews'][im['bufferView']]; raw = blob[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']]
        kind, q = role.get(idx, ('other', 82))
        new[im['bufferView']] = webp(Image.open(io.BytesIO(raw)).convert('RGB'), q)
    out = bytearray(); views = []
    for i, v in enumerate(j['bufferViews']):
        data = new.get(i, blob[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']])
        while len(out) % 4: out.append(0)
        nv = dict(v); nv['byteOffset'] = len(out); nv['byteLength'] = len(data); views.append(nv); out += data
    while len(out) % 4: out.append(0)
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    for im in j['images']: im['mimeType'] = 'image/webp'
    # Pure WebP, no JPEG fallback: every browser that runs this game decodes it.
    for t in j['textures']:
        t.setdefault('extensions', {})['EXT_texture_webp'] = {'source': t.pop('source')}
    for k in ('extensionsUsed', 'extensionsRequired'):
        j[k] = sorted(set(j.get(k, [])) | {'EXT_texture_webp'})
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    glb = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)
    dst.write_bytes(glb); print(f'{dst.name}: {len(b)/1e6:.2f} MB -> {len(glb)/1e6:.2f} MB')

def textures():
    tot0 = tot1 = 0
    for p in sorted((ROOT/'public/textures').glob('*/*.jpg')):
        im = Image.open(p).convert('RGB'); name = p.stem
        size = 2048 if name == 'albedo' else 1024
        q = 82 if name == 'albedo' else 88 if name == 'normal' else 80
        data = webp(im.convert('L') if name in ('opacity',) else im, q, size)
        tot0 += p.stat().st_size; tot1 += len(data)
        p.with_suffix('.webp').write_bytes(data); p.unlink()
    print(f'textures: {tot0/1e6:.1f} MB -> {tot1/1e6:.1f} MB')

if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else ''
    if what == 'athletes':
        for s in sorted((ROOT/'art/characters/rigged').glob('*-rigged.glb')):
            athlete(s, ROOT/'public/athletes'/s.name.replace('-rigged', ''))
    elif what == 'textures': textures()
    else: sys.exit(__doc__)
