(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  const VIEW_W = 960;
  const VIEW_H = 540;
  const LOADING_DURATION = 10.0; // exact 10 seconds (10,000 ms)
  const MISSION_TOTAL_TIME = 180.0; // 3-minute continuous mission

  const LOADING_TIPS = [
    "Tracking tiger near Vandalur forest fringe...",
    "Tip: Drop meat bait with E or Right-Click to lure and calm the tiger.",
    "Use SPACE to emit a calming wave before tranquilizing.",
    "Preparing Vandalur Wildlife Rehabilitation Centre enclosure..."
  ];

  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.ui = ui;

      this.mode = "LOADING"; // LOADING, MENU, PLAYING, PAUSED, TRANSITION, CELEBRATION, ENDED
      this.time = 0;

      // Loading screen timing
      this.loadingStartMs = performance.now();
      this.loadingProgress = 0;

      // Settings
      this.settings = {
        soundEnabled: true,
        volume: 0.75,
        screenShake: true,
        showRadar: true
      };

      // Run state
      this.levelIndex = 1;
      this.level = null;
      this.player = null;
      this.tiger = null;
      this.supportElephant = null;

      this.missionTimeLeft = MISSION_TOTAL_TIME;
      this.score = 0;
      this.coinScore = 0;
      this.coinsCollected = 0;
      this.secretsFound = 0;
      this.totalSecrets = 6;
      this.combo = 0;
      this.comboTimer = 0;

      this.cluesCollected = 0;
      this.suppliesCollected = 0;
      this.baitCount = 2;
      this.calmProgress = 0; // Level 2 progress 0..100
      this.gateOpenProgress = 0;
      this.gateSoundPlayed = false;
      this.dartFiredCount = 0;
      this.maxStressReached = 0;

      this.baits = [];
      this.calmWaves = [];
      this.darts = [];
      this.particles = [];
      this.popups = [];
      this.nextBaitId = 1;

      this.camX = 0;
      this.camY = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;

      this.transitionTimer = 0;
      this.transitionNextLevel = 2;
      this.transitionTitle = "";
      this.transitionSubtitle = "";

      this.celebrationTimer = 0;
      this.endVictory = false;
      this.endReason = "";

      this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, worldX: 0, worldY: 0 };
      this.input = { up: false, down: false, left: false, right: false };
    }

    startNewRun() {
      this.missionTimeLeft = MISSION_TOTAL_TIME;
      this.score = 0;
      this.coinScore = 0;
      this.coinsCollected = 0;
      this.secretsFound = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.baitCount = 2;
      this.dartFiredCount = 0;
      this.maxStressReached = 0;

      this.loadLevel(1);
      this.mode = "PLAYING";
      this.ui.syncOverlays(this.mode);
      TigerRush.audio.playTrack("level1");
    }

    loadLevel(index) {
      this.levelIndex = index;
      this.level = TigerRush.createLevel(index);
      this.player = new TigerRush.PlayerElephant(this.level.playerStart.x, this.level.playerStart.y);
      this.tiger = this.level.tigerStart
        ? new TigerRush.TigerAI(this.level.tigerStart.x, this.level.tigerStart.y, index === 2 ? 48 : 56)
        : null;
      this.supportElephant = this.level.supportStart
        ? new TigerRush.SupportElephant(this.level.supportStart.x, this.level.supportStart.y)
        : null;

      this.cluesCollected = 0;
      this.suppliesCollected = 0;
      this.calmProgress = 0;
      this.gateOpenProgress = 0;
      this.gateSoundPlayed = false;
      this.cageDoorProgress = 0;
      this.cageLatchPlayed = false;
      this.rescueSafe = false;

      if (index === 3) {
        this.baitCount = Math.max(2, this.baitCount);
        this.player.calmMaxCooldown = 1.45;
      }

      this.baits = [];
      this.calmWaves = [];
      this.darts = [];
      this.particles = [];
      this.popups = [];

      this.centerCamera(true);
    }

    skipLoading() {
      if (this.mode !== "LOADING") return;
      this.loadingProgress = 1;
      this.enterMainMenu();
    }

    enterMainMenu() {
      this.mode = "MENU";
      TigerRush.audio.playTrack("menu");
      this.ui.syncOverlays(this.mode);
    }

    togglePause() {
      if (this.mode === "PLAYING") {
        this.mode = "PAUSED";
        this.ui.syncOverlays(this.mode);
      } else if (this.mode === "PAUSED") {
        this.mode = "PLAYING";
        this.ui.syncOverlays(this.mode);
      }
    }

    triggerCalmWave() {
      if (this.mode !== "PLAYING" || !this.player) return;
      if (this.player.calmCooldown > 0) return;

      this.player.calmCooldown = this.player.calmMaxCooldown;
      this.calmWaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: 14,
        maxRadius: 215,
        hitTiger: false
      });
      TigerRush.audio.playCalmWave();
      this.addPopup(this.player.x, this.player.y - 36, "CALMING WAVE~", "#5ce1e6");
    }

    triggerJump() {
      if (this.mode !== "PLAYING" || !this.player) return;
      this.player.triggerJump(this);
    }

    dropMeatBait() {
      if (this.mode !== "PLAYING" || !this.player) return;
      if (this.baitCount <= 0) {
        this.addPopup(this.player.x, this.player.y - 34, "NO MEAT BAIT LEFT!", "#ff7b7b");
        return;
      }

      const dropX = Math.max(48, Math.min(this.level.width - 48, this.player.x + this.player.dirX * 26));
      const dropY = Math.max(48, Math.min(this.level.height - 48, this.player.y + this.player.dirY * 26));

      this.baitCount -= 1;
      const isL3 = this.levelIndex === 3;
      this.baits.push({
        id: this.nextBaitId++,
        x: dropX,
        y: dropY,
        smellRadius: isL3 ? 480 : 340,
        eatDuration: isL3 ? 7.5 : 6.0,
        eatProgress: 0,
        consumed: false
      });

      TigerRush.audio.playBaitDrop();
      this.addPopup(dropX, dropY - 22, "MEAT BAIT DROPPED", "#ffd166");
    }

    fireTranquilizerDart() {
      if (this.mode !== "PLAYING" || this.levelIndex !== 3 || !this.tiger) return;
      if (this.tiger.state === "SLEEPING") return;
      if (this.player.dartCooldown > 0) return;

      this.player.dartCooldown = 0.55;
      this.dartFiredCount += 1;
      const dx = this.mouse.worldX - this.player.x;
      const dy = this.mouse.worldY - (this.player.y - 16);
      const len = Math.hypot(dx, dy) || 1;
      const speed = 560;

      this.darts.push({
        x: this.player.x,
        y: this.player.y - 16,
        vx: (dx / len) * speed,
        vy: (dy / len) * speed,
        life: 1.15
      });

      TigerRush.audio.playDartFire();
      this.triggerShake(0.08, 3);
    }

    triggerShake(duration, intensity) {
      if (!this.settings.screenShake) return;
      this.shakeTimer = duration;
      this.shakeIntensity = intensity;
    }

    spawnDust(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 28,
          vy: -10 - Math.random() * 18,
          life: 0.45,
          maxLife: 0.45,
          size: 4,
          color: this.levelIndex === 1 ? "#9aa0a8" : "#8c6d49"
        });
      }
    }

    spawnSparkles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 90;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.6,
          maxLife: 0.6,
          size: 4,
          color
        });
      }
    }

    addPopup(x, y, text, color) {
      this.popups.push({
        x,
        y,
        text,
        color: color || "#ffd166",
        life: 1.25,
        maxLife: 1.25
      });
    }

    centerCamera(instant) {
      if (!this.player || !this.level) return;
      const targetX = Math.max(0, Math.min(this.level.width - VIEW_W, this.player.x - VIEW_W * 0.5));
      const targetY = Math.max(0, Math.min(this.level.height - VIEW_H, this.player.y - VIEW_H * 0.5));
      if (instant) {
        this.camX = targetX;
        this.camY = targetY;
      } else {
        this.camX += (targetX - this.camX) * 0.14;
        this.camY += (targetY - this.camY) * 0.14;
      }
      this.mouse.worldX = this.mouse.x + this.camX;
      this.mouse.worldY = this.mouse.y + this.camY;
    }

    beginLevelTransition(nextIdx, title, subtitle) {
      this.mode = "TRANSITION";
      this.transitionNextLevel = nextIdx;
      this.transitionTitle = title;
      this.transitionSubtitle = subtitle;
      this.transitionTimer = 2.2;
      TigerRush.audio.playPickup();
    }

    finishMission(victory, reason) {
      this.mode = "ENDED";
      this.endVictory = victory;
      this.endReason = reason;

      let timeBonus = 0;
      let calmBonus = 0;
      if (victory) {
        timeBonus = Math.round(this.missionTimeLeft * 12);
        calmBonus = Math.max(0, Math.round((100 - this.maxStressReached) * 10));
        this.score += timeBonus + calmBonus;
        TigerRush.audio.playVictoryFanfare();
      } else {
        TigerRush.audio.playDefeatSting();
      }

      let rank = "C";
      if (victory) {
        if (this.score >= 2200) rank = "S";
        else if (this.score >= 1500) rank = "A";
        else if (this.score >= 900) rank = "B";
      } else {
        rank = "-";
      }

      this.ui.showEndScreen({
        victory,
        reason,
        coinsCollected: this.coinsCollected,
        coinScore: this.coinScore,
        secretsFound: this.secretsFound,
        totalSecrets: this.totalSecrets,
        timeBonus,
        calmBonus,
        totalScore: this.score,
        rank
      });
    }

    update(dt, nowMs) {
      this.time += dt;

      if (this.mode === "LOADING") {
        const elapsedSec = (nowMs - this.loadingStartMs) / 1000;
        this.loadingProgress = Math.min(1, elapsedSec / LOADING_DURATION);
        if (this.loadingProgress >= 1) {
          this.enterMainMenu();
        }
        return;
      }

      if (this.mode === "MENU" || this.mode === "PAUSED" || this.mode === "ENDED") {
        return;
      }

      if (this.mode === "TRANSITION") {
        this.transitionTimer -= dt;
        if (this.transitionTimer <= 0) {
          this.loadLevel(this.transitionNextLevel);
          this.mode = "PLAYING";
          TigerRush.audio.playTrack(`level${this.transitionNextLevel}`);
        }
        return;
      }

      if (this.mode === "CELEBRATION") {
        this.celebrationTimer -= dt;
        const elapsed = 4.0 - this.celebrationTimer;
        const goal = this.level.rehabGoalPoint;

        // Stage 1 (0..1.25s): Guide sleeping tiger smoothly into the open rescue cage
        if (elapsed < 1.25 && this.tiger) {
          this.tiger.x += (goal.x - this.tiger.x) * Math.min(1, dt * 4.5);
          this.tiger.y += (goal.y - this.tiger.y) * Math.min(1, dt * 4.5);
          // Flank elephants cleanly outside the cage entrance
          if (this.player) {
            this.player.x += (goal.x - 95 - this.player.x) * Math.min(1, dt * 3.5);
            this.player.y += (goal.y + 34 - this.player.y) * Math.min(1, dt * 3.5);
            this.player.dirX = 1;
            this.player.isMoving = false;
          }
          if (this.supportElephant) {
            this.supportElephant.x += (goal.x - 95 - this.supportElephant.x) * Math.min(1, dt * 3.5);
            this.supportElephant.y += (goal.y - 42 - this.supportElephant.y) * Math.min(1, dt * 3.5);
            this.supportElephant.dirX = 1;
            this.supportElephant.isMoving = false;
          }
        } else {
          if (this.tiger) {
            this.tiger.x = goal.x;
            this.tiger.y = goal.y;
          }
          // Stage 2 (1.25..2.1s): Rescue cage door slides/locks shut
          this.cageDoorProgress = Math.min(1, (elapsed - 1.25) / 0.75);
          if (this.cageDoorProgress >= 0.98 && !this.cageLatchPlayed) {
            this.cageLatchPlayed = true;
            this.rescueSafe = true;
            TigerRush.audio.playCageLatch();
            this.triggerShake(0.12, 3);
            this.spawnSparkles(goal.x, goal.y, "#5ef2a8", 22);
            this.addPopup(goal.x, goal.y - 52, "TIGER SAFELY SECURED!", "#5ef2a8");
          }
        }

        // Pan camera smoothly to frame the Rehabilitation Centre & rescue cage
        const targetCamX = Math.max(0, Math.min(this.level.width - VIEW_W, goal.x - VIEW_W * 0.62));
        const targetCamY = Math.max(0, Math.min(this.level.height - VIEW_H, goal.y - VIEW_H * 0.5));
        this.camX += (targetCamX - this.camX) * 0.1;
        this.camY += (targetCamY - this.camY) * 0.1;

        if (this.rescueSafe && Math.random() < 0.4) {
          this.spawnSparkles(
            goal.x + (Math.random() - 0.5) * 160,
            goal.y + (Math.random() - 0.5) * 120,
            Math.random() < 0.5 ? "#ffd166" : "#5ef2a8",
            2
          );
        }
        this.updateParticlesAndPopups(dt);
        if (this.celebrationTimer <= 0) {
          this.finishMission(
            true,
            "The Bengal tiger is safely secured inside the veterinary rescue cage at Vandalur Rehabilitation Centre!"
          );
        }
        return;
      }

      // PLAYING mode
      this.missionTimeLeft = Math.max(0, this.missionTimeLeft - dt);
      if (this.missionTimeLeft <= 0) {
        this.finishMission(false, "Time ran out! The tiger slipped deeper into the Vandalur night.");
        return;
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0;
      }

      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      this.player.update(dt, this.input, this.level, this);

      // Collectibles
      this.updateCollectibles();

      // Calming waves
      this.updateCalmWaves(dt);

      // Darts (Level 3)
      this.updateDarts(dt);

      // Tiger AI & level-specific progression
      if (this.tiger) {
        if (this.tiger.state !== "SLEEPING") {
          this.tiger.update(dt, this.player, this.baits, this.level, this);
          this.maxStressReached = Math.max(this.maxStressReached, this.tiger.stress);
          TigerRush.audio.setStressLevel(this.tiger.stress);

          if (this.tiger.stress > 75) {
            TigerRush.audio.playStressWarn();
          }
          if (this.tiger.stress >= 100) {
            this.finishMission(
              false,
              "Tiger stress reached 100%! Keep a safer distance and use SPACE or Meat Bait to soothe it."
            );
            return;
          }
        }
      }

      if (this.levelIndex === 1) {
        const unlocked =
          this.cluesCollected >= this.level.requiredClues &&
          this.suppliesCollected >= this.level.requiredSupplies;
        if (unlocked) {
          this.level.gateUnlocked = true;
          if (!this.gateSoundPlayed) {
            this.gateSoundPlayed = true;
            TigerRush.audio.playGateOpen();
            this.addPopup(this.player.x, this.player.y - 42, "FOREST TRAIL OPEN! ->", "#5ef2a8");
          }
          this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 1.5);
          if (TigerRush.physics.circleIntersectsRect(this.player.x, this.player.y, 20, this.level.gateRect)) {
            this.beginLevelTransition(2, "LEVEL 2 – FOREST TRACKING", "OUTSMART & CALM THE TIGER");
            return;
          }
        }
      } else if (this.levelIndex === 2 && this.tiger) {
        const dist = Math.hypot(this.player.x - this.tiger.x, this.player.y - this.tiger.y);
        if (this.tiger.stress < 45 && dist < 440 && dist > 72) {
          const rate = this.tiger.state === "EATING" ? 22 : 14;
          this.calmProgress = Math.min(100, this.calmProgress + rate * dt);
        }
        if (this.calmProgress >= 100) {
          this.score += 250;
          this.beginLevelTransition(3, "LEVEL 3 – THE REHABILITATION RESCUE", "CALM <40%, DART & ESCORT TO REHAB");
          return;
        }
      } else if (this.levelIndex === 3 && this.tiger) {
        if (this.supportElephant) {
          this.supportElephant.update(dt, this.tiger, this.player, this.level);
        }
        if (this.tiger.state === "SLEEPING") {
          // Escort sleeping tiger when player is nearby!
          const dist = Math.hypot(this.player.x - this.tiger.x, this.player.y - this.tiger.y);
          if (dist < 140) {
            const escortTargetX = this.player.x + 56;
            const escortTargetY = this.player.y;
            const edx = escortTargetX - this.tiger.x;
            const edy = escortTargetY - this.tiger.y;
            const ed = Math.hypot(edx, edy);
            if (ed > 6) {
              const spd = Math.min(200, ed * 4);
              TigerRush.physics.moveCircle(this.tiger, (edx / ed) * spd * dt, (edy / ed) * spd * dt, this.level);
            }
          }

          // Open Rehab gate as tiger approaches
          if (this.tiger.x > this.level.rehabRect.x - 160) {
            if (!this.gateSoundPlayed) {
              this.gateSoundPlayed = true;
              TigerRush.audio.playGateOpen();
            }
            this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 1.4);
          }

          // Check inside Rehab Centre enclosure -> initiate Caged Rescue Ending!
          const goal = this.level.rehabGoalPoint;
          if (this.tiger.x > this.level.rehabRect.x + 28 && Math.hypot(this.tiger.x - goal.x, this.tiger.y - goal.y) < 165) {
            this.mode = "CELEBRATION";
            this.celebrationTimer = 4.0;
            this.gateOpenProgress = 1;
            this.addPopup(this.tiger.x, this.tiger.y - 40, "GUIDING INTO RESCUE CAGE...", "#5ef2a8");
          }
        }
      }

      this.updateParticlesAndPopups(dt);
      this.centerCamera(false);
    }

    updateCollectibles() {
      for (const item of this.level.collectibles) {
        if (item.collected) continue;
        const d = Math.hypot(this.player.x - item.x, this.player.y - item.y);
        if (d < 34) {
          item.collected = true;
          if (item.kind === "coin") {
            this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
            this.comboTimer = 3.0;
            const mult = Math.min(3, 1 + Math.floor((this.combo - 1) / 2));
            const pts = item.value * mult;
            this.score += pts;
            this.coinScore += pts;
            this.coinsCollected += 1;
            if (item.hidden) {
              this.secretsFound += 1;
              TigerRush.audio.playBonusCoin();
              this.spawnSparkles(item.x, item.y, "#5ef2a8", 12);
              this.addPopup(item.x, item.y - 16, `+${pts} HIDDEN BONUS!`, "#5ef2a8");
            } else {
              TigerRush.audio.playCoin(this.combo);
              this.spawnSparkles(item.x, item.y, "#ffd166", 6);
              this.addPopup(item.x, item.y - 14, mult > 1 ? `+${pts} x${mult}` : `+${pts}`, "#ffd166");
            }
          } else if (item.kind === "bait") {
            this.baitCount += 1;
            if (this.levelIndex === 1) this.suppliesCollected += 1;
            this.score += 50;
            TigerRush.audio.playPickup();
            this.spawnSparkles(item.x, item.y, "#ff8b7b", 8);
            this.addPopup(item.x, item.y - 18, item.label || "MEAT BAIT +1", "#ff9f8e");
          } else if (item.kind === "vetkit" || item.kind === "radio") {
            if (this.levelIndex === 1) this.suppliesCollected += 1;
            this.score += 60;
            TigerRush.audio.playPickup();
            this.spawnSparkles(item.x, item.y, "#5ce1e6", 8);
            this.addPopup(item.x, item.y - 18, item.label, "#5ce1e6");
          } else if (item.kind === "clue_prints" || item.kind === "clue_cctv") {
            this.cluesCollected += 1;
            this.score += 75;
            TigerRush.audio.playPickup();
            this.spawnSparkles(item.x, item.y, "#ffd166", 10);
            this.addPopup(
              item.x,
              item.y - 18,
              `${item.label} (${this.cluesCollected}/${this.level.requiredClues})`,
              "#ffd166"
            );
          }
        }
      }
    }

    updateCalmWaves(dt) {
      for (let i = this.calmWaves.length - 1; i >= 0; i--) {
        const w = this.calmWaves[i];
        w.radius += 290 * dt;
        if (this.tiger && !w.hitTiger && this.tiger.state !== "SLEEPING") {
          const d = Math.hypot(this.tiger.x - w.x, this.tiger.y - w.y);
          if (d <= w.radius + 16) {
            w.hitTiger = true;
            this.tiger.stress = Math.max(0, this.tiger.stress - 22);
            this.score += 40;
            if (this.levelIndex === 2) {
              this.calmProgress = Math.min(100, this.calmProgress + 16);
            }
            this.spawnSparkles(this.tiger.x, this.tiger.y, "#5ce1e6", 10);
            this.addPopup(this.tiger.x, this.tiger.y - 34, "CALMED -22%!", "#5ce1e6");
          }
        }
        if (w.radius >= w.maxRadius) {
          this.calmWaves.splice(i, 1);
        }
      }
    }

    updateDarts(dt) {
      for (let i = this.darts.length - 1; i >= 0; i--) {
        const d = this.darts[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;

        // Obstacle collision
        if (TigerRush.physics.isBlocked(d.x, d.y, 4, this.level) || d.life <= 0) {
          this.spawnSparkles(d.x, d.y, "#b3b9c4", 4);
          this.darts.splice(i, 1);
          continue;
        }

        // Tiger hit check (generous 36px hit window in Level 3)
        if (this.tiger && this.tiger.state !== "SLEEPING") {
          const dist = Math.hypot(d.x - this.tiger.x, d.y - this.tiger.y);
          if (dist < 36) {
            this.darts.splice(i, 1);
            if (this.tiger.stress < 40) {
              this.tiger.state = "SLEEPING";
              this.tiger.iconType = "SLEEPING";
              this.score += 300;
              TigerRush.audio.playDartHit();
              this.spawnSparkles(this.tiger.x, this.tiger.y, "#5ef2a8", 16);
              this.addPopup(this.tiger.x, this.tiger.y - 38, "TRANQUILIZED! ESCORT TO REHAB!", "#5ef2a8");
            } else {
              TigerRush.audio.playDartReject();
              this.tiger.stress = Math.min(100, this.tiger.stress + 6);
              this.addPopup(this.tiger.x, this.tiger.y - 38, "TOO STRESSED! CALM <40% FIRST!", "#ff6b6b");
            }
          }
        }
      }
    }

    updateParticlesAndPopups(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 28 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);

      if (this.mode === "LOADING") {
        this.renderLoadingScreen(ctx);
        return;
      }

      if (this.mode === "MENU") {
        this.renderMenuBackdrop(ctx);
        return;
      }

      // World space
      ctx.save();
      let sx = 0;
      let sy = 0;
      if (this.shakeTimer > 0) {
        sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      }
      ctx.translate(-Math.round(this.camX + sx), -Math.round(this.camY + sy));

      TigerRush.levelRenderer.drawTerrain(
        ctx,
        this.level,
        this.camX,
        this.camY,
        VIEW_W,
        VIEW_H,
        this.time,
        this.gateOpenProgress,
        this.cageDoorProgress,
        this.rescueSafe
      );

      // Dropped meat baits + scent waves & lure radius
      for (const b of this.baits) {
        if (b.consumed) continue;
        ctx.save();
        ctx.strokeStyle = "rgba(255, 209, 102, 0.22)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.smellRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Meat sprite
        ctx.fillStyle = "#1c1210";
        ctx.fillRect(b.x - 9, b.y - 6, 18, 12);
        ctx.fillStyle = "#c93f3f";
        ctx.fillRect(b.x - 8, b.y - 5, 16, 10);
        ctx.fillStyle = "#f4f1de";
        ctx.fillRect(b.x + 5, b.y - 2, 5, 4);

        // Rising scent waves
        for (let k = 0; k < 3; k++) {
          const prog = ((this.time * 0.8 + k * 0.33) % 1);
          const syOff = prog * 28;
          const sxOff = Math.sin(this.time * 4 + k * 2) * 4;
          ctx.fillStyle = `rgba(255, 220, 140, ${1 - prog})`;
          ctx.fillRect(b.x - 5 + k * 5 + sxOff, b.y - 10 - syOff, 2, 4);
        }
      }

      // Collectibles
      for (const item of this.level.collectibles) {
        if (!item.collected) {
          TigerRush.sprites.drawCollectible(ctx, item, this.time);
        }
      }

      // Props & obstacles
      TigerRush.levelRenderer.drawProps(ctx, this.level, this.time);

      // Calming waves
      for (const w of this.calmWaves) {
        const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        ctx.strokeStyle = `rgba(92, 225, 230, ${alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(94, 242, 168, ${alpha * 0.65})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w.x, w.y, Math.max(4, w.radius * 0.72), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Escort cradle tether in Level 3 when sleeping tiger is close to elephants
      if (this.levelIndex === 3 && this.tiger && this.tiger.state === "SLEEPING") {
        const distP = Math.hypot(this.player.x - this.tiger.x, this.player.y - this.tiger.y);
        if (distP < 145) {
          ctx.strokeStyle = "rgba(94, 242, 168, 0.55)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(this.player.x, this.player.y);
          ctx.lineTo(this.tiger.x, this.tiger.y);
          if (this.supportElephant) {
            ctx.lineTo(this.supportElephant.x, this.supportElephant.y);
          }
          ctx.stroke();
        }
      }

      // Support Elephant (Level 3)
      if (this.supportElephant) {
        TigerRush.sprites.drawElephant(
          ctx,
          this.supportElephant.x,
          this.supportElephant.y,
          this.supportElephant.dirX,
          this.supportElephant.dirY,
          this.supportElephant.walkPhase,
          this.supportElephant.isMoving,
          true,
          false
        );
      }

      // Tiger
      if (this.tiger) {
        TigerRush.sprites.drawTiger(
          ctx,
          this.tiger.x,
          this.tiger.y,
          this.tiger.dirX,
          this.tiger.dirY,
          this.tiger.walkPhase,
          this.tiger.state,
          this.time
        );
        TigerRush.sprites.drawTigerStateIcon(ctx, this.tiger.x, this.tiger.y, this.tiger.iconType, this.time);

        // Veterinary lock-on marker in Level 3 when calm < 40%
        if (this.levelIndex === 3 && this.tiger.state !== "SLEEPING" && this.tiger.stress < 40) {
          const pulse = 24 + Math.sin(this.time * 8) * 4;
          ctx.strokeStyle = "#5ef2a8";
          ctx.lineWidth = 2;
          ctx.strokeRect(this.tiger.x - pulse, this.tiger.y - pulse, pulse * 2, pulse * 2);
          ctx.fillStyle = "#5ef2a8";
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText("DART LOCK [CLICK]", this.tiger.x, this.tiger.y + pulse + 13);
        }
      }

      // Rescue Cage Front Door & SAFE badge (drawn in front of sleeping tiger)
      if (this.level.cageRect) {
        TigerRush.sprites.drawRescueCageDoor(
          ctx,
          this.level.cageRect,
          this.cageDoorProgress,
          this.rescueSafe,
          this.time
        );
      }

      // Player Kumki Elephant + Forest Ranger
      TigerRush.sprites.drawElephant(
        ctx,
        this.player.x,
        this.player.y,
        this.player.dirX,
        this.player.dirY,
        this.player.walkPhase,
        this.player.isMoving,
        false,
        this.levelIndex === 3,
        this.player.jumpZ
      );

      // Darts
      for (const d of this.darts) {
        ctx.fillStyle = "#5ef2a8";
        ctx.fillRect(d.x - 4, d.y - 2, 8, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(d.x - 1, d.y - 1, 3, 2);
      }

      // Particles
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating popups
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      for (const pop of this.popups) {
        ctx.globalAlpha = Math.min(1, pop.life / (pop.maxLife * 0.4));
        ctx.fillStyle = "#090c10";
        ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      }
      ctx.globalAlpha = 1;

      // Aim reticle in Level 3
      if (this.levelIndex === 3 && this.tiger && this.tiger.state !== "SLEEPING" && this.mode === "PLAYING") {
        const mx = Math.round(this.mouse.worldX);
        const my = Math.round(this.mouse.worldY);
        ctx.strokeStyle = this.tiger.stress < 40 ? "#5ef2a8" : "#ffcf4d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 12, 0, Math.PI * 2);
        ctx.moveTo(mx - 17, my);
        ctx.lineTo(mx - 7, my);
        ctx.moveTo(mx + 7, my);
        ctx.lineTo(mx + 17, my);
        ctx.moveTo(mx, my - 17);
        ctx.lineTo(mx, my - 7);
        ctx.moveTo(mx, my + 7);
        ctx.lineTo(mx, my + 17);
        ctx.stroke();
      }

      ctx.restore();

      // Warm dusk atmospheric vignette
      const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.72);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, this.levelIndex === 1 ? "rgba(24, 14, 28, 0.32)" : "rgba(6, 16, 10, 0.36)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // HUD
      this.renderHUD(ctx);

      // Transition overlay banner
      if (this.mode === "TRANSITION") {
        ctx.fillStyle = "rgba(8, 12, 18, 0.78)";
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 28px monospace";
        ctx.textAlign = "center";
        ctx.fillText(this.transitionTitle, VIEW_W / 2, VIEW_H / 2 - 14);
        ctx.fillStyle = "#5ef2a8";
        ctx.font = "bold 16px monospace";
        ctx.fillText(this.transitionSubtitle, VIEW_W / 2, VIEW_H / 2 + 22);
      }
    }

    renderHUD(ctx) {
      // Top HUD bar
      ctx.fillStyle = "rgba(11, 16, 23, 0.86)";
      ctx.fillRect(0, 0, VIEW_W, 56);
      ctx.fillStyle = "#e5a93c";
      ctx.fillRect(0, 54, VIEW_W, 2);

      // Level & Objective
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 13px monospace";
      ctx.fillText(this.level.name, 14, 20);

      ctx.fillStyle = "#d5e0eb";
      ctx.font = "12px monospace";
      let objText = "";
      if (this.levelIndex === 1) {
        const unlocked =
          this.cluesCollected >= this.level.requiredClues &&
          this.suppliesCollected >= this.level.requiredSupplies;
        objText = unlocked
          ? "ALL SET! ENTER FOREST TRAIL GATE ->"
          : `CLUES: ${Math.min(this.cluesCollected, this.level.requiredClues)}/${this.level.requiredClues}  SUPPLIES: ${Math.min(this.suppliesCollected, this.level.requiredSupplies)}/${this.level.requiredSupplies}`;
      } else if (this.levelIndex === 2) {
        objText = `CALM & TRACK TIGER: ${Math.floor(this.calmProgress)}% (USE SPACE & BAIT)`;
      } else if (this.tiger) {
        if (this.tiger.state === "SLEEPING") {
          objText = "ESCORT SLEEPING TIGER EAST TO REHAB CENTRE ->";
        } else if (this.tiger.stress < 40) {
          objText = "TIGER CALM! AIM & LEFT-CLICK TO DART!";
        } else {
          objText = "LOWER STRESS <40% (SPACE / E BAIT), THEN DART";
        }
      }
      ctx.fillText(objText, 14, 42);

      // Center Timer
      const mins = Math.floor(this.missionTimeLeft / 60);
      const secs = Math.floor(this.missionTimeLeft % 60);
      const timeStr = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
      ctx.textAlign = "center";
      ctx.fillStyle = this.missionTimeLeft <= 30 ? "#ff5c5c" : "#f4f1de";
      ctx.font = "bold 22px monospace";
      ctx.fillText(timeStr, VIEW_W * 0.48, 28);
      ctx.font = "10px monospace";
      ctx.fillStyle = "#9fb0c2";
      ctx.fillText("MISSION TIME", VIEW_W * 0.48, 44);

      // Score & Bait
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`SCORE: ${this.score}`, 535, 22);
      ctx.fillStyle = "#ff9f8e";
      ctx.fillText(`BAIT [E]: ${this.baitCount}`, 535, 43);

      // Calming wave & jump status pill
      const ready = this.player.calmCooldown <= 0;
      ctx.fillStyle = ready ? "#204e42" : "#25303d";
      ctx.fillRect(660, 8, 134, 40);
      ctx.strokeStyle = ready ? "#5ef2a8" : "#5b6d82";
      ctx.lineWidth = 2;
      ctx.strokeRect(660, 8, 134, 40);
      ctx.fillStyle = ready ? "#5ef2a8" : "#9fb0c2";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(ready ? "[SPACE] CALM READY" : `CALM: ${this.player.calmCooldown.toFixed(1)}s`, 727, 23);
      ctx.fillStyle = this.player.jumpZ > 0 ? "#ffd166" : "#d5e0eb";
      ctx.fillText(this.player.jumpZ > 0 ? "JUMPING!" : "[SHIFT/J] JUMP LOGS", 727, 39);

      // Tiger Stress Meter (Level 2 & 3)
      if (this.tiger) {
        const bx = 14;
        const by = 66;
        const bw = 220;
        const bh = 22;
        ctx.fillStyle = "rgba(11, 16, 23, 0.85)";
        ctx.fillRect(bx, by, bw, bh);
        const s = this.tiger.stress;
        const fillColor = s < 40 ? "#44d17a" : s < 70 ? "#ffcf4d" : "#ff4d4d";
        ctx.fillStyle = fillColor;
        ctx.fillRect(bx + 2, by + 2, Math.round(((bw - 4) * s) / 100), bh - 4);
        // 40% calm threshold marker
        const markX = bx + 2 + (bw - 4) * 0.4;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(markX, by, 2, bh);
        ctx.strokeStyle = "#8ea3b8";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "left";
        ctx.fillText(`TIGER STRESS: ${Math.round(s)}%`, bx + 8, by + 15);
      }

      // Level 2 Calm Progress mini-bar
      if (this.levelIndex === 2) {
        const px = 248;
        const py = 66;
        const pw = 190;
        const ph = 22;
        ctx.fillStyle = "rgba(11, 16, 23, 0.85)";
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = "#5ce1e6";
        ctx.fillRect(px + 2, py + 2, Math.round(((pw - 4) * this.calmProgress) / 100), ph - 4);
        ctx.strokeStyle = "#5ce1e6";
        ctx.strokeRect(px, py, pw, ph);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`TRACK CALM: ${Math.round(this.calmProgress)}%`, px + 8, py + 15);
      }

      // Tracking Radar (bottom-right)
      if (this.settings.showRadar) {
        this.renderRadar(ctx);
      }
    }

    renderRadar(ctx) {
      const rw = 160;
      const rh = 90;
      const rx = VIEW_W - rw - 12;
      const ry = VIEW_H - rh - 12;
      const sx = rw / this.level.width;
      const sy = rh / this.level.height;

      ctx.fillStyle = "rgba(10, 16, 24, 0.82)";
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = "#5c7691";
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);

      if (this.level.stream) {
        ctx.fillStyle = "#2b6e94";
        ctx.fillRect(rx + this.level.stream.x * sx, ry + this.level.stream.y * sy, 6, rh - 4);
      }
      if (this.level.rehabRect) {
        ctx.fillStyle = "rgba(94, 242, 168, 0.35)";
        ctx.fillRect(
          rx + this.level.rehabRect.x * sx,
          ry + this.level.rehabRect.y * sy,
          this.level.rehabRect.w * sx,
          this.level.rehabRect.h * sy
        );
      }

      // Clues / supplies in Level 1
      for (const item of this.level.collectibles) {
        if (item.collected || item.kind === "coin") continue;
        ctx.fillStyle = item.kind.startsWith("clue") ? "#ffd166" : "#5ce1e6";
        ctx.fillRect(rx + item.x * sx - 1, ry + item.y * sy - 1, 3, 3);
      }

      // Baits
      for (const b of this.baits) {
        if (b.consumed) continue;
        ctx.fillStyle = "#ff7b7b";
        ctx.fillRect(rx + b.x * sx - 2, ry + b.y * sy - 2, 4, 4);
      }

      // Tiger
      if (this.tiger) {
        ctx.fillStyle = this.tiger.state === "SLEEPING" ? "#5ef2a8" : "#ff8822";
        ctx.fillRect(rx + this.tiger.x * sx - 3, ry + this.tiger.y * sy - 3, 6, 6);
      }

      // Player
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(rx + this.player.x * sx - 3, ry + this.player.y * sy - 3, 6, 6);
    }

    renderDuskSkyline(ctx, time) {
      // Rich retro dusk sky gradient bands (pixel-art style)
      const bands = ["#16182e", "#2a2344", "#4f3154", "#8a464f", "#c96f43", "#e69f54"];
      const bh = 46;
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, i * bh, VIEW_W, bh + 2);
      }

      // Pixel stars
      ctx.fillStyle = "#fff4c9";
      for (let i = 0; i < 24; i++) {
        const sx = (i * 137 + 40) % VIEW_W;
        const sy = (i * 53 + 18) % 130;
        const twinkle = Math.sin(time * 3 + i) > 0 ? 3 : 2;
        ctx.fillRect(sx, sy, twinkle, twinkle);
      }

      // Setting sun over Chennai-Vandalur horizon
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(480, 225, 42, 0, Math.PI * 2);
      ctx.fill();

      // Left side: Chennai urban fringe skyline silhouettes
      const buildings = [
        [0, 175, 58, 130],
        [54, 150, 48, 155],
        [98, 190, 62, 115],
        [156, 165, 54, 140],
        [208, 198, 52, 107],
        [258, 178, 46, 127],
        [302, 210, 55, 95]
      ];
      for (const [bx, by, bw, bh2] of buildings) {
        ctx.fillStyle = "#191c29";
        ctx.fillRect(bx, by, bw, bh2);
        // Lit windows
        ctx.fillStyle = "#ffd166";
        for (let wy = by + 14; wy < by + bh2 - 20; wy += 16) {
          for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
            if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }

      // Right side: Lush Vandalur forest canopy silhouettes
      for (let tx = 540; tx < VIEW_W + 40; tx += 52) {
        const th = 75 + ((tx * 17) % 45);
        ctx.fillStyle = "#142e20";
        ctx.fillRect(tx, 290 - th, 64, th + 20);
        ctx.fillStyle = "#1e4730";
        ctx.fillRect(tx + 8, 295 - th, 48, th - 10);
      }

      // Ground strip
      ctx.fillStyle = "#131c21";
      ctx.fillRect(0, 290, VIEW_W, VIEW_H - 290);
      ctx.fillStyle = "#22332a";
      ctx.fillRect(460, 290, VIEW_W - 460, VIEW_H - 290);
    }

    renderLoadingScreen(ctx) {
      this.renderDuskSkyline(ctx, this.time);

      // Fading in TIGER RUSH title
      const titleAlpha = Math.min(1, this.loadingProgress * 3.5);
      ctx.save();
      ctx.globalAlpha = titleAlpha;
      ctx.textAlign = "center";
      ctx.fillStyle = "#4d1d05";
      ctx.font = "bold 56px monospace";
      ctx.fillText("TIGER RUSH", VIEW_W / 2 + 4, 134);
      ctx.fillStyle = "#ffd166";
      ctx.fillText("TIGER RUSH", VIEW_W / 2, 130);

      ctx.fillStyle = "#8df2ae";
      ctx.font = "bold 13px monospace";
      ctx.fillText("VANDALUR WILDLIFE RESCUE OPERATION", VIEW_W / 2, 162);
      ctx.restore();

      // Progress bar frame
      const barW = 580;
      const barH = 28;
      const barX = (VIEW_W - barW) / 2;
      const barY = 390;

      ctx.fillStyle = "#101820";
      ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);
      ctx.strokeStyle = "#e5a93c";
      ctx.lineWidth = 3;
      ctx.strokeRect(barX - 4, barY - 4, barW + 8, barH + 8);

      const fillW = Math.round(barW * this.loadingProgress);
      ctx.fillStyle = "#2d7a47";
      ctx.fillRect(barX, barY, fillW, barH);
      ctx.fillStyle = "#44d17a";
      ctx.fillRect(barX, barY, fillW, 8);

      // Stamped tiger paw prints along the filled track
      for (let px = barX + 18; px < barX + fillW - 12; px += 38) {
        ctx.fillStyle = "#143820";
        ctx.fillRect(px, barY + 12, 8, 6);
        ctx.fillRect(px - 2, barY + 8, 3, 3);
        ctx.fillRect(px + 3, barY + 7, 3, 3);
        ctx.fillRect(px + 7, barY + 8, 3, 3);
      }

      // Animated pixel-art Kumki elephant walking across the top of the progress bar!
      const elephantX = barX + Math.max(16, fillW);
      const elephantY = barY - 22;
      TigerRush.sprites.drawElephant(
        ctx,
        elephantX,
        elephantY,
        1,
        0,
        this.time * 8,
        true,
        false,
        false
      );

      // Percentage counter (0% - 100%)
      const pct = Math.round(this.loadingProgress * 100);
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${pct}%`, VIEW_W / 2, barY + 54);

      // Rotating mission tips every ~2.5 seconds
      const tipIndex = Math.min(LOADING_TIPS.length - 1, Math.floor(this.loadingProgress * LOADING_TIPS.length));
      ctx.fillStyle = "#e6eef8";
      ctx.font = "13px monospace";
      ctx.fillText(LOADING_TIPS[tipIndex], VIEW_W / 2, barY + 84);
    }

    renderMenuBackdrop(ctx) {
      this.renderDuskSkyline(ctx, this.time);
      // Animated kumki patrol on dusk horizon
      const patrolX = ((this.time * 55) % (VIEW_W + 120)) - 60;
      TigerRush.sprites.drawElephant(ctx, patrolX, 345, 1, 0, this.time * 6, true, false, false);
    }
  }

  TigerRush.Game = Game;
})();
