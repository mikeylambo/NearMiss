// Title screen. It holds until the athletes are in, so no placeholder model is ever on show, and its progress bar is
// the swoosh from the wordmark: the ball flies it as the roster loads and lands where the logo has it.
export const titleProgress=(done,total)=>total>0?Math.max(0,Math.min(1,done/total)):1;
export function createTitle(el,{onEnter=()=>{},reduced=false}={}){
 const path=el.querySelector('#bootPath'),ball=el.querySelector('#bootBall'),status=el.querySelector('#bootStatus'),go=el.querySelector('#bootGo');
 const length=path.getTotalLength?.()||1;let shown=0,target=.05,ready=false,gone=false;
 const draw=p=>{path.style.strokeDasharray=length;path.style.strokeDashoffset=length*(1-p);const q=path.getPointAtLength?.(length*p);if(q){ball.setAttribute('cx',q.x);ball.setAttribute('cy',q.y)}};
 const reveal=()=>{if(!ready||gone||!go.hidden)return;status.hidden=true;go.hidden=false;el.dataset.ready='1'};
 function frame(){if(gone)return;shown=reduced?target:shown+(target-shown)*.16;if(target-shown<.004)shown=target;draw(shown);if(ready&&shown>=1)reveal();else requestAnimationFrame(frame)}
 function dismiss(gesture=false){if(gone)return;gone=true;draw(1);el.classList.add('done');el.setAttribute('aria-hidden','true');removeEventListener('keydown',onKey,true);el.removeEventListener('click',onClick);onEnter(gesture)}
 // Swallow the press that leaves the title, so it cannot also fire whatever the menu has focused.
 function onKey(e){if(e.metaKey||e.ctrlKey||e.altKey||/^F\d/.test(e.key))return;e.preventDefault();e.stopImmediatePropagation();if(ready)dismiss(true)}
 const onClick=()=>{if(ready)dismiss(true)};
 addEventListener('keydown',onKey,true);el.addEventListener('click',onClick);requestAnimationFrame(frame);
 return {
  progress(done,total){if(gone||ready)return;target=.05+titleProgress(done,total)*.9;status.textContent=done<total?'Loading athletes, '+done+' of '+total:'Setting up the court'},
  ready(){if(gone||ready)return;ready=true;target=1;requestAnimationFrame(frame)},
  dismiss,
  get active(){return !gone},
  get isReady(){return ready}
 };
}
