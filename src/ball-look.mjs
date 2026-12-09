import {DISPLAY} from './type.mjs';
// Official competition ball (brand sheet Nm5): graphite shell, white panel seams, N mark on both faces, team-colour glow.
// One shared texture; per-team materials are cached. Works without a DOM (falls back to a flat material in tests).
let tex=null,canvas=null,paint=null,seam='#ff3fa4';const cache=new Map();
function ballTexture(T){
 if(tex!==null||typeof document==='undefined')return tex;
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d');if(!g){tex=undefined;return tex}
 canvas=cv;paint=()=>{
 const w=cv.width,h=cv.height;const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#2a3242');grad.addColorStop(.5,'#151b26');grad.addColorStop(1,'#2a3242');g.fillStyle=grad;g.fillRect(0,0,w,h);
 // Fine grip texture.
 g.fillStyle='rgba(255,255,255,.035)';for(let y=0;y<h;y+=6)for(let x=(y/6)%2*3;x<w;x+=6)g.fillRect(x,y,2,2);
 // Curved panel seams (equirectangular sine bands read as a modern 4-panel ball).
 g.lineCap='round';for(const [amp,ph,lw,col] of [[h*.22,0,10,'#eef6ff'],[h*.22,Math.PI,10,'#eef6ff'],[h*.22,0,4,seam],[h*.22,Math.PI,4,seam]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let x=0;x<=w;x+=4){const y=h/2+Math.sin(x/w*Math.PI*2*2+ph)*amp;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
 g.strokeStyle='#eef6ff';g.lineWidth=6;g.beginPath();g.moveTo(0,h*.06);g.lineTo(w,h*.06);g.moveTo(0,h*.94);g.lineTo(w,h*.94);g.stroke();
 // N mark, twice.
 for(const cx of [w*.25,w*.75]){g.save();g.translate(cx,h/2);g.transform(1,0,-.28,1,0,0);g.fillStyle='#ffffff';g.font='900 168px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText('N',0,6);g.restore();
  g.strokeStyle=seam;g.lineWidth=8;g.beginPath();g.arc(cx,h/2,92,-2.4,-.5);g.stroke()}
 };paint();
 tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}
export function ballMaterial(T,teamHex=0xffffff){
 const key=teamHex>>>0;if(cache.has(key))return cache.get(key);
 const map=ballTexture(T),team=new T.Color(teamHex);
 const m=new T.MeshStandardMaterial({map:map||null,color:map?0xffffff:teamHex,roughness:.38,metalness:.15,emissive:team,emissiveIntensity:.22});
 m.userData.shared=true;cache.set(key,m);return m
}

// Cosmetic ball finish: recolours the seam accent. The ball texture is shared by every ball material, so repainting it
// updates held and thrown balls at once. Safe to call before any ball exists (the colour is used when the texture is built).
export function setBallFinish(seamHex='#ff3fa4'){
 if(seam===seamHex)return;seam=seamHex;
 if(paint&&tex){paint();tex.needsUpdate=true}
}
