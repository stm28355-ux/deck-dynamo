// 力の印（形と色の2つで見分ける）と、小さな印。SVG の symbol を1回だけ置き、どこでも use で使う。
// 流れる力は canvas で描くので、同じ形を Path2D にも使う（PATHS）。viewBox は 24×24。
export const INK = '#3b2a30';
export const TINT = {
  f: { main: '#f2602c', light: '#ffc24a', deep: '#b8321c', pale: '#ffd9b8' },
  s: { main: '#4fb6d6', light: '#e9fbff', deep: '#22728f', pale: '#cfeef8' },
  t: { main: '#f4c216', light: '#fff3a6', deep: '#a26c00', pale: '#fff0b0' },
};
export const PATHS = {
  f: 'M12 1.5c1 3.4 6.8 6.3 6.8 12.6 0 4.6-3 8.1-6.8 8.1s-6.8-3.4-6.8-7.6c0-2.8 1.4-4.6 2.7-6 .3 1.6 1 2.6 2 3 .1-4 .6-7.4 2.1-10.1z',
  s: 'M6.6 19.5a4.9 4.9 0 0 1-.7-9.7 5.7 5.7 0 0 1 10.6-2.3 6 6 0 0 1 1.3 12z',
  t: 'M13.8 1 4.6 13.4h5.5L8.4 23l10.4-13.3h-6z',
};
const IN = {
  f: 'M12 12.2c.7 1.8 3 2.7 3 5.3 0 1.9-1.3 3.2-3 3.2s-3-1.3-3-3.1c0-2.2 2.2-3 3-5.4z',
  s: 'M7 17a2.7 2.7 0 0 1 .4-5 3.8 3.8 0 0 1 5.4-2.6',
  t: 'M12.2 5.6 8.6 11.4h3l-.8 4.4',
};
const sym = (id, body, vb = '0 0 24 24') => `<symbol id="i-${id}" viewBox="${vb}">${body}</symbol>`;
const line = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;

