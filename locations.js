/* ============================================================
   LOCATIONS: every building you can walk into, as plain data.
   Loads before world.js, which puts the buildings on the street.

   TO ADD A BUILDING: copy one, change the id, and point exteriorDoorPos
   at a free spot in an area. The street in front and the way back out
   are worked out for you.

   exteriorDoorPos  the door tile, counted inside its area. You come back
                    out on the tile right below it, facing the street
   facade           [first tile, how many tiles wide]. Picture: b_<id> in roomart.js
   interiorGrid     # wall   . floor   o furniture (solid)   ~ something might jump you
                    D way out   d inside door (see triggers)
   spawnPos         where you stand when you walk in
   exitPos          the tile that takes you back out
   props            [picture, x, y] drawn standing on that tile. See RART in roomart.js
   npcs             x, y, dir (0 down 1 up 2 left 3 right), look, n name, act what happens
   triggers         tiles you can press A at. act is the name of a scene in rooms.js
   encounterTable   [monster id, weight]. lv: added to your best level, or [low, high] when fixed
   ============================================================ */
const LOCATIONS = [
  {
    id: 'bodega', name: 'The Corner Bodega', kind: 'Snacks, bags and one cat',
    exteriorDoorPos: { zone: 'block', x: 18, y: 7 }, facade: [17, 4], replaces: 'stand', home: 1,
    interiorGrid: [
      '#########',
      '#########',
      '#ooo....#',
      '#...oooo#',
      '#.......#',
      '#.oo.oo.#',
      '#.......#',
      '#.oo.oo.#',
      '#.......#',
      '####D####'],
    spawnPos: [4, 8], exitPos: [4, 9], tune: 'store', hint: 'Press A at the counter to shop.',
    props: [['cooler', 1, 2], ['glass', 4, 3], ['chips', 2, 5], ['cans3', 5, 5], ['candy', 2, 7], ['cereal', 5, 7]],
    npcs: [
      { id: 'manny', x: 6, y: 2, dir: 0, look: 'r_clerk', n: 'Manny Behind the Glass', act: 'bodega', still: 1 },
      { id: 'aisle', x: 4, y: 6, dir: 2, look: 'r_puffer', n: 'Guy Blocking the Aisle', act: 'aisle' }],
    triggers: [
      { x: 4, y: 3, w: 3, act: 'bodega', label: 'Shop' }, { x: 7, y: 3, act: 'cat', label: 'Pet' },
      { x: 2, y: 5, w: 2, act: 'chipRack', label: 'Look' }, { x: 1, y: 2, w: 3, act: 'cooler', label: 'Look' },
      { x: 5, y: 5, w: 2, act: 'shelf', label: 'Look' }, { x: 2, y: 7, w: 2, act: 'shelf', label: 'Look' }, { x: 5, y: 7, w: 2, act: 'shelf', label: 'Look' }],
    encounterTable: { lv: 0, wild: [[3, 1]] }
  },
  {
    id: 'barber', name: 'The Barbershop', kind: 'Free healing and loud opinions',
    exteriorDoorPos: { zone: 'block', x: 5, y: 18 }, facade: [3, 4], home: 1,
    interiorGrid: [
      '#########',
      '#########',
      '#.......#',
      '#.o.o.o.#',
      '#.......#',
      '#.......#',
      '#ooo...o#',
      '#.......#',
      '####D####'],
    spawnPos: [4, 7], exitPos: [4, 8], tune: 'radio', hint: 'Get a Fresh Fade to heal your squad for free.',
    props: [['chair', 2, 3], ['chair', 4, 3], ['chairBusy', 6, 3], ['bench', 1, 6], ['radio', 7, 6]],
    npcs: [
      { id: 'fade', x: 3, y: 3, dir: 0, look: 'r_barber', n: 'Sharp Eddie', act: 'fade' },
      { id: 'cuts', x: 5, y: 3, dir: 0, look: 'r_barber2', n: 'Shaky Ray', act: 'cuts' },
      { id: 'unc1', x: 1, y: 6, dir: 3, look: 'r_unc1', n: 'Uncle Leroy', act: 'debate', still: 1, sit: 1 },
      { id: 'unc2', x: 3, y: 6, dir: 2, look: 'r_unc2', n: 'Uncle Sal', act: 'debate', still: 1, sit: 1 }],
    triggers: [
      { x: 2, y: 3, act: 'fade', label: 'Sit' }, { x: 4, y: 3, act: 'cuts', label: 'Sit' }, { x: 6, y: 3, act: 'sleeper', label: 'Look' },
      { x: 2, y: 6, act: 'debate', label: 'Listen' }, { x: 7, y: 6, act: 'radio', label: 'Radio' }],
    encounterTable: null
  },
  {
    id: 'laundry', name: 'The Laundromat', kind: 'Something is in the dryers',
    exteriorDoorPos: { zone: 'block', x: 24, y: 18 }, facade: [23, 4],
    interiorGrid: [
      '##########',
      '########d#',
      '#oooooo..#',
      '#........#',
      '#........#',
      '#.oooo...#',
      '#........#',
      '#........#',
      '#oo.....o#',
      '#####D####'],
    spawnPos: [5, 8], exitPos: [5, 9], tune: 'store', hint: 'If a dryer is shaking, open it.',
    props: [['washer', 1, 2], ['washer', 2, 2], ['washer', 3, 2], ['washer', 4, 2], ['washer', 5, 2], ['broken', 6, 2], ['dryer', 2, 5], ['dryer', 3, 5], ['dryer', 4, 5], ['dryer', 5, 5], ['socks', 1, 8], ['change', 8, 8]],
    npcs: [
      { id: 'leon', x: 7, y: 3, dir: 0, look: 'r_leon', n: 'Two Loads Leon', act: 'quarters' },
      { id: 'folder', x: 7, y: 6, dir: 2, look: 'glam', n: 'Fitted Sheet Fay', act: 'folder' }],
    triggers: [
      { x: 1, y: 2, w: 5, act: 'washer', label: 'Look' }, { x: 6, y: 2, act: 'broken', label: 'Open' },
      { x: 2, y: 5, act: 'dryer', label: 'Open' }, { x: 3, y: 5, act: 'dryer', label: 'Open' }, { x: 4, y: 5, act: 'dryer', label: 'Open' }, { x: 5, y: 5, act: 'dryer', label: 'Open' },
      { x: 1, y: 8, w: 2, act: 'socks', label: 'Dig' }, { x: 8, y: 8, act: 'change', label: 'Look' },
      { x: 8, y: 1, act: 'backdoor', label: 'Door' }],
    /* the static and spin cycle crowd */
    encounterTable: { lv: -1, wild: [[39, 5], [37, 4], [35, 4], [16, 4], [36, 3], [28, 3], [46, 2]], rare: [[24, 3], [47, 3], [52, 3], [22, 3], [1, 1], [2, 1]] }
  },
  {
    id: 'laundryback', name: 'The Back Room', kind: 'Employees only', inside: 'laundry',
    exteriorDoorPos: { room: 'laundry', x: 8, y: 1 },
    interiorGrid: [
      '#######',
      '#######',
      '#.....#',
      '#~~~~~#',
      '#~~~~~#',
      '#~~~~~#',
      '#.....#',
      '###D###'],
    spawnPos: [3, 6], exitPos: [3, 7], tune: 'store', hint: 'Rare ones live in the lost socks.',
    props: [['lostbox', 3, 2]], npcs: [],
    triggers: [{ x: 3, y: 2, act: 'lostbox', label: 'Open' }], solids: [[3, 2]],
    encounterTable: { lv: 1, chance: .15, shiny: .05, wild: [[58, 3], [60, 3], [24, 3], [47, 3], [52, 3], [22, 3], [51, 2], [54, 3], [39, 2], [1, 1], [2, 1], [3, 1]] }
  },
  {
    id: 'pawn', name: 'Cash Now Pawn Shop', kind: 'Sell, swap and bad ideas',
    exteriorDoorPos: { zone: 'block', x: 26, y: 4 }, facade: [24, 4],
    interiorGrid: [
      '#########',
      '#########',
      '#.....oo#',
      '#ooooo..#',
      '#.......#',
      '#.oo.oo.#',
      '#.......#',
      '#.......#',
      '####D####'],
    spawnPos: [4, 7], exitPos: [4, 8], tune: 'store', hint: 'Sell loot, swap doubles, or find out what that thing is.',
    props: [['bars', 1, 3], ['junk', 6, 2], ['case1', 2, 5], ['case2', 5, 5]],
    npcs: [
      { id: 'gary', x: 3, y: 2, dir: 0, look: 'r_pawn', n: 'Honest Gary', act: 'pawn', still: 1 },
      { id: 'trader', x: 7, y: 4, dir: 2, look: 'r_trader', n: 'Guy With a Crate', act: 'crate' }],
    triggers: [{ x: 1, y: 3, w: 5, act: 'pawn', label: 'Talk' }, { x: 2, y: 5, w: 2, act: 'cases', label: 'Look' }, { x: 5, y: 5, w: 2, act: 'cases', label: 'Look' }, { x: 6, y: 2, w: 2, act: 'junk', label: 'Look' }],
    encounterTable: null
  },
  {
    id: 'rec', name: 'The Rec Center', kind: 'Win the Street Badge',
    exteriorDoorPos: { zone: 'park', x: 26, y: 4 }, facade: [24, 5],
    interiorGrid: [
      '###########',
      '###########',
      '#.........#',
      '#.........#',
      '#.........#',
      '#o.......o#',
      '#o.......o#',
      '#o.......o#',
      '#o.......o#',
      '#.........#',
      '#o.......o#',
      '#####D#####'],
    spawnPos: [5, 10], exitPos: [5, 11], tune: 'radio', hint: 'Beat all three warm-ups in one visit.',
    props: [['bleach', 1, 8], ['bleachR', 9, 8], ['speaker', 1, 10], ['speaker', 9, 10]],
    npcs: [
      { id: 'cap', x: 5, y: 3, dir: 0, look: 'r_cap', n: 'Coach Sweatpants', act: 'captain' },
      { id: 'w0', x: 3, y: 5, dir: 3, look: 'r_ball0', n: 'Airball Al', act: 'warmup' },
      { id: 'w1', x: 7, y: 6, dir: 2, look: 'r_ball1', n: 'Carry Larry', act: 'warmup' },
      { id: 'w2', x: 4, y: 8, dir: 3, look: 'r_ball2', n: 'Moving Screen Maureen', act: 'warmup' }],
    triggers: [{ x: 1, y: 5, h: 4, act: 'crowd', label: 'Listen' }, { x: 9, y: 5, h: 4, act: 'crowd', label: 'Listen' }, { x: 1, y: 10, act: 'bass', label: 'Look' }, { x: 9, y: 10, act: 'bass', label: 'Look' }],
    encounterTable: null
  },
  {
    id: 'station', name: 'The Abandoned Subway Station', kind: 'Very tough. Very wet.',
    exteriorDoorPos: { zone: 'subway', x: 4, y: 4 }, facade: [3, 3],
    interiorGrid: [
      '############',
      '############',
      'oooooooooooo',
      'oooooooooooo',
      '#..........#',
      '#.~~~...~~.#',
      '#~~~~..~~~~#',
      '#..........#',
      '#.o..~~..o.#',
      '#...~~~~...#',
      '#..........#',
      '#oo.oo.oo.o#',
      '#o........o#',
      '#..........#',
      '#####D######'],
    spawnPos: [5, 13], exitPos: [5, 14], tune: 'station', dark: 1, hint: 'Step in the puddles if you dare.',
    props: [['turn', 1, 11], ['turn', 2, 11], ['turn', 4, 11], ['turn', 5, 11], ['turn', 7, 11], ['turn', 8, 11], ['turn', 10, 11], ['pillar', 2, 8], ['pillar', 9, 8], ['vend', 10, 12], ['seat', 1, 12]],
    npcs: [
      { id: 's0', x: 5, y: 7, dir: 0, look: 'r_mole', n: 'Third Rail Rhonda', act: 'roamer', roam: 1 },
      { id: 's1', x: 8, y: 10, dir: 2, look: 'r_rat', n: 'Swipe Again Sidney', act: 'roamer', roam: 1 },
      { id: 's2', x: 3, y: 4, dir: 3, look: 'r_mime', n: 'Delayed Darnell', act: 'roamer', roam: 1 }],
    triggers: [{ x: 10, y: 12, act: 'vending', label: 'Use' }, { x: 1, y: 12, act: 'seat', label: 'Look' }, { x: 2, y: 8, act: 'pillar', label: 'Read' }, { x: 9, y: 8, act: 'pillar', label: 'Read' }, { x: 0, y: 3, w: 12, act: 'tracks', label: 'Look' }],
    encounterTable: { lv: [44, 49], chance: .13, shiny: .03, wild: [[59, 3], [57, 3], [51, 3], [55, 3], [40, 3], [37, 3], [31, 3], [6, 3], [30, 3], [39, 3], [21, 3], [20, 1], [1, .6]] }
  }
];

