export const COLORS = ['#E8B4B8', '#B5D3E7', '#B8D8C8', '#F2DFA7', '#CFC6EA', '#EBC7A8', '#E3C1DA', '#CFDDB0'];

const I = '#1E1147';
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, color = I, w = 2.5) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const pair = (fn) => fn(-1) + fn(1);
const ears = (dx, y, r, fill, inner) => pair((s) => circle(32 + s * dx, y, r, fill) + (inner ? circle(32 + s * dx, y, r / 2, inner) : ''));
const points = (fill, inner) => shape('M13 30L15 8l15 12zM51 30L49 8L34 20z', fill) + (inner ? shape('M17 23l1-9 7 7zM47 23l-1-9-7 7z', inner) : '');
const eyes = (y = 33, dx = 8, r = 3.5) => pair((s) => circle(32 + s * dx, y, r, I) + circle(32 + s * dx + 1.2, y - 1.2, r / 3, '#fff'));
const smile = (y = 43) => line(`M26 ${y}q6 6 12 0`);
const head = (fill, rx = 21, ry = 20) => oval(32, 36, rx, ry, fill);
const snout = (fill, nose = I) => oval(32, 44, 11, 8, fill) + oval(32, 40.5, 4, 2.8, nose) + line('M32 43v3m-4 1q4 3 8 0', I, 2);

