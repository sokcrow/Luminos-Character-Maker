// Arte original del duelo de prueba. Todo se dibuja aquí; nada viene de otros juegos.
const P = {
  flame: '<path d="M50 14Q70 36 62 48Q78 42 78 62Q76 86 50 88Q24 84 24 60Q24 44 38 34Q34 50 44 52Q54 40 50 14Z"/>',
  drop: '<path d="M50 12Q76 46 76 62Q74 86 50 88Q26 86 24 62Q24 46 50 12Z"/>',
  snow: '<path d="M46 12H54V88H46ZM15 33L19 26L85 67L81 74ZM81 26L85 33L19 74L15 67Z"/>',
  bolt: '<path d="M58 8L22 56H46L38 92L78 40H54Z"/>',
  shield: '<path d="M50 10L84 22V50Q80 78 50 92Q20 78 16 50V22Z"/>',
  sword: '<path d="M78 10L88 22L48 64L56 72L48 80L38 70L22 88L12 78L30 62L20 52L28 44L36 52Z"/>',
  up: '<path d="M50 12L86 50H64V88H36V50H14Z"/>', down: '<path d="M50 88L14 50H36V12H64V50H86Z"/>',
  eye: '<path fill-rule="evenodd" d="M6 50Q50 6 94 50Q50 94 6 50ZM50 32A18 18 0 1 0 50 68A18 18 0 1 0 50 32Z"/>',
  heart: '<path d="M50 88L16 52Q6 30 26 20Q42 14 50 32Q58 14 74 20Q94 30 84 52Z"/>',
  spiral: '<path fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" d="M50 52Q56 44 60 54Q60 68 46 66Q30 62 36 42Q46 24 66 34Q86 50 72 74Q50 94 26 78"/>',
  chain: '<path fill="none" stroke="currentColor" stroke-width="10" d="M30 20H48V46H30ZM52 54H70V80H52ZM44 40L56 60"/>',
  skull: '<path fill-rule="evenodd" d="M50 10Q86 12 84 48Q82 60 72 66V84H28V66Q18 60 16 48Q14 12 50 10ZM36 40A9 9 0 1 0 36 58A9 9 0 1 0 36 40ZM64 40A9 9 0 1 0 64 58A9 9 0 1 0 64 40Z"/>',
  star: '<path d="M50 8L61 39H92L67 58L76 90L50 70L24 90L33 58L8 39H39Z"/>',
  moon: '<path d="M62 10Q30 20 30 50Q30 82 64 90Q14 96 12 50Q14 8 62 10Z"/>',
  wave: '<path fill="none" stroke="currentColor" stroke-width="10" d="M10 34Q30 14 50 34T90 34M10 58Q30 38 50 58T90 58M10 82Q30 62 50 82T90 82"/>',
  flask: '<path d="M38 10H62V38L84 80Q82 90 72 90H28Q18 90 16 80L38 38Z"/>',
  hand: '<path d="M30 88V56L20 40L30 34L40 48V16H50V44H54V12H64V44H68V20H78V62L66 88Z"/>',
  book: '<path d="M10 20Q30 12 48 22V86Q30 76 10 84ZM52 22Q70 12 90 20V84Q70 76 52 86Z"/>',
  target: '<path fill-rule="evenodd" d="M50 8A42 42 0 1 0 50 92A42 42 0 1 0 50 8ZM50 22A28 28 0 1 1 50 78A28 28 0 1 1 50 22ZM50 38A12 12 0 1 0 50 62A12 12 0 1 0 50 38Z"/>',
  crack: '<path d="M40 8L56 34L44 46L62 64L48 92L52 66L34 48L46 34Z"/><path d="M14 40L34 48L16 62ZM86 34L62 50L84 66Z"/>',
};
const NAMES = {
  bleed: ['drop', '#d2453f'], rupture: ['crack', '#45b7a6'], tremor: ['wave', '#d8a53c'], tremor_burst: ['wave', '#f0c45c'], sinking: ['drop', '#4a78c4'],
  burn: ['flame', '#ef7a35'], poise: ['star', '#7cc6d8'], paralysis: ['bolt', '#d9c04a'], chill: ['snow', '#86cbe6'], frozen: ['snow', '#c3ecf8'],
  shock: ['bolt', '#f1d44c'], corrosion: ['flask', '#9abf3f'], poison: ['skull', '#8f6bd0'], decay: ['skull', '#8a7f75'], radiance: ['star', '#f4dc80'],
  haste: ['bolt', '#7ed3a5'], bind: ['chain', '#a78b6d'], fragile: ['crack', '#d98a8a'], protection: ['shield', '#7fb1dc'],
  blinded: ['eye', '#77707d'], charmed: ['heart', '#e07fae'], paralyzed: ['chain', '#e0c04c'], confusion: ['spiral', '#c583e0'], frightened: ['skull', '#b7a0d4'],
  grappling: ['hand', '#c7955f'], grappled: ['hand', '#c7955f'], restrained: ['chain', '#c08a5a'], incapacitated: ['spiral', '#d77fd6'], invisible: ['eye', '#b9d7e6'],
  petrified: ['shield', '#9b978e'], prone: ['down', '#b08e6a'], sleep: ['moon', '#8fa0e0'], exhaustion: ['down', '#8a8a92'], deafened: ['wave', '#77707d'],
  coin_head: ['star', '#e8c15a'], coin_tail: ['star', '#6d6574'], attack: ['sword', '#e6ddcf'], defense: ['shield', '#e6ddcf'], view: ['target', '#e6ddcf'], spells: ['book', '#e6ddcf'],
  items: ['flask', '#e6ddcf'], actions: ['hand', '#e6ddcf'], slash: ['sword', '#e6ddcf'], pierce: ['up', '#e6ddcf'], blunt: ['crack', '#e6ddcf'], stagger: ['crack', '#f0c45c'],
  evade: ['wave', '#bfe5df'], guard: ['shield', '#91d8e7'], counter: ['sword', '#f09693'], hp: ['heart', '#dd6a63'], sp: ['spiral', '#86a5e8'], observe: ['eye', '#e6ddcf'],
  grapple: ['hand', '#e6ddcf'], help: ['heart', '#e6ddcf'], retreat: ['down', '#e6ddcf'],
  wrath: ['flame', '#c8443c'], lust: ['heart', '#dd7a35'], sloth: ['moon', '#d9b23c'], gluttony: ['flask', '#84ab3f'], gloom: ['drop', '#4d9ec4'], pride: ['star', '#3d62c4'], envy: ['eye', '#8d55b8'], sinless: ['target', '#a59b8c'],
};
export function icon(slug) {
  let [shape, color] = NAMES[slug] || [];
  if (!shape) { shape = /up$|boost/.test(slug) ? 'up' : /down$/.test(slug) ? 'down' : /heal/.test(slug) ? 'heart' : 'target'; color = shape === 'up' ? '#7ccf9a' : shape === 'down' ? '#d97a72' : '#d9cbb0'; }
  const coin = slug.startsWith('coin_');
  const frame = coin ? `<circle cx="50" cy="50" r="47" fill="#241c22" stroke="${color}" stroke-width="5"/><circle cx="50" cy="50" r="37" fill="none" stroke="${color}" stroke-width="2" opacity=".6"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 100 100">${frame}<g fill="${color}" color="${color}" stroke-linejoin="round" ${coin ? 'transform="translate(25 25) scale(.5)"' : 'stroke="#120d12" stroke-width="3" paint-order="stroke"'}>${P[shape]}</g></svg>`;
}
export const slugFor = name => NAMES[name] ? name : name;

