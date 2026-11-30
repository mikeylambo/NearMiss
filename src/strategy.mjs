// Renderer-independent strategic layer. Personality is independent of skill and combat profile.
// The public game has its own implementation; no Jetpack Arena source is copied.
const stratClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const TEMPERAMENTS=[
 {id:'steady',risk:.50,discipline:.82,solidarity:.65,recovery:.75},
 {id:'madman',risk:.91,discipline:.30,solidarity:.35,recovery:.45},
 {id:'coward',risk:.15,discipline:.75,solidarity:.40,recovery:.40},
 {id:'wildcard',risk:.65,discipline:.38,solidarity:.48,recovery:.55},
 {id:'showboat',risk:.76,discipline:.42,solidarity:.40,recovery:.60},
 {id:'ace',risk:.38,discipline:.96,solidarity:.75,recovery:.90}
];
export function makeMind(id,temperament='steady'){
 return {id,temperament:TEMPERAMENTS.some(t=>t.id===temperament)?temperament:'steady',relations:{},intention:'CONTEST',role:'INDEPENDENT',urgency:0,margin:0,holdLead:false,confidence:.55,frustration:0,lastOutcome:0}
}
export function matchSituation(s,a){
 const alive=b=>!b.eliminated&&b.dead<=0,team=s.actors.filter(b=>b.team===a.team),opponents=s.actors.filter(b=>b.team!==a.team);
 const allies=team.filter(alive),enemies=opponents.filter(alive);
 let margin=(s.score[a.team]||0)-Math.max(0,...opponents.map(b=>s.score[b.team]||0)),remaining=s.clock,scale=s.gameMode==='untouchable'?300:1;
 if(s.gameMode==='elimination')margin=allies.length-enemies.length;
 if(s.gameMode==='survival')margin=0;
 const late=stratClamp((60-remaining)/60,0,1),normalized=margin/scale;
 const urgency=stratClamp(late*(margin<0?.64:margin===0?.42:.12)+Math.max(0,-normalized)*.14,0,1);
 const protect=s.gameMode!=='survival'&&margin>0&&(remaining<=45||s.gameMode==='elimination');
 const need=s.gameMode==='survival'?0:Math.max(0,(s.target||0)-(s.score[a.team]||0));
 return {margin,normalized,remaining,late,urgency,protect,need,allies:allies.length,enemies:enemies.length,mode:s.gameMode};
}
export function strategicDecision(s,a,mind=a.ai.mind){
 const ctx=matchSituation(s,a),p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0];
 // A comfortable lead changes risk appetite but never removes all offensive opportunities.
 const protect=ctx.protect&&p.discipline>=.50;
 const desperate=ctx.margin<0&&ctx.remaining<45,health=a.hp<=1;
 let intention=protect?'PROTECT LEAD':desperate?'CHASE SCORE':ctx.mode==='survival'?'SURVIVE':'CONTEST';
 if(ctx.mode==='elimination'&&health&&!desperate&&ctx.margin>=0)intention='SURVIVE';
 const teammates=s.actors.filter(b=>b!==a&&b.team===a.team&&!b.eliminated&&b.dead<=0);
 const vulnerable=teammates.filter(b=>b.hp===1).sort((x,y)=>(mind.relations[y.id]?.trust??.5)-(mind.relations[x.id]?.trust??.5)||x.id-y.id)[0];
 const canSupport=vulnerable&&p.solidarity>=.6&&a.hp>1&&ctx.remaining>8&&Math.hypot(a.x-vulnerable.x,a.z-vulnerable.z)<11;
 let role=teammates.length?(canSupport?'PROTECTOR':protect?'ANCHOR':p.risk>.7?'INITIATOR':a.id%2?'FLANKER':'CLOSER'):'INDEPENDENT';
 let rangeMul=protect?1+.30*p.discipline:desperate?1-.30*(.5+p.risk*.5):intention==='SURVIVE'?1.25:1;
 let windupMul=desperate?1-.18*p.risk:1;
 let feintMul=protect?.45:desperate?.75:1;
 let attackRange=protect?19:desperate?29:29;
 // At the end of a lost round with no time for travel, prefer ordinary direct releases.
 return {...ctx,holdLead:protect,intention,role,supportId:canSupport?vulnerable.id:null,rangeMul,windupMul,feintMul,attackRange,risk:p.risk,discipline:p.discipline};
}
export function relationOutcome(mind,otherId,kind){
 if(otherId===mind.id)return;
 const r=mind.relations[otherId]??={trust:.5,chemistry:0,contribution:0,setbacks:0};
 if(kind==='hit'||kind==='catch'){r.trust=stratClamp(r.trust+(kind==='catch'?.055:.035),.15,.95);r.contribution++}
 else if(kind==='tagged'){r.trust=stratClamp(r.trust-.045,.15,.95);r.setbacks++}
 else if(kind==='crossfire'){r.chemistry=stratClamp(r.chemistry+.12,0,1);r.trust=stratClamp(r.trust+.025,.15,.95)}
}
export function selfOutcome(mind,kind){
 const p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0],factor=1.2-p.recovery*.5;
 if(kind==='hit'||kind==='catch'){mind.confidence=stratClamp(mind.confidence+.08,0,1);mind.frustration=stratClamp(mind.frustration-.09,0,1)}
 else if(kind==='damage'){mind.confidence=stratClamp(mind.confidence-.09*factor,0,1);mind.frustration=stratClamp(mind.frustration+.13*factor,0,1)}
 mind.lastOutcome++;
}
export function updateMind(mind,decision,dt){
 for(const k of ['intention','role','urgency','margin','holdLead'])mind[k]=decision[k];
 const k=1-Math.exp(-Math.max(0,dt)/18);mind.confidence+=(.55-mind.confidence)*k;mind.frustration*=1-k;
}