export const DEFS = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${sym('f', `<path d="${PATHS.f}" fill="${TINT.f.main}" ${line}/><path d="${IN.f}" fill="${TINT.f.light}"/>`)}
${sym('s', `<path d="${PATHS.s}" fill="${TINT.s.light}" ${line}/><path d="M5 17.3a4 4 0 0 0 2 .7h10a4.3 4.3 0 0 0 3.6-2" fill="none" stroke="${TINT.s.main}" stroke-width="2.6" stroke-linecap="round"/><path d="${IN.s}" fill="none" stroke="${TINT.s.main}" stroke-width="1.5" stroke-linecap="round"/>`)}
${sym('t', `<path d="${PATHS.t}" fill="${TINT.t.main}" ${line}/><path d="${IN.t}" fill="none" stroke="${TINT.t.light}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`)}
${sym('of', `<path d="${PATHS.f}" fill="#fff" fill-opacity=".22" stroke="#6d5550" stroke-width="1.7" stroke-dasharray="2.6 2"/>`)}
${sym('os', `<path d="${PATHS.s}" fill="#fff" fill-opacity=".22" stroke="#6d5550" stroke-width="1.7" stroke-dasharray="2.6 2"/>`)}
${sym('ot', `<path d="${PATHS.t}" fill="#fff" fill-opacity=".22" stroke="#6d5550" stroke-width="1.7" stroke-dasharray="2.6 2"/>`)}
${sym('card', `<rect x="9" y="3" width="11" height="16" rx="1.6" fill="#e9d6ae" ${line} transform="rotate(10 14 11)"/><rect x="4" y="4.5" width="11.5" height="16.5" rx="1.6" fill="#fffaf0" ${line}/><path d="M7 9h5.5M7 12.5h5.5" stroke="#2f8f8b" stroke-width="1.8" stroke-linecap="round"/>`)}
${sym('gear', `<path d="M10.2 2h3.6l.6 2.7 2 .9 2.4-1.5 2.5 2.6-1.5 2.4.9 2 2.7.6v3.4l-2.7.7-.9 2 1.5 2.3-2.5 2.6-2.4-1.5-2 .8-.6 2.8h-3.6l-.6-2.8-2-.8-2.4 1.5-2.5-2.6 1.5-2.3-.9-2L.6 15v-3.4l2.7-.6.9-2-1.5-2.4 2.5-2.6 2.4 1.5 2-.9z" fill="#dc9a4a" ${line} transform="translate(1.2 1.1) scale(.9)"/><circle cx="12" cy="12.8" r="3.4" fill="#fff3da" ${line}/>`)}
${sym('soot', `<path d="M4 17c-2-3 1-5 2-5 0-4 4-6 7-4 4-1 7 2 6 5 3 2 1 6-2 6H7c-1.500 0-2.500-.800-3-2z" fill="#5b5560" ${line}/><circle cx="9.500" cy="13.500" r="1.300" fill="#8b8592"/><circle cx="14.500" cy="12" r="1.600" fill="#8b8592"/><circle cx="13" cy="16" r="1" fill="#8b8592"/>`)}
${sym('scrap', `<rect x="6" y="3" width="12" height="17" rx="1.6" fill="#fffaf0" ${line}/><path d="M4 21 20 3" stroke="#d13b2a" stroke-width="3" stroke-linecap="round"/>`)}
${sym('build', `<rect x="3" y="3" width="18" height="18" rx="2" fill="#2d6fae" ${line}/><path d="M6.500 16.500 12 6.500l5.500 10zM8.500 13h7" fill="none" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>`)}
${sym('twice', `<path d="M4 6l7 6-7 6zM12 6l8 6-8 6z" fill="#5dbb8a" ${line}/>`)}
${sym('fire', `<path d="M6 10h8l3-4 3 1-1 5v7H6z" fill="#7fb8a8" ${line}/><path d="M3 13.500h3M9 6.500c0-2 2-1.500 2-3.500" stroke="${INK}" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M20 13c1.500 2 2 3 2 4a1.800 1.800 0 0 1-3.600 0c0-1 .6-2 1.600-4z" fill="#f4c216" ${line}/>`)}
${sym('spin', `<circle cx="12" cy="12" r="9" fill="#8ec9a6" ${line}/><path d="M12 3v18M3 12h18M5.600 5.600l12.800 12.800M18.400 5.600 5.600 18.400" stroke="${INK}" stroke-width="1.400"/><circle cx="12" cy="12" r="3" fill="#fff3da" ${line}/>`)}
${sym('mach', `<path d="M3 20h18v-7l-5 3v-3l-5 3V9H5z" fill="#c9a0c0" ${line}/><path d="M6 9V4h4v5" fill="#8f77b5" ${line}/><path d="M7 16.500h2M12 17.500h2M16.500 17.500h2" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/>`)}
${sym('echo', `<rect x="3" y="6" width="9" height="13" rx="1.500" fill="#fffaf0" ${line}/><path d="M15 8.500c2 2 2 6 0 8M18 6c3.300 3.500 3.300 9.500 0 13" fill="none" stroke="#2f8f8b" stroke-width="2.600" stroke-linecap="round"/><path d="M5.500 10h4M5.500 13h4" stroke="#2f8f8b" stroke-width="1.700" stroke-linecap="round"/>`)}
${sym('tank', `<rect x="2.500" y="6" width="19" height="13" rx="6" fill="#3f8f88" ${line}/><path d="M7 6.500v12M17 6.500v12" stroke="${INK}" stroke-width="1.400"/><circle cx="12" cy="12.500" r="3" fill="#fff3da" ${line}/><path d="M12 6V3M10 3h4" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`)}
${sym('nosoot', `<path d="M5 18c-2-3 1-5 2-5 0-4 4-6 7-4 4-1 6 2 5 5 3 2 1 5-2 5H8c-1.500 0-2.500-.500-3-1z" fill="#8b8592" ${line}/><path d="M4 21 20 3" stroke="#d13b2a" stroke-width="3" stroke-linecap="round"/>`)}
${sym('back', `<path d="M13 3.500a8.500 8.500 0 1 1-8 5.600" fill="none" stroke="${INK}" stroke-width="5.400" stroke-linecap="round"/><path d="M13 3.500a8.500 8.500 0 1 1-8 5.600" fill="none" stroke="#e88aa0" stroke-width="2.600" stroke-linecap="round"/><path d="M8 3.200 3.300 8.800 10 10.500z" fill="#e88aa0" ${line}/>`)}
${sym('take', `<rect x="7" y="2.500" width="10" height="13" rx="1.500" fill="#fffaf0" ${line}/><path d="M3 17c4 5 14 5 18 0l-3-1.500c-3 2.500-9 2.500-12 0z" fill="#8ec96b" ${line}/><path d="M12 12V6M9.500 8.500 12 6l2.500 2.500" fill="none" stroke="#2f8f8b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`)}
${sym('copy', `<rect x="9" y="3" width="11" height="14" rx="1.500" fill="#d9c2ee" ${line}/><rect x="4" y="7" width="11" height="14" rx="1.500" fill="#fffaf0" ${line}/><path d="M9.500 10.500v7M6 14h7" stroke="#8f5bb0" stroke-width="2.200" stroke-linecap="round"/>`)}
${sym('moon', `<path d="M16.500 3a9 9 0 1 0 5 12.500A8 8 0 0 1 16.500 3z" fill="#ffe27a" ${line}/>`)}
${sym('arrow', `<path d="M5 12h12M12 6l6 6-6 6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`)}
${sym('sun', `<circle cx="12" cy="12" r="5.500" fill="#ffd84a" ${line}/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M19.400 4.600l-2 2M6.600 17.400l-2 2" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>`)}
${sym('undo', `<path d="M8 5 3.500 9.500 8 14M4 9.500h10a5.500 5.500 0 0 1 0 11H9" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`)}
${sym('help', `<path d="M7.500 8.500a4.500 4.500 0 1 1 6.500 4c-1.500.8-2 1.500-2 3" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/><circle cx="12" cy="20" r="1.800" fill="currentColor"/>`)}
${sym('set', `<path d="M4 7h9M18 7h2M4 17h3M12 17h8" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><circle cx="15.500" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="9.500" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/>`)}
${sym('lock', `<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="${INK}" stroke-width="4.600"/><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="#c3ccd6" stroke-width="2"/><rect x="4" y="10.500" width="16" height="11.500" rx="2.500" fill="#e2b04a" ${line}/><circle cx="12" cy="15.500" r="1.800" fill="${INK}"/><path d="M12 16v2.800" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>`)}
${sym('log', `<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M9 8h6M9 12h6M5 18a3 3 0 0 1 3-2h11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>`)}
${sym('map', `<path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>`)}
</defs></svg>`;

export const icon = (id, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`;
// 力の印を n 個（多いときは印＋数）
export const pips = (c, n, max = 4) => (n <= max ? icon(c).repeat(n) : `${icon(c)}<b>${n}</b>`);
