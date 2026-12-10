// Shared by the room server and the client: display names and preset quick chat. Pure, unit tested.
// There is no free-text chat on purpose: presets need no moderation, work in any language setting, and cannot be abused.
export const QUICK_CHAT=['Nice one!','Close one!','Good game','Rematch?','Oops!','Ready!'];
export const NAME_MAX=16;
export const CHAT_GAP_MS=1200;

export const cleanChatId=n=>Number.isInteger(n)&&n>=0&&n<QUICK_CHAT.length?n:null;

// Letters, numbers, spaces and a few separators; everything else is dropped. Empty means "no name".
export function cleanName(raw){
 if(typeof raw!=='string')return '';
 return raw.normalize('NFKC').replace(/[^\p{L}\p{N} _.'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,NAME_MAX).trim()
}
export const nameOr=(raw,fallback)=>cleanName(raw)||fallback;
