/* ============================================================
   LEGENDS: the last five. One of each exists. They never show up
   in the weeds: each hides in one spot somewhere in the city, and
   moves to a new one whenever you fight it without bagging it.
   Pictures live in legends/<id>.webp
   ============================================================ */
const LEGENDS = [
  { id: 41, name: 'Subwayrm', title: 'The Last Train Home', fruit: 'Subway train dragon', type: 'Street', alt: 'Grimy', lv: 50, base: [126, 122, 116, 96], sig: { n: 'Stand Clear', p: 110, fx: 'spd-', ch: 60 }, glow: '#ffb02e', sky: ['#1c1210', '#a8601a'], name2: '#ffcf33',
    dex: 'Has been arriving in two minutes for forty years. Ate the last three people who asked it when.' },
  { id: 42, name: 'Cokeatrice', title: 'White Christmas', fruit: 'Rooster dragon, wide awake', type: 'Geeked', alt: 'Drip', lv: 51, base: [112, 126, 98, 132], sig: { n: 'White Christmas', p: 110, fx: 'tweak', ch: 100 }, glow: '#8fd8ff', sky: ['#0e2450', '#8fc8f0'], name2: '#eafaff',
    dex: 'Crows at dawn, noon, midnight and every eleven minutes in between. It has a podcast.' },
  { id: 43, name: 'Kushthulhu', title: 'He Who Forgot To Wake', fruit: 'Ancient weed god', type: 'Stoned', alt: 'Trippin', lv: 52, base: [142, 112, 126, 74], sig: { n: 'Call of the Couch', p: 105, fx: 'green', ch: 100 }, glow: '#7ae04a', sky: ['#06180c', '#2f8a3a'], name2: '#c4ec70',
    dex: 'Was meant to rise and end the world in 1978. Hit snooze. The prophecy says "eventually".' },
  { id: 44, name: 'Bassilisk', title: 'Forty Thousand Watts', fruit: 'Serpent made of speakers', type: 'Trippin', alt: 'Street', lv: 53, base: [122, 128, 108, 108], sig: { n: 'Wait For The Drop', p: 150, fx: 'delay' }, glow: '#ff3dc0', sky: ['#14061e', '#a01f8c'], name2: '#ff8ae0',
    dex: 'One look turns you to stone. One song turns you to jelly. It takes requests, then ignores them.' },
  { id: 45, name: 'Drippadon', title: 'Twenty Four Karats', fruit: 'Dragon made of gold chain', type: 'Drip', alt: 'Munchies', lv: 55, base: [130, 120, 142, 100], sig: { n: 'Flex On Everybody', p: 110, fx: 'atk+', ch: 100 }, glow: '#ffd23e', sky: ['#1a0a30', '#7a3fc0'], name2: '#ffe07a',
    dex: 'Every link was a gift from someone who lost an argument. The other four owe it money.' }
];
for (const d of LEGENDS) { Object.assign(d, { legend: 1, rate: .045 }); ROSTER.push(d); DEX[d.id] = d; MOVES['sig' + d.id] = { t: d.type, a: 100, ch: 100, sig: 1, ...d.sig }; }
