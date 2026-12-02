// Team colour for baked-texture characters.
//
// Generated or imported characters carry one texture atlas, so there is no separate "team" material to recolour. Instead each
// character designates a *key colour* (default: the cyan team colour) for its team-accent zone. Pixels whose hue and saturation
// sit near the key are replaced by the actor's team colour at the same lightness, so the shading, stitching and wear baked into
// the texture survive. Everything else (personal trim, skin, hair, shoes) is untouched.
//
// Convention for art: paint the team-accent zone in one flat saturated hue (cyan 0x59dfff by default, or crimson 0xff5376 for
// characters designed on the red side), keep personal trim in a clearly different hue, and keep the zone chunky (chest panel,
// sleeve band, shoe stripe) so it survives downsampling. Materials named like `team_accent`, `crimson` or `shoe red` are also
// recoloured whole (the pre-existing convention).

export const TEAM_NAME=/team|crimson|shoe red/i;
export const DEFAULT_KEY=0x59dfff;

const hsv=([r,g,b])=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d>1e-6){if(mx===r)h=((g-b)/d+6)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h/=6}return [h,mx<=1e-6?0:d/mx,mx]};
const rgbOf=hex=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];
const hueDist=(a,b)=>{const d=Math.abs(a-b)%1;return Math.min(d,1-d)};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

// Mask 0..1: how strongly a pixel (linear or sRGB 0..1 triple) belongs to the key-colour accent zone. Mirrors the shader below.
export function accentMask(rgb,{key=DEFAULT_KEY,hueTol=.07,minSat=.32}={}){
 const [h,s,v]=hsv(rgb),[kh]=hsv(rgbOf(key));
 return (1-smooth(hueTol*.55,hueTol,hueDist(h,kh)))*smooth(minSat*.6,minSat,s)*smooth(.12,.3,v)
}

// Replace the masked pixels with the team colour carrying the pixel's own lightness. Reference implementation of the shader
// (input and output are sRGB 0..1; lightness is matched in linear light, as the shader does).
const lin=c=>c**2.2,gam=c=>c**(1/2.2);
export function recolorPixel(rgb,teamHex,opts={}){
 const m=accentMask(rgb,opts),t=rgbOf(teamHex).map(lin),L=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],p=rgb.map(lin),k=Math.min(2.2,L(p)/(L(t)||1e-3));
 return p.map((c,i)=>gam(c+(Math.min(1,t[i]*k)-c)*m))
}

// Patch a MeshStandard/Physical material in place. `material.map` must be the albedo (sRGB); the shader works on the sampled colour.
export function applyTeamAccent(T,material,teamHex,{key=DEFAULT_KEY,hueTol=.07,minSat=.32}={}){
 if(!material?.map)return material;
 const [kh]=hsv(rgbOf(key)),t=new T.Color(teamHex),u={tmKey:{value:kh},tmTol:{value:hueTol},tmSat:{value:minSat},tmTeam:{value:new T.Vector3(t.r,t.g,t.b)}};
 material.userData.teamAccent=u;
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,u);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float tmKey;uniform float tmTol;uniform float tmSat;uniform vec3 tmTeam;
vec3 tmHsv(vec3 c){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),d=mx-mn,h=0.0;if(d>1e-6){if(mx==c.r)h=mod((c.g-c.b)/d+6.0,6.0);else if(mx==c.g)h=(c.b-c.r)/d+2.0;else h=(c.r-c.g)/d+4.0;h/=6.0;}return vec3(h,mx<=1e-6?0.0:d/mx,mx);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
{vec3 hv=tmHsv(pow(clamp(diffuseColor.rgb,0.0,1.0),vec3(1.0/2.2)));float hd=abs(hv.x-tmKey);hd=min(hd,1.0-hd);
float mk=(1.0-smoothstep(tmTol*.55,tmTol,hd))*smoothstep(tmSat*.6,tmSat,hv.y)*smoothstep(.12,.3,hv.z);
float pl=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),tl=max(dot(tmTeam,vec3(.2126,.7152,.0722)),.001);
diffuseColor.rgb=mix(diffuseColor.rgb,min(tmTeam*min(pl/tl,2.2),vec3(1.0)),mk);}`)
 };
 // Programs are shared across materials with this key; the uniforms above stay per material.
 material.customProgramCacheKey=()=>'teamAccent';
 material.needsUpdate=true;return material
}

// Recolour a whole scene's materials for one team: named team materials wholesale, textured ones by key-colour mask.
export function recolorForTeam(T,materialOf,teamHex,opts){
 const c=materialOf.clone();
 if(TEAM_NAME.test(c.name||'')){c.color.setHex(teamHex);return c}
 return applyTeamAccent(T,c,teamHex,opts)
}
