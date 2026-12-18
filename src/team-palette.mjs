// Team presentation (GAP 4). Cyan/Crimson relies on hue alone, so teams also carry a shape (triangle / square) wherever a team colour
// appears, and the colour-blind safe palette is Blue/Orange (differs in lightness as well as hue). One shared current palette so the HUD,
// the 3D court and the venue boards agree.
export const TEAM_PALETTES={
 standard:{c:[0x59dfff,0xff5376],d:[0x143b57,0x621c3c],css:['#62e5ff','#ff6b86'],board:['#59dfff','#ff5376'],names:['CYAN','CRIMSON']},
 safe:{c:[0x4aa3ff,0xffa31a],d:[0x15335f,0x6a4210],css:['#6db4ff','#ffb340'],board:['#6db4ff','#ffb340'],names:['BLUE','ORANGE']}
};
export const TEAM_SHAPE=['\u25B2','\u25A0'];
let current='standard';
export const paletteId=()=>current;
export function setPalette(id){current=TEAM_PALETTES[id]?id:'standard';return TEAM_PALETTES[current]}
export const palette=()=>TEAM_PALETTES[current];
export const teamName=t=>palette().names[t&1];
