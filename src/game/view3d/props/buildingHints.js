/* What some buildings of the maps are in the story, which their size and colours alone do not tell. Keyed by the
   building's corner 'x,y' in map pixels; a city by day and by night has the same buildings, so one entry serves both.
     kind    which builder in buildings.js makes it (a building with no entry is a town house, or a palace if it is
             great and domed)
     door    the side of its main door, where the chapter's door point is; otherwise it faces the nearest road
     archTo  metres to the tower on its south side, when a gate arch joins the two
     level   for the terraced palace: 1 the low terrace, 2 the hall on it */
export const BUILDING_HINTS = {
  // 1/oasis: the caravanserai by the pool, where the caravans water
  '1050,520': { kind: 'caravanserai', door: 'south' },
  // 1/heights: the herdsmen's stone houses
  '1120,700': { kind: 'stone' },
  '1360,1040': { kind: 'stone' },
  '1500,620': { kind: 'stone' },

  // 2/garden: King Parsadan's palace in India, over the garden
  '900,60': { kind: 'palace', door: 'south' },

  // 3/city: the royal city of Arabia: Rostevan's palace, the mosque, the vizier's house and Avtandil's own house
  '1050,120': { kind: 'palace', door: 'south' },
  '1850,160': { kind: 'mosque', door: 'south' },
  '1450,1150': { kind: 'house', door: 'north' },
  '2150,930': { kind: 'house', door: 'north' },

  // 5/gulansharo: the king's palace, the caravanserai where Avtandil lodges, Patman's house and the merchants' houses
  '700,70': { kind: 'palace', door: 'south' },
  '560,600': { kind: 'caravanserai', door: 'south' },
  '1250,400': { kind: 'merchant', door: 'south' },
  '1750,540': { kind: 'merchant' },
  '2050,500': { kind: 'merchant' },
  '900,470': { kind: 'merchant' },
  '150,700': { kind: 'merchant' },
  // the Chachnagir's palace by the sea, terrace over terrace
  '1800,1170': { kind: 'terrace', level: 1, door: 'north' },
  '1900,1210': { kind: 'terrace', level: 2, door: 'north' },

  // 6/kajetiNight and kajetiDawn: the town inside the Kajeti walls, and the castle on its rock
  '1600,320': { kind: 'fortHouse' },
  '1600,1100': { kind: 'fortHouse' },
  '2250,340': { kind: 'fortHouse' },
  '2250,1080': { kind: 'fortHouse' },
  '1930,700': { kind: 'keep', door: 'south' },

  // 6/pastures and 7/coast: the towers either side of the gate of Pridon's city
  '2460,560': { kind: 'gateTower', door: 'south', archTo: 14 },
  '2460,860': { kind: 'gateTower', door: 'north' },

  // 7/arabia: the towers either side of the city gate of Arabia
  '10,260': { kind: 'gateTower', door: 'south' },
  '10,940': { kind: 'gateTower', door: 'north' },

  // 7/india: the palace, and the dark fort in the pass between the cliffs
  '2330,520': { kind: 'palace', door: 'west' },
  '1210,230': { kind: 'keep', door: 'south' },
};