/* ============================================================
   STREET: things that happen out on the sidewalk. All of them come back.
   x and y count inside the area, like the doors above.
   mins   how long until it can happen again
   ambush spots with no x and y are put next to a road for you
   ============================================================ */
const STREET = [
  { id: 'hydrant', kind: 'hydrant', zone: 'block', x: 29, y: 8, mins: 8, cut: [29, 6, 10], wild: [[39, 4], [35, 3], [16, 3], [28, 2]] },
  { id: 'car', kind: 'car', zone: 'block', x: 9, y: 21, mins: 8, alley: [8, 22, 4, 2] },
  { id: 'nosey', kind: 'nosey', zone: 'block', x: 10, y: 5, dir: 0, house: [9, 3], mins: 6 },
  { id: 'flip', kind: 'flip', zone: 'block', x: 17, y: 15, dir: 0 },
  { id: 'mat0', kind: 'mattress', zone: 'block', mins: 2 }, { id: 'dump0', kind: 'dumpster', zone: 'block', mins: 2 }, { id: 'mat1', kind: 'mattress', zone: 'block', mins: 2 },
  { id: 'dump1', kind: 'dumpster', zone: 'park', mins: 2 }, { id: 'mat2', kind: 'mattress', zone: 'rows', mins: 2 }, { id: 'dump2', kind: 'dumpster', zone: 'market', mins: 2 }, { id: 'dump3', kind: 'dumpster', zone: 'courts', mins: 2 },
  { id: 'mat3', kind: 'mattress', zone: 'warehouse', mins: 2 }, { id: 'dump4', kind: 'dumpster', zone: 'towers', mins: 2 }, { id: 'mat4', kind: 'mattress', zone: 'bodega', mins: 2 }, { id: 'dump5', kind: 'dumpster', zone: 'spin', mins: 2 }
];