const POSES = {
  idle: [0, 0, 0, 0, 0],
  walk1: [6, 16, -22, 24, -22, 0, -4], walk2: [6, -12, 20, -18, 20, 0, 0],
  attack: [14, 46, 34, 26, -26, 14, 4], cast: [-4, -30, 112, 6, -8],
  hit: [-15, 30, 40, -10, 14, -12, 6], guard: [-5, -26, -58, 12, -12, 0, 8],
};
export const GESTOS = Object.keys(POSES).filter(name => name !== 'idle');

// Personajes de cuerpo entero, 360 x 520. dir -1 mira a la izquierda.
export function sprite({ coat, dark, trim, shirt, hair, skin = '#e9c4a4', style = 'corto', prop = 'espada', eye = '#2b2027', dir = 1, legs = '#1f1b24', mask = false }, pose = 'idle') {
  // Giros en grados: cuerpo, brazo con arma, brazo libre, pierna trasera y pierna delantera.
  const [lean, front, back, legA, legB, dx = 0, dy = 0] = POSES[pose] || POSES.idle;
  const hairs = {
    corto: `<path d="M136 92Q132 40 184 36Q234 40 230 94Q222 74 208 68Q180 78 154 66Q142 76 136 92Z" fill="${hair}"/>`,
    largo: `<path d="M130 150Q116 40 184 34Q250 42 236 152Q228 118 226 82Q190 82 160 64Q144 84 142 116Z" fill="${hair}"/>`,
    capucha: `<path d="M118 142Q108 30 184 20Q260 30 250 142Q240 110 226 78Q184 48 142 78Q128 110 118 142Z" fill="${coat}"/><path d="M142 78Q184 48 226 78L220 92Q184 66 148 92Z" fill="${dark}"/>`,
    cresta: `<path d="M150 78Q152 30 200 14Q190 34 214 32Q206 48 222 60Q208 62 216 76Q180 60 150 78Z" fill="${hair}"/>`,
  };
  const props = {
    espada: `<g transform="rotate(28 268 300)"><path d="M262 96L274 96L272 300H264Z" fill="#dfe3ea"/><path d="M268 96V300" stroke="#8f97a5" stroke-width="2"/><path d="M246 300H290V309H246Z" fill="${trim}"/><path d="M263 309H273V348H263Z" fill="#3a2a22"/></g>`,
    cuchillo: `<g transform="rotate(34 266 300)"><path d="M258 190Q286 214 280 300H260Z" fill="#dfe3ea"/><path d="M256 300H284V308H256Z" fill="${trim}"/><path d="M262 308H278V346H262Z" fill="#3a2a22"/></g>`,
    pincel: `<g transform="rotate(20 268 300)"><path d="M264 150H272V360H264Z" fill="#6d4a34"/><path d="M262 132H274V154H262Z" fill="${trim}"/><path d="M262 132Q254 104 270 84Q282 108 274 132Z" fill="#b22f3a"/></g>`,
    maza: `<g transform="rotate(26 268 300)"><path d="M263 170H273V350H263Z" fill="#5a4132"/><circle cx="268" cy="150" r="27" fill="#777d88"/><path d="M268 112L276 126H260ZM268 188L276 174H260ZM230 150L244 142V158ZM306 150L292 142V158Z" fill="#9aa1ad"/></g>`,
    baston: `<g transform="rotate(10 272 300)"><path d="M268 120H276V420H268Z" fill="#4a3a4c"/><circle cx="272" cy="106" r="19" fill="${trim}"/><circle cx="266" cy="100" r="6" fill="#fff" opacity=".7"/></g>`,
  };
  const guante = (x, y) => `<path d="M${x - 24} ${y - 26}H${x + 24}V${y + 12}Q${x} ${y + 34} ${x - 24} ${y + 12}Z" fill="#7d8795"/><path d="M${x - 24} ${y - 26}H${x + 24}V${y - 14}H${x - 24}Z" fill="${trim}"/><circle cx="${x}" cy="${y + 2}" r="8" fill="#ffb04d"/>`;
  const body = `
  <ellipse cx="184" cy="500" rx="104" ry="13" fill="#000" opacity=".35"/>
  <g transform="rotate(${legA} 164 330)"><path d="M144 326L138 492H176L186 340Z" fill="${legs}"/><path d="M134 480H178V500H124Q124 486 134 480Z" fill="#15121a"/></g>
  <g transform="rotate(${legB} 206 330)"><path d="M184 340L198 492H236L226 326Z" fill="${legs}"/><path d="M196 480H238Q250 486 250 500H196Z" fill="#15121a"/></g>
  <g transform="rotate(${lean} 184 420)">
  <path d="M120 186Q92 330 74 432Q110 452 138 440L160 300L184 352L212 300L236 442Q268 450 300 428Q276 330 248 186Q216 160 184 164Q150 160 120 186Z" fill="${coat}"/>
  <path d="M160 300L138 440Q110 452 74 432L84 392Q112 412 134 402ZM212 300L236 442Q268 450 300 428L288 388Q262 408 240 402Z" fill="${dark}" opacity=".55"/>
  <path d="M164 166L184 300L206 166Q184 156 164 166Z" fill="${shirt}"/><path d="M164 166L152 184L178 268ZM206 166L218 184L192 268Z" fill="${trim}"/>
  <path d="M134 292H236V308H134Z" fill="#2c2027"/><path d="M174 288H196V312H174Z" fill="${trim}"/>
  <g transform="rotate(${back} 126 204)"><path d="M122 188Q84 220 84 306Q88 322 104 320Q112 258 140 232Z" fill="${coat}"/><path d="M84 300H107V314H83Z" fill="${trim}"/><circle cx="95" cy="326" r="13" fill="${skin}"/>${prop === 'guantes' ? guante(95, 322) : ''}</g>
  <g transform="rotate(${front} 246 206)">${props[prop] || ''}
  <path d="M246 188Q290 216 282 290Q276 306 260 300Q258 256 230 232Z" fill="${coat}"/><path d="M258 286H284V301H258Z" fill="${trim}"/><circle cx="270" cy="308" r="13" fill="${skin}"/>${prop === 'guantes' ? guante(270, 306) : ''}</g>
  <path d="M170 140H200V172Q184 186 170 172Z" fill="${skin}"/><path d="M170 152Q186 164 200 152V160Q186 172 170 162Z" fill="#000" opacity=".18"/>
  <path d="M142 88Q142 48 184 46Q228 48 226 90Q224 140 188 154Q146 140 142 88Z" fill="${skin}"/>
  ${mask ? `<path d="M144 104H226Q220 144 188 154Q150 142 144 104Z" fill="${dark}"/>` : `<path d="M182 134Q194 140 206 132" stroke="#8d5a4b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M199 104L206 120L196 121" stroke="#b98a70" stroke-width="2.5" fill="none"/>`}
  <path d="M168 98Q178 90 188 98L186 106Q178 110 170 106ZM206 98Q214 90 222 98L221 106Q214 110 207 106Z" fill="#fff"/><circle cx="181" cy="101" r="5" fill="${eye}"/><circle cx="216" cy="101" r="5" fill="${eye}"/><path d="M164 90L188 88M204 88L224 90" stroke="${style === 'capucha' ? dark : hair}" stroke-width="5" stroke-linecap="round"/>
  ${hairs[style]}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="520" viewBox="0 0 360 520"><g transform="translate(${dir < 0 ? 338 - dx : 22 + dx} ${54 + dy}) scale(${dir < 0 ? -.89 : .89} .89)" stroke="#120d12" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${body}</g></svg>`;
}
export const SPRITES = {
  pierre: { coat: '#8c2f36', dark: '#4e1620', trim: '#d9b36a', shirt: '#f0e9dc', hair: '#2f2228', style: 'corto', prop: 'cuchillo' },
  angelo: { coat: '#2f4a7c', dark: '#182848', trim: '#e2d3a2', shirt: '#e9e2d2', hair: '#c9a15b', style: 'largo', prop: 'pincel' },
  calipsys: { coat: '#3f5a52', dark: '#20322d', trim: '#e0a458', shirt: '#d9d2c4', hair: '#b8482f', style: 'largo', prop: 'guantes', skin: '#d9a987' },
  rufian: { coat: '#5d5147', dark: '#352d28', trim: '#a88b5a', shirt: '#7a6a58', hair: '#7c3a25', style: 'cresta', prop: 'maza', dir: -1, skin: '#d5a888' },
  acechador: { coat: '#33473f', dark: '#1a2722', trim: '#7ea08c', shirt: '#26332d', hair: '#1a2722', style: 'capucha', prop: 'espada', dir: -1, mask: true },
  ocultista: { coat: '#4b3263', dark: '#281a38', trim: '#b98be0', shirt: '#2c2036', hair: '#281a38', style: 'capucha', prop: 'baston', dir: -1, eye: '#8a3fc0' },
  bruto: { coat: '#6a3a30', dark: '#3a1d18', trim: '#c9b27c', shirt: '#3b2a26', hair: '#2a1c18', style: 'corto', prop: 'maza', dir: -1, skin: '#c99a7a', legs: '#2d2420' },
};
