/* ============================================================
   TOWER: Fit Happens, the clothes skyscraper in Landlord Towers.
   Loads after locations.js and before world.js. This is who is on
   each floor and what they say. The clothes are in fits.js, the
   pictures in towerart.js, buying and the mirror in closet.js.
   Floors go bottom to top and must match FLOORS in fits.js.
   ============================================================ */
const TOWER = [
  { id: 'dock', clerk: 'Pallet Jack', hi: ['Welcome to Fit Happens. Twelve floors. It fell off a truck. It was a really big truck.', 'Elevator is in the back. Anything you buy, you keep every piece and you wear it however you want.', 'We do not do returns. We do not do receipts. We do not do questions.', 'Boy stuff on the right, girl stuff on the left. Nobody checks. Wear all of it at the same time, I do not care.'],
    cust: 'Elevator Ed', say: ['I used to press the buttons in there. Then people learned how to press buttons.', 'Going up? I was never going up.', 'Twelve floors and I have been laughed at on all of them.'], prop: ['There is something breathing in this box. It is probably shoes.', 'FRAGILE. Somebody crossed it out and wrote "no it is not".'] },
  { id: 'locker', clerk: 'Benchwarmer Bev', hi: ['Hustle! Hustle! Okay, you can stop. I am tired from watching you.', 'You do not have to play the sport. You just have to stand near it.', 'That smell is team spirit. And a sandwich from March.'],
    cust: 'Overtime Omar', say: ['Coach said I have heart. That is all he said. He said it twice.', 'I am not leaving until I am in shape or they close.', 'What sport is this for? It has a helmet AND a cape.'], prop: ['Every ball in here is flat. So is the mood.', 'You take a shot at the hoop. It hits the light. It hits you.'] },
  { id: 'pink', clerk: 'Cotton Candice', hi: ['Hiiiii! Everything is pink! The floor is pink! My TEETH are pink!', 'We had a blue shirt once. We do not talk about the blue shirt.', 'You look like you need more pink, babe. Everybody needs more pink, babe.'],
    cust: 'Sugar Rush Rachel', say: ['I came in for one thing. That was Tuesday.', 'I cannot see colors anymore. It is fine. It is ALL fine.', 'Do these ears make me look employed?'], prop: ['A couch shaped like a heart. Four people have broken up on it today.', 'It squeaks when you sit. It squeaks when you do not.'] },
  { id: 'thrift', clerk: 'Secondhand Stan', hi: ['Everything in here has a story. Most of them end in a garage.', 'Smells like your grandfather because it WAS your grandfather.', 'That stain comes free. The next stain is on you.'],
    cust: 'Estate Sale Elaine', say: ['I knew the woman who wore this. She still owes me a casserole dish.', 'Check the pockets, sweetheart. ALWAYS check the pockets.', 'They do not make them like this anymore. It is illegal now. The fabric.'], prop: ['A bin of clothes, sold by the pound. Something in there just moved over to make room.', 'You find one glove. You look for the other one for eleven minutes.'] },
  { id: 'black', clerk: 'Sad Brad', hi: ['Oh. A customer. Great.', 'We have it in black. We also have it in darker black.', 'The mirror works. That is the worst part.'],
    cust: 'Midnight Melanie', say: ['I am not sad. This is my happy face. This is it.', 'I wrote a poem about the escalator. There is no escalator. That is the poem.', 'My mom is picking me up at eight.'], prop: ['A coffin. The sign says DISPLAY ONLY. The sign is on the inside.', 'You knock. Somebody knocks back. "Fitting room is taken."'] },
  { id: 'cozy', clerk: 'Snooze Button Sue', hi: ['Shhh. Five more minutes.', 'You can wear all of this outside. I have been wearing this since the summer.', 'Sit down. Lay down. Nobody is going to make you do anything ever again.'],
    cust: 'Nap Trapped Nate', say: ['I sat down to try on a slipper in August.', 'My phone is at two percent and I am not getting up.', 'If anybody asks, I am "working from here".'], prop: ['A pile of pillows as tall as you. You lose about four minutes looking at it.', 'You touch the pillow. The pillow is warm. Why is the pillow warm?'] },
  { id: 'rave', clerk: 'DJ Error 404', hi: ['WHAT? THE STORE IS CLOSED! NO IT IS NOT! I LOVE THIS SONG!', 'If it glows it is for sale. If it is glowing and breathing, that is Kevin.', 'We never close. We do not know how.'],
    cust: 'Kandi Kourtney', say: ['Do you want a bracelet? It says SOUP. It is your bracelet now.', 'I have been in line for the bathroom since the last song. What year is it?', 'Your aura is SO loud right now.'], prop: ['The speaker is not plugged in. It is still going.', 'You put your hand on it. Your teeth change places.'] },
  { id: 'october', clerk: 'Discount Dracula', hi: ['Good EEEEVENING. Everything is half off my soul.', 'I do not drink... full price.', 'It is October in here. It is always October in here. I have not seen my family.'],
    cust: 'Regular Greg', say: ['This is not a costume. They sold me this at a wedding.', 'I have been a hot dog for nine days. You learn a lot about people.', 'Please do not lean in. I just told you I am a hot dog.'], prop: ['A pumpkin with your face carved in it. You have never been here before.', 'You look in the pumpkin. There is a smaller pumpkin.'] },
  { id: 'beach', clerk: 'Sunburn Vern', hi: ['Welcome to the beach! There is no water. There is a fan and a bucket.', 'The sand is from three different playgrounds. Do not dig.', 'No running. No diving. No diving BECAUSE there is nothing to dive in.'],
    cust: 'Floatie Fiona', say: ['I have been treading carpet for an hour.', 'Is the tide coming in or is that a leak?', 'Somebody\'s kid is buried over there. He is fine. He asked.'], prop: ['A kiddie pool. The water is painted on. Somebody still drowned a sandwich in it.', 'There is a shark in the pool. It is a sticker. You step back anyway.'] },
  { id: 'yeehaw', clerk: 'Yeehaw Yolanda', hi: ['Well HOWDY. I am from Queens.', 'That hat adds ten years and one felony. It looks GOOD, though.', 'You break it, you ride it.'],
    cust: 'Buck Wild Bill', say: ['I have been thrown off that bull eleven times. It is not even turned on.', 'I do not own a horse. I own a parking ticket FOR a horse.', 'Partner.'], prop: ['A mechanical bull. OUT OF ORDER. It is staring at you.', 'You put in a quarter. It says "no". It does not have a speaker.'] },
  { id: 'wedding', clerk: 'Plus One Preston', hi: ['Bride or groom? Neither? PERFECT. Shrimp is on the left.', 'Nobody has ever been thrown out of a wedding in a tuxedo. I tested that.', 'Cry a little. People respect it.'],
    cust: 'Uncle Of The Bride', say: ['I am going to say a few words. I am going to say ALL the words.', 'WHERE is the DJ. I requested a song in 1998.', 'I love you, man. Who are you?'], prop: ['A six layer cake. The bottom four are cardboard. Somebody has already found that out.', 'The little groom is missing. The little bride looks relieved.'] },
  { id: 'pent', need: 8, clerk: 'Old Money Monty', hi: ['Ah. New money. I could hear it from the elevator.', 'Nothing up here has a price tag. If you have to ask, it is a lot. If you do not ask, it is more.', 'Do wipe your feet. On him. That is his job.'],
    cust: 'Heiress Harriet', say: ['I bought the elevator. I did not like the music.', 'What is a Tuesday?', 'I have never carried a thing in my life. What is this? Is this a bag? Am I holding it?'], prop: ['A solid gold toilet. The sign says it is for display. The sign is too late.', 'You flush it. Forty bread goes down. It was not even yours.'] }
];
const TOWER_AT = { zone: 'towers', x: 10, y: 4, w: 5 }; /* the tile at its bottom left corner, and how wide it is */
TOWER.forEach((f, i) => LOCATIONS.push({
  id: 'fit_' + f.id, fit: f.id, no: i, name: '', kind: '', ...(i ? { inside: 'fit_dock', exteriorDoorPos: { room: 'fit_dock', x: 5, y: 1 } } : { late: 1, exteriorDoorPos: { zone: TOWER_AT.zone, x: TOWER_AT.x + 2, y: TOWER_AT.y }, facade: [TOWER_AT.x, TOWER_AT.w] }), exitT: i ? 'LOBBY' : 'EXIT',
  interiorGrid: [
    '###########',
    '#####d#####',
    '#.oo...o..#',
    '#.........#',
    '#o.o...o.o#',
    '#.........#',
    '#....o....#',
    '#o.o...o.o#',
    '#.........#',
    '#####D#####'],
  spawnPos: [5, 8], exitPos: [5, 9], tune: 'store', hint: 'Touch the dummies. Use the mirror.', props: [['fitreg', 7, 2], ['fp_' + f.id, 4.7, 6]],
  npcs: [{ id: 'clerk_' + f.id, x: 8, y: 2, dir: 0, look: 'clerk_' + f.id, n: f.clerk, act: 'fitclerk', still: 1 }, { id: 'cust_' + f.id, x: 8, y: 5, dir: 2, look: 'cust_' + f.id, n: f.cust, act: 'fitcust' }],
  triggers: [{ x: 5, y: 1, act: 'lift', label: 'Elevator' }, { x: 2, y: 2, w: 2, act: 'mirror', label: 'Mirror' }, { x: 7, y: 2, act: 'fitclerk', label: 'Shop' }, { x: 5, y: 6, act: 'fitprop', label: 'Look' }],
  dummies: [[1, 4], [3, 4], [1, 7], [3, 7], [7, 4], [9, 4], [7, 7], [9, 7]], /* first four hang on the girl side, last four on the boy side */
  encounterTable: null
}));
