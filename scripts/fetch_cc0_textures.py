#!/usr/bin/env python3
"""Fetch official CC0 1K JPG maps; build candidate pack and 2x2 QA sheet.
Run: python3 -m pip install Pillow; python3 scripts/fetch_cc0_textures.py --out .
No game files outside the output texture directory and QA folder are modified.
"""
import argparse, io, json, re, zipfile
from pathlib import Path
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps, ImageStat, ImageDraw
ASSETS = {
    "rubber": ("ambientCG", "Rubber004"),
    "alloy": ("ambientCG", "Metal009"),
    "concrete": ("ambientCG", "Concrete014"),
    "corrugated": ("Poly Haven", "corrugated_iron"),
    "plate": ("ambientCG", "DiamondPlate001"),
    "paver": ("ambientCG", "PavingStones038"),
    "glass": ("ambientCG", "Facade001"),
    "asphalt": ("ambientCG", "Asphalt014"),
    "mat": ("ambientCG", "Fabric019"),
    "cushion": ("ambientCG", "Leather035A"),
    "marble": ("ambientCG", "Marble012"),
    "brass": ("ambientCG", "Metal010"),
    "mesh": ("ambientCG", "Fence007B"),
}
def get(url):
    req = Request(url, headers={"User-Agent":"NearMiss-CC0-TextureImporter/1.0"})
    with urlopen(req, timeout=45) as r:
        return r.read()
def page(provider, asset):
    return ("https://ambientcg.com/view?id=" if provider == "ambientCG" else "https://polyhaven.com/a/") + asset
def ambient(asset):
    url = f"https://ambientcg.com/get?file={asset}_1K-JPG.zip"
    with zipfile.ZipFile(io.BytesIO(get(url))) as z:
        def find(label):
            matches = [n for n in z.namelist() if re.search(r"_"+label+r"\.jpe?g$", n, re.I)]
            return z.read(matches[0]) if matches else None
        color, normal, rough = find("Color"), find("NormalGL"), find("Roughness")
        flipped = False
        if normal is None:
            dx = find("NormalDX")
            if dx:
                im = Image.open(io.BytesIO(dx)).convert("RGB")
                r,g,b = im.split()
                buf=io.BytesIO(); Image.merge("RGB",(r,ImageOps.invert(g),b)).save(buf,"JPEG",quality=96,subsampling=0)
                normal=buf.getvalue(); flipped=True
        opacity=find("Opacity")
        mask_applied=False
        if asset=="Fence007B" and opacity and color:
            im=Image.open(io.BytesIO(color)).convert("RGB")
            mask=Image.open(io.BytesIO(opacity)).convert("L")
            im=Image.composite(im,Image.new("RGB",im.size,(30,30,30)),mask)
            buf=io.BytesIO();im.save(buf,"JPEG",quality=95,subsampling=0);color=buf.getvalue();mask_applied=True
        return dict(albedo=color,normal=normal,roughness=rough), {"archive":url,"normal_dx_converted":flipped,"opacity_baked_for_opaque_grille":mask_applied}
def poly(asset):
    data=json.loads(get("https://api.polyhaven.com/files/"+asset))
    urls={}; maps={}
    for label,key in [("albedo","diff"),("normal","nor_gl"),("roughness","rough")]:
        aliases={"diff":["diff","diffuse","color","albedo"],"nor_gl":["nor_gl","normal_gl","normalgl"],"rough":["rough","roughness"]}
        v=next((value.get("1k",{}).get("jpg") for k,value in data.items() if k.lower() in aliases[key] and isinstance(value,dict) and value.get("1k",{}).get("jpg")),None)
        if not v:
            normal=data.get("nor_gl",{}).get("1k",{}).get("jpg",{})
            url=normal.get("url","").replace("_nor_gl_1k.jpg","_"+key+"_1k.jpg")
            if url and url!=normal.get("url"): v={"url":url}
        urls[label]=v["url"] if v else None
        maps[label]=get(v["url"]) if v else None
    return maps,urls
