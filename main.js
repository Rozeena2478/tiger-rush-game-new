(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  const STORAGE_KEY_STATS = "tiger_rush_stats_v1";
  const STORAGE_KEY_SETTINGS = "tiger_rush_settings_v1";

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STATS);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { bestScore: 0, bestRank: "-", rescues: 0 };
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(stats));
    } catch (_) {}
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { soundEnabled: true, volume: 0.75, screenShake: true, showRadar: true };
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch (_) {}
  }

  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    const btnSkipLoad = document.getElementById("btn-skip-load");
    const menuOverlay = document.getElementById("menu-overlay");
    const howtoOverlay = document.getElementById("howto-overlay");
    const settingsOverlay = document.getElementById("settings-overlay");
    const pauseOverlay = document.getElementById("pause-overlay");
    const endOverlay = document.getElementById("end-overlay");
    const hudQuick = document.getElementById("hud-quick-controls");

    const stats = loadStats();
    let settingsReturnTo = "MENU";

    const ui = {
      refreshMenuStats() {
        document.getElementById("menu-best-score").textContent = stats.bestScore;
        document.getElementById("menu-best-rank").textContent = stats.bestRank;
        document.getElementById("menu-rescues").textContent = stats.rescues;
      },

      syncOverlays(mode) {
        btnSkipLoad.classList.toggle("hidden", mode !== "LOADING");
        menuOverlay.classList.toggle("hidden", mode !== "MENU");
        pauseOverlay.classList.toggle("hidden", mode !== "PAUSED");
        hudQuick.classList.toggle("hidden", mode !== "PLAYING" && mode !== "PAUSED");
        if (mode !== "ENDED") endOverlay.classList.add("hidden");
        if (mode === "MENU") this.refreshMenuStats();
      },

      showEndScreen(summary) {
        this.syncOverlays("ENDED");
        endOverlay.classList.remove("hidden");

        const badge = document.getElementById("end-badge");
        const title = document.getElementById("end-title");
        badge.textContent = summary.victory ? "RESCUE COMPLETE" : "MISSION INCOMPLETE";
        badge.classList.toggle("defeat-tag", !summary.victory);
        title.textContent = summary.victory ? "TIGER SAFELY REHABILITATED!" : "RESCUE FAILED";
        document.getElementById("end-subtitle").textContent = summary.reason;

        document.getElementById("end-coins").textContent = `${summary.coinsCollected} (+${summary.coinScore})`;
        document.getElementById("end-secrets").textContent = `${summary.secretsFound} / ${summary.totalSecrets}`;
        document.getElementById("end-time-bonus").textContent = `+${summary.timeBonus}`;
        document.getElementById("end-calm-bonus").textContent = `+${summary.calmBonus}`;
        document.getElementById("end-total").textContent = summary.totalScore;
        document.getElementById("end-rank").textContent = summary.rank;

        if (summary.victory) {
          stats.rescues += 1;
          if (summary.totalScore > stats.bestScore) {
            stats.bestScore = summary.totalScore;
          }
          const rankOrder = { S: 4, A: 3, B: 2, C: 1, "-": 0 };
          if ((rankOrder[summary.rank] || 0) > (rankOrder[stats.bestRank] || 0)) {
            stats.bestRank = summary.rank;
          }
          saveStats(stats);
        }
      }
    };

    const game = new TigerRush.Game(canvas, ui);
    TigerRush.activeGame = game;
    game.settings = Object.assign(game.settings, loadSettings());
    TigerRush.audio.setEnabled(game.settings.soundEnabled);
    TigerRush.audio.setVolume(game.settings.volume);

    ui.syncOverlays("LOADING");

    // Settings UI sync
    const toggleSoundBtn = document.getElementById("toggle-sound");
    const sliderVolume = document.getElementById("slider-volume");
    const volumeLabel = document.getElementById("volume-label");
    const toggleShakeBtn = document.getElementById("toggle-shake");
    const toggleRadarBtn = document.getElementById("toggle-radar");
    const btnHudMute = document.getElementById("btn-hud-mute");

    function syncSettingsUI() {
      const s = game.settings;
      toggleSoundBtn.textContent = s.soundEnabled ? "ON" : "OFF";
      toggleSoundBtn.classList.toggle("is-off", !s.soundEnabled);
      btnHudMute.textContent = s.soundEnabled ? "SFX: ON" : "SFX: OFF";

      const pct = Math.round(s.volume * 100);
      sliderVolume.value = pct;
      volumeLabel.textContent = `${pct}%`;

      toggleShakeBtn.textContent = s.screenShake ? "ON" : "OFF";
      toggleShakeBtn.classList.toggle("is-off", !s.screenShake);

      toggleRadarBtn.textContent = s.showRadar ? "ON" : "OFF";
      toggleRadarBtn.classList.toggle("is-off", !s.showRadar);
    }
    syncSettingsUI();

    function unlockAudio() {
      TigerRush.audio.init();
    }

    // Button listeners
    btnSkipLoad.addEventListener("click", () => {
      unlockAudio();
      TigerRush.audio.playUiClick();
      game.skipLoading();
    });

    document.getElementById("btn-play").addEventListener("click", () => {
      unlockAudio();
      TigerRush.audio.playUiClick();
      game.startNewRun();
    });

    document.getElementById("btn-howto").addEventListener("click", () => {
      unlockAudio();
      TigerRush.audio.playUiClick();
      menuOverlay.classList.add("hidden");
      howtoOverlay.classList.remove("hidden");
    });

    document.getElementById("btn-howto-close").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      howtoOverlay.classList.add("hidden");
      menuOverlay.classList.remove("hidden");
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      unlockAudio();
      TigerRush.audio.playUiClick();
      settingsReturnTo = "MENU";
      menuOverlay.classList.add("hidden");
      settingsOverlay.classList.remove("hidden");
    });

    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      settingsReturnTo = "PAUSED";
      pauseOverlay.classList.add("hidden");
      settingsOverlay.classList.remove("hidden");
    });

    document.getElementById("btn-settings-close").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      settingsOverlay.classList.add("hidden");
      if (settingsReturnTo === "PAUSED") {
        pauseOverlay.classList.remove("hidden");
      } else {
        menuOverlay.classList.remove("hidden");
      }
    });

    toggleSoundBtn.addEventListener("click", () => {
      unlockAudio();
      game.settings.soundEnabled = !game.settings.soundEnabled;
      TigerRush.audio.setEnabled(game.settings.soundEnabled);
      TigerRush.audio.playUiClick();
      saveSettings(game.settings);
      syncSettingsUI();
    });

    sliderVolume.addEventListener("input", () => {
      unlockAudio();
      game.settings.volume = Number(sliderVolume.value) / 100;
      TigerRush.audio.setVolume(game.settings.volume);
      saveSettings(game.settings);
      syncSettingsUI();
    });

    toggleShakeBtn.addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.settings.screenShake = !game.settings.screenShake;
      saveSettings(game.settings);
      syncSettingsUI();
    });

    toggleRadarBtn.addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.settings.showRadar = !game.settings.showRadar;
      saveSettings(game.settings);
      syncSettingsUI();
    });

    btnHudMute.addEventListener("click", () => {
      unlockAudio();
      game.settings.soundEnabled = !game.settings.soundEnabled;
      TigerRush.audio.setEnabled(game.settings.soundEnabled);
      saveSettings(game.settings);
      syncSettingsUI();
    });

    document.getElementById("btn-hud-pause").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.togglePause();
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.togglePause();
    });

    document.getElementById("btn-restart").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.startNewRun();
    });

    document.getElementById("btn-quit").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      game.enterMainMenu();
    });

    document.getElementById("btn-play-again").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      endOverlay.classList.add("hidden");
      game.startNewRun();
    });

    document.getElementById("btn-end-menu").addEventListener("click", () => {
      TigerRush.audio.playUiClick();
      endOverlay.classList.add("hidden");
      game.enterMainMenu();
    });

    // Keyboard controls
    window.addEventListener("keydown", (e) => {
      unlockAudio();
      const code = e.code;

      if (code === "KeyW" || code === "ArrowUp") game.input.up = true;
      if (code === "KeyS" || code === "ArrowDown") game.input.down = true;
      if (code === "KeyA" || code === "ArrowLeft") game.input.left = true;
      if (code === "KeyD" || code === "ArrowRight") game.input.right = true;

      if (code === "Space") {
        if (game.mode === "PLAYING") {
          e.preventDefault();
          game.triggerCalmWave();
        }
      } else if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyJ") {
        if (game.mode === "PLAYING") {
          e.preventDefault();
          game.triggerJump();
        }
      } else if (code === "KeyE") {
        if (game.mode === "PLAYING") {
          e.preventDefault();
          game.dropMeatBait();
        }
      } else if (code === "Escape" || code === "KeyP") {
        if (game.mode === "PLAYING" || game.mode === "PAUSED") {
          e.preventDefault();
          game.togglePause();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      const code = e.code;
      if (code === "KeyW" || code === "ArrowUp") game.input.up = false;
      if (code === "KeyS" || code === "ArrowDown") game.input.down = false;
      if (code === "KeyA" || code === "ArrowLeft") game.input.left = false;
      if (code === "KeyD" || code === "ArrowRight") game.input.right = false;
    });

    // Mouse aim, left-click dart, right-click bait
    function updateMousePos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      game.mouse.x = (e.clientX - rect.left) * scaleX;
      game.mouse.y = (e.clientY - rect.top) * scaleY;
      game.mouse.worldX = game.mouse.x + game.camX;
      game.mouse.worldY = game.mouse.y + game.camY;
    }

    canvas.addEventListener("mousemove", updateMousePos);

    canvas.addEventListener("mousedown", (e) => {
      unlockAudio();
      updateMousePos(e);
      if (game.mode !== "PLAYING") return;

      if (e.button === 0) {
        game.fireTranquilizerDart();
      } else if (e.button === 2) {
        game.dropMeatBait();
      }
    });

    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });

    // Main RAF loop
    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      game.update(dt, now);
      game.render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})();
