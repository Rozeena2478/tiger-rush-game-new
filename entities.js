(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    const steps = 10;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      if (pointInRect(sx, sy, r)) return true;
    }
    return false;
  }

  const LOW_OBSTACLES = new Set(["log", "cone", "rock", "scooter"]);

  TigerRush.physics = {
    circleIntersectsRect,
    pointInRect,

    isOverType(x, y, radius, level, typeName) {
      for (const o of level.obstacles) {
        if (o.type === typeName && circleIntersectsRect(x, y, radius, o)) {
          return true;
        }
      }
      return false;
    },

    isOverLowObstacle(x, y, radius, level) {
      for (const o of level.obstacles) {
        if (LOW_OBSTACLES.has(o.type) && circleIntersectsRect(x, y, radius, o)) {
          return true;
        }
      }
      return false;
    },

    isOnStreamCrossing(x, y, level) {
      for (const b of level.bridges) {
        if (x >= b.x + 2 && x <= b.x + b.w - 2 && y >= b.y + 6 && y <= b.y + b.h - 6) {
          return true;
        }
      }
      if (level.shallowCrossings) {
        for (const sc of level.shallowCrossings) {
          if (x >= sc.x + 2 && x <= sc.x + sc.w - 2 && y >= sc.y + 4 && y <= sc.y + sc.h - 4) {
            return true;
          }
        }
      }
      return false;
    },

    isBlocked(x, y, radius, level, ignoreLow = false, ignoreLogs = false) {
      if (x < radius || y < radius || x > level.width - radius || y > level.height - radius) {
        return true;
      }
      for (const o of level.obstacles) {
        if (ignoreLow && LOW_OBSTACLES.has(o.type)) continue;
        if (ignoreLogs && o.type === "log") continue;
        if (circleIntersectsRect(x, y, radius, o)) return true;
      }
      if (level.gateRect && !level.gateUnlocked) {
        if (circleIntersectsRect(x, y, radius, level.gateRect)) return true;
      }
      if (level.stream) {
        if (circleIntersectsRect(x, y, radius * 0.75, level.stream)) {
          if (!this.isOnStreamCrossing(x, y, level)) return true;
        }
      }
      return false;
    },

    moveCircle(entity, dx, dy, level, ignoreLow = false, ignoreLogs = false) {
      const nextX = entity.x + dx;
      if (!this.isBlocked(nextX, entity.y, entity.radius, level, ignoreLow, ignoreLogs)) {
        entity.x = nextX;
      } else if (Math.abs(dx) > 0.01 && Math.abs(dy) < 0.5) {
        // Gentle corner-slide nudge on Y when moving horizontally into an edge
        for (const nudge of [-5, 5, -10, 10]) {
          if (!this.isBlocked(nextX, entity.y + nudge, entity.radius, level, ignoreLow, ignoreLogs)) {
            entity.y += Math.sign(nudge) * Math.min(Math.abs(dx), 3);
            break;
          }
        }
      }

      const nextY = entity.y + dy;
      if (!this.isBlocked(entity.x, nextY, entity.radius, level, ignoreLow, ignoreLogs)) {
        entity.y = nextY;
      } else if (Math.abs(dy) > 0.01 && Math.abs(dx) < 0.5) {
        // Gentle corner-slide nudge on X when moving vertically into an edge
        for (const nudge of [-5, 5, -10, 10]) {
          if (!this.isBlocked(entity.x + nudge, nextY, entity.radius, level, ignoreLow, ignoreLogs)) {
            entity.x += Math.sign(nudge) * Math.min(Math.abs(dy), 3);
            break;
          }
        }
      }
    },

    hasLineOfSight(x1, y1, x2, y2, level) {
      for (const o of level.obstacles) {
        if (o.type === "cone" || o.type === "scooter") continue;
        if (segmentIntersectsRect(x1, y1, x2, y2, o)) return false;
      }
      for (const g of level.tallGrass) {
        if (segmentIntersectsRect(x1, y1, x2, y2, g)) return false;
      }
      return true;
    },

    isInTallGrass(x, y, level) {
      for (const g of level.tallGrass) {
        if (pointInRect(x, y, g)) return true;
      }
      return false;
    },

    isInMud(x, y, level) {
      for (const m of level.mudPuddles) {
        if (pointInRect(x, y, m)) return true;
      }
      return false;
    }
  };

  class PlayerElephant {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 18;
      this.speed = 215;
      this.dirX = 1;
      this.dirY = 0;
      this.walkPhase = 0;
      this.isMoving = false;
      this.stepTimer = 0;
      this.calmCooldown = 0;
      this.calmMaxCooldown = 2.1;
      this.dartCooldown = 0;
      this.jumpTimer = 0;
      this.jumpDuration = 0.54;
      this.jumpCooldown = 0;
      this.jumpMaxCooldown = 0.25;
      this.jumpZ = 0;
    }

    triggerJump(game) {
      if (this.jumpTimer > 0 || this.jumpCooldown > 0) return false;
      this.jumpTimer = this.jumpDuration;
      TigerRush.audio.playJump();
      if (game) game.spawnDust(this.x, this.y + 14, 4);
      return true;
    }

    update(dt, input, level, game) {
      if (this.jumpCooldown > 0) this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);

      const wasJumping = this.jumpTimer > 0;
      const steppingOnLog = TigerRush.physics.isOverType(this.x, this.y, this.radius, level, "log");
      if (this.jumpTimer > 0) {
        this.jumpTimer = Math.max(0, this.jumpTimer - dt);
        const progress = 1 - this.jumpTimer / this.jumpDuration;
        this.jumpZ = Math.sin(progress * Math.PI) * 32;
      } else if (TigerRush.physics.isOverLowObstacle(this.x, this.y, this.radius, level)) {
        // Gentle step-up over low logs/obstacles so the elephant never snags
        this.jumpZ = steppingOnLog ? 4 : 6;
      } else {
        if (this.jumpZ > 10 || (wasJumping && this.jumpZ > 0)) {
          this.jumpCooldown = this.jumpMaxCooldown;
          TigerRush.audio.playLand();
          game.spawnDust(this.x, this.y + 14, 4);
        }
        this.jumpZ = 0;
      }

      const ignoreLow = this.jumpTimer > 0 || (this.jumpZ > 5);
      const ignoreLogs = true; // Kumki elephant can always step smoothly over low fallen logs

      let mx = 0;
      let my = 0;
      if (input.up) my -= 1;
      if (input.down) my += 1;
      if (input.left) mx -= 1;
      if (input.right) mx += 1;

      const len = Math.hypot(mx, my);
      this.isMoving = len > 0.01;

      if (this.isMoving) {
        mx /= len;
        my /= len;
        this.dirX = mx;
        this.dirY = my;

        let spd = this.speed;
        if (this.jumpTimer > 0) {
          spd *= 1.18;
        } else {
          if (steppingOnLog) spd *= 0.78;
          if (TigerRush.physics.isInMud(this.x, this.y, level)) spd *= 0.76;
          if (TigerRush.physics.isInTallGrass(this.x, this.y, level)) spd *= 0.9;
        }

        TigerRush.physics.moveCircle(this, mx * spd * dt, my * spd * dt, level, ignoreLow, ignoreLogs);

        if (this.jumpZ === 0) {
          this.walkPhase += dt * 7.5;
          this.stepTimer -= dt;
          if (this.stepTimer <= 0) {
            this.stepTimer = 0.28;
            TigerRush.audio.playStep();
            game.spawnDust(this.x, this.y + 14, 2);
          }
        }
      }

      if (this.calmCooldown > 0) this.calmCooldown = Math.max(0, this.calmCooldown - dt);
      if (this.dartCooldown > 0) this.dartCooldown = Math.max(0, this.dartCooldown - dt);
    }
  }

  TigerRush.PlayerElephant = PlayerElephant;
})();