def fetch(entry):
    slot,(provider,asset)=entry
    result={"slot":slot,"provider":provider,"asset":asset,"page":page(provider,asset),"license":"CC0-1.0"}
    try:
        maps,links=(ambient(asset) if provider=="ambientCG" else poly(asset))
        result["downloads"]=links
        missing=[k for k,v in maps.items() if not v]
        if missing: raise ValueError("Missing maps: "+", ".join(missing))
        ims={k:Image.open(io.BytesIO(v)) for k,v in maps.items()}
        for k,im in ims.items():
            im.load()
            if im.format!="JPEG" or max(im.size)!=1024: raise ValueError(f"{k}: expected 1K JPEG, got {im.format} {im.size}")
        albedo=ims["albedo"].convert("RGB")
        before=ImageStat.Stat(albedo).mean
        # Neutralize source color so venue tint controls the palette. Retain source detail and maps.
        if slot in ("rubber","glass","cushion","marble","brass","paver","concrete","asphalt","corrugated","alloy","plate","mesh","mat"):
            gray=ImageOps.grayscale(albedo);mean=ImageStat.Stat(gray).mean[0]
            target={"rubber":150,"glass":170,"concrete":155,"asphalt":145,"corrugated":170,"paver":165,"alloy":175,"brass":175,"plate":175,"mesh":160,"mat":210,"cushion":205,"marble":215}[slot]
            # Offset midtones, not contrast; preserve normal and roughness unchanged.
            offset=target-mean
            albedo=gray.point([max(0,min(255,round(x+offset))) for x in range(256)]).convert("RGB")
            buf=io.BytesIO();albedo.save(buf,"JPEG",quality=95,subsampling=0);maps["albedo"]=buf.getvalue()
            result["albedo_adjustment"]={"source_mean_rgb":before,"grayscale":True,"offset":offset}
        means=ImageStat.Stat(albedo).mean
        result.update({"maps":{k:list(im.size) for k,im in ims.items()},"mean_rgb":[round(x,1) for x in means],"visual_review":"pending"})
        if max(means)-min(means)>25 or sum(means)/3<75: result["warning"]="Dark or chromatic albedo: inspect before approving"
        return result,maps,albedo
    except Exception as e:
        result["error"]=str(e)
        return result,None,None
def main():
    ap=argparse.ArgumentParser();ap.add_argument("--out",default=".");args=ap.parse_args()
    out=Path(args.out); root=out/"public/textures"; root.mkdir(parents=True,exist_ok=True)
    qa=out/"texture-qa";qa.mkdir(parents=True,exist_ok=True)
    manifest_path=root/"manifest.json"
    manifest=json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    # Only update successfully acquired slots; keep existing assets untouched on failures.
    credits=["# CC0 texture credits","","Only acquired sets listed below. CC0 1.0; attribution voluntary. Albedo maps are neutralized/lightness-adjusted derivatives; normal and roughness are source maps, except documented DX conversions. Grille opacity may be baked into color for an opaque surface.",""]
    results=[]; thumbnails=[]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for result,maps,im in pool.map(fetch,ASSETS.items()):
            results.append(result);slot=result["slot"]
            if maps is None:
                print(slot,"FAILED",result["error"]);continue
            folder=root/slot;folder.mkdir(exist_ok=True)
            for k,v in maps.items():(folder/(k+".jpg")).write_bytes(v)
            manifest[slot]={"dir":"/textures/"+slot}
            credits.append(f'- {slot} | {result["asset"]} | {result["page"]} | CC0-1.0')
            w,h=im.size; tile=Image.new("RGB",(w*2,h*2))
            for y in range(2):
                for x in range(2):tile.paste(im,(x*w,y*h))
            tile.save(qa/(slot+"-2x2.jpg"),quality=93)
            tile.thumbnail((320,320));thumbnails.append((slot,tile.copy()))
            print(slot,"OK",result["maps"],result.get("warning",""))
    manifest.pop("resin",None);manifest.pop("composite",None)
    manifest_path.write_text(json.dumps(manifest,indent=2)+"\n")
    (root/"CREDITS.md").write_text("\n".join(credits)+"\n")
    (qa/"report.json").write_text(json.dumps(results,indent=2)+"\n")
    if thumbnails:
        sheet=Image.new("RGB",(4*340,((len(thumbnails)+3)//4)*355),"#15212c");d=ImageDraw.Draw(sheet)
        for i,(slot,im) in enumerate(thumbnails):
            x=i%4*340+10;y=i//4*355+10;d.text((x,y),slot,fill="white");sheet.paste(im,(x,y+25))
        sheet.save(qa/"contact-sheet.jpg",quality=92)
    print(f"Acquired {len(thumbnails)}/{len(ASSETS)} sets. Inspect 2x2 QA for seams, logos, hero details and baked light before final approval.")
if __name__=="__main__":main()
