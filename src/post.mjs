// Optional post chain: multisampled HDR render -> restrained bloom (only genuinely hot pixels: arch light bands, tubes, crystals) -> tone map.
// Disabled on the 'performance' quality tier and whenever the composer cannot be created; falls back to a plain render.
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {Pass,FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
// Cel + ink (Speedball Legends / Swish look): depth-based ink lines on silhouettes and creases, three soft tone bands,
// violet-tinted shade instead of black, and a touch of extra saturation for flat colour blocks. Lines thin out with distance
// so crowds and far architecture never turn to noise.
const CelInkShader={uniforms:{tDiffuse:{value:null},tDepth:{value:null},res:{value:null},near:{value:.1},far:{value:500},ink:{value:1},cel:{value:1}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform sampler2D tDepth;uniform vec2 res;uniform float near,far,ink,cel;varying vec2 vUv;
float lin(vec2 uv){float d=texture2D(tDepth,uv).x;float z=d*2.0-1.0;return 2.0*near*far/(far+near-z*(far-near));}
void main(){vec4 c=texture2D(tDiffuse,vUv);if(texture2D(tDepth,vUv).x>=.99999){gl_FragColor=c;return;}vec2 px=vec2(1.0)/res*max(1.0,res.y/820.0);
 float dc=lin(vUv),dl=lin(vUv-vec2(px.x,0.)),dr=lin(vUv+vec2(px.x,0.)),du=lin(vUv+vec2(0.,px.y)),dd=lin(vUv-vec2(0.,px.y));
 float sil=max(max(abs(dl-dc),abs(dr-dc)),max(abs(du-dc),abs(dd-dc)))/dc;
 float crease=(abs(dl+dr-2.0*dc)+abs(du+dd-2.0*dc))/dc;
 float e=max(smoothstep(.035,.08,sil),smoothstep(.012,.03,crease)*.8);
 e*=1.0-smoothstep(38.0,95.0,dc);
 float l=dot(c.rgb,vec3(.2126,.7152,.0722)),lp=pow(max(l,1e-4),1.0/2.2);
 float q=mix(.42,.74,smoothstep(.24,.3,lp));q=mix(q,1.0,smoothstep(.56,.62,lp));q=max(q,lp>.9?lp:0.0);
 float lq=mix(lp,q*max(lp,.55)*1.12,.5*cel);vec3 col=c.rgb*pow(lq/max(lp,1e-4),2.2);
 float shade=1.0-smoothstep(.22,.55,lp);col=mix(col,col*vec3(.84,.76,1.14),shade*.55*cel);
 float g=dot(col,vec3(.2126,.7152,.0722));col=max(mix(vec3(g),col,1.0+.16*cel),0.0);
 vec3 inkC=vec3(.07,.04,.1);col=mix(col,inkC*min(1.0,l*2.0+.2),e*.92*ink);
 gl_FragColor=vec4(col,c.a);}`};
class CelInkPass extends Pass{constructor(T){super();this.material=new T.ShaderMaterial(CelInkShader);this.uniforms=this.material.uniforms;this.uniforms.res.value=new T.Vector2(1,1);this.quad=new FullScreenQuad(this.material);this.camera=null}
 render(renderer,writeBuffer,readBuffer){const u=this.uniforms;u.tDiffuse.value=readBuffer.texture;u.tDepth.value=readBuffer.depthTexture;u.res.value.set(readBuffer.width,readBuffer.height);if(this.camera){u.near.value=this.camera.near;u.far.value=this.camera.far}renderer.setRenderTarget(this.renderToScreen?null:writeBuffer);this.quad.render(renderer)}
 dispose(){this.material.dispose();this.quad.dispose()}}
// A low-roughness specular spike can overflow the half-float target (Inf), and bloom's blur then spreads Inf/NaN over the
// whole frame, which shows as an intermittent blank view. Sanitise and clamp HDR before bloom so that can never happen.
const SanitizeShader={uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);bool bad=any(isnan(c))||any(isinf(c))||c.r!=c.r||c.g!=c.g||c.b!=c.b;gl_FragColor=bad?vec4(0.0,0.0,0.0,1.0):vec4(clamp(c.rgb,0.0,48.0),c.a);}'};
// Focus / bullet-time grade (key art Nm3): the world drains to cool greyscale with a vignette while time is dilated.
const GradeShader={uniforms:{tDiffuse:{value:null},amount:{value:0},pulse:{value:0}},vertexShader:SanitizeShader.vertexShader,
 // Bullet time: cool partial desaturation + vignette (amount), plus a near-miss impact (pulse): radial zoom smear and
 // chromatic split that fall off toward the centre so the athlete stays crisp.
 fragmentShader:'uniform sampler2D tDiffuse;uniform float amount;uniform float pulse;varying vec2 vUv;void main(){vec2 d=vUv-.5;float r=length(d);vec3 acc=vec3(0.);float k=pulse*.055*smoothstep(.08,.6,r);for(int i=0;i<8;i++){float t=float(i)/7.0;vec2 uv=vUv-d*k*t;acc.r+=texture2D(tDiffuse,uv+d*pulse*.012).r;acc.g+=texture2D(tDiffuse,uv).g;acc.b+=texture2D(tDiffuse,uv-d*pulse*.012).b;}vec4 c=vec4(acc/8.0,1.0);float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 g=mix(c.rgb,vec3(l)*vec3(.84,.96,1.16),.62*amount);g*=1.0+pulse*.12;float v=1.0-amount*.5*smoothstep(.25,.85,length(d*vec2(1.25,1.0)));gl_FragColor=vec4(g*v,1.0);}'};
export function createPost(T,renderer,{strength=.32,radius=.55,threshold=.92}={}){
 let strength0=strength,pulse=0,low=false,target=null;let composer=null,bloom=null,rp=null,grade=null,celInk=null,focus=0,w=0,h=0,ratio=0,failed=false,enabled=true;
 function build(scene,camera){
  const size=renderer.getSize(new T.Vector2()),pr=renderer.getPixelRatio();
  target=new T.WebGLRenderTarget(size.x*pr,size.y*pr,{type:T.HalfFloatType,samples:low?0:4});target.depthTexture=new T.DepthTexture(size.x*pr,size.y*pr,T.FloatType);
  composer=new EffectComposer(renderer,target);composer.setPixelRatio(pr);composer.setSize(size.x,size.y);
  rp=new RenderPass(scene,camera);bloom=new UnrealBloomPass(new T.Vector2(size.x,size.y),strength0,radius,threshold);
  bloom.enabled=!low;celInk=new CelInkPass(T);composer.addPass(rp);composer.addPass(celInk);composer.addPass(new ShaderPass(SanitizeShader));composer.addPass(bloom);grade=new ShaderPass(GradeShader);grade.enabled=false;composer.addPass(grade);composer.addPass(new OutputPass());w=size.x;h=size.y;ratio=pr;
 }
 return {
  get enabled(){return enabled&&!failed},
  set enabled(v){enabled=!!v},
  render(scene,camera){
   if(!enabled||failed){renderer.render(scene,camera);return}
   try{
    if(!composer)build(scene,camera);
    const size=renderer.getSize(new T.Vector2()),pr=renderer.getPixelRatio();
    if(size.x!==w||size.y!==h||pr!==ratio){composer.setPixelRatio(pr);composer.setSize(size.x,size.y);bloom.resolution.set(size.x,size.y);w=size.x;h=size.y;ratio=pr}
    rp.scene=scene;rp.camera=camera;if(celInk)celInk.camera=camera;if(grade){grade.uniforms.amount.value=focus;grade.uniforms.pulse.value=pulse;grade.enabled=focus>.003||pulse>.003}composer.render();
   }catch(e){failed=true;console.warn('post disabled',e?.message||e);renderer.render(scene,camera)}
  },
  setDetail(v){const l=v==='low';if(l===low)return;low=l;if(bloom)bloom.enabled=!l;if(composer){composer.dispose?.();composer=null}},setStrength(v){if(bloom)bloom.strength=v;strength=v},
  setFocus(v){focus=Math.max(0,Math.min(1,v))},setPulse(v){pulse=Math.max(0,Math.min(1,v))},
  dispose(){composer?.dispose();composer=null}
 };
}
