/* ============================================================
   ITEMS: everything you can carry, what it costs, and when the
   corner store starts selling it.

   n name   d what it does   cost in bread   cat which shelf
   need     how many chains before the corner store has it (0 if missing)
   only     never at the corner store. Sold or found somewhere else
   one      you only ever need one. drip works by itself, forever
   auto     works by itself, so there is no button for it
   ball     how good a bag is. sick / water: better on hurt or swimming ones
   heal, pct, cure, revive (full: at full health), squad: everybody at once
   fight    only in a fight. What it does is in street() in game.js
   up       makes one Stoopid stronger for good: 0 health 1 attack 2 defense 3 speed

   TO ADD ONE: a line here, a picture in ICONS below. That is all,
   unless it does something nothing else does.
   ============================================================ */
const ITEMS = {
  /* bags */
  basket:  { n: 'Black bag', d: 'Bags a roughed up Stoopid. Says THANK YOU.', cost: 60, ball: 1, cat: 'bag' },
  picnic:  { n: 'Double bag', d: 'Two bags. Half again better at bagging.', cost: 200, ball: 1.5, need: 1, cat: 'bag' },
  bootleg: { n: 'Bootleg ball', d: 'Catches like a designer bag. Or like a sock. Nobody knows.', cost: 180, ball: 1.4, need: 1, only: 1, cat: 'bag' },
  doggy:   { n: 'Doggy bag', d: 'Works way better on anything sick, burned, asleep or greened out.', cost: 260, ball: 1.2, sick: 2.6, need: 2, cat: 'bag' },
  trap:    { n: 'Crab trap', d: 'Three times better on anything you meet in the water. Smells like the water.', cost: 400, ball: 1, water: 3, need: 3, cat: 'bag' },
  blue:    { n: 'Big blue bag', d: 'From the furniture place. Twice as good as a black bag. You also get a candle.', cost: 450, ball: 2, need: 3, cat: 'bag' },
  golden:  { n: 'Designer bag', d: 'Two and a half times better. For the rare ones.', cost: 800, ball: 2.5, need: 4, cat: 'bag' },
  duffel:  { n: 'Duffel bag', d: 'Three times better. Nobody asks what is in a duffel.', cost: 1600, ball: 3, need: 6, cat: 'bag' },
  biohaz:  { n: 'Biohazard bag', d: 'Three and a half times better. It hums. Only found in the sewers.', cost: 2000, ball: 3.5, only: 1, cat: 'bag' },
  body:    { n: 'Body bag', d: 'Four times better. Best there is. Leave the zipper open a little.', cost: 3000, ball: 4, need: 8, cat: 'bag' },
  /* food and drinks */
  food:    { n: 'Bag of chips', d: 'Restores 40 health.', cost: 50, heal: 40, cat: 'snack' },
  mint:    { n: 'Gas station coffee', d: 'Clears any bad effect. Do not ask how.', cost: 80, cure: 1, cat: 'snack' },
  tea:     { n: '99 Cent Iced Tea', d: 'Restores 70 health. Costs more than 99 cents.', cost: 110, heal: 70, only: 1, cat: 'snack' },
  slice:   { n: 'Dollar slice', d: 'Restores 90 health. It has not been a dollar since 2019.', cost: 130, heal: 90, need: 1, cat: 'snack' },
  revive:  { n: 'Ice water', d: 'Wakes up a knocked out Stoopid at half health.', cost: 300, revive: 1, need: 1, cat: 'snack' },
  bec:     { n: 'Bacon Egg and Cheese', d: 'Restores all health and clears any bad effect. The cure.', cost: 500, heal: 999, cure: 1, need: 2, only: 1, cat: 'snack' },
  feed:    { n: 'Chopped cheese', d: 'Restores all health.', cost: 400, heal: 999, need: 3, cat: 'snack' },
  rice:    { n: 'Chicken over rice', d: 'Restores 100 health to your whole squad. Extra white sauce.', cost: 900, squad: 100, need: 4, cat: 'snack' },
  salts:   { n: 'Smelling salts', d: 'Wakes up a knocked out Stoopid at full health. It wakes you up too.', cost: 900, revive: 1, full: 1, need: 5, cat: 'snack' },
  protein: { n: 'Expired protein', d: 'One Stoopid goes up a whole level. Best by 2011.', cost: 1500, level: 1, need: 6, cat: 'snack' },
  plate:   { n: 'Granny\'s Sunday plate', d: 'Wakes up and fully heals your whole squad. Still warm under the foil.', cost: 2500, squad: 999, wake: 1, need: 7, cat: 'snack' },
  /* behind the counter */
  blunt:   { n: 'Fat blunt', d: 'Restores half of all health. It needed that.', cost: 150, pct: .5, cat: 'smoke' },
  shrooms: { n: 'Bag of shrooms', d: 'Could be amazing. Could be a very long night.', cost: 130, fight: 1, cat: 'smoke' },
  acid:    { n: 'Acid tab', d: '2 minute trip ENJOY!', cost: 150, acid: 1, cat: 'smoke' },
  loosey:  { n: 'Loosey', d: 'Energy boost. Speed up, sobers it up, and no move has to rest next turn.', cost: 90, fight: 1, only: 1, cat: 'smoke' },
  vape:    { n: 'Strawberry Chuppa Chupp vape', d: 'Hides in the cloud. Harder to hit.', cost: 130, fight: 1, need: 1, cat: 'smoke' },
  edible:  { n: 'Mystery edible', d: 'Restores all health, then it kicks in. Greened Out.', cost: 160, heal: 999, green: 1, need: 1, cat: 'smoke' },
  pill:    { n: 'Gas station pill', d: 'Much faster, and Tweakin. The label is just a tiger.', cost: 180, fight: 1, need: 2, cat: 'smoke' },
  lean:    { n: 'Double cup', d: 'Defense way up, speed down. Everything is syrup.', cost: 180, fight: 1, need: 2, cat: 'smoke' },
  energy:  { n: 'Four energy drinks', d: 'Attack and speed both go up. So does your heart rate.', cost: 350, fight: 1, need: 3, cat: 'smoke' },
  gummy:   { n: 'The good gummies', d: 'Heals a little every turn, for six turns. You had one. ONE.', cost: 600, fight: 1, need: 4, cat: 'smoke' },
  jug:     { n: 'Mystery jug', d: 'Attack through the roof, defense down. It also takes off paint.', cost: 700, fight: 1, need: 5, cat: 'smoke' },
  /* fell off a truck */
  ski:     { n: 'Ski mask', d: 'Half again more bread if you win the fight.', cost: 200, fight: 1, cat: 'truck' },
  fakeid:  { n: 'Fake ID', d: 'Nobody starts anything with you for 120 steps.', cost: 220, low: 120, need: 1, cat: 'truck' },
  brass:   { n: 'Brass knuckles', d: 'Attack way up for the fight.', cost: 300, fight: 1, need: 1, cat: 'truck' },
  bail:    { n: 'Bail money', d: 'Works by itself. Get knocked out and you stay put and lose nothing.', cost: 450, auto: 1, need: 1, cat: 'truck' },
  paint:   { n: 'Spray paint', d: 'Right in the face. Their attack and defense drop.', cost: 280, fight: 1, need: 2, cat: 'truck' },
  phone:   { n: 'Burner phone', d: 'Call your cousin. He brings a car and a problem.', cost: 500, fight: 1, need: 2, cat: 'truck' },
  taser:   { n: 'Taser', d: 'Zaps them. They miss their whole next turn.', cost: 450, fight: 1, need: 3, cat: 'truck' },
  glitter: { n: 'Body glitter', d: 'Shiny ones cannot resist it. Three times as many for 150 steps.', cost: 2000, glit: 150, need: 4, cat: 'truck' },
  stache:  { n: 'Fake mustache kit', d: 'You are a whole new man. Nobody starts anything with you for 500 steps.', cost: 900, low: 500, need: 5, cat: 'truck' },
  rocket:  { n: 'Illegal fireworks', d: 'A big hit, and it sets them on fire. You bought these two states away.', cost: 900, fight: 1, need: 5, cat: 'truck' },
  uncle:   { n: 'Your uncle\'s number', d: 'He does not bring a chair. He IS the chair. Takes almost half their health.', cost: 1800, fight: 1, need: 7, cat: 'truck' },
  /* the gym bag */
  bar:     { n: 'Chalky protein bar', d: 'One Stoopid gets 3% more health, forever. Works 5 times on each one.', cost: 2500, up: 0, need: 5, cat: 'gym' },
  eggs:    { n: 'Raw eggs', d: 'One Stoopid gets 3% more attack, forever. Works 5 times on each one.', cost: 2500, up: 1, need: 5, cat: 'gym' },
  bubble:  { n: 'Bubble wrap', d: 'One Stoopid gets 3% more defense, forever. Works 5 times on each one.', cost: 2500, up: 2, need: 5, cat: 'gym' },
  sneaks:  { n: 'Fake sneakers', d: 'One Stoopid gets 3% more speed, forever. Works 5 times on each one. The logo is upside down.', cost: 2500, up: 3, need: 5, cat: 'gym' },
  /* drip: buy it once, it works forever */
  fanny:   { n: 'Fanny pack', d: 'You find twice as much bread in garbage cans.', cost: 900, auto: 1, one: 1, need: 1, cat: 'drip' },
  kicks:   { n: 'Fresh kicks', d: 'You walk faster, everywhere. Nobody better step on them.', cost: 2000, auto: 1, one: 1, need: 2, cat: 'drip' },
  scooter: { n: 'Stolen scooter', d: 'Ride around way faster. Yours forever, legally speaking no.', cost: 2500, ride: 1, need: 2, one: 1, cat: 'drip' },
  tooth:   { n: 'Gold tooth', d: '15% more bread from every fight you win.', cost: 3500, auto: 1, one: 1, need: 3, cat: 'drip' },
  coat:    { n: 'Big puffy coat', d: 'Your whole squad takes 8% less damage.', cost: 6500, auto: 1, one: 1, need: 4, cat: 'drip' },
  hoops:   { n: 'Bamboo earrings', d: 'At least two pair. 10% more street cred from every fight.', cost: 10000, auto: 1, one: 1, need: 5, cat: 'drip' },
  boom:    { n: 'Boombox', d: 'Everybody who sat out the fight gets half again more street cred.', cost: 14000, auto: 1, one: 1, need: 6, cat: 'drip' },
  dirt:    { n: 'Loud dirt bike', d: 'Faster than the scooter. The whole neighborhood hates it.', cost: 16000, ride: 2, one: 1, need: 6, cat: 'drip' },
  rope:    { n: 'Fat rope chain', d: 'Every bag you throw works 10% better.', cost: 22000, auto: 1, one: 1, need: 7, cat: 'drip' },
  grill:   { n: 'Diamond grillz', d: 'Your whole squad hits 8% harder.', cost: 28000, auto: 1, one: 1, need: 7, cat: 'drip' },
  chef:    { n: 'Personal chef', d: 'Heals your whole squad right from your pockets. He needs 10 minutes between meals.', cost: 50000, chef: 1, one: 1, need: 8, cat: 'drip' },
  /* stuff you find */
  weird:   { n: 'Weird thing', d: 'What IS this? The pawn shop might know.', cost: 30, auto: 1, only: 1, cat: 'found' },
  wrench:  { n: 'Big wrench', d: 'Shuts off hydrants. City property. Allegedly.', cost: 400, auto: 1, only: 1, one: 1, cat: 'found' },
  sock:    { n: 'Lucky sock', d: 'Works by itself. Shiny ones show up twice as often.', cost: 500, auto: 1, only: 1, one: 1, cat: 'found' },
  flippers: { n: 'Scuba flippers', d: 'Granny Smoke found them. Walk into any water and you swim.', cost: 0, auto: 1, only: 1, one: 1, cat: 'found' },
  flashlight: { n: 'Flashlight', d: 'Step on any manhole cover to climb down into the sewers. Batteries are down there too.', cost: 0, auto: 1, only: 1, one: 1, cat: 'found' },
  valve:   { n: 'Valve handle', d: 'Opens a big rusty grate somewhere in the sewers. It is sticky.', cost: 0, auto: 1, only: 1, one: 1, cat: 'found' },
  gasmask: { n: 'Gas mask', d: 'Walk through the green gas in the sewers. Smells like the last guy.', cost: 0, auto: 1, only: 1, one: 1, cat: 'found' },
  /* bare: only its name and what it says here, no count */
  poppers: { n: 'Bottle of poppers', d: 'It has a funny smell to it.', cost: 0, auto: 1, only: 1, one: 1, bare: 1, cat: 'found' }
};
const SHELF = { bag: 'Bags', snack: 'Food and drinks', smoke: 'Behind the counter', truck: 'Fell off a truck', gym: 'The gym bag', drip: 'Drip, yours forever', found: 'Stuff you found' };
/* the short version, for the tabs at the store */
const SHELF1 = { bag: 'Bags', snack: 'Food', smoke: 'Smoke', truck: 'Truck', gym: 'Gym', drip: 'Drip' };
/* most of one kind of gym item a Stoopid can take, and what each one adds */
const GYMMAX = 5, GYMUP = .03;

