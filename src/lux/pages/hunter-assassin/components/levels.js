/**
 * Mission definitions for Hunter Assassin.
 * Grid: 20 columns x 13 rows, 40px per tile (800 x 520 logical canvas).
 *
 * Tile legend:
 *   # = Industrial concrete / bunker wall (3D-extruded, blocks movement/vision/attacks)
 *   W = Wooden shipping crate / supply box (3D-extruded, blocks movement/vision/attacks)
 *   S = Recessed shadow cover zone (halves guard vision range & suspicion speed)
 *   . = Continuous textured floor
 *   P = Player spawn
 */
export const TILE_SIZE = 40;
export const GRID_COLS = 20;
export const GRID_ROWS = 13;
export const CANVAS_WIDTH = GRID_COLS * TILE_SIZE;
export const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE;

/**
 * Converts grid coordinates to pixel coordinates at the center of the tile.
 * @param {number} col
 * @param {number} row
 * @returns {{x: number, y: number}}
 */
export function tileCenter(col, row) {
  return {
    x: (col + 0.5) * TILE_SIZE,
    y: (row + 0.5) * TILE_SIZE
  };
}

export const LEVELS = [
  {
    id: 1,
    nameKey: 'Warehouse',
    subtitleKey: 'Infiltrate the cargo warehouse and eliminate all 4 guards silently.',
    theme: 'warehouse',
    palette: {
      floorBase: '#818792',
      floorAccent: '#6c727d',
      wallTop: '#565d68',
      wallFront: '#323741',
      wallBorder: '#1f242c',
      wallTrim: '#9ea6b2',
      crateTop: '#b06d2a',
      crateFront: '#734214',
      crateFrame: '#542f0c',
      crateBrace: '#ca8339',
      ambientTint: 'rgba(255, 245, 225, 0.04)',
      accent: '#f59e0b'
    },
    map: [
      '####################',
      '#P..W..........W...#',
      '#...W..WW..##..W...#',
      '#..S...##..##...S..#',
      '#..WW..........WW..#',
      '#........WW........#',
      '#.##............##.#',
      '#.#S....####....S#.#',
      '#.......W..W.......#',
      '#..WW..........WW..#',
      '#......##..##......#',
      '#..S............S..#',
      '####################'
    ],
    guards: [
      {
        type: 'patrol',
        tier: 1,
        speed: 68,
        chaseSpeed: 112,
        visionRange: 148,
        visionHalfAngle: 0.55,
        waypoints: [
          [5, 1],
          [14, 1]
        ],
        pauseAtEnds: 0.55
      },
      {
        type: 'patrol',
        tier: 1,
        speed: 68,
        chaseSpeed: 112,
        visionRange: 148,
        visionHalfAngle: 0.55,
        waypoints: [
          [5, 4],
          [14, 4]
        ],
        pauseAtEnds: 0.55
      },
      {
        type: 'patrol',
        tier: 1,
        speed: 70,
        chaseSpeed: 114,
        visionRange: 150,
        visionHalfAngle: 0.56,
        waypoints: [
          [5, 9],
          [14, 9]
        ],
        pauseAtEnds: 0.5
      },
      {
        type: 'sentry',
        tier: 1,
        speed: 66,
        chaseSpeed: 110,
        visionRange: 155,
        visionHalfAngle: 0.58,
        waypoints: [[15, 6]],
        angles: [Math.PI, Math.PI * 0.5, 0, -Math.PI * 0.5],
        sweepSpeed: 0.9
      }
    ]
  },
  {
    id: 2,
    nameKey: 'Military Base',
    subtitleKey: 'Breach the fortified tarmac and neutralize 5 patrolling soldiers.',
    theme: 'military',
    palette: {
      floorBase: '#6e7770',
      floorAccent: '#5a635c',
      wallTop: '#4c544e',
      wallFront: '#282e29',
      wallBorder: '#181c19',
      wallTrim: '#8b968d',
      crateTop: '#9c632b',
      crateFront: '#633c16',
      crateFrame: '#47290b',
      crateBrace: '#b87a3d',
      ambientTint: 'rgba(209, 250, 229, 0.03)',
      accent: '#2dd4bf'
    },
    map: [
      '####################',
      '#P..W......W.......#',
      '#.#.W.WWWW.W.####..#',
      '#.#S.....S......W..#',
      '#.###.WW.#.WWWW.W..#',
      '#........#.........#',
      '#WW.##...#...##..WW#',
      '#S..#..S...S..#...S#',
      '#.#.#.WWWWWWW.#.##.#',
      '#...#.........#....#',
      '#.W.##.##.##.##.W..#',
      '#......S....S......#',
      '####################'
    ],
    guards: [
      {
        type: 'patrol',
        tier: 1,
        speed: 76,
        chaseSpeed: 120,
        visionRange: 154,
        visionHalfAngle: 0.58,
        waypoints: [
          [5, 1],
          [10, 1]
        ],
        pauseAtEnds: 0.45
      },
      {
        type: 'patrol',
        tier: 1,
        speed: 78,
        chaseSpeed: 122,
        visionRange: 156,
        visionHalfAngle: 0.58,
        waypoints: [
          [12, 1],
          [17, 1],
          [17, 5],
          [11, 5],
          [17, 5],
          [17, 1]
        ],
        pauseAtEnds: 0.4
      },
      {
        type: 'patrol',
        tier: 1,
        speed: 76,
        chaseSpeed: 118,
        visionRange: 152,
        visionHalfAngle: 0.58,
        waypoints: [
          [1, 5],
          [8, 5]
        ],
        pauseAtEnds: 0.45
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 78,
        chaseSpeed: 122,
        visionRange: 155,
        visionHalfAngle: 0.58,
        waypoints: [
          [5, 9],
          [13, 9]
        ],
        pauseAtEnds: 0.45
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 80,
        chaseSpeed: 124,
        visionRange: 160,
        visionHalfAngle: 0.6,
        waypoints: [
          [2, 11],
          [17, 11]
        ],
        pauseAtEnds: 0.4
      }
    ]
  },
  {
    id: 3,
    nameKey: 'Industrial Compound',
    subtitleKey: 'Outmaneuver 7 armored guards through heavy factory corridors.',
    theme: 'industrial',
    palette: {
      floorBase: '#636873',
      floorAccent: '#50555f',
      wallTop: '#454b56',
      wallFront: '#22262e',
      wallBorder: '#13161b',
      wallTrim: '#7e8694',
      crateTop: '#965822',
      crateFront: '#5c330f',
      crateFrame: '#402208',
      crateBrace: '#b06d32',
      ambientTint: 'rgba(253, 230, 138, 0.03)',
      accent: '#a78bfa'
    },
    map: [
      '####################',
      '#P..#..........#...#',
      '#.#.#.WW.##.WW.#.#.#',
      '#S....#......#....S#',
      '###.#.#.WWWW.#.#.###',
      '#...#..........#...#',
      '#.W.###.S..S.###.W.#',
      '#..................#',
      '#.WW.##.####.##.WW.#',
      '#S...#........#...S#',
      '###.##.WWWWWW.##.###',
      '#..................#',
      '####################'
    ],
    guards: [
      {
        type: 'patrol',
        tier: 2,
        speed: 84,
        chaseSpeed: 128,
        visionRange: 160,
        visionHalfAngle: 0.6,
        waypoints: [
          [5, 1],
          [14, 1]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 82,
        chaseSpeed: 126,
        visionRange: 158,
        visionHalfAngle: 0.6,
        waypoints: [
          [7, 3],
          [12, 3]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 86,
        chaseSpeed: 130,
        visionRange: 162,
        visionHalfAngle: 0.6,
        waypoints: [
          [5, 5],
          [14, 5]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 84,
        chaseSpeed: 128,
        visionRange: 160,
        visionHalfAngle: 0.6,
        waypoints: [
          [1, 7],
          [9, 7]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 84,
        chaseSpeed: 128,
        visionRange: 160,
        visionHalfAngle: 0.6,
        waypoints: [
          [10, 7],
          [18, 7]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 86,
        chaseSpeed: 130,
        visionRange: 162,
        visionHalfAngle: 0.6,
        waypoints: [
          [6, 9],
          [13, 9]
        ],
        pauseAtEnds: 0.35
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 88,
        chaseSpeed: 132,
        visionRange: 165,
        visionHalfAngle: 0.62,
        waypoints: [
          [2, 11],
          [17, 11]
        ],
        pauseAtEnds: 0.3
      }
    ]
  },
  {
    id: 4,
    nameKey: 'Night Operations',
    subtitleKey: 'Strike under moonlight and clear all 9 elite compound guards.',
    theme: 'night',
    palette: {
      floorBase: '#3f4756',
      floorAccent: '#303744',
      wallTop: '#2c3340',
      wallFront: '#151922',
      wallBorder: '#0b0e14',
      wallTrim: '#5c667a',
      crateTop: '#7a471b',
      crateFront: '#4a290d',
      crateFrame: '#331b06',
      crateBrace: '#965a26',
      ambientTint: 'rgba(129, 140, 248, 0.08)',
      accent: '#38bdf8'
    },
    map: [
      '####################',
      '#P..W..........W...#',
      '#.#.W.WW.##.WW.W.#.#',
      '#S....#..S...#....S#',
      '#.###.#.WWWW.#.###.#',
      '#...#..........#...#',
      '#.W.#.##.SS.##.#.W.#',
      '#........##........#',
      '#.WW.###.##.###.WW.#',
      '#S...#........#...S#',
      '#.####.WWWWWW.####.#',
      '#..................#',
      '####################'
    ],
    guards: [
      {
        type: 'patrol',
        tier: 2,
        speed: 90,
        chaseSpeed: 136,
        visionRange: 168,
        visionHalfAngle: 0.62,
        waypoints: [
          [5, 1],
          [14, 1]
        ],
        pauseAtEnds: 0.3
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 90,
        chaseSpeed: 134,
        visionRange: 165,
        visionHalfAngle: 0.62,
        waypoints: [
          [7, 3],
          [12, 3]
        ],
        pauseAtEnds: 0.3
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 92,
        chaseSpeed: 136,
        visionRange: 170,
        visionHalfAngle: 0.62,
        waypoints: [
          [5, 5],
          [14, 5]
        ],
        pauseAtEnds: 0.28
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 88,
        chaseSpeed: 134,
        visionRange: 165,
        visionHalfAngle: 0.62,
        waypoints: [
          [1, 7],
          [8, 7]
        ],
        pauseAtEnds: 0.3
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 88,
        chaseSpeed: 134,
        visionRange: 165,
        visionHalfAngle: 0.62,
        waypoints: [
          [11, 7],
          [18, 7]
        ],
        pauseAtEnds: 0.3
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 90,
        chaseSpeed: 136,
        visionRange: 168,
        visionHalfAngle: 0.62,
        waypoints: [
          [6, 9],
          [13, 9]
        ],
        pauseAtEnds: 0.3
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 92,
        chaseSpeed: 138,
        visionRange: 170,
        visionHalfAngle: 0.64,
        waypoints: [
          [2, 11],
          [9, 11]
        ],
        pauseAtEnds: 0.28
      },
      {
        type: 'patrol',
        tier: 2,
        speed: 92,
        chaseSpeed: 138,
        visionRange: 170,
        visionHalfAngle: 0.64,
        waypoints: [
          [10, 11],
          [17, 11]
        ],
        pauseAtEnds: 0.28
      },
      {
        type: 'sentry',
        tier: 2,
        speed: 88,
        chaseSpeed: 134,
        visionRange: 172,
        visionHalfAngle: 0.64,
        waypoints: [[14, 6]],
        angles: [-Math.PI * 0.5, Math.PI * 0.5, Math.PI],
        sweepSpeed: 1.15
      }
    ]
  }
];
