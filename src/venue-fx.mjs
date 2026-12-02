// Shared venue-effect hook (round-start sweep + score reaction) for venues other than Launch Court's bespoke rig.
// A venue registers glow surfaces and lights per end (team 0 = -z, team 1 = +z); the hook animates them from
// match state without ever writing to it. Same interface as Launch Court's fx: roundStart, reaction, update, energy.
const PI=Math.PI;
export function createVenueFx(T,{colors,length=2.4,ends=[{glow:[],lights:[]},{glow:[],lights:[]}],sweepSeconds=2.6,scoreSeconds=2.2}){
 const cols=[new T.Color(colors[0]),new T.Color(colors[1])];
 let last=null,startAt=null,scoreT=-99,scoreTeam=-1;
 const api={energy:0,crowd:1,
  roundStart(now=0){startAt=now},
  reaction(team=0,now=0){scoreTeam=team;scoreT=now},
  update(s,reduced=false,now=0){
   const sc=s?.score||[0,0];
   if(last)for(const i of [0,1])if(sc[i]>last[i]&&now-scoreT>.5){scoreTeam=i;scoreT=now}
   last=[sc[0],sc[1]];
   const amp=reduced?.35:1,u=startAt===null?-1:(now-startAt)/sweepSeconds,on=u>=0&&u<=1;
   const sw=on?Math.sin(PI*u)*amp:0,ts=now-scoreT,flare=ts>=0&&ts<scoreSeconds?Math.min(1,ts/.08)*Math.exp(-ts*2.1)*amp:0;
   const env=[on?Math.exp(-(((u-.12)/.12)**2)):0,on?Math.exp(-(((u-.88)/.12)**2)):0],fc=cols[scoreTeam===1?1:0];
   for(const ti of [0,1]){
    const boost=1+1.8*env[ti]*amp+2.4*flare*(ti===scoreTeam?1.4:1);
    for(const g of ends[ti].glow){if(g.m.emissive){g.m.emissive.copy(g.color).lerp(fc,Math.min(1,flare*.9));g.m.emissiveIntensity=g.base*boost}else if(g.m.color)g.m.color.copy(g.color).multiplyScalar(boost)}
    for(const l of ends[ti].lights)l.light.intensity=l.base*(1+1.2*env[ti]*amp+1.5*flare);
   }
   api.crowd=1+.45*sw+.85*flare;api.energy=1.1*sw+1.3*flare;
  }};
 return api;
}
