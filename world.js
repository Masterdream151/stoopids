/* ============================================================
   WORLD: areas, wild spawns, people, Block Bosses and the map.
   To put a new monster in the weeds, add [id, weight] to an area's
   `wild` list. Higher weight = seen more often.
   ============================================================ */
const ZW = 32, ZH = 26, GX = 4, GY = 4, W = ZW * GX, H = ZH * GY;
const GROUND = 0, PATH = 1, CROP = 2, WALL = 3, WATER = 4, FLOWER = 5, GATE = 7, SOLID = 8, DOOR = 9;

/* pal: ground, ground patches, road, curb, water, sky, sky low, far and near skyline, accent. pave draws sidewalk seams */
const ZONES = {
  courts:   { n: 'The Courts', gx: 0, gy: 0, lv: [18, 23], open: ['b'], wild: [[63, 3], [62, 3], [55, 3], [53, 3], [20, 4], [28, 4], [32, 4], [8, 3], [35, 4], [22, 3], [10, 2], [1, .6]],
    pal: { g: '#4f9d6c', g2: '#479262', p: '#d2693f', pe: '#8c3f22', w: '#5ab4e0', sky: '#ffb06a', sky2: '#ffe3a8', far: '#a8627a', mid: '#6a3f5e', acc: '#ffcf33' } },
  towers:   { n: 'Landlord Towers', gx: 1, gy: 0, lv: [29, 34], open: ['b'], pave: 1, wild: [[60, 3], [52, 3], [50, 2], [5, 4], [34, 4], [8, 4], [39, 3], [30, 3], [17, 3], [37, 3], [2, .8]],
    pal: { g: '#cdd2de', g2: '#c0c6d4', p: '#4c5168', pe: '#31354a', w: '#4ac0e0', sky: '#8fd0f4', sky2: '#fff0d0', far: '#8aa0c4', mid: '#546a94', acc: '#ffcf33' } },
  warehouse:{ n: 'Warehouse Row', gx: 2, gy: 0, lv: [24, 29], open: ['b', 'r'], night: 1, wild: [[60, 4], [58, 3], [47, 3], [46, 3], [22, 4], [23, 4], [27, 4], [9, 3], [29, 4], [25, 3], [12, 3]],
    pal: { g: '#5e5780', g2: '#544d74', p: '#918bb0', pe: '#3a3456', w: '#30c4e8', sky: '#170d34', sky2: '#8a2a92', far: '#35204e', mid: '#241538', acc: '#ff3dc0' } },
  rows:     { n: 'Brownstone Row', gx: 0, gy: 1, lv: [7, 12], open: ['r', 't'], pave: 1, wild: [[61, 4], [63, 3], [49, 4], [48, 3], [36, 4], [37, 4], [7, 4], [19, 4], [33, 4], [27, 3], [4, 3], [2, .6]],
    pal: { g: '#d8a88c', g2: '#cd9a7d', p: '#675f76', pe: '#463f54', w: '#5aa8d0', sky: '#ffa87a', sky2: '#ffe2b0', far: '#a86a72', mid: '#743f50', acc: '#e0452f' } },
  block:    { n: 'Main Block', gx: 1, gy: 1, lv: [2, 5], open: ['l', 'r', 't', 'b'], pave: 1, wild: [[57, 3], [54, 3], [40, 5], [4, 5], [14, 4], [13, 3], [27, 3], [15, 3]],
    pal: { g: '#c6bfce', g2: '#b9b1c3', p: '#615b72', pe: '#423c52', w: '#5aa8d0', sky: '#86ccf0', sky2: '#fff0d4', far: '#a094b8', mid: '#6c5c8a', acc: '#ffcf33' } },
  market:   { n: 'Flea Market', gx: 2, gy: 1, lv: [13, 17], open: ['l', 't', 'r'], wild: [[64, 3], [58, 3], [62, 3], [46, 3], [53, 3], [36, 4], [38, 4], [32, 4], [35, 4], [11, 3], [16, 3], [13, 2], [3, .6]],
    pal: { g: '#e6cb98', g2: '#dabd85', p: '#8a7f98', pe: '#5e5470', w: '#4fb0c8', sky: '#7ad0e0', sky2: '#fff2c8', far: '#c88a6a', mid: '#94566a', acc: '#f08a1e' } },
  park:     { n: 'Blaze Park', gx: 0, gy: 2, lv: [4, 7], open: ['r', 'b'], wild: [[64, 4], [60, 3], [47, 3], [15, 5], [24, 4], [7, 4], [33, 4], [13, 3], [40, 2], [14, 2]],
    pal: { g: '#92cf6c', g2: '#84c25e', p: '#e2cfa2', pe: '#ae9767', w: '#56b5e0', sky: '#a4e0f4', sky2: '#f4fbd8', far: '#86b884', mid: '#4c8a5a', acc: '#58b552' } },
  stoop:    { n: 'The Stoop', gx: 1, gy: 2, lv: [2, 3], open: ['t', 'l', 'r'], pave: 1, wild: [[40, 3], [4, 3], [14, 2]],
    pal: { g: '#dcc6b0', g2: '#d0b8a0', p: '#6c6478', pe: '#4a4356', w: '#5ab4dc', sky: '#ff9c74', sky2: '#ffdca6', far: '#a8688a', mid: '#6a4070', acc: '#e0452f' } },
  rooftops: { n: 'Midnight Rooftops', gx: 2, gy: 2, lv: [37, 41], open: ['l', 'r'], night: 1, pave: 1, wild: [[50, 3], [46, 3], [38, 3], [21, 3], [23, 3], [26, 3], [10, 3], [5, 3], [18, 3], [16, .5]],
    pal: { g: '#50608f', g2: '#475683', p: '#8894be', pe: '#2c3866', w: '#48d0f0', sky: '#0c1030', sky2: '#3a3a80', far: '#1c2250', mid: '#131838', acc: '#ffe27a' } },
  freezer:  { n: 'Cold Storage', gx: 3, gy: 1, lv: [20, 26], open: ['l'], wild: [[62, 4], [48, 3], [54, 3], [10, 4], [28, 4], [26, 4], [35, 3], [29, 3], [34, 3], [3, .8]],
    pal: { g: '#e4f0f8', g2: '#d2e4f0', p: '#a8b8cc', pe: '#7a8ca6', w: '#8fd8f8', sky: '#a4c8e4', sky2: '#f0f8ff', far: '#9ab4d0', mid: '#6a88ac', acc: '#2f86d6' } },
  junkyard: { n: 'The Junkyard', gx: 3, gy: 0, lv: [32, 37], open: ['l'], wild: [[59, 4], [51, 4], [52, 3], [6, 4], [12, 4], [18, 4], [39, 3], [31, 4], [11, 3], [1, 1]],
    pal: { g: '#96765a', g2: '#89694e', p: '#c4a67e', pe: '#6a4e36', w: '#8ae03a', sky: '#5a2c22', sky2: '#f09a4a', far: '#6a3a2c', mid: '#43241e', acc: '#ff7a2a' } },
  subway:   { n: 'The Old Subway', gx: 3, gy: 2, lv: [42, 46], open: ['l'], night: 1, pave: 1, wild: [[59, 3], [57, 3], [51, 3], [55, 3], [40, 2], [37, 3], [31, 3], [6, 3], [30, 3], [9, 3], [17, 3], [21, 3], [20, .5]],
    pal: { g: '#737a84', g2: '#69707a', p: '#b4b0a4', pe: '#3c4046', w: '#3f8f7c', sky: '#0e1014', sky2: '#38424e', far: '#1e242c', mid: '#14181e', acc: '#ffb02e' } },
  /* gang turf, along the bottom of the city */
  bodega:   { n: 'Bodega Blocks', gx: 0, gy: 3, lv: [9, 13], gang: 'crumb', open: ['t', 'r'], pave: 1, wild: [[61, 3], [63, 3], [53, 4], [33, 4], [38, 4], [40, 4], [3, 2], [49, 3], [6, 3], [32, 3]],
    pal: { g: '#e2c49a', g2: '#d6b688', p: '#5f5a72', pe: '#403b52', w: '#5ab0d8', sky: '#ffb45a', sky2: '#fff0c0', far: '#c88a5a', mid: '#8a4f4a', acc: '#ff9a2a' } },
  spin:     { n: 'Spin City', gx: 1, gy: 3, lv: [19, 24], gang: 'sock', open: ['l', 'r'], pave: 1, wild: [[64, 3], [57, 3], [58, 3], [39, 4], [16, 4], [35, 3], [37, 3], [29, 3], [46, 3], [51, 2], [12, 3]],
    pal: { g: '#b9dfe0', g2: '#aad3d5', p: '#6a7f94', pe: '#46586e', w: '#7fd4f4', sky: '#7fd0d8', sky2: '#eafcf8', far: '#78a8b8', mid: '#48748c', acc: '#2fc8b8' } },
  bingo:    { n: 'Bingo Strip', gx: 2, gy: 3, lv: [31, 36], gang: 'bingo', open: ['l', 'r'], night: 1, pave: 1, wild: [[61, 3], [34, 4], [49, 3], [31, 4], [48, 3], [28, 3], [5, 3], [52, 3], [36, 3], [30, 2]],
    pal: { g: '#6a4a7a', g2: '#5f416f', p: '#a08ab8', pe: '#3f2a54', w: '#ff8ad0', sky: '#1c0a38', sky2: '#c8408a', far: '#4a205a', mid: '#2e1440', acc: '#ff6fae' } },
  hoa:      { n: 'Cul-de-Sac Heights', gx: 3, gy: 3, lv: [45, 50], gang: 'hoa', open: ['l'], wild: [[61, 3], [52, 4], [21, 4], [25, 3], [50, 3], [10, 3], [55, 3], [26, 3], [20, 2]],
    pal: { g: '#8fdc6a', g2: '#80cf5c', p: '#c9ccd6', pe: '#8f94a4', w: '#58c4f0', sky: '#8fdcff', sky2: '#fffbe0', far: '#a8c8d8', mid: '#6f9a8a', acc: '#8fcf3a' } }
};
for (const k in ZONES) ZONES[k].id = k;
const ZGRID = []; for (const z of Object.values(ZONES)) ZGRID[z.gy * GX + z.gx] = z;
const zoneAt = (x, y) => ZGRID[(y / ZH | 0) * GX + (x / ZW | 0)];

/* gates between areas, opened by chains */
const CX = 14, CY = 11; /* where roads cross inside every area */
const GATES = [['market', 'l', 1], ['courts', 'b', 2], ['freezer', 'l', 2], ['warehouse', 'b', 3], ['towers', 'b', 4], ['junkyard', 'l', 4], ['rooftops', 'l', 6], ['subway', 'l', 7], ['park', 'b', 1], ['spin', 'l', 2], ['bingo', 'l', 4], ['hoa', 'l', 8]]
  .map(([id, side, need]) => { const z = ZONES[id], v = side === 'l' ? 1 : 0; return { at: v ? [z.gx * ZW, z.gy * ZH + CY] : [z.gx * ZW + CX, z.gy * ZH + ZH - 1], v, need, to: id === 'park' ? 'bodega' : id }; }); /* to: the area it keeps you out of. The one in the park blocks the way down to the Bodega Blocks */

const LOOKS = {
  you:    { skin: '#c98e62', hair: '#2a1836', shirt: '#7a3fc0', pants: '#2f3f58', hat: 'back', hatc: '#e0452f' },
  granny: { skin: '#e0ab84', hair: '#e8e4ee', shirt: '#4aa63c', pants: '#7a4fa8', hat: 'bun' },
  kid:    { skin: '#b97a4d', hair: '#2a1836', shirt: '#ffcf33', pants: '#1f88b8', hat: 'cap', hatc: '#1f88b8' },
  hood:   { skin: '#eabb90', hair: '#5e3b1e', shirt: '#5a5468', pants: '#2a2436', hat: 'hood' },
  chef:   { skin: '#8d5534', hair: '#2a1a20', shirt: '#fffaf0', pants: '#8b7a99', hat: 'chef' },
  scoot:  { skin: '#d99f6c', hair: '#7a3b1e', shirt: '#f08a1e', pants: '#3a3448', hat: 'beanie', hatc: '#4aa63c' },
  glam:   { skin: '#8a5636', hair: '#1f1420', shirt: '#e0409a', pants: '#2a1836', hat: 'band' },
  suit:   { skin: '#f0c49b', hair: '#c98a2a', shirt: '#3a4a6a', pants: '#28344c', hat: 'none', shades: 1 },
  bossA:  { skin: '#8d5534', hair: '#2a1836', shirt: '#fffaf0', pants: '#1f88b8', hat: 'back', hatc: '#e0452f', gold: 1 },
  bossB:  { skin: '#f0b98d', hair: '#7a3b1e', shirt: '#d9a510', pants: '#2a1836', hat: 'cap', hatc: '#fffaf0', gold: 1, shades: 1 },
  bossC:  { skin: '#b97a4d', hair: '#d8d0e0', shirt: '#8a5fd6', pants: '#fffaf0', hat: 'sweat', gold: 1 },
  bossD:  { skin: '#e8b48c', hair: '#ff3dc0', shirt: '#2a1836', pants: '#e0409a', hat: 'phones', gold: 1, shades: 1 },
  bossE:  { skin: '#f0c8a8', hair: '#a8a0b0', shirt: '#4a4f66', pants: '#31354a', hat: 'top', hatc: '#2a1836', gold: 1 },
  bossF:  { skin: '#e0a878', hair: '#8a3a1e', shirt: '#2f6f8a', pants: '#3a3448', hat: 'cap', hatc: '#ff7a2a', gold: 1, shades: 1 },
  bossG:  { skin: '#7a4a30', hair: '#e8e4ee', shirt: '#4aa63c', pants: '#e2cfa2', hat: 'beanie', hatc: '#ffcf33', gold: 1 },
  bossH:  { skin: '#d99f6c', hair: '#2a1a20', shirt: '#f08a1e', pants: '#2a4a5a', hat: 'band', gold: 1 }
};

