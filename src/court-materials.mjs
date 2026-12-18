// Original deterministic periodic surface tiles; grayscale maps preserve the venue palette.
export const SURFACES=[
 {floor:'rubber',structure:'alloy',cover:'rubber',tile:3.2,roughness:.88,metalness:.03,bump:.018},
 {floor:'concrete',structure:'corrugated',cover:'plate',tile:4,roughness:.87,metalness:.06,bump:.035},
 {floor:'paver',structure:'glass',cover:'alloy',tile:3,roughness:.68,metalness:.14,bump:.024},
 {floor:'asphalt',structure:'concrete',cover:'concrete',tile:5.6,roughness:.9,metalness:.02,bump:.03},
 {floor:'mat',structure:'cushion',cover:'cushion',tile:3.4,roughness:.78,metalness:.02,bump:.014},
 {floor:'marble',structure:'brass',cover:'marble',tile:4.4,roughness:.28,metalness:.06,bump:.008}
];
const types=['rubber','concrete','paver','resin','composite','plate','alloy','corrugated','glass','cushion','mesh','marble','brass','mat','asphalt'];
const clampSurface=(x,a,b)=>Math.max(a,Math.min(b,x));
const mod=(x,n)=>((x%n)+n)%n;
function hash(x,y,seed){let n=Math.imul(x+seed*101,374761393)^Math.imul(y+seed*17,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function grain(x,y,size,seed,cell){const n=size/cell,ix=Math.floor(x/cell),iy=Math.floor(y/cell),u=x/cell-ix,v=y/cell-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);const h=(i,j)=>hash(mod(i,n),mod(j,n),seed);return (h(ix,iy)*(1-a)+h(ix+1,iy)*a)*(1-b)+(h(ix,iy+1)*(1-a)+h(ix+1,iy+1)*a)*b}
export function surfaceTile(type,size=128,seed=1){
 if(!types.includes(type)||![32,64,128,256].includes(size))throw Error('Invalid surface tile');
 const albedo=new Uint8Array(size*size*4),height=new Uint8Array(albedo.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=hash(x,y,seed)-.5,coarse=grain(x,y,size,seed+5,16)-.5,fine=grain(x,y,size,seed+11,4)-.5;
  const seam=(q,repeat=1)=>Math.min(mod(q*repeat,1),1-mod(q*repeat,1));
  const grid=Math.min(seam(u,2),seam(v,2));let a=225+n*12+coarse*15,h=128+n*18;
  switch(type){
   case 'rubber':a=222+n*28+fine*9;h=128+n*58;break;
   case 'concrete':a=226+coarse*35+fine*24+n*13-(n<-.46?30:0);h=128+coarse*35+fine*24+n*30;break;
   case 'paver':{const j=Math.min(seam(u+(v>=.5?.25:0),2),seam(v,2));a=218+coarse*18+n*8-(j<.018?58:j<.04?14:0);h=150-(j<.018?100:j<.04?45:0)+n*10;break}
   case 'resin':a=233+fine*6+n*5;h=128+fine*10+n*5;break;
   case 'composite':{const weave=(Math.floor(u*16)+Math.floor(v*16))%2?1:-1;a=226+weave*6+fine*9+n*6;h=128+weave*15+n*8;break}
   case 'plate':{const rib=Math.abs(Math.sin((u+v)*Math.PI*16))>.94&&Math.abs(Math.sin((u-v)*Math.PI*8))>.65?1:0;a=220+rib*17+coarse*8+n*5-(grid<.015?40:0);h=126+rib*50-(grid<.015?60:0)+n*8;break}
   case 'alloy':a=229+(hash(x,0,seed)-.5)*16+coarse*12-(seam(v,1)<.015?24:0);h=128+(hash(x,0,seed)-.5)*14;break;
   case 'corrugated':{const ridge=Math.cos(u*Math.PI*16);a=222+ridge*25+n*8;h=128+ridge*70;break}
   case 'glass':a=232+(grid<.022?-65:0)+coarse*5+n*6;h=128+(grid<.022?-15:0)+n*5;break;
   case 'cushion':a=218+(grid<.025?-28:0)+n*10;h=140+(grid<.025?-45:0)+fine*12;break;
   case 'asphalt':{const fleck=hash(x*3,y*3,seed+9)>.93?1:0;a=206+coarse*30+fine*26+n*20+fleck*18;h=128+coarse*30+fine*28+n*36;break}
   case 'marble':{const vein=Math.abs(Math.sin((u+v)*Math.PI*4+coarse*9+fine*3)),thin=vein<.07?1:0,soft=vein<.2?1:0;a=240-thin*34-soft*8+coarse*7+n*3-(grid<.012?34:0);h=128+fine*5+n*2-(grid<.012?40:0);break}
   case 'brass':a=224+(hash(0,y,seed)-.5)*20+coarse*10+n*4;h=128+(hash(0,y,seed)-.5)*16;break;
   case 'mat':{const warp=Math.floor(u*32)%2,weft=Math.floor(v*32)%2,weave=warp^weft?1:-1;a=221+weave*11+fine*8+n*7-(Math.min(seam(u,4),seam(v,4))<.01?26:0);h=128+weave*22+n*6;break}
   case 'mesh':{const wire=seam(u,16)<.18||seam(v,16)<.18;a=(wire?217:125)+n*12;h=(wire?170:80)+n*8;break}
  }
  const i=(y*size+x)*4;albedo.fill(Math.round(clampSurface(a,0,255)),i,i+3);height.fill(Math.round(clampSurface(h,0,255)),i,i+3);albedo[i+3]=height[i+3]=255
 }
 return {size,albedo,height}
}
export function courtSurface(T,type,color,repeatX=1,repeatY=1,params={}){
 const tile=surfaceTile(type),make=(data,srgb)=>{const t=new T.DataTexture(data,tile.size,tile.size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
 const map=make(tile.albedo,true),bumpMap=make(tile.height,false);
 const material=new T.MeshStandardMaterial({color,map,bumpMap,bumpScale:params.bump??.018,roughness:params.roughness??.76,metalness:params.metalness??.12});
 return {material,dispose(){material.dispose();map.dispose();bumpMap.dispose()}}
}

// Optional CC0 PBR sets. public/textures/manifest.json maps a surface type to {dir,tile?}; files are albedo/normal/roughness .jpg|.png|.webp inside dir.
// Anything missing or failing silently falls back to the procedural tile, so the game always renders.
export const EXTERNAL_TEXTURES={};
export function validTextureDir(d){return typeof d==='string'&&/^\/textures\/[a-z0-9_-]+(\/[a-z0-9_-]+)*$/i.test(d)&&!d.includes('..')}
export function validOpacity(p){return typeof p==='string'&&/^\/textures\/[a-z0-9_-]+(\/[a-z0-9_-]+)*\.(jpg|png|webp)$/i.test(p)&&!p.includes('..')}
export function setExternalTextures(m){for(const k of Object.keys(EXTERNAL_TEXTURES))delete EXTERNAL_TEXTURES[k];if(!m||typeof m!=='object')return;for(const t of types)if(m[t]&&validTextureDir(m[t].dir))EXTERNAL_TEXTURES[t]={dir:m[t].dir,ext:['png','webp'].includes(m[t].ext)?m[t].ext:'jpg',opacity:validOpacity(m[t].opacity)?m[t].opacity:''}}
export function upgradeSurface(T,material,type,rx,ry,loader=new T.TextureLoader()){
 const e=EXTERNAL_TEXTURES[type];if(!e)return;const base=`${e.dir}/`;
 const load=(name,srgb,key)=>loader.load(`${base}${name}.${e.ext}`,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;material[key]=t;if(key==='map'){material.bumpMap=null}material.needsUpdate=true},undefined,()=>{});
 if(e.opacity)loader.load(e.opacity,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=T.NoColorSpace;material.alphaMap=t;material.transparent=true;material.alphaTest=.4;material.needsUpdate=true},undefined,()=>{});
 load('albedo',true,'map');load('normal',false,'normalMap');load('roughness',false,'roughnessMap')
}

// Macro variation: world-space low-frequency tonal and roughness drift so big floors stop reading as one repeated tile.
// Injected into a standard material's shader; it never touches geometry, UVs or physics.
export const MACRO={rubber:{scale:.11,amount:.2,rough:.16},asphalt:{scale:.09,amount:.3,rough:.2},mat:{scale:.12,amount:.12,rough:.1},marble:{scale:.07,amount:.1,rough:.2},concrete:{scale:.1,amount:.26,rough:.18},paver:{scale:.1,amount:.18,rough:.14},default:{scale:.1,amount:.16,rough:.14}};
export function addMacro(T,material,{scale=.1,amount=.2,rough=.15}={}){
 if(!material||material.userData?.macro)return material;material.userData.macro=true;
 const f=n=>n.toFixed(4),prev=material.onBeforeCompile;
 material.onBeforeCompile=(sh,r)=>{
  prev?.(sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMacroW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMacroW=(modelMatrix*vec4(transformed,1.0)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMacroW;
float mcH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mcN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mcH(i),mcH(i+vec2(1,0)),f.x),mix(mcH(i+vec2(0,1)),mcH(i+vec2(1,1)),f.x),f.y);}
float mcF(vec2 p){return mcN(p)*.55+mcN(p*2.13+7.0)*.3+mcN(p*4.7+3.0)*.15;}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
float mcv=mcF(vMacroW.xz*${f(scale)});diffuseColor.rgb*=1.0+${f(amount)}*(mcv-.5)*2.0;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+${f(rough)}*(mcv-.5)*2.0,.05,1.0);`);
 };
 material.customProgramCacheKey=()=>`macro${scale}|${amount}|${rough}`;material.needsUpdate=true;return material;
}
