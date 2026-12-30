/* Tanks - Arena map definitions (1280x720 logical world). UMD: browser + Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TankMaps = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const W = 1280;
  const H = 720;
  const BORDER = 28;

  const THEMES = {
    slate: {
      floor: "#1c2430",
      floorAlt: "#202937",
      grid: "rgba(148, 163, 184, 0.08)",
      wallTop: "#475569",
      wallSide: "#293548",
      wallBorder: "#64748b",
      crateTop: "#b4783c",
      crateSide: "#7c4d21",
      crateBorder: "#d99b5a",
      accent: "#38bdf8",
    },
    desert: {
      floor: "#3b2f24",
      floorAlt: "#423528",
      grid: "rgba(251, 191, 36, 0.08)",
      wallTop: "#856b50",
      wallSide: "#574431",
      wallBorder: "#a88b6c",
      crateTop: "#c9853b",
      crateSide: "#8a561e",
      crateBorder: "#e8a85f",
      accent: "#fbbf24",
    },
    forest: {
      floor: "#1a2b22",
      floorAlt: "#1e3328",
      grid: "rgba(74, 222, 128, 0.08)",
      wallTop: "#475c50",
      wallSide: "#2a3931",
      wallBorder: "#6b8575",
      crateTop: "#a66c38",
      crateSide: "#70451f",
      crateBorder: "#cc8c52",
      accent: "#4ade80",
    },
    foundry: {
      floor: "#241d24",
      floorAlt: "#2b222b",
      grid: "rgba(251, 146, 60, 0.08)",
      wallTop: "#5c4a57",
      wallSide: "#382c35",
      wallBorder: "#7d6777",
      crateTop: "#b56d33",
      crateSide: "#7a4419",
      crateBorder: "#db9051",
      accent: "#fb923c",
    },
    citadel: {
      floor: "#181d2f",
      floorAlt: "#1d2338",
      grid: "rgba(192, 132, 252, 0.08)",
      wallTop: "#4a5178",
      wallSide: "#2c314d",
      wallBorder: "#6e77a8",
      crateTop: "#b07640",
      crateSide: "#754a22",
      crateBorder: "#d49960",
      accent: "#c084fc",
    },
    arctic: {
      floor: "#1b2a36",
      floorAlt: "#203240",
      grid: "rgba(125, 211, 252, 0.09)",
      wallTop: "#567085",
      wallSide: "#334757",
      wallBorder: "#7ea0ba",
      crateTop: "#b87f44",
      crateSide: "#7d5124",
      crateBorder: "#dea366",
      accent: "#22d3ee",
    },
  };

  // 8 well-spaced default perimeter spawns facing inward
  const PERIMETER_SPAWNS = [
    { x: 112, y: 112, angle: Math.atan2(360 - 112, 640 - 112) },
    { x: 1168, y: 608, angle: Math.atan2(360 - 608, 640 - 1168) },
    { x: 1168, y: 112, angle: Math.atan2(360 - 112, 640 - 1168) },
    { x: 112, y: 608, angle: Math.atan2(360 - 608, 640 - 112) },
    { x: 640, y: 92, angle: Math.PI / 2 },
    { x: 640, y: 628, angle: -Math.PI / 2 },
    { x: 112, y: 360, angle: 0 },
    { x: 1168, y: 360, angle: Math.PI },
  ];

  const MAPS = [
    {
      id: "bunker",
      name: "Bunker Cross",
      tagline: "Balanced cover & center crates",
      theme: THEMES.slate,
      walls: [
        // 4 L-shaped cover bunkers around center
        { x: 260, y: 170, w: 140, h: 32 },
        { x: 260, y: 170, w: 32, h: 120 },
        { x: 880, y: 170, w: 140, h: 32 },
        { x: 988, y: 170, w: 32, h: 120 },
        { x: 260, y: 518, w: 140, h: 32 },
        { x: 260, y: 430, w: 32, h: 120 },
        { x: 880, y: 518, w: 140, h: 32 },
        { x: 988, y: 430, w: 32, h: 120 },
        // Center steel pillars
        { x: 540, y: 336, w: 48, h: 48 },
        { x: 692, y: 336, w: 48, h: 48 },
        // Destructible crates around center & lanes
        { x: 616, y: 248, w: 48, h: 48, destructible: true },
        { x: 616, y: 424, w: 48, h: 48, destructible: true },
        { x: 430, y: 336, w: 48, h: 48, destructible: true },
        { x: 802, y: 336, w: 48, h: 48, destructible: true },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 640, y: 360 },
        { x: 350, y: 255 },
        { x: 930, y: 465 },
        { x: 930, y: 255 },
        { x: 350, y: 465 },
      ],
    },
    {
      id: "ricochet",
      name: "Ricochet Maze",
      tagline: "Bank shots around every corner",
      theme: THEMES.desert,
      walls: [
        // Staggered horizontal and vertical baffles
        { x: 220, y: 185, w: 220, h: 30 },
        { x: 840, y: 185, w: 220, h: 30 },
        { x: 220, y: 505, w: 220, h: 30 },
        { x: 840, y: 505, w: 220, h: 30 },
        // Mid vertical walls
        { x: 410, y: 280, w: 30, h: 160 },
        { x: 840, y: 280, w: 30, h: 160 },
        // Center horizontal divider with destructible wings
        { x: 560, y: 345, w: 160, h: 30 },
        { x: 492, y: 336, w: 48, h: 48, destructible: true },
        { x: 740, y: 336, w: 48, h: 48, destructible: true },
        { x: 616, y: 176, w: 48, h: 48, destructible: true },
        { x: 616, y: 496, w: 48, h: 48, destructible: true },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 640, y: 270 },
        { x: 640, y: 450 },
        { x: 280, y: 360 },
        { x: 1000, y: 360 },
      ],
    },
    {
      id: "courtyard",
      name: "Courtyard",
      tagline: "Open plaza with 4 corner forts",
      theme: THEMES.forest,
      walls: [
        // Corner fort walls (with open entry gaps)
        { x: 230, y: 195, w: 110, h: 28 },
        { x: 230, y: 195, w: 28, h: 90 },
        { x: 940, y: 195, w: 110, h: 28 },
        { x: 1022, y: 195, w: 28, h: 90 },
        { x: 230, y: 497, w: 110, h: 28 },
        { x: 230, y: 435, w: 28, h: 90 },
        { x: 940, y: 497, w: 110, h: 28 },
        { x: 1022, y: 435, w: 28, h: 90 },
        // Center diamond of destructible barricades
        { x: 616, y: 256, w: 48, h: 48, destructible: true },
        { x: 616, y: 416, w: 48, h: 48, destructible: true },
        { x: 520, y: 336, w: 48, h: 48, destructible: true },
        { x: 712, y: 336, w: 48, h: 48, destructible: true },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 640, y: 360 },
        { x: 300, y: 360 },
        { x: 980, y: 360 },
        { x: 640, y: 175 },
        { x: 640, y: 545 },
      ],
    },
    {
      id: "bridges",
      name: "Twin Bridges",
      tagline: "Chokepoints & breakable walls",
      theme: THEMES.arctic,
      walls: [
        // Central vertical barrier split into 3 segments with gaps
        { x: 624, y: 155, w: 32, h: 120 },
        { x: 624, y: 445, w: 32, h: 120 },
        // Breakable middle gate
        { x: 616, y: 336, w: 48, h: 48, destructible: true },
        // West and East cover blocks
        { x: 310, y: 220, w: 32, h: 110 },
        { x: 310, y: 390, w: 32, h: 110 },
        { x: 938, y: 220, w: 32, h: 110 },
        { x: 938, y: 390, w: 32, h: 110 },
        // Crates flanking the bridges
        { x: 460, y: 185, w: 48, h: 48, destructible: true },
        { x: 460, y: 487, w: 48, h: 48, destructible: true },
        { x: 772, y: 185, w: 48, h: 48, destructible: true },
        { x: 772, y: 487, w: 48, h: 48, destructible: true },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 465, y: 360 },
        { x: 815, y: 360 },
        { x: 640, y: 105 },
        { x: 640, y: 615 },
      ],
    },
    {
      id: "fortress",
      name: "Obsidian Citadel",
      tagline: "Breach the central vault for power-ups",
      theme: THEMES.citadel,
      walls: [
        // Central square vault with destructible doors on all 4 sides
        { x: 500, y: 220, w: 100, h: 28 },
        { x: 680, y: 220, w: 100, h: 28 },
        { x: 500, y: 472, w: 100, h: 28 },
        { x: 680, y: 472, w: 100, h: 28 },
        { x: 500, y: 220, w: 28, h: 100 },
        { x: 500, y: 400, w: 28, h: 100 },
        { x: 752, y: 220, w: 28, h: 100 },
        { x: 752, y: 400, w: 28, h: 100 },
        // 4 Vault doors (destructible)
        { x: 616, y: 210, w: 48, h: 48, destructible: true },
        { x: 616, y: 462, w: 48, h: 48, destructible: true },
        { x: 490, y: 336, w: 48, h: 48, destructible: true },
        { x: 742, y: 336, w: 48, h: 48, destructible: true },
        // Outer flank pillars
        { x: 250, y: 250, w: 44, h: 44 },
        { x: 250, y: 426, w: 44, h: 44 },
        { x: 986, y: 250, w: 44, h: 44 },
        { x: 986, y: 426, w: 44, h: 44 },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 640, y: 360 },
        { x: 272, y: 360 },
        { x: 1008, y: 360 },
      ],
    },
    {
      id: "foundry",
      name: "Steel Foundry",
      tagline: "Fast pillars & chaotic crossfire",
      theme: THEMES.foundry,
      walls: [
        // 6 symmetrical foundry pillars
        { x: 310, y: 205, w: 56, h: 56 },
        { x: 612, y: 205, w: 56, h: 56 },
        { x: 914, y: 205, w: 56, h: 56 },
        { x: 310, y: 459, w: 56, h: 56 },
        { x: 612, y: 459, w: 56, h: 56 },
        { x: 914, y: 459, w: 56, h: 56 },
        // Destructible crate clusters
        { x: 465, y: 336, w: 48, h: 48, destructible: true },
        { x: 767, y: 336, w: 48, h: 48, destructible: true },
        { x: 225, y: 336, w: 48, h: 48, destructible: true },
        { x: 1007, y: 336, w: 48, h: 48, destructible: true },
      ],
      spawns: PERIMETER_SPAWNS,
      powerupPads: [
        { x: 640, y: 360 },
        { x: 489, y: 233 },
        { x: 791, y: 487 },
        { x: 791, y: 233 },
        { x: 489, y: 487 },
      ],
    },
  ];

  function getMap(id) {
    return MAPS.find((m) => m.id === id) || MAPS[0];
  }

  function buildArena(mapId) {
    const def = getMap(mapId);
    let nextWid = 1;
    const borderWalls = [
      { id: "b1", x: 0, y: 0, w: W, h: BORDER, border: true, destructible: false, hp: 999, maxHp: 999 },
      { id: "b2", x: 0, y: H - BORDER, w: W, h: BORDER, border: true, destructible: false, hp: 999, maxHp: 999 },
      { id: "b3", x: 0, y: BORDER, w: BORDER, h: H - BORDER * 2, border: true, destructible: false, hp: 999, maxHp: 999 },
      { id: "b4", x: W - BORDER, y: BORDER, w: BORDER, h: H - BORDER * 2, border: true, destructible: false, hp: 999, maxHp: 999 },
    ];
    const obstacles = def.walls.map((o) => ({
      id: "w" + nextWid++,
      x: o.x,
      y: o.y,
      w: o.w,
      h: o.h,
      border: false,
      destructible: !!o.destructible,
      hp: o.destructible ? 2 : 999,
      maxHp: o.destructible ? 2 : 999,
    }));
    return {
      id: def.id,
      name: def.name,
      tagline: def.tagline,
      theme: def.theme,
      walls: borderWalls.concat(obstacles),
      spawns: def.spawns.map((s) => ({ ...s })),
      powerupPads: def.powerupPads.map((p) => ({ ...p })),
    };
  }

  return { W, H, BORDER, MAPS, THEMES, getMap, buildArena };
});