const TRAINERS = {
  block: [
    { n: 'Delivery Guy Moe', look: 'scoot', team: [[40, 4]], hi: 'I am 90 minutes late with this order. What is five more?', bye: 'Your food is cold and so am I.' },
    { n: 'Roommate Todd', look: 'hood', team: [[4, 4], [47, 5]], hi: 'I will have the rent Friday. Let us battle about something else.', bye: 'Okay. Next Friday.' },
    { n: 'Laundromat Linda', look: 'glam', team: [[13, 5], [40, 5]], hi: 'Somebody took my clothes out of the dryer. Was it you?', bye: 'I will find them.' } ],
  park: [
    { n: 'Drum Circle Dave', look: 'scoot', team: [[15, 6], [24, 6]], hi: 'You are off beat, man. Everyone is off beat.', bye: 'That was... rhythmic.' },
    { n: 'Frisbee Phil', look: 'kid', team: [[7, 7], [15, 7]], hi: 'We lost the frisbee in 2011. We just stayed.', bye: 'Still no frisbee.' },
    { n: 'Snack Lady Pam', look: 'glam', team: [[33, 7], [33, 8]], hi: 'I sell chips. I sell water. I sell pain.', bye: 'Two dollars, please.' } ],
  rows: [
    { n: 'Package Thief Pete', look: 'hood', team: [[4, 13], [6, 13]], hi: 'I was HOLDING that box for a neighbor.', bye: 'It was just socks anyway.' },
    { n: 'Nosy Neighbor Nadine', look: 'granny', team: [[9, 13], [5, 13]], hi: 'I saw what you did last Tuesday.', bye: 'I will be watching from the blinds.' },
    { n: 'Podcast Kyle', look: 'suit', team: [[7, 13], [8, 13]], hi: 'You should come on my show. It has four listeners.', bye: 'Three listeners.' },
    { n: 'Cousin Ricky', look: 'kid', team: [[55, 13], [4, 13]], hi: 'We are cousins. Trust me. Let me hold ten bread.', bye: 'I will tell your aunt.' } ],
  market: [
    { n: 'Sunglasses Sal', look: 'suit', team: [[36, 18], [35, 18]], hi: 'These are real. The spelling is just European.', bye: 'No refunds.' },
    { n: 'Extension Cord Earl', look: 'scoot', team: [[52, 18], [36, 18]], hi: 'This toaster works. Do not plug it in, but it works.', bye: 'As is means as is.' },
    { n: 'Empanada Queen Rosa', look: 'chef', team: [[35, 18], [61, 18], [52, 18]], hi: 'You pay first, THEN you taste.', bye: 'Take one for the road. You look thin.' },
    { n: 'Mixtape Marvin', look: 'hood', team: [[49, 18], [34, 18]], hi: 'Got a minute? It is only 74 minutes long.', bye: 'Track nine is about this moment.' } ],
  courts: [
    { n: 'Ankle Breaker Bo', look: 'kid', team: [[63, 24], [48, 24]], hi: 'I have not passed the ball since middle school.', bye: 'That was a foul. Everything is a foul.' },
    { n: 'Ref With No Whistle', look: 'scoot', team: [[30, 24], [57, 24]], hi: 'I see everything. I call nothing.', bye: 'No call. Play on.' },
    { n: 'Sideline Shaun', look: 'suit', team: [[29, 24], [48, 24]], hi: 'I got money on this. I got money on everything.', bye: 'I had you losing by nine.' },
    { n: 'Water Boy Wes', look: 'hood', team: [[28, 24], [48, 24]], hi: 'This is not water.', bye: 'Told you it was not water.' } ],
  warehouse: [
    { n: 'Glow Stick Greg', look: 'glam', team: [[22, 29], [23, 29]], hi: 'What day is it? Do not tell me.', bye: 'Is it still Saturday?' },
    { n: 'Bouncer Big Tiny', look: 'suit', team: [[25, 29], [26, 29]], hi: 'You are not on the list. There is no list.', bye: 'Fine. Go in. Wipe your feet.' },
    { n: 'Lost Raver Luna', look: 'glam', team: [[60, 29], [47, 29], [22, 29]], hi: 'Have you seen my friends? Have you seen my shoes?', bye: 'Oh. I AM my friends.' },
    { n: 'Warehouse Guy', look: 'scoot', team: [[27, 29], [24, 29]], hi: 'I just work here. In the daytime. I have been trying to leave.', bye: 'My shift ended in April.' } ],
  towers: [
    { n: 'Intern Brayden', look: 'suit', team: [[40, 37], [37, 37]], hi: 'I get paid in experience. Here comes some.', bye: 'This is going on my resume.' },
    { n: 'Crypto Kyle', look: 'suit', team: [[51, 37], [59, 37], [38, 37]], hi: 'It is not a loss until you sell.', bye: 'I have sold.' },
    { n: 'Doorman Dennis', look: 'bossE', team: [[37, 37], [39, 37], [38, 37]], hi: 'Twenty years on this door. Nobody has ever said good morning.', bye: 'Good morning. See how easy that was?' },
    { n: 'Dog Walker Deja', look: 'kid', team: [[40, 37], [59, 37], [51, 37]], hi: 'I have eleven dogs and two hands.', bye: 'Ten dogs. TEN dogs. Where is Biscuit?' } ],
  freezer: [
    { n: 'Forklift Fran', look: 'scoot', team: [[28, 23], [26, 24]], hi: 'I am certified. That is all you need to know.', bye: 'Beep. Beep. Beep.' },
    { n: 'Ice Cream Ivan', look: 'chef', team: [[33, 25], [35, 25]], hi: 'The machine is broken. The machine is always broken.', bye: 'Okay, it works. We just hate cleaning it.' },
    { n: 'Night Shift Nate', look: 'hood', team: [[10, 26], [29, 26], [54, 25]], hi: 'I have been in this freezer nine hours. I can hear the peas.', bye: 'The peas said you would win.' } ],
  junkyard: [
    { n: 'Scrap Metal Sheila', look: 'glam', team: [[6, 35], [51, 35]], hi: 'If it is not bolted down, it is mine. If it is, give me a minute.', bye: 'Nice wheels. Are they bolted down?' },
    { n: 'Muffler Mike', look: 'scoot', team: [[18, 36], [31, 36]], hi: 'WHAT? SPEAK UP. MY CAR IS LOUD.', bye: 'WHAT? I LOST? WHAT?' },
    { n: 'Legend Hunter Ruckus', look: 'suit', team: [[12, 37], [39, 37], [6, 36]], hi: 'Five legends in this city. I have been chased by all of them.', bye: 'Check their class before you pick a fight. I did not.' } ],
  rooftops: [
    { n: 'Pigeon Keeper Paulie', look: 'hood', team: [[38, 40], [38, 40], [10, 40]], hi: 'They all have names. That one is Steve. They are all Steve.', bye: 'Steve is disappointed in me.' },
    { n: 'Rooftop DJ Echo', look: 'glam', team: [[23, 41], [26, 41], [46, 41]], hi: 'The party is up here. The elevator is not.', bye: 'Mind the edge.' } ],
  subway: [
    { n: 'Showtime Sam', look: 'kid', team: [[2, 44], [40, 45], [55, 45]], hi: 'WHAT TIME IS IT? SHOWTIME!', bye: 'Tips are appreciated. Kicks are free.' },
    { n: 'Conductor Mumbles', look: 'bossE', team: [[30, 45], [21, 45], [9, 46]], hi: 'Mmmf ladies and gmmfn, thnnxt stpp is mmfmm.', bye: 'Mmmf.' },
    { n: 'Legend Hunter Voss', look: 'suit', team: [[31, 47], [17, 47], [5, 48]], hi: 'If you cannot beat me, Drippadon will not even look at you.', bye: 'He will look at you. He will not like it.' } ],
  stoop: []
};

/* Block Bosses. Each one runs a single type, and so does everybody you fight on their block (TRAINERS above).
   Levels are set, never scaled, and match the area the chain opens (next): the block is at its lowest level, and the boss climbs from there. */
const JUDGES = {
  rows: { n: 'Big Stoop', type: 'Street', next: 'market', look: 'bossA', ribbon: 'Stoop Chain', c: '#e0452f', team: [[4, 13], [7, 13], [2, 14]], hi: 'You see these steps? Eleven years I have been on these steps. I run Street class and I do not get up for anybody.', bye: 'I almost stood up. Almost. Take the Stoop Chain. It opens the Flea Market, east of Main Block.' },
  market: { n: 'Lil Receipt', type: 'Drip', next: 'courts', look: 'bossB', ribbon: 'Receipt Chain', c: '#d9a510', team: [[36, 19], [35, 21], [34, 23]], hi: 'You owe me four bread from second grade. I have it in WRITING. I run Drip, so Street and Grimy make me itch.', bye: 'I am writing this down. The Receipt Chain opens The Courts, north of Brownstone Row. Cold Storage too, if you own a coat.' },
  courts: { n: 'Unc', type: 'Faded', next: 'warehouse', look: 'bossC', ribbon: 'Almost Pro Chain', c: '#8a5fd6', team: [[28, 25], [29, 27], [31, 29]], hi: 'If it was not for my knee, I would be on TV right now. I run Faded. Geeked and Munchies types make my knee act up.', bye: 'It was the knee. The Almost Pro Chain opens Warehouse Row, north of the Flea Market.' },
  warehouse: { n: 'DJ Noise Complaint', type: 'Trippin', next: 'towers', look: 'bossD', ribbon: 'Bass Chain', c: '#e0409a', team: [[23, 30], [22, 31], [25, 32], [27, 34]], hi: 'The cops know my name, my address and my set list. I run Trippin. Faded types kill the vibe, and Drip out-shines my lights.', bye: 'That was the drop. The Bass Chain opens Landlord Towers, north of Main Block. The Junkyard too.' },
  towers: { n: 'The Landlord', type: 'Grimy', next: 'rooftops', look: 'bossE', ribbon: 'Master Keychain', c: '#6a7090', team: [[59, 37], [37, 37], [40, 37], [39, 37], [51, 38], [38, 39]], hi: 'The heat is a "you" problem. The leak is a "you" problem. I am about to be a "you" problem. I run Grimy. Roaches, rats, leaks, one dumpster fire. They all pay on time.', bye: 'Fine. I will fix the heat. In spring. That is five chains. My rooftops take six. Catalytic Carl has the next one, in the Junkyard, and he owes me for a muffler. And watch yourself. Five legends live in my buildings, and none of them pay rent.' },
  /* the last three chains. Same rules as the first five: one type each, set levels */
  junkyard: { n: 'Catalytic Carl', type: 'Geeked', next: 'rooftops', look: 'bossF', ribbon: 'Hubcap Chain', c: '#1fa9d8', team: [[13, 41], [58, 42], [10, 42], [54, 42], [12, 43], [12, 43]], hi: 'I been up since Tuesday. Which Tuesday? EXACTLY. I can have a catalytic converter off in eleven seconds. I run Geeked. Stoned types slow me down, and Drip makes me want to steal the Drip.', bye: 'Okay. Okay. Okay. Okay. Take the Hubcap Chain, it is off a very nice car. Six chains opens the Midnight Rooftops, east of The Stoop. If anybody asks, I was asleep.' },
  rooftops: { n: 'Cloud Nine Clarence', type: 'Stoned', next: 'subway', look: 'bossG', ribbon: 'Cloud Nine Chain', c: '#4aa63c', team: [[18, 41], [15, 42], [17, 42], [46, 43], [21, 43], [1, 44]], hi: 'I came up here for some air in 1998. Still working on it. I run Stoned. Trippin types freak me out, and Munchies... man, do not even SAY Munchies.', bye: 'Whoa. Did we start yet? Oh. We finished. Take the Cloud Nine Chain. Seven chains opens the Old Subway. It is that way. Or down. It is down.' },
  subway: { n: 'Hot Lunch Lou', type: 'Munchies', next: 'hoa', look: 'bossH', ribbon: 'Third Rail Chain', c: '#f08a1e', team: [[33, 47], [64, 47], [32, 48], [64, 48], [53, 49], [3, 50]], hi: 'Yes, that is fish. Yes, I microwaved it. Yes, the doors are closed and we are stuck between stations. I run Munchies. Street and Grimy types ruin my appetite.', bye: 'You made me drop my fish. Take the Third Rail Chain. That is all eight. Cul-de-Sac Heights is open now, east of the Bingo Strip, and President Linda is waiting on you. She does NOT allow fish.' }
};
const RIBBON_ORDER = ['rows', 'market', 'courts', 'warehouse', 'towers', 'junkyard', 'rooftops', 'subway'];

