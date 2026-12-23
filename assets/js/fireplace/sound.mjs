// Hearth fire audio + spatialized vintage tabletop radio with 1950s Elvis
// crooner ballads, blazing fire-zone rockabilly, window-zone chamber classical,
// and cozy corner music-box lullabies — all responsive to radio L/R position,
// room zone, and the active holiday on the wall calendar.

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const STATION_LABELS = {
  elvis: {
    dec: "1957 Elvis Christmas",
    oct: "1950s Haunted Crooner",
    feb: "Weight of Love · Don't Speak",
    jul: "1950s Memphis Summer Shuffle",
  },
  fire: {
    dec: "Hot Fire Rockabilly",
    oct: "Blazing Devil Boogie",
    feb: "Burning Love Rockabilly",
    jul: "Fireworks Rockabilly Boogie",
  },
  classical: {
    dec: "Winter Chamber Classical",
    oct: "Autumn Nocturne Strings",
    feb: "Moonlit Harp Nocturne",
    jul: "Summer Night Serenade",
  },
  lullaby: {
    dec: "Tree-Side Holiday Music Box",
    oct: "Pumpkin Lantern Lullaby",
    feb: "Rosewood Music Box",
    jul: "Firefly Acoustic Lullaby",
  },
};

// --- 1. ELVIS 1950s HOLIDAY BALLAD SUITE (center / hearth zone) ---
const ELVIS_CHRISTMAS = [
  {
    style: "elvis",
    stepSec: 0.21,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [40, 0],
          [44, 6],
          [47, 9],
        ],
        guitar: [52, 56, 59, 64],
        choir: [59, 64, 68],
        lead: [[59, 9, 3, -0.5]],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [49, 9],
        ],
        guitar: [52, 56, 59, 64],
        choir: [59, 64, 68],
        lead: [
          [64, 0, 5, -0.5],
          [63, 5, 1, 0],
          [64, 6, 3, -0.3],
          [61, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [47, 3],
          [44, 6],
          [42, 9],
        ],
        guitar: [52, 56, 61, 64],
        choir: [59, 64, 68],
        lead: [
          [59, 0, 6, -0.3],
          [56, 6, 3, -0.4],
          [59, 9, 3, 0],
        ],
      },
      {
        bass: [
          [47, 0],
          [42, 3],
          [45, 6],
          [47, 9],
        ],
        guitar: [51, 57, 59, 63],
        choir: [57, 59, 63],
        lead: [
          [63, 0, 4, -1],
          [64, 4, 2, 0],
          [63, 6, 3, 0],
          [61, 9, 3, 0],
        ],
      },
      {
        bass: [
          [47, 0],
          [46, 3],
          [45, 6],
          [42, 9],
        ],
        guitar: [51, 57, 59, 63],
        choir: [57, 59, 63],
        lead: [
          [59, 0, 7, -0.3],
          [59, 9, 3, -0.5],
        ],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [50, 9],
        ],
        guitar: [52, 56, 62, 64],
        choir: [56, 62, 64],
        lead: [
          [64, 0, 4, -0.5],
          [67, 4, 2, -0.5],
          [68, 6, 4, -1],
          [64, 10, 2, 0],
        ],
      },
      {
        bass: [
          [45, 0],
          [49, 3],
          [52, 6],
          [49, 9],
        ],
        guitar: [52, 57, 61, 64],
        choir: [57, 61, 64],
        lead: [
          [69, 0, 5, -0.5],
          [68, 5, 1, 0],
          [66, 6, 3, 0],
          [64, 9, 3, 0],
        ],
      },
      {
        bass: [
          [42, 0],
          [46, 3],
          [49, 6],
          [46, 9],
        ],
        guitar: [54, 58, 61, 64],
        choir: [58, 61, 64],
        lead: [
          [66, 0, 5, -0.5],
          [64, 5, 1, 0],
          [63, 6, 3, 0],
          [61, 9, 3, 0],
        ],
      },
      {
        bass: [
          [47, 0],
          [42, 3],
          [45, 6],
          [47, 9],
        ],
        guitar: [51, 57, 59, 63],
        choir: [57, 59, 63],
        lead: [
          [59, 0, 6, -0.3],
          [61, 6, 3, -0.5],
          [63, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [49, 9],
        ],
        guitar: [52, 56, 59, 64],
        choir: [59, 64, 68],
        lead: [
          [64, 0, 5, -0.5],
          [61, 5, 1, 0],
          [59, 6, 3, 0],
          [56, 9, 3, -0.4],
        ],
      },
      {
        bass: [
          [45, 0],
          [49, 3],
          [45, 6],
          [48, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [64, 0, 4, -0.3],
          [66, 4, 2, 0],
          [64, 6, 3, 0],
          [60, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [45, 9],
        ],
        guitar: [52, 56, 59, 63],
        choir: [56, 59, 63],
        lead: [
          [59, 0, 4, -0.3],
          [61, 4, 2, 0],
          [59, 6, 3, 0],
          [57, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [47, 6],
          [40, 9],
        ],
        guitar: [52, 56, 59, 61],
        choir: [56, 59, 64],
        lead: [[56, 0, 9, -0.5]],
      },
    ],
  },
  // Silent Night (1957 Elvis slow 12/8 crooner arrangement in C major)
  {
    style: "elvis",
    stepSec: 0.22,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [48, 0],
          [43, 6],
        ],
        guitar: [48, 52, 55, 60],
        choir: [55, 60, 64],
        lead: [
          [60, 0, 3, -0.4],
          [62, 3, 1, 0],
          [60, 4, 2, 0],
          [57, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
        ],
        guitar: [48, 52, 55, 60],
        choir: [55, 60, 64],
        lead: [
          [60, 0, 3, -0.4],
          [62, 3, 1, 0],
          [60, 4, 2, 0],
          [57, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [43, 0],
          [47, 6],
          [50, 9],
        ],
        guitar: [47, 50, 53, 55],
        choir: [53, 55, 59],
        lead: [
          [67, 0, 4, -0.5],
          [67, 4, 2, 0],
          [64, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
          [48, 9],
        ],
        guitar: [48, 52, 55, 60],
        choir: [55, 60, 64],
        lead: [
          [65, 0, 4, -0.3],
          [65, 4, 2, 0],
          [60, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [41, 0],
          [45, 6],
        ],
        guitar: [48, 53, 57, 60],
        choir: [53, 57, 60],
        lead: [
          [62, 0, 4, -0.4],
          [62, 4, 2, 0],
          [65, 6, 3, -0.3],
          [64, 9, 1, 0],
          [62, 10, 2, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
        ],
        guitar: [48, 52, 55, 60],
        choir: [55, 60, 64],
        lead: [
          [60, 0, 3, -0.3],
          [62, 3, 1, 0],
          [60, 4, 2, 0],
          [57, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [43, 0],
          [47, 6],
        ],
        guitar: [47, 50, 53, 55],
        choir: [53, 55, 59],
        lead: [
          [67, 0, 4, -0.5],
          [67, 4, 2, 0],
          [70, 6, 3, -0.5],
          [67, 9, 1, 0],
          [64, 10, 2, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [45, 6],
          [43, 9],
        ],
        guitar: [48, 52, 55, 60],
        choir: [55, 60, 64],
        lead: [
          [65, 0, 6, -0.3],
          [69, 6, 6, -0.4],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
        ],
        guitar: [48, 52, 55, 60],
        choir: [52, 55, 60],
        lead: [
          [65, 0, 3, 0],
          [60, 3, 1, 0],
          [57, 4, 2, 0],
          [60, 6, 3, -0.3],
          [58, 9, 1, 0],
          [55, 10, 2, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
          [48, 9],
        ],
        guitar: [48, 52, 55, 57],
        choir: [52, 55, 60],
        lead: [[53, 0, 10, -0.4]],
      },
    ],
  },
];

const ELVIS_HALLOWEEN = [
  {
    style: "elvis",
    stepSec: 0.2,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [45, 0],
          [48, 3],
          [52, 6],
          [51, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [64, 0, 5, -0.6],
          [63, 5, 1, 0],
          [64, 6, 3, -0.4],
          [60, 9, 3, 0],
        ],
      },
      {
        bass: [
          [45, 0],
          [48, 3],
          [47, 6],
          [45, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [57, 0, 6, -0.4],
          [60, 6, 3, -0.5],
          [64, 9, 3, 0],
        ],
      },
      {
        bass: [
          [50, 0],
          [53, 3],
          [57, 6],
          [53, 9],
        ],
        guitar: [53, 57, 62, 65],
        choir: [57, 62, 65],
        lead: [
          [65, 0, 5, -0.5],
          [64, 5, 1, 0],
          [62, 6, 3, 0],
          [60, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [44, 9],
        ],
        guitar: [52, 56, 59, 62],
        choir: [56, 59, 64],
        lead: [
          [64, 0, 4, -0.8],
          [62, 4, 2, 0],
          [59, 6, 6, -0.4],
        ],
      },
      {
        bass: [
          [41, 0],
          [45, 3],
          [48, 6],
          [47, 9],
        ],
        guitar: [53, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [69, 0, 5, -0.5],
          [68, 5, 1, 0],
          [64, 6, 3, 0],
          [60, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [44, 3],
          [47, 6],
          [44, 9],
        ],
        guitar: [52, 56, 59, 62],
        choir: [56, 59, 62],
        lead: [
          [62, 0, 4, -0.5],
          [60, 4, 2, 0],
          [59, 6, 3, 0],
          [56, 9, 3, -0.4],
        ],
      },
      {
        bass: [
          [45, 0],
          [48, 3],
          [45, 6],
          [40, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [[57, 0, 9, -0.5]],
      },
    ],
  },
];

const ELVIS_VALENTINE = [
  // 1. "Weight of Love" — slow brooding 12/8 E-minor blues-rock ballad (Em -> G -> Am -> C -> B7)
  {
    title: "Weight of Love",
    style: "elvis",
    stepSec: 0.235,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [40, 0],
          [47, 6],
          [43, 9],
        ],
        guitar: [52, 55, 59, 64],
        choir: [55, 59, 64],
        lead: [
          [64, 0, 5, -0.5],
          [67, 5, 1, 0],
          [69, 6, 3, -0.4],
          [71, 9, 3, -0.5],
        ],
      },
      {
        bass: [
          [43, 0],
          [47, 3],
          [50, 6],
          [47, 9],
        ],
        guitar: [55, 59, 62, 67],
        choir: [59, 62, 67],
        lead: [
          [71, 0, 6, -0.3],
          [69, 6, 3, 0],
          [67, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [45, 0],
          [48, 3],
          [52, 6],
          [48, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [69, 0, 4, -0.6],
          [72, 4, 2, -0.3],
          [71, 6, 3, 0],
          [69, 9, 3, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 3],
          [48, 6],
          [47, 9],
        ],
        guitar: [52, 55, 60, 64],
        choir: [55, 60, 64],
        lead: [
          [67, 0, 6, -0.4],
          [64, 6, 3, -0.3],
          [62, 9, 3, 0],
        ],
      },
      {
        bass: [
          [40, 0],
          [43, 3],
          [47, 6],
          [43, 9],
        ],
        guitar: [52, 55, 59, 64],
        choir: [55, 59, 64],
        lead: [
          [76, 0, 5, -0.7],
          [74, 5, 1, 0],
          [71, 6, 3, -0.3],
          [69, 9, 3, 0],
        ],
      },
      {
        bass: [
          [43, 0],
          [47, 3],
          [50, 6],
          [47, 9],
        ],
        guitar: [55, 59, 62, 67],
        choir: [59, 62, 67],
        lead: [
          [71, 0, 4, -0.4],
          [69, 4, 2, 0],
          [67, 6, 3, -0.3],
          [66, 9, 3, 0],
        ],
      },
      {
        bass: [
          [45, 0],
          [48, 3],
          [52, 6],
          [45, 9],
        ],
        guitar: [52, 57, 60, 64],
        choir: [57, 60, 64],
        lead: [
          [67, 0, 3, -0.5],
          [69, 3, 3, -0.5],
          [67, 6, 3, 0],
          [64, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [47, 0],
          [42, 3],
          [45, 6],
          [47, 9],
        ],
        guitar: [51, 57, 59, 63],
        choir: [57, 59, 63],
        lead: [
          [66, 0, 4, -0.4],
          [67, 4, 2, 0],
          [66, 6, 3, 0],
          [63, 9, 3, -0.4],
        ],
      },
    ],
  },
  // 2. "Don't Speak" — heartfelt C-minor heartbreak ballad (Cm -> Gm -> Fm -> Bb/G7 -> Cm -> Ab -> G7)
  {
    title: "Don't Speak",
    style: "elvis",
    stepSec: 0.215,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [48, 0],
          [43, 6],
          [48, 9],
        ],
        guitar: [48, 55, 60, 63],
        choir: [55, 60, 63],
        lead: [
          [67, 0, 4, -0.4],
          [63, 4, 2, 0],
          [62, 6, 3, -0.3],
          [60, 9, 3, 0],
        ],
      },
      {
        bass: [
          [43, 0],
          [46, 3],
          [50, 6],
          [46, 9],
        ],
        guitar: [50, 55, 58, 62],
        choir: [55, 58, 62],
        lead: [
          [62, 0, 3, -0.3],
          [65, 3, 3, -0.4],
          [67, 6, 3, -0.3],
          [65, 9, 3, 0],
        ],
      },
      {
        bass: [
          [41, 0],
          [44, 3],
          [48, 6],
          [44, 9],
        ],
        guitar: [48, 53, 56, 60],
        choir: [53, 56, 60],
        lead: [
          [65, 0, 4, -0.4],
          [63, 4, 2, 0],
          [62, 6, 3, 0],
          [60, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [46, 0],
          [46, 3],
          [43, 6],
          [43, 9],
        ],
        guitar: [50, 53, 58, 62],
        choir: [53, 59, 62],
        lead: [
          [62, 0, 4, -0.3],
          [60, 4, 2, 0],
          [59, 6, 4, -0.4],
          [55, 10, 2, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 3],
          [48, 6],
          [46, 9],
        ],
        guitar: [48, 55, 60, 63],
        choir: [55, 60, 63],
        lead: [
          [67, 0, 3, -0.4],
          [67, 3, 3, -0.2],
          [65, 6, 3, 0],
          [63, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [44, 0],
          [48, 3],
          [51, 6],
          [48, 9],
        ],
        guitar: [48, 51, 56, 60],
        choir: [51, 56, 60],
        lead: [
          [63, 0, 3, -0.3],
          [65, 3, 3, -0.3],
          [67, 6, 3, -0.4],
          [68, 9, 3, -0.3],
        ],
      },
      {
        bass: [
          [41, 0],
          [44, 3],
          [43, 6],
          [47, 9],
        ],
        guitar: [50, 53, 55, 59],
        choir: [53, 55, 59],
        lead: [
          [67, 0, 4, -0.4],
          [65, 4, 2, 0],
          [62, 6, 3, 0],
          [59, 9, 3, -0.4],
        ],
      },
      {
        bass: [
          [48, 0],
          [43, 6],
          [48, 9],
        ],
        guitar: [48, 55, 60, 63],
        choir: [55, 60, 63],
        lead: [[60, 0, 9, -0.3]],
      },
    ],
  },
];

const ELVIS_SUMMER = [
  {
    style: "elvis",
    stepSec: 0.19,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      {
        bass: [
          [43, 0],
          [47, 3],
          [50, 6],
          [52, 9],
        ],
        guitar: [55, 59, 62, 67],
        choir: [59, 62, 67],
        lead: [
          [67, 0, 4, -0.5],
          [64, 4, 2, 0],
          [62, 6, 3, -0.3],
          [59, 9, 3, 0],
        ],
      },
      {
        bass: [
          [48, 0],
          [52, 3],
          [55, 6],
          [52, 9],
        ],
        guitar: [55, 60, 64, 67],
        choir: [60, 64, 67],
        lead: [
          [64, 0, 5, -0.4],
          [62, 5, 1, 0],
          [60, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [43, 0],
          [47, 3],
          [50, 6],
          [47, 9],
        ],
        guitar: [55, 59, 62, 67],
        choir: [59, 62, 67],
        lead: [
          [62, 0, 4, -0.4],
          [64, 4, 2, 0],
          [67, 6, 6, -0.4],
        ],
      },
      {
        bass: [
          [50, 0],
          [45, 3],
          [48, 6],
          [50, 9],
        ],
        guitar: [54, 57, 60, 66],
        choir: [57, 60, 66],
        lead: [
          [66, 0, 5, -0.5],
          [64, 5, 1, 0],
          [62, 6, 6, -0.3],
        ],
      },
      {
        bass: [
          [43, 0],
          [50, 6],
          [43, 9],
        ],
        guitar: [55, 59, 62, 64],
        choir: [59, 62, 67],
        lead: [[67, 0, 9, -0.5]],
      },
    ],
  },
];

// --- 2. HOT FIRE ROCKABILLY BOOGIE (inside the firebox — holiday-specific!) ---
const FIRE_BY_HOLIDAY = {
  dec: [
    {
      title: "Hot Fire Rockabilly",
      style: "fire",
      stepSec: 0.135,
      stepsPerBar: 12,
      brush: [0, 2, 3, 5, 6, 8, 9, 11],
      backbeat: [3, 9],
      bars: [
        // Driving 12-bar E rockabilly boogie ("Great Balls of Fire" winter hearth energy)
        {
          bass: [
            [40, 0],
            [44, 3],
            [47, 6],
            [49, 9],
          ],
          guitar: [52, 56, 59, 64],
          lead: [
            [64, 0, 2, -1],
            [67, 2, 1, 0],
            [68, 3, 3, -0.5],
            [64, 6, 2, 0],
            [67, 8, 1, 0],
            [68, 9, 3, -0.5],
          ],
        },
        {
          bass: [
            [40, 0],
            [44, 3],
            [47, 6],
            [50, 9],
          ],
          guitar: [52, 56, 62, 64],
          lead: [
            [71, 0, 3, -0.5],
            [68, 3, 3, 0],
            [67, 6, 2, -0.5],
            [64, 8, 4, 0],
          ],
        },
        {
          bass: [
            [45, 0],
            [49, 3],
            [52, 6],
            [54, 9],
          ],
          guitar: [52, 57, 61, 64],
          lead: [
            [69, 0, 2, -1],
            [72, 2, 1, 0],
            [73, 3, 3, -0.5],
            [69, 6, 3, 0],
            [64, 9, 3, 0],
          ],
        },
        {
          bass: [
            [45, 0],
            [49, 3],
            [52, 6],
            [49, 9],
          ],
          guitar: [52, 57, 61, 64],
          lead: [
            [72, 0, 3, -0.5],
            [69, 3, 3, 0],
            [67, 6, 2, 0],
            [64, 8, 4, 0],
          ],
        },
        {
          bass: [
            [40, 0],
            [44, 3],
            [47, 6],
            [49, 9],
          ],
          guitar: [52, 56, 59, 64],
          lead: [
            [68, 0, 3, -1],
            [64, 3, 3, 0],
            [62, 6, 2, 0],
            [64, 8, 4, -0.5],
          ],
        },
        {
          bass: [
            [47, 0],
            [51, 3],
            [54, 6],
            [51, 9],
          ],
          guitar: [51, 57, 59, 63],
          lead: [
            [71, 0, 3, -0.5],
            [70, 3, 3, 0],
            [69, 6, 3, 0],
            [67, 9, 3, -0.5],
          ],
        },
        {
          bass: [
            [45, 0],
            [49, 3],
            [52, 6],
            [49, 9],
          ],
          guitar: [52, 57, 61, 64],
          lead: [
            [69, 0, 3, -0.5],
            [67, 3, 2, 0],
            [64, 5, 4, 0],
            [62, 9, 3, 0],
          ],
        },
        {
          bass: [
            [40, 0],
            [47, 3],
            [45, 6],
            [47, 9],
          ],
          guitar: [52, 56, 59, 63],
          lead: [
            [64, 0, 4, -0.5],
            [67, 4, 2, 0],
            [68, 6, 2, -0.5],
            [71, 8, 4, 0],
          ],
        },
      ],
    },
  ],
  oct: [
    // Blazing Devil Boogie — spooky A-minor rockabilly with chromatic tritone licks (Am -> Dm -> E7 -> Am)
    {
      title: "Blazing Devil Boogie",
      style: "fire",
      stepSec: 0.132,
      stepsPerBar: 12,
      brush: [0, 2, 3, 5, 6, 8, 9, 11],
      backbeat: [3, 9],
      bars: [
        {
          bass: [
            [45, 0],
            [48, 3],
            [51, 6],
            [52, 9],
          ],
          guitar: [52, 57, 60, 64],
          lead: [
            [69, 0, 2, -0.5],
            [72, 2, 1, 0],
            [75, 3, 3, -0.8],
            [76, 6, 3, 0],
            [72, 9, 3, -0.4],
          ],
        },
        {
          bass: [
            [50, 0],
            [53, 3],
            [56, 6],
            [57, 9],
          ],
          guitar: [50, 57, 60, 65],
          lead: [
            [74, 0, 3, -0.5],
            [72, 3, 3, 0],
            [71, 6, 3, -0.4],
            [69, 9, 3, 0],
          ],
        },
        {
          bass: [
            [40, 0],
            [44, 3],
            [47, 6],
            [50, 9],
          ],
          guitar: [52, 56, 59, 62],
          lead: [
            [68, 0, 3, -0.6],
            [71, 3, 3, -0.4],
            [74, 6, 3, -0.5],
            [71, 9, 3, 0],
          ],
        },
        {
          bass: [
            [45, 0],
            [52, 3],
            [51, 6],
            [52, 9],
          ],
          guitar: [52, 57, 60, 64],
          lead: [
            [69, 0, 4, -0.5],
            [72, 4, 2, 0],
            [71, 6, 2, 0],
            [69, 8, 4, -0.4],
          ],
        },
      ],
    },
  ],
  feb: [
    // Burning Love Rockabilly — passionate F-major Elvis stomp (F -> Bb -> C7 -> F)
    {
      title: "Burning Love Rockabilly",
      style: "fire",
      stepSec: 0.138,
      stepsPerBar: 12,
      brush: [0, 2, 3, 5, 6, 8, 9, 11],
      backbeat: [3, 9],
      bars: [
        {
          bass: [
            [41, 0],
            [45, 3],
            [48, 6],
            [50, 9],
          ],
          guitar: [53, 57, 60, 65],
          lead: [
            [65, 0, 2, -0.8],
            [68, 2, 1, 0],
            [69, 3, 3, -0.5],
            [72, 6, 3, -0.4],
            [69, 9, 3, 0],
          ],
        },
        {
          bass: [
            [46, 0],
            [50, 3],
            [53, 6],
            [50, 9],
          ],
          guitar: [53, 58, 62, 65],
          lead: [
            [74, 0, 3, -0.5],
            [72, 3, 3, 0],
            [70, 6, 3, -0.4],
            [69, 9, 3, 0],
          ],
        },
        {
          bass: [
            [48, 0],
            [52, 3],
            [55, 6],
            [52, 9],
          ],
          guitar: [52, 55, 58, 64],
          lead: [
            [72, 0, 3, -0.6],
            [70, 3, 3, 0],
            [69, 6, 3, -0.4],
            [67, 9, 3, 0],
          ],
        },
        {
          bass: [
            [41, 0],
            [48, 3],
            [46, 6],
            [48, 9],
          ],
          guitar: [53, 57, 60, 65],
          lead: [
            [65, 0, 4, -0.5],
            [69, 4, 2, 0],
            [72, 6, 2, -0.4],
            [65, 8, 4, 0],
          ],
        },
      ],
    },
  ],
  jul: [
    // Fireworks Rockabilly Boogie — sparkling A-major summer rockabilly (A -> D -> E7 -> A)
    {
      title: "Fireworks Rockabilly Boogie",
      style: "fire",
      stepSec: 0.13,
      stepsPerBar: 12,
      brush: [0, 2, 3, 5, 6, 8, 9, 11],
      backbeat: [3, 9],
      bars: [
        {
          bass: [
            [45, 0],
            [49, 3],
            [52, 6],
            [54, 9],
          ],
          guitar: [52, 57, 61, 64],
          lead: [
            [69, 0, 2, -0.8],
            [72, 2, 1, 0],
            [73, 3, 3, -0.5],
            [76, 6, 3, -0.3],
            [73, 9, 3, 0],
          ],
        },
        {
          bass: [
            [50, 0],
            [54, 3],
            [57, 6],
            [54, 9],
          ],
          guitar: [50, 54, 57, 62],
          lead: [
            [74, 0, 3, -0.5],
            [73, 3, 3, 0],
            [71, 6, 3, 0],
            [69, 9, 3, -0.3],
          ],
        },
        {
          bass: [
            [40, 0],
            [44, 3],
            [47, 6],
            [50, 9],
          ],
          guitar: [52, 56, 59, 64],
          lead: [
            [76, 0, 3, -0.6],
            [74, 3, 3, 0],
            [71, 6, 3, -0.4],
            [68, 9, 3, 0],
          ],
        },
        {
          bass: [
            [45, 0],
            [52, 3],
            [50, 6],
            [52, 9],
          ],
          guitar: [52, 57, 61, 64],
          lead: [
            [69, 0, 4, -0.5],
            [73, 4, 2, 0],
            [76, 6, 2, -0.4],
            [81, 8, 4, 0],
          ],
        },
      ],
    },
  ],
};

// --- 3. WINDOW-SIDE CHAMBER CLASSICAL (near the winter/seasonal window!) ---
const CLASSICAL_BY_HOLIDAY = {
  dec: [
    // Crystalline winter chamber baroque waltz (D minor -> A7 -> Dm -> C -> F -> A7 -> Dm)
    {
      style: "classical",
      stepSec: 0.24,
      stepsPerBar: 9,
      bars: [
        {
          bass: [[50, 0]],
          guitar: [57, 62, 65, 69],
          choir: [57, 62, 65],
          lead: [
            [69, 0, 3, 0],
            [72, 3, 3, 0],
            [70, 6, 3, 0],
          ],
        },
        {
          bass: [[45, 0]],
          guitar: [57, 61, 64, 69],
          choir: [57, 61, 64],
          lead: [
            [69, 0, 4, 0],
            [67, 4, 2, 0],
            [64, 6, 3, 0],
          ],
        },
        {
          bass: [[46, 0]],
          guitar: [58, 62, 65, 70],
          choir: [58, 62, 65],
          lead: [
            [65, 0, 3, 0],
            [67, 3, 3, 0],
            [69, 6, 3, 0],
          ],
        },
        {
          bass: [[45, 0]],
          guitar: [55, 61, 64, 67],
          choir: [55, 61, 64],
          lead: [
            [67, 0, 3, 0],
            [65, 3, 2, 0],
            [64, 5, 4, 0],
          ],
        },
        {
          bass: [[50, 0]],
          guitar: [57, 62, 65, 69],
          choir: [57, 62, 65],
          lead: [
            [74, 0, 3, 0],
            [72, 3, 3, 0],
            [70, 6, 3, 0],
          ],
        },
        {
          bass: [[48, 0]],
          guitar: [55, 60, 64, 67],
          choir: [55, 60, 64],
          lead: [
            [69, 0, 3, 0],
            [67, 3, 3, 0],
            [65, 6, 3, 0],
          ],
        },
        {
          bass: [[45, 0]],
          guitar: [57, 61, 64, 67],
          choir: [57, 61, 64],
          lead: [
            [64, 0, 4, 0],
            [65, 4, 2, 0],
            [61, 6, 3, 0],
          ],
        },
        { bass: [[50, 0]], guitar: [57, 62, 65, 69], choir: [57, 62, 65], lead: [[62, 0, 8, 0]] },
      ],
    },
  ],
  oct: [
    // Gothic autumnal strings & cello minor waltz (A minor)
    {
      style: "classical",
      stepSec: 0.25,
      stepsPerBar: 9,
      bars: [
        {
          bass: [[45, 0]],
          guitar: [52, 57, 60, 64],
          choir: [57, 60, 64],
          lead: [
            [64, 0, 3, 0],
            [69, 3, 3, 0],
            [68, 6, 3, 0],
          ],
        },
        {
          bass: [[40, 0]],
          guitar: [52, 56, 59, 64],
          choir: [56, 59, 64],
          lead: [
            [64, 0, 6, 0],
            [59, 6, 3, 0],
          ],
        },
        {
          bass: [[41, 0]],
          guitar: [53, 57, 60, 65],
          choir: [57, 60, 65],
          lead: [
            [65, 0, 3, 0],
            [64, 3, 3, 0],
            [60, 6, 3, 0],
          ],
        },
        {
          bass: [[40, 0]],
          guitar: [52, 56, 59, 62],
          choir: [56, 59, 62],
          lead: [
            [59, 0, 6, 0],
            [56, 6, 3, 0],
          ],
        },
        { bass: [[45, 0]], guitar: [52, 57, 60, 64], choir: [57, 60, 64], lead: [[57, 0, 8, 0]] },
      ],
    },
  ],
  feb: [
    // Moonlit Romantic Harp & Strings Nocturne (F major)
    {
      style: "classical",
      stepSec: 0.26,
      stepsPerBar: 9,
      bars: [
        {
          bass: [[41, 0]],
          guitar: [53, 57, 60, 65],
          choir: [57, 60, 65],
          lead: [
            [69, 0, 4, 0],
            [67, 4, 2, 0],
            [65, 6, 3, 0],
          ],
        },
        {
          bass: [[45, 0]],
          guitar: [52, 57, 60, 64],
          choir: [57, 60, 64],
          lead: [
            [64, 0, 6, 0],
            [62, 6, 3, 0],
          ],
        },
        {
          bass: [[46, 0]],
          guitar: [53, 58, 62, 65],
          choir: [58, 62, 65],
          lead: [
            [62, 0, 3, 0],
            [65, 3, 3, 0],
            [67, 6, 3, 0],
          ],
        },
        {
          bass: [[48, 0]],
          guitar: [55, 60, 64, 67],
          choir: [55, 60, 64],
          lead: [
            [64, 0, 6, 0],
            [60, 6, 3, 0],
          ],
        },
        { bass: [[41, 0]], guitar: [53, 57, 60, 65], choir: [57, 60, 65], lead: [[65, 0, 8, 0]] },
      ],
    },
  ],
  jul: [
    // Summer Night Pastoral Serenade (G major)
    {
      style: "classical",
      stepSec: 0.24,
      stepsPerBar: 9,
      bars: [
        {
          bass: [[43, 0]],
          guitar: [55, 59, 62, 67],
          choir: [59, 62, 67],
          lead: [
            [71, 0, 3, 0],
            [69, 3, 3, 0],
            [67, 6, 3, 0],
          ],
        },
        {
          bass: [[48, 0]],
          guitar: [55, 60, 64, 67],
          choir: [60, 64, 67],
          lead: [
            [64, 0, 6, 0],
            [67, 6, 3, 0],
          ],
        },
        {
          bass: [[50, 0]],
          guitar: [57, 62, 66, 69],
          choir: [57, 62, 66],
          lead: [
            [69, 0, 4, 0],
            [67, 4, 2, 0],
            [66, 6, 3, 0],
          ],
        },
        { bass: [[43, 0]], guitar: [55, 59, 62, 67], choir: [59, 62, 67], lead: [[67, 0, 8, 0]] },
      ],
    },
  ],
};

// --- 4. LEFT CORNER BY THE TREE / DECOR (cozy music-box & harp carol) ---
const LULLABY_BY_HOLIDAY = {
  dec: [
    // Greensleeves / What Child Is This on warm celesta music-box
    {
      style: "lullaby",
      stepSec: 0.24,
      stepsPerBar: 6,
      bars: [
        {
          guitar: [50, 57, 62],
          lead: [
            [62, 0, 1, 0],
            [65, 1, 2, 0],
            [67, 3, 1, 0],
            [69, 4, 2, 0],
          ],
        },
        {
          guitar: [48, 55, 60],
          lead: [
            [71, 0, 1, 0],
            [69, 1, 1, 0],
            [67, 2, 2, 0],
            [64, 4, 2, 0],
          ],
        },
        {
          guitar: [50, 57, 62],
          lead: [
            [60, 0, 2, 0],
            [62, 2, 1, 0],
            [64, 3, 1, 0],
            [65, 4, 2, 0],
          ],
        },
        {
          guitar: [45, 52, 57],
          lead: [
            [62, 0, 2, 0],
            [61, 2, 2, 0],
            [62, 4, 2, 0],
          ],
        },
        {
          guitar: [48, 55, 60],
          lead: [
            [72, 0, 3, 0],
            [72, 3, 1, 0],
            [71, 4, 1, 0],
            [69, 5, 1, 0],
          ],
        },
        {
          guitar: [48, 55, 60],
          lead: [
            [67, 0, 2, 0],
            [64, 2, 2, 0],
            [60, 4, 2, 0],
          ],
        },
        {
          guitar: [45, 52, 57],
          lead: [
            [65, 0, 2, 0],
            [64, 2, 1, 0],
            [62, 3, 1, 0],
            [61, 4, 2, 0],
          ],
        },
        { guitar: [50, 57, 62], lead: [[62, 0, 6, 0]] },
      ],
    },
  ],
  oct: [
    {
      style: "lullaby",
      stepSec: 0.25,
      stepsPerBar: 6,
      bars: [
        {
          guitar: [57, 60, 64],
          lead: [
            [69, 0, 2, 0],
            [64, 2, 2, 0],
            [69, 4, 2, 0],
          ],
        },
        {
          guitar: [53, 57, 60],
          lead: [
            [72, 0, 2, 0],
            [71, 2, 2, 0],
            [69, 4, 2, 0],
          ],
        },
        {
          guitar: [52, 56, 59],
          lead: [
            [68, 0, 3, 0],
            [64, 3, 3, 0],
          ],
        },
        { guitar: [57, 60, 64], lead: [[69, 0, 6, 0]] },
      ],
    },
  ],
  feb: [
    {
      style: "lullaby",
      stepSec: 0.26,
      stepsPerBar: 6,
      bars: [
        {
          guitar: [53, 57, 60],
          lead: [
            [65, 0, 2, 0],
            [69, 2, 2, 0],
            [72, 4, 2, 0],
          ],
        },
        {
          guitar: [58, 62, 65],
          lead: [
            [74, 0, 3, 0],
            [72, 3, 3, 0],
          ],
        },
        {
          guitar: [55, 60, 64],
          lead: [
            [70, 0, 2, 0],
            [69, 2, 2, 0],
            [67, 4, 2, 0],
          ],
        },
        { guitar: [53, 57, 60], lead: [[65, 0, 6, 0]] },
      ],
    },
  ],
  jul: [
    {
      style: "lullaby",
      stepSec: 0.24,
      stepsPerBar: 6,
      bars: [
        {
          guitar: [55, 59, 62],
          lead: [
            [67, 0, 2, 0],
            [71, 2, 2, 0],
            [74, 4, 2, 0],
          ],
        },
        {
          guitar: [60, 64, 67],
          lead: [
            [76, 0, 3, 0],
            [74, 3, 3, 0],
          ],
        },
        {
          guitar: [57, 62, 66],
          lead: [
            [72, 0, 2, 0],
            [71, 2, 2, 0],
            [69, 4, 2, 0],
          ],
        },
        { guitar: [55, 59, 62], lead: [[67, 0, 6, 0]] },
      ],
    },
  ],
};

export function getRadioSuite(zone, holiday) {
  if (zone === "fire") return FIRE_BY_HOLIDAY[holiday] || FIRE_BY_HOLIDAY.dec;
  if (zone === "classical") return CLASSICAL_BY_HOLIDAY[holiday] || CLASSICAL_BY_HOLIDAY.dec;
  if (zone === "lullaby") return LULLABY_BY_HOLIDAY[holiday] || LULLABY_BY_HOLIDAY.dec;
  if (holiday === "oct") return ELVIS_HALLOWEEN;
  if (holiday === "feb") return ELVIS_VALENTINE;
  if (holiday === "jul") return ELVIS_SUMMER;
  return ELVIS_CHRISTMAS;
}

const getSuite = getRadioSuite;

// Individually decorated cassette tapes per season and song — each maps directly
// to one piece in the radio suites and carries its own shell, label, stripe, and motif.
export const CASSETTES = Object.freeze([
  // --- DEC 25 · Christmas (5 tapes) ---
  {
    id: "dec-blue-christmas",
    holiday: "dec",
    title: "Blue Christmas",
    zone: "elvis",
    pieceIndex: 0,
    shell: [66, 98, 138],
    label: [232, 238, 244],
    stripe: [58, 114, 168],
    accent: [242, 206, 108],
    pattern: "stripes",
    motif: "snowflake",
  },
  {
    id: "dec-silent-night",
    holiday: "dec",
    title: "Silent Night",
    zone: "elvis",
    pieceIndex: 1,
    shell: [44, 78, 52],
    label: [240, 232, 210],
    stripe: [34, 58, 92],
    accent: [246, 214, 118],
    pattern: "stars",
    motif: "star",
  },
  {
    id: "dec-hot-rockabilly",
    holiday: "dec",
    title: "Hot Fire Rockabilly",
    zone: "fire",
    pieceIndex: 0,
    shell: [164, 52, 40],
    label: [246, 224, 174],
    stripe: [224, 116, 38],
    accent: [255, 224, 102],
    pattern: "chevron",
    motif: "flame",
  },
  {
    id: "dec-winter-waltz",
    holiday: "dec",
    title: "Winter Chamber Waltz",
    zone: "classical",
    pieceIndex: 0,
    shell: [86, 106, 132],
    label: [238, 234, 222],
    stripe: [128, 156, 186],
    accent: [64, 92, 132],
    pattern: "plaid",
    motif: "icicle",
  },
  {
    id: "dec-greensleeves",
    holiday: "dec",
    title: "Greensleeves",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [204, 190, 160],
    label: [244, 236, 218],
    stripe: [56, 98, 58],
    accent: [192, 54, 48],
    pattern: "dots",
    motif: "holly",
  },

  // --- OCT 31 · Halloween (4 tapes) ---
  {
    id: "oct-haunted-crooner",
    holiday: "oct",
    title: "Haunted Crooner",
    zone: "elvis",
    pieceIndex: 0,
    shell: [84, 54, 112],
    label: [234, 224, 206],
    stripe: [54, 36, 78],
    accent: [246, 204, 104],
    pattern: "stars",
    motif: "moon",
  },
  {
    id: "oct-devil-boogie",
    holiday: "oct",
    title: "Blazing Devil Boogie",
    zone: "fire",
    pieceIndex: 0,
    shell: [204, 98, 30],
    label: [52, 40, 48],
    stripe: [236, 132, 38],
    accent: [255, 220, 96],
    pattern: "chevron",
    motif: "lightning",
  },
  {
    id: "oct-autumn-nocturne",
    holiday: "oct",
    title: "Autumn Nocturne",
    zone: "classical",
    pieceIndex: 0,
    shell: [132, 74, 42],
    label: [238, 222, 192],
    stripe: [168, 72, 36],
    accent: [188, 56, 36],
    pattern: "plaid",
    motif: "leaf",
  },
  {
    id: "oct-pumpkin-lullaby",
    holiday: "oct",
    title: "Pumpkin Lullaby",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [216, 202, 174],
    label: [66, 46, 86],
    stripe: [218, 112, 34],
    accent: [255, 214, 96],
    pattern: "dots",
    motif: "pumpkin",
  },

  // --- FEB 14 · Valentine's Day (5 tapes) ---
  {
    id: "feb-weight-of-love",
    holiday: "feb",
    title: "Weight of Love",
    zone: "elvis",
    pieceIndex: 0,
    shell: [152, 54, 76],
    label: [244, 232, 214],
    stripe: [118, 36, 56],
    accent: [224, 62, 86],
    pattern: "stripes",
    motif: "heart",
  },
  {
    id: "feb-dont-speak",
    holiday: "feb",
    title: "Don't Speak",
    zone: "elvis",
    pieceIndex: 1,
    shell: [68, 56, 108],
    label: [244, 228, 224],
    stripe: [188, 86, 112],
    accent: [198, 52, 76],
    pattern: "diagonal",
    motif: "cracked",
  },
  {
    id: "feb-burning-love",
    holiday: "feb",
    title: "Burning Love",
    zone: "fire",
    pieceIndex: 0,
    shell: [188, 46, 54],
    label: [248, 226, 182],
    stripe: [232, 112, 42],
    accent: [255, 214, 92],
    pattern: "chevron",
    motif: "fireheart",
  },
  {
    id: "feb-moonlit-harp",
    holiday: "feb",
    title: "Moonlit Harp",
    zone: "classical",
    pieceIndex: 0,
    shell: [206, 146, 162],
    label: [242, 234, 236],
    stripe: [108, 72, 132],
    accent: [246, 226, 152],
    pattern: "stars",
    motif: "crescent",
  },
  {
    id: "feb-rosewood-box",
    holiday: "feb",
    title: "Rosewood Music Box",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [126, 68, 52],
    label: [246, 224, 226],
    stripe: [184, 72, 92],
    accent: [76, 128, 72],
    pattern: "dots",
    motif: "rose",
  },

  // --- JUL 04 · 4th of July (4 tapes) ---
  {
    id: "jul-memphis-summer",
    holiday: "jul",
    title: "Memphis Summer",
    zone: "elvis",
    pieceIndex: 0,
    shell: [194, 142, 56],
    label: [244, 238, 222],
    stripe: [176, 52, 44],
    accent: [44, 76, 138],
    pattern: "stripes",
    motif: "sun",
  },
  {
    id: "jul-fireworks-boogie",
    holiday: "jul",
    title: "Fireworks Boogie",
    zone: "fire",
    pieceIndex: 0,
    shell: [42, 68, 124],
    label: [244, 236, 218],
    stripe: [192, 52, 46],
    accent: [250, 210, 92],
    pattern: "stars",
    motif: "burst",
  },
  {
    id: "jul-summer-serenade",
    holiday: "jul",
    title: "Summer Serenade",
    zone: "classical",
    pieceIndex: 0,
    shell: [84, 114, 146],
    label: [242, 236, 216],
    stripe: [198, 152, 66],
    accent: [250, 224, 132],
    pattern: "plaid",
    motif: "wave",
  },
  {
    id: "jul-firefly-lullaby",
    holiday: "jul",
    title: "Firefly Lullaby",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [148, 102, 54],
    label: [44, 68, 50],
    stripe: [76, 112, 74],
    accent: [255, 232, 118],
    pattern: "dots",
    motif: "firefly",
  },
]);

export function getCassettesForHoliday(holiday) {
  const list = CASSETTES.filter((tape) => tape.holiday === holiday);
  return list.length ? list : CASSETTES.filter((tape) => tape.holiday === "dec");
}

export function getCassetteById(id) {
  if (!id) return null;
  return CASSETTES.find((tape) => tape.id === id) || null;
}

export function getCassettePiece(id) {
  const tape = getCassetteById(id);
  if (!tape) return null;
  const suite = getRadioSuite(tape.zone, tape.holiday);
  return suite[tape.pieceIndex] || suite[0] || null;
}

function makeTubeCurve(drive = 1.45) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

export function createHearthSound() {
  let ctx,
    noise,
    mix,
    roar,
    musicBus,
    musicGain,
    musicPanner,
    nextCrackle = 0,
    musicOn = true,
    radioPan = 0,
    radioZone = "elvis",
    radioHoliday = "dec",
    activeTapeId = null,
    pieceIndex = 0,
    barIndex = 0,
    stepInBar = 0,
    nextStepTime = 0,
    lastBeatAt = 0,
    beatStrength = 0;
  const last = new Map();

  function setupMusicBus() {
    musicGain = ctx.createGain();
    musicGain.gain.value = musicOn ? 0.21 : 0;

    musicBus = ctx.createBiquadFilter();
    musicBus.type = "lowpass";
    musicBus.frequency.value = 2800;
    musicBus.Q.value = 0.6;

    let dryOut = musicBus;
    if (typeof ctx.createWaveShaper === "function") {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeTubeCurve(1.45);
      musicBus.connect(shaper);
      dryOut = shaper;
    }

    // Spatial L/R stereo panner tracks where the vintage radio sits in the room!
    let finalOut = mix;
    if (typeof ctx.createStereoPanner === "function") {
      musicPanner = ctx.createStereoPanner();
      musicPanner.pan.value = radioPan;
      musicPanner.connect(mix);
      finalOut = musicPanner;
    }
    dryOut.connect(musicGain).connect(finalOut);

    // Classic 1950s Sun/RCA slapback tape echo (~118ms) + warm studio room bloom (~285ms).
    if (typeof ctx.createDelay === "function") {
      const slap = ctx.createDelay(0.5);
      slap.delayTime.value = 0.118;
      const slapFilter = ctx.createBiquadFilter();
      slapFilter.type = "lowpass";
      slapFilter.frequency.value = 1450;
      const slapFeedback = ctx.createGain();
      slapFeedback.gain.value = 0.15;
      const slapWet = ctx.createGain();
      slapWet.gain.value = 0.26;
      dryOut.connect(slap);
      slap.connect(slapFilter);
      slapFilter.connect(slapFeedback);
      slapFeedback.connect(slap);
      slapFilter.connect(slapWet);
      slapWet.connect(musicGain);

      const room = ctx.createDelay(0.6);
      room.delayTime.value = 0.285;
      const roomFilter = ctx.createBiquadFilter();
      roomFilter.type = "lowpass";
      roomFilter.frequency.value = 950;
      const roomFeedback = ctx.createGain();
      roomFeedback.gain.value = 0.18;
      const roomWet = ctx.createGain();
      roomWet.gain.value = 0.19;
      dryOut.connect(room);
      room.connect(roomFilter);
      roomFilter.connect(roomFeedback);
      roomFeedback.connect(room);
      roomFilter.connect(roomWet);
      roomWet.connect(musicGain);
    }
  }

  function scheduleCrooner(midi, startTime, duration, level, scoopSemi = -0.35, hot = false) {
    if (!musicBus || !ctx) return;
    const targetHz = MIDI_TO_HZ(midi);
    const startHz = MIDI_TO_HZ(midi + scoopSemi);
    const scoopEnd = startTime + Math.min(hot ? 0.045 : 0.085, duration * 0.22);
    const release = Math.min(0.32, Math.max(0.12, duration * 0.28));
    const endTime = startTime + duration + release;

    const main = ctx.createOscillator();
    const chest = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const env = ctx.createGain();

    main.type = hot ? "sawtooth" : "triangle";
    chest.type = "sawtooth";
    main.frequency.setValueAtTime(startHz, startTime);
    main.frequency.exponentialRampToValueAtTime(targetHz, scoopEnd);
    chest.frequency.setValueAtTime(startHz * 0.5, startTime);
    chest.frequency.exponentialRampToValueAtTime(targetHz * 0.5, scoopEnd);

    formant.type = "lowpass";
    formant.frequency.setValueAtTime(hot ? 1750 : 1180, startTime);
    formant.frequency.linearRampToValueAtTime(hot ? 2200 : 1480, startTime + Math.min(0.22, duration * 0.4));
    formant.frequency.linearRampToValueAtTime(hot ? 1100 : 920, endTime);
    formant.Q.value = hot ? 2.1 : 1.6;

    const chestGain = ctx.createGain();
    chestGain.gain.value = hot ? 0.28 : 0.22;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + (hot ? 0.018 : 0.045));
    env.gain.setValueAtTime(level * 0.88, startTime + Math.max(0.04, duration * 0.82));
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    let vib = null;
    let vibGain = null;
    if (duration >= 0.32) {
      vib = ctx.createOscillator();
      vibGain = ctx.createGain();
      vib.type = "sine";
      vib.frequency.value = hot ? 6.1 : 5.2;
      const depthHz = targetHz * (hot ? 0.01 : 0.0085);
      vibGain.gain.setValueAtTime(0.00001, startTime);
      vibGain.gain.setValueAtTime(0.00001, startTime + 0.13);
      vibGain.gain.linearRampToValueAtTime(depthHz, startTime + Math.min(duration * 0.7, 0.32));
      vib.connect(vibGain);
      vibGain.connect(main.frequency);
      vib.start(startTime);
      vib.stop(endTime + 0.02);
    }

    main.connect(formant);
    chest.connect(chestGain).connect(formant);
    formant.connect(env).connect(musicBus);

    main.onended = () => {
      main.disconnect();
      chest.disconnect();
      chestGain.disconnect();
      formant.disconnect();
      env.disconnect();
      if (vib) vib.disconnect();
      if (vibGain) vibGain.disconnect();
    };
    main.start(startTime);
    chest.start(startTime);
    main.stop(endTime + 0.02);
    chest.stop(endTime + 0.02);
  }

  function scheduleStringLead(midi, startTime, duration, level) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const endTime = startTime + duration + 0.35;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, startTime);
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1350, startTime);
    lp.frequency.linearRampToValueAtTime(1750, startTime + duration * 0.45);
    lp.frequency.linearRampToValueAtTime(980, endTime);
    lp.Q.value = 1.2;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + Math.min(0.14, duration * 0.32));
    env.gain.setValueAtTime(level * 0.85, startTime + duration * 0.82);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(lp).connect(env).connect(musicBus);
    osc.onended = () => {
      osc.disconnect();
      lp.disconnect();
      env.disconnect();
    };
    osc.start(startTime);
    osc.stop(endTime + 0.02);
  }

  function scheduleBell(midi, startTime, duration, level) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    const env = ctx.createGain();
    const release = Math.min(2.1, Math.max(0.5, duration * 1.6));

    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, startTime);
    over.type = "triangle";
    over.frequency.setValueAtTime(hz * 2, startTime);
    overGain.gain.setValueAtTime(0.00001, startTime);
    overGain.gain.linearRampToValueAtTime(level * 0.22, startTime + 0.008);
    overGain.gain.exponentialRampToValueAtTime(0.00001, startTime + Math.min(0.4, release * 0.45));

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(level * 0.35, startTime + 0.22);
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + release);

    osc.connect(env).connect(musicBus);
    over.connect(overGain).connect(musicBus);
    osc.onended = () => {
      osc.disconnect();
      over.disconnect();
      overGain.disconnect();
      env.disconnect();
    };
    osc.start(startTime);
    over.start(startTime);
    osc.stop(startTime + release + 0.02);
    over.stop(startTime + Math.min(0.45, release * 0.5) + 0.02);
  }

  function scheduleGuitar(midi, startTime, duration, level, twang = false) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const osc = ctx.createOscillator();
    const body = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const release = Math.min(1.1, Math.max(0.28, duration * 1.35));

    osc.type = twang ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(hz, startTime);
    body.type = "lowpass";
    body.frequency.setValueAtTime(twang ? 2600 : 1950, startTime);
    body.frequency.exponentialRampToValueAtTime(twang ? 980 : 760, startTime + release);
    body.Q.value = twang ? 1.8 : 1.1;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(level * 0.34, startTime + 0.13);
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + release);

    osc.connect(body).connect(env).connect(musicBus);
    osc.onended = () => {
      osc.disconnect();
      body.disconnect();
      env.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + release + 0.02);
  }

  function scheduleBass(midi, startTime, duration, level, slap = false) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const release = Math.min(0.85, Math.max(0.26, duration));

    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz * (slap ? 1.04 : 1.015), startTime);
    osc.frequency.exponentialRampToValueAtTime(hz, startTime + 0.024);
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(slap ? 620 : 420, startTime);
    lp.frequency.exponentialRampToValueAtTime(190, startTime + release);

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(level * 0.45, startTime + 0.11);
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + release);

    osc.connect(lp).connect(env).connect(musicBus);
    osc.onended = () => {
      osc.disconnect();
      lp.disconnect();
      env.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + release + 0.02);
  }

  function schedulePad(chord, startTime, duration, level, strings = false) {
    if (!musicBus || !ctx || !chord || !chord.length) return;
    const endTime = startTime + duration + 0.28;
    for (let i = 0; i < chord.length; i++) {
      const hz = MIDI_TO_HZ(chord[i]);
      const osc = ctx.createOscillator();
      const vowel = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = strings ? "triangle" : "sine";
      osc.frequency.setValueAtTime(hz * (1 + (i - 1) * 0.0024), startTime);
      vowel.type = "lowpass";
      vowel.frequency.value = strings ? 1150 : 860;
      const voiceLevel = level / chord.length;
      env.gain.setValueAtTime(0.00001, startTime);
      env.gain.linearRampToValueAtTime(voiceLevel, startTime + Math.min(0.28, duration * 0.25));
      env.gain.setValueAtTime(voiceLevel * 0.85, startTime + duration * 0.78);
      env.gain.exponentialRampToValueAtTime(0.00001, endTime);
      osc.connect(vowel).connect(env).connect(musicBus);
      osc.onended = () => {
        osc.disconnect();
        vowel.disconnect();
        env.disconnect();
      };
      osc.start(startTime);
      osc.stop(endTime + 0.02);
    }
  }

  function scheduleBrush(startTime, backbeat, hot = false) {
    if (!musicBus || !ctx || !noise) return;
    const src = ctx.createBufferSource();
    const bp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const dur = backbeat ? (hot ? 0.11 : 0.14) : 0.06;
    src.buffer = noise;
    bp.type = "bandpass";
    bp.frequency.value = backbeat ? (hot ? 1850 : 1550) : 2850;
    bp.Q.value = backbeat ? 0.9 : 1.5;
    const peak = backbeat ? (hot ? 0.095 : 0.055) : hot ? 0.036 : 0.022;
    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + dur);
    src.connect(bp).connect(env).connect(musicBus);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      env.disconnect();
    };
    src.start(startTime, Math.random());
    src.stop(startTime + dur + 0.02);
  }

  function stepMusic() {
    if (!ctx || !musicBus || ctx.state !== "running" || !musicOn) return;
    const now = ctx.currentTime;
    if (nextStepTime < now - 0.1 || nextStepTime === 0) nextStepTime = now + 0.05;
    while (nextStepTime < now + 0.18) {
      const tapePiece = activeTapeId ? getCassettePiece(activeTapeId) : null;
      const suite = tapePiece ? [tapePiece] : getSuite(radioZone, radioHoliday);
      if (pieceIndex >= suite.length) pieceIndex = 0;
      const piece = suite[pieceIndex];
      if (barIndex >= piece.bars.length) barIndex = 0;
      const bar = piece.bars[barIndex];
      const stepSec = piece.stepSec;
      const t = nextStepTime;
      const hot = piece.style === "fire";
      const classical = piece.style === "classical";
      const lullaby = piece.style === "lullaby";

      // Record visual beat energy so the vintage radio visibly shakes in time with the groove!
      if (stepInBar % 3 === 0 || (hot && stepInBar % 2 === 0)) {
        lastBeatAt = t;
        beatStrength = hot ? 1 : stepInBar === 0 ? 0.85 : 0.62;
      }

      if (bar.guitar && bar.guitar.length) {
        const pattern = [0, 1, 2, 3, 2, 1];
        const idx = pattern[stepInBar % pattern.length] % bar.guitar.length;
        const accent = stepInBar % 3 === 0 ? (hot ? 0.14 : 0.115) : hot ? 0.1 : 0.08;
        if (lullaby) {
          if (stepInBar === 0) {
            for (let k = 0; k < bar.guitar.length; k++) scheduleBell(bar.guitar[k], t + k * 0.03, stepSec * 4.5, 0.09);
          }
        } else {
          scheduleGuitar(bar.guitar[idx], t, stepSec * (classical ? 2.8 : 2.1), classical ? accent * 0.75 : accent, hot);
        }
      }

      if (bar.bass) {
        for (const [bMidi, bStep] of bar.bass) {
          if (bStep === stepInBar) scheduleBass(bMidi, t, stepSec * (classical ? 6.5 : 3.0), hot ? 0.28 : 0.22, hot);
        }
      }

      if (stepInBar === 0 && bar.choir) {
        schedulePad(bar.choir, t + 0.02, stepSec * (piece.stepsPerBar - 0.8), classical ? 0.16 : 0.13, classical);
      }

      if (piece.backbeat && piece.backbeat.includes(stepInBar)) {
        scheduleBrush(t, true, hot);
      } else if (piece.brush && piece.brush.includes(stepInBar)) {
        scheduleBrush(t, false, hot);
      }

      if (bar.lead) {
        for (const [lMidi, lStep, lLen, lScoop = -0.35] of bar.lead) {
          if (lStep === stepInBar) {
            if (classical) scheduleStringLead(lMidi, t, lLen * stepSec, 0.22);
            else if (lullaby) scheduleBell(lMidi, t, lLen * stepSec, 0.26);
            else scheduleCrooner(lMidi, t, lLen * stepSec, hot ? 0.24 : 0.26, lScoop, hot);
          }
        }
      }

      nextStepTime += stepSec;
      stepInBar++;
      if (stepInBar >= piece.stepsPerBar) {
        stepInBar = 0;
        barIndex++;
        if (barIndex >= piece.bars.length) {
          barIndex = 0;
          pieceIndex = (pieceIndex + 1) % suite.length;
        }
      }
    }
  }

  function wake() {
    if (!globalThis.AudioContext) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        mix = ctx.createDynamicsCompressor();
        mix.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const bed = ctx.createBufferSource(),
          low = ctx.createBiquadFilter();
        bed.buffer = noise;
        bed.loop = true;
        low.frequency.value = 340;
        roar = ctx.createGain();
        roar.gain.value = 0;
        bed.connect(low).connect(roar).connect(mix);
        bed.start();
        setupMusicBus();
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional; the scene still works. */
    }
  }

  function pulse(hz, duration, gain, delay = 0, tone = false, attack = 0.003) {
    const t = ctx.currentTime + delay,
      env = ctx.createGain();
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    hz *= 0.87 + Math.random() * 0.26;
    if (tone) {
      source.type = "triangle";
      source.frequency.setValueAtTime(hz, t);
      source.frequency.exponentialRampToValueAtTime(hz * 0.58, t + duration);
    } else source.buffer = noise;
    filter.type = tone ? "lowpass" : "bandpass";
    filter.frequency.value = tone ? hz * 4 : hz;
    env.gain.setValueAtTime(0.00001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    source.connect(filter).connect(env).connect(mix);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      env.disconnect();
    };
    if (tone) source.start(t);
    else source.start(t, Math.random());
    source.stop(t + duration);
  }

  function play(type) {
    if (!mix || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (t - (last.get(type) ?? -Infinity) < (type === "hiss" ? 0.55 : 0.14)) return;
    last.set(type, t);
    switch (type) {
      case "impact":
        pulse(115, 0.21, 0.23, 0, true);
        pulse(780, 0.06, 0.16);
        break;
      case "split":
        pulse(2200, 0.035, 0.32);
        pulse(170, 0.15, 0.21, 0.04, true);
        break;
      case "hiss":
        pulse(3900, 0.78, 0.24, 0, false, 0.045);
        break;
      case "boil":
        for (let i = 0; i < 6; i++) pulse(720 + i * 80, 0.07, 0.065, i * 0.09, true);
        break;
      case "strike":
        pulse(3100, 0.13, 0.23);
        pulse(770, 0.2, 0.14, 0.08);
        break;
      case "ignite":
      case "floor":
        pulse(510, 0.45, 0.25, 0, false, 0.045);
        break;
      case "fling":
        pulse(820, 0.23, 0.14, 0, false, 0.055);
        break;
      case "bark":
        for (let i = 0; i < 4; i++) pulse(3300, 0.035, 0.13, i * 0.045 * Math.random());
        break;
      case "wood":
        pulse(1100, 0.06, 0.15);
        pulse(350, 0.08, 0.08, 0.03, true);
        break;
      case "pour":
        pulse(1450, 0.35, 0.1, 0, false, 0.035);
        break;
      case "tune":
        // Authentic vintage AM dial tuning static burst when the radio moves into a new zone.
        pulse(1900, 0.09, 0.12, 0, false, 0.01);
        pulse(3400, 0.07, 0.07, 0.04, false, 0.01);
        break;
      case "page":
        // Crisp paper wall-calendar page flip.
        pulse(2400, 0.08, 0.11, 0, false, 0.008);
        break;
      case "cassette_in":
        // Mechanical cassette deck latch click + solid plastic seat clunk.
        pulse(1950, 0.04, 0.18, 0, false, 0.004);
        pulse(280, 0.09, 0.2, 0.045, true, 0.005);
        pulse(1350, 0.05, 0.14, 0.065, false, 0.004);
        break;
      case "cassette_out":
        // Spring-loaded cassette eject pop.
        pulse(420, 0.06, 0.16, 0, true, 0.004);
        pulse(2350, 0.05, 0.13, 0.03, false, 0.004);
        break;
    }
  }

  function setMusicEnabled(enabled) {
    musicOn = Boolean(enabled);
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(musicOn ? 0.21 : 0, ctx.currentTime, 0.1);
      if (musicOn && ctx.state === "running") {
        nextStepTime = Math.max(nextStepTime, ctx.currentTime + 0.04);
        stepMusic();
      }
    }
    return musicOn;
  }

  function currentStationLabel() {
    if (activeTapeId) {
      const tape = getCassetteById(activeTapeId);
      if (tape) return `Tape: ${tape.title}`;
    }
    return (STATION_LABELS[radioZone] && STATION_LABELS[radioZone][radioHoliday]) || "1957 Elvis Christmas";
  }

  function setRadioState({ pan, zone, holiday, tapeId } = {}) {
    if (typeof pan === "number" && Number.isFinite(pan)) {
      radioPan = Math.max(-0.95, Math.min(0.95, pan));
      if (musicPanner && ctx) {
        musicPanner.pan.setTargetAtTime(radioPan, ctx.currentTime, 0.05);
      }
    }
    let changed = false;
    let tapeChanged = false;
    if (zone && STATION_LABELS[zone] && zone !== radioZone) {
      radioZone = zone;
      if (!activeTapeId) changed = true;
    }
    if (holiday && STATION_LABELS.elvis[holiday] && holiday !== radioHoliday) {
      radioHoliday = holiday;
      const loaded = getCassetteById(activeTapeId);
      if (loaded && loaded.holiday !== holiday) activeTapeId = null;
      changed = true;
    }
    if (tapeId !== undefined) {
      const nextId = tapeId ? getCassetteById(tapeId)?.id || null : null;
      if (nextId !== activeTapeId) {
        activeTapeId = nextId;
        changed = true;
        tapeChanged = true;
      }
    }
    if (changed) {
      pieceIndex = 0;
      barIndex = 0;
      stepInBar = 0;
      if (ctx && ctx.state === "running") {
        nextStepTime = ctx.currentTime + 0.09;
        if (!tapeChanged && musicOn) play("tune");
      }
    }
    return currentStationLabel();
  }

  function musicPulse() {
    if (!musicOn) return 0;
    if (ctx && ctx.state === "running") {
      const elapsed = Math.max(0, ctx.currentTime - lastBeatAt);
      return Math.max(0, beatStrength * Math.exp(-elapsed * 8.5));
    }
    return 0;
  }

  return {
    wake,
    play,
    pause() {
      if (ctx) ctx.suspend().catch(() => {});
    },
    musicEnabled: () => musicOn,
    setMusicEnabled,
    setRadioState,
    activeTapeId: () => activeTapeId,
    radioStationLabel: currentStationLabel,
    musicPulse,
    isRunning: () => Boolean(ctx && ctx.state === "running"),
    tick(events, state) {
      if (!roar || ctx.state !== "running") return;
      const intensity = state.burning || state.floor ? Math.min(1, state.output + state.floor * 0.06) : 0;
      roar.gain.setTargetAtTime(0.36 * intensity, ctx.currentTime, 0.18);
      for (const event of events) play(event.type);
      if (intensity > 0.015 && ctx.currentTime >= nextCrackle) {
        play(state.barkBurning && Math.random() < 0.7 ? "bark" : "wood");
        nextCrackle = ctx.currentTime + (0.25 + Math.random() * 0.8) / Math.max(0.25, intensity);
      }
      stepMusic();
    },
  };
}
