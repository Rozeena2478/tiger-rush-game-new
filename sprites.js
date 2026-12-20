(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  class SpriteRenderer {
    drawElephant(ctx, cx, cy, dirX, dirY, walkPhase, isMoving, isSupport, hasRifle, jumpZ = 0) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      const facingLeft = dirX < -0.15;
      if (facingLeft) ctx.scale(-1, 1);

      const air = Math.max(0, jumpZ);
      const shadowShrink = Math.min(10, air * 0.28);

      // Ground shadow stays on ground
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.fillRect(-18 + shadowShrink * 0.5, 12, Math.max(14, 36 - shadowShrink), 8);

      ctx.translate(0, -Math.round(air));

      const bob = air > 1 ? -1.5 : isMoving ? Math.sin(walkPhase * 2) * 1.5 : Math.sin(walkPhase) * 0.5;
      const legA = air > 1 ? -3 : isMoving ? Math.sin(walkPhase * 2) * 3.5 : 0;
      const legB = air > 1 ? -2 : isMoving ? -Math.sin(walkPhase * 2) * 3.5 : 0;
      const trunkSway = Math.sin(walkPhase * 1.5) * 2;
      const earFlap = Math.sin(walkPhase * 1.2) * 1.5;

      // Tail
      px(ctx, -20, -2 + bob, 4, 3, "#49525c");
      px(ctx, -22, 1 + bob, 3, 5, "#2b3138");

      // Back legs
      px(ctx, -14, 4 + legB, 7, 12, "#4b5561");
      px(ctx, -14, 14 + legB, 7, 3, "#c9c4b5");
      px(ctx, 4, 4 + legA, 7, 12, "#4b5561");
      px(ctx, 4, 14 + legA, 7, 3, "#c9c4b5");

      // Elephant torso
      px(ctx, -17, -11 + bob, 31, 19, "#2d343d"); // outline
      px(ctx, -15, -9 + bob, 27, 15, "#6c7887");
      px(ctx, -13, -9 + bob, 23, 5, "#8593a3"); // top highlight

      // Front legs
      px(ctx, -11, 5 + legA, 7, 12, "#626e7d");
      px(ctx, -11, 15 + legA, 7, 3, "#ddd6c5");
      px(ctx, 7, 5 + legB, 7, 12, "#626e7d");
      px(ctx, 7, 15 + legB, 7, 3, "#ddd6c5");

      // Caparison blanket (Saffron/Gold for Lead Kumki, Teal/Cyan for Support)
      const clothMain = isSupport ? "#1d7a96" : "#c95b14";
      const clothTrim = isSupport ? "#7ce8ff" : "#ffd166";
      px(ctx, -11, -10 + bob, 18, 12, clothMain);
      px(ctx, -11, -10 + bob, 18, 2, clothTrim);
      px(ctx, -11, 0 + bob, 18, 2, clothTrim);
      px(ctx, -5, -7 + bob, 6, 5, clothTrim);

      // Elephant head
      px(ctx, 10, -14 + bob, 15, 16, "#2d343d");
      px(ctx, 11, -12 + bob, 13, 13, "#788596");
      px(ctx, 12, -12 + bob, 10, 4, "#92a0b2");

      // Kumki forehead markings
      px(ctx, 20, -11 + bob, 3, 2, isSupport ? "#7ce8ff" : "#ffd166");
      px(ctx, 21, -9 + bob, 2, 2, "#ff5c5c");

      // Animated ear
      px(ctx, 6 - earFlap * 0.5, -11 + bob, 7, 11, "#55606e");
      px(ctx, 7 - earFlap * 0.5, -9 + bob, 4, 7, "#826b73");

      // Eye
      px(ctx, 19, -7 + bob, 2, 2, "#14181f");
      px(ctx, 19, -8 + bob, 1, 1, "#ffffff");

      // Ivory tusk
      px(ctx, 21, -1 + bob, 7, 3, "#f7f3e3");
      px(ctx, 26, -3 + bob, 3, 3, "#fffdf5");

      // Trunk
      px(ctx, 22, -4 + bob, 4, 9, "#6c7887");
      px(ctx, 24 + trunkSway * 0.5, 4 + bob, 4, 6, "#626e7d");
      px(ctx, 26 + trunkSway, 9 + bob, 4, 3, "#55606e");

      // Forest Ranger riding visibly on top!
      const rb = bob;
      // Boots & legs
      px(ctx, -5, -13 + rb, 4, 5, "#3b2c1e");
      px(ctx, -1, -13 + rb, 4, 5, "#3b2c1e");
      // Khaki uniform torso
      px(ctx, -7, -22 + rb, 11, 10, "#243023"); // outline
      px(ctx, -6, -21 + rb, 9, 8, "#5d7c4c");
      px(ctx, -3, -21 + rb, 3, 8, "#72945e"); // highlight
      // Ranger belt
      px(ctx, -6, -15 + rb, 9, 2, "#4a311a");
      px(ctx, -2, -15 + rb, 2, 2, "#ffd166");
      // Head
      px(ctx, -5, -28 + rb, 7, 7, "#d89b6e");
      px(ctx, 0, -26 + rb, 2, 2, "#1b1d24"); // eye
      // Ranger Hat (wide-brim forest hat)
      px(ctx, -8, -30 + rb, 13, 3, "#3f5734");
      px(ctx, -6, -33 + rb, 9, 4, "#4e6b41");
      px(ctx, -6, -31 + rb, 9, 1, "#ffd166"); // badge band

      // Arm & Radio / Tranquilizer Rifle in Level 3
      if (hasRifle) {
        px(ctx, 1, -19 + rb, 9, 3, "#495866");
        px(ctx, 8, -20 + rb, 6, 2, "#44d17a"); // tranquilizer dart barrel
      } else {
        px(ctx, 2, -20 + rb, 4, 5, "#5d7c4c");
        px(ctx, 4, -23 + rb, 3, 4, "#242b33"); // forest radio
        px(ctx, 5, -25 + rb, 1, 3, "#ffcf4d"); // antenna
      }

      ctx.restore();
    }

    drawTiger(ctx, cx, cy, dirX, dirY, walkPhase, state, time) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));

      if (state === "SLEEPING") {
        // Gentle sleeping curled pose
        const breath = Math.sin(time * 2.5) * 0.8;
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fillRect(-16, 6, 32, 8);

        // Curled striped body
        px(ctx, -14, -5 - breath * 0.5, 28, 14, "#2a1608");
        px(ctx, -13, -4 - breath * 0.5, 26, 12, "#f07c19");
        px(ctx, -9, -4 - breath * 0.5, 3, 7, "#231710");
        px(ctx, -2, -4 - breath * 0.5, 3, 8, "#231710");
        px(ctx, 5, -3 - breath * 0.5, 3, 7, "#231710");
        // Head tucked on paws
        px(ctx, 6, -2, 11, 9, "#f58f29");
        px(ctx, 10, 3, 6, 4, "#f7f3e3");
        px(ctx, 12, 1, 3, 1, "#231710"); // closed peaceful eye
        px(ctx, 15, 4, 2, 2, "#e87a90"); // pink nose
        // Curled tail
        px(ctx, -17, 2, 5, 3, "#f07c19");
        px(ctx, -18, 0, 3, 3, "#231710");
        ctx.restore();
        return;
      }

      const facingLeft = dirX < -0.1;
      if (facingLeft) ctx.scale(-1, 1);

      const isMoving = state !== "EATING" && state !== "CURIOUS_PAUSE";
      const crouch = state === "EVASIVE" ? 2 : 0;
      const eatBob = state === "EATING" ? Math.abs(Math.sin(time * 9)) * 3 : 0;
      const stride = isMoving ? Math.sin(walkPhase * 2.6) * 4 : 0;
      const bodyBob = isMoving ? Math.abs(Math.sin(walkPhase * 2.6)) * 1.5 : 0;

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(-16, 8, 32, 7);

      // Tail swishing
      const tailWag = Math.sin(time * (state === "EVASIVE" ? 10 : 4)) * 3;
      px(ctx, -19, -4 + crouch + tailWag * 0.4, 6, 3, "#f07c19");
      px(ctx, -23, -6 + crouch + tailWag, 5, 3, "#231710");

      // Back legs
      px(ctx, -12, 3 - bodyBob, 5, 8, "#c95b0c");
      px(ctx, -12 - stride * 0.4, 8, 5, 3, "#f7f3e3");
      px(ctx, 4, 3 - bodyBob, 5, 8, "#c95b0c");

      // Main torso
      px(ctx, -14, -7 + crouch - bodyBob, 25, 12, "#2a1608");
      px(ctx, -13, -6 + crouch - bodyBob, 23, 10, "#f5821f");
      // White underbelly
      px(ctx, -9, 1 + crouch - bodyBob, 16, 3, "#f7f3e3");

      // Tiger stripes
      px(ctx, -10, -6 + crouch - bodyBob, 2, 7, "#231710");
      px(ctx, -5, -6 + crouch - bodyBob, 2, 8, "#231710");
      px(ctx, 0, -6 + crouch - bodyBob, 2, 7, "#231710");
      px(ctx, 5, -6 + crouch - bodyBob, 2, 6, "#231710");

      // Front legs
      px(ctx, -9 + stride * 0.5, 4 - bodyBob, 5, 8, "#f5821f");
      px(ctx, -9 + stride * 0.5, 10, 5, 2, "#f7f3e3");
      px(ctx, 6 - stride * 0.5, 4 - bodyBob, 5, 8, "#f5821f");
      px(ctx, 6 - stride * 0.5, 10, 5, 2, "#f7f3e3");

      // Head
      const hy = -10 + crouch - bodyBob + eatBob;
      px(ctx, 8, hy, 12, 11, "#2a1608");
      px(ctx, 9, hy + 1, 10, 9, "#f89228");
      // Ears
      px(ctx, 9, hy - 2, 3, 3, "#231710");
      px(ctx, 14, hy - 2, 3, 3, "#231710");
      // White cheeks & muzzle
      px(ctx, 13, hy + 6, 7, 4, "#f7f3e3");
      // Forehead stripes
      px(ctx, 11, hy + 2, 2, 3, "#231710");
      // Eye
      px(ctx, 15, hy + 3, 2, 2, "#14181f");
      px(ctx, 15, hy + 3, 1, 1, "#ffe46b");
      // Pink nose
      px(ctx, 18, hy + 6, 2, 2, "#e87a90");

      ctx.restore();
    }

    drawTigerStateIcon(ctx, cx, cy, iconType, time) {
      if (!iconType) return;
      const bob = Math.sin(time * 5) * 2;
      const x = Math.round(cx);
      const y = Math.round(cy - 28 + bob);

      // Pixel speech bubble
      px(ctx, x - 9, y - 9, 18, 15, "#101820");
      px(ctx, x - 8, y - 8, 16, 13, "#f4f1de");
      px(ctx, x - 2, y + 6, 4, 3, "#101820");
      px(ctx, x - 1, y + 5, 2, 3, "#f4f1de");

      if (iconType === "CURIOUS") {
        // '?' icon
        ctx.fillStyle = "#d97719";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("?", x, y + 2);
      } else if (iconType === "ALERT") {
        // '!' icon
        ctx.fillStyle = "#d92b2b";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("!", x, y + 2);
      } else if (iconType === "CALM") {
        // '~' icon
        ctx.fillStyle = "#1c9c6b";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText("~", x, y + 2);
      } else if (iconType === "LURED" || iconType === "EATING") {
        // Pixel meat/sniff icon
        px(ctx, x - 5, y - 4, 8, 6, "#c94242");
        px(ctx, x - 3, y - 2, 3, 2, "#f2b8b8");
        px(ctx, x + 2, y - 2, 4, 2, "#f4f1de");
      } else if (iconType === "SLEEPING") {
        ctx.fillStyle = "#3266a8";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("Zzz", x, y + 2);
      }
    }

    drawAutoRickshaw(ctx, x, y, w, h) {
      // Classic Chennai yellow-and-black auto-rickshaw
      px(ctx, x + 2, y + 6, w - 4, h - 8, "rgba(0,0,0,0.3)");
      px(ctx, x + 2, y + 2, w - 4, h - 6, "#1a1f26"); // outline
      px(ctx, x + 4, y + 4, w - 8, h - 10, "#f5b81d"); // yellow body
      px(ctx, x + 4, y + 4, w - 16, h - 16, "#242930"); // black canopy top
      px(ctx, x + w - 14, y + 7, 6, 8, "#72c4e8"); // windshield
      px(ctx, x + 4, y + h - 9, 7, 5, "#111"); // rear wheel
      px(ctx, x + w - 12, y + h - 9, 7, 5, "#111"); // front wheel
      px(ctx, x + w - 5, y + 10, 3, 4, "#fff2a6"); // headlight
    }

    drawScooter(ctx, x, y, w, h) {
      px(ctx, x + 3, y + 6, w - 6, h - 8, "rgba(0,0,0,0.28)");
      px(ctx, x + 4, y + 5, w - 8, h - 11, "#3d6b99");
      px(ctx, x + 8, y + 6, 10, 6, "#222933"); // seat
      px(ctx, x + w - 10, y + 2, 4, 8, "#b7c4d1"); // handlebars
      px(ctx, x + 5, y + h - 7, 6, 5, "#111");
      px(ctx, x + w - 11, y + h - 7, 6, 5, "#111");
    }

    drawTeaStall(ctx, x, y, w, h, time) {
      px(ctx, x + 2, y + 4, w - 2, h - 2, "rgba(0,0,0,0.32)");
      px(ctx, x, y, w, h - 4, "#4a3222"); // wooden counter
      px(ctx, x + 3, y + 10, w - 6, h - 16, "#754f34");
      // Striped red/white awning
      for (let i = 0; i < w; i += 8) {
        px(ctx, x + i, y, 4, 10, "#d93b3b");
        px(ctx, x + i + 4, y, 4, 10, "#f5f1e6");
      }
      // Kettle & steam
      px(ctx, x + 10, y + 14, 7, 6, "#c2ccd6");
      const steamY = (time * 12) % 8;
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(x + 12, y + 8 - steamY, 3, 3);
    }

    drawBusStop(ctx, x, y, w, h) {
      px(ctx, x + 2, y + 4, w - 2, h - 2, "rgba(0,0,0,0.3)");
      px(ctx, x, y, w, 12, "#24558a");
      px(ctx, x + 2, y + 2, w - 4, 3, "#ffd166");
      px(ctx, x + 4, y + 12, 4, h - 14, "#6f7d8c");
      px(ctx, x + w - 8, y + 12, 4, h - 14, "#6f7d8c");
      px(ctx, x + 10, y + h - 10, w - 20, 6, "#b8743b"); // bench
    }

    drawTree(ctx, x, y, w, h, time, variant) {
      const sway = Math.sin(time * 1.8 + x * 0.03) * 1.5;
      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x + 4, y + h - 10, w - 8, 10);
      // Trunk
      px(ctx, x + w * 0.38, y + h * 0.55, w * 0.24, h * 0.42, "#593a23");
      px(ctx, x + w * 0.42, y + h * 0.55, w * 0.08, h * 0.4, "#754f32");
      // Lush canopy layers
      const dark = variant % 2 === 0 ? "#1a4d2e" : "#1f5934";
      const mid = variant % 2 === 0 ? "#2d7a47" : "#32854d";
      const light = variant % 2 === 0 ? "#4ba35e" : "#5bb867";
      px(ctx, x + 2 + sway, y + 6, w - 4, h * 0.58, dark);
      px(ctx, x + 6 + sway, y + 2, w - 12, h * 0.5, mid);
      px(ctx, x + 10 + sway, y + 4, w - 20, h * 0.26, light);
    }

    drawRehabCentre(ctx, rect, gateOpenProgress, time, cageRect, cageDoorProgress = 0, rescueSafe = false) {
      const { x, y, w, h } = rect;
      // Enclosure ground
      px(ctx, x, y, w, h, "#2d4c35");
      px(ctx, x + 8, y + 8, w - 16, h - 16, "#375c40");

      // Fence border (leaving left-center entrance open)
      const gateY = y + h * 0.32;
      const gateH = h * 0.36;
      // Top, right, bottom walls
      px(ctx, x, y, w, 10, "#9e7b4f");
      px(ctx, x, y + h - 10, w, 10, "#9e7b4f");
      px(ctx, x + w - 10, y, 10, h, "#9e7b4f");
      // Left wall above and below gate
      px(ctx, x, y, 10, gateY - y, "#9e7b4f");
      px(ctx, x, gateY + gateH, 10, y + h - (gateY + gateH), "#9e7b4f");

      // Gate posts & swinging gate doors
      px(ctx, x - 2, gateY - 6, 14, 8, "#d9a441");
      px(ctx, x - 2, gateY + gateH - 2, 14, 8, "#d9a441");
      const swing = Math.min(1, Math.max(0, gateOpenProgress));
      const doorLen = gateH * 0.48;
      if (swing < 0.98) {
        const angle = swing * (Math.PI * 0.45);
        // Top leaf
        ctx.save();
        ctx.translate(x + 5, gateY);
        ctx.rotate(-angle);
        px(ctx, -2, 0, 5, doorLen, "#cfa55c");
        ctx.restore();
        // Bottom leaf
        ctx.save();
        ctx.translate(x + 5, gateY + gateH);
        ctx.rotate(angle);
        px(ctx, -2, -doorLen, 5, doorLen, "#cfa55c");
        ctx.restore();
      }

      // Medical tent inside enclosure
      const tx = x + w - 115;
      const ty = y + 26;
      px(ctx, tx, ty, 92, 62, "rgba(0,0,0,0.28)");
      px(ctx, tx, ty, 90, 56, "#e8e4d8");
      px(ctx, tx, ty, 90, 14, "#2c7a51");
      // Red cross wildlife emblem
      px(ctx, tx + 39, ty + 24, 12, 22, "#d93b3b");
      px(ctx, tx + 34, ty + 29, 22, 12, "#d93b3b");

      // Veterinary Transport / Rescue Cage pad (back & floor drawn behind tiger)
      if (cageRect) {
        const cx = cageRect.x;
        const cy = cageRect.y;
        const cw = cageRect.w;
        const ch = cageRect.h;

        // Shadow & concrete pad
        px(ctx, cx - 6, cy - 6, cw + 12, ch + 12, "#45505c");
        px(ctx, cx - 2, cy - 2, cw + 4, ch + 4, "#242c36");
        // Soft green straw/mat bed inside cage
        px(ctx, cx + 6, cy + 12, cw - 12, ch - 18, "#4c6b42");
        px(ctx, cx + 10, cy + 16, cw - 20, ch - 26, "#628754");

        // Back wall & roof frame of rescue cage
        px(ctx, cx, cy, cw, 10, "#7c8b99");
        px(ctx, cx + cw - 8, cy, 8, ch, "#637280");
        px(ctx, cx, cy + ch - 8, cw, 8, "#637280");
        // Vertical back bars
        for (let bx = cx + 14; bx < cx + cw - 10; bx += 14) {
          px(ctx, bx, cy + 4, 3, 10, "#b8c4d0");
        }
        // Label on cage roof
        ctx.fillStyle = rescueSafe ? "#5ef2a8" : "#ffd166";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(rescueSafe ? "CAGE SECURED" : "RESCUE CAGE", cx + cw * 0.5, cy - 9);
      }

      // Rescue Banner above enclosure (lights up when tiger is safely secured)
      const bannerW = rescueSafe ? 290 : 210;
      const bannerX = x + (w - bannerW) * 0.5;
      px(ctx, bannerX, y - 24, bannerW, 24, rescueSafe ? "#183b2b" : "#13222e");
      ctx.strokeStyle = rescueSafe ? "#5ef2a8" : "#ffd166";
      ctx.lineWidth = 2;
      ctx.strokeRect(bannerX, y - 24, bannerW, 24);
      ctx.fillStyle = rescueSafe ? "#5ef2a8" : "#ffd166";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        rescueSafe ? "TIGER SAFELY SECURED – RESCUE COMPLETE" : "VANDALUR REHAB CENTRE",
        bannerX + bannerW * 0.5,
        y - 8
      );

      // Warm lanterns
      const pulse = 0.28 + Math.sin(time * 4) * 0.06;
      ctx.fillStyle = `rgba(255, 210, 100, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x + 5, gateY - 6, 26, 0, Math.PI * 2);
      ctx.arc(x + 5, gateY + gateH + 2, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRescueCageDoor(ctx, cageRect, cageDoorProgress, rescueSafe, time) {
      if (!cageRect) return;
      const cx = cageRect.x;
      const cy = cageRect.y;
      const cw = cageRect.w;
      const ch = cageRect.h;

      // Left-front sliding steel gate door (slides down/across to lock shut)
      const closed = Math.min(1, Math.max(0, cageDoorProgress));
      if (closed > 0.02) {
        const doorH = Math.round((ch - 14) * closed);
        // Outer door frame on left entrance
        px(ctx, cx, cy + 8, 8, doorH, "#8f9eab");
        // Cross bars closing across the front
        for (let bx = cx + 10; bx < cx + cw - 8; bx += 14) {
          px(ctx, bx, cy + 8, 3, doorH, "#c5d1de");
        }
        // Horizontal lock rail
        px(ctx, cx, cy + 8 + Math.max(0, doorH - 5), cw - 4, 5, "#596875");
        if (closed >= 0.98) {
          // Gold/emerald lock latch
          px(ctx, cx + 2, cy + ch * 0.5 - 5, 8, 10, "#ffd166");
        }
      }

      // Green "SAFE" glow & checkmark badge once locked
      if (rescueSafe) {
        const glowAlpha = 0.2 + Math.sin(time * 6) * 0.08;
        ctx.fillStyle = `rgba(94, 242, 168, ${glowAlpha})`;
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, cy + ch * 0.5, 62, 0, Math.PI * 2);
        ctx.fill();

        const bx = cx + cw * 0.5;
        const by = cy - 30 + Math.sin(time * 4) * 2;
        px(ctx, bx - 30, by - 11, 60, 22, "#10281d");
        ctx.strokeStyle = "#5ef2a8";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 30, by - 11, 60, 22);
        ctx.fillStyle = "#5ef2a8";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("✓ SAFE", bx, by + 4);
      }
    }

    drawCollectible(ctx, item, time) {
      const bob = Math.sin(time * 4 + item.x * 0.05) * 2.5;
      const x = Math.round(item.x);
      const y = Math.round(item.y + bob);

      if (item.kind === "coin") {
        const spin = Math.abs(Math.cos(time * 5 + item.x * 0.1));
        const w = Math.max(4, Math.round(14 * spin));
        let main = "#ffd166";
        let rim = "#d97719";
        if (item.value === 25) {
          main = "#e6eef8";
          rim = "#5c88c4";
        } else if (item.value === 50) {
          main = "#ff8552";
          rim = "#9e2a2b";
        } else if (item.value >= 100) {
          main = "#5ef2a8";
          rim = "#168052";
        }

        // Glow for hidden bonus
        if (item.hidden) {
          ctx.fillStyle = "rgba(94, 242, 168, 0.24)";
          ctx.beginPath();
          ctx.arc(x, y, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        px(ctx, x - w / 2 - 1, y - 8, w + 2, 16, "#14181f");
        px(ctx, x - w / 2, y - 7, w, 14, rim);
        if (w > 5) {
          px(ctx, x - w / 2 + 2, y - 5, w - 4, 10, main);
        }
      } else if (item.kind === "bait") {
        ctx.fillStyle = "rgba(255, 130, 100, 0.22)";
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        px(ctx, x - 9, y - 7, 18, 14, "#1a1412");
        px(ctx, x - 8, y - 6, 16, 12, "#c93f3f");
        px(ctx, x - 4, y - 3, 6, 4, "#f5b8b8");
        px(ctx, x + 5, y - 3, 5, 4, "#f7f3e3"); // bone tip
      } else if (item.kind === "vetkit") {
        px(ctx, x - 10, y - 8, 20, 16, "#1a222b");
        px(ctx, x - 9, y - 7, 18, 14, "#f2efe9");
        px(ctx, x - 2, y - 5, 4, 10, "#d93b3b");
        px(ctx, x - 5, y - 2, 10, 4, "#d93b3b");
      } else if (item.kind === "radio") {
        px(ctx, x - 7, y - 8, 14, 16, "#1a222b");
        px(ctx, x - 6, y - 7, 12, 14, "#3b75a8");
        px(ctx, x + 2, y - 13, 2, 6, "#ffd166");
        px(ctx, x - 4, y - 4, 8, 4, "#7ce8ff");
      } else if (item.kind === "clue_prints") {
        // Fresh tiger paw prints glowing amber
        const alpha = 0.45 + Math.sin(time * 4) * 0.2;
        ctx.fillStyle = `rgba(255, 195, 70, ${alpha})`;
        ctx.beginPath();
        ctx.arc(item.x, item.y, 16, 0, Math.PI * 2);
        ctx.fill();
        px(ctx, item.x - 5, item.y, 10, 7, "#ffaa33");
        px(ctx, item.x - 7, item.y - 5, 3, 3, "#ffd166");
        px(ctx, item.x - 2, item.y - 7, 3, 3, "#ffd166");
        px(ctx, item.x + 3, item.y - 6, 3, 3, "#ffd166");
        px(ctx, item.x + 6, item.y - 2, 3, 3, "#ffd166");
      } else if (item.kind === "clue_cctv") {
        const pulse = 0.3 + Math.sin(time * 5) * 0.15;
        ctx.fillStyle = `rgba(92, 225, 230, ${pulse})`;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
        px(ctx, x - 9, y - 6, 16, 10, "#1d2733");
        px(ctx, x - 7, y - 4, 12, 6, "#5ce1e6");
        px(ctx, x + 5, y - 3, 4, 4, "#ff5c5c"); // recording light
      }
    }
  }

  TigerRush.sprites = new SpriteRenderer();
})();
