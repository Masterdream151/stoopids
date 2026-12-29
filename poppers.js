/* ============================================================
   GAPEBOY BOO: number 80. There is only one, and he is in a little
   bottle. After four chains Manny at the Corner Bodega wants a shiny
   water Stoopid for it (see deal() in rooms.js). Then you carry the
   bottle around for POPSTEPS steps, and the cap comes off by itself.
   He is a picture, not a drawing: legends/80.webp, and the closed
   bottle is legends/80b.webp. Loads after toxics.js.
   ============================================================ */
/* one step is 150 ms at a walk, so this is five minutes of walking */
const POPSTEPS = 5 * 60 * 1000 / 150;
/* what you notice on the way, by how many steps are left */
const POPTALK = { 1600: 'Something in your pocket giggled.', 1000: 'Your pocket is warm. It should not be warm.', 500: 'Something in your pocket is singing. It does not know the words.', 120: 'The little bottle is rattling.' };
const popArt = () => '<img src="legends/80b.webp" alt="" draggable="false" style="display:block;width:100%">';

const POPPERS = [
{ id: 80, name: 'Gapeboy Boo', title: 'He Was In There The Whole Time', fruit: 'Genie somebody left in a bottle', type: 'Trippin', alt: 'Geeked', base: [104, 104, 82, 106], rate: .07, glow: '#ff9ac4', lv: 30, sig: { n: 'Head Rush', p: 100, fx: 'spd-', ch: 60 }, odd: { n: 'Funny Smell', t: 'Grimy', p: 80, a: 95, fx: 'sick', ch: 40 },
  pic: 'legends/80.webp', where: 'Not on the street. Manny at the Corner Bodega knows a guy who knows a guy. He only talks business after 4 chains',
  dex: 'Nine summers in that little bottle. He used to grant wishes, but somebody before you used them all up. Now he just hangs out and goes through your pockets.' }
];
{ const i = ROSTER.findIndex(c => c.legend); ROSTER.splice(i < 0 ? ROSTER.length : i, 0, ...POPPERS); }
/* toxic: one of a kind and never evolves, same as the two in the sewers */
for (const c of POPPERS) { c.toxic = 1; DEX[c.id] = c; MOVES['sig' + c.id] = { t: c.type, a: 100, ch: 100, sig: 1, ...c.sig }; MOVES['odd' + c.id] = { ch: 100, ...c.odd }; }
Object.assign(ANIM, { sig80: { a: 'tornado', small: ['smoke', 'star'], tint: '#ff8ac0' }, odd80: { a: 'wave', small: ['smoke', 'slime'], tint: '#ffb0d8' } });
