import {createSpectatorMatch,step,STEP,MAPS} from '../src/sim.mjs';
const modes=process.argv.includes('--modes');
const seconds=Math.min(180,Math.max(5,Number(process.argv[2])||30));
const rows=[];
function run(options,limit){
 const s=createSpectatorMatch(options);
 const check=(p,label)=>{if(![p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite)||Math.abs(p.x)>s.map.w+.01||Math.abs(p.z)>s.map.d+.01)throw Error('invalid '+label+' '+JSON.stringify(options))};
 let ticks=0;
 for(;ticks<Math.ceil(limit/STEP)+3&&!s.ended;ticks++){
  step(s);
  for(const a of s.actors){check(a,'athlete '+a.id);if(!Number.isFinite(a.stamina))throw Error('invalid stamina')}
  for(const b of s.balls)check(b,'ball '+b.id);
  s.events.length=0;
 }
 if(!s.ended)throw Error('match did not end '+JSON.stringify(options));
 rows.push({gameMode:options.gameMode||'exhibition',map:MAPS[options.map].name,size:options.size,difficulty:options.difficulty,seed:options.seed,elapsed:Math.round(ticks*STEP*100)/100,score:s.score,winner:s.winner,...s.aiStats});
}
if(modes){
 for(const gameMode of ['elimination','untouchable','survival'])for(let map=0;map<MAPS.length;map++)
  run({gameMode,map,size:3,difficulty:1,seed:8400+map,duration:12},90);
}else{
 for(let map=0;map<MAPS.length;map++)for(const size of [1,2,3,4])for(const difficulty of [0,1,2])
  run({map,size,difficulty,seed:900+map*100+size*10+difficulty,duration:seconds,target:999},seconds);
}
console.log(JSON.stringify({matrix:modes?'alternate-modes':'exhibition',matches:rows.length,rows},null,2));
