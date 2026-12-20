(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  function createLevel1() {
    const W = 2048;
    const H = 1152;
    const obstacles = [
      // Outer boundary walls
      { type: "wall", x: 0, y: 0, w: W, h: 40 },
      { type: "wall", x: 0, y: H - 40, w: W, h: 40 },
      { type: "wall", x: 0, y: 0, w: 40, h: H },
      // Right boundary has gate gap in center (y: 460..690)
      { type: "fence", x: W - 44, y: 40, w: 44, h: 420 },
      { type: "fence", x: W - 44, y: 690, w: 44, h: H - 730 },

      // Compound walls & urban blocks
      { type: "wall", x: 240, y: 120, w: 260, h: 44 },
      { type: "wall", x: 240, y: 920, w: 300, h: 44 },
      { type: "wall", x: 640, y: 310, w: 44, h: 240 },
      { type: "wall", x: 860, y: 660, w: 260, h: 44 },
      { type: "wall", x: 1120, y: 150, w: 240, h: 44 },
      { type: "wall", x: 1460, y: 180, w: 44, h: 170 },
      { type: "wall", x: 1560, y: 840, w: 260, h: 44 },

      // Parked auto-rickshaws & scooters
      { type: "auto", x: 420, y: 390, w: 68, h: 44 },
      { type: "auto", x: 760, y: 180, w: 68, h: 44 },
      { type: "auto", x: 1210, y: 500, w: 68, h: 44 },
      { type: "auto", x: 1620, y: 240, w: 68, h: 44 },
      { type: "scooter", x: 350, y: 680, w: 44, h: 30 },
      { type: "scooter", x: 1020, y: 860, w: 44, h: 30 },
      { type: "scooter", x: 1380, y: 260, w: 44, h: 30 },

      // Tea stalls & bus stop
      { type: "teastall", x: 520, y: 740, w: 92, h: 52 },
      { type: "teastall", x: 1260, y: 760, w: 92, h: 52 },
      { type: "busstop", x: 830, y: 430, w: 112, h: 46 },

      // Caution cones
      { type: "cone", x: 600, y: 580, w: 24, h: 24 },
      { type: "cone", x: 960, y: 290, w: 24, h: 24 },
      { type: "cone", x: 1520, y: 615, w: 24, h: 24 },

      // Transition trees near forest perimeter
      { type: "tree", x: 1740, y: 90, w: 66, h: 74, variant: 0 },
      { type: "tree", x: 1840, y: 220, w: 68, h: 76, variant: 1 },
      { type: "tree", x: 1760, y: 930, w: 66, h: 74, variant: 0 },
      { type: "tree", x: 1870, y: 780, w: 68, h: 76, variant: 1 }
    ];

    const tallGrass = [
      { x: 1620, y: 120, w: 150, h: 100 },
      { x: 1660, y: 690, w: 170, h: 120 },
      { x: 1810, y: 360, w: 140, h: 90 }
    ];

    const streetlights = [
      { x: 220, y: 330 },
      { x: 620, y: 330 },
      { x: 1060, y: 330 },
      { x: 1440, y: 330 },
      { x: 460, y: 650 },
      { x: 1160, y: 650 }
    ];

    const collectibles = [
      // Clues (only 2 required; 4 total available along the eastward avenue & outskirts)
      { id: "c1", kind: "clue_prints", x: 290, y: 510, label: "TIGER PAWPRINTS" },
      { id: "c2", kind: "clue_cctv", x: 890, y: 380, label: "CCTV SIGHTING" },
      { id: "c3", kind: "clue_prints", x: 1240, y: 580, label: "FRESH TRACKS" },
      { id: "c4", kind: "clue_cctv", x: 1680, y: 555, label: "FOREST GATE TRAIL" },

      // Supplies (only 2 required; 4 total available)
      { id: "s1", kind: "vetkit", x: 520, y: 460, label: "VET KIT" },
      { id: "s2", kind: "bait", x: 960, y: 565, label: "MEAT BAIT +1" },
      { id: "s3", kind: "radio", x: 1380, y: 440, label: "RANGER RADIO" },
      { id: "s4", kind: "bait", x: 1640, y: 650, label: "MEAT BAIT +1" },

      // Coins guiding cleanly east toward the forest gate
      { kind: "coin", value: 10, x: 240, y: 490 },
      { kind: "coin", value: 10, x: 400, y: 510 },
      { kind: "coin", value: 25, x: 690, y: 520 },
      { kind: "coin", value: 25, x: 810, y: 540 },
      { kind: "coin", value: 25, x: 1090, y: 510 },
      { kind: "coin", value: 25, x: 1350, y: 530 },
      { kind: "coin", value: 50, x: 1560, y: 555 },
      { kind: "coin", value: 50, x: 1810, y: 570 },

      // Optional side-street coins for high-score hunters
      { kind: "coin", value: 25, x: 420, y: 240 },
      { kind: "coin", value: 25, x: 740, y: 740 },
      { kind: "coin", value: 50, x: 1360, y: 700 },

      // Optional hidden bonus coins (+100)
      { kind: "coin", value: 100, hidden: true, x: 120, y: 1010 },
      { kind: "coin", value: 100, hidden: true, x: 1300, y: 90 }
    ];

    return {
      index: 1,
      name: "LEVEL 1 – CITY PERIMETER",
      subtitle: "TRACK & PREPARE",
      width: W,
      height: H,
      theme: "city",
      playerStart: { x: 140, y: 540 },
      tigerStart: null,
      gateRect: { x: W - 54, y: 460, w: 54, h: 230 },
      obstacles,
      tallGrass,
      mudPuddles: [{ x: 1700, y: 410, w: 96, h: 52 }],
      stream: null,
      bridges: [],
      shallowCrossings: [],
      streetlights,
      collectibles,
      requiredClues: 2,
      requiredSupplies: 2
    };
  }

  function createForestDecorations(W, H, seedOffset) {
    const decorations = [];
    const flowerColors = ["#ffd166", "#ff7eb6", "#7ce8ff", "#fff4c9"];
    for (let i = 0; i < 42; i++) {
      const x = 90 + ((i * 193 + seedOffset * 47) % (W - 260));
      const y = 75 + ((i * 137 + seedOffset * 83) % (H - 150));
      if (x > 1600 && y > 310 && y < 830) continue; // keep rehab pad clear
      decorations.push({
        kind: i % 3 === 0 ? "bush" : "flower",
        x,
        y,
        color: flowerColors[i % flowerColors.length]
      });
    }
    return decorations;
  }

  function createLevel2() {
    const W = 2048;
    const H = 1152;

    const obstacles = [
      { type: "wall", x: 0, y: 0, w: W, h: 36 },
      { type: "wall", x: 0, y: H - 36, w: W, h: 36 },
      { type: "wall", x: 0, y: 0, w: 36, h: H },
      { type: "wall", x: W - 36, y: 0, w: 36, h: H },

      // Dense forest trees & rocks with wide open clearings (no logs or river blocks)
      { type: "tree", x: 260, y: 150, w: 72, h: 80, variant: 0 },
      { type: "tree", x: 320, y: 760, w: 72, h: 80, variant: 1 },
      { type: "tree", x: 540, y: 360, w: 76, h: 84, variant: 0 },
      { type: "tree", x: 640, y: 680, w: 72, h: 80, variant: 1 },
      { type: "tree", x: 820, y: 140, w: 74, h: 82, variant: 1 },
      { type: "tree", x: 840, y: 900, w: 74, h: 82, variant: 0 },
      { type: "tree", x: 1220, y: 170, w: 76, h: 84, variant: 0 },
      { type: "tree", x: 1240, y: 620, w: 74, h: 82, variant: 1 },
      { type: "tree", x: 1500, y: 370, w: 76, h: 84, variant: 1 },
      { type: "tree", x: 1560, y: 860, w: 74, h: 82, variant: 0 },
      { type: "tree", x: 1790, y: 180, w: 76, h: 84, variant: 0 },
      { type: "tree", x: 1810, y: 680, w: 76, h: 84, variant: 1 },

      { type: "rock", x: 430, y: 540, w: 48, h: 38 },
      { type: "rock", x: 1380, y: 490, w: 54, h: 42 },
      { type: "rock", x: 1680, y: 520, w: 50, h: 40 }
    ];

    const tallGrass = [
      { x: 240, y: 360, w: 180, h: 130 },
      { x: 520, y: 150, w: 190, h: 130 },
      { x: 560, y: 840, w: 210, h: 140 },
      { x: 1180, y: 360, w: 190, h: 150 },
      { x: 1450, y: 120, w: 220, h: 140 },
      { x: 1640, y: 740, w: 190, h: 140 }
    ];

    const mudPuddles = [
      { x: 410, y: 270, w: 90, h: 48 },
      { x: 860, y: 640, w: 100, h: 52 },
      { x: 1480, y: 660, w: 95, h: 50 }
    ];

    const collectibles = [
      { kind: "bait", x: 460, y: 440, label: "MEAT BAIT +1" },
      { kind: "bait", x: 1310, y: 310, label: "MEAT BAIT +1" },
      { kind: "coin", value: 10, x: 240, y: 560 },
      { kind: "coin", value: 25, x: 490, y: 640 },
      { kind: "coin", value: 25, x: 760, y: 300 },
      { kind: "coin", value: 25, x: 1065, y: 288 },
      { kind: "coin", value: 25, x: 1065, y: 838 },
      { kind: "coin", value: 50, x: 1340, y: 720 },
      { kind: "coin", value: 50, x: 1620, y: 310 },
      { kind: "coin", value: 25, x: 1860, y: 470 },

      // Hidden bonus coins (+100)
      { kind: "coin", value: 100, hidden: true, x: 120, y: 120 },
      { kind: "coin", value: 100, hidden: true, x: 1910, y: 1020 }
    ];

    return {
      index: 2,
      name: "LEVEL 2 – FOREST TRACKING",
      subtitle: "OUTSMART & CALM",
      width: W,
      height: H,
      theme: "forest",
      playerStart: { x: 130, y: 560 },
      tigerStart: { x: 890, y: 510 },
      gateRect: null,
      obstacles,
      tallGrass,
      mudPuddles,
      stream: null,
      bridges: [],
      shallowCrossings: [],
      dirtPaths: [
        { x: 1020, y: 140, w: 90, h: 870 }
      ],
      decorations: createForestDecorations(W, H, 2),
      streetlights: [],
      collectibles
    };
  }

  function createLevel3() {
    const W = 2048;
    const H = 1152;

    const rehabRect = { x: 1640, y: 340, w: 350, h: 460 };
    const cageRect = { x: rehabRect.x + 112, y: rehabRect.y + 186, w: 108, h: 74 };

    const obstacles = [
      { type: "wall", x: 0, y: 0, w: W, h: 36 },
      { type: "wall", x: 0, y: H - 36, w: W, h: 36 },
      { type: "wall", x: 0, y: 0, w: 36, h: H },
      { type: "wall", x: W - 36, y: 0, w: 36, h: H },

      // Rehab enclosure fence colliders (gate is on left side y: 487..653)
      { type: "fence", x: rehabRect.x, y: rehabRect.y, w: rehabRect.w, h: 14 },
      { type: "fence", x: rehabRect.x, y: rehabRect.y + rehabRect.h - 14, w: rehabRect.w, h: 14 },
      { type: "fence", x: rehabRect.x + rehabRect.w - 14, y: rehabRect.y, w: 14, h: rehabRect.h },
      { type: "fence", x: rehabRect.x, y: rehabRect.y, w: 14, h: rehabRect.h * 0.32 },
      { type: "fence", x: rehabRect.x, y: rehabRect.y + rehabRect.h * 0.68, w: 14, h: rehabRect.h * 0.32 },

      // Forest trees & cover rocks with wide navigable clearings (zero logs or rivers)
      { type: "tree", x: 220, y: 150, w: 72, h: 80, variant: 0 },
      { type: "tree", x: 260, y: 830, w: 72, h: 80, variant: 1 },
      { type: "tree", x: 480, y: 340, w: 74, h: 82, variant: 0 },
      { type: "tree", x: 520, y: 710, w: 72, h: 80, variant: 1 },
      { type: "tree", x: 980, y: 140, w: 74, h: 82, variant: 1 },
      { type: "tree", x: 1020, y: 870, w: 74, h: 82, variant: 0 },
      { type: "tree", x: 1260, y: 330, w: 74, h: 82, variant: 0 },
      { type: "tree", x: 1300, y: 720, w: 72, h: 80, variant: 1 },

      { type: "rock", x: 380, y: 540, w: 46, h: 36 },
      { type: "rock", x: 1120, y: 530, w: 48, h: 38 }
    ];

    const tallGrass = [
      { x: 340, y: 220, w: 170, h: 130 },
      { x: 940, y: 340, w: 180, h: 140 },
      { x: 1140, y: 690, w: 180, h: 130 },
      { x: 1420, y: 460, w: 150, h: 140 }
    ];

    const mudPuddles = [
      { x: 610, y: 250, w: 90, h: 46 },
      { x: 1200, y: 180, w: 96, h: 50 }
    ];

    const collectibles = [
      { kind: "bait", x: 310, y: 430, label: "MEAT BAIT +1" },
      { kind: "bait", x: 1050, y: 620, label: "MEAT BAIT +1" },
      { kind: "coin", value: 25, x: 240, y: 560 },
      { kind: "coin", value: 25, x: 560, y: 520 },
      { kind: "coin", value: 50, x: 800, y: 540 },
      { kind: "coin", value: 50, x: 1180, y: 420 },
      { kind: "coin", value: 50, x: 1490, y: 580 },

      // Hidden bonus coins (+100)
      { kind: "coin", value: 100, hidden: true, x: 110, y: 1020 },
      { kind: "coin", value: 100, hidden: true, x: 1860, y: 160 }
    ];

    return {
      index: 3,
      name: "LEVEL 3 – THE REHABILITATION RESCUE",
      subtitle: "DART & ESCORT",
      width: W,
      height: H,
      theme: "rehab",
      playerStart: { x: 140, y: 560 },
      tigerStart: { x: 1060, y: 490 },
      supportStart: { x: 140, y: 250 },
      rehabRect,
      cageRect,
      rehabGateZone: { x: rehabRect.x - 16, y: rehabRect.y + rehabRect.h * 0.32, w: 120, h: rehabRect.h * 0.36 },
      rehabGoalPoint: { x: cageRect.x + cageRect.w * 0.5, y: cageRect.y + cageRect.h * 0.5 },
      obstacles,
      tallGrass,
      mudPuddles,
      stream: null,
      bridges: [],
      shallowCrossings: [],
      dirtPaths: [
        { x: 755, y: 140, w: 96, h: 870 }
      ],
      decorations: createForestDecorations(W, H, 5),
      streetlights: [],
      collectibles
    };
  }

  class LevelRenderer {
    drawTerrain(ctx, level, camX, camY, viewW, viewH, time, gateOpenProgress, cageDoorProgress = 0, rescueSafe = false) {
      // Base ground fill
      if (level.theme === "city") {
        ctx.fillStyle = "#3a404a"; // city asphalt
        ctx.fillRect(0, 0, level.width, level.height);

        // Main avenue asphalt & lane markings
        ctx.fillStyle = "#2d323b";
        ctx.fillRect(40, 350, 1520, 280);

        // Sidewalks
        ctx.fillStyle = "#6e737b";
        ctx.fillRect(40, 330, 1520, 22);
        ctx.fillRect(40, 628, 1520, 22);

        // Dashed white lane line
        ctx.fillStyle = "#d9d4c5";
        for (let lx = 60; lx < 1520; lx += 64) {
          ctx.fillRect(lx, 488, 34, 6);
        }

        // Urban fringe dirt & grass transition on east side
        ctx.fillStyle = "#4d593e";
        ctx.fillRect(1540, 40, 508, level.height - 80);
        ctx.fillStyle = "#386b42";
        ctx.fillRect(1660, 40, 388, level.height - 80);

        // Dirt trail toward forest gate
        ctx.fillStyle = "#8a6d4b";
        ctx.fillRect(1500, 470, 510, 200);
      } else {
        // Lush reserve forest floor
        ctx.fillStyle = "#295434";
        ctx.fillRect(0, 0, level.width, level.height);

        // Subtle pixel grass texture tiles
        ctx.fillStyle = "#2f613b";
        const startX = Math.max(0, Math.floor(camX / 64) * 64);
        const endX = Math.min(level.width, camX + viewW + 64);
        const startY = Math.max(0, Math.floor(camY / 64) * 64);
        const endY = Math.min(level.height, camY + viewH + 64);
        for (let gx = startX; gx < endX; gx += 64) {
          for (let gy = startY; gy < endY; gy += 64) {
            if (((gx + gy) / 64) % 2 === 0) {
              ctx.fillRect(gx + 6, gy + 8, 22, 14);
              ctx.fillRect(gx + 38, gy + 40, 14, 10);
            }
          }
        }

        // Winding forest dirt trail
        ctx.fillStyle = "#7a5e3e";
        ctx.fillRect(40, 490, level.width - 120, 120);
        ctx.fillStyle = "#8c6d49";
        ctx.fillRect(40, 515, level.width - 160, 70);

        // Open cross-clearing dirt paths (replacing former river zones)
        if (level.dirtPaths) {
          for (const dp of level.dirtPaths) {
            ctx.fillStyle = "#7a5e3e";
            ctx.fillRect(dp.x, dp.y, dp.w, dp.h);
            ctx.fillStyle = "#8c6d49";
            ctx.fillRect(dp.x + 14, dp.y + 10, dp.w - 28, dp.h - 20);
          }
        }
      }

      // Non-blocking decorative flowers & small fern bushes
      if (level.decorations) {
        for (const dec of level.decorations) {
          if (dec.kind === "bush") {
            ctx.fillStyle = "#224a2b";
            ctx.fillRect(dec.x - 10, dec.y - 6, 20, 12);
            ctx.fillStyle = "#3c8549";
            ctx.fillRect(dec.x - 8, dec.y - 8, 16, 10);
            ctx.fillStyle = "#62b55c";
            ctx.fillRect(dec.x - 5, dec.y - 7, 10, 5);
          } else {
            ctx.fillStyle = "#387842";
            ctx.fillRect(dec.x - 3, dec.y, 6, 4);
            ctx.fillStyle = dec.color;
            ctx.fillRect(dec.x - 2, dec.y - 3, 4, 4);
          }
        }
      }

      // Mud puddles
      for (const m of level.mudPuddles) {
        ctx.fillStyle = "#4d3826";
        ctx.fillRect(m.x, m.y, m.w, m.h);
        ctx.fillStyle = "#614732";
        ctx.fillRect(m.x + 8, m.y + 8, m.w - 16, m.h - 16);
      }

      // Flowing stream & wooden bridges
      if (level.stream) {
        const s = level.stream;
        ctx.fillStyle = "#215a7d";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#327fa8";
        ctx.fillRect(s.x + 8, s.y, s.w - 16, s.h);
        // Animated water ripples
        ctx.fillStyle = "#7ce8ff";
        const offset = (time * 42) % 48;
        for (let ry = s.y + offset; ry < s.y + s.h - 16; ry += 48) {
          ctx.fillRect(s.x + 18, ry, 6, 16);
          ctx.fillRect(s.x + s.w - 28, ry + 18, 6, 14);
        }
      }

      for (const b of level.bridges) {
        ctx.fillStyle = "#3a2515";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        for (let px = b.x + 4; px < b.x + b.w - 4; px += 12) {
          ctx.fillStyle = "#8c5c32";
          ctx.fillRect(px, b.y + 4, 9, b.h - 8);
          ctx.fillStyle = "#a67142";
          ctx.fillRect(px + 2, b.y + 6, 5, b.h - 12);
        }
        // Bridge rails
        ctx.fillStyle = "#59381e";
        ctx.fillRect(b.x, b.y, b.w, 6);
        ctx.fillRect(b.x, b.y + b.h - 6, b.w, 6);
      }

      // Shallow stepping-stone river crossings
      if (level.shallowCrossings) {
        for (const sc of level.shallowCrossings) {
          ctx.fillStyle = "#4895b8";
          ctx.fillRect(sc.x + 6, sc.y, sc.w - 12, sc.h);
          for (let sy = sc.y + 8; sy < sc.y + sc.h - 12; sy += 22) {
            for (let sx = sc.x + 10; sx < sc.x + sc.w - 16; sx += 24) {
              ctx.fillStyle = "#5c6670";
              ctx.fillRect(sx, sy, 16, 12);
              ctx.fillStyle = "#8d99a6";
              ctx.fillRect(sx + 2, sy + 2, 12, 7);
            }
          }
        }
      }

      // Tall grass patches (swaying blades)
      for (const g of level.tallGrass) {
        ctx.fillStyle = "#234a2b";
        ctx.fillRect(g.x, g.y, g.w, g.h);
        const sway = Math.sin(time * 3 + g.x * 0.02) * 3;
        for (let gx = g.x + 6; gx < g.x + g.w - 8; gx += 16) {
          for (let gy = g.y + 8; gy < g.y + g.h - 8; gy += 18) {
            ctx.fillStyle = "#3e8749";
            ctx.fillRect(gx + sway * 0.5, gy, 4, 10);
            ctx.fillStyle = "#62b55c";
            ctx.fillRect(gx + 5 + sway, gy - 2, 3, 10);
          }
        }
      }

      // Rehabilitation Centre in Level 3
      if (level.rehabRect) {
        TigerRush.sprites.drawRehabCentre(
          ctx,
          level.rehabRect,
          gateOpenProgress,
          time,
          level.cageRect,
          cageDoorProgress,
          rescueSafe
        );
      }

      // Level 1 Forest Exit Gate indicator
      if (level.gateRect) {
        const gr = level.gateRect;
        if (gateOpenProgress >= 0.9) {
          const glow = 0.25 + Math.sin(time * 5) * 0.1;
          ctx.fillStyle = `rgba(94, 242, 168, ${glow})`;
          ctx.fillRect(gr.x - 18, gr.y, gr.w + 18, gr.h);
          ctx.fillStyle = "#5ef2a8";
          ctx.font = "bold 12px monospace";
          ctx.textAlign = "center";
          ctx.fillText("FOREST TRAIL ->", gr.x - 36, gr.y + gr.h / 2);
        } else {
          ctx.fillStyle = "#a85c32";
          ctx.fillRect(gr.x + 14, gr.y, 12, gr.h);
          ctx.fillStyle = "#ffcf4d";
          ctx.fillRect(gr.x + 10, gr.y + gr.h / 2 - 14, 20, 28);
        }
      }
    }

    drawProps(ctx, level, time) {
      for (const o of level.obstacles) {
        if (o.invisible) continue;
        if (o.type === "wall") {
          ctx.fillStyle = "#544d47";
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = "#7a7067";
          ctx.fillRect(o.x, o.y, o.w, 6);
          ctx.fillStyle = "#3b3530";
          ctx.fillRect(o.x, o.y + o.h - 4, o.w, 4);
        } else if (o.type === "fence") {
          ctx.fillStyle = "#8c693b";
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = "#bfa065";
          ctx.fillRect(o.x + 2, o.y + 2, Math.max(4, o.w - 4), Math.max(4, o.h - 4));
        } else if (o.type === "auto") {
          TigerRush.sprites.drawAutoRickshaw(ctx, o.x, o.y, o.w, o.h);
        } else if (o.type === "scooter") {
          TigerRush.sprites.drawScooter(ctx, o.x, o.y, o.w, o.h);
        } else if (o.type === "teastall") {
          TigerRush.sprites.drawTeaStall(ctx, o.x, o.y, o.w, o.h, time);
        } else if (o.type === "busstop") {
          TigerRush.sprites.drawBusStop(ctx, o.x, o.y, o.w, o.h);
        } else if (o.type === "cone") {
          ctx.fillStyle = "#d95b16";
          ctx.fillRect(o.x + 4, o.y + 4, 16, 16);
          ctx.fillStyle = "#f4f1de";
          ctx.fillRect(o.x + 6, o.y + 9, 12, 4);
        } else if (o.type === "tree") {
          TigerRush.sprites.drawTree(ctx, o.x, o.y, o.w, o.h, time, o.variant || 0);
        } else if (o.type === "rock") {
          ctx.fillStyle = "#4d5661";
          ctx.fillRect(o.x + 4, o.y + 4, o.w - 8, o.h - 6);
          ctx.fillStyle = "#707c8a";
          ctx.fillRect(o.x + 8, o.y + 6, o.w - 18, o.h - 16);
        } else if (o.type === "log") {
          ctx.fillStyle = "#59381e";
          ctx.fillRect(o.x, o.y + 4, o.w, o.h - 8);
          ctx.fillStyle = "#7a5130";
          ctx.fillRect(o.x + 4, o.y + 6, o.w - 8, 8);
        }
      }

      // Streetlights warm dusk glow in Level 1
      for (const s of level.streetlights) {
        ctx.fillStyle = "#2b333d";
        ctx.fillRect(s.x - 3, s.y - 34, 6, 36);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(s.x - 5, s.y - 38, 10, 6);
        ctx.fillStyle = "rgba(255, 209, 102, 0.14)";
        ctx.beginPath();
        ctx.arc(s.x, s.y - 20, 46, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  TigerRush.createLevel = function (index) {
    if (index === 1) return createLevel1();
    if (index === 2) return createLevel2();
    return createLevel3();
  };
  TigerRush.levelRenderer = new LevelRenderer();
})();
