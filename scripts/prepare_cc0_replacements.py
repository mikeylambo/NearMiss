"""Prepare and publish the exact visually reviewed CC0 replacement maps."""
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageChops, ImageStat
import hashlib, json, shutil, sys, re
root=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
report=json.loads((root/'report.json').read_text())
byasset={r['asset']:r for r in report}
def verify(asset,slot):
    folder=root/slot/asset
    for name,expected in byasset[asset]['sha256'].items():
        assert hashlib.sha256((folder/(name+'.jpg')).read_bytes()).hexdigest()==expected
    return folder
c=verify('Leather036C','cushion');g=verify('Facade006','glass');m=verify('Fence007B','mesh')
assert hashlib.sha256((g/'source-albedo.jpg').read_bytes()).hexdigest()=='6fff9736da14cb2dc7a4497b9fb15af589292e0726af5189a07832e14d1f8bd6'
for slot in ('cushion','glass','mesh'):(out/slot).mkdir(exist_ok=True)
for k in ('albedo','normal','roughness'):shutil.copyfile(c/(k+'.jpg'),out/'cushion'/(k+'.jpg'))
shutil.copyfile(m/'opacity.jpg',out/'mesh'/'opacity.jpg')
# One source pane: same piecewise coordinate remapping for every PBR channel.
def remap(im):
    sx=[0,4,69,73];sy=[0,15,113,128];d=[0,10,1014,1024];mesh=[]
    for j in range(3):
        for i in range(3):mesh.append(((d[i],d[j],d[i+1],d[j+1]),(sx[i],sy[j],sx[i],sy[j+1],sx[i+1],sy[j+1],sx[i+1],sy[j])))
    return im.transform((1024,1024),Image.Transform.MESH,mesh,Image.Resampling.BILINEAR)
def wrap_edges(im,band=8):
    im=im.copy();w,h=im.size
    for i in range(band):
        a=im.crop((i,0,i+1,h));b=im.crop((w-1-i,0,w-i,h));mean=Image.blend(a,b,.5);weight=1-i/band
        im.paste(Image.blend(a,mean,weight),(i,0));im.paste(Image.blend(b,mean,weight),(w-1-i,0))
    for i in range(band):
        a=im.crop((0,i,w,i+1));b=im.crop((0,h-1-i,w,h-i));mean=Image.blend(a,b,.5);weight=1-i/band
        im.paste(Image.blend(a,mean,weight),(0,i));im.paste(Image.blend(b,mean,weight),(0,h-1-i))
    return im
for k in ('albedo','normal','roughness'):
    src=Image.open(g/('source-albedo.jpg' if k=='albedo' else k+'.jpg'))
    if k=='albedo':
        src=ImageOps.grayscale(src).point([max(0,min(255,round(182+(v-90)*.16))) for v in range(256)]).convert('RGB')
    im=wrap_edges(remap(src.convert('RGB') if k!='roughness' else src.convert('L')))
    im.save(out/'glass'/(k+'.jpg'),quality=96,subsampling=0)
