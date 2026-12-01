import io,json,zipfile,re,hashlib
from urllib.request import Request,urlopen
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageOps,ImageStat,ImageDraw,ImageChops
CANDIDATES={"cushion":["Leather036A","Leather036C","Leather036D"],"glass":["Facade002","Facade003","Facade004","Facade005","Facade006"],"brass":["Metal008","Metal058B"],"mesh":["SheetMetal001","Fence007B"]}
root=Path("candidate-review")
root.mkdir(exist_ok=True)
def jpg(im):
    b=io.BytesIO();im.save(b,"JPEG",quality=96,subsampling=0);return b.getvalue()
def get(slot,asset):
    result={"slot":slot,"asset":asset,"page":"https://ambientcg.com/view?id="+asset,"license":"CC0-1.0"}
    try:
        url="https://ambientcg.com/get?file="+asset+"_1K-JPG.zip"
        result["download"]=url
        with urlopen(Request(url,headers={"User-Agent":"NearMissTextureQA/1.0"}),timeout=90) as r: data=r.read()
        z=zipfile.ZipFile(io.BytesIO(data))
        def find(name):
            n=next((n for n in z.namelist() if re.search("_"+name+r"\.jpe?g$",n,re.I)),None)
            return z.read(n) if n else None
        maps={"albedo":find("Color"),"normal":find("NormalGL"),"roughness":find("Roughness")}
        if maps["normal"] is None and find("NormalDX"):
            r,g,b=Image.open(io.BytesIO(find("NormalDX"))).convert("RGB").split()
            maps["normal"]=jpg(Image.merge("RGB",(r,ImageOps.invert(g),b)));result["normal_dx_converted"]=True
        alpha=find("Opacity") or find("Alpha")
        if alpha: maps["opacity"]=alpha
        result["source_members"]=z.namelist()
        if not all(maps.values()):raise ValueError("missing required maps")
        folder=root/slot/asset;folder.mkdir(parents=True,exist_ok=True)
        ims={}
        for k,v in maps.items():
            im=Image.open(io.BytesIO(v));im.load()
            if im.size!=(1024,1024) or im.format!="JPEG":raise ValueError(f"{k} {im.size} {im.format}")
            ims[k]=im.convert("RGB")
        original=ims["albedo"];original.save(folder/"source-albedo.jpg",quality=95)
        gray=ImageOps.grayscale(original);mean=ImageStat.Stat(gray).mean[0]
        target={"cushion":205,"glass":185,"brass":175,"mesh":160}[slot]
        offset=target-mean
        neutral=gray.point([max(0,min(255,round(x+offset))) for x in range(256)]).convert("RGB")
        maps["albedo"]=jpg(neutral)
        result["source_mean_rgb"]=ImageStat.Stat(original).mean
        result["adjustment"]={"grayscale":True,"offset":offset}
        result["mean_rgb"]=ImageStat.Stat(neutral).mean
        result["roughness_mean"]=ImageStat.Stat(ims["roughness"]).mean
        result["normal_xy_stddev"]=ImageStat.Stat(ims["normal"]).stddev[:2]
        result["opacity"]=bool(alpha)
        result["sha256"]={}
        for k,v in maps.items():
            (folder/(k+".jpg")).write_bytes(v);result["sha256"][k]=hashlib.sha256(v).hexdigest()
            im=Image.open(io.BytesIO(v)).convert("RGB")
            # compare wrap boundaries to nearby adjacent pixel differences; not a proof of seamlessness.
            def diff(a,b):return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
            result.setdefault("edge_difference",{})[k]=[round(diff(im.crop((0,0,1,1024)),im.crop((1023,0,1024,1024))),2),round(diff(im.crop((0,0,1024,1)),im.crop((0,1023,1024,1024))),2)]
            tile=Image.new("RGB",(2048,2048))
            for y in range(2):
                for x in range(2):tile.paste(im,(1024*x,1024*y))
            tile.thumbnail((768,768));tile.save(folder/(k+"-2x2.jpg"),quality=95)
        # directional lighting of source normal, preview only, to expose physical relief.
        n=ims["normal"].resize((512,512));a=neutral.resize((512,512))
        light=Image.new("RGB",(512,512));light.putdata([tuple(round(c*max(.15,min(1.1,.52+.48*((r/127.5-1)*-.45+(g/127.5-1)*.55+(b/127.5-1)*.70)))/1.1) for c in rgb) for (r,g,b),rgb in zip(n.getdata(),a.getdata())]);light.save(folder/"relief.jpg",quality=94)
        print(asset,"OK",result["normal_xy_stddev"],result["opacity"])
    except Exception as e:
        result["error"]=str(e);print(asset,"FAILED",str(e))
    return result
with ThreadPoolExecutor(max_workers=5) as ex:
    results=list(ex.map(lambda a:get(*a),[(slot,a) for slot,ids in CANDIDATES.items() for a in ids]))
(root/"report.json").write_text(json.dumps(results,indent=2)+"\n")
for slot in CANDIDATES:
    rows=[r for r in results if r["slot"]==slot and "error" not in r]
    if not rows:continue
    sheet=Image.new("RGB",(4*310,len(rows)*340),"#19232c");draw=ImageDraw.Draw(sheet)
    for i,r in enumerate(rows):
        folder=root/slot/r["asset"];y=i*340;draw.text((8,y+5),r["asset"],fill="white")
        for j,k in enumerate(("source-albedo","albedo-2x2","normal-2x2","relief")):
            im=Image.open(folder/(k+".jpg"));im.thumbnail((300,300));sheet.paste(im,(j*310+5,y+32));draw.text((j*310+5,y+18),k,fill="white")
    sheet.save(root/(slot+"-comparison.jpg"),quality=94)
