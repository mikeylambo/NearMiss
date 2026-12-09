// Playtest session log. One small record per finished match, kept in localStorage and copyable as plain text, so playtest
// notes can be checked against what actually happened (how often each throw was thrown, how often it hit, what moods
// came up). Pure functions, unit tested. The log never leaves the device unless the player copies it.
export const LOG_KEY='near-miss-playtest-log';
export const LOG_MAX=40;
export const KIND_CODES=['D','C','S','L','B']; // Drive, Curve, Skip, Lob, Bank (order of THROW_SPECS)
const KIND_NAMES=['Drive','Curve','Skip','Lob','Bank'];

const five=a=>Array.from({length:5},(_,i)=>Number.isSafeInteger(a?.[i])&&a[i]>=0?a[i]:0);
const num=(n,d=0)=>Number.isFinite(n)?Math.round(n*10**d)/10**d:0;

export function summarizeMatch(state,{moods=[],medals=[],rank=null,now=Date.now()}={}){
 const st=state.stats||{},mix=state.mix||{};
 return {
  at:now,mode:state.gameMode||'',stage:Number.isInteger(state.stage)?state.stage:null,map:state.map?.name||'',size:state.size||1,
  difficulty:state.difficulty??0,seconds:num(state.time,1),
  result:state.winner===null||state.winner===undefined?'draw':state.winner===state.player?.team?'win':'loss',
  score:Array.isArray(state.score)?state.score.map(n=>num(n)):[],
  stats:{throws:num(st.throws),hits:num(st.hits),taken:num(st.taken),dodges:num(st.dodges),catches:num(st.catches),style:num(st.style)},
  mix:{thrown:five(mix.thrown),hit:five(mix.hit),humanThrown:five(mix.humanThrown),humanHit:five(mix.humanHit)},
  moods:(Array.isArray(moods)?moods:[]).slice(0,40).map(m=>({t:num(m.t,1),text:String(m.text||'').slice(0,60)})),
  medals:Array.isArray(medals)?medals.slice(0,4).map(String):[],rank:rank||null
 }
}

export function sanitizeLog(raw){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.matches))return {version:1,matches:[]};
 return {version:1,matches:raw.matches.filter(m=>m&&typeof m==='object'&&typeof m.mode==='string'&&m.mix&&m.stats).slice(-LOG_MAX)}
}
export const appendMatch=(log,summary,max=LOG_MAX)=>({version:1,matches:[...sanitizeLog(log).matches,summary].slice(-max)});

const mixLine=a=>a.map((n,i)=>KIND_CODES[i]+n).join(' ');
const pct=(n,d)=>d>0?Math.round(100*n/d)+'%':'-';

// Totals across every logged match: how much each throw is thrown and how often it hits, for the player and for everyone.
export function aggregate(log){
 const out={matches:0,wins:0,losses:0,draws:0,thrown:[0,0,0,0,0],hit:[0,0,0,0,0],humanThrown:[0,0,0,0,0],humanHit:[0,0,0,0,0]};
 for(const m of sanitizeLog(log).matches){
  out.matches++;if(m.result==='win')out.wins++;else if(m.result==='loss')out.losses++;else out.draws++;
  for(const k of ['thrown','hit','humanThrown','humanHit'])five(m.mix[k]).forEach((n,i)=>out[k][i]+=n)
 }
 return out
}

export function formatLog(log){
 const l=sanitizeLog(log),a=aggregate(l);
 if(!l.matches.length)return 'Near Miss playtest log: no finished matches yet.';
 const tot=arr=>arr.reduce((n,v)=>n+v,0),lines=['NEAR MISS PLAYTEST LOG',a.matches+' matches · '+a.wins+' W / '+a.losses+' L / '+a.draws+' D',''];
 lines.push('Throw mix, all athletes (share of throws, hit rate):');
 a.thrown.forEach((n,i)=>lines.push('  '+KIND_NAMES[i].padEnd(6)+String(n).padStart(5)+' thrown  '+pct(n,tot(a.thrown)).padStart(4)+' of throws  '+pct(a.hit[i],n).padStart(4)+' hit'));
 lines.push('Throw mix, you:');
 a.humanThrown.forEach((n,i)=>lines.push('  '+KIND_NAMES[i].padEnd(6)+String(n).padStart(5)+' thrown  '+pct(n,tot(a.humanThrown)).padStart(4)+' of throws  '+pct(a.humanHit[i],n).padStart(4)+' hit'));
 lines.push('','Matches (newest last):');
 for(const m of l.matches){
  const when=new Date(m.at).toISOString().slice(0,16).replace('T',' ');
  lines.push(when+'  '+m.mode+(m.stage!==null?' #'+(m.stage+1):'')+' · '+m.map+' · '+m.size+'v'+m.size+' · lvl '+m.difficulty+' · '+m.result.toUpperCase()+' '+m.score.join('-')+' · '+m.seconds+'s'+(m.rank?' · rank '+m.rank.toUpperCase():''));
  lines.push('    you: '+m.stats.throws+' thrown, '+m.stats.hits+' hit, '+m.stats.taken+' taken, '+m.stats.dodges+' evades, '+m.stats.catches+' catches, style '+m.stats.style+' · thrown '+mixLine(m.mix.humanThrown)+' · hit '+mixLine(m.mix.humanHit));
  if(m.medals.length)lines.push('    medals: '+m.medals.join(', '));
  if(m.moods.length)lines.push('    moods: '+m.moods.map(x=>x.t+'s '+x.text).join('; '))
 }
 return lines.join('\n')
}
