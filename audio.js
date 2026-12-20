(function () {
  const TigerRush = (window.TigerRush = window.TigerRush || {});

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;

      this.enabled = true;
      this.volume = 0.75;

      this.currentTrack = null;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;
      this.stressLevel = 0;
      this.lastWarnTime = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.gain.value = 0.34;
        this.sfxGain.gain.value = 0.62;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer();
        this.nextNoteTime = this.ctx.currentTime + 0.05;
        this.applyVolume();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    createNoiseBuffer() {
      const length = this.ctx.sampleRate * 0.5;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setEnabled(enabled) {
      this.enabled = !!enabled;
      this.applyVolume();
    }

    setVolume(vol01) {
      this.volume = Math.max(0, Math.min(1, vol01));
      this.applyVolume();
    }

    applyVolume() {
      if (!this.ctx || !this.masterGain) return;
      const target = this.enabled ? this.volume : 0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }

    setStressLevel(stress) {
      this.stressLevel = stress;
    }

    playTrack(trackName) {
      if (this.currentTrack === trackName) return;
      this.currentTrack = trackName;
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      if (!this.schedulerTimer && trackName) {
        this.schedulerTimer = setInterval(() => this.scheduleLoop(), 40);
      }
      if (!trackName && this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
    }

    stopMusic() {
      this.playTrack(null);
    }

    getTrackData(track) {
      // 16-step or 32-step patterns in MIDI note numbers (0 = rest)
      if (track === "menu") {
        return {
          bpm: 96,
          leadWave: "triangle",
          lead: [
            69, 0, 72, 0, 76, 0, 72, 0,
            74, 0, 72, 69, 67, 0, 64, 0,
            69, 0, 72, 0, 79, 0, 76, 0,
            74, 0, 72, 0, 69, 0, 0, 0
          ],
          bass: [
            45, 0, 0, 45, 52, 0, 45, 0,
            43, 0, 0, 43, 50, 0, 43, 0,
            45, 0, 0, 45, 52, 0, 45, 0,
            41, 0, 43, 0, 45, 0, 0, 0
          ],
          arp: [
            57, 60, 64, 60, 57, 60, 64, 60,
            55, 59, 62, 59, 55, 59, 62, 59,
            57, 60, 64, 60, 57, 60, 64, 60,
            53, 57, 60, 55, 57, 60, 64, 60
          ],
          drums: false
        };
      }
      if (track === "level1") {
        return {
          bpm: 126,
          leadWave: "square",
          lead: [
            64, 0, 67, 69, 0, 71, 69, 67,
            64, 0, 62, 64, 0, 67, 64, 0,
            69, 0, 72, 74, 0, 72, 71, 69,
            67, 0, 64, 62, 64, 0, 0, 0
          ],
          bass: [
            40, 40, 0, 40, 47, 0, 40, 43,
            40, 40, 0, 40, 47, 0, 43, 38,
            45, 45, 0, 45, 52, 0, 45, 48,
            43, 43, 0, 43, 40, 0, 43, 47
          ],
          arp: [
            52, 55, 59, 55, 52, 55, 59, 55,
            52, 55, 59, 55, 52, 55, 59, 55,
            57, 60, 64, 60, 57, 60, 64, 60,
            55, 59, 62, 59, 52, 55, 59, 55
          ],
          drums: true
        };
      }
      if (track === "level2") {
        return {
          bpm: 108,
          leadWave: "triangle",
          lead: [
            62, 0, 0, 65, 69, 0, 67, 0,
            65, 0, 64, 62, 0, 60, 62, 0,
            62, 0, 65, 0, 70, 0, 69, 67,
            65, 0, 64, 0, 62, 0, 0, 0
          ],
          bass: [
            38, 0, 45, 0, 38, 0, 43, 0,
            38, 0, 45, 0, 41, 0, 43, 0,
            38, 0, 45, 0, 46, 0, 45, 0,
            41, 0, 40, 0, 38, 0, 45, 0
          ],
          arp: [
            50, 53, 57, 53, 50, 53, 57, 53,
            50, 53, 57, 53, 48, 52, 55, 52,
            50, 53, 58, 53, 50, 53, 57, 53,
            48, 52, 55, 52, 50, 53, 57, 53
          ],
          drums: true,
          stealthDrums: true
        };
      }
      // level3
      return {
        bpm: 136,
        leadWave: "square",
        lead: [
          67, 0, 71, 74, 0, 74, 76, 74,
          72, 0, 71, 69, 67, 0, 71, 0,
          69, 0, 72, 76, 0, 76, 79, 76,
          74, 0, 72, 71, 69, 0, 67, 0
        ],
        bass: [
          43, 43, 0, 43, 50, 0, 43, 47,
          48, 48, 0, 48, 45, 0, 43, 47,
          45, 45, 0, 45, 52, 0, 45, 48,
          50, 50, 0, 47, 45, 0, 43, 0
        ],
        arp: [
          55, 59, 62, 59, 55, 59, 62, 59,
          60, 64, 67, 64, 57, 60, 64, 60,
          57, 60, 64, 60, 57, 60, 64, 60,
          62, 66, 69, 66, 55, 59, 62, 59
        ],
        drums: true
      };
    }

    scheduleLoop() {
      if (!this.ctx || this.ctx.state !== "running" || !this.currentTrack) return;
      const track = this.getTrackData(this.currentTrack);
      const secPer16th = 60 / track.bpm / 4;

      if (this.nextNoteTime < this.ctx.currentTime) {
        this.nextNoteTime = this.ctx.currentTime + 0.02;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        this.scheduleStep(track, this.stepIndex, this.nextNoteTime, secPer16th);
        this.nextNoteTime += secPer16th;
        this.stepIndex = (this.stepIndex + 1) % track.lead.length;
      }
    }

    scheduleStep(track, idx, time, dur) {
      const leadNote = track.lead[idx];
      const bassNote = track.bass[idx];
      const arpNote = track.arp[idx];

      if (leadNote > 0) {
        this.playTone(
          midiToFreq(leadNote),
          time,
          dur * 1.4,
          track.leadWave,
          track.leadWave === "square" ? 0.14 : 0.24,
          this.musicGain
        );
      }

      if (bassNote > 0) {
        this.playTone(
          midiToFreq(bassNote),
          time,
          dur * 1.3,
          "triangle",
          0.26,
          this.musicGain
        );
      }

      if (arpNote > 0 && idx % 2 === 0) {
        this.playTone(
          midiToFreq(arpNote),
          time,
          dur * 0.85,
          "sine",
          0.11,
          this.musicGain
        );
      }

      if (track.drums) {
        if (track.stealthDrums) {
          if (idx % 4 === 0) this.playDrumKick(time, 0.16);
          if (idx % 8 === 4) this.playDrumHat(time, 0.05);
          if (idx % 8 === 6) this.playMarimbaTom(time, 145, 0.09);
        } else {
          if (idx % 4 === 0) this.playDrumKick(time, 0.22);
          if (idx % 8 === 4) this.playDrumSnare(time, 0.12);
          if (idx % 2 === 1) this.playDrumHat(time, 0.06);
        }
      }

      // Dynamic Level 3 high-stress heartbeat/pulse layer when stress > 70%
      if (this.currentTrack === "level3" && this.stressLevel > 70) {
        if (idx % 4 === 0 || idx % 4 === 1) {
          this.playTone(
            idx % 4 === 0 ? 78 : 66,
            time,
            dur * 0.7,
            "sawtooth",
            0.14,
            this.musicGain
          );
        }
        if (idx % 8 === 0) {
          this.playTone(midiToFreq(86), time, dur * 0.5, "square", 0.07, this.musicGain);
        }
      }
    }

    playTone(freq, time, duration, type, peakGain, dest) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }

    playDrumKick(time, level) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.12);
    }

    playDrumSnare(time, level) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1200, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(time);
      src.stop(time + 0.1);
    }

    playDrumHat(time, level) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(5200, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(time);
      src.stop(time + 0.05);
    }

    playMarimbaTom(time, freq, level) {
      this.playTone(freq, time, 0.12, "triangle", level, this.musicGain);
    }

    // --- SOUND EFFECTS ---

    playUiClick() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(660, t, 0.05, "square", 0.14, this.sfxGain);
      this.playTone(880, t + 0.03, 0.06, "square", 0.12, this.sfxGain);
    }

    playStep() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(92 + Math.random() * 14, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.08);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    playJump() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.16);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.19);
    }

    playLand() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }

    playCalmWave() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.playTone(f, t + i * 0.055, 0.28, "triangle", 0.22, this.sfxGain);
      });
    }

    playBaitDrop() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(260, t, 0.08, "triangle", 0.25, this.sfxGain);
      this.playTone(190, t + 0.06, 0.1, "sine", 0.22, this.sfxGain);
    }

    playTigerSniff() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(420, t, 0.05, "sine", 0.12, this.sfxGain);
      this.playTone(480, t + 0.08, 0.05, "sine", 0.12, this.sfxGain);
    }

    playTigerEat() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(220, t, 0.08, "triangle", 0.16, this.sfxGain);
      this.playTone(277, t + 0.07, 0.09, "triangle", 0.14, this.sfxGain);
    }

    playDartFire() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.11);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }

    playDartHit() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [784, 659.25, 523.25, 392].forEach((f, i) => {
        this.playTone(f, t + i * 0.09, 0.28, "triangle", 0.24, this.sfxGain);
      });
    }

    playDartReject() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(210, t, 0.1, "sawtooth", 0.14, this.sfxGain);
      this.playTone(170, t + 0.11, 0.14, "sawtooth", 0.14, this.sfxGain);
    }

    playCoin(combo = 1) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const semitones = Math.min(combo - 1, 10);
      const base = 784 * Math.pow(2, semitones / 12);
      this.playTone(base, t, 0.07, "square", 0.14, this.sfxGain);
      this.playTone(base * 1.5, t + 0.055, 0.14, "square", 0.14, this.sfxGain);
    }

    playBonusCoin() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [880, 1108.73, 1318.5, 1760].forEach((f, i) => {
        this.playTone(f, t + i * 0.05, 0.18, "square", 0.14, this.sfxGain);
      });
    }

    playPickup() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(523.25, t, 0.08, "triangle", 0.22, this.sfxGain);
      this.playTone(659.25, t + 0.07, 0.08, "triangle", 0.22, this.sfxGain);
      this.playTone(783.99, t + 0.14, 0.16, "triangle", 0.24, this.sfxGain);
    }

    playStressWarn() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastWarnTime < 0.9) return;
      this.lastWarnTime = now;
      this.playTone(310, now, 0.08, "sawtooth", 0.13, this.sfxGain);
      this.playTone(310, now + 0.12, 0.08, "sawtooth", 0.13, this.sfxGain);
    }

    playGateOpen() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(110, t, 0.35, "sawtooth", 0.18, this.sfxGain);
      this.playTone(587.33, t + 0.18, 0.15, "triangle", 0.22, this.sfxGain);
      this.playTone(880, t + 0.32, 0.28, "triangle", 0.22, this.sfxGain);
    }

    playCageLatch() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playTone(190, t, 0.08, "square", 0.18, this.sfxGain);
      this.playTone(260, t + 0.07, 0.07, "square", 0.18, this.sfxGain);
      this.playTone(659.25, t + 0.15, 0.16, "triangle", 0.22, this.sfxGain);
      this.playTone(1046.5, t + 0.26, 0.32, "triangle", 0.24, this.sfxGain);
    }

    playVictoryFanfare() {
      if (!this.ctx) return;
      this.stopMusic();
      const t = this.ctx.currentTime + 0.05;
      const melody = [
        [523.25, 0, 0.14],
        [659.25, 0.14, 0.14],
        [783.99, 0.28, 0.14],
        [1046.5, 0.44, 0.38],
        [783.99, 0.84, 0.14],
        [1046.5, 1.0, 0.6]
      ];
      melody.forEach(([f, offset, dur]) => {
        this.playTone(f, t + offset, dur, "square", 0.18, this.sfxGain);
        this.playTone(f * 0.5, t + offset, dur, "triangle", 0.22, this.sfxGain);
      });
    }

    playDefeatSting() {
      if (!this.ctx) return;
      this.stopMusic();
      const t = this.ctx.currentTime + 0.05;
      const notes = [
        [392.0, 0, 0.22],
        [349.23, 0.24, 0.22],
        [329.63, 0.48, 0.24],
        [261.63, 0.74, 0.55]
      ];
      notes.forEach(([f, offset, dur]) => {
        this.playTone(f, t + offset, dur, "triangle", 0.24, this.sfxGain);
      });
    }
  }

  TigerRush.audio = new AudioEngine();
})();
