// Optional post chain: multisampled HDR render -> restrained bloom (only genuinely hot pixels: arch light bands, tubes, crystals) -> tone map.
// Disabled on the 'performance' quality tier and whenever the composer cannot be created; falls back to a plain render.
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
// A low-roughness specular spike can overflow the half-float target (Inf), and bloom's blur then spreads Inf/NaN over the
// whole frame, which shows as an intermittent blank view. Sanitise and clamp HDR before bloom so that can never happen.
const SanitizeShader={uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);bool bad=any(isnan(c))||any(isinf(c))||c.r!=c.r||c.g!=c.g||c.b!=c.b;gl_FragColor=bad?vec4(0.0,0.0,0.0,1.0):vec4(clamp(c.rgb,0.0,48.0),c.a);}'};
export function createPost(T,renderer,{strength=.32,radius=.55,threshold=.92}={}){
 let strength0=strength;let composer=null,bloom=null,rp=null,w=0,h=0,ratio=0,failed=false,enabled=true;
 function build(scene,camera){
  const size=renderer.getSize(new T.Vector2()),pr=renderer.getPixelRatio();
  const target=new T.WebGLRenderTarget(size.x*pr,size.y*pr,{type:T.HalfFloatType,samples:4});
  composer=new EffectComposer(renderer,target);composer.setPixelRatio(pr);composer.setSize(size.x,size.y);
  rp=new RenderPass(scene,camera);bloom=new UnrealBloomPass(new T.Vector2(size.x,size.y),strength0,radius,threshold);
  composer.addPass(rp);composer.addPass(new ShaderPass(SanitizeShader));composer.addPass(bloom);composer.addPass(new OutputPass());w=size.x;h=size.y;ratio=pr;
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
    rp.scene=scene;rp.camera=camera;composer.render();
   }catch(e){failed=true;renderer.render(scene,camera)}
  },
  setStrength(v){if(bloom)bloom.strength=v;strength=v},
  dispose(){composer?.dispose();composer=null}
 };
}
