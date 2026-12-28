/* ============================================================
   MOVES: what every class can do, and what each effect means.

   p power, a accuracy, ch chance % of the effect, cd cannot be used twice in a row
   hits hits that many times. fx is one of:
   first  cannot be dodged          crit   often critical
   burn sick green para sleep       puts that on the enemy
   tweak  puts Tweakin on you       heal   heals a third
   store  heals a quarter and clears bad effects
   drain  steals health             rob    more bread if you win
   guard  half damage for 2 turns   dodge  you dodge better
   swap   you may swap out after    recoil hurts you too
   backfire 3 in 10 it hits you     low    stronger the less health you have
   cash   stronger the more bread you carry
   random uses any move in the game
   delay  lands two turns later     atk+ atk- def+ def- spd-  raise or lower a stat
   ============================================================ */
const MOVES = {
  trash: { n: 'Talk Trash', t: 'Plain', p: 0, a: 100, fx: 'def-' },
  /* Street: hard hits, robberies, cheap shots */
  st0: { n: 'Curb Stomp', t: 'Street', p: 55, a: 100 }, st1: { n: 'Jumped', t: 'Street', p: 24, a: 95, hits: 3 }, st2: { n: 'Run Your Pockets', t: 'Street', p: 85, a: 95, fx: 'rob' },
  /* Geeked: fast, twitchy, burns out */
  ge0: { n: 'Quick Fix', t: 'Geeked', p: 55, a: 100, fx: 'first' }, ge1: { n: 'Up For Days', t: 'Geeked', p: 0, a: 100, fx: 'tweak' }, ge2: { n: 'Crash Out', t: 'Geeked', p: 120, a: 95, fx: 'recoil', cd: 1 },
  /* Stoned: slow, hard to knock out */
  sn0: { n: 'Smoke Ring', t: 'Stoned', p: 55, a: 100 }, sn1: { n: 'Get Baked', t: 'Stoned', p: 0, a: 100, fx: 'heal', cd: 1 }, sn2: { n: 'Hotbox', t: 'Stoned', p: 0, a: 90, fx: 'green' }, sn3: { n: 'Puff Puff Pass', t: 'Stoned', p: 44, a: 100, hits: 2, fx: 'swap' },
  /* Trippin: lights, bass and bad ideas */
  tr0: { n: 'Laser Show', t: 'Trippin', p: 55, a: 999, fx: 'first' }, tr1: { n: 'Bad Trip', t: 'Trippin', p: 0, a: 95, fx: 'para' }, tr2: { n: 'Trust Me Bro', t: 'Trippin', p: 0, a: 100, fx: 'random' }, tr3: { n: 'Bass Drop', t: 'Trippin', p: 110, a: 75 },
  /* Faded: slows everything down */
  fa0: { n: 'Lean Back', t: 'Faded', p: 55, a: 100, fx: 'dodge', ch: 30 }, fa1: { n: 'Lights Out', t: 'Faded', p: 0, a: 90, fx: 'sleep' }, fa2: { n: 'Last Call', t: 'Faded', p: 50, a: 100, fx: 'low' },
  /* Munchies: eats, heals, burns */
  mu0: { n: 'Snack Attack', t: 'Munchies', p: 55, a: 100 }, mu1: { n: 'Hot Dust', t: 'Munchies', p: 35, a: 100, fx: 'burn', ch: 100 }, mu2: { n: 'Store Run', t: 'Munchies', p: 0, a: 100, fx: 'store', cd: 1 }, mu3: { n: 'Food Coma', t: 'Munchies', p: 100, a: 90, cd: 1 },
  /* Drip: hard to hurt, and rich */
  dr0: { n: 'Chain Swing', t: 'Drip', p: 55, a: 100 }, dr1: { n: 'Iced Out', t: 'Drip', p: 0, a: 100, fx: 'guard', cd: 1 }, dr2: { n: 'Price Check', t: 'Drip', p: 60, a: 100, fx: 'cash' },
  /* Grimy: poison and gambling */
  gr0: { n: 'Alley Slap', t: 'Grimy', p: 55, a: 100 }, gr1: { n: 'Expired Milk', t: 'Grimy', p: 40, a: 100, fx: 'sick', ch: 100 }, gr2: { n: 'Bad Batch', t: 'Grimy', p: 125, a: 100, fx: 'backfire' }
};
for (const c of ROSTER) MOVES['sig' + c.id] = { t: c.type, a: 100, ch: 100, sig: 1, ...c.sig };
/* class moves and the level each is learned at */
const LEARN = {
  Street: [[1, 'st0'], [6, 'st1'], [21, 'st2']], Geeked: [[1, 'ge0'], [6, 'ge1'], [22, 'ge2']], Stoned: [[1, 'sn0'], [6, 'sn1'], [10, 'sn2'], [21, 'sn3']], Trippin: [[1, 'tr0'], [6, 'tr1'], [10, 'tr2'], [22, 'tr3']],
  Faded: [[1, 'fa0'], [6, 'fa1'], [21, 'fa2']], Munchies: [[1, 'mu0'], [6, 'mu1'], [10, 'mu2'], [23, 'mu3']], Drip: [[1, 'dr0'], [6, 'dr1'], [20, 'dr2']], Grimy: [[1, 'gr0'], [6, 'gr1'], [22, 'gr2']]
};
/* what each monster learns, and when: its class, its signature, then two moves from its second class */
const learnset = id => { const c = DEX[id], b = LEARN[c.alt]; return [...LEARN[c.type], [3, 'trash'], [14, 'sig' + id], [17, b[0][1]], [30, b[b.length - 1][1]], ...(c.odd ? [[1, 'odd' + id]] : [])].sort((a, b) => a[0] - b[0]); };
const FXTEXT = { burn: 'may burn', sick: 'may make sick', green: 'may green them out', para: 'may make paranoid', sleep: 'puts to sleep for a turn, once a fight', tweak: 'you start tweakin', 'atk-': 'may lower attack', 'def-': 'may lower defense', 'spd-': 'may lower speed', 'atk+': 'may raise attack', 'def+': 'raises defense', heal: 'heals you', store: 'heals you and clears bad effects', drain: 'steals health', first: 'cannot be dodged', crit: 'often critical', rob: 'extra bread if you win', guard: 'half damage for two turns', dodge: 'you dodge better', swap: 'then you can swap out', recoil: 'hurts you too', backfire: 'can hit you instead', low: 'stronger when you are hurt', cash: 'stronger the more bread you have', random: 'uses a random move', delay: 'lands in two turns' };
const SURE = { burn: 'burns', sick: 'makes sick', green: 'greens them out', para: 'makes paranoid', 'atk-': 'lowers attack', 'def-': 'lowers defense', 'spd-': 'lowers speed', 'atk+': 'raises attack' };
const fxText = v => v.fx ? (v.ch === 100 || !v.p) && SURE[v.fx] || FXTEXT[v.fx] : '';

