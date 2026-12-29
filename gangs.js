/* ============================================================
   GANGS: four made-up crews. Each one owns an area along the bottom
   of the city and sends a few people into other areas.
   Members wander around, and when they spot you they run up and start it.
   TO ADD A MEMBER: [area, name, team, what they say, what they say after]
   Loads after world.js.
   ============================================================ */
const loafI = k => B('M8 62C0 34 24 16 50 16C76 16 100 34 92 62C96 86 84 90 50 90C16 90 4 86 8 62Z', '#e8a850', '#9a5c20', L('M30 24L40 42M48 20L58 40M66 24L74 42', 5, '#9a5c20'), 4) + (k ? wye(36, 58, 9, 0) + wye(64, 58, 9, 0) + brow(35, 46, 9, 5) + brow(65, 46, 9, -5) + grit(50, 71, 14, 9) : '');
const sockI = k => B('M30 4L68 4L70 50C84 56 96 66 92 80C86 96 60 96 46 88C32 80 30 70 30 56Z', '#fffaf0', '#b8ccd0', F('M20 10h60v11h-60ZM20 28h60v9h-60Z', '#2fc8b8') + F(el(86, 82, 16), '#2fc8b8'), 4) + (k ? wye(44, 56, 8, 0) + wye(63, 58, 8, 0) + brow(43, 46, 8, 4) + brow(65, 48, 8, -4) + L('M42 74Q54 66 64 74', 3.4) : '') + ['M34 96v12', 'M56 100v14', 'M76 96v10'].map(d => LL(d, 4, '#5ab8f0')).join('');
const ballI = k => B(el(50, 50, 44), '#ff6fae', '#b0386c', F(el(50, 50, 30), '#fffaf0'), 4) + (k ? shades(50, 38, 20, 2) + L('M38 66Q50 58 62 66', 4) : TX(50, 48, 20, 'B', K) + TX(50, 68, 21, '17', K));
const houseI = k => B('M4 48L50 6L96 48L84 48L84 92L16 92L16 48Z', '#fffaf0', '#c4c8d4', F('M0 50L50 2L100 50L88 50L50 16L12 50Z', '#8fcf3a'), 4) + (k ? wye(36, 58, 9, 0) + wye(64, 58, 9, 0) + brow(35, 46, 9, 5) + brow(65, 46, 9, -5) + L('M36 80Q50 72 64 80', 4) : box(40, 58, 20, 34, '#8fcf3a'));
const ICON = { crumb: loafI, sock: sockI, bingo: ballI, hoa: houseI };