expected={
'cushion/albedo.jpg':'f5a4a5c1ea7394fda458791acef4726b21f66010c3fdb80e806541ba1188c3af',
'cushion/normal.jpg':'47b0ca6e744360f3fef99269bb542289edb79ca7030cc8bb43134396f00b7f18',
'cushion/roughness.jpg':'086dff44959b63c27459659388d7abc6b4a4fab8e1419d04f892091d5c7248a8',
'glass/albedo.jpg':'c58441840e38b634adefdce066a2cb827086a3847da857c6975c79dae46c1050',
'glass/normal.jpg':'d865795223b5ea2a16b6226a95ad512fe359479ef99718682b2d86ab85f25136',
'glass/roughness.jpg':'de24ad8caa329c1905ffd37ff0f623ca43a5d9e2e4c6b4e3066339eb3011de2f',
'mesh/opacity.jpg':'ef6d6902b6839dd439e622b21378d5f47e3635d647d988b92bdb3a52370153ef'}
qa=out/'qa';qa.mkdir(exist_ok=True);metrics={}
for slot in ('cushion','glass','mesh'):
    metrics[slot]={}
    for p in sorted((out/slot).glob('*.jpg')):
        im=Image.open(p);im.load();assert im.size==(1024,1024) and im.format=='JPEG'
        im=im.convert('RGB');w,h=im.size
        tile=Image.new('RGB',(2*w,2*h))
        for y in range(2):
            for x in range(2):tile.paste(im,(x*w,y*h))
        tile.thumbnail((768,768));tile.save(qa/(slot+'-'+p.stem+'-2x2.jpg'),quality=94)
        def diff(a,b):return round(sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3,3)
        sha=hashlib.sha256(p.read_bytes()).hexdigest()
        assert sha==expected[slot+'/'+p.name], (p,sha)
        metrics[slot][p.stem]={'sha256':sha,'mean_rgb':ImageStat.Stat(im).mean,'wrap_edge_delta':[diff(im.crop((0,0,1,h)),im.crop((w-1,0,w,h))),diff(im.crop((0,0,w,1)),im.crop((0,h-1,w,h)))]}
