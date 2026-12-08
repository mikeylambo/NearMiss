// One place for the two faces, so menus, HUD and the canvas-drawn arena boards never drift apart.
export const DISPLAY='"Big Shoulders Display Variable","Barlow Semi Condensed",system-ui,sans-serif';
export const TEXT='"Barlow Semi Condensed",system-ui,sans-serif';
// Canvas text drawn before a face has loaded stays wrong forever, so the boards wait for this.
export function fontsReady(doc=globalThis.document,limit=2500){
 if(!doc?.fonts?.load)return Promise.resolve();
 const faces=['900 40px "Big Shoulders Display Variable"','500 20px "Barlow Semi Condensed"','600 20px "Barlow Semi Condensed"','700 20px "Barlow Semi Condensed"'];
 return Promise.race([Promise.all(faces.map(f=>doc.fonts.load(f))).catch(()=>{}),new Promise(done=>setTimeout(done,limit))]);
}