const GANGS = {
  crumb: { n: 'The Crumb Boys', one: 'Crumb Boy', c: '#ff9a2a', turf: 'bodega', shout: ['AYE!', 'CRUMBS!', 'YO BREAD!'], tag: 'CRUMB', pay: 1.5,
    open: ['This is a bread neighborhood. You smell like bread.', 'Aye. AYE. Empty the pockets. Crumbs count.', 'You are standing on somebody\'s sandwich.'],
    beat: ['Respect. Take the heel of the loaf.', 'We good. We bread. We family.'],
    boss: { n: 'Big Focaccia', team: [[38, 14], [33, 14], [53, 15], [3, 16]], hi: 'I started with one roll. ONE ROLL. Now I run six blocks and a toaster oven. You think you can take my yeast?', bye: 'Fine. You rose to the occasion. The Bodega Blocks are yours. Water the sourdough starter. His name is Kevin.' },
    crew: [
      ['bodega', 'Lil Crouton', [[40, 9], [33, 9]], 'I am small but I am TOASTED.', 'I went soft.'],
      ['bodega', 'Rye Guy', [[53, 10]], 'I got seeds in places you do not want to know about.', 'That was a dry one.'],
      ['bodega', 'Pumpernick', [[6, 11], [38, 10]], 'Nobody ever picks me at the deli. Let us talk about that. With violence.', 'You picked me. That means something.'],
      ['bodega', 'Two Slice Terrence', [[49, 11], [3, 11]], 'I only eat sandwiches with other sandwiches in them.', 'I need to lie down. Between two mattresses.'],
      ['bodega', 'Baby Baguette', [[32, 12], [40, 12]], 'My cousin is Big Focaccia. Second cousin. We met once.', 'Do not tell him I lost. He does not know my name.'],
      ['rows', 'Stale Steve', [[4, 9], [33, 10]], 'We are expanding. Like dough. Into YOUR block.', 'We over-proofed.'],
      ['rows', 'Hot Pocket Pete', [[48, 11]], 'Frozen in the middle, baby. In my HEART.', 'Still frozen in the middle.'],
      ['market', 'Garlic Knot Nate', [[53, 15], [36, 15]], 'I came all the way from the Bodega Blocks to be rude to you.', 'It is a long walk back.'] ] },
  sock: { n: 'The Wet Socks', one: 'Wet Sock', c: '#2fc8b8', turf: 'spin', shout: ['SQUISH!', 'AYE!', 'SPIN CYCLE!'], tag: 'WET SOX', pay: 2.5,
    open: ['You got dry socks on? That is DISRESPECTFUL.', 'We all wear one wet sock. By choice. Think about what that does to a person.', 'Step in the puddle. Do it. Step in it.'],
    beat: ['You ever need a sock, wet, you call me.', 'Your laundry is safe here. Damp, but safe.'],
    boss: { n: 'Static Cling', team: [[39, 26], [37, 26], [35, 27], [16, 28]], hi: 'Every dryer in this city eats one sock per load. You never asked where they go. They go to ME.', bye: 'I am all washed up. Spin City is yours. There are four thousand socks in the back. None of them match.' },
    crew: [
      ['spin', 'Soggy Doug', [[39, 20], [16, 20]], 'It has been raining in my shoe since 2011.', 'Squish. Squish. Squish. That is me leaving.'],
      ['spin', 'Lint Trap Lou', [[37, 21], [40, 21]], 'I have not been emptied in years. I am a FIRE HAZARD.', 'You cleaned me out.'],
      ['spin', 'Delicates Dana', [[35, 22], [22, 22]], 'Cold water only. Gentle cycle. Do NOT test me.', 'You were not gentle.'],
      ['spin', 'Fabric Softener Phil', [[29, 22], [28, 23]], 'I smell like a mountain spring and I hit like one too.', 'I am soft. I admit it.'],
      ['spin', 'Quarters', [[46, 24], [12, 23]], 'Got change for a five? Trick question. Give me the five.', 'I only had nickels anyway.'],
      ['courts', 'Ankle Sock Andre', [[55, 21], [32, 21]], 'Low cut. Low life. Let us go.', 'My heels are cold.'],
      ['courts', 'Tube Sock Tony', [[2, 22], [35, 22]], 'Pulled up to the KNEE. You know what that means? It means I am serious.', 'They fell down. It is over.'],
      ['freezer', 'Frozen Toe Joe', [[35, 25], [39, 25]], 'Wet sock. In a freezer. I cannot feel ANYTHING. Try me.', 'Did I win? I cannot feel it.'] ] },
  bingo: { n: 'The Bingo Mob', one: 'Bingo Mobster', c: '#ff6fae', turf: 'bingo', shout: ['YOO HOO!', 'BINGO!', 'EXCUSE ME!'], tag: 'B-17', pay: 4.5,
    open: ['Hold my hard candy, Doris.', 'You are in my seat. Every seat is my seat.', 'I have buried three husbands and a bookie, sweetheart.'],
    beat: ['You are too skinny. Come by, I will make a plate.', 'Such a nice kid. Terrible manners. Great hands.'],
    boss: { n: 'Nana Knuckles', team: [[34, 36], [31, 36], [48, 37], [38, 38], [49, 39]], hi: 'I have been calling numbers on this strip since before your mother was an idea. B-4? As in, BE FOR REAL. Sit down.', bye: 'Well. I will be. The Strip is yours, honey. The snack bar closes at four and the grudges never do.' },
    crew: [
      ['bingo', 'Doris the Dabber', [[31, 32], [34, 32]], 'This is not a marker, sweetie. Well, it is. But I am going to HIT you with it.', 'I am out of ink.'],
      ['bingo', 'Slots Agnes', [[49, 33], [36, 33]], 'I have been at this machine nineteen hours. Something is going to pay out and it might be you.', 'Cherry, cherry, lemon. Story of my life.'],
      ['bingo', 'Hip Replacement Barb', [[28, 34], [5, 34]], 'It is titanium. Go ahead. Kick it.', 'It clicks when I lose.'],
      ['bingo', 'Early Bird Edna', [[48, 34], [30, 34], [31, 33]], 'It is 3:45 in the afternoon and you are between me and dinner.', 'The soup is getting cold. This is on you.'],
      ['bingo', 'Purse Candy Pearl', [[52, 35], [36, 35]], 'There are forty pounds of butterscotch in this bag. Do the math.', 'Take one. Take TWO. You look pale.'],
      ['warehouse', 'Rave Gran Ruth', [[27, 27], [22, 28]], 'I came to complain about the noise and then the beat dropped.', 'My chiropractor is going to be so mad.'],
      ['warehouse', 'Cane Lorraine', [[25, 28], [48, 28]], 'It is not for walking.', 'Now it is for walking.'],
      ['towers', 'Coupon Carol', [[49, 33], [34, 33]], 'I have a coupon for one free beating. It never expires.', 'It expired.'] ] },
  hoa: { n: 'The H.O.A.', one: 'H.O.A. Member', c: '#8fcf3a', turf: 'hoa', shout: ['EXCUSE ME.', 'IS THAT YOURS?', 'VIOLATION!'], tag: 'H.O.A.', pay: 7,
    open: ['That is a violation. So is that. And your face, section four.', 'We have received a complaint about you. I wrote it. Just now.', 'You cannot park your body there.'],
    beat: ['Your grass looks wonderful. Please do not hurt me.', 'We have approved your everything.'],
    boss: { n: 'President Linda', team: [[52, 50], [21, 50], [10, 51], [50, 51], [34, 52], [26, 53]], hi: 'The other gangs have territory. I have BYLAWS. I once fined a cloud. Your existence is up for a vote, and I am the only one who votes.', bye: 'The motion... passes. Cul-de-Sac Heights is yours. The trash cans go out Tuesday. TUESDAY. I am begging you.' },
    crew: [
      ['hoa', 'Leaf Blower Greg', [[46, 46], [6, 46]], 'It is six in the morning. You know what time it is.', 'I will blow somewhere else.'],
      ['hoa', 'Hedge Fund Todd', [[52, 47], [21, 47]], 'I trim hedges and I hide money in them. Both are my passion.', 'My portfolio is mulch.'],
      ['hoa', 'Karen With A Clipboard', [[10, 48], [8, 48]], 'I would like to speak to whoever is in charge of you.', 'I will be leaving a review.'],
      ['hoa', 'Neighborhood Watch Walt', [[26, 48], [9, 49]], 'I have been watching you for six days. You eat cereal wrong.', 'I saw nothing.'],
      ['hoa', 'Sprinkler Steve', [[25, 49], [39, 49], [16, 48]], 'You stepped on it. You stepped on the GRASS.', 'Walk on it. I do not care anymore. Nothing matters.'],
      ['junkyard', 'Beige Paint Brad', [[6, 36], [21, 36]], 'This whole place needs to be eggshell white by Friday.', 'Fine. Rust is a color.'],
      ['rooftops', 'Gutter Inspector Gail', [[38, 41], [10, 41]], 'I came up to check the gutters. I found YOU.', 'The gutters are fine. You are fine. We are all fine.'],
      ['rooftops', 'Noise Ordinance Norm', [[5, 41], [50, 42]], 'That footstep was 61 decibels.', '*writes it down very quietly*'],
      ['subway', 'Property Value Val', [[31, 46], [52, 46]], 'Do you know what a talking rat does to the comps?', 'I am selling. I am selling everything.'] ] }
};

