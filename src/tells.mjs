// Readable personality: what an athlete is (style glyph), how they are doing (mood callouts) and where a Skip will land.
import {advanceBall,STEP,BALL_R} from './sim.mjs';

// One 12x12 stroke glyph per style, in PROFILES order: Sniper, Acrobat, Trickster, Counterpuncher, Predator, All-Rounder.
export const STYLE_GLYPHS=[
 'M6 3.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8M6 .8v2.6M6 8.6v2.6M.8 6h2.6M8.6 6h2.6',
 'M2 7.5 6 3.5l4 4M2 11 6 7l4 4',
 'M1.5 9c3 0 1.5-6 4.5-6s1.5 6 4.5 6',
 'M2 4h7L7 2M10 8H3l2 2',
 'M2 2l4 4-4 4M6 2l4 4-4 4',
 'M6 1.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8M6 5a1 1 0 1 0 0 2 1 1 0 0 0 0-2'
];
export const styleGlyph=i=>STYLE_GLYPHS[i]||STYLE_GLYPHS[STYLE_GLYPHS.length-1];

// Moods worth saying out loud. Composed is the quiet default.
const LINES={TILT:'IS ON TILT',FLOW:'IS IN FLOW',CLUTCH:'GOES CLUTCH',APPREHENSIVE:'IS RATTLED',COMPLACENT:'IS COASTING'};
export const NOTABLE_MOODS=Object.keys(LINES);
export const moodCallout=(name,mood)=>LINES[mood]?name+' '+LINES[mood]:null;
export const moodBadge=mood=>LINES[mood]?mood:'';

// Watches every athlete's mood and returns at most one callout per check, with a gap between callouts and a longer
// one per athlete, so a busy match does not turn into a ticker.
export function createMoodWatcher({gap=3.5,perAthlete=14}={}){
 const last=new Map(),said=new Map();let lastAt=-1e9;
 return {
  check(actors,time,nameOf){
   if(time<lastAt-1){last.clear();said.clear();lastAt=-1e9}
   const changed=[];
   for(const a of actors){
    const mood=a.ai?.mind?.mood;if(!mood)continue;
    const before=last.get(a.id);last.set(a.id,mood);
    if(before!==undefined&&before!==mood&&LINES[mood])changed.push({a,mood});
   }
   if(time-lastAt<gap)return null;
   for(const {a,mood} of changed){
    if(time-(said.get(a.id)??-1e9)<perAthlete)continue;
    said.set(a.id,time);lastAt=time;
    return {id:a.id,team:a.team,mood,text:moodCallout(nameOf(a),mood)};
   }
   return null;
  },
  reset(){last.clear();said.clear();lastAt=-1e9}
 };
}

// Where a ball will next touch the floor, in order, until cover or a wall gets in the way. A Skip's touchdowns are its line.
export function floorBounces(map,ball,{limit=1.5,max=4}={}){
 const c={...ball},dt=STEP*2,out=[];
 for(let t=0;t<limit&&c.life>0&&out.length<max;t+=dt){
  for(const seg of advanceBall(map,c,dt)){
   if(seg.bounce==='floor')out.push({x:seg.to.x,z:seg.to.z,time:t+dt});
   else if(seg.bounce)return out;
  }
 }
 return out;
}
export const firstFloorBounce=(map,ball,limit)=>floorBounces(map,ball,{limit,max:1})[0]||null;

// Pooled rings on the floor where each incoming Skip will touch down. Each closes as the ball arrives, like the release tell does.
const PINK=0xff3fa4;
export function createSkipTell(T,scene,pool=8){
 const group=new T.Group();group.renderOrder=5;scene.add(group);
 const mat=(o,c=PINK)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const marks=Array.from({length:pool},()=>{
  const g=new T.Group(),flat=(m,y=.045)=>{m.rotation.x=-Math.PI/2;m.position.y=y;g.add(m);return m};
  // A dark underlay keeps the pink readable over the bright centre-line markings.
  flat(new T.Mesh(new T.RingGeometry(.3,.78,32),mat(.42,0x1a0018)),.04);
  const core=flat(new T.Mesh(new T.RingGeometry(.44,.6,32),mat(.95))),closing=flat(new T.Mesh(new T.RingGeometry(.88,1,32),mat(.6)),.05);
  g.visible=false;group.add(g);return {g,core,closing};
 });
 const spots=[];
 return {group,spots,
  update(map,balls,viewerTeam,reduced=false){
   let used=0;spots.length=0;
   if(viewerTeam>=0)for(const b of balls){
    if(used>=marks.length)break;
    if(b.kind!==2||b.pass||b.owner<0||b.team===viewerTeam||b.life<=0)continue;
    for(const hit of floorBounces(map,b)){
     if(used>=marks.length)break;
     const m=marks[used++],near=Math.max(0,Math.min(1,1-hit.time/.9));
     m.g.visible=true;m.g.position.set(hit.x,0,hit.z);spots.push({x:hit.x,z:hit.z});
     m.closing.scale.setScalar(reduced?1:2-near);
     m.core.material.opacity=.45+.5*near;m.closing.material.opacity=.25+.55*near;
    }
   }
   for(let i=used;i<marks.length;i++)marks[i].g.visible=false;
   return used;
  }};
}
export {BALL_R};
