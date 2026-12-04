import {releasePoint} from './body.mjs';
import {ballMaterial} from './ball-look.mjs';
import {loadCrowdAtlas,buildCrowd} from './crowd.mjs';
import {solveReach} from './kinematics.mjs';
import {RenderPool,projectileKey} from './performance.mjs';
import {createVenueDisplays} from './venue-media.mjs';
import {SURFACES,courtSurface,upgradeSurface,addMacro,MACRO} from './court-materials.mjs';
import {buildLaunchCourt} from './launch-court.mjs';
import {venueSetFor} from './venue-sets.mjs';
import {roundedBox} from './bevel.mjs';
import {loadPropAtlas,buildProps,propLayout} from './props.mjs';
import {buildEnvScene} from './venue-env.mjs';
import {addContactAO} from './grounding.mjs';
// NEAR MISS / kinetic athletics. All geometry and materials are original procedural assets.
// Per-venue atmosphere: day, sunset and snow courts sit beside the night courts so every arena reads as its own world.
// Art direction (Swish / Snowballz / Rocket League / Speedball Legends): sunlit stadium sport. Clear blue tops, warm
// peach-gold horizons, low golden sun for long readable shadows, soft white-peach cumulus.
// Time of day: a venue's signature sky, or a global preset. Light values feed the sun/hemisphere/floodlights in main.mjs.
const LIGHT={day:{sun:4.2,sunColor:0xffe0b4,hemi:1.9,hemiSky:0xdcecff,hemiGround:0x9a78c4,elev:30,flood:0},
 noon:{sun:4.6,sunColor:0xfff4e4,hemi:2,hemiSky:0xe4f0ff,hemiGround:0x9a8cc4,elev:40,flood:0},
 golden:{sun:3.7,sunColor:0xffc890,hemi:1.75,hemiSky:0xffe2c8,hemiGround:0x8c6aa8,elev:12,flood:.25},
 dusk:{sun:1.5,sunColor:0xff9a6a,hemi:1.15,hemiSky:0x8a8ccf,hemiGround:0x4a3a6a,elev:6,flood:1}};
const TOD_SKY={noon:{top:0x2f7fe0,mid:0x7fbef4,horizon:0xd8ecff,sun:0xfff6e6,sunY:.75,glow:.85,cloud:0xffffff,fog:0xc6def2},
 golden:{top:0x4b6cbc,mid:0xf2a676,horizon:0xffd38e,sun:0xffd59a,sunY:.1,glow:1.4,cloud:0xffd0b0,fog:0xeab894},
 dusk:{top:0x18204a,mid:0x5a427e,horizon:0xff8a5c,sun:0xff9a6a,sunY:.035,glow:1.15,cloud:0xb07a96,fog:0x5a4a6a}};
