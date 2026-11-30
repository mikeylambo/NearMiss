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
 return {id,temperament:TEMPERAMENTS.some(t=>t.id===temperament)?temperament:'steady',relations:{},intention:'CONTEST',role:'INDEPENDENT',urgency:0,margin:0,holdLead:false,confidence:.55,frustration:0,mood:'COMPOSED',motivation:({steady:'VICTORY',madman:'DOMINANCE',coward:'SURVIVAL',wildcard:'DISCOVERY',showboat:'EXPRESSION',ace:'MASTERY'})[temperament]||'VICTORY',lastOutcome:0,contribution:0,opponents:{},leaderId:null}
}
export function matchSituation(s,a){
 const alive=b=>!b.eliminated&&b.dead<=0,team=s.actors.filter(b=>b.team===a.team),opponents=s.actors.filter(b=>b.team!==a.team);
 const allies=team.filter(alive),enemies=opponents.filter(alive);
 let margin=(s.score[a.team]||0)-Math.max(0,...opponents.map(b=>s.score[b.team]||0)),remaining=s.clock,scale=s.gameMode==='untouchable'?300:1;
 const seriesMargin=margin;if(s.gameMode==='elimination')margin=allies.length-enemies.length;
 if(s.gameMode==='survival')margin=0;
 const late=stratClamp((60-remaining)/60,0,1),normalized=margin/scale;
 const tiePressure=s.gameMode!=='survival'&&margin===0?stratClamp((15-remaining)/15,0,1)*.50:0;
 const seriesPressure=s.gameMode==='elimination'&&seriesMargin<0&&margin<=0?late*.24:0;
 const urgency=stratClamp(late*(margin<0?.64:margin===0?.42:.12)+Math.max(0,-normalized)*.14+tiePressure+seriesPressure,0,1);
 const protect=s.gameMode!=='survival'&&margin>0&&(remaining<=45||s.gameMode==='elimination');
 const need=s.gameMode==='survival'?0:Math.max(0,(s.target||0)-(s.score[a.team]||0));
 return {margin,seriesMargin,normalized,remaining,late,urgency,protect,need,allies:allies.length,enemies:enemies.length,mode:s.gameMode};
}
export function temperamentRisk(p,time=0,id=0){return p.id==='wildcard'?stratClamp(p.risk+Math.sin(time*1.2+id*2.4)*.30,.12,.95):p.risk}
export function strategicDecision(s,a,mind=a.ai.mind){
 const ctx=matchSituation(s,a),p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0];
 // A comfortable lead changes risk appetite but never removes all offensive opportunities.
 const mood=emotionalState(mind,ctx,p),mot=motivationWeights(mind.motivation),risk=stratClamp(temperamentRisk(p,s.time,mind.id)+mood.riskDelta+mot.risk,.05,.98);
 const protect=ctx.protect&&p.discipline>=.50&&mood.label!=='TILT';
 const desperate=(ctx.margin<0||ctx.mode==='elimination'&&ctx.margin===0&&ctx.seriesMargin<0)&&ctx.remaining<45,health=a.hp<=1;
 let intention=protect?'PROTECT LEAD':desperate?'CHASE SCORE':ctx.mode==='survival'?'SURVIVE':'CONTEST';
 if(ctx.mode==='elimination'&&health&&!desperate&&ctx.margin>=0)intention='SURVIVE';
 const teammates=s.actors.filter(b=>b!==a&&b.team===a.team&&!b.eliminated&&b.dead<=0);
 const vulnerable=teammates.filter(b=>b.hp===1).sort((x,y)=>(mind.relations[y.id]?.trust??.5)-(mind.relations[x.id]?.trust??.5)||x.id-y.id)[0];
 const canSupport=vulnerable&&p.solidarity>=.6&&a.hp>1&&ctx.remaining>8&&Math.hypot(a.x-vulnerable.x,a.z-vulnerable.z)<11;
 const leaderId=teammates.length?chooseLeader(s,a,mind):null;
 let role=teammates.length?(canSupport?'PROTECTOR':leaderId===a.id?'FIELD LEADER':protect?'ANCHOR':p.risk>.7?'INITIATOR':a.id%2?'FLANKER':'CLOSER'):'INDEPENDENT';
 let rangeMul=protect?1+.65*p.discipline:desperate?1-.30*(.5+risk*.5):intention==='SURVIVE'?1.25:1;
 rangeMul*=1-mood.riskDelta*.35;rangeMul*=mot.range*(protect?1:1+(.5-risk)*.42);
 let windupMul=(desperate?1-.18*risk:1)*(protect?1:1+(.5-risk)*.28);
 let feintMul=(protect?.45:desperate?.75:1)*mood.feintMul*mot.feint;
 let attackRange=protect?19:desperate?29:29;
 // At the end of a lost round with no time for travel, prefer ordinary direct releases.
 return {...ctx,holdLead:protect,intention,role,leaderId,supportId:canSupport?vulnerable.id:null,rangeMul,windupMul,feintMul,attackRange,risk,discipline:p.discipline,mood:mood.label,reserve:protect?.28+.20*p.discipline:.12,releasePatience:protect?.45+.45*p.discipline:0,retreatRange:protect?7+4*p.discipline:0};
}
export function relationOutcome(mind,otherId,kind){
 if(otherId===mind.id||!['hit','catch','tagged','crossfire','pass'].includes(kind))return;
 const r=mind.relations[otherId]??={trust:.5,chemistry:0,contribution:0,setbacks:0};
 if(kind==='hit'||kind==='catch'){r.trust=stratClamp(r.trust+(kind==='catch'?.055:.035),.15,.95);r.contribution++}
 else if(kind==='tagged'){r.trust=stratClamp(r.trust-.045,.15,.95);r.setbacks++}
 else if(kind==='pass'){r.trust=stratClamp(r.trust+.045,.15,.95);r.chemistry=stratClamp(r.chemistry+.08,0,1)}
 else if(kind==='crossfire'){r.chemistry=stratClamp(r.chemistry+.12,0,1);r.trust=stratClamp(r.trust+.025,.15,.95)}
}
export function selfOutcome(mind,kind){
 const p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0],factor=1.2-p.recovery*.5;
 if(kind==='hit'||kind==='catch'){mind.confidence=stratClamp(mind.confidence+.08,0,1);mind.frustration=stratClamp(mind.frustration-.09,0,1)}
 else if(kind==='damage'){mind.confidence=stratClamp(mind.confidence-.09*factor,0,1);mind.frustration=stratClamp(mind.frustration+.13*factor,0,1)}
 if(kind==='hit'||kind==='catch')mind.contribution+=kind==='catch'?1.3:1;else if(kind==='damage')mind.contribution=Math.max(0,mind.contribution-.4);mind.lastOutcome++;
}
export function updateMind(mind,decision,dt){
 for(const k of ['intention','role','urgency','margin','holdLead','mood','leaderId'])mind[k]=decision[k];
 const k=1-Math.exp(-Math.max(0,dt)/18);mind.confidence+=(.55-mind.confidence)*k;mind.frustration*=1-k;
}

