// Analytic two-segment reach. Presentation only; never changes gameplay hitboxes.
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),mul=(a,k)=>a.map(x=>x*k),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),length=a=>Math.hypot(...a),unit=a=>mul(a,1/(length(a)||1));
export function solveReach(shoulder,target,pole,l1=.27,l2=.29){
 const delta=sub(target,shoulder),requested=length(delta),dir=requested>1e-8?unit(delta):[0,-1,0],d=Math.max(Math.abs(l1-l2)+.0001,Math.min(l1+l2-.0001,requested));
 let bend=sub(pole,mul(dir,dot(pole,dir)));if(length(bend)<1e-6){const axis=Math.abs(dir[0])<.8?[1,0,0]:[0,0,1];bend=sub(axis,mul(dir,dot(axis,dir)))}bend=unit(bend);
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along)),elbow=add(shoulder,add(mul(dir,along),mul(bend,height))),hand=add(shoulder,mul(dir,d));
 return {elbow,hand,error:Math.abs(requested-d)}
}