const SIGNATURE=['day','golden','day','dusk','day','golden'];
export function resolveTimeOfDay(setting,index,rand=Math.random){if(setting==='random')return ['noon','golden','dusk',SIGNATURE[index]||'day'][Math.floor(rand()*4)];return setting==='noon'||setting==='golden'||setting==='dusk'?setting:SIGNATURE[index]||'day'}
export function skyFor(index,tod){const base=SKIES[index]||SKIES[0],t=TOD_SKY[tod];if(!t||(tod===SIGNATURE[index]&&tod!=='dusk'))return base;return {...base,...t,sunDir:[base.sunDir[0],t.sunY,base.sunDir[2]]}}
export const SKIES=[
 {top:0x3a7fd8,mid:0x8cc4f2,horizon:0xffd9b4,sun:0xfff0d4,sunDir:[.5,.3,-1],glow:1.1,clouds:16,cloud:0xfff4ea,fog:0xd6e4f0},
 {top:0x4b6cbc,mid:0xf2a676,horizon:0xffd38e,sun:0xffe2a4,sunDir:[-.5,.12,-1],glow:1.35,clouds:14,cloud:0xffd8b8,fog:0xeab894},
 {top:0x2f72cc,mid:0x80b8ee,horizon:0xffe2bc,sun:0xffe8bc,sunDir:[-.42,.24,-1],glow:1.15,clouds:14,cloud:0xffffff,fog:0xc4daee},
 {top:0x3888c8,mid:0x9ed0ea,horizon:0xf6eed8,sun:0xfff2d2,sunDir:[.3,.36,-1],glow:.95,clouds:12,cloud:0xffffff,fog:0xcfe4ea},
 {top:0x2f7be0,mid:0x74b8f2,horizon:0xdff2ff,sun:0xfff2c8,sunDir:[.35,.55,-1],glow:1,clouds:16,cloud:0xffffff,fog:0xa9d4f4},
 {top:0x4a78c0,mid:0xe6b47e,horizon:0xffe2b2,sun:0xffe6b0,sunDir:[0,.4,-1],glow:.8,clouds:10,cloud:0xfff0dc,fog:0xe8cfa6}
];
export const COURT_LOOKS=[
 {name:'LAUNCH COURT',code:'01 / INDOOR',sky:0x131e34,fog:0x131e34,floor:0x2f9fd0,steel:0x223447,trim:0x869bad,accent:0x80d9f0,light:0xffe4c4,ground:0x101a2b,architecture:'vault'},
 {name:'SWITCHYARD',code:'02 / INDUSTRIAL',sky:0x302d3e,fog:0x302d3e,floor:0xa8927c,steel:0x4a4a5c,trim:0x908c9c,accent:0xf5ad68,light:0xffd9bc,ground:0x181c28,architecture:'yard'},
 {name:'SKYLINE',code:'03 / ROOFTOP',sky:0x9cc4e8,fog:0xc4daee,floor:0x7fb0c0,steel:0x8fadc4,trim:0xe6eef4,accent:0x3fd6c0,light:0xfff0d8,ground:0x5b6f7c,architecture:'sky'},
 {name:'PARKING DECK',code:'04 / RICOCHET',sky:0x0d221a,fog:0x0f2a20,floor:0x8e9799,steel:0x2c3236,trim:0xc4cdc7,accent:0x4dffa0,light:0xd8ffe8,ground:0x0e1411,architecture:'rebound'},
 {name:'APEX',code:'05 / AIR PARK',sky:0x2f7be0,fog:0xa9d4f4,floor:0x2f66cc,steel:0x2b3a78,trim:0xfff4fa,accent:0xff4fa3,light:0xffffff,ground:0x1a2a5c,architecture:'apex'},
 {name:'HOTEL LOBBY',code:'06 / TACTICAL',sky:0x7a5632,fog:0x9a7446,floor:0xc4935e,steel:0x4a3828,trim:0xe0c58a,accent:0xe8c27a,light:0xffe9c4,ground:0x241a12,architecture:'crossline'}
];
export const THROW_LOOKS=[
 {name:'DRIVE',length:1.75,spin:10},{name:'CURVE',length:1.35,spin:22},{name:'SKIP',length:1.15,spin:16},{name:'LOB',length:.85,spin:6},{name:'BANK',length:1.8,spin:13}
];
export function effectEnvelope(age,life){const t=Math.max(0,Math.min(1,age/life));return {alpha:(1-t)**2,scale:.12+1.5*t}}
export function trailLength(kind,speed,counter=false){return Math.min(3.1,Math.max(.12,(THROW_LOOKS[kind]||THROW_LOOKS[0]).length*speed/27*(counter?1.5:1)))}
export function createVisuals(T,scene,arena,players,projectiles,colors,dark){
 function applyDetail(){const low=detail!=='high';if(propsGroup&&propsGroup.parent){propsGroup.visible=!low;propsGroup.traverse(o=>{if(o.isMesh)o.castShadow=!low})}try{crowd?.real?.setDensity(detail==='lite'?0:low?.5:1);if(crowd?.real)crowd.real.group.visible=detail!=='lite'}catch{}}
 const geo={
  box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,16,12),low:new T.IcosahedronGeometry(1,1),
  cylinder:new T.CylinderGeometry(1,1,1,20),taper:new T.CylinderGeometry(.76,1,1,12),
  ring:new T.TorusGeometry(1,.035,6,32),capsule:new T.CapsuleGeometry(.5,1,4,10)
 };
 const materials=new Map(),temp=new T.Object3D();const courtResources=[];let detail='high',propsGroup=null,trailBoost=1,propToken=0,todSetting='signature',todNow='day',todIndoor=false,crowdToken=0,lightScale=1,fillScale=1,bloom=.32,matrix=false,gridMesh=null,gridStart=0,structural=null,crowd=null,crowdAt=-Infinity,displays=null,venueFx=null,pmrem=null,envTex=null,fillLights=[],overhead=[],venueFog=null;
 // Sky: layered atmosphere (zenith/horizon gradient, Mie forward glow, HDR sun disc that blooms) plus a perspective-correct
 // cloud deck from domain-warped fbm, lit from the sun with violet undersides and silver linings. Replaces the old blob clouds.
 let skyUniforms=null;
 function buildSky(k){
  const sp=skyFor(k,todNow),c=v=>new T.Color(v),dir=new T.Vector3(...sp.sunDir).normalize();
  const cover=sp.clouds?Math.max(.34,.6-sp.clouds*.011):2;
  skyUniforms={top:{value:c(sp.top)},mid:{value:c(sp.mid)},hor:{value:c(sp.horizon)},sun:{value:c(sp.sun)},dir:{value:dir},glow:{value:sp.glow},cloud:{value:c(sp.cloud||0xffffff)},cover:{value:cover},time:{value:0},haze:{value:c(sp.fog)}};
  const mt=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
   vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform vec3 top,mid,hor,sun,dir,cloud,haze;uniform float glow,cover,time;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
float dens(vec2 p){vec2 w=vec2(fbm(p+vec2(0.,time*.004)),fbm(p+vec2(5.2,1.3)));return smoothstep(cover,cover+.32,fbm(p+1.6*w));}
void main(){vec3 n=normalize(v);float h=n.y,hz=clamp(h,0.,1.),d=max(dot(n,dir),0.);
 vec3 col=mix(hor,mid,smoothstep(0.,.22,hz));col=mix(col,top,pow(smoothstep(.12,.95,hz),.8));
 col=mix(col,hor*1.06,exp(-hz*18.)*.55);
 col+=sun*(pow(d,8.)*.18+pow(d,90.)*.45)*glow;
 if(h<0.){col=mix(hor,haze,smoothstep(0.,-.12,h));}
 if(h>.015&&cover<1.5){vec2 p=n.xz/(h+.06)*.9+vec2(time*.006,0.);float c0=dens(p);
  if(c0>.001){vec2 sd=normalize(dir.xz+1e-4)*.09;float c1=dens(p+sd);float lit=clamp(1.-(c1-c0)*2.4,0.,1.);
   vec3 under=mix(hor,vec3(.58,.55,.72),.55)*.82,top2=cloud*1.12+sun*.12;vec3 cc=mix(under,top2,lit*.85+.15);
   cc+=sun*pow(d,6.)*(1.-c0)*1.6*glow;
   float fade=smoothstep(.015,.2,h);col=mix(col,cc,c0*fade*.96);}}
 col+=sun*smoothstep(.99955,.99985,d)*14.;
 gl_FragColor=vec4(col,1.);}`});
  const geometry=new T.SphereGeometry(125,48,24),dome=new T.Mesh(geometry,mt);dome.userData.sky=true;dome.renderOrder=-10;dome.frustumCulled=false;arena.add(dome);courtResources.push({dispose(){geometry.dispose();mt.dispose()}});
 }
 function surface(type,color,rx,ry,params){const r=courtSurface(T,type,color,rx,ry,params);courtResources.push(r);try{upgradeSurface(T,r.material,type,rx,ry)}catch{}return r.material}
 function surfaceMesh(geometry,material,x,y,z,rx=0){const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.rotation.x=rx;o.userData.surfaceGeometry=true;arena.add(o);return o}
 const netMaterial=new T.LineBasicMaterial({color:0x91bacb,transparent:true,opacity:.22,depthWrite:false});
 // Cel shading: stepped toon ramp + inked back-face hulls (Speedball Legends look). Violet-leaning mid tones keep shadows coloured, never black.
 const toonRamp=(()=>{const d=new Uint8Array([88,88,104,255,158,150,176,255,222,214,232,255,255,255,255,255]),t=new T.DataTexture(d,4,1,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t})();
 const inkMaterial=new T.MeshBasicMaterial({color:0x120a16,side:T.BackSide});
 const INK=.028;
 function ink(mesh,sx,sy,sz,geometry=mesh.geometry){const h=new T.Mesh(geometry,inkMaterial);h.scale.set(1+2*INK/Math.max(sx,.05),1+2*INK/Math.max(sy,.05),1+2*INK/Math.max(sz,.05));h.userData.ink=true;h.raycast=()=>{};mesh.add(h);return h}
 function mat(color,em=0,metal=.16){const k=[color,em,metal].join('/');if(!materials.has(k))materials.set(k,new T.MeshToonMaterial({color,emissive:color,emissiveIntensity:em,gradientMap:toonRamp}));return materials.get(k)}
 function part(parent,kind,color,x,y,z,sx,sy,sz,em=0,metal=.16){
  const o=new T.Mesh(geo[kind],mat(color,em,metal));o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);if(!em)ink(o,sx,sy,sz);return o
 }
 const box=(p,c,x,y,z,w,h,d,em=0)=>part(p,'box',c,x,y,z,w,h,d,em);
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 function batch(parent,items){
  const groups=new Map();for(const i of items){const k=[i[0],i[1],i[8]||0].join('/');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
  for(const entries of groups.values()){const [kind,c,,,,,,,em]=entries[0],inst=new T.InstancedMesh(geo[kind],(!em&&structural?.color===c&&kind==='box'?structural.material:mat(c,em||0)),entries.length);
   entries.forEach(([, ,x,y,z,w,h,d, ,rx=0,ry=0,rz=0],i)=>{temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz);temp.updateMatrix();inst.setMatrixAt(i,temp.matrix)});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();parent.add(inst)}
 }
 function clearCourt(){displays?.dispose();displays=null;venueFx=null;lightScale=1;fillScale=1;fillLights=[];overhead=[];venueFog=null;for(const o of arena.children){if(o.isInstancedMesh)o.dispose();if(o.userData?.courtNet||o.userData?.surfaceGeometry)o.geometry.dispose();if(o.userData?.sign){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}}arena.clear();crowd=null;crowdAt=-Infinity;for(const r of courtResources.splice(0))r.dispose();structural=null}
 function makeCourt(map,index,mediaConfig={}){todNow=resolveTimeOfDay(todSetting,index);todIndoor=index===3||index===5;
  clearCourt();gridMesh=null;const l=matrix?{...(COURT_LOOKS[index]||COURT_LOOKS[0]),accent:0x38ff9a}:(COURT_LOOKS[index]||COURT_LOOKS[0]),spec=SURFACES[index]||SURFACES[0];structural={color:l.steel,material:surface(spec.structure,l.steel,2,2,{roughness:spec.structure==='glass'?.34:.72,metalness:spec.structure==='glass'?.35:.22,bump:.014})};scene.background=new T.Color((SKIES[index]||SKIES[0]).horizon);buildSky(index);bloom=l.architecture==='rebound'?.16:.2;lightScale=1;fillScale=1;scene.fog=venueFog=new T.Fog(skyFor(index,todNow).fog,l.architecture==='vault'?60:55,l.architecture==='vault'?190:150);
  let launch=null;const vault=l.architecture==='vault',items=[],B=(c,x,y,z,w,h,d,em=0,rx=0,ry=0,rz=0)=>items.push(['box',c,x,y,z,w,h,d,em,rx,ry,rz]);
  const R=(c,x,y,z,r,em=0)=>items.push(['ring',c,x,y,z,r,r,r,em,-Math.PI/2,0,0]);
  B(l.ground,0,-.65,0,map.w*2+22,.6,map.d*2+24);
  B(l.floor,0,-.22,0,map.w*2,.4,map.d*2);
  const floorMat=surface(spec.floor,new T.Color(l.floor).lerp(new T.Color(0xffffff),l.architecture==='apex'?.12:.06).multiplyScalar(l.architecture==='vault'?1.45:1).getHex(),map.w*2/spec.tile,map.d*2/spec.tile,vault?{...spec,roughness:.42}:spec);addMacro(T,floorMat,MACRO[spec.floor]||MACRO.default);const floorMesh=surfaceMesh(new T.PlaneGeometry(map.w*2,map.d*2),floorMat,0,-.018,0,-Math.PI/2);floorMesh.receiveShadow=true;
  if(matrix){const size=64,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const line=x<2||y<2,i=(y*size+x)*4;data[i]=56;data[i+1]=255;data[i+2]=140;data[i+3]=line?255:0}const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(map.w*2/2,map.d*2/2);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;const gm=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}),gg=new T.PlaneGeometry(map.w*2,map.d*2);gridMesh=new T.Mesh(gg,gm);gridMesh.position.set(0,.03,0);gridMesh.rotation.x=-Math.PI/2;arena.add(gridMesh);gridStart=performance.now();courtResources.push({dispose(){tex.dispose();gm.dispose();gg.dispose()}})}
  const padMat=surface('mesh',0x2c2838,3,3,{roughness:.91,metalness:.05,bump:.018});
  // Court markings, broad dark lanes, and a clean central target graphic.
  for(const x of [-.67,0,.67])B(l.steel,x*map.w,.002,0,.11,.014,map.d*2-1);
  for(const side of [-1,1]){const c=colors[side>0?1:0];B(l.trim,0,.013,side*(map.d-2),map.w*2-1,.025,.065);B(c,0,.018,side*(map.d-3.1),map.w*2-2,.025,.095,.32);B(l.steel,side*(map.w-.6),.012,0,.8,.025,map.d*2-1);B(l.accent,side*(map.w-1.1),.02,0,.04,.025,map.d*2-2,.22)}
  // Each half of the court is washed in its team colour so territory reads at a glance (Rocket League's coloured field halves).
  for(const side of [-1,1]){const tint=new T.MeshBasicMaterial({color:colors[side>0?1:0],transparent:true,opacity:vault?.05:.2,depthWrite:false});const wash=new T.PlaneGeometry(map.w*2-1.2,map.d-.6),m=new T.Mesh(wash,tint);m.position.set(0,.001,side*map.d/2);m.rotation.x=-Math.PI/2;arena.add(m);courtResources.push({dispose(){tint.dispose();wash.dispose()}})}
  // Painted territory: bold centre line, team-coloured goal-zone bands and hash ticks give each half a strong read from the chase camera.
  for(const side of [-1,1]){const c=colors[side>0?1:0];B(c,0,.006,side*(map.d-6.2),map.w*2-1.4,.012,.5,.5);for(let x=-map.w+3;x<=map.w-3;x+=3)B(l.trim,x,.008,side*(map.d-10),.12,.012,1.3);B(l.trim,0,.007,side*(map.d/2),map.w*2-1.4,.012,.14)}
  B(l.trim,0,.025,0,map.w*2,.025,.085);R(l.trim,0,.03,0,2.7,.13);R(l.accent,0,.035,0,3.15,.3);
  for(const [x,z,boost=12] of map.pads){// Daylight trampoline: bright padded safety frame (colour = boost class), charcoal mat, painted rings that only faintly glow.
   const padColor=boost>12?0xffb347:boost<12?0xb48cff:0x3fc4ee,frame=boost>12?0xff7a2e:boost<12?0x7d5ce6:0x2a8fd8;B(frame,x,.012,z,4.3,.024,4.3);B(0xf4f6f8,x,.062,z,4.3,.004,.14);B(0xf4f6f8,x,.062,z,.14,.004,4.3);B(0x23202e,x,.045,z,3.8,.018,3.8);surfaceMesh(new T.PlaneGeometry(3.7,3.7),padMat,x,.058,z,-Math.PI/2);R(0xffffff,x,.068,z,1.78,.12);if(boost>12)R(padColor,x,.07,z,1.48,.18);R(padColor,x,.069,z,1.23,.14);
   for(let k=0;k<4;k++){const th=k*Math.PI/2;B(l.accent,x+Math.sin(th)*1.91,.075,z+Math.cos(th)*1.91,.48,.022,.10,.7,0,th)}
   if(l.architecture==='apex'){B(0x10183a,x,.075,z,3.5,.03,3.5);for(let k=0;k<4;k++){const th=k*Math.PI/2,sx=Math.sin(th),sz=Math.cos(th);B(k%2?0xffd23a:0xff4fa3,x+sx*2.02,.16,z+sz*2.02,sx?.3:4.3,.26,sz?.3:4.3);for(let q=-1.5;q<=1.5;q+=.5)B(0xd8dff0,x+sx*1.86+(sz?q:0),.1,z+sz*1.86+(sx?q:0),.05,.1,.05)}}
   for(let i=-1.4;i<=1.4;i+=.7){B(l.steel,x+i,.061,z,.018,.008,3.25);B(l.steel,x,.062,z+i,3.25,.008,.018)}
  }
  // Collidable cover dimensions exactly match the simulation. Insets do not extend the footprint.
  const foam=[0xff4fa3,0xffc83a,0x2fd1ff];let coverIndex=0;for(const [x,z,w,d,h] of map.cover){if(vault)continue;const coverColor=l.architecture==='apex'?foam[coverIndex++%foam.length]:l.steel;surfaceMesh(roundedBox(T,w,h,d,.11,3),surface(spec.cover,coverColor,Math.max(1,w/1.6),Math.max(1,h/1.2),{roughness:.84,metalness:.12,bump:.024}),x,h/2,z).userData.cover=true;ink(arena.children[arena.children.length-1],w,h,d);B(l.trim,x,h-.09,z,w,.18,d);B(l.accent,x,h*.66,z-d/2+.013,w*.72,.055,.027,.5);B(l.accent,x,h*.66,z+d/2-.013,w*.72,.055,.027,.5);for(const side of [-1,1])B(l.trim,x+side*(w/2-.05),h*.35,z,.10,h*.54,d*.84)}
  if(vault){launch=buildLaunchCourt(T,{arena,map,colors,surface,ink});courtResources.push(launch);venueFx=launch.fx}
  // Low arena rails are presentation only; ball collision uses the existing full-height boundary plane.
  for(const side of [-1,1]){const c=colors[side>0?1:0];
   if(!vault){
   B(l.steel,side*(map.w+.2),.67,0,.4,1.34,map.d*2);B(l.trim,side*(map.w+.2),1.36,0,.44,.06,map.d*2);B(l.steel,0,.67,side*(map.d+.2),map.w*2+.8,1.34,.4);B(c,0,1.36,side*(map.d+.2),map.w*2+.8,.06,.44,.45);
   for(let z=-map.d+1;z<=map.d-1;z+=3.6){B(l.trim,side*(map.w+.44),.75,z,.10,1.5,.12);B(l.accent,side*(map.w+.47),1.45,z,.13,.07,.22,.55)}
   }
   if(vault){
   }else if(l.architecture==='yard'){
    for(let i=0;i<6;i++){let z=-map.d+2+i*(map.d*2-4)/5;B(l.steel,side*(map.w+5),2.1,z,5,4.2,3.3);B(l.trim,side*(map.w+2.46),2.1,z,.1,3.6,2.8);B(l.accent,side*(map.w+2.4),3.8,z,.06,.09,2.4,.35);B(l.steel,side*(map.w+8),6.5,z,.5,13,.5)}
   }else{
    if(l.architecture==='sky')for(let i=0;i<9;i++){let z=-map.d-8+i*7,h=8+(i*7+(side+1)*3)%19;B(l.steel,side*(map.w+9),h/2-8,z,5,h,5);for(let j=0;j<4;j++)B(l.trim,side*(map.w+6.47),h-9-j*1.8,z,.035,.09,3.3,.05)}
    if(l.architecture==='sky')B(l.steel,side*(map.w+3),-2,0,2,4,map.d*2+4);
   }
  }
  // Switchyard: container stacks and a gantry crane silhouette beyond both end lines.
  if(l.architecture==='yard'){const box=[0xb5482f,0x2f7f8c,0xd9a23a,0x3d5f9e,0x8a8f98,0x6b3a2a];for(const side of [-1,1]){for(let i=0;i<7;i++){const x=-map.w+4+i*((map.w*2-8)/6),stack=1+((i+(side>0?3:0))%3);for(let k=0;k<stack;k++)B(box[(i*2+k+(side>0?1:0))%box.length],x,2.2+k*2.5,side*(map.d+14),5.6,2.4,2.4,0)}
    B(l.steel,-map.w-3,10,side*(map.d+22),1.1,20,1.1);B(l.steel,map.w+3,10,side*(map.d+22),1.1,20,1.1);B(l.steel,0,20,side*(map.d+22),map.w*2+8,1.2,1.6);B(l.accent,0,19.2,side*(map.d+22),map.w*2+6,.14,.3,.7);B(l.steel,map.w*.25,15,side*(map.d+22),.18,9,.18);B(box[(side+3)%box.length],map.w*.25,10,side*(map.d+22),5,2.2,2.2)}}
  if(l.architecture==='yard')for(const side of [-1,1]){B(l.trim,0,9,side*(map.d+6),map.w*2+14,.5,.6);B(l.accent,0,8.65,side*(map.d+6),map.w*2+10,.08,.2,.6)}
  if(l.architecture==='sky')for(const side of [-1,1])for(let x=-map.w-10;x<=map.w+10;x+=7){const height=8+Math.abs(x*3%17);B(l.steel,x,height/2-6,side*(map.d+12),4,height,5);B(l.trim,x,height-6,side*(map.d+12),4,.07,.1,.05)}
  // Signature venue architecture, outside the playable bounds: no collision changes.
  for(const side of [-1,1]){
   if(vault){
   }else if(l.architecture==='yard'){
    for(let z=-map.d;z<=map.d;z+=9){B(0x242734,side*(map.w+7),5.6,z,4.5,2.8,5);for(let j=-2;j<=2;j++)B(l.trim,side*(map.w+4.72),5.6,z+j*.8,.08,2.4,.05);B(l.accent,side*(map.w+4.65),4.3,z,.08,.1,4.7,.6)}
    B(l.steel,side*(map.w+9),10,0,.55,20,.55);B(l.trim,side*(map.w+7),19,0,7,.45,.45);for(let k=0;k<4;k++)B(l.accent,side*(map.w+8),5+k*4,0,.7,.1,.7,.45);
   }else if(l.architecture==='sky'){
    for(let j=0;j<9;j++){let z=-map.d-8+j*8,h=12+(j*11+(side+1)*4)%25;B(0x172d42,side*(map.w+17),h/2-12,z,6,h,6);for(let k=0;k<5;k++)B(l.accent,side*(map.w+13.95),h-13-k*2,z,.04,.075,4,.16)}
    B(l.accent,side*(map.w+1.4),-.9,0,.10,.09,map.d*2+1,.75);
   }
  }
  // New venues: architecture is outside the collision plane. All playable geometry derives from MAPS.
  for(const side of [-1,1]){
   if(l.architecture==='rebound'){
    // Parking Deck: concrete columns with hazard bands, parked cars bay by bay, fluorescent tubes and bay numbers.
    const cars=[0xb5482f,0x2f7f8c,0xd9a23a,0x3d5f9e,0x8a8f98,0xe8e8e8];
    for(let z=-map.d;z<=map.d;z+=4){B(l.steel,side*(map.w+1.5),4,z,1.6,8,3.7);B(0xe8c23a,side*(map.w+.62),.9,z,.08,.7,1.5,.2);B(l.accent,side*(map.w+.65),4.6,z,.06,3.8,.15,.55)}
    B(l.trim,side*(map.w+1.5),8.2,0,1.7,.5,map.d*2+4);
    for(let z=-map.d+2;z<=map.d-2;z+=5){const c=cars[(Math.abs(z)+(side>0?2:0))%cars.length];B(c,side*(map.w+6.2),.55,z,2.2,.9,4.4);B(0x1a232b,side*(map.w+6.2),1.25,z+.2,1.9,.6,2.2);B(0xfff2c8,side*(map.w+5.05),.7,z-1.9,.1,.16,.5,.9);B(0xff4a4a,side*(map.w+5.05),.7,z+1.9,.1,.16,.5,.7)}
    for(let z=-map.d;z<=map.d;z+=5){B(0xcfffe0,side*(map.w+3),7.6,z,.2,.12,3.4,1.1);B(l.trim,side*(map.w+9.4),.02,z,.12,.02,4.2)}
   }else if(l.architecture==='apex'){
    // Trampoline park: padded wall panels, foam-cube pits, wall hoops and string lights.
    const pad=[0xff4fa3,0x2fd1ff,0xffd23a,0x7a5cff];
    for(let z=-map.d+2,i=0;z<=map.d-2;z+=4,i++){B(pad[i%4],side*(map.w+.9),2.1,z,.7,4.2,3.8);B(0xffffff,side*(map.w+.52),4.25,z,.06,.12,3.8,.2)}
    for(let z=-map.d;z<=map.d;z+=9){B(l.steel,side*(map.w+3),7,z,1.2,14,1.2);B(0xffd23a,side*(map.w+2.3),1.2,z,.1,2.4,1.25);B(l.accent,side*(map.w+2.3),8,z,.10,8,.18,.7);B(l.trim,side*(map.w+4),13,z,4,.45,2.3)}
    for(let z=-map.d+2;z<=map.d-2;z+=2.2)for(let q=0;q<4;q++)B(pad[(Math.abs(Math.round(z))+q)%4],side*(map.w+6.5+q*1.9),.45+((z*7+q)%3)*.12,z,1.7,.9,2);
    B(0xf2f6ff,side*(map.w+4.8),5.2,0,.1,2.2,2.4);B(0xff8a3a,side*(map.w+4.4),4.1,0,.9,.1,.9,.2);
    for(let z=-map.d;z<=map.d;z+=3)B(pad[Math.abs(Math.round(z/3))%4],side*(map.w+4),12.1,z,.22,.22,.22,1.4);
    B(l.steel,side*(map.w+4),11,0,1,.9,map.d*2+5);B(l.accent,side*(map.w+3.4),10.65,0,.08,.12,map.d*2+5,.7);
   }else if(l.architecture==='crossline'){
    // Hotel Lobby: marble pillars with brass bands, plant planters, a chandelier line and a reception desk at each end.
    for(let z=-map.d;z<=map.d;z+=5){B(0xe9e2d6,side*(map.w+2.6),4.5,z,1.9,9,1.9);B(0xd2a24a,side*(map.w+1.55),1.1,z,.12,.5,2.1,.35);B(0xd2a24a,side*(map.w+1.55),7.6,z,.12,.5,2.1,.35);B(0x3f7a52,side*(map.w+1.6),.7,z+2.5,.9,1.2,.9);B(0x2c5a3b,side*(map.w+1.6),1.6,z+2.5,1.2,.9,1.2)}
    B(0x1b1410,side*(map.w+5),5,0,.5,10,map.d*2+8);B(0xd2a24a,side*(map.w+4.7),9.6,0,.2,.3,map.d*2+8,.5)
   }
  }
  if(l.architecture==='rebound')for(let z=-map.d;z<=map.d;z+=5)B(l.trim,0,8.5,z,map.w*2+4,.4,.5);
  if(l.architecture==='crossline'){for(const z of [-map.d*.55,0,map.d*.55]){R(0xffe2a8,0,9.5,z,2.6,.9);B(0xffe2a8,0,9,z,.12,1.4,.12,.9);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;B(0xfff0c8,Math.cos(a)*1.6,8.4,z+Math.sin(a)*1.6,.18,.5,.18,1.2)}}
   for(const side of [-1,1]){B(0x2a1d14,0,.8,side*(map.d+4),9,1.6,1.6);B(0xd2a24a,0,1.65,side*(map.d+4),9.2,.12,1.8,.4);for(let i=0;i<7;i++)B(0xe9e2d6,side>0?-5+i*1.7:-5+i*1.7,.2+i*.25,side*(map.d+9+i*.7),9,.3,.9)}}
  if(l.architecture==='apex')for(const z of [-map.d-2,map.d+2]){B(l.steel,0,14,z,map.w*2+8,.8,1);B(l.accent,0,13.5,z,map.w*2+6,.13,.18,.8)}
  for(let z=-map.d+2;z<map.d;z+=2)for(const side of [-1,1])B(l.trim,side*(map.w-1.6),.023,z,.36,.018,.035,.12);
  const roof=i=>i[0]==='box'&&i[3]>=8&&Math.abs(i[2])<.1&&i[5]>=map.w*2;batch(arena,items.filter(i=>!roof(i)));const before=arena.children.length;batch(arena,items.filter(roof));overhead=arena.children.slice(before);// Open-air stadium: Launch Court's vault shell, ribs, truss and louvre are removed so the sun and sky light the bowl.
  if(launch)for(const o of launch.overhead)o.visible=false;if(pmrem&&!matrix){try{const env=buildEnvScene(T,l.architecture,colors);envTex?.dispose();envTex=pmrem.fromScene(env.scene,.04).texture;scene.environment=envTex;scene.environmentIntensity=env.intensity;env.dispose()}catch{}}
  {const token=++propToken,layout=matrix?[]:propLayout(l.architecture,map);if(layout.length)loadPropAtlas().then(atlas=>{if(!atlas||token!==propToken)return;try{const pr=buildProps(T,atlas,layout,{toonRamp});arena.add(pr.group);courtResources.push(pr);propsGroup=pr.group;applyDetail()}catch(e){console.warn('props',e)}})}
  const setBuilder=venueSetFor(l.architecture);if(setBuilder&&!matrix){const set=setBuilder(T,{arena,map,colors,surface});courtResources.push(set,addContactAO(T,arena,map,{strength:.55}));venueFx=set.fx;overhead.push(...set.overhead);lightScale=set.lightScale;fillScale=set.lightScale}
  // Low-cost spectator silhouettes outside the collision boundaries. Two instanced meshes.
  const seats=vault?launch.crowd.map(q=>({...q})):[];const flags=[];
  // Open venues: raked bleachers behind both end lines, fans packed shoulder to shoulder; home/away sections lean to team colours.
  if(!vault){const rows=l.architecture==='crossline'?2:4,benchM=mat(0xe8ecf0,0,0),riserM=mat(0x3a4152,0,0);const FAN=[0xffffff,0xf4d35e,0x2b2d42,0xef476f,0x06d6a0,0x118ab2,0xff9f1c,0x8338ec,0xe5e5e5,0x3a86ff,0xfb5607,0x1b1b1b];
   for(const side of [-1,1]){const team=side<0?0:1;for(let r=0;r<rows;r++){const z=side*(map.d+2.2+r*.9),y=.85+r*.55;{const bench=new T.Mesh(roundedBox(T,map.w*2-1,.12,.7,.04,1),benchM);bench.position.set(0,y-.62,z+side*.12);const riser=new T.Mesh(new T.BoxGeometry(map.w*2-1,Math.max(.05,y-.62),.72),riserM);riser.position.set(0,(y-.62)/2,z+side*.12);bench.receiveShadow=riser.receiveShadow=true;arena.add(bench,riser);courtResources.push({dispose(){bench.geometry.dispose();riser.geometry.dispose()}})}
     for(let x=-map.w+1+(r%2)*.34;x<map.w-1;x+=.68){const i=seats.length,h=Math.abs(Math.sin(x*12.9898+r*78.233+side*4.1)*43758.5453)%1;if(h<.08)continue;seats.push({x,y,z,phase:i*2.39996,c:h<.42?colors[team]:FAN[Math.floor(h*977)%FAN.length]})}}
    for(let k=0;k<6;k++){const x=-map.w+2+k*(map.w*2-4)/5,z=side*(map.d+2.2+rows*.9+.3),poleH=2.4+rows*.55;{const pole=new T.Mesh(new T.CylinderGeometry(.03,.03,poleH,6),benchM);pole.position.set(x,poleH/2,z);arena.add(pole);courtResources.push({dispose(){pole.geometry.dispose()}})}const fg=new T.Mesh(new T.PlaneGeometry(1.4,.8,8,1),new T.MeshToonMaterial({color:k%2?colors[team]:0xffffff,side:T.DoubleSide,gradientMap:toonRamp}));fg.geometry.translate(.7,0,0);fg.position.set(x,poleH-.45,z);fg.rotation.y=side<0?0:Math.PI;fg.userData.base=fg.geometry.attributes.position.array.slice();fg.userData.phase=k*1.7+side;arena.add(fg);flags.push(fg);courtResources.push({dispose(){fg.geometry.dispose();fg.material.dispose()}})}}}
  const torsoCrowd=new T.InstancedMesh(geo.taper,mat(0xffffff,0,.05),seats.length),headCrowd=new T.InstancedMesh(geo.sphere,mat(0xffffff,0,.02),seats.length);if(seats.length){const cc=new T.Color(),sk=[0xf1c9a5,0xd9a47c,0xb97c55,0x8d5a3b,0x5e3b27,0xe8b896],hc=new T.Color();seats.forEach((q,i)=>{cc.set(q.c);torsoCrowd.setColorAt(i,cc);const lit=(cc.r+cc.g+cc.b)/3;hc.set(sk[(i*7+(i>>3))%sk.length]).multiplyScalar(Math.min(1.5,.4+1.8*lit));headCrowd.setColorAt(i,hc)});torsoCrowd.instanceColor.needsUpdate=true;headCrowd.instanceColor.needsUpdate=true}torsoCrowd.frustumCulled=headCrowd.frustumCulled=false;arena.add(torsoCrowd,headCrowd);crowd={seats,torsoCrowd,headCrowd,flags,real:null};updateVenue(0,0,true);
  // Swap the capsule placeholders for real modelled fans once the CC0 crowd atlas has loaded (async, cached).
  {const token=++crowdToken,cr=crowd;loadCrowdAtlas().then(atlas=>{if(!atlas||token!==crowdToken||crowd!==cr||!seats.length)return;try{const real=buildCrowd(T,atlas,seats,{toonRamp});arena.add(real.group);courtResources.push(real);cr.real=real;applyDetail();torsoCrowd.visible=headCrowd.visible=false;crowdAt=-Infinity}catch(e){console.warn('crowd',e)}})}
  const net=[];function line(x1,y1,z1,x2,y2,z2){net.push(x1,y1,z1,x2,y2,z2)}
  const netTop=l.architecture==='apex'?10.5:7.1;netMaterial.opacity=vault?.1:.22;
  for(const side of [-1,1]){for(let y=1.55;y<=netTop;y+=.95){line(side*map.w,y,-map.d,side*map.w,y,map.d);line(-map.w,y,side*map.d,map.w,y,side*map.d)}
   for(let z=-map.d;z<=map.d;z+=2.5)line(side*map.w,1.4,z,side*map.w,netTop,z);
   for(let x=-map.w;x<=map.w;x+=2.5)line(x,1.4,side*map.d,x,netTop,side*map.d)}
  const netGeo=new T.BufferGeometry();netGeo.setAttribute('position',new T.Float32BufferAttribute(net,3));const courtNet=new T.LineSegments(netGeo,netMaterial);courtNet.userData.courtNet=true;arena.add(courtNet);
  displays=createVenueDisplays(T,arena,map,index,mediaConfig,launch?.layout);
  for(const side of [-1,1]){const light=new T.PointLight(vault?colors[side>0?1:0]:l.accent,12,Math.max(map.w,map.d)*1.35,2);if(vault)light.position.set(0,7,side*(map.d-2));else light.position.set(side*(map.w-.5),6,side*map.d*.55);arena.add(light);fillLights.push(light)}
  return l
 }
 // Thin the fog instead of removing it: toggling scene.fog recompiles every material program (a visible hitch / blank frame).
 function setOverview(active){for(const o of overhead)o.visible=!active;scene.fog=venueFog;if(venueFog){venueFog.userData??={};const u=venueFog.userData;if(u.near===undefined){u.near=venueFog.near;u.far=venueFog.far;u.density=venueFog.density}if(venueFog.isFogExp2)venueFog.density=active?0:u.density;else{venueFog.near=active?1e4:u.near;venueFog.far=active?2e4:u.far}}}
 function updateBroadcast(s,reduced=false){venueFx?.update(s,reduced,fxClock());displays?.update(s,reduced,matrix,performance.now()/1000);if(gridMesh){const t=(performance.now()-gridStart)/1000;gridMesh.material.opacity=matrix?(t<3?1-t/3*.78:.22+.05*Math.sin(t*2)):0;gridMesh.visible=matrix}for(const light of fillLights)light.intensity=12+(reduced?0:(s.slow>0?6:s.clock<=15?8:0))}
 function updateVenue(time,energy=0,reduced=false){if(skyUniforms&&!reduced)skyUniforms.time.value=performance.now()/1000;if(venueFx)energy+=venueFx.energy;if(!crowd||time-crowdAt<.083&&time>=crowdAt)return;crowdAt=time;const {seats,torsoCrowd,headCrowd}=crowd;if(crowd.real){crowd.real.update(time,energy,reduced);for(const f of reduced?[]:crowd.flags||[]){const p=f.geometry.attributes.position,b=f.userData.base;for(let j=0;j<p.count;j++){const x=b[j*3];p.array[j*3+2]=Math.sin(x*3.2-time*(5+energy*4)+f.userData.phase)*.14*x}p.needsUpdate=true}return}for(let i=0;i<seats.length;i++){const s=seats[i],bob=reduced?0:Math.sin(time*(2+energy*3)+s.phase)*(.015+energy*.065),tilt=reduced?0:Math.sin(time*2+s.phase)*energy*.10;temp.position.set(s.x,s.y+bob,s.z);temp.rotation.set(0,0,tilt);temp.scale.set(.20,.38,.15);temp.updateMatrix();torsoCrowd.setMatrixAt(i,temp.matrix);temp.position.y=s.y+.28+bob;temp.scale.set(.12,.13,.12);temp.updateMatrix();headCrowd.setMatrixAt(i,temp.matrix)}torsoCrowd.instanceMatrix.needsUpdate=headCrowd.instanceMatrix.needsUpdate=true;
  // Flags ripple: a travelling wave along the fly end, stronger when the crowd is excited.
  if(!reduced)for(const f of crowd.flags||[]){const p=f.geometry.attributes.position,b=f.userData.base;for(let j=0;j<p.count;j++){const x=b[j*3];p.array[j*3+2]=Math.sin(x*3.2-time*(5+energy*4)+f.userData.phase)*.14*x}p.needsUpdate=true}}
 function limb(parent,x,y,z,c,base,length,width){
  const g=group(parent,x,y,z);part(g,'sphere',base,0,0,0,width*.56,width*.56,width*.56);
  part(g,'taper',c,0,-length*.47,0,width*.51,length*.88,width*.50);
  part(g,'cylinder',base,0,-length*.82,0,width*.47,length*.14,width*.47);
  return g
 }
 function model(a){
  const root=group(players),body=group(root),c=colors[a.team],base=dark[a.team],white=0xdde7ec,ink=0x111b2a,profile=a.ai?.profile??5,build=[.91,.94,.97,1.12,1.05,1][profile]||1;
  body.scale.x=build;
  // Fitted athletic suit, tapered torso, shoulder guards and segmented boots.
  part(body,'sphere',base,0,.83,0,.29,.19,.19);
  const torso=part(body,'taper',base,0,1.10,0,.32,.62,.19);torso.rotation.z=Math.PI;
  part(body,'sphere',c,0,1.31,.015,.32,.16,.20,.12);
  box(body,white,0,1.28,.192,.24,.045,.028);for(let i=0;i<1+profile%3;i++)box(body,c,(i-(profile%3)/2)*.065,1.14,.194,.04,.14,.025,.12);
  part(body,'cylinder',ink,0,1.43,0,.115,.14,.115);
  const head=part(body,'sphere',white,0,1.66,0,.23,.255,.22);
  part(body,'sphere',ink,0,1.65,.09,.218,.153,.168);box(body,c,0,1.66,.248,.27,.048,.035,.5);
  part(body,'sphere',base,-.19,1.64,0,.064,.13,.09);part(body,'sphere',base,.19,1.64,0,.064,.13,.09);
  const legs=[limb(body,-.16,.80,0,base,ink,.36,.225),limb(body,.16,.80,0,base,ink,.36,.225)];
  const knees=legs.map(l=>limb(l,0,-.35,0,base,c,.32,.19));
  const feet=knees.map(leg=>{const foot=group(leg,0,-.29,0);part(foot,'sphere',white,0,-.02,.075,.12,.09,.21);box(foot,ink,0,-.08,.075,.22,.045,.36);box(leg,c,0,-.23,.08,.10,.12,.08,.08);return foot});
  const arms=[limb(body,-.34,1.35,0,c,base,.28,.19),limb(body,.34,1.35,0,c,base,.28,.19)];
  const elbows=arms.map(l=>limb(l,0,-.27,0,base,white,.23,.155));
  for(const e of elbows)part(e,'sphere',ink,0,-.24,0,.088,.10,.088);
  const ball=group(elbows[1],0,-.29,.08);part(ball,'sphere',c,0,0,0,.13,.13,.13,.35).material=ballMaterial(T,c);const seam=part(ball,'ring',white,0,0,0,.132,.132,.132,.1);seam.rotation.y=Math.PI/2;
  const ring=part(root,'ring',c,0,.035,0,.48,.48,.48,.35);ring.rotation.x=-Math.PI/2;
  const shadow=part(root,'cylinder',0x101926,0,.016,0,.36,.009,.27);
  // Keep the leg rig independent of manual torso bend; move upper pieces to a hip pivot.
  const upper=group(body,0,.83,0);for(const child of [...body.children]){if(child===upper||legs.includes(child)||child.position.y<.9)continue;body.remove(child);upper.add(child);child.position.y-=.83}
  const wake=group(root);for(const side of [-1,1])box(wake,c,side*.20,.12,-.8,.045,.045,1.45,.75);wake.visible=false;
  shadowable(root,true);return {root,body,upper,head,torso,legs,knees,feet,arms,elbows,ball,ring,shadow,base,wake}
 }
 const armTarget=new T.Vector3(),armDir=new T.Vector3(),elbowDir=new T.Vector3(),armDown=new T.Vector3(0,-1,0),armQ=new T.Quaternion(),elbowQ=new T.Quaternion(),inverseArm=new T.Quaternion();
 function alignRelease(m,a){if(a.release<=.16)return;const j=a.shoulder===-1?0:1,arm=m.arms[j],elbow=m.elbows[j],origin=releasePoint(a);armTarget.set(origin.x,origin.y,origin.z);arm.parent.worldToLocal(armTarget);const shoulder=arm.position.toArray(),solved=solveReach(shoulder,armTarget.toArray(),[j===0?-1:1,-.5,.2]);armDir.fromArray(solved.elbow).sub(arm.position).normalize();armQ.setFromUnitVectors(armDown,armDir);inverseArm.copy(armQ).invert();elbowDir.fromArray(solved.hand).sub(armTarget.fromArray(solved.elbow)).normalize().applyQuaternion(inverseArm);elbowQ.setFromUnitVectors(armDown,elbowDir);const weight=Math.min(1,(a.release-.16)/.10);arm.quaternion.slerp(armQ,weight);elbow.quaternion.slerp(elbowQ,weight)}
 function updateAthlete(m,a,pose,time,reduced=false){
  m.root.visible=a.dead<=0&&!a.eliminated;m.root.position.set(a.x,a.y,a.z);m.root.rotation.y=a.yaw;
  m.body.rotation.set(pose.arch,pose.twist,pose.lean);m.body.position.y=pose.drop;m.upper.rotation.set(pose.upperArch||0,0,pose.upperLean||0);
  for(let j=0;j<2;j++){m.legs[j].rotation.x=pose.legs[j];m.legs[j].rotation.z=pose.hipSpread?.[j]||0;m.knees[j].rotation.x=pose.knees[j];m.feet[j].rotation.x=pose.feet?.[j]||0;m.arms[j].rotation.x=pose.arms[j];m.arms[j].rotation.z=pose.spread[j];m.elbows[j].rotation.x=pose.elbows[j]}
  alignRelease(m,a);const hand=m.elbows[a.shoulder===-1?0:1];if(m.ball.parent!==hand){hand.add(m.ball);m.ball.position.set(0,-.29,.08)}m.ball.visible=a.hold;m.ball.rotation.z=time*2;m.torso.material=mat(a.flash>0?0xffffff:m.base,a.flash>0?.25:0);const height=Math.max(0,a.y-(a.groundY||0));m.ring.position.y=-height+.035;m.shadow.position.y=-height+.016;const k=1+Math.min(1,height*.12);m.ring.scale.set(.48*k,.48*k,.48*k);const speed=Math.hypot(a.vx,a.vz);m.wake.visible=!reduced&&(a.evade>0||a.motionTime>0)&&speed>2;m.wake.rotation.y=Math.atan2(a.vx,a.vz)-a.yaw;m.wake.scale.z=Math.min(1.7,speed/7);
 }
 const projectilePool=new RenderPool(48);
 function projectile(b){const key=projectileKey(b),m=projectilePool.acquire(key,()=>makeProjectile(b));m.key=key;projectiles.add(m.g);m.g.visible=true;return m}
 function releaseProjectile(m){projectiles.remove(m.g);m.g.visible=false;projectilePool.release(m.key,m)}
 function makeProjectile(b){
  const g=new T.Group(),orb=group(g),c=colors[b.team]??0xffffff;
  part(orb,'sphere',c,0,0,0,.13,.13,.13,.7).material=ballMaterial(T,c);part(orb,'ring',0xe7f4ff,0,0,0,.131,.131,.131,.25);
  const stripe=part(orb,'ring',c,0,0,0,.134,.134,.134,.85);stripe.rotation.y=Math.PI/2;
  const accent=b.pass?0x9bffc9:[0xdff5ff,0xd9b2ff,0xffd28c,0xa1f4c6,0xffa9bb][b.kind]||0xffffff;const band=part(orb,'ring',accent,0,0,0,.137,.137,.137,.65);band.rotation.x=Math.PI/2;
  if(b.counter){const halo=part(orb,'ring',0xffe4a4,0,0,0,.19,.19,.19,.9);halo.rotation.z=Math.PI/4}
  const trail=part(g,'cylinder',b.pass?0x9bffc9:c,0,0,0,.03,1,.03,.65);const marker=part(g,'ring',c,0,0,0,.34,.34,.34,.55);marker.rotation.x=-Math.PI/2;marker.visible=false;
  const core=part(g,'cylinder',0xe7f4ff,0,0,0,.014,1,.014,.8);
  return {g,orb,trail,core,marker}
 }
 const v=new T.Vector3(),up=new T.Vector3(0,1,0);
 function updateProjectile(m,b,time){
  // Loose balls stay true to scale; a floor ring pulses under them so they read from the far end of the court.
  if(b.loose){m.g.position.set(b.x,.13,b.z);m.trail.visible=false;m.core.visible=false;m.g.scale.setScalar(1);m.orb.rotation.set(0,time*.6,0);m.marker.visible=true;m.marker.position.y=-.115;m.marker.scale.setScalar(1+.12*Math.sin(time*4+b.id));return}
  m.trail.visible=true;m.core.visible=true;m.marker.visible=false;m.g.scale.setScalar(1);
  m.g.position.set(b.x,b.y,b.z);v.set(b.vx,b.vy,b.vz);const length=trailLength(b.kind,v.length(),b.counter)*(b.pass?.78:1)*trailBoost;if(v.lengthSq()<1e-8)v.set(0,1,0);else v.normalize();
  for(const [o,f] of [[m.trail,1],[m.core,.65]]){o.position.copy(v).multiplyScalar(-length*f/2-.12);o.scale.y=length*f;o.quaternion.setFromUnitVectors(up,v)}
  m.orb.rotation.set(time*(THROW_LOOKS[b.kind]?.spin||10),time*(b.spin||0)*8,b.spin||0);
 }
 // One pooled point cloud and bounded ring pool; no new meshes during effect frames.
 const count=160,positions=new Float32Array(count*3),rgb=new Float32Array(count*3),particleGeo=new T.BufferGeometry(),particles=Array.from({length:count},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,g:0,b:0,total:1}));
 particleGeo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));particleGeo.setAttribute('color',new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage));
 const points=new T.Points(particleGeo,new T.PointsMaterial({size:.11,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));points.frustumCulled=false;scene.add(points);
 const rings=Array.from({length:12},()=>{const o=new T.Mesh(geo.ring,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}));o.visible=false;scene.add(o);return {o,age:0,life:0}});
 let cursor=0,ringCursor=0;
 // Snowballz-style impact debris: lit chunky shards that tumble and bounce on the floor, plus soft dust puffs. Pooled instances.
 const DEB=180,PUF=36,debGeo=new T.IcosahedronGeometry(1,0),pufGeo=new T.IcosahedronGeometry(1,1),debMat=new T.MeshToonMaterial({color:0xffffff,gradientMap:toonRamp}),pufMat=new T.MeshToonMaterial({color:0xffffff,gradientMap:toonRamp,transparent:true,opacity:.85,depthWrite:false});
 const debris=new T.InstancedMesh(debGeo,debMat,DEB),puffs=new T.InstancedMesh(pufGeo,pufMat,PUF);debris.frustumCulled=puffs.frustumCulled=false;debris.castShadow=true;scene.add(debris,puffs);
 const deb=Array.from({length:DEB},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,sp:0,s:0})),puf=Array.from({length:PUF},()=>({life:0,total:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:0}));let debCursor=0,pufCursor=0;const dm=new T.Matrix4(),dq=new T.Quaternion(),de=new T.Euler(),dv=new T.Vector3(),ds=new T.Vector3(),dc=new T.Color();
 for(let i=0;i<DEB;i++){debris.setColorAt(i,dc.set(0xffffff));debris.setMatrixAt(i,dm.makeScale(0,0,0))}for(let i=0;i<PUF;i++)puffs.setMatrixAt(i,dm.makeScale(0,0,0));
 function spray(type,e){const strong=type==='hit'||type==='damage',n=strong?16:type==='catch'?10:type==='land'?6:0;if(!n)return;const base=new T.Color(type==='damage'?0xff5376:type==='catch'?0x7cf0a9:type==='land'?0xc9d3dc:0xffd27a);
  for(let i=0;i<n;i++){const d=deb[debCursor%DEB],idx=debCursor++%DEB,a=Math.random()*Math.PI*2,sp=(strong?3.2:2)+Math.random()*3;Object.assign(d,{life:.9+Math.random()*.6,x:e.x,y:Math.max(.1,e.y),z:e.z,vx:Math.cos(a)*sp,vy:1.8+Math.random()*(strong?4.2:2.5),vz:Math.sin(a)*sp,rx:Math.random()*6,ry:Math.random()*6,sp:4+Math.random()*10,s:.035+Math.random()*(strong?.06:.04)});debris.setColorAt(idx,dc.copy(i%3?base:new T.Color(0xffffff)))}
  debris.instanceColor.needsUpdate=true;const np=strong?5:3;for(let i=0;i<np;i++){const p=puf[pufCursor%PUF];pufCursor++;const a=Math.random()*Math.PI*2;Object.assign(p,{life:.55+Math.random()*.25,total:.7,x:e.x,y:Math.max(.2,e.y),z:e.z,vx:Math.cos(a)*1.2,vy:.6+Math.random(),vz:Math.sin(a)*1.2,s:.18+Math.random()*.14})}}
 function updateDebris(dt){for(let i=0;i<DEB;i++){const d=deb[i];if(d.life<=0)continue;d.life-=dt;d.vy-=12*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.y<d.s){d.y=d.s;d.vy=Math.abs(d.vy)*.35;d.vx*=.7;d.vz*=.7;d.sp*=.7}d.rx+=d.sp*dt;d.ry+=d.sp*.7*dt;const k=d.life>.2?1:Math.max(0,d.life/.2);debris.setMatrixAt(i,dm.compose(dv.set(d.x,d.y,d.z),dq.setFromEuler(de.set(d.rx,d.ry,0)),ds.setScalar(d.life>0?d.s*k:0)))}debris.instanceMatrix.needsUpdate=true;
  for(let i=0;i<PUF;i++){const p=puf[i];if(p.life<=0){puffs.setMatrixAt(i,dm.makeScale(0,0,0));continue}p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=.94;p.vz*=.94;const t=1-Math.max(0,p.life)/p.total,sc=p.life>0?p.s*(1+t*2.2)*(1-t*t):0;puffs.setMatrixAt(i,dm.compose(dv.set(p.x,p.y,p.z),dq.identity(),ds.setScalar(sc)))}puffs.instanceMatrix.needsUpdate=true}
 function resetEffects(){for(const d of deb)d.life=0;for(const p of puf)p.life=0;for(const p of particles)p.life=0;for(const r of rings){r.life=0;r.o.visible=false}particleGeo.setDrawRange(0,0)}
 function burst(type,e,reduced=false){
  if(!Number.isFinite(e.x)||!Number.isFinite(e.y)||!Number.isFinite(e.z))return;if(!reduced)spray(type,e);
  const c=new T.Color(type==='damage'?0xff657c:type==='near'?0x85edff:type==='catch'?0x8ef8bf:type==='bounce'||type==='land'?0xa4bbd4:0xffe5a0),n=reduced?5:type==='hit'?22:type==='near'?15:10;
  for(let i=0;i<n;i++){const p=particles[cursor++%count],a=i*2.39996+cursor*.23,vy=.8+(i%4)*.65,speed=1.8+(i%5)*.7;Object.assign(p,{x:e.x,y:e.y,z:e.z,vx:Math.cos(a)*speed,vy,vz:Math.sin(a)*speed,life:.32+(i%4)*.06,total:.32+(i%4)*.06,r:c.r,g:c.g,b:c.b})}
  if(!reduced){const r=rings[ringCursor++%rings.length];r.age=0;r.life=.42;r.o.position.set(e.x,e.y,e.z);r.o.rotation.set(type==='bounce'||type==='land'?-Math.PI/2:0,0,0);r.o.material.color.copy(c);r.o.visible=true}
 }
 function updateEffects(dt){updateDebris(dt);let n=0;for(const p of particles){if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=5*dt;const alpha=p.life/p.total;const i=n*3;positions[i]=p.x;positions[i+1]=p.y;positions[i+2]=p.z;rgb[i]=p.r*alpha;rgb[i+1]=p.g*alpha;rgb[i+2]=p.b*alpha;n++}particleGeo.setDrawRange(0,n);particleGeo.attributes.position.needsUpdate=true;particleGeo.attributes.color.needsUpdate=true;
  for(const r of rings){if(!r.o.visible)continue;r.age+=dt;if(r.age>=r.life){r.o.visible=false;continue}const f=effectEnvelope(r.age,r.life);r.o.material.opacity=f.alpha*.8;r.o.scale.setScalar(f.scale)}
 }
 // Shadows: only athletes and cover cast; every solid surface receives. Ink hulls and glow cards never take part.
 function shadowable(root,cast,receive=true){root.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!m||m.side===T.BackSide||m.transparent)return;o.castShadow=cast||!!o.userData.cover;o.receiveShadow=receive})}
 let fxOverride=null;const fxClock=()=>fxOverride??performance.now()/1000;
 return {setTimeOfDay(v){todSetting=v||'signature'},setDetail(v){if(v===detail)return;detail=v;applyDetail()},get detail(){return detail},setTrailBoost(v){trailBoost=Math.max(1,Math.min(3,v))},get tod(){const t=LIGHT[todNow]||LIGHT.day;return todIndoor&&t.flood?{...t,flood:0}:t},get timeOfDay(){return todNow},attachRenderer(r){try{pmrem=new T.PMREMGenerator(r)}catch{}},get lightScale(){return lightScale},get fillScale(){return fillScale},get bloomStrength(){return bloom},roundStart(){venueFx?.roundStart(fxClock())},scoreReaction(team){venueFx?.reaction(team,fxClock())},setFxClock(v){fxOverride=v},shadowable,setMatrix(v){matrix=!!v},makeCourt,model,updateAthlete,projectile,updateProjectile,burst,updateEffects,resetEffects,updateVenue,updateBroadcast,releaseProjectile,setOverview}
}
