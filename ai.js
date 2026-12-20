(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  class TigerAI {
    constructor(x, y, initialStress) {
      this.x = x;
      this.y = y;
      this.radius = 15;
      this.dirX = -1;
      this.dirY = 0;
      this.walkPhase = 0;

      this.stress = initialStress; // 0..100
      this.state = "CURIOUS"; // CURIOUS, CURIOUS_PAUSE, CALM, EVASIVE, LURED, EATING, SLEEPING
      this.iconType = "CURIOUS";
      this.stateTimer = 2.0;
      this.sniffedBaitId = null;
      this.eatingBait = null;
      this.eatAudioTimer = 0;
      this.headingAngle = Math.PI;
      this.coverTarget = null;
    }

    getStateIcon() {
      if (this.state === "SLEEPING") return "SLEEPING";
      if (this.state === "LURED" || this.state === "EATING") return "LURED";
      if (this.state === "EVASIVE" || this.stress >= 55) return "ALERT";
      if (this.state === "CURIOUS" || this.state === "CURIOUS_PAUSE") return "CURIOUS";
      return "CALM";
    }

    findBestCoverPoint(player, level) {
      let best = null;
      let bestScore = -Infinity;
      const candidates = [];

      for (const g of level.tallGrass) {
        candidates.push({ x: g.x + g.w * 0.5, y: g.y + g.h * 0.5, isGrass: true });
      }
      // Also consider corners/spots away from player
      const spots = [
        { x: 260, y: 200 },
        { x: 260, y: 940 },
        { x: 1065, y: 288 }, // bridge N
        { x: 1065, y: 838 }, // bridge S
        { x: 1750, y: 240 },
        { x: 1750, y: 920 }
      ];
      for (const s of spots) {
        if (!TigerRush.physics.isBlocked(s.x, s.y, this.radius, level)) {
          candidates.push({ x: s.x, y: s.y, isGrass: false });
        }
      }

      for (const c of candidates) {
        const distPlayer = Math.hypot(c.x - player.x, c.y - player.y);
        const distSelf = Math.hypot(c.x - this.x, c.y - this.y);
        if (distSelf < 45) continue;
        const losHidden = !TigerRush.physics.hasLineOfSight(player.x, player.y, c.x, c.y, level);
        let score = distPlayer * 0.9 - distSelf * 0.35;
        if (losHidden) score += 240;
        if (c.isGrass) score += 120;
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
      return best;
    }

    steerToward(tx, ty, speed, dt, level) {
      const desiredAngle = Math.atan2(ty - this.y, tx - this.x);
      let bestAngle = desiredAngle;
      let bestScore = -Infinity;
      const stepCheck = 26;

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const cx = this.x + Math.cos(a) * stepCheck;
        const cy = this.y + Math.sin(a) * stepCheck;
        if (TigerRush.physics.isBlocked(cx, cy, this.radius, level)) continue;
        if (level.rehabRect && this.state !== "SLEEPING" && TigerRush.physics.pointInRect(cx, cy, level.rehabRect)) {
          continue;
        }

        const cx2 = this.x + Math.cos(a) * (stepCheck * 1.9);
        const cy2 = this.y + Math.sin(a) * (stepCheck * 1.9);
        const farClear = !TigerRush.physics.isBlocked(cx2, cy2, this.radius, level);

        const diffDesired = Math.abs(Math.atan2(Math.sin(a - desiredAngle), Math.cos(a - desiredAngle)));
        const diffPrev = Math.abs(Math.atan2(Math.sin(a - this.headingAngle), Math.cos(a - this.headingAngle)));

        let score = (Math.PI - diffDesired) * 2.2 + (Math.PI - diffPrev) * 0.65;
        if (farClear) score += 1.4;
        if (score > bestScore) {
          bestScore = score;
          bestAngle = a;
        }
      }

      this.headingAngle = bestAngle;
      const vx = Math.cos(bestAngle) * speed;
      const vy = Math.sin(bestAngle) * speed;
      TigerRush.physics.moveCircle(this, vx * dt, vy * dt, level);

      if (Math.abs(vx) > 2 || Math.abs(vy) > 2) {
        const len = Math.hypot(vx, vy);
        this.dirX = vx / len;
        this.dirY = vy / len;
        this.walkPhase += dt * (speed / 34);
      }
    }

    routeAcrossStream(tx, ty, level) {
      if (!level.stream) return { tx, ty };
      const streamMid = level.stream.x + level.stream.w * 0.5;
      if (Math.sign(this.x - streamMid) === Math.sign(tx - streamMid)) {
        return { tx, ty };
      }
      const crossings = [...level.bridges, ...(level.shallowCrossings || [])];
      let best = crossings[0];
      let minD = Infinity;
      for (const c of crossings) {
        const cx = c.x + c.w * 0.5;
        const cy = c.y + c.h * 0.5;
        const d = Math.hypot(cx - this.x, cy - this.y) + Math.hypot(tx - cx, ty - cy) * 0.4;
        if (d < minD) {
          minD = d;
          best = c;
        }
      }
      if (best && Math.abs(this.x - (best.x + best.w * 0.5)) > 42) {
        return { tx: best.x + best.w * 0.5, ty: best.y + best.h * 0.5 };
      }
      return { tx, ty };
    }

    update(dt, player, baits, level, game) {
      if (this.state === "SLEEPING") {
        this.iconType = "SLEEPING";
        return;
      }

      const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);
      const hasLOS = TigerRush.physics.hasLineOfSight(player.x, player.y, this.x, this.y, level);
      const inGrass = TigerRush.physics.isInTallGrass(this.x, this.y, level);

      // 1. Stress simulation based on distance & cover
      if (this.state !== "EATING") {
        if (distToPlayer < 82) {
          this.stress += 20 * dt;
        } else if (distToPlayer < 126 && hasLOS) {
          this.stress += 10 * dt;
        } else if (distToPlayer > 180 && (inGrass || !hasLOS)) {
          this.stress -= 2.2 * dt;
        }
      }

      // 2. Check for Meat Bait within each bait's smell/detection radius
      let nearestBait = null;
      let nearestBaitDist = Infinity;
      for (const b of baits) {
        if (b.consumed) continue;
        const d = Math.hypot(b.x - this.x, b.y - this.y);
        if (d < b.smellRadius && d < nearestBaitDist) {
          nearestBaitDist = d;
          nearestBait = b;
        }
      }

      // 3. Eating state
      if (this.state === "EATING") {
        if (!this.eatingBait || this.eatingBait.consumed) {
          this.state = "CALM";
          this.stateTimer = 1.5;
        } else {
          this.eatingBait.eatProgress += dt;
          const dropRate = level.index === 3 ? 16.5 : 12.0;
          this.stress = Math.max(0, this.stress - dropRate * dt);
          this.eatAudioTimer -= dt;
          if (this.eatAudioTimer <= 0) {
            this.eatAudioTimer = 0.85;
            TigerRush.audio.playTigerEat();
          }
          if (this.eatingBait.eatProgress >= this.eatingBait.eatDuration) {
            this.eatingBait.consumed = true;
            this.eatingBait = null;
            this.state = "CALM";
            this.stateTimer = 2.6;
            game.addPopup(this.x, this.y - 34, "BAIT EATEN! TIGER CALMED", "#5ef2a8");
          }
          this.stress = Math.max(0, Math.min(100, this.stress));
          this.iconType = this.getStateIcon();
          return;
        }
      }

      // 4. Lured by Bait (unless player is literally bumping on top of tiger)
      if (nearestBait && distToPlayer > 62) {
        this.state = "LURED";
        if (this.sniffedBaitId !== nearestBait.id) {
          this.sniffedBaitId = nearestBait.id;
          TigerRush.audio.playTigerSniff();
          game.addPopup(this.x, this.y - 36, "LURED BY MEAT BAIT!", "#ffd166");
        }
        if (nearestBaitDist < 30) {
          this.state = "EATING";
          this.eatingBait = nearestBait;
          this.eatAudioTimer = 0.1;
          this.dirX = nearestBait.x >= this.x ? 1 : -1;
        } else {
          const target = this.routeAcrossStream(nearestBait.x, nearestBait.y, level);
          this.steerToward(target.tx, target.ty, level.index === 3 ? 152 : 136, dt, level);
        }
        this.stress = Math.max(0, Math.min(100, this.stress));
        this.iconType = this.getStateIcon();
        return;
      }

      // 5. Evasive behavior when Stress >= 50% (within awareness range) or startled at close range with LOS
      if ((this.stress >= 50 && distToPlayer < 540) || (distToPlayer < 120 && hasLOS && this.stress >= 35)) {
        this.state = "EVASIVE";
        this.stateTimer -= dt;
        if (!this.coverTarget || this.stateTimer <= 0 || Math.hypot(this.coverTarget.x - this.x, this.coverTarget.y - this.y) < 36) {
          this.coverTarget = this.findBestCoverPoint(player, level);
          this.stateTimer = 1.6;
        }

        // Blend away-from-player vector with cover target (or bridge/crossing)
        const rawTx = this.coverTarget ? this.coverTarget.x : this.x + (this.x - player.x);
        const rawTy = this.coverTarget ? this.coverTarget.y : this.y + (this.y - player.y);
        const routed = this.routeAcrossStream(rawTx, rawTy, level);

        const sprintSpeed = this.stress > 75 ? 218 : 184;
        this.steerToward(routed.tx, routed.ty, sprintSpeed, dt, level);
      } else if (this.stress < 40) {
        // 6. Curious & Hesitation / Calm window when stress < 40%
        this.stateTimer -= dt;
        if (this.state === "CURIOUS_PAUSE") {
          // Face toward the elephant & sniff
          const dx = player.x - this.x;
          const dy = player.y - this.y;
          const d = Math.hypot(dx, dy) || 1;
          this.dirX = dx / d;
          this.dirY = dy / d;
          if (this.stateTimer <= 0) {
            this.state = "CURIOUS";
            this.stateTimer = 2.0 + Math.random() * 1.4;
            const ang = Math.random() * Math.PI * 2;
            this.coverTarget = {
              x: Math.max(90, Math.min(level.width - 90, this.x + Math.cos(ang) * 180)),
              y: Math.max(90, Math.min(level.height - 90, this.y + Math.sin(ang) * 160))
            };
          }
        } else {
          if (this.state !== "CURIOUS" && this.state !== "CALM") {
            this.state = "CURIOUS";
            this.stateTimer = 1.6;
          }
          if (!this.coverTarget || this.stateTimer <= 0) {
            if (Math.random() < 0.55) {
              this.state = "CURIOUS_PAUSE";
              this.stateTimer = 1.5 + Math.random() * 1.1;
            } else {
              this.state = "CALM";
              this.stateTimer = 2.2;
              const ang = Math.random() * Math.PI * 2;
              this.coverTarget = {
                x: Math.max(90, Math.min(level.width - 90, this.x + Math.cos(ang) * 160)),
                y: Math.max(90, Math.min(level.height - 90, this.y + Math.sin(ang) * 140))
              };
            }
          }
          if (this.state !== "CURIOUS_PAUSE" && this.coverTarget) {
            this.steerToward(this.coverTarget.x, this.coverTarget.y, 78, dt, level);
          }
        }
      } else {
        // 40%..49% cautious pacing
        this.state = "CALM";
        this.stateTimer -= dt;
        if (!this.coverTarget || this.stateTimer <= 0) {
          this.coverTarget = this.findBestCoverPoint(player, level);
          this.stateTimer = 2.0;
        }
        if (this.coverTarget) {
          this.steerToward(this.coverTarget.x, this.coverTarget.y, 125, dt, level);
        }
      }

      this.stress = Math.max(0, Math.min(100, this.stress));
      this.iconType = this.getStateIcon();
    }
  }

  class SupportElephant {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 18;
      this.dirX = 1;
      this.dirY = 0;
      this.walkPhase = 0;
      this.isMoving = false;
      this.active = false;
    }

    update(dt, tiger, player, level) {
      if (!tiger || tiger.state !== "SLEEPING") {
        // Gently wait near clearing edge
        this.isMoving = false;
        return;
      }

      this.active = true;
      // Flank on the opposite/top side of the sleeping tiger relative to player
      const targetX = tiger.x + 8;
      const targetY = tiger.y - 46;
      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 10) {
        const speed = Math.min(235, Math.max(95, dist * 3.2));
        let vx = (dx / dist) * speed;
        let vy = (dy / dist) * speed;

        // If stream is in the way, route via nearest bridge or shallow crossing
        if (level.stream && Math.sign(this.x - (level.stream.x + level.stream.w * 0.5)) !== Math.sign(targetX - (level.stream.x + level.stream.w * 0.5))) {
          const crossings = [...level.bridges, ...(level.shallowCrossings || [])];
          let br = crossings[0];
          let minD = Infinity;
          for (const c of crossings) {
            const d = Math.hypot(c.x + c.w * 0.5 - this.x, c.y + c.h * 0.5 - this.y);
            if (d < minD) {
              minD = d;
              br = c;
            }
          }
          const bdx = br.x + br.w * 0.5 - this.x;
          const bdy = br.y + br.h * 0.5 - this.y;
          const bd = Math.hypot(bdx, bdy) || 1;
          vx = (bdx / bd) * 230;
          vy = (bdy / bd) * 230;
        }

        TigerRush.physics.moveCircle(this, vx * dt, vy * dt, level, false, true);
        this.dirX = vx >= 0 ? 1 : -1;
        this.walkPhase += dt * 7.5;
        this.isMoving = true;
      } else {
        this.isMoving = false;
        this.dirX = player.dirX >= 0 ? 1 : -1;
      }
    }
  }

  TigerRush.TigerAI = TigerAI;
  TigerRush.SupportElephant = SupportElephant;
})();