/* where the last three Block Bosses stand, counted inside their area: the boss's own tile, then the path out to the road.
   They get stamped on after everything else is placed, so nothing that was already in the area moves */
const LATE_BOSS = {
  junkyard: { at: [4, 16], path: [[3, 17], [4, 17], [5, 17], [6, 17], [7, 17], [8, 17]] },
  rooftops: { at: [9, 6], path: [[8, 7], [9, 7], [10, 7], [9, 8]] },
  subway:   { at: [8, 16], path: [[7, 17], [8, 17], [9, 17]] }
};

/* ---------- map builder (same map every time) ---------- */
const hash = (x, y, s = 0) => { let h = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 1274126, 374761393) ^ Math.imul(s + 97, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = t => t * t * (3 - 2 * t), m = (p, q, t) => p + (q - p) * f(t); return m(m(hash(a, b, s), hash(a + 1, b, s), u), m(hash(a, b + 1, s), hash(a + 1, b + 1, s), u), v); };

const DOORS = {}, EVENTS = [];
const map = new Uint8Array(W * H), objs = [], npcs = [], sacks = [], CANS = new Set(), PATCH = new Uint16Array(W * H), PATCHES = [null];
const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? WALL : map[y * W + x];
const put = (x, y, v) => { map[y * W + x] = v; };
{
  const D4N = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => at(x + a, y + b) === PATH).length > 1;
  const keep = new Set(), k = (x, y) => y * W + x;
  for (const z of Object.values(ZONES)) {
    const ox = z.gx * ZW, oy = z.gy * ZH, s = z.gx * 7 + z.gy * 31;
    const inside = (x, y) => x > 0 && y > 0 && x < ZW - 1 && y < ZH - 1;
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
      let t = GROUND; const X = ox + x, Y = oy + y;
      if (!inside(x, y)) t = WALL;
      else {
        const c = noise(X / 3.6, Y / 3.2, s + 1), w = noise(X / 4, Y / 3.4, s + 2), wet = { market: .84, courts: 9, towers: .82, stoop: 9, warehouse: .82, rooftops: .8, subway: .72, bodega: .9, spin: .7, bingo: .84, hoa: .8, freezer: .76, junkyard: .76, block: .86, rows: .88 }[z.id] || .78;
        if (w > wet && x > 1 && y > 1 && x < ZW - 2 && y < ZH - 2) t = WATER;
        else if (c > (z.id === 'stoop' ? .78 : z.gang ? .62 : .54)) t = CROP;
        else if (hash(X, Y, 5) < (z.id === 'rows' ? .14 : z.gang ? .13 : .06)) t = WALL;
        else if (hash(X, Y, 6) < .12) t = FLOWER;
      }
      put(X, Y, t);
    }
    const carve = (x, y) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (x + a >= 0 && x + a < ZW && y + b >= 0 && y + b < ZH) { put(ox + x + a, oy + y + b, PATH); keep.add(k(ox + x + a, oy + y + b)); } };
    const road = (x0, y0, x1, y1, ph) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), hz = Math.abs(x1 - x0) >= Math.abs(y1 - y0); let px = x0, py = y0; for (let i = 0; i <= n; i++) { const t = i / n, off = Math.round(3.6 * Math.sin(t * Math.PI) * Math.sin(t * 5 + ph)); let x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); if (hz) y += off; else x += off; x = Math.max(1, Math.min(ZW - 3, x)); y = Math.max(1, Math.min(ZH - 3, y)); if (i === 0) { x = x0; y = y0; } if (i === n) { x = x1; y = y1; } while (px !== x || py !== y) { if (hz ? px !== x : py === y) px += Math.sign(x - px); else py += Math.sign(y - py); carve(px, py); } carve(x, y); } };
    const cx = CX, cy = CY;
    if (z.open.includes('l')) road(0, cy, cx, cy, s); if (z.open.includes('r')) road(ZW - 2, cy, cx, cy, s + 1);
    if (z.open.includes('t')) road(cx, 0, cx, cy, s + 2); if (z.open.includes('b')) road(cx, ZH - 2, cx, cy, s + 3);
    /* landmarks */
    const block = (x, y, w, h) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { put(ox + x + a, oy + y + b, SOLID); keep.add(k(ox + x + a, oy + y + b)); } };
    const clear = (x, y, w, h, v = GROUND) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const i = k(ox + x + a, oy + y + b); if (map[i] !== PATH) map[i] = v; keep.add(i); } };
    const blds = LOCATIONS.filter(b => b.exteriorDoorPos.zone === z.id && !b.late), evs = STREET.filter(e => e.zone === z.id && e.x !== undefined);
    clear(16, 5, 5, 5); road(18, 8, cx, cy, 0);
    if (!blds.some(b => b.replaces === 'stand')) { block(17, 6, 3, 2); objs.push({ x: ox + 17, y: oy + 7, k: 'stand', w: 3, h: 3 }); npcs.push({ kind: 'stand', x: ox + 18, y: oy + 7, zone: z.id, hidden: 1 }); }
    z.home = [ox + 18, oy + 8];
    if (JUDGES[z.id] && !LATE_BOSS[z.id]) {
      clear(2, 2, 6, 5); road(4, 5, cx, cy, 1.5); block(3, 2, 3, 2); put(ox + 4, oy + 4, GROUND); clear(3, 5, 3, 2, PATH);
      objs.push({ x: ox + 3, y: oy + 3, k: 'tent', w: 3, h: 3, c: JUDGES[z.id].c });
      npcs.push({ kind: 'judge', key: z.id, x: ox + 4, y: oy + 4, dir: 0, look: JUDGES[z.id].look });
    }
    /* a gang's hideout sits where a Block Boss would */
    if (z.gang) {
      clear(2, 2, 6, 5); road(4, 5, cx, cy, 1.5); block(3, 2, 3, 2); put(ox + 4, oy + 4, GROUND); clear(3, 5, 3, 2, PATH);
      objs.push({ x: ox + 3, y: oy + 3, k: 'hide_' + z.gang, w: 3, h: 3 }); npcs.push({ kind: 'caller', gang: z.gang, x: ox + 4, y: oy + 4, dir: 0, look: 'call_' + z.gang });
    }
    /* side roads to wander down */
    if (z.id !== 'stoop') { if (z.id !== 'block') road(26, 21, cx, cy, s + 4); if (z.id === 'block') ; else if (s % 2) road(5, 20, cx, cy, s + 5); else road(27, 4, cx, cy, s + 6); if (z.id === 'park') road(4, 4, cx, cy, 1); }
    if (z.id === 'subway') { clear(2, 2, 8, 7); block(3, 3, 3, 2); objs.push({ x: ox + 3, y: oy + 4, k: 'booth', w: 3, h: 4 }); road(4, 6, cx, cy, 1.5); npcs.push({ kind: 'talk', x: ox + 7, y: oy + 5, dir: 0, look: 'bossE', n: 'Token Booth Ted', lore: 1 }); put(ox + 7, oy + 5, GROUND); keep.add(k(ox + 7, oy + 5)); }
    if (z.id === 'stoop') {
      clear(2, 2, 7, 5); block(3, 2, 3, 2); objs.push({ x: ox + 3, y: oy + 3, k: 'house', w: 3, h: 3, c: '#b0563c' }); road(4, 4, cx, cy, 2);
      clear(2, 17, 6, 5); block(3, 17, 3, 2); objs.push({ x: ox + 3, y: oy + 18, k: 'house', w: 3, h: 3, c: '#8a6a9c' }); road(4, 19, cx, cy, 1);
      clear(23, 3, 6, 6); block(24, 4, 3, 2); objs.push({ x: ox + 24, y: oy + 5, k: 'house', w: 3, h: 3, c: '#5a8a8a' }); road(25, 6, cx, cy, 3);
      for (let y = 17; y < 22; y++) for (let x = 18; x < 27; x++) if (!((x === 18 || x === 26) && (y === 17 || y === 21))) { if (map[k(ox + x, oy + y)] !== PATH) put(ox + x, oy + y, WATER); }
      npcs.push({ kind: 'nana', x: ox + 13, y: oy + 9, dir: 0, look: 'granny', n: 'Granny Smoke' });
      npcs.push({ kind: 'talk', x: ox + 8, y: oy + 18, dir: 3, look: 'kid', n: 'Lil Dre', lines: ['Some Stoopids evolve! Jay turns into something way bigger at level 20.', 'The rest get certified at level 16 and go full OG at 32. Look for the little crown.'] });
      npcs.push({ kind: 'talk', x: ox + 20, y: oy + 15, dir: 0, look: 'scoot', n: 'Super Steve', lines: ['Rough a wild one up first, THEN throw a bag. Sleeping, sick or greened out ones are easier still.', 'One in fifty comes out the wrong color. Factory defect. Worth more.'] });
      npcs.forEach(n => { if (n.kind !== 'stand' && n.x >= ox && n.y >= oy) { put(n.x, n.y, D4N(n.x, n.y) ? PATH : GROUND); keep.add(k(n.x, n.y)); } });
      npcs.push({ kind: 'talk', x: ox + 23, y: oy + 7, dir: 0, look: 'suit', n: 'Old Head Otis', lore: 1 }); put(ox + 23, oy + 7, GROUND);
      z.start = [ox + 13, oy + 11]; if (map[k(...z.start)] !== PATH) carve(13, 11); carve(13, 10);
    }
    /* buildings you can walk into: see locations.js. Roads first, so no road cuts through a shop */
    for (const b of blds) { const e = b.exteriorDoorPos, [fx, fw] = b.facade; clear(fx - 1, e.y - 2, fw + 2, 5); if (b.replaces !== 'stand' && z.id !== 'subway') road(e.x, e.y + 1, cx, cy, e.x); }
    for (const b of blds) { const e = b.exteriorDoorPos, [fx, fw] = b.facade; block(fx, e.y - 1, fw, 2); clear(fx, e.y + 1, fw, 1, PATH); put(ox + e.x, oy + e.y, DOOR); DOORS[(ox + e.x) + ',' + (oy + e.y)] = b; b.out = [ox + e.x, oy + e.y + 1]; if (z.id === 'subway') objs.splice(objs.findIndex(o => o.k === 'booth'), 1); objs.push({ x: ox + fx, y: oy + e.y, k: 'b_' + b.id, w: fw, h: 4 }); }
    if (z.id === 'block') for (const q of [[23, 13, 5, 3], [16, 21, 4, 3], [2, 14, 3, 2], [11, 1, 3, 2], [22, 1, 5, 1]]) clear(...q, CROP);
    /* street events that need a certain spot */
    for (const e of evs) {
      const ev = { ...e, x: ox + e.x, y: oy + e.y }; EVENTS.push(ev);
      if (e.house) { const [hx, hy] = e.house; clear(hx - 1, hy - 1, 5, 5); road(e.x, e.y + 1, cx, cy, 1); block(hx, hy, 3, 2); clear(hx, hy + 2, 3, 1); objs.push({ x: ox + hx, y: oy + hy + 1, k: 'house', w: 3, h: 3, c: '#8a6a9c' }); npcs.push({ kind: 'street', ev, x: ev.x, y: ev.y, dir: 0, look: 'r_nosey' }); }
      if (e.kind === 'flip') { put(ev.x, ev.y, GROUND); keep.add(k(ev.x, ev.y)); npcs.push({ kind: 'street', ev, x: ev.x, y: ev.y, dir: e.dir, look: 'r_flip' }); }
      if (e.cut) { /* a one tile wide cut-through with a hydrant going off in the middle of it */
        const [x, y0, y1] = e.cut; for (let y = y0; y <= y1; y++) for (let a = -1; a < 2; a++) { const i = k(ox + x + a, oy + y); if (map[i] === PATH && a) continue; map[i] = a ? WALL : GROUND; keep.add(i); }
        ev.safe = [ev.x, ev.y, 1, 1]; npcs.push({ kind: 'street', ev, x: ev.x, y: ev.y, hidden: 1 }); }
      if (e.alley) { /* a dead end with a car parked across the way in */
        const [x, y, w, h] = e.alley; for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) { const i = k(ox + x + a, oy + y + b), rim = b < 0 || b === h || a < 0 || a === w; map[i] = rim ? WALL : GROUND; keep.add(i); }
        for (let a = 0; a < 2; a++) { put(ev.x + a, ev.y, GROUND); npcs.push({ kind: 'street', ev, x: ev.x + a, y: ev.y, hidden: 1 }); } clear(e.x - 1, e.y - 2, 4, 2, PATH); road(e.x, e.y - 1, cx, cy, 2);
        ev.safe = [ox + x, ev.y, w, h + 1]; ev.prize = [ox + x + w - 1, oy + y + h - 1]; ev.cans = [[ox + x, oy + y + h - 1]]; }
    }
    /* one hidden lair per zone, as far from the roads as it can get, walled in with a single way in */
    if (z.id !== 'stoop') {
      let best = [0], far = (x, y) => { let d = 99; for (let b = 0; b < ZH; b++) for (let a = 0; a < ZW; a++) { const i = k(ox + a, oy + b); if (map[i] === PATH || map[i] === SOLID || keep.has(i)) d = Math.min(d, Math.hypot(a - x, b - y)); } return d; };
      for (let y = 5; y < ZH - 6; y++) for (let x = 5; x < ZW - 5; x++) { const d = Math.min(far(x, y), 9) + hash(ox + x, oy + y, 88) * .8; if (d > best[0]) best = [d, x, y]; }
      const [, lx, ly] = best; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = k(ox + lx + a, oy + ly + b); if (map[i] === PATH || map[i] === SOLID || keep.has(i)) continue; const rim = Math.abs(a) === 3 || Math.abs(b) === 3; map[i] = rim && !(b === 3 && Math.abs(a) < 1) ? WALL : GROUND; keep.add(i); }
      /* a one-tile trail from the way in to the nearest road */
      const st = [lx, ly + 3], from = new Map([[st + '', null]]), qq = [st]; let end = null; while (qq.length && !end) { const p = qq.shift(); for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = [p[0] + a, p[1] + b], i = k(ox + n[0], oy + n[1]); if (n[0] < 1 || n[1] < 1 || n[0] > ZW - 2 || n[1] > ZH - 2 || from.has(n + '')) continue; if (Math.abs(n[0] - lx) <= 3 && Math.abs(n[1] - ly) <= 3 || map[i] === SOLID) continue; from.set(n + '', p); if (map[i] === PATH) { end = p; break; } qq.push(n); } }
      for (let p = end; p; p = from.get(p + '')) { const i = k(ox + p[0], oy + p[1]); if (map[i] === WALL || map[i] === WATER) map[i] = GROUND; keep.add(i); }
      z.lair = [ox + lx, oy + ly]; npcs.push({ kind: 'legend', zone: z.id, x: ox + lx, y: oy + ly });
    }
  }
  for (const g of GATES) for (let i = 0; i < 2; i++) { const x = g.at[0] + (g.v ? 0 : i), y = g.at[1] + (g.v ? i : 0); put(x, y, GATE); npcs.push({ kind: 'gate', x, y, need: g.need, to: g.to, hidden: 1, first: !i, v: g.v }); }
  /* people stand beside the road and face it */
  const D = [[0, 1], [0, -1], [-1, 0], [1, 0]], walk = (x, y) => [GROUND, PATH, CROP, FLOWER].includes(at(x, y)) && !npcs.some(n => n.x === x && n.y === y);
  for (const zid in TRAINERS) {
    const z = ZONES[zid], ox = z.gx * ZW, oy = z.gy * ZH;
    TRAINERS[zid].forEach((t, i) => {
      let best = null, bs = -1;
      for (let y = oy + 2; y < oy + ZH - 2; y++) for (let x = ox + 2; x < ox + ZW - 2; x++) {
        if (!walk(x, y) || at(x, y) === PATH) continue;
        for (let d = 0; d < 4; d++) {
          const [dx, dy] = D[d]; if (at(x + dx, y + dy) !== PATH || at(x + 2 * dx, y + 2 * dy) !== PATH) continue;
          const near = Math.min(...npcs.map(n => Math.abs(n.x - x) + Math.abs(n.y - y))); if (near < 4) continue;
          const sc = Math.min(near, 10) + hash(x, y, i + 40) * 3; if (sc > bs) { bs = sc; best = { x, y, dir: d }; }
        }
      }
      if (best) { npcs.push({ kind: 'trainer', key: zid + i, t, look: t.look, ...best }); if (at(best.x, best.y) !== GROUND) put(best.x, best.y, GROUND); }
    });
  }
  /* dumpsters and mattresses go beside a road, never where they would block the way */
  STREET.forEach((e, n) => {
    if (e.x !== undefined) return; const z = ZONES[e.zone], ox = z.gx * ZW, oy = z.gy * ZH; let best = null, bs = -1; const free = (x, y) => [GROUND, PATH, CROP, FLOWER].includes(at(x, y)) && !npcs.some(q => q.x === x && q.y === y), ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    for (let y = oy + 3; y < oy + ZH - 3; y++) for (let x = ox + 3; x < ox + ZW - 3; x++) {
      if (![GROUND, FLOWER, CROP].includes(at(x, y)) || !free(x, y) || !D.some(([a, b]) => at(x + a, y + b) === PATH)) continue; const f = ring.map(([a, b]) => free(x + a, y + b)); if (f.filter((v, i) => v && !f[(i + 7) % 8]).length !== 1) continue;
      if (z.lair && Math.hypot(z.lair[0] - x, z.lair[1] - y) < 6 || D.some(([a, b]) => at(x + a, y + b) === DOOR)) continue; const near = Math.min(...npcs.map(q => Math.abs(q.x - x) + Math.abs(q.y - y)), ...Object.keys(DOORS).map(q => { const [a, b] = q.split(','); return Math.abs(a - x) + Math.abs(b - y); })); if (near < 4) continue; const sc = Math.min(near, 9) + hash(x, y, 200 + n) * 6; if (sc > bs) { bs = sc; best = [x, y]; }
    }
    if (!best) return; const ev = { ...e, x: best[0], y: best[1] }; EVENTS.push(ev); put(ev.x, ev.y, GROUND); npcs.push({ kind: 'street', ev, x: ev.x, y: ev.y, hidden: 1 });
  });
  /* reachable tiles, for hiding dropped bags */
  const seen = new Set(), q = [[...ZONES.stoop.start]]; seen.add(k(...ZONES.stoop.start));
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of D) { const X = x + dx, Y = y + dy, i = k(X, Y); if (!seen.has(i) && (walk(X, Y) || at(X, Y) === GATE)) { seen.add(i); q.push([X, Y]); } } }
  const loot = { stoop: ['basket', 'food', 'food'], block: ['basket', 'food', 'mint', 'basket', 'food'], park: ['basket', 'basket', 'food', 'mint', 'basket'], rows: ['picnic', 'food', 'revive', 'basket', 'food'], market: ['picnic', 'feed', 'mint', 'picnic', 'food'], courts: ['picnic', 'feed', 'revive', 'picnic', 'mint'], warehouse: ['golden', 'feed', 'revive', 'picnic', 'feed'], towers: ['golden', 'feed', 'revive', 'golden', 'feed'], rooftops: ['golden', 'golden', 'feed', 'revive', 'golden'], freezer: ['picnic', 'feed', 'revive', 'golden', 'mint'], junkyard: ['golden', 'feed', 'revive', 'golden', 'feed'], subway: ['golden', 'golden', 'feed', 'revive', 'golden'], bodega: ['picnic', 'food', 'blunt', 'revive', 'brass'], spin: ['picnic', 'feed', 'ski', 'revive', 'acid'], bingo: ['golden', 'feed', 'phone', 'revive', 'fakeid'], hoa: ['golden', 'golden', 'feed', 'bail', 'phone'] };
  for (const zid in loot) { const z = ZONES[zid], c = []; for (const i of seen) { const x = i % W, y = i / W | 0; if ((x / ZW | 0) === z.gx && (y / ZH | 0) === z.gy && at(x, y) !== PATH && at(x, y) !== GATE) { let d = 9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (at(x + a, y + b) === PATH) d = Math.min(d, Math.abs(a) + Math.abs(b)); c.push([d + hash(x, y, 77) * 2, x, y]); } } c.sort((a, b) => b[0] - a[0]); const got = []; for (const [, x, y] of c) { if (got.length === loot[zid].length) break; if (got.some(g => Math.abs(g.x - x) + Math.abs(g.y - y) < 5) || npcs.some(n => n.x === x && n.y === y)) continue; got.push({ x, y, item: loot[zid][got.length], key: zid + 's' + got.length }); } sacks.push(...got); }
  self.REACH = seen;
  for (const e of EVENTS) for (const [x, y] of e.cans || []) { put(x, y, WALL); CANS.add(x + ',' + y); }
  /* every separate patch of weeds is home to its own few kinds, so you have to explore to find them all */
  for (const z of Object.values(ZONES)) {
    const ox = z.gx * ZW, oy = z.gy * ZH, list = []; for (let y = oy; y < oy + ZH; y++) for (let x = ox; x < ox + ZW; x++) { if (at(x, y) !== CROP || PATCH[k(x, y)] || !seen.has(k(x, y))) continue; const cells = [[x, y]], id = PATCHES.length; PATCHES.push(null); PATCH[k(x, y)] = id; for (let i = 0; i < cells.length; i++) for (const [a, b] of D) { const X = cells[i][0] + a, Y = cells[i][1] + b; if (X >= ox && Y >= oy && X < ox + ZW && Y < oy + ZH && at(X, Y) === CROP && !PATCH[k(X, Y)]) { PATCH[k(X, Y)] = id; cells.push([X, Y]); } } list.push({ id, n: cells.length }); }
    list.sort((a, b) => b.n - a.n); const common = z.wild.filter(q => q[1] >= 1).sort((a, b) => hash(a[0], z.gx, z.gy) - hash(b[0], z.gx, z.gy)), rare = z.wild.filter(q => q[1] < 1), L = common.length, per = list.length * 2 < L ? Math.ceil(L / list.length) : 2 + (list.length < 5);
    list.forEach((p, i) => { const s = new Set(); for (let j = 0; j < Math.min(per, L); j++) s.add(common[(i * per + j) % L]); PATCHES[p.id] = [...s]; }); if (rare.length) PATCHES[list[Math.min(1, list.length - 1)].id].push(...rare);
  }
  for (const id in LATE_BOSS) {
    const z = ZONES[id], ox = z.gx * ZW, oy = z.gy * ZH, j = JUDGES[id], [bx, by] = LATE_BOSS[id].at, set = (x, y, v, open) => { put(ox + x, oy + y, v); PATCH[k(ox + x, oy + y)] = 0; seen[open ? 'add' : 'delete'](k(ox + x, oy + y)); };
    for (let b = 1; b < 3; b++) for (let a = -1; a < 2; a++) set(bx + a, by - b, SOLID);
    for (const a of [-1, 1]) if (at(ox + bx + a, oy + by) === WALL) set(bx + a, by, GROUND, 1); set(bx, by, GROUND); for (const [x, y] of LATE_BOSS[id].path) set(x, y, PATH, 1);
    objs.push({ x: ox + bx - 1, y: oy + by - 1, k: 'tent', w: 3, h: 3, c: j.c }); npcs.push({ kind: 'judge', key: id, x: ox + bx, y: oy + by, dir: 0, look: j.look });
  }
  /* buildings that came later, like the clothes tower. Also stamped on last, so nothing that was already in the area moves */
  for (const b of LOCATIONS) if (b.late) {
    const e = b.exteriorDoorPos, z = ZONES[e.zone], ox = z.gx * ZW, oy = z.gy * ZH, [fx, fw] = b.facade, set = (x, y, v, open) => { put(ox + x, oy + y, v); PATCH[k(ox + x, oy + y)] = 0; seen[open ? 'add' : 'delete'](k(ox + x, oy + y)); };
    for (let x = fx; x < fx + fw; x++) { for (let y = 1; y <= e.y; y++) set(x, y, SOLID); set(x, e.y + 1, PATH, 1); if (at(ox + x, oy + e.y + 2) !== PATH) set(x, e.y + 2, PATH, 1); }
    set(e.x, e.y, DOOR); DOORS[(ox + e.x) + ',' + (oy + e.y)] = b; b.out = [ox + e.x, oy + e.y + 1];
  }
  /* roads used to run right through some corner stores, so you could end up standing inside the counter */
  for (const n of npcs) if (n.kind === 'stand') for (let a = -1; a < 2; a++) for (let b = 0; b < 2; b++) { const i = k(n.x + a, n.y - b); map[i] = SOLID; PATCH[i] = 0; seen.delete(i); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === WALL) { const a = x % ZW, b = y % ZH, rim = !a || !b || a === ZW - 1 || b === ZH - 1; const zi = zoneAt(x, y).id, near = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => self.REACH.has((y + b) * W + x + a)); let v = Math.floor(hash(x, y, 12) * (rim ? 3 : 2)), can = 0;
    /* some scenery is a garbage can you can dig through; the rest is never drawn as one */
    if (!rim) { can = near && hash(x, y, 31) < (zi === 'stoop' ? .3 : .19); can = can || CANS.has(x + ',' + y); if (can) CANS.add(x + ',' + y); else if (zi === 'stoop') v = 1; else if (zi === 'rows') v = 0; }
    objs.push({ x, y, k: can ? 'wall_can' : (rim ? 'edge_' : 'wall_') + zi + v, can, w: 1, h: 1.6, j: hash(x, y, 9) }); }
}

