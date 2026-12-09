// Cosmetic unlocks. They never change how anything plays: a ball finish recolours the seam accent on the ball, and a callsign
// is a title shown next to your name. Both are earned by what you did (medals, wins, matches), so players who only play
// exhibition or online still unlock things. Pure functions, unit tested.
import {medalTotal} from './objectives.mjs';

export const BALL_FINISHES=[
 {id:'standard',name:'Standard',seam:'#ff3fa4',need:null},
 {id:'ice',name:'Ice',seam:'#59dfff',need:{medals:2}},
 {id:'gold',name:'Gold',seam:'#ffcf3f',need:{medals:6}},
 {id:'ember',name:'Ember',seam:'#ff7a2f',need:{medals:10}},
 {id:'void',name:'Void',seam:'#a874ff',need:{medals:16}},
 {id:'chalk',name:'Chalk',seam:'#eef6ff',need:{wins:10}}
];
export const TITLES=[
 {id:'rookie',name:'ROOKIE',need:null},
 {id:'first-blood',name:'FIRST BLOOD',need:{wins:1}},
 {id:'regular',name:'REGULAR',need:{matches:25}},
 {id:'closer',name:'CLOSER',need:{cleared:3}},
 {id:'untouched',name:'UNTOUCHED',need:{medal:'clean',count:1}},
 {id:'stylist',name:'STYLIST',need:{medal:'style',count:3}},
 {id:'complete',name:'COMPLETE ATHLETE',need:{cleared:6}},
 {id:'perfect',name:'PERFECTIONIST',need:{medals:24}}
];

export function unlocked(item,progress){
 const n=item.need,p=progress||{};if(!n)return true;
 if(n.medals!==undefined)return medalTotal(p)>=n.medals;
 if(n.medal)return medalTotal(p,n.medal)>=n.count;
 if(n.wins!==undefined)return (p.wins||0)>=n.wins;
 if(n.matches!==undefined)return (p.matches||0)>=n.matches;
 if(n.cleared!==undefined)return (p.cleared?.length||0)>=n.cleared;
 return false
}

export function requirement(item){
 const n=item.need;if(!n)return '';
 if(n.medals!==undefined)return n.medals+' circuit medals';
 if(n.medal)return n.count+' '+n.medal+' medal'+(n.count===1?'':'s');
 if(n.wins!==undefined)return n.wins+' win'+(n.wins===1?'':'s');
 if(n.matches!==undefined)return n.matches+' matches played';
 if(n.cleared!==undefined)return 'clear '+n.cleared+' circuit stage'+(n.cleared===1?'':'s');
 return ''
}

// The saved choice if it exists and is unlocked, otherwise the default (first entry).
export const resolve=(list,id,progress)=>{const it=list.find(x=>x.id===id);return it&&unlocked(it,progress)?it:list[0]};

// Items that became available between two progress records.
export function newlyUnlocked(before,after){
 const out=[];
 for(const [kind,list] of [['ball finish',BALL_FINISHES],['callsign',TITLES]])for(const it of list)if(!unlocked(it,before)&&unlocked(it,after))out.push({kind,name:it.name,id:it.id});
 return out
}
