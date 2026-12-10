import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCover,coverKind} from '../src/cover-models.mjs';
import {COURT_LOOKS} from '../src/visuals.mjs';
import {MAPS} from '../src/sim.mjs';

test('every cover model stays inside its collision footprint and nearly fills it',()=>{
 MAPS.forEach((map,m)=>{if(m===0)return;map.cover.forEach((cover,i)=>{
  const [x,z,w,d,h]=cover,arena=new T.Group(),surface=()=>new T.MeshStandardMaterial(),kind=coverKind(COURT_LOOKS[m].architecture,i);
  assert(kind,'court '+m+' has no cover kind');
  const built=buildCover(T,{arena,surface,ink:()=>{},kind,cover,index:i});arena.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(arena),slack=.03;
  assert(b.min.x>=x-w/2-slack&&b.max.x<=x+w/2+slack,kind+' spills in x '+(b.max.x-b.min.x));
  assert(b.min.z>=z-d/2-slack&&b.max.z<=z+d/2+slack,kind+' spills in z '+(b.max.z-b.min.z));
  assert(b.max.y<=h+slack&&b.min.y>=-slack,kind+' spills in y '+b.max.y);
  assert(b.max.x-b.min.x>=w-.2&&b.max.z-b.min.z>=d-.2&&b.max.y>=h-.12,kind+' leaves invisible air');
  built.dispose();
 })});
});