(qa/'reviewed-map-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
sheet=Image.new('RGB',(1080,1140),'#19232c');d=ImageDraw.Draw(sheet)
for i,slot in enumerate(('cushion','glass','mesh')):
    for j,k in enumerate(('albedo','normal','roughness') if slot!='mesh' else ('opacity',)):
        im=Image.open(qa/(slot+'-'+k+'-2x2.jpg'));im.thumbnail((350,350));x=j*360+5;y=i*380+25;d.text((x,y-18),slot+' / '+k+' / 2x2',fill='white');sheet.paste(im,(x,y))
sheet.save(qa/'replacement-contact-sheet.jpg',quality=94)
# The verified derivatives are now safe to install. Preserve every unrelated runtime texture.
tex=Path('public/textures');docs=Path('docs/texture-qa');docs.mkdir(parents=True,exist_ok=True)
for name in expected:shutil.copyfile(out/name,tex/name)
manifest_path=tex/'manifest.json';manifest=json.loads(manifest_path.read_text())
assert len(manifest)==13 and manifest['glass']['dir']=='/textures/glass' and manifest['cushion']['dir']=='/textures/cushion'
manifest['mesh']['opacity']='/textures/mesh/opacity.jpg'
manifest_path.write_text(json.dumps(manifest,indent=2)+'\n')
credits=tex/'CREDITS.md';s=credits.read_text()
s=s.replace('Leather035A','Leather036C').replace('Facade001','Facade006')
s=s.replace('Grille opacity may be baked into color for an opaque surface.','Glass is a single-pane, resampled CC0 derivative; its three channels have coordinated remapping and wrap-edge blending. The grille retains its baked albedo and also includes the original separate opacity map.')
s=s.replace('Fence007B | https://ambientcg.com/view?id=Fence007B | CC0-1.0','Fence007B | https://ambientcg.com/view?id=Fence007B | CC0-1.0 (includes original Opacity JPG)')
credits.write_text(s)
for p in qa.iterdir():shutil.copyfile(p,docs/p.name)
for slot in ('cushion','glass','brass','mesh'):shutil.copyfile(root/(slot+'-comparison.jpg'),docs/('replacement-'+slot+'-comparison.jpg'))
shutil.copyfile(root/'report.json',docs/'replacement-candidate-report.json')
source_report=docs/'source-report.json';old=json.loads(source_report.read_text())
for i,r in enumerate(old):
    slot=r.get('slot')
    if slot=='cushion':
        old[i]={**byasset['Leather036C'],'visual_review':'2x2 inspected; broad rounded quilting; no visible wrap discontinuity at preview scale','installed_map_metrics':metrics[slot]}
    elif slot=='glass':
        old[i]={**byasset['Facade006'],'visual_review':'2x2 inspected; selected one pane, reduced frame width and contrast','derivative':{'source_crop_px':[0,0,73,128],'output':[1024,1024],'mullion_edge_width_px':10,'wrap_blend_px':8,'note':'Resampled from a native 1K source; not original 1K detail.'},'installed_map_metrics':metrics[slot]}
    elif slot=='mesh':
        r['opacity_map']={'source':'Fence007B','path':'/textures/mesh/opacity.jpg','metrics':metrics['mesh']['opacity'],'note':'Existing three maps unchanged.'}
source_report.write_text(json.dumps(old,indent=2)+'\n')
# Update the full 13-slot albedo contact sheet to match the repository after replacement.
sheet=Image.new('RGB',(4*340,((len(manifest)+3)//4)*355),'#15212c');d=ImageDraw.Draw(sheet)
for i,slot in enumerate(manifest):
    im=Image.open(tex/slot/'albedo.jpg').convert('RGB');w,h=im.size;tile=Image.new('RGB',(2*w,2*h))
    for y in range(2):
        for x in range(2):tile.paste(im,(x*w,y*h))
    tile.thumbnail((320,320));x=i%4*340+10;y=i//4*355+10;d.text((x,y),slot,fill='white');sheet.paste(tile,(x,y+25))
sheet.save(docs/'contact-sheet.jpg',quality=92)
rd=docs/'README.md';s=rd.read_text().replace('13 sets / 39 maps.','13 sets / 40 maps (39 PBR maps + 1 separate opacity).').replace('Mesh uses source opacity baked into albedo, not real cutouts.','Mesh includes original source opacity as a separate file; its older baked albedo is retained for backward compatibility.').replace('Glass:','Glass:').replace('- glass: Framed facade surrogate, not optically accurate frosted glass.','- glass: Facade006 single-pane derivative with narrow mullions, subtle neutral contrast and low roughness; intended 0.9 x 1.6 m panel scale.').replace('- cushion: Diagonal stitched pattern; no buttons visible.','- cushion: Leather036C soft rounded diamond quilting; recommended ~60–80 cm repeat width (adjust to 8–20 cm cells).').replace('- mesh: Regular grille with opacity baked into albedo; not actual holes.','- mesh: Fence007B retains existing maps and now includes original opacity.jpg for actual cutouts when wired into the renderer.')
s+="""
## Replacement review
Candidate run https://github.com/mikeylambo/NearMiss/actions/runs/46547425137, artifact 15439635297. Inspected 12 downloaded candidates, 2×2 albedo/normal/roughness views and directional-normal previews before publishing. All selected source pages declare CC0; no third-party assets.

Cushion: Leather036A rejected for dense stitching; Leather036C selected for broad pillowed diamonds; Leather036D rejected as plain grain. Leather036C albedo neutralized, normal and roughness unchanged. Glass: Facade005 rejected as mosaic; Facade006 selected only after extracting one 73×128-pixel panel and remapping to 1K, reducing mullions to ~2% of the tile and blending wrap edges. This is explicitly a resampled source derivative; real glass reflections still require material/lighting setup. Brass: Metal008 scratched and Metal058B oxidized, both rejected; Metal010 unchanged. Mesh: SheetMetal001 rejected due to wear and noticeable normal/roughness wrap discontinuity; Fence007B native opacity selected, existing maps unchanged.

New/replaced maps verified 1024×1024 JPEG, GL normals, roughness. All seven exact map SHA-256 values are asserted by scripts/prepare_cc0_replacements.py before installation. 2×2 preview showed no visible unintended seams; JPEG/roughness numeric edge differences remain nonzero and are recorded (not proof of mathematical equality). Source and modified albedos are shown in the comparison sheets. Runtime art/UV scale, transparency and reflections remain unverified. Use manifest.mesh.opacity as an optional alpha-map URL; the loader must explicitly consume it to enable cutouts.
"""
rd.write_text(s)
assert len(list(tex.glob('*/*.jpg')))==40
print('Verified all seven inspected file hashes; 13 slots, 40 JPG maps')