/* ---------- scenery art, same ink line as the monsters. 100 units = 1 tile ---------- */
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), C = p(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const shd = (c, t = .34) => mix(c, K, t);
const box = (x, y, w, h, c, e = '', r = 3, k = 4) => B(bx(x, y, w, h, r), c, shd(c), e, k);
const tree = (c, s, fruit = '') => B('M42 118L58 118L60 152L40 152Z', '#8a5c34', '#5e3b1e') + B('M50 8C74 4 90 20 88 40C100 54 98 84 82 96C70 112 30 112 18 96C2 84 0 54 12 40C10 20 26 4 50 8Z', c, s, `<path d="M20 50C24 30 40 20 56 22" stroke="#fff" stroke-width="6" fill="none" opacity=".22" stroke-linecap="round"/>` + fruit, 4);
const planter = t => t + box(18, 124, 64, 28, '#a8a0b4', L('M20 134L80 134', 3, '#7a7288'));
const cans = bare => box(48, 66, 44, 82, '#8a90a4', L('M58 78L58 146M70 78L70 146M82 78L82 146', 3.4, '#5e6478'), 5) + (bare ? B(el(70, 66, 23, 7), '#17101f', '#17101f') + R(box(72, 96, 14, 52, '#a4aabc', '', 6), 12, 80, 122) : box(44, 54, 52, 15, '#a4aabc', '', 6) + L('M64 54Q70 44 76 54', 5)) + B('M6 96C2 78 18 70 26 74C32 62 42 68 42 78C56 84 54 104 50 120C54 140 48 152 30 152C10 152 0 142 4 124C0 112 2 104 6 96Z', '#3a3448', '#1f1a2a', hi(20, 96, 4, 12, 20), 4) + L('M24 74L30 62L36 74', 4);
const tires = () => [[50, 134], [50, 108], [50, 82]].map(([x, y], i) => `<ellipse cx="${x + (i % 2) * 5}" cy="${y}" rx="40" ry="19" fill="#3a3448" stroke="${K}" stroke-width="4"/><ellipse cx="${x + (i % 2) * 5}" cy="${y - 5}" rx="38" ry="15" fill="#4e485e"/>`).join('') + `<ellipse cx="50" cy="76" rx="18" ry="7" fill="#17101f" stroke="${K}" stroke-width="3"/>`;
const car = (y, c, f = 1) => `<g transform="translate(${f > 0 ? 0 : 100} ${y}) scale(${f} 1)">` + B('M2 40C2 28 10 26 18 24L30 6L70 4L84 24C96 26 100 32 98 46L4 48Z', c, shd(c), F('M34 11L48 10L48 24L26 24ZM54 10L67 9L76 24L54 24Z', '#5a6a80') + L('M34 34L60 38M70 30L90 36', 2.4, shd(c, .5)), 4) + `<circle cx="22" cy="46" r="8" fill="#2a2436" stroke="${K}" stroke-width="3"/><circle cx="80" cy="46" r="8" fill="#2a2436" stroke="${K}" stroke-width="3"/></g>`;
const fence = () => L('M4 40L4 152M96 40L96 152', 9) + L('M4 40L4 152M96 40L96 152', 4, '#c8ccd8') + `<g opacity=".95">${[...Array(9)].map((_, i) => L(`M${-10 + i * 14} 46L${-40 + i * 14 + 70} 148M${110 - i * 14} 46L${70 - i * 14} 148`, 2.6, '#a8aec0')).join('')}</g>` + L('M2 44L98 44M2 148L98 148', 8) + L('M2 44L98 44M2 148L98 148', 3.4, '#c8ccd8');
/* two random things that fill each area */
const WALLS = {
  stoop: [() => cans(), () => planter(tree('#6cb85a', '#3f8040'))],
  block: [() => planter(tree('#68b45c', '#3c7c44')), () => box(20, 62, 60, 66, '#2f78c8', F('M14 82h72v8h-72Z', '#fffaf0') + L('M34 74L66 74', 5, '#17508f'), 16) + box(26, 126, 10, 26, '#3a3448') + box(64, 126, 10, 26, '#3a3448') + TX(50, 116, 16, 'MAIL', '#fff')],
  rows: [() => planter(tree('#e0963a', '#a05a1e')), () => cans()],
  park: [() => tree('#5cb45a', '#37833f'), () => tree('#7cc050', '#4a8a34', dots([[30, 44, 4], [62, 34, 4], [70, 70, 4], [40, 78, 4]], '#ffd6ec'))],
  market: [() => box(6, 104, 56, 46, '#d9964a', L('M6 126L62 126M34 104L34 150', 3, '#9c6428')) + box(44, 82, 50, 68, '#c98440', L('M44 104L94 104M44 126L94 126', 3, '#8e5a28')) + box(16, 66, 46, 40, '#e0a458', TX(39, 92, 15, 'LOOT', '#9c6428'), 3), () => L('M50 60L50 150', 10) + L('M50 60L50 150', 5, '#d9d3e0') + B('M2 66C6 26 94 26 98 66C90 74 82 60 74 66C66 76 58 60 50 66C42 76 34 60 26 66C18 74 10 60 2 66Z', '#f08a1e', '#a85a08', F('M50 30L26 66L50 70ZM50 30L98 66L74 70Z', '#fffaf0'), 4) + box(20, 118, 60, 32, '#d9964a', '')],
  courts: [tires, () => L('M50 60L50 152', 13) + L('M50 60L50 152', 7, '#8a90a4') + box(8, 10, 84, 56, '#fffaf0', '<rect x="32" y="26" width="36" height="28" fill="none" stroke="#e0452f" stroke-width="5"/>', 4) + L('M34 66L66 66', 7, '#e0452f') + L('M36 70L42 92M64 70L58 92M46 70L52 92M54 70L48 92', 2.6, '#fff')],
  warehouse: [() => box(8, 70, 42, 80, '#e0409a', L('M8 92L50 92M8 124L50 124', 4, '#a01f6c'), 7) + box(46, 58, 46, 92, '#30a8c8', L('M46 84L92 84M46 120L92 120', 4, '#1a6a84') + F(el(69, 102, 11), '#ffcf33') + TX(69, 109, 18, '!', K), 7), () => box(6, 128, 88, 22, '#a8793f', L('M6 138L94 138', 3, '#6e4a1e')) + box(14, 84, 40, 46, '#c98d4c', L('M34 84L34 130', 5, '#e8c890')) + box(50, 92, 38, 38, '#b87c3c', L('M69 92L69 130', 5, '#e8c890')) + box(24, 48, 44, 40, '#d9a05a', L('M46 48L46 88', 5, '#f0d8a8'))],
  towers: [() => box(22, 122, 56, 30, '#6a7090', '') + L('M50 122L50 96', 8, '#6a4a2e') + B(el(50, 78, 32, 28), '#4f9d5a', '#2c6a3c', '', 4) + B(el(50, 32, 22, 20), '#5cb068', '#347a44', '', 4), () => box(14, 118, 72, 34, '#d9d3e0', '') + B('M16 120C10 90 30 78 50 82C72 76 92 92 84 120Z', '#5cb068', '#347a44', dots([[34, 100, 5], [54, 94, 5], [70, 106, 5]], '#ff8ab8'), 4)],
  freezer: [() => B('M10 60L50 44L92 58L92 138L50 154L10 140Z', '#bfe8fa', '#7ab8dc', F('M10 60L50 74L92 58L50 44Z', '#eafaff') + L('M50 74L50 152', 4, '#7ab8dc') + F('M20 82L30 86L30 116L20 112Z', '#fff', .7), 4) + F('M38 96q10-8 14 4q10 0 6 12l-18 2q-10-6-2-18Z', '#5a90c0', .5), () => box(10, 62, 80, 88, '#dfe8f2', F('M18 72h64v30h-64Z', '#8fd8f8') + L('M26 98L40 76M40 98L54 76', 4, '#fff') + L('M10 112L90 112', 4, '#a9b8c8'), 5) + F('M6 62C20 52 30 64 44 56C60 48 74 64 96 58L96 70C84 80 74 68 62 74C50 82 36 70 24 76C16 80 8 74 6 62Z', '#fff') + L('M6 62C20 52 30 64 44 56C60 48 74 64 96 58', 3)],
  junkyard: [() => car(94, '#c4562a') + car(50, '#5a8a8a', -1) + car(6, '#d9a510'), tires],
  rooftops: [() => box(8, 82, 84, 66, '#b8c0d4', [0, 1, 2, 3].map(i => L(`M16 ${94 + i * 13}L48 ${94 + i * 13}`, 4, '#6a7494')).join('') + F(el(70, 112, 16), '#4a5478') + L('M70 98L70 126M56 112L84 112', 5, '#b8c0d4'), 4) + L('M30 82L30 66L50 66', 9) + L('M30 82L30 66L50 66', 4, '#d9d3e0'), () => L('M20 110L16 152M80 110L84 152M50 112L50 152', 9) + L('M20 110L16 152M80 110L84 152M50 112L50 152', 4, '#8a6a4a') + B('M12 46L88 46L84 114L16 114Z', '#a8764a', '#6a4422', L('M12 62L88 62M14 92L86 92', 4, '#5a3a1e') + L('M32 46L33 114M50 46L50 114M68 46L67 114', 2.4, '#7a5230'), 4) + B('M6 48L50 8L94 48Z', '#7a5a8a', '#4a3258', '', 4)],
  subway: [() => box(26, 6, 48, 146, '#e8e4d8', [0, 1, 2, 3, 4, 5].map(i => L(`M26 ${30 + i * 22}L74 ${30 + i * 22}`, 2, '#b4ae9c')).join('') + L('M42 6L42 152M58 6L58 152', 2, '#b4ae9c') + F('M20 44h60v24h-60Z', '#2a8a6a') + TX(50, 63, 17, 'EXIT', '#fff')), () => box(10, 82, 30, 70, '#a9b0bc', '') + box(62, 82, 30, 70, '#a9b0bc', '') + LL('M40 104L62 98M40 104L56 124', 5, '#d9dde6') + box(6, 72, 38, 14, '#ffcf33') + box(58, 72, 38, 14, '#ffcf33') + F(el(76, 98, 5), '#e0452f')],
  bodega: [() => box(8, 104, 40, 46, '#e0452f', L('M14 116H42M14 128H42M14 140H42M22 106V150M34 106V150', 2.6, '#96241a')) + box(50, 104, 42, 46, '#2f78c8', L('M56 116H86M56 128H86M56 140H86M64 106V150M78 106V150', 2.6, '#17508f')) + box(26, 60, 44, 46, '#ffcf33', L('M32 72H64M32 84H64M32 96H64M40 62V106M56 62V106', 2.6, '#c98a12')) + B('M22 58C22 40 74 40 78 56C76 66 26 68 22 58Z', '#d9944a', '#8a5420', L('M36 48L42 60M50 46L56 60M64 48L68 58', 3, '#8a5420'), 3.4), () => box(14, 40, 72, 112, '#4aa63c', F('M22 50h56v26h-56Z', '#8fd8ec') + TX(50, 71, 18, 'CASH', '#17508f') + F('M22 84h56v10h-56Z', '#2a2436') + dots([[30, 106, 4], [42, 106, 4], [54, 106, 4], [30, 118, 4], [42, 118, 4], [54, 118, 4]], '#fff')) + box(62, 102, 18, 8, '#2a2436') + box(18, 20, 64, 24, '#ffcf33', TX(50, 39, 18, 'ATM', K))],
  spin: [() => box(12, 64, 76, 88, '#f4f8fa', L('M12 84H88', 3, '#a8b8c4') + dots([[24, 74, 4], [36, 74, 4]], '#2fc8b8') + L('M62 74H80', 5, '#a8b8c4')) + B(el(50, 118, 25), '#8a94a8', '#5a6478', '', 3.4) + B(el(50, 118, 17), '#7fd4f4', '#3f94c4', F('M30 122Q42 112 52 122T72 118V140H30Z', '#fff', .8) + dots([[44, 112, 4], [56, 116, 3]], '#ff6fae'), 3), () => L('M8 60L8 152M92 60L92 152', 9) + L('M8 60L8 152M92 60L92 152', 4, '#8a6a4a') + L('M8 66Q50 84 92 66', 3) + B('M18 70L36 74L36 104L18 100Z', '#ff6fae', '#b0386c', '', 3) + B('M42 76L58 76L62 108L52 106L50 92L46 106L38 106Z', '#5a8ad0', '#30508a', '', 3) + B('M66 74L78 71L78 96C84 98 86 106 78 106L66 104Z', '#fffaf0', '#cbbfd6', L('M66 80L78 78', 3, '#2fc8b8'), 3)],
  bingo: [() => box(14, 46, 72, 106, '#e0409a', F('M22 58h56v36h-56Z', '#fffaf0') + L('M40 58V94M60 58V94', 3) + TX(31, 86, 22, '7', '#e0452f') + TX(50, 86, 22, '7', '#e0452f') + TX(69, 86, 22, '7', '#e0452f') + F('M22 106h56v12h-56Z', '#ffcf33') + F('M26 128h48v14h-48Z', '#2a2436')) + B('M20 46C24 22 76 22 80 46Z', '#ffcf33', '#c98a12', TX(50, 43, 15, 'WIN', K)) + LL('M88 96L94 66', 5, '#a8b0c0') + B(el(95, 62, 8), '#e0452f', '#96241a'), () => L('M50 70V152', 12) + L('M50 70V152', 6, '#8a94a8') + B(el(50, 46, 42), '#fffaf0', '#cbbfd6', F(el(50, 46, 30), '#ff6fae') + F(el(50, 46, 21), '#fffaf0'), 4) + TX(50, 44, 16, 'B', K) + TX(50, 60, 17, '17', K)],
  hoa: [() => box(20, 128, 60, 24, '#d8d4cc') + B(el(50, 106, 27, 25), '#4aa84a', '#2a703a', hi(38, 96, 6, 4, -30), 4) + B(el(50, 64, 21, 20), '#55b655', '#2f7a40', hi(41, 56, 5, 3, -30), 4) + B(el(50, 32, 14, 13), '#60c260', '#358546', '', 4), () => L('M50 80V152', 13) + L('M50 80V152', 7, '#fffaf0') + B('M14 82V56C14 34 86 34 86 56V82Z', '#fffaf0', '#c4c8d4', L('M22 64H50', 3, '#a8aec0') + F('M60 40h26v44h-26Z', '#dfe4ee'), 4) + L('M88 60V34', 5) + F('M86 30h16v11h-16Z', '#e0452f') + box(18, 96, 64, 34, '#ffe9a0', TX(50, 110, 11, 'YOUR LAWN', K) + TX(50, 123, 10, 'IS NOTED', K), 2, 3)]
};
/* what lines the outside of each area: city buildings, one tile wide */
const bld = (c, o = {}) => { const s = shd(c, .3), lit = i => o.lit ? (i * 7 + (o.v || 0) * 3) % 3 ? '#ffe07a' : '#4a4068' : (i + (o.v || 0)) % 4 ? '#a9d8ec' : '#ffe7a0', win = (x, y, i) => box(x, y, 24, 32, lit(i), L(`M${x} ${y + 16}L${x + 24} ${y + 16}`, 2.6), 2, 3.4) + F(`M${x - 4} ${y + 32}h32v6h-32Z`, shd(c, .5)); return B('M0 24L100 24L100 222L0 222Z', c, s, (o.brick === 0 ? '' : [...Array(9)].map((_, i) => L(`M${(i % 3) * 32 + 6} ${50 + i * 19}h14M${(i % 3) * 32 - 22} ${60 + i * 19}h12`, 2.4, s)).join('')), 3.4) + B('M-3 14L103 14L103 34L-3 34Z', mix(c, '#ffffff', .3), c, L('M10 34L10 26M30 34L30 26M50 34L50 26M70 34L70 26M90 34L90 26', 3, s), 3.4) + win(16, 50, 0) + win(60, 50, 1) + win(16, 112, 2) + win(60, 112, 3) + (o.door ? box(36, 168, 28, 56, o.door, dots([[57, 198, 3]], '#ffcf33')) : win(16, 172, 1) + win(60, 172, 2)) + (o.x || ''); };
const shopfront = (c, sign, a) => box(0, 40, 100, 180, c, F('M8 120h84v60h-84Z', '#5a4a5a')) + [[22, '#e0452f'], [44, '#ffcf33'], [66, '#4aa63c'], [84, '#f08a1e']].map(([x, k]) => B(el(x, 172, 11), k, shd(k), '', 3)).join('') + B('M-4 78L104 78L104 104C96 118 84 116 78 104C72 118 58 118 52 104C46 118 32 118 26 104C20 118 4 118 -4 104Z', a, shd(a), F('M26 78h26v40h-26ZM78 78h26v40h-26Z', '#fffaf0'), 3.6) + box(4, 40, 92, 32, '#2a1836', TX(50, 65, 22, sign, '#ffcf33'), 4);
const EDGES = {
  stoop: ['#b0563c', '#9a6a8a', '#c4884a'].map((c, i) => () => bld(c, { v: i, door: ['#2f78c8', '#4aa63c', '#e0452f'][i] })),
  block: ['#a89ac0', '#c07a5a', '#7a9aa8'].map((c, i) => () => bld(c, { v: i, door: ['#e0452f', '#2f78c8', '#ffcf33'][i] })),
  rows: ['#a8503a', '#8a4636', '#c06a46'].map((c, i) => () => bld(c, { v: i, door: ['#4aa63c', '#2a1836', '#2f78c8'][i] })),
  park: [() => WALLS.park[0](), () => WALLS.park[1](), () => tree('#4aa65a', '#2c743c')],
  market: [() => shopfront('#d9a86a', 'CHEAP', '#e0452f'), () => shopfront('#b88ab0', 'DEALS', '#4aa63c'), () => shopfront('#7ab0b8', 'STUFF', '#f08a1e')],
  courts: [fence, fence, fence],
  warehouse: ['#6a4a8a', '#4a5a8a', '#7a4070'].map((c, i) => () => box(0, 20, 100, 202, c, [...Array(9)].map((_, k) => L(`M${6 + k * 11} 20L${6 + k * 11} 222`, 3, shd(c))).join(''), 2) + box(8, 54, 84, 40, '#17101f', TX(50, 82, 24, ['RAVE', 'BASS', 'OPEN'][i], ['#ff5fd0', '#4ae0ff', '#b8f031'][i])) + box(24, 128, 52, 92, '#2a2436', L('M24 150L76 150M24 172L76 172M24 194L76 194', 3, '#17101f'))),
  towers: ['#7a9ac4', '#8ab0c8', '#6a84b0'].map((c, i) => () => box(0, 8, 100, 214, c, [...Array(8)].map((_, r) => [0, 1, 2].map(q => `<rect x="${8 + q * 31}" y="${20 + r * 25}" width="24" height="17" fill="${(r * 3 + q + i) % 4 ? '#cfe8f8' : '#ffe7a0'}" opacity=".9"/>`).join('')).join(''), 2)),
  freezer: ['#4a8ac0', '#e8eef4', '#5aa8b8'].map((c, i) => () => [118, 14].map((y, k) => box(0, y, 100, 104, k ? c : ['#e8eef4', '#4a8ac0', '#d8604a'][i], [...Array(8)].map((_, q) => L(`M${8 + q * 12} ${y + 8}L${8 + q * 12} ${y + 96}`, 3, 'rgba(30,40,70,.28)')).join(''), 2)).join('') + F('M0 16C16 6 30 22 48 12C66 4 82 20 100 12L100 26C88 38 76 24 64 32C50 40 36 26 24 34C12 38 4 32 0 26Z', '#fff') + L('M0 16C16 6 30 22 48 12C66 4 82 20 100 12', 3)),
  junkyard: [['#c4562a', '#d9a510', '#5a8a8a', '#8a6a9c'], ['#6a8a4a', '#c4562a', '#a8a0b4', '#d9a510'], ['#5a8a8a', '#8a6a9c', '#c4562a', '#6a8a4a']].map(q => () => q.map((c, i) => car(170 - i * 46, c, i % 2 ? -1 : 1)).join('')),
  rooftops: ['#2f3a6a', '#3a3264', '#28406a'].map((c, i) => () => bld(c, { v: i, lit: 1, brick: 0 })),
  subway: [0, 1, 2].map(i => () => box(0, 6, 100, 216, '#d8d4c8', [...Array(10)].map((_, r) => L(`M0 ${26 + r * 20}L100 ${26 + r * 20}`, 2, '#aaa494')).join('') + [...Array(5)].map((_, q) => L(`M${q * 22 + 8} 6L${q * 22 + 8} 222`, 2, '#aaa494')).join('') + F('M0 60h100v18h-100Z', '#2a8a6a'), 2) + (i === 1 ? box(22, 92, 56, 74, '#ffcf33', TX(50, 122, 17, 'LOST', K) + TX(50, 144, 17, 'SHOE', K), 3) : i === 2 ? L('M16 150Q30 100 44 150T72 150T92 120', 13) + L('M16 150Q30 100 44 150T72 150T92 120', 7, '#ff3d8b') : '')),
  bodega: [() => shopfront('#c8724a', 'DELI', '#ff9a2a'), () => shopfront('#7a8ab8', 'HERO', '#e0452f'), () => shopfront('#a8805a', 'EATS', '#4aa63c')],
  spin: ['#8ab8c8', '#d8a0b8', '#a8b890'].map((c, i) => () => box(0, 40, 100, 182, c) + box(4, 48, 92, 34, '#17566a', TX(50, 72, 21, ['WASH', 'FOLD', 'SUDS'][i], '#9bf4ec'), 4) + box(6, 96, 88, 72, '#dff6fa', [0, 1, 2].map(k => B(el(22 + k * 28, 134, 11), '#7fd4f4', '#3f94c4', F(el(22 + k * 28, 138, 7, 5), '#fff', .8), 3)).join('') + L('M8 114H92', 3, '#8fb8c4')) + box(34, 176, 32, 46, '#17566a', dots([[58, 200, 3]], '#ffcf33'))),
  bingo: ['#7a2a6a', '#3a2a7a', '#8a2a4a'].map((c, i) => () => box(0, 20, 100, 202, c, '', 2) + dots([...Array(9)].flatMap((_, k) => [[6 + k * 11, 30, 3], [6 + k * 11, 92, 3]]), '#ffe27a') + box(6, 38, 88, 46, '#17101f', TX(50, 70, 25, ['BINGO', 'SLOTS', 'LUCK'][i], ['#ff6fae', '#ffe27a', '#4ae0ff'][i])) + F('M14 104h30v44h-30ZM56 104h30v44h-30Z', '#ffe07a') + L('M14 126h30M56 126h30M29 104v44M71 104v44', 3) + box(30, 164, 40, 58, '#ffcf33', L('M50 164V222', 3))),
  hoa: ['#e8dcc4', '#dfe4ec', '#ecd8d0'].map((c, i) => () => box(4, 92, 92, 130, c, [...Array(9)].map((_, k) => L(`M4 ${104 + k * 14}H96`, 1.8, shd(c, .14))).join('')) + B('M-4 96L50 36L104 96Z', ['#7a8a9c', '#8a6a5a', '#6a7a6a'][i], '#4a4458', L('M20 84H80M34 66H66', 2.6, '#4a4458'), 4) + box(16, 112, 26, 28, '#a9d8ec', L('M29 112V140M16 126H42', 2.6)) + box(58, 112, 26, 28, '#a9d8ec', L('M71 112V140M58 126H84', 2.6)) + box(38, 162, 24, 60, '#fffaf0', dots([[56, 194, 3]], '#ffcf33')) + [4, 18, 74, 88].map(x => box(x - 2, 192, 9, 30, '#ffffff', '', 3, 3)).join('') + L('M0 204H34M68 204H100', 5, '#fff'))
};
const brick3 = c => [...Array(14)].map((_, i) => L(`M${50 + (i * 57) % 190} ${64 + (i * 31) % 170}h18`, 3, shd(c, .28))).join('');
const ART = {
  /* the corner store */
  stand: [3, 3, () => box(18, 74, 264, 218, '#c8724a', brick3('#c8724a')) + box(34, 150, 128, 96, '#8fd8ec', L('M52 232L96 160M80 236L128 158', 7, '#d8f6ff') + F('M34 214h128v32h-128Z', '#6a4a5a')) + [[52, '#e0452f'], [76, '#ffcf33'], [100, '#4aa63c'], [124, '#f08a1e'], [146, '#e0452f']].map(([x, c]) => B(el(x, 224, 12), c, shd(c), '', 3)).join('') + box(184, 150, 76, 142, '#3a3448', F('M194 160h56v64h-56Z', '#8fd8ec') + F('M194 236h56v44h-56Z', '#2a2436'), 4) + dots([[250, 232, 5]], '#ffcf33') + box(198, 170, 48, 24, '#e0452f', TX(222, 189, 19, 'OPEN', '#fff'), 3, 3) +
    B('M4 104L296 104L296 134C286 152 262 152 254 134C246 152 222 152 212 134C204 152 180 152 170 134C162 152 138 152 130 134C120 152 96 152 88 134C80 152 54 152 46 134C38 152 14 152 4 134Z', '#4aa63c', '#2a6a26', F('M46 104h42v48h-42ZM130 104h40v48h-40ZM212 104h42v48h-42Z', '#ffe07a'), 4) + box(26, 30, 248, 74, '#ffcf33', TX(150, 88, 58, 'CORNER', '#e0452f'), 8, 5) + box(226, 6, 60, 38, '#e0452f', TX(256, 34, 25, '24/7', '#fff'), 6) + B('M60 284C52 262 70 254 80 262C86 252 96 256 96 266C104 270 104 284 98 290L64 290Z', '#f0a04a', '#b0642a', eye(74, 270, 3.4) + eye(86, 270, 3.4), 3)],
  house: [3, 3, c => box(30, 46, 240, 236, c, brick3(c)) + B('M20 28L280 28L280 58L20 58Z', mix(c, '#ffffff', .3), c, '', 4) + [[50, 78], [128, 78], [206, 78], [50, 166], [206, 166]].map(([x, y], i) => box(x, y, 42, 54, i % 3 ? '#a9d8ec' : '#ffe7a0', L(`M${x} ${y + 27}h42M${x + 21} ${y}v54`, 3), 3) + F(`M${x - 6} ${y + 54}h54v8h-54Z`, shd(c, .5))).join('') + box(120, 160, 60, 96, '#2f78c8', F('M130 170h40v30h-40Z', '#8fd8ec'), 4) + dots([[170, 214, 5]], '#ffcf33') + box(106, 248, 88, 16, '#d8c8b8', '', 2) + box(98, 262, 104, 15, '#c8b8a8', '', 2) + box(90, 276, 120, 16, '#b8a898', '', 2) + L('M106 250L88 282M194 250L212 282', 6) + L('M106 250L88 282M194 250L212 282', 2.4, '#d9d3e0')],
  tent: [3, 3, c => box(26, 40, 248, 170, shd(c, .1), brick3(c)) + box(60, 60, 180, 110, '#2a1836', F('M150 78l9 18 20 3-14.500 14 3.500 20-18-9.500-18 9.500 3.500-20-14.500-14 20-3Z', '#ffcf33') + dots([[78, 78, 4], [222, 78, 4], [78, 152, 4], [222, 152, 4], [114, 78, 4], [186, 78, 4], [114, 152, 4], [186, 152, 4]], '#ffcf33'), 8, 5) + box(24, 206, 252, 30, '#d8c8b8', '', 3) + box(14, 232, 272, 30, '#c8b8a8', '', 3) + box(4, 258, 292, 34, '#b8a898', '', 3) + B('M112 206L104 296L196 296L188 206Z', c, shd(c), F('M120 200L112 300L122 300L128 200ZM180 200L188 300L178 300L172 200Z', '#ffcf33'), 4) + [44, 256].map(x => L(`M${x} 210L${x} 170`, 10) + L(`M${x} 210L${x} 170`, 5, '#ffcf33') + B(el(x, 164, 13), '#fff6c0', '#ffcf33', '', 4)).join('') + B('M20 22L280 22L280 48L20 48Z', '#ffcf33', '#c98a12', '', 4)],
  booth: [3, 4, () => box(20, 120, 260, 272, '#d8d4c8', [...Array(12)].map((_, r) => L(`M20 ${142 + r * 21}L280 ${142 + r * 21}`, 2, '#aaa494')).join('')) + box(56, 210, 188, 182, '#17101f', [0, 1, 2, 3, 4, 5].map(i => F(`M${66 + i * 8} ${384 - i * 24}h${168 - i * 16}v10h-${168 - i * 16}Z`, mix('#5a5468', '#17101f', i / 6))).join(''), 4) + box(30, 140, 240, 56, '#2a8a6a', TX(150, 182, 40, 'DOWNTOWN', '#fff'), 6, 5) + [44, 256].map(x => L(`M${x} 122L${x} 76`, 12) + L(`M${x} 122L${x} 76`, 6, '#2a8a6a') + B(el(x, 60, 22), '#4ae08a', '#1f8a4a', hi(x - 6, 52, 6, 5), 4)).join('') + B(el(150, 84, 36), '#e0452f', '#96241a', TX(150, 106, 56, 'S', '#fff'), 5)],
  nest: [5, 3.4, () => `<ellipse cx="250" cy="200" rx="232" ry="118" fill="#120a1c" opacity=".36"/><ellipse cx="250" cy="200" rx="180" ry="88" fill="#120a1c" opacity=".5"/>` + [...Array(14)].map((_, i) => { const a = i * .449, x = 250 + 214 * Math.cos(a), y = 200 + 106 * Math.sin(a), c = ['#8a8296', '#6a6278', '#a89cb4'][i % 3]; return B(`M${x - 26} ${y + 14}L${x - 20} ${y - 14}L${x + 8} ${y - 24}L${x + 26} ${y - 4}L${x + 18} ${y + 18}Z`, c, shd(c, .4)); }).join('') + [[116, 180, -14], [372, 236, 18]].map(([x, y, a]) => R(box(x - 26, y - 16, 52, 32, '#fffaf0', TX(x, y + 6, 14, 'PIZZA', '#e0452f'), 2, 3), a, x, y)).join('') + dots([[210, 232, 9], [228, 242, 9], [288, 222, 9], [304, 234, 9], [252, 254, 9], [330, 160, 9]], '#ffcf33') + [[170, 250, '#e0452f'], [336, 156, '#4aa63c']].map(([x, y, c]) => box(x, y - 14, 17, 28, c, '', 4, 3)).join('')],
  gate: [2, 1.3, () => ['M14 20L30 20L36 126L4 126Z', 'M170 20L186 20L196 126L164 126Z'].map(d => B(d, '#f4f0f8', '#b9b0c8')).join('') + box(2, 34, 196, 30, '#fffaf0', [0, 1, 2, 3, 4].map(i => F(`M${2 + i * 44} 64l20-30h22l-20 30Z`, '#f0602a')).join(''), 3) + box(2, 78, 196, 28, '#fffaf0', [0, 1, 2, 3, 4].map(i => F(`M${2 + i * 44} 106l20-28h22l-20 28Z`, '#f0602a')).join(''), 3) + `<path d="M84 56V44a16 16 0 0 1 32 0V56" fill="none" stroke="${K}" stroke-width="13"/><path d="M84 56V44a16 16 0 0 1 32 0V56" fill="none" stroke="#d9d3e0" stroke-width="6"/>` + box(74, 52, 52, 44, '#ffcf33', F(el(100, 70, 6), K) + F('M97 72h6v14h-6Z', K), 7)],
  gatev: [1, 2.6, () => ['M36 4L64 4L68 40L32 40Z', 'M36 214L64 214L70 254L30 254Z'].map(d => B(d, '#f4f0f8', '#b9b0c8')).join('') + box(32, 22, 36, 214, '#fffaf0', [0, 1, 2, 3, 4].map(i => F(`M32 ${22 + i * 46}l36 20v22l-36-20Z`, '#f0602a')).join(''), 3) + `<path d="M36 124V112a14 14 0 0 1 28 0V124" fill="none" stroke="${K}" stroke-width="12"/><path d="M36 124V112a14 14 0 0 1 28 0V124" fill="none" stroke="#d9d3e0" stroke-width="6"/>` + box(24, 120, 52, 44, '#ffcf33', F(el(50, 138, 6), K) + F('M47 140h6v14h-6Z', K), 7)],
  scootS: [1, 1, () => L('M20 86L84 86', 13) + L('M20 86L84 86', 6, '#38e0ff') + L('M20 84L12 28L26 24', 11) + L('M20 84L12 28L26 24', 4.5, '#cfd6e6') + [[20, 90], [84, 90]].map(([x, y]) => B(el(x, y, 9), '#2a2436', '#15101c') + dots([[x, y, 3]], '#fff')).join('')],
  scootF: [1, 1, () => L('M50 88L50 34', 12) + L('M50 88L50 34', 5, '#cfd6e6') + L('M22 34L78 34', 11) + L('M22 34L78 34', 4.5, '#38e0ff') + B(el(50, 88, 6, 10), '#2a2436', '#15101c') + B(el(50, 48, 7), '#ffe14a', '#c98a12')],
  sack: [1, 1, () => `<ellipse cx="50" cy="86" rx="36" ry="9" fill="${K}" opacity=".25"/>` + L('M30 50Q50 22 70 50', 8) + L('M30 50Q50 22 70 50', 3.400, '#ffcf33') + B('M16 52C16 42 84 42 84 52L88 78C88 88 12 88 12 78Z', '#5a35a0', '#3a2070', L('M14 58L86 58', 4, '#ffcf33') + F('M30 46h8v40h-8ZM62 46h8v40h-8Z', '#8a5fd6'), 4)],
  flower: [1, 1, () => box(18, 24, 15, 24, '#e0452f', F('M18 32h15v6h-15Z', '#fff'), 4, 2.6) + R(B('M58 56L80 56L76 80L62 80Z', '#fffaf0', '#cbbfd6', F('M58 63h24v6h-24Z', '#4aa63c'), 2.6), 74, 69, 68) + B('M22 70L34 64L42 72L36 82L24 82Z', '#ffe7a0', '#d0b060', '', 2.6) + dots([[64, 26, 3], [72, 32, 3]], '#ffcf33')]
};
ART.wall_can = [1, 1.6, () => cans()]; ART.wall_canx = [1, 1.6, () => cans(1)];
for (const id in WALLS) WALLS[id].forEach((f, i) => { ART['wall_' + id + i] = [1, 1.6, f]; });
for (const id in EDGES) EDGES[id].forEach((f, i) => { ART['edge_' + id + i] = id === 'park' || id === 'courts' ? [1, 1.6, f] : [1, 2.2, f]; });
/* tall weeds */
function blades(c, d, tip, tall) {
  const one = (x, y, h, l) => B(`M${x - 10} ${y}C${x - 14} ${y - h * .5} ${x + l - 7} ${y - h * .75} ${x + l} ${y - h}C${x + l + 6} ${y - h * .65} ${x + 14} ${y - h * .4} ${x + 10} ${y}Z`, c, d, '', 2.8) + (tip && l > 0 && l < 5 ? [0, 1, 2, 3, 4].map(i => `<circle cx="${x + l + 5.5 * Math.cos(i * 1.257)}" cy="${y - h + 5.5 * Math.sin(i * 1.257)}" r="4" fill="${tip}" stroke="${K}" stroke-width="1.2"/>`).join('') + `<circle cx="${x + l}" cy="${y - h}" r="3.4" fill="#fff6d0"/>` : '');
  const row = (y, o) => [12, 44, 76].map((x, i) => one(x + o, y, (tall ? 52 : 44) + (i % 2) * 7, [-9, 3, 10][i])).join('');
  return row(54, 10) + row(98, 0);
}
const kush = () => [[24, 56], [74, 52], [48, 98], [98, 96], [2, 98]].map(([x, y]) => L(`M${x} ${y}L${x} ${y - 20}`, 5, '#2a6a26') + pot(x, y - 14, 32, 0, '#5cb84a', '#2a6a26')).join('');
const WEEDS = { stoop: ['#5aae4e', '#33783a'], block: ['#5aae4e', '#33783a', '#ffcf33'], rows: ['#86a83c', '#566f20', '#fff3c4'], market: ['#a8a03c', '#6a641c', '#e0452f'], courts: ['#3f8a4a', '#24582e', '#ffcf33'], warehouse: ['#5c4a88', '#3a2c5c', '#ff5fd0'], towers: ['#4fa06a', '#2c6a44', '#ff8ab8'], freezer: ['#7fb8c8', '#4a84a0', '#ffffff'], junkyard: ['#7a6a3a', '#4a3e1c', '#ff7a2a', 1], rooftops: ['#5a86c8', '#36588f', '#ffe27a'], subway: ['#4a7a6a', '#2a4c42', '#b8f031', 1] };
Object.assign(WEEDS, { bodega: WEEDS.block, spin: WEEDS.market, bingo: WEEDS.warehouse, hoa: WEEDS.towers });
for (const k in WEEDS) ART['crop_' + k] = [1, 1, () => blades(...WEEDS[k])];
ART.crop_park = [1, 1, kush];

/* people. dir 0 down, 1 up, 2 left, 3 right */
function person(lk, dir, fr = 0, crown = false) {
  if (LOOKS[lk].fit) return wear(LOOKS[lk].fit, dir, fr, crown); /* somebody dressed out of fits.js */
  const l = LOOKS[lk], side = dir > 1, s = c => mix(c, K, .32), sw = fr ? 7 : 0, hc = l.hatc || '#e0452f';
  let o = `<ellipse cx="50" cy="126" rx="26" ry="7" fill="${K}" opacity=".22"/>`;
  const shoe = (x, y) => F(`M${x - 1} ${y - 5}h18v6h-18Z`, '#fffaf0');
  o += side ? B(`M${40 - sw} 100L${54 - sw} 100L${54 - sw * 1.6} 124L${38 - sw * 1.6} 124Z`, l.pants, s(l.pants), shoe(38 - sw * 1.6, 124)) + B(`M${46 + sw} 100L${60 + sw} 100L${62 + sw * 1.6} 124L${46 + sw * 1.6} 124Z`, l.pants, s(l.pants), shoe(46 + sw * 1.6, 124)) : B(`M32 100L48 100L48 ${124 - sw}L32 ${124 - sw}Z`, l.pants, s(l.pants), shoe(32, 124 - sw)) + B(`M52 100L68 100L68 124L52 124Z`, l.pants, s(l.pants), shoe(52, 124));
  o += B('M36 70C28 76 26 92 28 108L72 108C74 92 72 76 64 70Z', l.shirt, s(l.shirt));
  if (lk.startsWith('you') && dir === 0) o += F('M38 92h24v12h-24Z', s(l.shirt)) + L('M44 74L43 86M56 74L57 86', 2.4, '#fff');
  if (l.gold && dir !== 1) o += side ? chain(34, 74, 52, 74, 10, 2.8) : chain(36, 74, 64, 74, 14, 3) + B(el(50, 90, 6), '#ffcf33', '#c98a12', '', 2.2);
  o += side ? B(`M${44 - sw} 78C${36 - sw} 90 ${40 - sw} 102 ${46 - sw} 102C${54 - sw} 100 56 88 56 80Z`, l.shirt, s(l.shirt)) : B(`M32 76C22 82 20 ${96 - sw} 24 ${100 - sw}C32 ${102 - sw} 36 92 36 84Z`, l.shirt, s(l.shirt)) + B(`M68 76C78 82 80 ${96 + sw * .5} 76 ${100 + sw * .5}C68 ${102 + sw * .5} 64 92 64 84Z`, l.shirt, s(l.shirt));
  if (l.hat === 'hood') o += B('M50 10C80 10 86 38 82 62C74 76 26 76 18 62C14 38 20 10 50 10Z', l.shirt, s(l.shirt));
  o += B(el(50, 46, l.hat === 'hood' ? 23 : 28, l.hat === 'hood' ? 23 : 27), dir === 1 && l.hat === 'hood' ? l.shirt : l.skin, s(dir === 1 && l.hat === 'hood' ? l.shirt : l.skin));
  if (dir === 0) o += (l.hat === 'hood' ? '' : F('M22 44C24 20 76 20 78 44C68 32 58 38 50 32C42 38 32 32 22 44Z', l.hair)) + (l.shades ? shades(50, 43, 18, 3) : eye(39, 50, 5) + eye(61, 50, 5)) + smile(50, 60, 5) + blush(31, 58) + blush(69, 58);
  if (dir === 1 && l.hat !== 'hood') o += F('M22 46C22 14 78 14 78 46C76 70 24 70 22 46Z', l.hair);
  if (side) o += (l.hat === 'hood' ? '' : F('M26 38C30 14 80 16 78 48C76 62 66 66 60 60C64 46 56 36 26 38Z', l.hair)) + (l.shades ? shades(32, 43, 14, 1) : eye(33, 50, 5)) + L('M26 60C30 63 34 62 37 60', 2.4) + blush(42, 58);
  const hat = l.hat;
  if (hat === 'cap') o += B('M22 34C22 8 78 8 78 34C60 28 40 28 22 34Z', hc, s(hc)) + (dir === 1 ? '' : B(side ? 'M22 32C10 30 4 36 6 40C16 40 30 38 40 34Z' : 'M26 32C34 26 66 26 74 32C74 42 26 42 26 32Z', hc, s(hc)));
  if (hat === 'back') o += B('M22 34C22 8 78 8 78 34C60 28 40 28 22 34Z', hc, s(hc)) + (dir === 1 ? B('M26 34C34 28 66 28 74 34C74 44 26 44 26 34Z', hc, s(hc)) : side ? B('M74 28C86 28 94 34 92 40C82 40 74 38 70 34Z', hc, s(hc)) : F('M40 31Q50 20 60 31Z', l.hair));
  if (hat === 'beanie') o += B('M20 36C18 6 82 6 80 36C62 28 38 28 20 36Z', hc, s(hc), L('M34 12L32 32M50 8L50 30M66 12L68 32', 2.4, s(hc))) + B(el(50, 8, 7), hc, s(hc));
  if (hat === 'chef') o += B('M30 32L30 18C16 12 26 -6 40 0C46 -10 62 -8 64 0C78 -6 86 12 70 18L70 32Z', '#fff', '#cfc6d8');
  if (hat === 'bun') o += B(el(50, 12, 13, 12), l.hair, s(l.hair)) + F('M24 32C30 16 70 16 76 32C60 24 40 24 24 32Z', l.hair) + (dir === 0 ? shades(50, 43, 16, 3, '#4aa63c') : '');
  if (hat === 'band') o += L('M23 36C34 26 66 26 77 36', 6, '#ffcf33') + B(el(72, 24, 8), '#ff8ab0', '#c94f7c');
  if (hat === 'sweat') o += L('M23 34C34 25 66 25 77 34', 11) + L('M23 34C34 25 66 25 77 34', 6.500, '#e0452f');
  if (hat === 'phones') o += LL('M22 44C22 6 78 6 78 44', 4, '#ff3dc0') + (dir === 1 ? '' : B(el(side ? 58 : 22, 48, 7, 10), '#ff3dc0', '#a01f8c')) + (side ? '' : B(el(78, 48, 7, 10), '#ff3dc0', '#a01f8c'));
  if (hat === 'top') o += B('M18 28C34 34 66 34 82 28C82 38 66 42 50 42C34 42 18 38 18 28Z', hc, s(hc)) + B('M32 30L30 -2C40 -6 60 -6 70 -2L68 30C58 35 42 35 32 30Z', hc, s(hc), F('M20 18L80 18L80 28L20 28Z', '#ffcf33'));
  if (l.x) o += l.x(dir, side);
  if (crown) o += B('M34 8L30 -14L42 -4L50 -18L58 -4L70 -14L66 8Z', '#ffcf33', '#d79c1c', dots([[50, 1, 4]], '#e0452f'));
  return dir === 3 ? `<g transform="translate(100 0) scale(-1 1)">${o}</g>` : o;
}

/* the same street, but you are in the water */
const sea = (w, h) => { const d = mix(w, '#2a1836', .3), wave = (y, c, o, n = 5) => `<path d="M-10 ${y}${[...Array(9)].map((_, i) => `q12 ${-n * 1.6} 25 0t25 0`).join('')}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linecap="round" opacity="${o}"/>`; return `<path d="M-10 286Q90 268 200 280T410 274V560H-10Z" fill="${mix(w, '#2a1836', .55)}"/><path d="M-10 294Q90 276 200 288T410 282V560H-10Z" fill="${w}"/><path d="M-10 420Q120 396 230 412T410 400V560H-10Z" fill="${d}" opacity=".45"/>` + [308, 336, 372, 418, 474, 536].map((y, i) => `<g transform="translate(${-i * 9} 0)">${wave(y, '#ffffff', .5 - i * .03, 2.4 + i * .8)}</g>`).join('') + [...Array(12)].map((_, i) => `<circle cx="${h(i, 71) * 400}" cy="${310 + h(i, 72) * 230}" r="${3 + h(i, 73) * 6}" fill="#fff" opacity=".28"/>`).join(''); };
/* battle backdrop: a skyline over the area's own street */
function scene(zid, dr, swim) {
  const z = ZONES[zid], p = dr ? { ...z.pal, sky: dr.sky[0], sky2: dr.sky[1], far: mix(dr.sky[0], dr.sky[1], .4), mid: mix(z.pal.mid, dr.sky[0], .6), g: mix(z.pal.g, dr.sky[0], .42), g2: mix(z.pal.g2, dr.sky[0], .47), p: mix(z.pal.p, dr.sky[0], .4) } : z.pal, night = dr || z.night, h = (i, s) => hash(i + 3, s, 3);
  const line = (n, base, lo, hi2, c, sd, w0) => [...Array(n)].map((_, i) => { const w = 400 / n + 2, x = i * 400 / n, t = base - lo - h(i, sd) * (hi2 - lo); return `<rect x="${x}" y="${t}" width="${w}" height="${330 - t}" fill="${c}"/>` + (h(i, sd + 1) < .3 ? `<rect x="${x + w * .4}" y="${t - 16}" width="4" height="18" fill="${c}"/>` : h(i, sd + 1) > .8 ? `<path d="M${x + w * .3} ${t}v-9h${w * .3}v9Z" fill="${c}"/>` : '') + (w0 ? [...Array(24)].map((_, k) => { const a = x + 5 + (k % 3) * (w - 8) / 3, b = t + 9 + (k / 3 | 0) * 14; return b < base + 26 && h(i * 31 + k, sd + 2) < (night ? .5 : .32) ? `<rect x="${a}" y="${b}" width="${(w - 8) / 3 - 5}" height="7" fill="${night ? '#ffe07a' : '#fff6d8'}" opacity="${night ? .85 : .6}"/>` : ''; }).join('') : ''); }).join('');
  const deco = [...Array(8)].map((_, i) => { const x = i * 56 + h(i, 21) * 22; return `<g transform="translate(${x - 18} ${212 + h(i, 22) * 10}) scale(${.4 + h(i, 24) * .12})">${WALLS[zid][i % 2]()}</g>`; }).join('');
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${200 + (i - 3.5) * 22} 268L${200 + (i - 3.5) * 170} 640" stroke="${p.g2}" stroke-width="7"/>`).join('') + [292, 326, 376, 446, 540].map(y => `<path d="M0 ${y}H400" stroke="${p.g2}" stroke-width="${3 + (y - 280) / 40}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient></defs><rect width="400" height="300" fill="url(#sk)"/>` +
    (night ? [...Array(24)].map((_, i) => `<circle cx="${h(i, 5) * 400}" cy="${h(i, 6) * 130}" r="${.8 + h(i, 7) * 1.4}" fill="#fff3c9"/>`).join('') + `<circle cx="74" cy="84" r="27" fill="#fff3c9"/><circle cx="85" cy="77" r="23" fill="${p.sky}"/>` : `<circle cx="78" cy="96" r="40" fill="#fff" opacity=".3"/><circle cx="78" cy="96" r="27" fill="#ffe27a"/>`) +
    (dr ? `<circle cx="285" cy="150" r="150" fill="${dr.glow}" opacity=".28"/><circle cx="285" cy="150" r="104" fill="${dr.glow}" opacity=".32"/>` : '') + line(11, 236, 40, 130, p.far, 31, 0) + line(8, 262, 34, 112, p.mid, 41, 1) + `<path d="M0 262H400V560H0Z" fill="${p.g}"/><path d="M0 262H400V280H0Z" fill="${p.pe}"/>${deco}${swim ? sea(p.w, h) : rows}</svg>`;
}
