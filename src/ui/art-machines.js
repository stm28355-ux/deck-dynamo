// 機械の絵（viewBox 120×84）。1台ずつ、形・色・動く所を変える。
// 動く所には class を付ける：a-turn 回る・a-bob 上下・a-flick ゆれる火・a-zap 光る・a-puff 煙。動いた時だけ速く動く（style.css）。
import { INK } from './icons.js';
const S = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const riv = (...p) => p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${INK}" opacity=".55"/>`).join('');
const flame = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="a-flick"><path d="M0 0c-7-3-8-10-3-15 0 3 1 4 2 5 0-5 2-8 5-11 0 5 6 8 5 14-.6 4-4 6-9 7z" fill="#f2602c" ${T}/><path d="M1-1c-4-2-3-6 0-9 1 3 4 4 3 7 0 1-1.500 2-3 2z" fill="#ffd45e"/></g></g>`;
const teeth = (n, r, h, w) => Array.from({ length: n }, (_, i) => `<rect x="${-w / 2}" y="${-r - h}" width="${w}" height="${h + 3}" rx="1" transform="rotate(${(360 / n) * i})"/>`).join('');
export const gear = (x, y, r, n, fill, cls = '') => `<g transform="translate(${x} ${y})"><g class="${cls}"><g fill="${fill}" ${T}>${teeth(n, r, r * 0.28, r * 0.5)}<circle r="${r}"/></g><circle r="${r * 0.62}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1.500"/><path d="M0 ${-r * 0.6}V${r * 0.6}M${-r * 0.6} 0H${r * 0.6}" stroke="${INK}" stroke-opacity=".45" stroke-width="2"/><circle r="${r * 0.28}" fill="#fff3da" ${T}/></g></g>`;

const ART = {
  boiler: `
    <path d="M24 70h72v9H24z" fill="#5a6473" ${S}/>
    <path d="M78 6h12v20H78z" fill="#7d8794" ${S}/><path d="M75 3h18v6H75z" fill="#5a6473" ${S}/>
    <path d="M30 34c0-16 12-22 30-22s30 6 30 22v36H30z" fill="#d9773f" ${S}/>
    <path d="M36 34c0-11 6-15 14-16v50H36z" fill="#f2a56a"/>
    <path d="M30 32h60v6H30zM30 60h60v6H30z" fill="#e9b34e" ${T}/>
    ${riv([35, 35], [47, 35], [73, 35], [85, 35], [35, 63], [85, 63])}
    <path d="M45 70V54c0-8 6-12 15-12s15 4 15 12v16z" fill="#3a2328" ${S}/>${flame(59, 69, 1.05)}
    <circle cx="60" cy="24" r="7.500" fill="#fffaf0" ${T}/><path class="a-needle" d="M60 24l4-4" stroke="#d13b2a" stroke-width="2" stroke-linecap="round"/>`,
  winch: `
    <path d="M16 72h88v8H16z" fill="#8a5a3c" ${S}/>
    <path d="M24 72 34 26h10l8 46zM96 72 86 26H76l-8 46z" fill="#2f9a91" ${S}/>
    <g transform="translate(60 42)"><rect x="-22" y="-17" width="44" height="34" rx="4" fill="#c98b52" ${S}/>
      <path d="M-14-17v34M-7-17v34M0-17v34M7-17v34M14-17v34" stroke="#f5dda8" stroke-width="4"/><path d="M-17.500-17v34M-10.500-17v34M-3.500-17v34M3.500-17v34M10.500-17v34M17.500-17v34" stroke="${INK}" stroke-opacity=".5" stroke-width="1.400"/></g>
    ${gear(26, 42, 12, 8, '#e2b04a', 'a-turn')}
    <g transform="translate(94 42)"><g class="a-turn"><path d="M0 0v-18" ${S} stroke-width="5"/><path d="M0 0v-18" stroke="#b9c2cc" stroke-width="3"/><circle cy="-19" r="5" fill="#d9483b" ${T}/></g><circle r="5" fill="#fff3da" ${T}/></g>
    <path d="M60 25V8" stroke="${INK}" stroke-width="3"/><path d="M60 25V8" stroke="#f5dda8" stroke-width="1.500"/>
    <g class="a-bob"><rect x="52" y="0" width="15" height="19" rx="2" fill="#fffaf0" ${T} transform="rotate(-7 60 10)"/><path d="M56 6h7M56 10h7" stroke="#2f9a91" stroke-width="2"/></g>`,
  dynamo: `
    <path d="M22 70h76v10H22z" fill="#4a5a78" ${S}/>
    <path d="M34 70 42 56h36l8 14z" fill="#6d80a4" ${S}/>
    <circle cx="60" cy="38" r="29" fill="#4a5a78" ${S}/>
    <circle cx="60" cy="38" r="22" fill="#26304a" ${T}/>
    ${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-7" y="-29" width="14" height="11" rx="2" fill="#e08a45" ${T} transform="translate(60 38) rotate(${a})"/>`).join('')}
    <g transform="translate(60 38)"><g class="a-turn"><path d="M-15-4h30v8h-30z" fill="#f4c216" ${T}/><path d="M-4-15h8v30h-8z" fill="#ffe27a" ${T}/><circle r="5" fill="#fff3da" ${T}/></g></g>
    <path d="M24 26V12M96 26V12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="10" r="6" fill="#f4c216" ${T}/><circle cx="96" cy="10" r="6" fill="#f4c216" ${T}/>
    <path class="a-zap" d="M31 8l8 4-3 3 9 2" fill="none" stroke="#fff3a6" stroke-width="2.500"/><path class="a-zap" d="M89 8l-8 4 3 3-9 2" fill="none" stroke="#fff3a6" stroke-width="2.500"/>`,
  arc: `
    <path d="M24 72h72v8H24z" fill="#5c4a72" ${S}/>
    <path d="M32 46h56l-7 26H39z" fill="#8f77b5" ${S}/><path d="M37 50h12l4 19H42z" fill="#b8a2d8"/>
    <ellipse cx="60" cy="46" rx="28" ry="7" fill="#ff8a3a" ${S}/><ellipse cx="60" cy="46" rx="18" ry="3.500" fill="#ffd45e"/>
    <path d="M20 8 48 34" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M20 8 48 34" stroke="#c3ccd6" stroke-width="6.500" stroke-linecap="round"/>
    <path d="M100 8 72 34" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M100 8 72 34" stroke="#c3ccd6" stroke-width="6.500" stroke-linecap="round"/>
    <path d="M12 2h18v11H12zM90 2h18v11H90z" fill="#5dbb8a" ${T}/>
    <path class="a-zap" d="M50 34l5-6 3 8 4-9 3 8 5-2" fill="none" stroke="#5a2bd0" stroke-width="5" stroke-linejoin="round"/><path class="a-zap" d="M50 34l5-6 3 8 4-9 3 8 5-2" fill="none" stroke="#f2f0ff" stroke-width="2.200" stroke-linejoin="round"/>`,
  overheat: `
    <path d="M14 72h92v9H14z" fill="#4b3b42" ${S}/>
    <path d="M26 4h14v22H26zM80 4h14v22H80z" fill="#6d5560" ${S}/><path d="M23 2h20v7H23zM77 2h20v7H77z" fill="#f4c216" ${T}/>
    <path d="M20 22h80l6 50H14z" fill="#cf3b32" ${S}/><path d="M25 26h16l-3 42H20z" fill="#ec6a55"/>
    <path d="M20 22h80v7H20z" fill="#f4c216" ${T}/><path d="M28 22l-6 7M42 22l-6 7M56 22l-6 7M70 22l-6 7M84 22l-6 7M98 22l-6 7" stroke="${INK}" stroke-width="4"/>
    <path d="M34 36h52v28H34z" fill="#3a1c1c" ${S}/>${flame(47, 63, 1)}${flame(60, 64, 1.25)}${flame(74, 63, 1)}
    <path d="M34 36v28M47 36v28M60 36v28M73 36v28M86 36v28" stroke="${INK}" stroke-width="3"/>`,
  flywheel: `
    <path d="M18 72h84v8H18z" fill="#4d6a50" ${S}/>
    <path d="M40 72l16-34h8l16 34z" fill="#7fb87c" ${S}/>
    <g transform="translate(60 37)"><g class="a-turn"><circle r="33" fill="none" stroke="${INK}" stroke-width="13"/><circle r="33" fill="none" stroke="#e7e2d2" stroke-width="8.500"/><circle r="33" fill="none" stroke="#d9483b" stroke-width="8.500" stroke-dasharray="17.300 34.560"/>
      ${[0, 60, 120].map((a) => `<path d="M0-28V28" stroke="${INK}" stroke-width="6.500" transform="rotate(${a})"/><path d="M0-28V28" stroke="#e2b04a" stroke-width="3" transform="rotate(${a})"/>`).join('')}</g><circle r="8" fill="#fff3da" ${S}/><circle r="2.500" fill="${INK}"/></g>`,
  splitter: `
    <path d="M12 72h64v8H12z" fill="#5a6473" ${S}/>
    <path d="M18 22c0-10 10-12 22-12s22 2 22 12v50H18z" fill="#eadfc6" ${S}/><path d="M24 24c0-6 5-8 11-8v54H24z" fill="#fffaf0"/>
    <path d="M18 34h44v6H18zM18 58h44v6H18z" fill="#9aa5b1" ${T}/>
    <path d="M62 14h22v10H62zM62 38h30v10H62zM62 60h22v10H62z" fill="#9aa5b1" ${S}/>
    <path d="M84 10h16v18H84z" fill="#f2602c" ${S}/><path d="M92 34h16v18H92z" fill="#4fb6d6" ${S}/><path d="M84 57h16v17H84z" fill="#f4c216" ${S}/>
    <g transform="translate(40 8)"><g class="a-turn"><path d="M-12 0h24M0-6V6" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-12 0h24" stroke="#d9483b" stroke-width="3" stroke-linecap="round"/></g></g>
    <circle cx="40" cy="49" r="8" fill="#26304a" ${T}/><path class="a-zap" d="M42 43l-5 7h4l-2 6" fill="none" stroke="#f4c216" stroke-width="2.200"/>`,
  sweeper: `
    <path d="M14 72h92v8H14z" fill="#5a6473" ${S}/>
    <path d="M22 72V34h34v38z" fill="#b8a08a" ${S}/><path d="M22 46h34M22 58h34M34 34v12M44 46v12M32 58v14" ${T} opacity=".5"/><path d="M17 27h44v9H17z" fill="#8a6a54" ${S}/>
    <g class="a-bob"><path d="M39 32V4" stroke="${INK}" stroke-width="6"/><path d="M39 32V4" stroke="#c98b52" stroke-width="3"/><g transform="translate(39 14)" stroke="${INK}" stroke-width="3.200" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0 0V-14" transform="rotate(${i * 30})"/>`).join('')}</g><circle cx="39" cy="14" r="6" fill="#e2b04a" ${T}/></g>
    <path d="M66 72V48h32v24z" fill="#7fb87c" ${S}/><path d="M70 52h8v16h-8z" fill="#b4dba8"/><path d="M62 48h40l-7-12H69z" fill="#4d8a5a" ${S}/>
    <circle cx="86" cy="60" r="6" fill="#3a2328" ${T}/><path d="M56 62h10" stroke="${INK}" stroke-width="8"/><path d="M56 62h10" stroke="#9aa5b1" stroke-width="4"/>
    <path class="a-puff" d="M84 28c3-6 10-3 7 2" fill="none" stroke="#8b8592" stroke-width="3" stroke-linecap="round"/>`,
  whistle: `
    <path d="M16 72h88v8H16z" fill="#8a5a3c" ${S}/>
    <path d="M22 56h76v16H22z" fill="#f4e3c0" ${S}/><path d="M26 60h68" stroke="#fffaf0" stroke-width="3"/>
    ${[[34, 16, 11], [58, 6, 12], [82, 22, 10]].map(([x, y, w]) => `<path d="M${x - w} 56V${y + 6}a${w} 7 0 0 1 ${w * 2} 0v${50 - y}z" fill="#e2b04a" ${S}/><path d="M${x - w + 4} 52V${y + 8}" stroke="#ffe9a8" stroke-width="4" stroke-linecap="round"/><path d="M${x - w + 2} ${y + 24}h${w * 2 - 4}l-4 8h-${w * 2 - 12}z" fill="#5a3a30" ${T}/><path d="M${x} ${y}v-3" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`).join('')}
    <g class="a-puff" fill="#fff" ${T}><circle cx="98" cy="10" r="6"/><circle cx="107" cy="5" r="4"/><circle cx="16" cy="6" r="4.500"/></g>
    <path d="M100 64h10v-10" fill="none" stroke="${INK}" stroke-width="6"/><path d="M100 64h10v-10" fill="none" stroke="#d9483b" stroke-width="2.600"/>`,
  cam: `
    <path d="M12 72h96v8H12z" fill="#6a4a5a" ${S}/>
    <path d="M22 72V26h10v46zM88 72V26h10v46z" fill="#9aa5b1" ${S}/>
    <path d="M22 44h76" stroke="${INK}" stroke-width="9"/><path d="M22 44h76" stroke="#c3ccd6" stroke-width="4.500"/>
    <g transform="translate(46 44)"><g class="a-turn"><path d="M-12-6C-12-16-6-30 0-30S12-16 12-6 8 13 0 13-12 4-12-6z" fill="#e88aa0" ${S}/><path d="M-6-8c0-7 3-15 5-17" stroke="#ffc7d2" stroke-width="3.500" fill="none" stroke-linecap="round"/><circle r="5" fill="#fff3da" ${T}/></g></g>
    <g transform="translate(74 44) rotate(180)"><g class="a-turn"><path d="M-12-6C-12-16-6-30 0-30S12-16 12-6 8 13 0 13-12 4-12-6z" fill="#b8586e" ${S}/><path d="M-6-8c0-7 3-15 5-17" stroke="#e88aa0" stroke-width="3.500" fill="none" stroke-linecap="round"/><circle r="5" fill="#fff3da" ${T}/></g></g>
    <g class="a-bob"><path d="M36 4h48v8H36z" fill="#e2b04a" ${S}/><path d="M46 12v5M74 12v5" stroke="${INK}" stroke-width="5"/></g>`,
  sorter: `
    <path d="M12 72h96v8H12z" fill="#4d6a50" ${S}/>
    <path d="M18 72V30h40v42z" fill="#8ec96b" ${S}/><path d="M22 34h8v34h-8z" fill="#c4e6a4"/>
    <path d="M34 36h20v8H34zM34 48h20v8H34zM34 60h20v8H34z" fill="#2f4a3a" ${T}/><path d="M37 34l12-4 2 7M37 47l13-3 2 6" fill="#fffaf0" ${T}/>
    <path d="M64 72 70 58h34l4 14z" fill="#c98b52" ${S}/><path d="M72 58 78 40h18l4 18z" fill="#fffaf0" ${T}/><path d="M80 46h13M79 51h15" stroke="#2f8f8b" stroke-width="2.200"/>
    <path d="M38 30V12h46" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M38 30V12h46" fill="none" stroke="#e2b04a" stroke-width="4" stroke-linejoin="round"/>
    <g class="a-bob"><path d="M86 12v12" stroke="${INK}" stroke-width="3.500"/><path d="M76 34c0-8 4-11 10-11s10 3 10 11l-5-3c0-3-2-4-5-4s-5 1-5 4z" fill="#d9483b" ${S}/></g><circle cx="38" cy="12" r="5" fill="#fff3da" ${T}/>`,
  copier: `
    <path d="M14 72h92v8H14z" fill="#5c4a72" ${S}/>
    <path d="M22 72V14h12v58zM86 72V14h12v58z" fill="#a77fc4" ${S}/><path d="M25 20h3v48h-3zM89 20h3v48h-3z" fill="#d9c2ee"/><path d="M16 6h88v12H16z" fill="#8f5bb0" ${S}/>
    <path d="M56 18h8v20h-8z" fill="#c3ccd6" ${S}/><path d="M56 23h8M56 28h8M56 33h8" ${T}/>
    <g class="a-bob"><path d="M38 36h44v10H38z" fill="#e2b04a" ${S}/><path d="M42 46h36v4H42z" fill="#5a3a30" ${T}/></g>
    <path d="M34 62h52v10H34z" fill="#c98b52" ${S}/><path d="M44 56h16v7H44z" fill="#fffaf0" ${T}/><path d="M62 56h16v7H62z" fill="#d9c2ee" ${T}/>
    <g transform="translate(60 10)"><g class="a-turn"><path d="M-16 0h32" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-16 0h32" stroke="#c3ccd6" stroke-width="3" stroke-linecap="round"/><circle cx="-17" r="4" fill="#d9483b" ${T}/><circle cx="17" r="4" fill="#d9483b" ${T}/></g></g>`,
  wheel: `
    <path d="M20 72h80v8H20z" fill="#5a6473" ${S}/>
    <path d="M44 72 50 34h20l6 38z" fill="#fff6e0" ${S}/><path d="M50 40h5l-3 28h-4z" fill="#fff"/><path d="M54 72V60a6 6 0 0 1 12 0v12z" fill="#8a5a3c" ${T}/><path d="M46 38c2-12 26-12 28 0z" fill="#2f9a91" ${S}/>
    <g transform="translate(60 36)"><g class="a-turn">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M0 0V-34" stroke="${INK}" stroke-width="4"/><path d="M2-8h12l3-25H2z" fill="#cfeef8" ${T}/><path d="M2-16h13M2-24h14M8-8v-25" stroke="#4fb6d6" stroke-width="1.500"/></g>`).join('')}</g><circle r="6" fill="#e2b04a" ${T}/></g>`,
  tank: `
    <path d="M20 72h16v9H20zM84 72h16v9H84z" fill="#4b3b42" ${S}/>
    <rect x="10" y="26" width="100" height="46" rx="23" fill="#3f8f88" ${S}/><path d="M26 33c-6 4-8 9-8 15" stroke="#8fd0c8" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M34 26v46M86 26v46" stroke="${INK}" stroke-width="7"/><path d="M34 26v46M86 26v46" stroke="#e2b04a" stroke-width="3.500"/>
    <circle cx="60" cy="49" r="17" fill="#fffaf0" ${S}/><path d="M48 55a13 13 0 0 1 24 0" fill="none" stroke="#e6d9c0" stroke-width="4"/><path d="M48 52a13 13 0 0 1 6-12" fill="none" stroke="#4fb6d6" stroke-width="4"/><path d="M66 40a13 13 0 0 1 6 12" fill="none" stroke="#f2602c" stroke-width="4"/><path class="a-needle" d="M60 51l7-9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="51" r="3" fill="#d9483b" ${T}/>
    <path d="M54 26V14h12v12z" fill="#9aa5b1" ${S}/><g transform="translate(60 11)"><g class="a-turn"><path d="M-15 0h30M0-6V6" stroke="${INK}" stroke-width="6.500" stroke-linecap="round"/><path d="M-15 0h30" stroke="#d9483b" stroke-width="3.200" stroke-linecap="round"/></g></g>`,
  scrap: `
    <path d="M18 71h84v8H18z" fill="#5a6473" ${S}/>
    <path d="M34 71V40c0-10 10-14 26-14s26 4 26 14v31z" fill="#8d8f6a" ${S}/><path d="M40 68V42c0-7 5-10 12-11v37z" fill="#b3b58a"/>
    <path d="M26 22h68L80 34H40z" fill="#c3ccd6" ${S}/>
    <g class="a-bob"><rect x="52" y="2" width="17" height="22" rx="2" fill="#fffaf0" ${T} transform="rotate(9 60 12)"/><path d="M52 22 69 4" stroke="#d13b2a" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M46 66V54h28v12z" fill="#3a2328" ${S}/><path d="M52 54v12M58 54v12M64 54v12M70 54v12" stroke="${INK}" stroke-width="2"/>${flame(60, 66, 0.6)}
    <path d="M86 44h12v-14h8" fill="none" stroke="${INK}" stroke-width="8"/><path d="M86 44h12v-14h8" fill="none" stroke="#9aa5b1" stroke-width="4"/>`,
  lathe: `
    <path d="M10 66h100v7H10z" fill="#4f7fb0" ${S}/><path d="M18 73h12v8H18zM90 73h12v8H90z" fill="#3a5f88" ${S}/>
    <path d="M12 26h28v40H12z" fill="#6ea0d2" ${S}/><path d="M16 30h9v32h-9z" fill="#a5c8ea"/><circle cx="31" cy="38" r="4" fill="#d9483b" ${T}/><path d="M28 50h7M28 56h7" ${T}/>
    <path d="M40 42h18v9H40z" fill="#c3ccd6" ${S}/>
    ${gear(66, 46, 16, 9, '#e2a050', 'a-turn')}
    <path d="M96 66V40l8-6v32z" fill="#6ea0d2" ${S}/><path d="M98 48 84 46l-2 4 16 5z" fill="#c3ccd6" ${S}/>
    <path class="a-puff" d="M80 34c3-5 8-3 7 1M86 26c4-3 7 0 5 3" fill="none" stroke="#e2a050" stroke-width="2.400" stroke-linecap="round"/>`,
};
export const machineArt = (id, cls = '') => `<svg class="mart ${cls}" viewBox="0 0 120 84" aria-hidden="true">${ART[id]}</svg>`;
export const hasMachineArt = (id) => !!ART[id];