/* ---------- how they dress ---------- */
const SKINS = [['#8d5534', '#2a1a20'], ['#eabb90', '#7a3b1e'], ['#c98e62', '#2a1836'], ['#f0c8a8', '#c98a2a']];
SKINS.forEach(([skin, hair], i) => Object.assign(LOOKS, {
  ['crumb' + i]: { skin, hair, shirt: '#ff9a2a', pants: '#3a3448', hat: 'back', hatc: '#e07a10', x: (d, side) => (d === 1 ? R(B(bx(42, 58, 15, 58, 7), '#e8a850', '#9a5c20', L('M46 70l8 5M46 84l8 5M46 98l8 5', 3, '#9a5c20'), 2.8), 28, 50, 88) : R(B(bx(74, 40, 12, 40, 6), '#e8a850', '#9a5c20', L('M77 50l6 4M77 62l6 4', 2.4, '#9a5c20'), 2.8), 24, 80, 64) + (side ? B('M22 54L56 52L48 68L26 70Z', '#fff4e0', '#ff9a2a', '', 2.6) : B('M25 55Q50 62 75 55L64 72L50 78L36 72Z', '#fff4e0', '#ff9a2a', dots([[40, 64], [50, 68], [60, 64]], '#ff9a2a', 2), 2.6))) },
  ['sock' + i]: { skin, hair, shirt: '#2fc8b8', pants: '#2a4a5a', hat: 'none', x: (d, side) => B(side ? 'M22 34C20 6 72 0 80 24C92 28 100 44 94 56C86 58 80 50 78 40C60 32 40 30 22 34Z' : 'M22 34C20 2 74 -2 78 28C92 34 98 50 92 62C84 64 78 52 76 40C60 30 38 28 22 34Z', '#fffaf0', '#b8ccd0', F('M14 22C40 14 60 14 84 26L84 34C60 24 40 24 14 32Z', '#2fc8b8') + F(el(92, 58, 10), '#2fc8b8'), 3) + LL('M92 66v7', 3, '#5ab8f0') },
  ['bingo' + i]: { skin, hair: ['#e8e4ee', '#d8c8e8', '#f0e8d8', '#c8d0e0'][i], shirt: '#ff6fae', pants: '#ff6fae', hat: 'bun', gold: 1, x: (d, side) => L(side ? 'M50 78L48 104' : 'M29 80L30 104M71 80L70 104', 3.4, '#fff') + (d === 1 ? '' : B(bx(side ? 26 : 66, 88, 22, 18, 5), '#7a2a8a', '#4a1258', '', 2.8) + L(side ? 'M30 88Q37 76 44 88' : 'M70 88Q77 76 84 88', 2.8)) },
  ['hoa' + i]: { skin, hair, shirt: '#fffaf0', pants: '#c8b078', hat: 'cap', hatc: '#8fcf3a', x: (d, side) => L(side ? 'M36 74Q50 82 62 72' : 'M32 74Q50 86 68 74', 9) + L(side ? 'M36 74Q50 82 62 72' : 'M32 74Q50 86 68 74', 5, '#8fcf3a') + (d === 1 ? '' : B(bx(side ? 18 : 12, 82, 20, 26, 2), '#a8733f', '#6b4522', F(bx(side ? 21 : 15, 87, 14, 18, 1), '#fff') + L(side ? 'M23 92h9M23 97h9M23 102h6' : 'M17 92h9M17 97h9M17 102h6', 1.8, '#e0452f'), 2.6)) }
}));
Object.assign(LOOKS, {
  call_crumb: { ...LOOKS.crumb0, shirt: '#fffaf0', hat: 'chef', gold: 1, x: (d, side) => LOOKS.crumb0.x(d, side) },
  call_sock: { ...LOOKS.sock2, shirt: '#17566a', gold: 1, shades: 1 },
  call_bingo: { ...LOOKS.bingo1, shirt: '#17131f', pants: '#17131f', x: (d, side) => LOOKS.bingo1.x(d, side) + (d === 1 ? '' : LL(side ? 'M22 84V122' : 'M20 84V122', 4, '#ffcf33')) },
  call_hoa: { ...LOOKS.hoa3, hair: '#f0d060', hat: 'none', gold: 1, shades: 1, x: (d, side) => F(side ? 'M24 40C20 8 82 4 82 44C84 60 76 72 66 66C70 40 50 26 24 40Z' : 'M20 58C10 10 34 4 50 6C68 2 90 12 80 58C72 50 78 34 62 28C50 26 34 24 28 38C28 48 26 54 20 58Z', '#f0d060') + LOOKS.hoa3.x(d, side) }
});
for (const g in GANGS) LOOKS['you_' + g] = { ...LOOKS.you, shirt: GANGS[g].c, hatc: GANGS[g].c };

