// Rounded-edge boxes: a small bevel catches a highlight line on every edge, which is
// what makes toy-like stylised sets (Rocket League, Swish) read as manufactured objects
// instead of untextured blocks. Falls back to a plain box for slivers and huge slabs.
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function bevelRadius(w,h,d,r=.07){const m=Math.min(w,h,d);if(m<.09||Math.max(w,h,d)>14)return 0;return Math.min(r,m*.22)}
export function roundedBox(T,w,h,d,r=.07,segments=2){const rad=bevelRadius(w,h,d,r);return rad?new RoundedBoxGeometry(w,h,d,segments,rad):new T.BoxGeometry(w,h,d)}