export function emotionalState(mind,ctx,p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0]){
 const pressure=ctx.urgency,confidence=mind.confidence,frustration=mind.frustration;
 if(frustration>.52&&p.recovery<.65)return {label:'TILT',riskDelta:.24,feintMul:.55};
 if(pressure>.65&&p.discipline>.8)return {label:'CLUTCH',riskDelta:.06,feintMul:.7};
 if(pressure>.55&&confidence<.38&&p.risk<.35)return {label:'APPREHENSIVE',riskDelta:-.22,feintMul:.6};
 if(confidence>.77&&frustration<.24)return {label:'FLOW',riskDelta:p.risk>.65?.13:.04,feintMul:1.15};
 if(confidence>.7&&ctx.protect&&p.discipline<.5)return {label:'COMPLACENT',riskDelta:.18,feintMul:1.4};
 return {label:'COMPOSED',riskDelta:0,feintMul:1}
}
// While holding a lead, don't stop in close range for an unnecessary windup.
// A vulnerable target or imminent winning score is still a reason to attack.
export function shouldInitiate(strategy,a,target,distance){
 if(!strategy.holdLead)return true;
 if(strategy.need<=(strategy.mode==='untouchable'?200:1)&&strategy.mode!=='elimination')return true;
 if(strategy.mode!=='elimination'&&target.hp===1&&target.motionTime<=0&&target.evade<=0)return true;
 return distance>=strategy.retreatRange&&a.stamina>=strategy.reserve
}

export function motivationWeights(id){
 return ({VICTORY:{risk:0,range:1,feint:1},DOMINANCE:{risk:.08,range:.9,feint:.85},SURVIVAL:{risk:-.07,range:1.12,feint:.85},DISCOVERY:{risk:.02,range:1,feint:1.22},EXPRESSION:{risk:.06,range:.98,feint:1.35},MASTERY:{risk:-.03,range:1.03,feint:.9}})[id]||{risk:0,range:1,feint:1}
}
export function chooseLeader(s,a,mind=a.ai.mind){
 const live=s.actors.filter(b=>b.team===a.team&&!b.eliminated&&b.dead<=0);
 const score=b=>{const m=b.ai.mind,trust=b.id===a.id?.5:mind.relations[b.id]?.trust??.5;return Math.min(6,m.contribution||0)*.45+trust*1.2+(m.confidence||.55)*.55-(m.frustration||0)*.7+(b.id===mind.leaderId?.35:0)};
 return live.sort((x,y)=>score(y)-score(x)||x.id-y.id)[0]?.id??null
}
export function opponentOutcome(mind,id,kind){
 if(id===mind.id||!['hit','damage','evaded'].includes(kind))return;
 const r=mind.opponents[id]??={respect:.35,rivalry:0,grievance:0};
 if(kind==='damage'){r.respect=stratClamp(r.respect+.08,0,1);r.grievance=stratClamp(r.grievance+.12,0,1)}
 if(kind==='evaded'){r.respect=stratClamp(r.respect+.05,0,1);r.grievance=stratClamp(r.grievance+.06,0,1)}
 r.rivalry=stratClamp(r.rivalry+.07,0,1);
}
export function relationshipBias(mind,id){
 const r=mind?.opponents?.[id];if(!r)return 0;
 const p=TEMPERAMENTS.find(t=>t.id===mind.temperament)||TEMPERAMENTS[0];
 return Math.max(-2,Math.min(3,r.respect*(.65-p.risk)*2-r.grievance*p.risk*3-r.rivalry*.5))
}