/* ---------- hideouts and spray paint ---------- */
const drip = (xs, c) => xs.map(([x, y, h]) => `<path d="M${x} ${y}v${h}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join('');
for (const g in GANGS) { const { c, tag } = GANGS[g], dk = shd(c, .45), pic = ICON[g];
  ART['hide_' + g] = [3, 3, () => box(24, 96, 252, 194, mix(c, '#8a7a90', .45), [...Array(12)].map((_, i) => L(`M${44 + (i * 61) % 210} ${118 + (i * 37) % 150}h20`, 3, dk)).join('')) + B('M4 100L40 34L260 34L296 100Z', c, dk, L('M70 40L52 98M120 38L114 98M180 38L186 98M230 40L248 98', 5, dk), 4.4) + `<g transform="translate(96 -6) scale(1.080)">${pic(1)}</g>` + box(112, 178, 76, 112, '#2a1836', F('M112 178h76v20h-76Z', dk) + L('M150 200V290', 4, '#17101f')) + [[58, 176], [242, 176]].map(([x, y]) => box(x - 24, y, 48, 46, '#ffe07a', L(`M${x} ${y}v46M${x - 24} ${y + 23}h48`, 3.4))).join('') + box(30, 236, 70, 44, '#5a5468', F('M36 236h58v8h-58Z', '#ff7a2a') + flameI(65, 240), 5) + LL('M268 292V120', 5, '#8a94a8') + B('M268 122L268 172L216 160L226 146L216 130Z', c, dk, '', 4)];
  ART['tag_' + g] = [3, 2, () => `<g opacity=".9"><g transform="translate(96 4) scale(1.100)">${pic(1)}</g><g transform="rotate(-6 150 150)"><text x="150" y="178" font-family="Impact,'Arial Black',sans-serif" font-size="${tag.length > 6 ? 58 : 68}" font-weight="900" text-anchor="middle" fill="${c}" stroke="${K}" stroke-width="12" paint-order="stroke" stroke-linejoin="round" textLength="${Math.min(270, tag.length * 46)}" lengthAdjust="spacingAndGlyphs">${tag}</text></g>${drip([[62, 176, 18], [140, 178, 14], [226, 164, 20]], c)}</g>`];
}
function flameI(x, y) { return flame(x, y, 1.3); }
ART.tag_you = [3, 2, () => `<g opacity=".94">${crownArt(150, 52, 2.1)}<g transform="rotate(-6 150 150)"><text x="150" y="172" font-family="Impact,'Arial Black',sans-serif" font-size="84" font-weight="900" text-anchor="middle" fill="#b8f031" stroke="${K}" stroke-width="13" paint-order="stroke" stroke-linejoin="round" textLength="214" lengthAdjust="spacingAndGlyphs">MINE</text></g>${drip([[74, 172, 20], [150, 174, 16], [214, 160, 22]], '#b8f031')}</g>`];

/* ---------- put them on the map ---------- */
const CREW = [], TAGSPOTS = [];
{
  const flat = (x, y) => [GROUND, PATH, FLOWER].includes(at(x, y)), roads = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => at(x + a, y + b) === PATH).length;
  for (const g in GANGS) { const G0 = GANGS[g], used = {};
    G0.crew.forEach(([zid, name, team, hi, bye], i) => {
      const z = ZONES[zid], ox = z.gx * ZW, oy = z.gy * ZH; let best = null, bs = -1;
      for (let y = oy + 3; y < oy + ZH - 3; y++) for (let x = ox + 3; x < ox + ZW - 3; x++) {
        if (at(x, y) !== GROUND && at(x, y) !== FLOWER || !roads(x, y) || !self.REACH.has(y * W + x)) continue;
        const near = Math.min(...npcs.map(n => Math.abs(n.x - x) + Math.abs(n.y - y))); if (near < 4 || Math.hypot(x - z.home[0], y - z.home[1]) < 6) continue;
        const sc = Math.min(near, 9) + hash(x, y, i + 140) * 4; if (sc > bs) { bs = sc; best = [x, y]; }
      }
      if (!best) return; const n = { kind: 'gang', gang: g, key: 'G' + g + i, x: best[0], y: best[1], hx: best[0], hy: best[1], fx: best[0], fy: best[1], t: 1, dir: Math.floor(hash(best[0], best[1], 9) * 4), zone: zid, turf: zid === G0.turf, look: g + (i % 4), who: { n: name, team, hi, bye } };
      npcs.push(n); CREW.push(n);
    });
    /* tags sprayed on the ground: a lot at home, one or two everywhere else they hang around */
    for (const zid of new Set(G0.crew.map(c => c[0]))) { const z = ZONES[zid], home = zid === G0.turf, list = []; for (let y = z.gy * ZH + 2; y < z.gy * ZH + ZH - 4; y++) for (let x = z.gx * ZW + 2; x < z.gx * ZW + ZW - 5; x++) { let ok = 1, p = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 3; a++) { if (!flat(x + a, y + b)) ok = 0; p += at(x + a, y + b) === PATH; } if (ok) list.push([hash(x, y, 201) + p * .12, x, y]); }
      list.sort((a, b) => b[0] - a[0]); const got = []; for (const [, x, y] of list) { if (got.length >= (home ? 9 : 2)) break; if (got.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) < 7)) continue; got.push({ x, y, gang: g }); } TAGSPOTS.push(...got); }
  }
}