// Original characters, drawn here as inline SVG.
const FACES = [
  // cat
  () => points('#8D99AE', '#FFB3C1') + head('#8D99AE') + eyes() + shape('M29 40h6l-3 4z', '#E8B4B8') + line('M32 44q-3 4-6 1m6-1q3 4 6 1', I, 2) + line('M8 39l13 2M8 46l13-1M56 39l-13 2M56 46l-13-1', '#fff', 1.6),
  // dog
  () => head('#D99A5B') + pair((s) => oval(32 + s * 19, 30, 7, 15, '#8D5524')) + eyes() + snout('#F6D7B0') + shape('M29 49h6v3a3 3 0 0 1-6 0z', '#E8B4B8'),
  // panda
  () => ears(16, 18, 8, I) + head('#fff') + pair((s) => oval(32 + s * 9, 33, 6.5, 8, I) + circle(32 + s * 8, 32, 2.6, '#fff')) + oval(32, 43, 4, 2.8, I) + smile(47),
  // tiger
  () => ears(16, 18, 7, '#EBC7A8', '#fff') + head('#EBC7A8') + line('M32 17v8M24 19l3 6M40 19l-3 6M12 33l8 2M52 33l-8 2M13 42l7-1M51 42l-7-1', I, 3) + eyes() + snout('#fff', '#E8B4B8'),
  // frog
  () => head('#57CC70', 23, 18) + ears(12, 20, 10, '#57CC70') + pair((s) => circle(32 + s * 12, 20, 7, '#fff') + circle(32 + s * 12, 21, 3.5, I)) + line('M19 40q13 12 26 0', I, 3) + ears(16, 40, 3, '#FF8FA3'),
  // lion
  () => Array.from({ length: 12 }, (_, i) => circle(32 + 21 * Math.cos((i * Math.PI) / 6), 35 + 21 * Math.sin((i * Math.PI) / 6), 8, '#B5651D')).join('') + circle(32, 36, 19, '#FFC857') + eyes() + snout('#FFE6B0'),
  // rabbit
  () => pair((s) => oval(32 + s * 10, 15, 6, 15, '#F4F1F8') + oval(32 + s * 10, 15, 2.8, 11, '#FFB3C1')) + oval(32, 40, 20, 18, '#F4F1F8') + eyes(36) + oval(32, 43, 3, 2.2, '#E8B4B8') + line('M32 45v3', I, 2) + shape('M28 48h8v6h-8z', '#fff') + line('M28 48h8v6h-8zM32 48v6', I, 1.5),
  // fox
  () => points('#F3722C', I) + head('#F3722C') + shape('M11 37q13 1 21 19q8-18 21-19q-3 19-21 19t-21-19z', '#fff') + eyes() + oval(32, 49, 4, 3, I),
  // koala
  () => ears(19, 24, 11, '#A8B0BD', '#F7D6E0') + head('#A8B0BD', 19, 19) + eyes(33, 9) + oval(32, 41, 6, 8, '#3A3350') + smile(51),
  // penguin
  () => head('#27213F') + shape('M32 26c-6-9-17-4-16 6c1 14 9 20 16 22c7-2 15-8 16-22c1-10-10-15-16-6z', '#fff') + eyes(34, 7) + shape('M26 41h12l-6 8z', '#EBC7A8'),
  // monkey
  () => ears(21, 36, 9, '#8D5524', '#F6D7B0') + head('#8D5524', 19, 20) + circle(25, 33, 8, '#F6D7B0') + circle(39, 33, 8, '#F6D7B0') + oval(32, 45, 13, 9, '#F6D7B0') + eyes() + line('M29 41h1m4 0h1') + smile(47),
  // owl
  () => points('#7B5E57') + head('#7B5E57') + pair((s) => circle(32 + s * 9, 32, 10, '#F2DFA7') + circle(32 + s * 9, 32, 5, I) + circle(32 + s * 9 + 2, 30, 1.6, '#fff')) + shape('M28 40h8l-4 8z', '#EBC7A8') + line('M22 49q3 3 6 0q4 3 8 0q3 3 6 0', '#F6D7B0', 2),
  // unicorn
  () => points('#fff', '#FFB3C1') + shape('M27 19L32 1l5 18z', '#F2DFA7') + head('#fff', 19, 20) + shape('M13 36q0-21 25-19q-8 3-9 9q-8 0-16 10z', '#E3C1DA') + eyes(34) + oval(32, 46, 10, 7, '#FFD6E8') + pair((s) => circle(32 + s * 4, 45, 1.6, I)) + line('M28 50q4 2 8 0', I, 1.8),
  // robot
  () => line('M32 17V7') + circle(32, 6, 4, '#E8B4B8') + shape('M7 30h6v14H7zM51 30h6v14h-6z', '#6C7A89') + `<rect x="12" y="17" width="40" height="40" rx="9" fill="#B8C4D0"/><rect x="18" y="25" width="28" height="14" rx="7" fill="${I}"/>` + circle(26, 32, 3.5, '#4CFFD2') + circle(38, 32, 3.5, '#4CFFD2') + line('M23 48h18m-13-3v6m8-6v6', I, 2),
  // alien
  () => line('M22 18l-6-11M42 18l6-11', '#80ED99', 3) + ears(16, 7, 4, '#80ED99') + shape('M32 13c16 0 23 10 21 21c-2 12-13 23-21 23S13 46 11 34c-2-11 5-21 21-21z', '#80ED99') + pair((s) => `<ellipse cx="${32 + s * 10}" cy="34" rx="6" ry="9" fill="${I}" transform="rotate(${s * -30} ${32 + s * 10} 34)"/>` + circle(32 + s * 9, 31, 2, '#fff')) + smile(48),
  // ghost
  () => shape('M13 56V31a19 19 0 0 1 38 0v25l-6-5-6 6-7-6-7 6-6-6z', '#fff') + eyes(31, 7, 4) + oval(32, 43, 5, 6, I) + ears(14, 39, 3, '#FFB3C1'),
  // octopus
  () => line('M16 42q-7 6-2 12M25 46q-4 8 1 12M39 46q4 8-1 12M48 42q7 6 2 12', '#C77DFF', 7) + oval(32, 29, 21, 20, '#C77DFF') + eyes(31, 8, 4) + smile(39) + circle(22, 18, 2.5, '#E5C1FF') + circle(29, 14, 1.8, '#E5C1FF'),
  // pig
  () => points('#FF9EBB', '#E76F91') + head('#FF9EBB') + eyes(31) + oval(32, 43, 10, 7, '#FF7AA2') + pair((s) => oval(32 + s * 4, 43, 2, 3, I)) + smile(51),
  // bear
  () => ears(16, 19, 9, '#9C6644', '#DDB892') + head('#9C6644') + eyes() + snout('#DDB892'),
  // chick
  () => line('M32 16q-4-9 3-12M32 16q4-8 10-7', '#FFB703', 3) + circle(32, 37, 21, '#FFE066') + eyes(32) + shape('M25 39h14l-7 6z', '#FB8500') + shape('M27 43h10l-5 5z', '#E36414') + ears(14, 41, 3.5, '#FF9F80'),
  // ninja
  () => shape('M48 24l13-5-4 9 5 6-14-4z', I) + circle(32, 35, 22, '#2B2D42') + `<rect x="14" y="25" width="36" height="14" rx="7" fill="#F6C89F"/>` + eyes(32, 8, 3) + line('M19 27l9 3M45 27l-9 3') + line('M12 23q20-8 40 0', '#E63946', 5),
  // pirate
  () => head('#F6C89F', 19, 19) + shape('M12 28q2-20 20-20t20 20q-20-8-40 0z', '#E63946') + circle(24, 17, 2, '#fff') + circle(34, 14, 2, '#fff') + circle(43, 19, 2, '#fff') + line('M14 27l34 10', I, 2) + circle(40, 34, 6, I) + circle(24, 34, 3.5, I) + line('M24 45q8 7 16 0', I, 3),
  // wizard
  () => circle(32, 39, 17, '#F6C89F') + shape('M16 40q4 6 9 3q7 4 14 0q5 3 9-3q0 18-16 23q-16-5-16-23z', '#fff') + eyes(34, 7, 3) + circle(32, 40, 3.5, '#E8A87C') + line('M28 47q4 3 8 0', I, 2) + shape('M12 28L36 1l16 27q-20-8-40 0z', '#5A4FCF') + circle(33, 14, 2.5, '#F2DFA7') + circle(40, 21, 1.8, '#F2DFA7'),
  // dinosaur
  () => shape('M15 20l3-12 8 8 6-13 7 13 9-8 2 13z', '#EBC7A8') + head('#2A9D8F') + eyes(31, 9, 4) + pair((s) => circle(32 + s * 4, 40, 1.5, I)) + line('M19 45q13 9 26 0', I, 3) + shape('M24 48l3 5 3-3zM34 50l3 3 3-5z', '#fff'),
];
export const CHARACTERS = FACES.length;

export function avatar({ c = 0, k = 0 } = {}, size = 40) {
  return `<svg class="av" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="20" fill="${COLORS[c] ?? COLORS[0]}"/>${(FACES[k] ?? FACES[0])()}</svg>`;
}

export const logo = `<svg width="68" height="68" viewBox="0 0 72 72" role="img" aria-label="PictureMee logo"><path d="M16 4h40a14 14 0 0 1 14 14v28a14 14 0 0 1-14 14H32L14 70l3-11A14 14 0 0 1 2 46V18A14 14 0 0 1 16 4z" fill="#F2DFA7" stroke="#27233A" stroke-width="3"/><circle cx="24" cy="27" r="5" fill="#1E1147"/><circle cx="43" cy="27" r="5" fill="#1E1147"/><path d="M22 40q11 12 24 0" fill="none" stroke="#1E1147" stroke-width="5" stroke-linecap="round"/><g transform="rotate(38 58 40)"><rect x="53" y="20" width="11" height="32" rx="2" fill="#E8B4B8" stroke="#1E1147" stroke-width="2.5"/><path d="M53 52h11l-5.5 11z" fill="#fff" stroke="#1E1147" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`;
