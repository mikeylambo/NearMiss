// Name tags: the full tag is for athletes you are dealing with right now; everyone else collapses to a team-colour
// glyph chip, so a pile of distant rivals never buries the crosshair.
export const TAG_FULL_RANGE=13;
export const compactTag=({dist,focused=false,spectator=false})=>!focused&&!spectator&&dist>TAG_FULL_RANGE;
