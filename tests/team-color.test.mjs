import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {accentMask,recolorPixel,applyTeamAccent,recolorForTeam,DEFAULT_KEY} from '../src/team-color.mjs';

const px=hex=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];
const hue=([r,g,b])=>{const mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);if(!d)return 0;const h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return h/6};
const CRIMSON=0xff5376;

test('accent mask selects the key colour and nothing else',()=>{
 assert.ok(accentMask(px(0x59dfff))>.95,'key colour is fully masked');
 assert.ok(accentMask(px(0x2aa6c9))>.9,'darker shade of the key hue is masked');
 for(const [name,hex] of Object.entries({slate:0x5b6677,black:0x15181f,white:0xf0f4f8,yellow:0xf2c230,skin:0xc68a62,orange:0xff7a1a,purple:0x7a3cc8,crimson:0xff5376}))
  assert.ok(accentMask(px(hex))<.05,`${name} is left alone`)
});

test('recolour swaps hue to the team colour and keeps shading',()=>{
 const bright=recolorPixel(px(0x59dfff),CRIMSON),shade=recolorPixel(px(0x1f7f95),CRIMSON);
 assert.ok(Math.abs(hue(bright)-hue(px(CRIMSON)))<.03,'bright pixel takes the team hue');
 assert.ok(Math.abs(hue(shade)-hue(px(CRIMSON)))<.03,'shaded pixel takes the team hue');
 assert.ok(Math.max(...shade)<Math.max(...bright)-.1,'darker input stays darker');
 const same=recolorPixel(px(0xf2c230),CRIMSON);
 same.forEach((c,i)=>assert.ok(Math.abs(c-px(0xf2c230)[i])<.01,'non-accent pixel is unchanged'))
});

test('cyan team keeps its own colour',()=>{
 const out=recolorPixel(px(0x59dfff),0x59dfff);
 out.forEach((c,i)=>assert.ok(Math.abs(c-px(0x59dfff)[i])<.06))
});

test('a custom key colour moves the zone',()=>{
 const key=0xff5376;
 assert.ok(accentMask(px(0xff5376),{key})>.95);
 assert.ok(accentMask(px(0x59dfff),{key})<.05)
});

test('materials: textured ones get per-material uniforms, untextured ones pass through, team-named ones recolour whole',()=>{
 const a=new T.MeshStandardMaterial({map:new T.Texture()}),b=a.clone();
 applyTeamAccent(T,a,CRIMSON);applyTeamAccent(T,b,0x59dfff);
 assert.notEqual(a.userData.teamAccent.tmTeam.value.x,b.userData.teamAccent.tmTeam.value.x,'each material owns its uniforms');
 assert.equal(a.customProgramCacheKey(),b.customProgramCacheKey(),'programs are shared');
 const flat=new T.MeshStandardMaterial({color:0x123456});assert.equal(applyTeamAccent(T,flat,CRIMSON),flat);assert.equal(flat.onBeforeCompile.toString().includes('tm'),false);
 const named=new T.MeshStandardMaterial({color:0xffffff});named.name='Team_Accent';
 const out=recolorForTeam(T,named,CRIMSON);assert.equal(out.color.getHex(),new T.Color(CRIMSON).getHex());assert.notEqual(out,named,'source material is not mutated');
 assert.equal(DEFAULT_KEY,0x59dfff)
});

import {normalizeModel,ATHLETE_HEIGHT} from '../src/model-preview.mjs';
test('preview models are normalised to athlete height, standing on the floor',()=>{
 const m=new T.Group();const box=new T.Mesh(new T.BoxGeometry(2,5,1),new T.MeshBasicMaterial());box.position.set(3,10,-4);m.add(box);
 const wrap=normalizeModel(T,m);wrap.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(wrap),c=bb.getCenter(new T.Vector3());
 assert.ok(Math.abs(bb.max.y-bb.min.y-ATHLETE_HEIGHT)<1e-6);assert.ok(Math.abs(bb.min.y)<1e-6);assert.ok(Math.abs(c.x)<1e-6&&Math.abs(c.z)<1e-6)
});