/* ---------- a picture for every one of them, on a 100 x 100 board ---------- */
const canArt = (c, s, t, tc = '#fffaf0', x = 50, r = 0) => R(B(`M${x - 20} 16L${x - 16} 8H${x + 16}L${x + 20} 16V88L${x + 15} 95H${x - 15}L${x - 20} 88Z`, c, s, F(`M${x - 16} 18h7v70h-7Z`, '#fff', .45) + t) + B(bx(x - 17, 6, 34, 8, 3), '#d9dfe8', '#98a2b4', '', 2.8), r, x, 50);
const ICONS = {
  food: () => R(B('M16 12L84 12L88 24L82 50L88 78L84 90L16 90L12 78L18 50L12 24Z', '#ff4a26', '#b4220e', F('M18 34h64v34h-64Z', '#ffcf33') + F('M22 14h10v74h-10Z', '#fff', .28)) + L('M16 20H84M16 82H84', 3, '#b4220e') + TX(50, 60, 21, 'CHIPS', '#7a1408'), -6, 50, 50),
  mint: PROPS.coffee,
  tea: () => canArt('#8fdcff', '#3a8ac0', F('M20 44h60v28h-60Z', '#ffe14a') + TX(50, 64, 19, '99¢', '#c4300e') + F('M20 20h60v14h-60Z', '#ff8ab8', .8)),
  slice: PROPS.pizza,
  revive: () => B('M22 16L78 16L70 96L30 96Z', '#d6f2ff', '#8cc4e4', F('M18 40h64v60h-64Z', '#7fd0f4', .8) + F('M28 18h7v74h-7Z', '#fff', .8)) + R(B(bx(34, 30, 19, 19, 4), '#fff', '#b4dcf0', '', 2.6), 14, 43, 39) + R(B(bx(50, 40, 18, 18, 4), '#fff', '#b4dcf0', '', 2.6), -18, 59, 49) + LL('M64 34L74 -4', 5, '#ff5fa8'),
  bec: () => B('M8 48C6 14 94 14 92 48Z', '#e8b060', '#a8701c', dots([[32, 32, 3], [50, 26, 3], [68, 32, 3], [42, 40, 2.4], [60, 40, 2.4]], '#fff4d8')) + B('M4 50C20 42 80 42 96 50C94 62 84 58 78 66C70 74 62 60 52 66C42 74 34 60 24 66C14 70 4 62 4 50Z', '#ffd23e', '#d08a1a', F(el(38, 54, 12, 5), '#fffaf0') + F(el(38, 54, 5, 3), '#ff9a2a')) + L('M14 68Q28 60 42 68T70 68T88 66', 7, '#a82a1a') + B('M10 72H90C90 88 82 92 72 92H28C18 92 10 88 10 72Z', '#e8b060', '#a8701c', ''),
  feed: () => R(B('M4 46C4 24 22 20 50 20C78 20 96 24 96 46Z', '#e8b060', '#a8701c', L('M26 30l8 8M44 26l8 8M62 28l8 8', 3, '#fff0c8')) + B('M2 48C16 40 84 40 98 48C96 58 84 56 76 62C64 68 56 56 44 62C32 68 20 56 12 58C6 58 2 54 2 48Z', '#7a3f1c', '#4f2510', dots([[24, 52, 4], [46, 50, 5], [70, 52, 4]], '#a85a2a')) + L('M8 56Q24 66 34 56T60 60T90 56', 5, '#ffcf33') + B('M6 62H94C94 76 84 80 74 80H26C14 80 6 76 6 62Z', '#e8b060', '#a8701c', ''), -10, 50, 50),
  rice: () => B('M4 52H96C94 82 72 94 50 94C28 94 6 82 4 52Z', '#f4f0fa', '#b4a8c8', F('M4 62h92v7h-92Z', '#e0452f')) + B('M10 52C10 34 28 28 40 32C48 20 74 22 78 36C88 36 92 44 90 52Z', '#ffd23e', '#d08a1a', dots([[24, 46, 2.6], [36, 40, 2.6], [58, 34, 2.6], [70, 44, 2.6]], '#fff4c0')) + B('M46 46C44 32 66 24 82 34C88 44 80 54 64 54C54 54 48 52 46 46Z', '#c4722c', '#7a4014', L('M56 38l8 8M68 34l6 9', 3, '#7a4014')) + L('M16 40Q28 26 38 40T58 36T78 32', 6, '#fff'),
  salts: () => R(B('M36 26H64V34C78 40 82 48 82 58V84C82 94 74 96 66 96H34C26 96 18 94 18 84V58C18 48 22 40 36 34Z', '#c9f0e8', '#5aa89a', F('M10 56h80v24h-80Z', '#fffaf0') + F('M24 48h7v44h-7Z', '#fff', .7)) + TX(50, 73, 15, 'SALTS', '#2a6a5e') + B(bx(32, 10, 36, 18, 5), '#e0452f', '#96180f') , 8, 50, 50) + L('M82 14q10 6 6 16M92 6q14 12 6 30', 4, '#2a8a78'),
  protein: () => B('M16 26H84V88Q84 96 76 96H24Q16 96 16 88Z', '#3a3448', '#1c1728', F('M10 44h80v32h-80Z', '#b8f031') + F('M22 28h8v66h-8Z', '#fff', .25)) + TX(50, 60, 17, 'BULK', K) + TX(50, 73, 11, 'BEST BY 2011', '#a01f1f') + B(bx(10, 8, 80, 20, 6), '#e0452f', '#96180f', L('M22 12v13M34 12v13M46 12v13M58 12v13M70 12v13M80 12v13', 2.6, '#96180f')),
  plate: () => B(el(50, 60, 48, 34), '#f4f0fa', '#b4a8c8', F(el(50, 58, 37, 25), '#fff')) + B('M18 58C16 44 34 40 42 48C46 60 32 68 22 66Z', '#c4722c', '#7a4014', hi(28, 50, 5, 3)) + B('M44 44C54 34 76 38 80 50C76 60 54 60 46 54Z', '#ffcf4a', '#d08a1a', dots([[56, 46, 2.4], [66, 50, 2.4], [72, 46, 2.4]], '#fff4c0')) + B('M44 62C54 58 76 58 82 64C78 78 52 80 44 70Z', '#4a8a34', '#2a5a1c', '') + B('M46 20C64 4 98 14 98 40C90 30 78 38 70 28C62 32 52 30 46 20Z', '#e4eaf2', '#9aa6b8', L('M60 18L74 26M78 18L86 30', 2.6, '#fff')),
  blunt: () => R(B('M8 44L82 38L92 50L82 62L8 56Z', '#8a5a34', '#4f2f14', L('M20 44L30 57M38 42L50 58M58 40L70 58', 3, '#4f2f14')) + B(el(10, 50, 6, 7), '#ff7a2a', '#c4300e', dots([[10, 50, 3]], '#ffe14a'), 2.8), -16, 50, 50) + puff(22, 18, .9, '#eef6ea'),
  shrooms: () => B('M40 52H62L68 92H34Z', '#fff4dc', '#cbb48c', L('M46 62V84M56 62V84', 2.6, '#cbb48c')) + B('M10 54C8 16 92 16 90 54C74 62 26 62 10 54Z', '#e0452f', '#96180f', dots([[32, 38, 8], [58, 30, 9], [76, 46, 6], [46, 50, 5]], '#fffaf0')) + B('M8 82H24L28 98H4Z', '#fff4dc', '#cbb48c', '', 2.8) + B('M-2 82C0 62 34 62 34 82C24 88 8 88 -2 82Z', '#ff9a2a', '#b0560a', dots([[12, 74, 3], [24, 78, 2.6]], '#fffaf0'), 2.8),
  acid: () => R(B(bx(12, 12, 76, 76, 3), '#fff0f8', '#d8a8d8', [0, 1, 2].map(y => [0, 1, 2].map(x => F(el(25 + x * 25, 25 + y * 25, 9), ['#ff5fa8', '#ffcf33', '#5ad8ff', '#8aff5a', '#b06af0', '#ff9a2a', '#5ad8ff', '#ff5fa8', '#ffcf33'][y * 3 + x])).join('')).join('') + L('M37 12V88M62 12V88M12 37H88M12 62H88', 2, '#c48ac4')) + spir(50, 50, 13, '#e0409a', '#fffbe0'), -8, 50, 50),
  loosey: () => R(B(bx(8, 42, 62, 16, 3), '#fffaf0', '#cbc0b0', '') + B(bx(62, 42, 30, 16, 3), '#e8a04a', '#b06a1c', dots([[72, 48, 1.6], [80, 53, 1.6], [86, 47, 1.6]], '#b06a1c')) + B(el(9, 50, 5, 8), '#ff7a2a', '#c4300e', '', 2.6), -24, 50, 50) + puff(20, 24, .8),
  vape: () => R(B(bx(30, 26, 40, 70, 9), '#ff5f9a', '#c01a5a', [0, 1, 2, 3].map(i => F(`M20 ${44 + i * 20}L80 ${24 + i * 20}V${33 + i * 20}L20 ${53 + i * 20}Z`, '#ffc4dc', .75)).join('') + F(bx(35, 32, 6, 58, 3), '#fff', .45)) + B(bx(40, 8, 20, 20, 5), '#3a3448', '#1c1728') + LL('M52 66V88', 3.6, '#fffaf0') + B(el(52, 56, 13), '#ff2f4e', '#b0102e', L('M52 56C57 51 61 58 55 61C46 64 42 52 50 47C59 44 65 55 60 63', 2.8, '#ffd8e0') + hi(46, 49, 3, 2, -30), 3), 10, 50, 50) + puff(80, 14, .9, '#ffd8ea'),
  edible: () => B(bx(12, 34, 76, 48, 6), '#7a4420', '#4a2610', dots([[26, 48, 3], [44, 44, 3], [62, 50, 3], [76, 44, 3]], '#4a2610') + F('M12 34h76v9h-76Z', '#96582c')) + pot(50, 78, 38, 0, '#7ae04a', '#2a7a1c') + L('M20 28q4-8 0-16M50 26q4-8 0-16M80 28q4-8 0-16', 4, '#8aff5a'),
  pill: PROPS.pill,
  lean: () => cup2(50, 56, 1.55, 0),
  energy: () => canArt('#1c1030', '#0a0614', F('M54 24L38 54H49L43 80L66 46H53L60 24Z', '#b8f031'), '', 28, -12) + canArt('#2a2040', '#140e22', F('M54 24L38 54H49L43 80L66 46H53L60 24Z', '#38e0ff'), '', 72, 12) + canArt('#e0452f', '#96180f', F('M54 24L38 54H49L43 80L66 46H53L60 24Z', '#ffe14a'), '', 50, 0),
  gummy: () => [[30, 40, '#ff5a4a', '#b0241c', -12], [70, 36, '#ffcf33', '#c98a12', 12], [50, 66, '#5cc84a', '#2a7a26', 0]].map(([x, y, c, s, a]) => at0(x, y, .62, B('M-20 -18C-28 -32 -10 -38 -6 -28H6C10 -38 28 -32 20 -18C28 -4 22 4 20 8C32 10 30 22 18 20C22 34 12 42 4 34H-4C-12 42 -22 34 -18 20C-30 22 -32 10 -20 8C-22 4 -28 -4 -20 -18Z', c, s, hi(-8, 8, 4, 9, 12) + dots([[-7, -14, 2.6], [7, -14, 2.6]], K) + L('M-5 -4Q0 0 5 -4', 2.4), 4.4), a)).join(''),
  jug: () => B('M38 8H58V26C78 32 86 46 86 64C86 88 72 96 48 96C24 96 12 88 12 64C12 46 20 32 38 26Z', '#e8d8b0', '#a88a4c', F('M4 28H92V50H4Z', '#8a5a2c')) + TX(49, 78, 26, 'XXX', K) + B(bx(36, 0, 24, 13, 4), '#b8763a', '#7a4818') + LL('M60 22C78 14 84 32 72 38', 7, '#8a5a2c'),
  ski: () => B('M50 4C80 4 88 30 86 56C84 82 70 96 50 96C30 96 16 82 14 56C12 30 20 4 50 4Z', '#2a2436', '#100c18', L('M26 14V88M38 8V94M62 8V94M74 14V88', 2, '#3c3450')) + B('M20 42C28 32 42 34 46 44C42 54 26 54 20 42Z', '#f4b890', '#c07a50', '') + B('M80 42C72 32 58 34 54 44C58 54 74 54 80 42Z', '#f4b890', '#c07a50', '') + F(el(34, 44, 4), K) + F(el(66, 44, 4), K) + B('M34 68C42 60 58 60 66 68C58 78 42 78 34 68Z', '#c0506a', '#7a2440', ''),
  fakeid: () => R(B(bx(4, 20, 92, 60, 7), '#8fdcff', '#3a8ac0', F('M4 20h92v14h-92Z', '#2f86d6') + F(bx(12, 40, 28, 32, 3), '#fffaf0') + L('M48 46H88M48 56H84M48 66H72', 4, '#1c5a8a')) + B(el(26, 52, 8, 9), '#f4b890', '#c07a50', '', 2.4) + L('M20 55q6 5 12 0', 3) + TX(50, 32, 11, 'NOT FAKE', '#fff'), -7, 50, 50),
  brass: () => B('M6 40C2 18 24 14 28 26C32 14 50 14 51 26C54 14 72 14 74 26C80 14 100 20 94 40C94 62 82 66 76 78C70 88 30 88 24 78C18 66 6 62 6 40Z', '#ffcf33', '#b07a08', hi(24, 66, 6, 3)) + [17, 39, 62, 84].map(x => F(el(x, 36, 8, 9), K) + `<ellipse cx="${x}" cy="36" rx="8" ry="9" fill="none" stroke="#fff0a0" stroke-width="2"/>`).join('') + F('M30 62H70V72H30Z', '#b07a08'),
  bail: () => B('M34 22L22 6L42 12L50 2L58 12L78 6L66 22C90 40 98 62 90 80C84 96 16 96 10 80C2 62 10 40 34 22Z', '#5aa84a', '#2a6a26', hi(26, 58, 6, 12, 20)) + LL('M32 24H68', 5, '#ffcf33') + TX(50, 78, 44, '$', '#fffaf0'),
  paint: () => R(B(bx(28, 34, 44, 62, 7), '#ff3dc0', '#a01f7c', F('M22 52h56v24h-56Z', '#fffaf0') + F(bx(33, 36, 7, 58, 3), '#fff', .4)) + B('M34 34C34 24 66 24 66 34Z', '#d9dfe8', '#98a2b4', '') + B(bx(42, 12, 16, 14, 3), '#3a3448', '#1c1728') + TX(50, 69, 15, 'WHO?', K), 10, 50, 50) + dots([[22, 14, 5], [10, 8, 3.4], [12, 24, 4], [2, 16, 3], [26, 2, 3]], '#ff3dc0'),
  phone: PROPS.phone,
  taser: () => R(B('M22 30H70C78 30 80 36 80 42V52H54L48 92C46 98 30 98 28 90L30 54H22C16 54 14 48 14 42C14 36 16 30 22 30Z', '#ffe14a', '#c9a00a', F('M28 60h24v34h-24Z', '#3a3448')) + B(bx(66, 30, 18, 22, 3), '#3a3448', '#1c1728') + L('M84 36H94M84 46H94', 5) , -6, 50, 50) + L('M94 8L84 20L96 20L86 34', 5, '#38e0ff'),
  glitter: () => B(bx(20, 34, 60, 62, 10), '#ffd6ee', '#d888b8', dots([[34, 56, 3], [46, 48, 2.6], [60, 58, 3.4], [70, 48, 2.4], [40, 74, 3], [56, 82, 3], [68, 72, 2.6], [32, 86, 2.4], [50, 66, 2.4]], '#ff5fa8') + dots([[40, 62, 2.4], [64, 66, 2.6], [30, 68, 2.4], [52, 54, 2.2], [66, 86, 2.6], [44, 88, 2.4]], '#ffcf33') + dots([[56, 72, 2.4], [36, 48, 2.2], [72, 60, 2.2]], '#5ad8ff')) + B(bx(16, 18, 68, 18, 6), '#b06af0', '#6a3ab0', hi(32, 25, 8, 2.6)) + [[12, 8, 9], [86, 8, 7], [94, 48, 6], [6, 54, 5]].map(([x, y, r]) => B(`M${x} ${y - r * 1.7}Q${x} ${y} ${x + r * 1.7} ${y}Q${x} ${y} ${x} ${y + r * 1.7}Q${x} ${y} ${x - r * 1.7} ${y}Q${x} ${y} ${x} ${y - r * 1.7}Z`, '#fff', '#ffcf33', '', 2.4)).join(''),
  stache: () => B(el(28, 36, 20, 19), '#d8f4ff', '#9accec', hi(22, 30, 5, 7, 20), 6) + B(el(72, 36, 20, 19), '#d8f4ff', '#9accec', hi(66, 30, 5, 7, 20), 6) + L('M48 34Q50 30 52 34', 6) + B('M42 40C40 52 36 60 42 64C46 68 54 68 58 64C64 60 60 52 58 40Z', '#f4b890', '#c07a50', '') + B('M50 70C42 60 24 62 6 82C20 86 42 90 50 78C58 90 80 86 94 82C76 62 58 60 50 70Z', '#3a2414', '#1c1008', ''),
  rocket: () => R(LL('M50 58V104', 5, '#c98d4c') + B('M34 24H66V64H34Z', '#e0452f', '#96180f', F('M30 34L70 24V34L30 44ZM30 54L70 44V54L30 64Z', '#fffaf0')) + B('M30 26L50 -4L70 26Z', '#ffcf33', '#c98a12', ''), 24, 50, 50) + L('M20 84l-10 10M28 92l-4 10M14 72l-12 2', 4.6, '#ff9a2a') + dots([[12, 20, 4], [24, 10, 3], [8, 40, 3]], '#38e0ff'),
  uncle: () => R(B('M10 16H90V84L80 78L70 86L60 78L50 86L40 78L30 86L20 78L10 84Z', '#fffaf0', '#cbbfd6', L('M18 28H82', 1.6, '#e0d6ea')) + TX(50, 42, 17, 'UNCLE', '#c4300e') + TX(50, 60, 14, '555-HURT', K) + L('M26 68Q50 74 76 66', 3, '#c4300e'), -8, 50, 50),
  bar: () => R(B(bx(2, 34, 96, 34, 4), '#5a35a0', '#36206a', F('M2 42h96v7h-96Z', '#ffcf33') + TX(56, 62, 13, 'CHALK', '#fffaf0')) + B('M0 32L22 32L16 40L24 46L16 54L24 60L18 70H0Z', '#b0885a', '#7a5630', dots([[8, 42, 2], [12, 56, 2.4]], '#7a5630')), -14, 50, 50),
  eggs: () => B('M24 14H76L70 94H30Z', '#e4f4fa', '#a8cadc', F('M22 40H78V100H22Z', '#fff4d8', .95) + F(el(42, 62, 12), '#ff9a2a') + F(el(58, 78, 12), '#ffae3a') + F(el(58, 52, 9), '#ffae3a') + F('M30 16h6v72h-6Z', '#fff', .7)),
  bubble: () => B(bx(8, 14, 84, 74, 8), '#cfe8f8', '#86b4d4', [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => `<circle cx="${20 + x * 20 + (y % 2) * 6 - 3}" cy="${24 + y * 18}" r="7.500" fill="#eaf8ff" stroke="#86b4d4" stroke-width="2"/><circle cx="${17 + x * 20 + (y % 2) * 6 - 3}" cy="${21 + y * 18}" r="2" fill="#fff"/>`).join('')).join('')),
  sneaks: () => B('M6 44C10 34 20 36 26 40L44 20C52 20 56 26 56 32C70 42 94 48 96 64V74H6Z', '#fffaf0', '#c4bcd0', F('M10 46C24 60 40 60 60 38L50 26Z', '#ff9a2a') + L('M46 32L56 42M40 38L50 48', 3.4)) + B(bx(2, 70, 96, 15, 6), '#e0452f', '#96180f', L('M8 80H92', 2.4, '#fff')) + TX(66, 66, 15, '?!', K, 180),
  fanny: () => LL('M4 34Q50 14 96 34', 9, '#1c1030') + B('M10 40C30 30 70 30 90 40C96 66 84 86 50 86C16 86 4 66 10 40Z', '#ff5fa8', '#a8286a', F('M8 38h84v14h-84Z', '#38e0ff')) + L('M22 58H78', 6, '#a8286a') + L('M22 58H78', 2.6, '#ffe14a') + B(bx(72, 54, 10, 16, 3), '#ffe14a', '#c9a00a', '', 2.4),
  kicks: () => B('M6 40C14 34 22 38 28 42L46 14C56 14 60 20 60 30C72 42 96 46 97 64V74H6Z', '#fff', '#c8c4da', F('M4 54H40C54 54 58 44 64 38L98 56V76H4Z', '#38e0ff') + L('M48 28L60 38M42 36L54 47M36 44L48 54', 3.4)) + B(bx(2, 70, 97, 16, 7), '#fffaf0', '#cbbfd6', L('M8 80H94', 2.6, '#38e0ff')) + shineIc(86, 22, 11) + shineIc(14, 20, 8),
  scooter: () => ART.scootS[2](),
  tooth: () => B('M22 24C30 6 44 14 50 18C56 14 70 6 78 24C88 48 74 58 72 78C70 96 58 96 55 78C54 68 46 68 45 78C42 96 30 96 28 78C26 58 12 48 22 24Z', '#ffcf33', '#b07a08', F('M28 28C34 18 40 22 42 26C36 34 32 48 36 60C26 52 22 42 28 28Z', '#fff6c0')) + shineIc(78, 18, 14),
  coat: () => LL('M28 34C10 44 8 66 14 78', 20, '#ffb02e') + LL('M72 34C90 44 92 66 86 78', 20, '#ffb02e') + B('M26 18H74C86 34 84 70 80 92H20C16 70 14 34 26 18Z', '#ffb02e', '#c4700a', L('M18 38H82M16 56H84M18 74H82', 4.4, '#c4700a')) + L('M50 24V92', 4.4) + B('M30 20C28 2 72 2 70 20C60 28 40 28 30 20Z', '#8a5a34', '#4f2f14', dots([[38, 12, 2.6], [50, 9, 2.6], [62, 12, 2.6]], '#c08a5a')),
  hoops: () => [[30, 58], [72, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${K}" stroke-width="16"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#c98a12" stroke-width="10.500"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#ffd95a" stroke-width="6"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => { const a = -1.2 + i * .9, c = Math.cos(a), s = Math.sin(a); return L(`M${x + c * 18} ${y + s * 18}L${x + c * 30} ${y + s * 30}`, 5) + L(`M${x + c * 19} ${y + s * 19}L${x + c * 29} ${y + s * 29}`, 2, '#fff0a0'); }).join('') + L(`M${x} ${y - 31}q-2-12 7-15`, 6) + L(`M${x} ${y - 31}q-2-12 7-15`, 2.6, '#ffd95a')).join(''),
  boom: () => LL('M22 26V10H78V26', 6, '#8a90a4') + B(bx(2, 24, 96, 62, 8), '#3a3448', '#1c1728', F('M2 26h96v13h-96Z', '#6a6280')) + [24, 76].map(x => B(el(x, 62, 18), '#d9dfe8', '#98a2b4', F(el(x, 62, 11), '#1c1728') + F(el(x, 62, 5), '#d9dfe8'))).join('') + B(bx(42, 50, 16, 24, 3), '#ff5fa8', '#a8286a', '', 2.6) + dots([[40, 33, 2.6], [50, 33, 2.6], [60, 33, 2.6]], '#8aff5a') + L('M12 33H28', 4, '#ffcf33'),
  dirt: () => ART.dirtS[2](),
  rope: () => { const d = 'M10 6C10 44 30 62 50 64C70 62 90 44 90 6'; return L(d, 21) + L(d, 15, '#b07a08') + `<path d="${d}" fill="none" stroke="#ffcf33" stroke-width="13" stroke-dasharray="8 4"/><path d="${d}" fill="none" stroke="#fff0a0" stroke-width="4" stroke-dasharray="4 8" stroke-dashoffset="-2"/>` + at0(50, 78, .9, B('M0 -16L18 -4L12 18H-12L-18 -4Z', '#ffcf33', '#b07a08', L('M-18 -4H18M0 -16L-6 -4L0 18L6 -4Z', 2.4, '#b07a08'))) + shineIc(74, 70, 9); },
  grill: () => B('M4 36C24 18 76 18 96 36C94 66 74 84 50 84C26 84 6 66 4 36Z', '#c0506a', '#7a2440', F('M14 40C32 28 68 28 86 40C82 60 68 72 50 72C32 72 18 60 14 40Z', '#3a0a1e')) + [18, 31, 44, 57, 70].map((x, i) => B(bx(x, i === 0 || i === 4 ? 38 : 34, 12.500, 22, 3), '#e8faff', '#8cc4e4', L(`M${x + 2} ${46}h9M${x + 6} ${36}v20`, 1.6, '#5aa0c8'), 2.6)).join('') + shineIc(26, 34, 10) + shineIc(74, 44, 9),
  chef: () => B('M22 60C2 58 0 32 20 28C22 6 46 0 54 12C66 0 90 10 84 30C100 36 98 58 78 60L76 90H24Z', '#fff', '#c8c4da', L('M38 44V62M50 40V62M62 44V62', 3, '#c8c4da') + F('M22 72H80V92H22Z', '#e8e4f0')) + L('M24 72H76', 3) + shineIc(88, 14, 11),
  weird: () => B('M50 6C74 4 72 26 84 36C100 48 90 74 70 78C64 98 34 98 28 80C6 78 4 52 18 42C22 22 28 8 50 6Z', '#b08af0', '#6a45b0', dots([[34, 34, 5], [66, 60, 6], [40, 70, 4]], '#8aff5a')) + TX(51, 66, 42, '?', '#fffaf0', 8),
  wrench: () => R(LL('M50 34V94', 15, '#c4300e') + B('M28 4C36 0 38 8 38 18C44 26 56 26 62 18C62 8 64 0 72 4C86 14 84 36 66 42H34C16 36 14 14 28 4Z', '#c4ccd8', '#7f8a9c', hi(28, 22, 4, 8, 20)), 28, 50, 50),
  sock: () => B('M34 4H68V46C72 60 90 64 88 80C84 96 60 96 46 86C32 78 30 62 34 48Z', '#fffaf0', '#c4bcd0', F('M30 10h42v8h-42ZM30 24h42v8h-42Z', '#4aa63c') + F(el(80, 84, 12), '#4aa63c')) + pot(54, 68, 20, 0, '#5cc84a', '#2a7a26') + shineIc(20, 22, 10),
  flippers: () => at0(50, 50, .78, [[-25, -14], [25, 14]].map(([x, a]) => R(B(`M${x - 13} -44C${x - 15} -60 ${x + 15} -60 ${x + 13} -44L${x + 15} -12C${x + 26} 10 ${x + 30} 30 ${x + 28} 50L${x + 14} 42L${x} 54L${x - 14} 42L${x - 28} 50C${x - 30} 30 ${x - 26} 10 ${x - 15} -12Z`, '#4aa63c', '#23661c', L(`M${x - 8} -8L${x - 16} 36M${x + 8} -8L${x + 16} 36M${x} -6V40`, 4, '#23661c'), 4), a, x, 0)).join('')),
  flashlight: () => SART.torch[2](), valve: () => SART.valve[2](), gasmask: () => SART.gasmask[2](),
};
function shineIc(x, y, r) { return `<path d="M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y}Q${x + r * .14} ${y + r * .14} ${x} ${y + r}Q${x - r * .14} ${y + r * .14} ${x - r} ${y}Q${x - r * .14} ${y - r * .14} ${x} ${y - r}Z" fill="#fff" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`; }
/* bags are drawn once and used twice: here, and flying through the air in a fight */
const BAGS = {
  doggy: () => B('M22 22L78 22L86 108C76 116 24 116 14 108Z', '#c98d4c', '#8a5a24', L('M30 34L26 104M70 34L76 104', 3, '#8a5a24')) + B('M20 24L78 24L74 40L62 34L50 42L38 34L24 40Z', '#e0a868', '#a8701c', '') + at0(50, 74, .5, dots([[-22, -10, 9], [-8, -24, 9], [10, -24, 9], [24, -10, 9]], '#5a3410') + F('M0 -10C16 -10 24 10 16 20C8 26 -8 26 -16 20C-24 10 -16 -10 0 -10Z', '#5a3410')),
  trap: () => B('M10 40H110L102 110H18Z', '#5a8ac0', '#2f5a8a', '') + F('M22 50H98L92 102H28Z', '#17304e') + L('M34 42L36 108M50 42V108M70 42V108M86 42L84 108M12 62H108M14 84H106', 5, '#9cc4ec') + B(bx(6, 32, 108, 13, 5), '#e0452f', '#96180f') + LL('M34 34C36 8 84 8 86 34', 6, '#c98d4c'),
  blue: () => B('M14 34L106 34L112 104C100 114 20 114 8 104Z', '#2f7ad0', '#184c8c', L('M34 38L30 106M86 38L90 106', 6, '#ffd23e') + L('M18 40L16 100M102 40L104 100', 2.6, '#6aa8e8')) + LL('M34 36C34 2 60 2 60 34', 7, '#ffd23e') + LL('M86 36C86 2 60 2 60 34', 7, '#ffd23e'),
  duffel: () => LL('M34 52C34 14 86 14 86 52', 8, '#4a4458') + B('M16 46C36 36 84 36 104 46C116 62 116 88 104 102C84 110 36 110 16 102C4 88 4 62 16 46Z', '#2f4a34', '#182a1c', F('M34 38h12v70h-12ZM74 38h12v70h-12Z', '#4a4458') + hi(26, 66, 5, 14)) + L('M22 52H98', 6, '#0e160f') + L('M22 52H98', 2.4, '#d9dfe8') + B(bx(92, 48, 12, 18, 3), '#d9dfe8', '#98a2b4', '', 2.6),
  body: () => B('M28 6C50 -2 70 -2 92 6C104 40 104 82 92 112C70 120 50 120 28 112C16 82 16 40 28 6Z', '#3a3f4c', '#1c1f28', hi(34, 40, 5, 22)) + L('M60 6V112', 8, '#0e1016') + L('M60 6V112', 3.4, '#c4ccd8') + L('M52 14h16M52 24h16M52 34h16M52 44h16M52 54h16M52 64h16M52 74h16M52 84h16M52 94h16M52 104h16', 2, '#c4ccd8') + B(bx(54, 26, 12, 18, 3), '#ffcf33', '#c98a12', '', 2.6) + R(B(bx(72, 74, 22, 14, 2), '#fffaf0', '#cbbfd6', L('M76 79h14M76 83h10', 1.8), 2.4), -8, 84, 80)
};
const basketArt = k => { if (BAGS[k]) return `<svg viewBox="0 0 120 120" aria-hidden="true">${BAGS[k]()}</svg>`; const c = { basket: ['#3a3448', '#1c1726', '#fffaf0'], picnic: ['#f4f0f8', '#b9b0c8', '#e0452f'], golden: ['#d9a510', '#8a6206', '#2a1836'], biohaz: ['#b8f031', '#5a8a10', '#1c1030'] }[k]; if (k === 'bootleg') return `<svg viewBox="0 0 120 120" aria-hidden="true">${B(el(60, 66, 46), '#c8602a', '#8a3a14', F('M8 60l104-14v18l-104 14ZM40 10l22 0 14 110-20 4Z', '#a8aec0') + L('M8 60l104-14M8 78l104-14M40 14l16 104M62 12l14 104', 2, '#6a7084'), 4)}${stamp(30, 52, 60, 26, 'TRUST ME', '#e0452f', '#fffaf0', -8)}</svg>`; return `<svg viewBox="0 0 120 120" aria-hidden="true">${B('M18 40C16 22 18 8 28 6C40 6 40 22 42 38L78 38C80 22 80 6 92 6C102 8 104 22 102 40L108 108C100 116 20 116 12 108Z', c[0], c[1], L('M30 46L26 104M90 46L94 104M60 50L60 60', 3, c[1]) + (k === 'golden' ? [[34, 60], [60, 52], [86, 60], [34, 96], [86, 96]].map(([x, y]) => TX(x, y, 13, 'IX', '#fff0b0')).join('') : '') + TX(60, 76, 17, k === 'golden' ? 'FANCY' : k === 'biohaz' ? 'DO NOT' : 'THANK', c[2]) + TX(60, 94, 17, k === 'golden' ? 'BAG' : k === 'biohaz' ? 'LICK' : 'YOU', c[2]))}${F('M28 8C36 10 38 26 40 38L30 40C28 28 26 16 28 8ZM92 8C84 10 82 26 80 38L90 40C92 28 94 16 92 8Z', K, .35)}</svg>`; };
/* the bike, side and front, same size as the scooter */
Object.assign(ART, {
  dirtS: [1, 1, () => [[20, 78], [82, 78]].map(([x, y]) => B(el(x, y, 17), '#2a2436', '#15101c', F(el(x, y, 9.500), '#d9dfe8') + F(el(x, y, 4), '#3a3448')) ).join('') + LL('M82 78L70 26', 5, '#cfd6e6') + LL('M20 78L46 66', 5, '#cfd6e6') + B('M14 40C28 34 44 40 56 40L74 30L80 44L62 66H40C34 56 24 48 14 46Z', '#ff7a1a', '#b84a06', F('M44 44L70 38L66 50L48 58Z', '#fffaf0')) + B('M8 34C22 28 42 32 50 38L44 44C32 42 20 42 10 42Z', '#2a2436', '#15101c', '') + B(bx(40, 58, 22, 18, 4), '#8a90a4', '#5e6478', '') + L('M64 24L82 20', 8) + L('M64 24L82 20', 4, '#2a2436') + B('M66 56C78 50 94 52 98 62L90 64C82 58 74 60 68 62Z', '#ff7a1a', '#b84a06', '', 2.6)],
  dirtF: [1, 1, () => B(el(50, 80, 9, 18), '#2a2436', '#15101c', F(el(50, 80, 3, 12), '#5e6478')) + LL('M40 74L38 34M60 74L62 34', 5, '#cfd6e6') + B('M34 44L66 44L60 66H40Z', '#ff7a1a', '#b84a06', '') + L('M14 32L86 32', 11) + L('M14 32L86 32', 5, '#2a2436') + B(bx(36, 26, 28, 22, 5), '#fffaf0', '#cbbfd6', TX(50, 43, 16, '80', '#b84a06'))]
});
/* k: an item. The picture as an svg, or his bottle, which is a photo */
const itemPic = k => k === 'poppers' ? '<img src="legends/80b.webp" alt="" draggable="false">' : ITEMS[k].ball ? basketArt(k) : `<svg viewBox="-8 -8 116 116" aria-hidden="true">${(ICONS[k] || ICONS.weird)()}</svg>`;
/* what the corner store starts carrying the moment you win chain number n */
const newAt = n => Object.keys(ITEMS).filter(k => !ITEMS[k].only && (ITEMS[k].need || 0) === n);
