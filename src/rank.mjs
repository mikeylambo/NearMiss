// Results rank (S to D) and rival portrait slug. Pure functions so they can be unit tested.
// Placeholder balance: a win is worth the most, then precision, catches and evasions. Tune freely.
export function rankFor({won=false,draw=false,throws=0,hits=0,dodges=0,catches=0}={}){
 const accuracy=throws>0?hits/throws:0;
 const pts=(won?3:draw?1:0)+(accuracy>=.6?2:accuracy>=.4?1:0)+(catches>=3?1:0)+(dodges>=6?1:0);
 return pts>=6?'s':pts>=5?'a':pts>=4?'b':pts>=2?'c':'d';
}
export const portraitSlug=name=>String(name||'').toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
export const COURT_SLUGS=['launch-court','switchyard','skyline','parking-deck','apex','hotel-lobby'];