/* ============================================================
   ANIM: the animation each move always uses.
   a      one of the names in fx.js
   small  what gets thrown (see PROPS in fx.js), big the main object
   tint   a colour other than the class colour
   Moves one monster can know together never share an animation.
   ============================================================ */
const ANIM = {
  trash: { a: 'yell' },
  st0: { a: 'drop', big: 'boot' }, st1: { a: 'brawl' }, st2: { a: 'slash' },
  ge0: { a: 'strike' }, ge1: { a: 'orbit', small: ['coffee', 'bolt'] }, ge2: { a: 'blast' },
  sn0: { a: 'rings', small: ['smoke'] }, sn1: { a: 'rise', small: ['leaf', 'smoke'] }, sn2: { a: 'fog' }, sn3: { a: 'boomerang', small: ['leaf'] },
  tr0: { a: 'lasers', small: ['star', 'heart'] }, tr1: { a: 'hypno' }, tr2: { a: 'orbit', small: ['spiral', 'heart', 'disco'] }, tr3: { a: 'quake', small: ['disco', 'star'] },
  fa0: { a: 'tornado', small: ['pill', 'zed'] }, fa1: { a: 'lob', small: ['zed'], big: 'bottle' }, fa2: { a: 'wave', small: ['bottle'], tint: '#e0a83a' },
  mu0: { a: 'bite', small: ['chip', 'pizza'] }, mu1: { a: 'rain', small: ['chip'] }, mu2: { a: 'rise', small: ['burger', 'coffee', 'pizza'] }, mu3: { a: 'barrage', small: ['burger', 'pizza', 'egg'] },
  dr0: { a: 'chain', small: ['coin', 'gem'], big: 'coin' }, dr1: { a: 'pulse' }, dr2: { a: 'rain', small: ['coin', 'gem', 'receipt'] },
  gr0: { a: 'slap', small: ['star', 'slime'] }, gr1: { a: 'wave', small: ['milk', 'slime'], tint: '#dfe8b0' }, gr2: { a: 'tornado', small: ['trash', 'bone', 'slime'] },
  sig1: { a: 'brawl', small: ['leaf', 'heart'] }, sig2: { a: 'tornado', small: ['boot', 'star'] }, sig3: { a: 'lasers', small: ['chip'], tint: '#ff4a26' }, sig4: { a: 'quake', small: ['bone', 'trash'] }, sig5: { a: 'barrage', small: ['receipt', 'coin'] },
  sig6: { a: 'quake', small: ['bottle', 'burger', 'coffee'] }, sig7: { a: 'boomerang', small: ['tape'] }, sig8: { a: 'blast', small: ['phone', 'bolt'] }, sig9: { a: 'lasers', small: ['badge'], tint: '#ffcf33' }, sig10: { a: 'barrage', small: ['phone', 'coin', 'coffee'] },
  sig11: { a: 'barrage', small: ['tool', 'toaster', 'bolt'] }, sig12: { a: 'brawl', small: ['coin', 'tool', 'brick'] }, sig13: { a: 'rings', small: ['smoke'] }, sig14: { a: 'tornado', small: ['coffee', 'bolt'] }, sig15: { a: 'tornado', small: ['leaf', 'smoke'] },
  sig16: { a: 'wave', small: ['water', 'leaf'], tint: '#6fd0c8' }, sig17: { a: 'drop', big: 'leaf' }, sig18: { a: 'tornado', small: ['smoke'] }, sig19: { a: 'bite', small: ['water'] }, sig20: { a: 'lasers', small: ['bolt'], tint: '#ff6a1a' },
  sig21: { a: 'drop', big: 'couch' }, sig22: { a: 'barrage', small: ['heart'] }, sig23: { a: 'boomerang', small: ['spiral'] }, sig24: { a: 'tornado', small: ['spiral', 'heart'] }, sig25: { a: 'drop', big: 'boot' },
  sig26: { a: 'drop', big: 'pill' }, sig27: { a: 'barrage', small: ['tape', 'star'] }, sig28: { a: 'barrage', small: ['coffee', 'water'] }, sig29: { a: 'barrage', small: ['pill'] }, sig30: { a: 'brawl', small: ['zed'] },
  sig31: { a: 'rain', small: ['bottle'] }, sig32: { a: 'tornado', small: ['egg', 'burger', 'chip'] }, sig33: { a: 'lasers', small: ['chip', 'egg'], tint: '#ffb02e' }, sig34: { a: 'lasers', small: ['gem'], tint: '#ffe07a' }, sig35: { a: 'tornado', small: ['feather'] },
  sig36: { a: 'bite', small: ['receipt', 'coin'] }, sig37: { a: 'slash', small: ['heart'] }, sig38: { a: 'barrage', small: ['feather'] }, sig39: { a: 'lasers', small: ['water'], tint: '#5ab8f0' }, sig40: { a: 'boomerang', small: ['pizza'] },
  sig41: { a: 'quake', small: ['brick', 'coin'] }, sig42: { a: 'tornado', small: ['smoke', 'gem'] }, sig43: { a: 'drop', big: 'couch' }, sig44: { a: 'barrage', small: ['disco', 'tape'] }, sig45: { a: 'lasers', small: ['gem', 'coin'], tint: '#ffcf33' }
};
/* "5 Minutes Away" and friends: this plays when you send it, the real one when it lands */
const LATE = { a: 'orbit', small: ['phone', 'zed'] };
