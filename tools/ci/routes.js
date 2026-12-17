/* The way through each chapter for the automatic playthrough (tools/ci/playthrough.mjs, `npm test`).
   Each route is the list of steps tools/storyrun.js takes once the chapter's intro is done, and it follows the gold
   star (the chapter's objective) from start to end, without the optional side deeds. The steps:
     ['go', x, y]             stand on that spot of the map (pixels), which sets off whatever waits there
     ['talk', npcId]          speak with someone
     ['move', npcId, x, y]    put someone else on a spot (Chapter 6's herd)
     ['tick', seconds]        let the world run for a while
   When a chapter's objectives change, the route changes with them: the text after each step is the objective it
   answers, so a failing step can be found in the chapter's story.js by that text. */

// where Chapter 6's glen is (GLEN in chapter6/story.js): six horses there end the herding game
const GLEN = [1250, 210];

export const ROUTES = {
  // Chapter 1, The Weeping Knight: the hunt, the three-year search (oasis, heights, port), and the cave
  1: [
    ['go', 660, 790], // hunt: speak with King Rostevan
    ['talk', 'rostevan'],
    ['go', 700, 900], // hunt: spar with Shermadin
    ['talk', 'shermadin'],
    ['go', 1580, 640], // hunt: join the king at the stream
    ['go', 1330, 775], // oasis: ask after the knight at the caravanserai
    ['talk', 'innkeeper'],
    ['go', 1750, 1390], // oasis: the dry well on the south road, find the Leopard
    ['go', 2480, 770], // oasis: ride on east, toward the mountains
    ['go', 1250, 880], // heights: ask in the herdsmen's village
    ['talk', 'elder'],
    ['go', 1880, 620], // heights: take the north path up toward the caves
    ['go', 2350, 330], // heights: the caves above the pass
    ['go', 2540, 1100], // heights: ride on east, down toward the sea
    ['go', 1240, 830], // port: ask in the market
    ['talk', 'fishwife'],
    ['go', 1370, 1020], // port: the harbour house, down by the quay
    ['talk', 'harbourmaster'],
    ['go', 1760, 690], // port: the furrier's stall, at the top of the market
    ['talk', 'furrier'],
    ['go', 2540, 650], // port: ride on east, into the wild country
    ['go', 1250, 600], // wild: search for the knight in the panther skin
    ['talk', 'trav'],
    ['go', 1880, 900], // wild: ride east, toward the cliffs
    ['go', 2400, 760], // wild: find the cave in the cliffs
    ['go', 2585, 625], // wild: speak with the woman at the cave
    ['talk', 'asmat'],
  ],
  // Chapter 2, Tariel's Tale: the garden, Khataeti, the bridegroom's tent and the coast
  2: [
    ['go', 1200, 400], // garden: report to King Parsadan
    ['talk', 'parsadan'],
    ['go', 1790, 950], // garden: ride to the princess's garden gate
    ['go', 720, 880], // khataeti: hear King Ramaz's envoys
    ['talk', 'env0'],
    ['go', 1760, 830], // khataeti: ride east to meet King Ramaz
    ['go', 2300, 725], // khataeti: ride on to meet Ramaz
    ['go', 1200, 400], // garden: go to the king's feast
    ['talk', 'parsadan'],
    ['go', 1200, 400], // garden: answer the king and queen's summons
    ['talk', 'parsadan'],
    ['go', 1400, 450], // garden: Asmat is waiting for you
    ['talk', 'asmat'],
    ['go', 1450, 392], // tents: reach the bridegroom's tent unseen
    ['go', 1180, 730], // coast: follow the coast road
    ['talk', 'pridon'],
    ['go', 1880, 480], // coast: ride with Pridon against his kinsmen
    ['go', 2230, 1070], // coast: ride to the headland with Pridon
  ],
  // Chapter 3, Two Oaths: the border, the city by day and by night
  3: [
    ['go', 430, 780], // border: ride west to your army at the border
    ['talk', 'sol0'],
    ['go', 40, 770], // border: take the west road home
    ['go', 470, 830], // city: King Rostevan has ridden out to meet you
    ['go', 1610, 1125], // city: ride to the vizier Sograt's house
    ['go', 2300, 905], // city: go home
    ['go', 1990, 405], // cityNight: pray at the mosque
    ['go', 1000, 830], // cityNight: slip out through the west gate unseen
    ['go', 2200, 640], // borderNight: ride east, back to the caves
  ],
  // Chapter 4, The Lion and the Panther: the reeds, and the road to Mulghazanzar
  4: [
    ['go', 1880, 1120], // reeds: search for any sign of Tariel (0/3)
    ['talk', 'clue0'],
    ['go', 860, 1230], // (1/3)
    ['talk', 'clue1'],
    ['go', 640, 560], // (2/3)
    ['talk', 'clue2'],
    ['go', 430, 250], // reeds: climb the hill and look out over the plain
    ['go', 1120, 330], // reeds: ride down to the black horse
    ['talk', 'tariel'],
    ['go', 1700, 760], // reeds: ride with Tariel toward the caves
    ['go', 2460, 420], // reeds: bring Tariel home to the caves
    ['go', 1120, 1060], // eastShore: a boat is coming in to the shore, ask the sailors the way
    ['talk', 'sailor'],
    ['go', 2560, 960], // eastShore: ride east along the shore to Mulghazanzar
    ['go', 1300, 760], // huntPlain: ride into Pridon's ring
    ['go', 1200, 300], // caravanShore: climb the hill and look along the shore
    ['go', 2120, 880], // caravanShore: ride down to the caravan
    ['talk', 'usam'],
  ],
  // Chapter 5, Gulansharo: the merchant's wares, Patman, and the night at the palace
  5: [
    ['go', 1450, 690], // gulansharo: go up into the city with Patman's slaves, to her house
    ['go', 710, 830], // gulansharo: lay out your wares at the caravanserai
    ['go', 1450, 690], // gulansharo: call on Patman
    ['go', 710, 830], // gulansharo: at nightfall, wait at the caravanserai until evening
    ['go', 2025, 770], // gulanNight: follow Patman's slave to the palace by the sea
    ['go', 2025, 1150], // gulanNight: reach the palace door unseen
    ['go', 1450, 700], // gulanNight: go back, unseen, to Patman's house
    ['go', 1450, 690], // gulanMorning: Patman has invited you to eat
    ['go', 710, 830], // gulanMorning: go back to the caravanserai, and at evening send for Patman
    ['go', 520, 1320], // gulanMorning: go down to the shore, where Pridon's slaves wait with the ship
  ],
  // Chapter 6, Kajeti: the reeds in summer, Pridon's herd, and the storming of Kajeti
  6: [
    ['go', 900, 640], // reedsSummer: ride east toward the caves
    ['go', 1700, 760], // reedsSummer: ride east toward the caves
    ['go', 1960, 1110], // reedsSummer: ride along the edge of the reeds and call his name
    ['go', 2150, 960], // reedsSummer: find water in the reeds, quickly
    ['talk', 'blood'],
    ['go', 1960, 1110], // reedsSummer: back to Tariel
    ['talk', 'tariel'],
    ['go', 2460, 460], // reedsSummer: ride home with Tariel to the caves
    ['go', 1000, 780], // pastures: ride on toward Pridon's city
    ['move', 'horse0', ...GLEN], // pastures: drive the herd north into the glen (6 of 8)
    ['move', 'horse1', ...GLEN],
    ['move', 'horse2', ...GLEN],
    ['move', 'horse3', ...GLEN],
    ['move', 'horse4', ...GLEN],
    ['move', 'horse5', ...GLEN],
    ['tick', 1],
    ['go', 1440, 420], // kajetiNight: scout the walls unseen (0/3)
    ['talk', 'sc0'],
    ['go', 1435, 800], // (1/3)
    ['talk', 'sc1'],
    ['go', 1440, 1180], // (2/3)
    ['talk', 'sc2'],
    ['go', 810, 800], // kajetiNight: go back to the others in the trees
    ['go', 1100, 800], // kajetiDawn: ride for the west gate at a walk, like travellers
    ['go', 1450, 800], // kajetiDawn: gallop for the gate!
  ],
  // Chapter 7, the Epilogue, Three Weddings: Pridon's city, Arabia, India, and home to Tinatin
  7: [
    ['go', 420, 760], // coast: ride east along the coast
    ['talk', 'pridon'],
    ['go', 2150, 760], // coast: race to Pridon's banners!
    ['go', 2330, 760], // coast: ride on to the gate of Pridon's city
    ['go', 1680, 760], // arabia: ride west, toward Rostevan's city
    ['go', 820, 760], // arabiaMeadow: walk across the meadow to King Rostevan
    ['go', 2240, 760], // india: ride with the host to Tariel's capital
    ['go', 1300, 460], // india: ride north to the fort in the hills
    ['go', 300, 760], // arabiaHome: ride home to Tinatin
  ],
};
