(() => {
  "use strict";

  const STORAGE_KEY = "lava_steps_settings_v1";
  const DEFAULT_SETTINGS = {
    soundVolume: 80,
    musicVolume: 60,
    reduceMotion: false,
  };

  // DOM Elements
  const startScreen = document.getElementById("start-screen");
  const gameScreen = document.getElementById("game-screen");
  const menuButtons = Array.from(document.querySelectorAll(".menu-panel .menu-btn"));

  const btnStart = document.getElementById("btn-start");
  const btnHowToPlay = document.getElementById("btn-how-to-play");
  const btnOptions = document.getElementById("btn-options");

  const modalOverlay = document.getElementById("modal-overlay");
  const modalTitle = document.getElementById("modal-title");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const panelLevels = document.getElementById("panel-levels");
  const panelHowToPlay = document.getElementById("panel-how-to-play");
  const panelOptions = document.getElementById("panel-options");
  const levelFeedback = document.getElementById("level-feedback");

  const optSound = document.getElementById("opt-sound");
  const optMusic = document.getElementById("opt-music");
  const optSoundVal = document.getElementById("opt-sound-val");
  const optMusicVal = document.getElementById("opt-music-val");
  const optReduceMotion = document.getElementById("opt-reduce-motion");
  const btnResetOptions = document.getElementById("btn-reset-options");
  const btnSaveOptions = document.getElementById("btn-save-options");

  const btnBackMenu = document.getElementById("btn-back-menu");
  const btnRestartLevel = document.getElementById("btn-restart-level");
  const hudStage = document.getElementById("hud-stage");
  const hudTimer = document.getElementById("hud-timer");
  const hudTargets = document.getElementById("hud-targets");
  const hudCheckpoint = document.getElementById("hud-checkpoint");
  const hudLavaFill = document.getElementById("hud-lava-fill");
  const hudStatus = document.getElementById("hud-status");
  const levelCompleteOverlay = document.getElementById("level-complete-overlay");
  const completeKicker = document.getElementById("complete-kicker");
  const completeTitle = document.getElementById("complete-title");
  const completeTime = document.getElementById("complete-time");
  const completeNote = document.getElementById("complete-note");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnNextStage = document.getElementById("btn-next-stage");
  const btnReplayCampaign = document.getElementById("btn-replay-campaign");
  const btnCompleteMenu = document.getElementById("btn-complete-menu");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const touchLeft = document.getElementById("touch-left");
  const touchRight = document.getElementById("touch-right");
  const touchJump = document.getElementById("touch-jump");

  let settings = loadSettings();
  let lastFocusedElement = null;
  let audioCtx = null;

  // --- Audio Helpers (Web Audio API, zero external assets) ---
  function playTone(freq, duration, type = "triangle", gainScale = 0.14) {
    if (settings.soundVolume <= 0) return;
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtx) audioCtx = new AudioContextCtor();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const volume = (settings.soundVolume / 100) * gainScale;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }

  // --- Settings Persistence ---
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function applySettingsToUI() {
    optSound.value = settings.soundVolume;
    optMusic.value = settings.musicVolume;
    optSoundVal.textContent = `${settings.soundVolume}%`;
    optMusicVal.textContent = `${settings.musicVolume}%`;
    optReduceMotion.checked = settings.reduceMotion;
    document.body.classList.toggle("reduce-motion", settings.reduceMotion);
  }

  // --- Modal Management ---
  function openModal(title, panelEl, triggerEl) {
    lastFocusedElement = triggerEl || document.activeElement;
    modalTitle.textContent = title;
    panelLevels.hidden = panelEl !== panelLevels;
    panelHowToPlay.hidden = panelEl !== panelHowToPlay;
    panelOptions.hidden = panelEl !== panelOptions;
    levelFeedback.textContent = "";
    modalOverlay.hidden = false;
    playTone(520, 0.08);
    btnCloseModal.focus();
  }

  function closeModal() {
    if (modalOverlay.hidden) return;
    modalOverlay.hidden = true;
    playTone(360, 0.07);
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  // --- Menu Keyboard Navigation ---
  menuButtons.forEach((btn, idx) => {
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        menuButtons[(idx + 1) % menuButtons.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        menuButtons[(idx - 1 + menuButtons.length) % menuButtons.length].focus();
      }
    });
  });

  // --- Menu Button Handlers ---
  btnStart.addEventListener("click", () => {
    playTone(620, 0.12);
    startStage(1);
  });

  btnHowToPlay.addEventListener("click", () => openModal("HOW TO PLAY", panelHowToPlay, btnHowToPlay));
  btnOptions.addEventListener("click", () => {
    applySettingsToUI();
    openModal("OPTIONS", panelOptions, btnOptions);
  });

  btnCloseModal.addEventListener("click", closeModal);
  btnSaveOptions.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  // Level Select cards
  document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
      const levelNum = Number(card.dataset.level);
      if (levelNum >= 1 && levelNum <= 10) {
        closeModal();
        startStage(levelNum);
      } else {
        playTone(220, 0.1, "sawtooth", 0.08);
        levelFeedback.textContent = `Stage ${levelNum} is an upcoming placeholder—more stages coming soon!`;
      }
    });
  });

  // Options controls
  optSound.addEventListener("input", () => {
    settings.soundVolume = Number(optSound.value);
    optSoundVal.textContent = `${settings.soundVolume}%`;
    saveSettings();
  });

  optMusic.addEventListener("input", () => {
    settings.musicVolume = Number(optMusic.value);
    optMusicVal.textContent = `${settings.musicVolume}%`;
    saveSettings();
  });

  optReduceMotion.addEventListener("change", () => {
    settings.reduceMotion = optReduceMotion.checked;
    applySettingsToUI();
    saveSettings();
  });

  btnResetOptions.addEventListener("click", () => {
    settings = { ...DEFAULT_SETTINGS };
    applySettingsToUI();
    saveSettings();
    playTone(460, 0.08);
  });

  // --- Stages 1 & 2 ---
  const keys = { left: false, right: false, jump: false };
  const LAVA_START_Y = 516;
  const LAVA_EXIT_Y = 256;
  let currentStage = 1;
  let animFrameId = null;
  let lastTime = 0;
  let gameState = null;

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds * 10) % 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function makePlatform(x, y, w, h, options = {}) {
    return {
      x,
      y,
      w,
      h,
      crumbling: Boolean(options.crumbling),
      crumbleTime: options.crumbleTime || 0.85,
      reformTime: options.reformTime || 0,
      reformTimer: 0,
      trap: Boolean(options.trap),
      moving: Boolean(options.moving),
      startX: options.startX ?? x,
      startY: options.startY ?? y,
      endX: options.endX ?? x,
      endY: options.endY ?? y,
      moveSpeed: options.moveSpeed || 0.9,
      dx: 0,
      dy: 0,
      dirX: 1,
      state: "solid",
      timer: 0,
      shake: 0,
      tilt: 0,
      dropY: 0,
      dropVy: 0,
    };
  }

  function createStageState(stageNum) {
    if (stageNum === 10) {
      return {
        stage: 10,
        stageLabel: "Stage 10: The Final Ascent",
        kickerLabel: "STAGE 10 · THE FINAL ASCENT",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaStartY: 500,
        lavaY: 500,
        lavaExitY: 96,
        lavaSpeed: 7.8,
        player: {
          x: 76,
          y: 382,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        checkpoint: {
          x: 402,
          y: 342,
          spawnX: 388,
          spawnY: 302,
          resetLavaY: 468,
          active: false,
        },
        targets: [
          { id: "A", label: "Target A", x: 96, y: 280, radius: 17, active: false },
          { id: "B", label: "Target B", x: 706, y: 296, radius: 17, active: false },
        ],
        exit: { x: 846, y: 24, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent on left edge of Top Exit Ledge (timed on the final ascent jump)
          { x: 782, y: 96, w: 22, height: 84, phase: 0.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (lower-left)
          makePlatform(28, 422, 138, 28),
          // Target Branch A (left)
          makePlatform(198, 374, 96, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.0 }),
          makePlatform(42, 318, 118, 24),
          // Middle Checkpoint Ledge (stable)
          makePlatform(330, 342, 146, 24),
          // Target Branch B (right from checkpoint)
          makePlatform(516, 368, 92, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.0 }),
          makePlatform(646, 334, 120, 24),
          // Final Ascent (after checkpoint): moving stone transfer -> narrow disappearing steps -> top exit
          makePlatform(356, 266, 88, 20, {
            moving: true,
            startX: 356,
            startY: 266,
            endX: 438,
            endY: 234,
            moveSpeed: 1.0,
          }),
          makePlatform(562, 196, 72, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.0 }),
          makePlatform(668, 150, 68, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.0 }),
          // Top Exit Ledge (top-right)
          makePlatform(774, 96, 158, 28),
        ],
      };
    }

    if (stageNum === 9) {
      return {
        stage: 9,
        stageLabel: "Stage 9: Ember Gauntlet",
        kickerLabel: "STAGE 9 · EMBER GAUNTLET",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaStartY: 504,
        lavaY: 504,
        lavaExitY: 146,
        lavaSpeed: 6.8,
        player: {
          x: 76,
          y: 382,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        checkpoint: {
          x: 386,
          y: 342,
          spawnX: 372,
          spawnY: 302,
          resetLavaY: 468,
          active: false,
        },
        targets: [
          { id: "A", label: "Target A", x: 96, y: 186, radius: 17, active: false },
        ],
        exit: { x: 876, y: 74, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent on left edge of Exit Ledge (timed with final gauntlet jump)
          { x: 826, y: 146, w: 22, height: 84, phase: 0.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (lower-left)
          makePlatform(28, 422, 138, 28),
          // Entry disappearing step
          makePlatform(204, 380, 88, 18, { crumbling: true, crumbleTime: 1.0, reformTime: 2.0 }),
          // Stable Middle Checkpoint Ledge
          makePlatform(318, 342, 136, 24),
          // Short side branch (upper-left) to Target A
          makePlatform(196, 274, 92, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.0 }),
          makePlatform(42, 224, 116, 24),
          // Stable Planning Ledge before the gauntlet
          makePlatform(470, 294, 112, 24),
          // Gauntlet sequence: disappearing step -> moving stone -> disappearing step
          makePlatform(616, 266, 72, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.0 }),
          makePlatform(716, 238, 80, 20, {
            moving: true,
            startX: 716,
            startY: 238,
            endX: 774,
            endY: 238,
            moveSpeed: 1.0,
          }),
          makePlatform(702, 174, 68, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.0 }),
          // High Exit Ledge (top-right)
          makePlatform(822, 146, 116, 28),
        ],
      };
    }

    if (stageNum === 8) {
      return {
        stage: 8,
        stageLabel: "Stage 8: Rising Inferno",
        kickerLabel: "STAGE 8 · RISING INFERNO",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaStartY: 494,
        lavaY: 494,
        lavaExitY: 104,
        lavaSpeed: 8.5,
        player: {
          x: 84,
          y: 382,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        targets: [
          { id: "A", label: "Target A", x: 118, y: 148, radius: 17, active: false },
        ],
        exit: { x: 826, y: 32, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent 1 on right edge of Stable Ledge 1 (left side safe)
          { x: 472, y: 332, w: 24, height: 96, phase: 0.0, state: "cooldown", rumble: 0 },
          // Vent 2 on left edge of High Exit Ledge (right side safe for exit)
          { x: 744, y: 104, w: 24, height: 84, phase: 2.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (lower-left)
          makePlatform(34, 422, 150, 28),
          // Disappearing Step 1
          makePlatform(224, 374, 100, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.0 }),
          // Stable Ledge 1 (lower-center)
          makePlatform(368, 332, 136, 24),
          // Moving stone platform (diagonal upward lift)
          makePlatform(545, 306, 92, 20, {
            moving: true,
            startX: 545,
            startY: 306,
            endX: 615,
            endY: 244,
            moveSpeed: 0.95,
          }),
          // Stable Ledge 2 (mid-center hub)
          makePlatform(410, 214, 146, 24),
          // Short side branch left to Target A (returns to Stable Ledge 2)
          makePlatform(242, 214, 96, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.0 }),
          makePlatform(68, 186, 126, 24),
          // Final climb step to top exit
          makePlatform(598, 162, 92, 18, { crumbling: true, crumbleTime: 1.0, reformTime: 2.0 }),
          // High Exit Ledge (top-right)
          makePlatform(735, 104, 160, 28),
        ],
      };
    }

    if (stageNum === 7) {
      return {
        stage: 7,
        stageLabel: "Stage 7: Split Path",
        kickerLabel: "STAGE 7 · SPLIT PATH",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaStartY: 510,
        lavaY: 510,
        lavaExitY: 174,
        lavaSpeed: 5.5,
        player: {
          x: 84,
          y: 382,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        checkpoint: {
          x: 470,
          y: 342,
          spawnX: 456,
          spawnY: 302,
          resetLavaY: 486,
          active: false,
        },
        targets: [
          { id: "A", label: "Target A", x: 92, y: 198, radius: 17, active: false },
          { id: "B", label: "Target B", x: 886, y: 146, radius: 17, active: false },
        ],
        exit: { x: 456, y: 102, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent on Branch A landing edge (left side of Target A ledge stays safe)
          { x: 152, y: 236, w: 24, height: 96, phase: 0.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (bottom-left)
          makePlatform(34, 422, 148, 28),
          // Entry step to central hub
          makePlatform(226, 382, 112, 18, { crumbling: true, crumbleTime: 1.15, reformTime: 2.0 }),
          // Stable Central Hub Ledge (checkpoint)
          makePlatform(385, 342, 170, 26),
          // Branch A (left): wider disappearing platform + Target A ledge with vent
          makePlatform(225, 286, 122, 18, { crumbling: true, crumbleTime: 1.2, reformTime: 2.0 }),
          makePlatform(48, 236, 136, 24),
          // Branch B (right): moving stone platform + narrower disappearing step + Target B ledge
          makePlatform(576, 302, 84, 20, {
            moving: true,
            startX: 576,
            startY: 302,
            endX: 656,
            endY: 256,
            moveSpeed: 0.95,
          }),
          makePlatform(756, 222, 66, 18, { crumbling: true, crumbleTime: 1.0, reformTime: 2.0 }),
          makePlatform(838, 184, 96, 24),
          // Center climb step & Top-Center Exit Ledge
          makePlatform(430, 256, 92, 18, { crumbling: true, crumbleTime: 1.1, reformTime: 2.0 }),
          makePlatform(416, 174, 132, 26),
        ],
      };
    }

    if (stageNum === 6) {
      return {
        stage: 6,
        stageLabel: "Stage 6: The Narrow Crossing",
        kickerLabel: "STAGE 6 · THE NARROW CROSSING",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaStartY: 492,
        lavaY: 492,
        lavaExitY: 204,
        lavaSpeed: 5.5,
        player: {
          x: 72,
          y: 356,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        checkpoint: {
          x: 576,
          y: 326,
          spawnX: 562,
          spawnY: 286,
          resetLavaY: 472,
          active: false,
        },
        exit: { x: 878, y: 132, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent near the moving platform's landing edge on the checkpoint ledge
          { x: 500, y: 326, w: 24, height: 100, phase: 0.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (left)
          makePlatform(24, 396, 136, 28),
          // Disappearing Step 1
          makePlatform(196, 374, 84, 18, { crumbling: true, crumbleTime: 1.0, reformTime: 2.2 }),
          // Moving stone platform across the dangerous gap
          makePlatform(306, 356, 84, 20, {
            moving: true,
            startX: 306,
            startY: 356,
            endX: 382,
            endY: 356,
            moveSpeed: 0.95,
          }),
          // Stable checkpoint ledge (middle)
          makePlatform(492, 326, 136, 24),
          // Narrower disappearing platforms after checkpoint
          makePlatform(662, 284, 68, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.2 }),
          makePlatform(760, 244, 64, 18, { crumbling: true, crumbleTime: 0.95, reformTime: 2.2 }),
          // Safe exit ledge (right)
          makePlatform(846, 204, 96, 28),
        ],
      };
    }

    if (stageNum === 5) {
      return {
        stage: 5,
        stageLabel: "Stage 5: Shifting Ground",
        kickerLabel: "STAGE 5 · SHIFTING GROUND",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaY: LAVA_START_Y,
        lavaExitY: 184,
        lavaSpeed: 5.5,
        player: {
          x: 78,
          y: 366,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
          standingOn: null,
        },
        exit: { x: 848, y: 112, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent 1 on left edge of upper Stable Ledge 2 (right side is safe to pause)
          { x: 636, y: 214, w: 24, height: 96, phase: 0.0, state: "cooldown", rumble: 0 },
          // Vent 2 on right edge of lower Stable Mid-Low Ledge (left side is safe to pause)
          { x: 604, y: 348, w: 24, height: 100, phase: 2.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (left)
          makePlatform(28, 406, 150, 28),
          // Safer upper route: disappearing steps + stable pause ledges
          makePlatform(190, 344, 96, 18, { crumbling: true, crumbleTime: 1.1, reformTime: 2.2 }),
          makePlatform(325, 292, 132, 24),
          makePlatform(495, 248, 96, 18, { crumbling: true, crumbleTime: 1.1, reformTime: 2.2 }),
          makePlatform(625, 214, 122, 24),
          // Faster lower route: moving stone platforms + stable vent pause ledge
          makePlatform(220, 382, 98, 20, {
            moving: true,
            startX: 220,
            startY: 382,
            endX: 390,
            endY: 382,
            moveSpeed: 0.85,
          }),
          makePlatform(525, 348, 112, 24),
          makePlatform(668, 306, 94, 20, {
            moving: true,
            startX: 668,
            startY: 306,
            endX: 688,
            endY: 226,
            moveSpeed: 0.9,
          }),
          // Safe exit ledge (upper-right)
          makePlatform(788, 184, 144, 28),
        ],
      };
    }

    if (stageNum === 4) {
      return {
        stage: 4,
        stageLabel: "Stage 4: Caldera Exit",
        kickerLabel: "STAGE 4 · CALDERA EXIT",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaY: LAVA_START_Y,
        lavaExitY: 122,
        lavaSpeed: 5.5,
        player: {
          x: 84,
          y: 408,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
        },
        exit: { x: 842, y: 50, w: 52, h: 72 },
        pendulum: null,
        vents: [
          // Vent 1 on left edge of Pause Ledge 1 (right side is safe to pause)
          { x: 416, y: 348, w: 26, height: 112, phase: 0.0, state: "cooldown", rumble: 0 },
          // Vent 2 on right edge of Pause Ledge 3 (left side is safe to pause)
          { x: 520, y: 164, w: 26, height: 112, phase: 2.0, state: "cooldown", rumble: 0 },
        ],
        platforms: [
          // Safe starting ledge (bottom-left)
          makePlatform(34, 448, 165, 28),
          // Zigzag Step 1 (right)
          makePlatform(245, 396, 108, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.2 }),
          // Stable Pause Ledge 1 (lower-right, safe on right half)
          makePlatform(405, 348, 150, 24),
          // Zigzag Step 2 (left)
          makePlatform(245, 294, 108, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.2 }),
          // Stable Pause Ledge 2 (mid-left)
          makePlatform(56, 244, 145, 24),
          // Zigzag Step 3 (right)
          makePlatform(248, 196, 105, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.2 }),
          // Stable Pause Ledge 3 (upper-center, safe on left half)
          makePlatform(412, 164, 148, 24),
          // Zigzag Step 4 (final hop right)
          makePlatform(615, 142, 100, 18, { crumbling: true, crumbleTime: 1.05, reformTime: 2.2 }),
          // High Exit Ledge (top-right)
          makePlatform(768, 122, 156, 28),
        ],
      };
    }

    if (stageNum === 3) {
      return {
        stage: 3,
        stageLabel: "Stage 3: Twin Sparks",
        kickerLabel: "STAGE 3 · TWIN SPARKS",
        status: "playing",
        failReason: "",
        lockMessage: "",
        lockMessageTimer: 0,
        elapsed: 0,
        restartTimer: 0,
        lavaY: LAVA_START_Y,
        lavaSpeed: 5.5,
        player: {
          x: 78,
          y: 370,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
        },
        targets: [
          { id: "A", label: "Target A", x: 115, y: 188, radius: 17, active: false },
          { id: "B", label: "Target B", x: 590, y: 126, radius: 17, active: false },
        ],
        exit: { x: 856, y: 168, w: 52, h: 72 },
        pendulum: {
          pivotX: 555,
          pivotY: 48,
          length: 235,
          maxAngle: 0.56,
          speed: 1.65,
          radius: 22,
          angle: 0,
          x: 555,
          y: 283,
          warning: false,
        },
        platforms: [
          // Safe starting ledge on the left
          makePlatform(28, 410, 145, 28),
          // Step to Hub A
          makePlatform(210, 374, 96, 18, { crumbling: true, crumbleTime: 1.15, reformTime: 2.2 }),
          // Stable Hub Ledge A (pause & plan)
          makePlatform(345, 334, 120, 24),
          // Branch 1 (upper-left to Target A)
          makePlatform(215, 268, 96, 18, { crumbling: true, crumbleTime: 1.2, reformTime: 2.2 }),
          makePlatform(56, 224, 118, 24),
          // Main route step past the swinging spiked rock
          makePlatform(515, 334, 92, 18, { crumbling: true, crumbleTime: 1.15, reformTime: 2.2 }),
          // Stable Hub Ledge B (pause & plan)
          makePlatform(650, 300, 116, 24),
          // Branch 2 (upper-center-right to Target B)
          makePlatform(695, 226, 88, 18, { crumbling: true, crumbleTime: 1.2, reformTime: 2.2 }),
          makePlatform(530, 162, 120, 24),
          // Safe Exit Ledge on the right
          makePlatform(805, 240, 130, 28),
        ],
      };
    }

    if (stageNum === 2) {
      return {
        stage: 2,
        stageLabel: "Stage 2: Magma Shaft",
        kickerLabel: "STAGE 2 · MAGMA SHAFT",
        status: "playing",
        failReason: "",
        elapsed: 0,
        restartTimer: 0,
        lavaY: LAVA_START_Y,
        lavaSpeed: 5.5,
        player: {
          x: 78,
          y: 366,
          w: 28,
          h: 40,
          vx: 0,
          vy: 0,
          onGround: false,
        },
        exit: { x: 848, y: 176, w: 52, h: 72 },
        pendulum: {
          pivotX: 500,
          pivotY: 56,
          length: 232,
          maxAngle: 0.58,
          speed: 1.75,
          radius: 22,
          angle: 0,
          x: 500,
          y: 288,
          warning: false,
        },
        platforms: [
          // Wide safe starting stone ledge on the left
          makePlatform(32, 406, 155, 28),
          // Longer upper route (wider disappearing platforms, 4 steps)
          makePlatform(215, 322, 120, 18, { crumbling: true, crumbleTime: 1.15 }),
          makePlatform(375, 256, 122, 18, { crumbling: true, crumbleTime: 1.15 }),
          makePlatform(535, 218, 122, 18, { crumbling: true, crumbleTime: 1.15 }),
          makePlatform(668, 232, 96, 18, { crumbling: true, crumbleTime: 1.15 }),
          // Shorter lower route (narrower disappearing platforms, 3 steps)
          makePlatform(245, 374, 78, 18, { crumbling: true, crumbleTime: 1.1 }),
          makePlatform(422, 336, 76, 18, { crumbling: true, crumbleTime: 1.1 }),
          makePlatform(604, 292, 76, 18, { crumbling: true, crumbleTime: 1.1 }),
          // Safe exit ledge on the right
          makePlatform(786, 248, 145, 28),
        ],
      };
    }

    return {
      stage: 1,
      stageLabel: "Stage 1: First Steps",
      kickerLabel: "STAGE 1 · FIRST STEPS",
      status: "playing", // "playing" | "restarting" | "won"
      failReason: "",
      elapsed: 0,
      restartTimer: 0,
      lavaY: LAVA_START_Y,
      lavaSpeed: 5.5,
      player: {
        x: 88,
        y: 370,
        w: 28,
        h: 40,
        vx: 0,
        vy: 0,
        onGround: false,
      },
      exit: { x: 845, y: 184, w: 52, h: 72 },
      pendulum: null,
      platforms: [
        // Wide, safe starting stone ledge on the left
        makePlatform(36, 410, 185, 28),
        // Three temporary stone platforms across the lava gap
        makePlatform(268, 374, 128, 20, { crumbling: true, crumbleTime: 0.85 }),
        makePlatform(448, 332, 122, 20, { crumbling: true, crumbleTime: 0.85 }),
        // Final temporary platform: surprise tilt-and-drop trap with subtle loose-stone clue
        makePlatform(626, 292, 102, 20, { crumbling: true, crumbleTime: 0.55, trap: true }),
        // Safe exit ledge on the right
        makePlatform(785, 256, 145, 28),
      ],
    };
  }

  function startStage(stageNum) {
    currentStage = stageNum;
    startScreen.hidden = true;
    gameScreen.hidden = false;
    resetCurrentStage();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    lastTime = performance.now();
    animFrameId = requestAnimationFrame(gameLoop);
  }

  function resetCurrentStage() {
    gameState = createStageState(currentStage);
    hudStage.textContent = gameState.stageLabel;
    completeKicker.textContent = gameState.kickerLabel;
    if (currentStage === 1) {
      btnNextStage.textContent = "Next: Stage 2";
    } else if (currentStage === 2) {
      btnNextStage.textContent = "Next: Stage 3";
    } else if (currentStage === 3) {
      btnNextStage.textContent = "Next: Stage 4";
    } else if (currentStage === 4) {
      btnNextStage.textContent = "Next: Stage 5";
    } else if (currentStage === 5) {
      btnNextStage.textContent = "Next: Stage 6";
    } else if (currentStage === 6) {
      btnNextStage.textContent = "Next: Stage 7";
    } else if (currentStage === 7) {
      btnNextStage.textContent = "Next: Stage 8";
    } else if (currentStage === 8) {
      btnNextStage.textContent = "Next: Stage 9";
    } else if (currentStage === 9) {
      btnNextStage.textContent = "Next: Stage 10";
    }

    if (currentStage === 10) {
      completeTitle.textContent = "CAMPAIGN COMPLETE!";
      btnPlayAgain.textContent = "Replay Stage 10";
      btnNextStage.hidden = true;
      btnReplayCampaign.hidden = false;
    } else {
      completeTitle.textContent = "LEVEL COMPLETE!";
      btnPlayAgain.textContent = "Play Again";
      btnNextStage.hidden = false;
      btnReplayCampaign.hidden = true;
    }

    hudTargets.hidden = !(
      currentStage === 3 ||
      currentStage === 7 ||
      currentStage === 8 ||
      currentStage === 9 ||
      currentStage === 10
    );
    hudTargets.textContent = currentStage === 8 || currentStage === 9 ? "Target: 0/1" : "Targets: 0/2";
    hudTargets.classList.remove("hud-pill--targets-ready");
    hudCheckpoint.hidden = !(
      currentStage === 6 ||
      currentStage === 7 ||
      currentStage === 9 ||
      currentStage === 10
    );
    hudCheckpoint.textContent = "Checkpoint: Not Reached";
    hudCheckpoint.classList.remove("hud-pill--checkpoint-active");
    completeNote.hidden = true;
    completeNote.textContent = "";
    levelCompleteOverlay.hidden = true;
    hudTimer.textContent = "00:00.0";
    hudLavaFill.style.width = "0%";
    if (currentStage === 8) {
      hudStatus.innerHTML = '⚠ Fast rising lava! · <kbd>R</kbd> to Restart';
    } else if (currentStage === 5) {
      hudStatus.innerHTML = 'Ride moving stones · <kbd>R</kbd> to Restart';
    } else {
      hudStatus.innerHTML = 'Press <kbd>R</kbd> to Restart';
    }
  }

  function respawnAtCheckpoint() {
    if (!gameState || !gameState.checkpoint) {
      resetCurrentStage();
      return;
    }
    const cp = gameState.checkpoint;
    gameState.status = "playing";
    gameState.failReason = "";
    gameState.restartTimer = 0;
    gameState.lavaY = cp.resetLavaY;
    gameState.player.x = cp.spawnX;
    gameState.player.y = cp.spawnY;
    gameState.player.vx = 0;
    gameState.player.vy = 0;
    gameState.player.onGround = false;
    gameState.player.standingOn = null;
    for (const plat of gameState.platforms) {
      plat.state = "solid";
      plat.timer = 0;
      plat.reformTimer = 0;
      plat.shake = 0;
    }
    hudStatus.innerHTML = 'Checkpoint active · <kbd>R</kbd> to Restart';
  }

  function returnToMenu() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    levelCompleteOverlay.hidden = true;
    gameScreen.hidden = true;
    startScreen.hidden = false;
    btnStart.focus();
  }

  btnBackMenu.addEventListener("click", returnToMenu);
  btnCompleteMenu.addEventListener("click", returnToMenu);
  btnPlayAgain.addEventListener("click", () => {
    resetCurrentStage();
    playTone(480, 0.08);
  });
  btnNextStage.addEventListener("click", () => {
    if (currentStage === 1) {
      playTone(620, 0.12);
      startStage(2);
    } else if (currentStage === 2) {
      playTone(620, 0.12);
      startStage(3);
    } else if (currentStage === 3) {
      playTone(620, 0.12);
      startStage(4);
    } else if (currentStage === 4) {
      playTone(620, 0.12);
      startStage(5);
    } else if (currentStage === 5) {
      playTone(620, 0.12);
      startStage(6);
    } else if (currentStage === 6) {
      playTone(620, 0.12);
      startStage(7);
    } else if (currentStage === 7) {
      playTone(620, 0.12);
      startStage(8);
    } else if (currentStage === 8) {
      playTone(620, 0.12);
      startStage(9);
    } else if (currentStage === 9) {
      playTone(620, 0.12);
      startStage(10);
    }
  });
  btnReplayCampaign.addEventListener("click", () => {
    playTone(620, 0.12);
    startStage(1);
  });
  btnRestartLevel.addEventListener("click", () => {
    resetCurrentStage();
    playTone(480, 0.08);
  });

  // Keyboard listeners for modal + gameplay
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!modalOverlay.hidden) {
        closeModal();
      } else if (!gameScreen.hidden) {
        returnToMenu();
      }
      return;
    }

    if (gameScreen.hidden) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
      e.preventDefault();
      keys.jump = true;
    }
    if (e.key === "r" || e.key === "R") resetCurrentStage();
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") keys.jump = false;
  });

  // Touch button bindings
  function bindTouch(el, keyName) {
    const down = (e) => {
      e.preventDefault();
      keys[keyName] = true;
    };
    const up = (e) => {
      e.preventDefault();
      keys[keyName] = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
    el.addEventListener("pointercancel", up);
  }
  bindTouch(touchLeft, "left");
  bindTouch(touchRight, "right");
  bindTouch(touchJump, "jump");

  function updateGame(dt) {
    if (!gameState) return;

    if (gameState.status === "restarting") {
      gameState.restartTimer -= dt;
      if (gameState.restartTimer <= 0) {
        if (gameState.checkpoint && gameState.checkpoint.active) {
          respawnAtCheckpoint();
        } else {
          resetCurrentStage();
        }
      }
      return;
    }

    if (gameState.status !== "playing") return;

    gameState.elapsed += dt;
    hudTimer.textContent = formatTime(gameState.elapsed);

    const p = gameState.player;
    const moveSpeed = 240;
    const gravity = 1150;
    const jumpVel = -475;

    if (keys.left && !keys.right) p.vx = -moveSpeed;
    else if (keys.right && !keys.left) p.vx = moveSpeed;
    else p.vx = 0;

    if (keys.jump && p.onGround) {
      p.vy = jumpVel;
      p.onGround = false;
      playTone(440, 0.1, "sine", 0.12);
    }

    // Update moving platforms along fixed paths before player step
    for (const plat of gameState.platforms) {
      if (!plat.moving) continue;
      const t = 0.5 - 0.5 * Math.cos(gameState.elapsed * plat.moveSpeed);
      const nextX = plat.startX + (plat.endX - plat.startX) * t;
      const nextY = plat.startY + (plat.endY - plat.startY) * t;
      plat.dx = nextX - plat.x;
      plat.dy = nextY - plat.y;
      if (Math.abs(plat.dx) > 0.01) plat.dirX = plat.dx > 0 ? 1 : -1;
      plat.x = nextX;
      plat.y = nextY;
    }

    // Carry player with the moving platform they are standing on
    if (p.onGround && p.standingOn && p.standingOn.moving) {
      p.x += p.standingOn.dx;
      p.y += p.standingOn.dy;
    }

    p.vy += gravity * dt;
    const prevBottom = p.y + p.h;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep within cavern walls
    p.x = Math.max(12, Math.min(canvas.width - p.w - 12, p.x));
    p.onGround = false;
    p.standingOn = null;

    // Platform collisions, crumbling steps, and final trap platform
    for (const plat of gameState.platforms) {
      if (plat.state === "crumbling") {
        plat.timer -= dt;
        plat.shake = Math.sin(gameState.elapsed * 55) * 2.5;
        if (plat.trap) {
          // Surprise trap: brief shake then tilts and drops
          if (plat.timer <= 0.35) {
            plat.tilt = Math.min(0.45, plat.tilt + dt * 1.45);
            plat.dropVy += 520 * dt;
            plat.dropY += plat.dropVy * dt;
            if (plat.y + plat.dropY > canvas.height + 40) {
              plat.state = "gone";
            }
          }
        } else if (plat.timer <= 0) {
          plat.state = "gone";
          plat.reformTimer = plat.reformTime;
        }
      }

      if (plat.state === "gone") {
        if (plat.reformTime > 0) {
          plat.reformTimer -= dt;
          if (plat.reformTimer <= 0) {
            plat.state = "solid";
          }
        }
        continue;
      }

      const effectiveY = plat.y + plat.dropY;
      const withinX = p.x + p.w > plat.x + 4 && p.x < plat.x + plat.w - 4;
      const crossedTop = prevBottom <= effectiveY + 10 && p.y + p.h >= effectiveY;

      // Once trap tilts strongly, player can no longer stand flat on it
      const canStand = !plat.trap || plat.tilt < 0.25;

      if (canStand && p.vy >= 0 && withinX && crossedTop) {
        p.y = effectiveY - p.h;
        p.vy = 0;
        p.onGround = true;
        p.standingOn = plat;
        if (plat.crumbling && plat.state === "solid") {
          plat.state = "crumbling";
          plat.timer = plat.crumbleTime;
          playTone(plat.trap ? 230 : 290, 0.09, "square", 0.09);
        }
      }
    }

    // Checkpoint flag (Stage 6)
    if (gameState.checkpoint) {
      const cp = gameState.checkpoint;
      if (cp.active) {
        const cpGlow = ctx.createRadialGradient(cp.x, cp.y - 34, 4, cp.x, cp.y - 34, 34);
        cpGlow.addColorStop(0, "rgba(121, 210, 255, 0.55)");
        cpGlow.addColorStop(1, "rgba(121, 210, 255, 0)");
        ctx.fillStyle = cpGlow;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 34, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#cbd7eb";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(cp.x, cp.y - 44);
      ctx.stroke();

      ctx.fillStyle = cp.active ? "#5be3ff" : "#6b7b99";
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y - 44);
      ctx.lineTo(cp.x + 24, cp.y - 36);
      ctx.lineTo(cp.x, cp.y - 28);
      ctx.closePath();
      ctx.fill();
    }

    // Twin Spark Targets (Stage 3)
    if (gameState.targets) {
      for (const target of gameState.targets) {
        const pulse = Math.sin(gameState.elapsed * 4.5) * 3;
        const glowRadius = target.radius + 14 + (target.active ? 2 : pulse);
        const tGlow = ctx.createRadialGradient(
          target.x,
          target.y,
          4,
          target.x,
          target.y,
          glowRadius
        );
        if (target.active) {
          tGlow.addColorStop(0, "rgba(126, 232, 162, 0.7)");
          tGlow.addColorStop(1, "rgba(126, 232, 162, 0)");
        } else {
          tGlow.addColorStop(0, "rgba(255, 193, 69, 0.65)");
          tGlow.addColorStop(1, "rgba(255, 106, 26, 0)");
        }
        ctx.fillStyle = tGlow;
        ctx.beginPath();
        ctx.arc(target.x, target.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = target.active ? "#5be38c" : "#ff9b3d";
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = target.active ? "#eafff1" : "#ffe8a3";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#101826";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(target.active ? "✓" : target.id, target.x, target.y + 5);
      }
    }

    // Lava vents (Stage 4)
    if (gameState.vents) {
      for (const vent of gameState.vents) {
        const vx = vent.x + vent.rumble;

        // Clear vertical danger zone indicator during warning & burst
        if (vent.state === "warning" || vent.state === "burst") {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle =
            vent.state === "burst" ? "rgba(255, 193, 69, 0.7)" : "rgba(255, 138, 61, 0.55)";
          ctx.lineWidth = 2;
          ctx.strokeRect(vent.x + 2, vent.y - vent.height, vent.w - 4, vent.height);
          ctx.restore();
        }

        // Active magma burst plume
        if (vent.state === "burst") {
          const plumeGrad = ctx.createLinearGradient(0, vent.y, 0, vent.y - vent.height);
          plumeGrad.addColorStop(0, "#ffd166");
          plumeGrad.addColorStop(0.55, "#ff6a1a");
          plumeGrad.addColorStop(1, "rgba(217, 56, 30, 0.85)");
          ctx.fillStyle = plumeGrad;
          ctx.beginPath();
          ctx.roundRect(vx + 3, vent.y - vent.height, vent.w - 6, vent.height, [10, 10, 0, 0]);
          ctx.fill();
        }

        // Vent nozzle on ledge
        ctx.fillStyle =
          vent.state === "burst" ? "#ff9b3d" : vent.state === "warning" ? "#e06c28" : "#3a4559";
        ctx.fillRect(vx, vent.y - 8, vent.w, 10);
        ctx.strokeStyle = "#141a26";
        ctx.lineWidth = 2;
        ctx.strokeRect(vx, vent.y - 8, vent.w, 10);
      }
    }

    // Swinging spiked rock hazard (Stage 2 & Stage 3)
    if (gameState.pendulum) {
      const pend = gameState.pendulum;
      pend.angle = Math.sin(gameState.elapsed * pend.speed) * pend.maxAngle;
      pend.x = pend.pivotX + Math.sin(pend.angle) * pend.length;
      pend.y = pend.pivotY + Math.cos(pend.angle) * pend.length;
      pend.warning = Math.abs(pend.angle) < 0.36;

      const closestX = Math.max(p.x, Math.min(pend.x, p.x + p.w));
      const closestY = Math.max(p.y, Math.min(pend.y, p.y + p.h));
      const dx = pend.x - closestX;
      const dy = pend.y - closestY;
      if (dx * dx + dy * dy <= (pend.radius - 3) * (pend.radius - 3)) {
        gameState.status = "restarting";
        gameState.failReason = "Hit the spiked rock! Restarting…";
        gameState.restartTimer = 0.65;
        hudStatus.textContent = gameState.failReason;
        playTone(170, 0.22, "sawtooth", 0.14);
        return;
      }
    }

    // Lava vents (Stage 4): 4.0s consistent cycle (2.1s cooldown, 1.0s warning, 0.9s burst)
    if (gameState.vents) {
      const cycleDuration = 4.0;
      for (const vent of gameState.vents) {
        const t = (gameState.elapsed + vent.phase) % cycleDuration;
        if (t < 2.1) {
          vent.state = "cooldown";
          vent.rumble = 0;
        } else if (t < 3.1) {
          vent.state = "warning";
          vent.rumble = Math.sin(gameState.elapsed * 48) * 2;
        } else {
          vent.state = "burst";
          vent.rumble = Math.sin(gameState.elapsed * 60) * 1.5;

          const burstLeft = vent.x + 3;
          const burstRight = vent.x + vent.w - 3;
          const burstTop = vent.y - vent.height;
          const burstBottom = vent.y;
          if (
            p.x + p.w > burstLeft &&
            p.x < burstRight &&
            p.y + p.h > burstTop &&
            p.y < burstBottom
          ) {
            gameState.status = "restarting";
            gameState.failReason = "Hit a lava vent! Restarting…";
            gameState.restartTimer = 0.65;
            hudStatus.textContent = gameState.failReason;
            playTone(170, 0.22, "sawtooth", 0.14);
            return;
          }
        }
      }
    }

    // Slow rising lava
    gameState.lavaY -= gameState.lavaSpeed * dt;
    const startLavaY = gameState.lavaStartY || LAVA_START_Y;
    const exitLavaY = gameState.lavaExitY || LAVA_EXIT_Y;
    const lavaPct = Math.max(
      0,
      Math.min(100, ((startLavaY - gameState.lavaY) / (startLavaY - exitLavaY)) * 100)
    );
    hudLavaFill.style.width = `${lavaPct.toFixed(1)}%`;

    // Checkpoint activation (Stage 6)
    if (gameState.checkpoint && !gameState.checkpoint.active) {
      const cp = gameState.checkpoint;
      if (
        p.x + p.w > cp.x - 26 &&
        p.x < cp.x + 26 &&
        p.y + p.h >= cp.y - 46 &&
        p.y <= cp.y + 8
      ) {
        cp.active = true;
        hudCheckpoint.textContent = "Checkpoint: Active!";
        hudCheckpoint.classList.add("hud-pill--checkpoint-active");
        hudStatus.textContent = "Checkpoint reached! Keep climbing!";
        playTone(660, 0.14, "triangle", 0.14);
      }
    }

    if (p.y + p.h >= gameState.lavaY) {
      gameState.status = "restarting";
      gameState.failReason = "Touched the lava! Restarting…";
      gameState.restartTimer = 0.65;
      hudStatus.textContent = gameState.failReason;
      playTone(150, 0.22, "sawtooth", 0.14);
      return;
    }

    // Target activation check (Stage 3)
    if (gameState.targets) {
      let activeCount = 0;
      for (const target of gameState.targets) {
        if (!target.active) {
          const closestX = Math.max(p.x, Math.min(target.x, p.x + p.w));
          const closestY = Math.max(p.y, Math.min(target.y, p.y + p.h));
          const dx = target.x - closestX;
          const dy = target.y - closestY;
          if (dx * dx + dy * dy <= target.radius * target.radius) {
            target.active = true;
            playTone(680, 0.14, "triangle", 0.15);
          }
        }
        if (target.active) activeCount += 1;
      }
      const targetPrefix = gameState.targets.length === 1 ? "Target" : "Targets";
      hudTargets.textContent = `${targetPrefix}: ${activeCount}/${gameState.targets.length}`;
      const allActive = activeCount === gameState.targets.length;
      hudTargets.classList.toggle("hud-pill--targets-ready", allActive);
      if (allActive && gameState.lockMessageTimer <= 0) {
        hudStatus.textContent = "Exit unlocked! Reach the portal!";
      }
    }

    if (gameState.lockMessageTimer > 0) {
      gameState.lockMessageTimer -= dt;
    }

    // Exit portal check
    const ex = gameState.exit;
    if (
      p.x + p.w > ex.x &&
      p.x < ex.x + ex.w &&
      p.y + p.h > ex.y &&
      p.y < ex.y + ex.h
    ) {
      if (gameState.targets) {
        const missing = gameState.targets.filter((t) => !t.active);
        if (missing.length > 0) {
          const needed = missing.map((t) => t.label).join(" & ");
          gameState.lockMessage = `Exit locked! Activate ${needed}`;
          gameState.lockMessageTimer = 1.6;
          hudStatus.textContent = gameState.lockMessage;
          return;
        }
      }

      gameState.status = "won";
      completeTime.textContent = `Time: ${formatTime(gameState.elapsed)}`;
      levelCompleteOverlay.hidden = false;
      hudStatus.textContent =
        gameState.stage === 10 ? "Campaign Complete!" : `Stage ${gameState.stage} Complete!`;
      playTone(740, 0.22, "triangle", 0.16);
      if (gameState.stage === 10) {
        btnReplayCampaign.focus();
      } else {
        btnNextStage.focus();
      }
    }
  }

  function drawGame() {
    if (!gameState) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Cavern background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, "#0b111e");
    bgGrad.addColorStop(0.65, "#151f33");
    bgGrad.addColorStop(1, "#2a171c");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Distant cave stalactites for depth
    ctx.fillStyle = "#080d17";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(960, 0);
    ctx.lineTo(960, 56);
    ctx.lineTo(840, 24);
    ctx.lineTo(700, 62);
    ctx.lineTo(540, 22);
    ctx.lineTo(390, 54);
    ctx.lineTo(220, 20);
    ctx.lineTo(90, 52);
    ctx.lineTo(0, 30);
    ctx.closePath();
    ctx.fill();

    // Exit Portal on the right (locked on Stage 3 until both targets are activated)
    const ex = gameState.exit;
    const exitLocked = Boolean(
      gameState.targets && gameState.targets.some((t) => !t.active)
    );

    if (!exitLocked) {
      const glow = ctx.createRadialGradient(
        ex.x + ex.w / 2,
        ex.y + ex.h / 2,
        6,
        ex.x + ex.w / 2,
        ex.y + ex.h / 2,
        58
      );
      glow.addColorStop(0, "rgba(255, 224, 138, 0.5)");
      glow.addColorStop(1, "rgba(255, 224, 138, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(ex.x - 40, ex.y - 30, ex.w + 80, ex.h + 60);
    }

    ctx.fillStyle = exitLocked ? "#2a354b" : "#ffe08a";
    ctx.beginPath();
    ctx.roundRect(ex.x, ex.y, ex.w, ex.h, [24, 24, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = exitLocked ? "#647491" : "#8a99b5";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = exitLocked ? "#cbd7eb" : "#3a250e";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    if (exitLocked) {
      const activeCount = gameState.targets.filter((t) => t.active).length;
      ctx.fillText("LOCKED", ex.x + ex.w / 2, ex.y + ex.h / 2 - 2);
      ctx.fillText(`${activeCount}/${gameState.targets.length}`, ex.x + ex.w / 2, ex.y + ex.h / 2 + 13);
    } else {
      ctx.fillText("EXIT", ex.x + ex.w / 2, ex.y + ex.h / 2 + 4);
    }

    // Moving platform tracks & endpoints (drawn behind platforms)
    for (const plat of gameState.platforms) {
      if (!plat.moving) continue;
      const sx = plat.startX + plat.w / 2;
      const sy = plat.startY + plat.h / 2;
      const exPos = plat.endX + plat.w / 2;
      const eyPos = plat.endY + plat.h / 2;

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(exPos, eyPos);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.arc(exPos, eyPos, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Platforms
    for (const plat of gameState.platforms) {
      if (plat.state === "gone") {
        if (plat.reformTime > 0) {
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = "rgba(145, 168, 204, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
          ctx.restore();
        }
        continue;
      }

      ctx.save();
      const cx = plat.x + plat.w / 2 + (plat.state === "crumbling" ? plat.shake : 0);
      const cy = plat.y + plat.dropY + plat.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(plat.tilt);

      const drawX = -plat.w / 2;
      const drawY = -plat.h / 2;

      if (plat.state === "crumbling") {
        ctx.fillStyle = "#f29f4b";
      } else if (plat.moving) {
        ctx.fillStyle = "#5b7c99";
      } else {
        ctx.fillStyle = plat.crumbling ? "#63728d" : "#7e8fab";
      }
      ctx.fillRect(drawX, drawY, plat.w, plat.h);
      ctx.strokeStyle = plat.moving ? "#ffd166" : "#141a26";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(drawX, drawY, plat.w, plat.h);

      // Direction indicator on moving platforms
      if (plat.moving) {
        ctx.fillStyle = "#ffe8a3";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        const arrow = Math.abs(plat.endY - plat.startY) > Math.abs(plat.endX - plat.startX)
          ? (plat.dy <= 0 ? "▲" : "▼")
          : (plat.dirX >= 0 ? "▶" : "◀");
        ctx.fillText(arrow, 0, 4);
      }

      // Visible cracks on temporary platforms
      if (plat.crumbling) {
        ctx.strokeStyle = plat.state === "crumbling" ? "#7a2614" : "#242e42";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(drawX + plat.w * 0.34, drawY);
        ctx.lineTo(drawX + plat.w * 0.42, drawY + plat.h);
        ctx.moveTo(drawX + plat.w * 0.68, drawY);
        ctx.lineTo(drawX + plat.w * 0.61, drawY + plat.h);
        ctx.stroke();
      }

      // Subtle clue on the final surprise-trap platform: loose chipped stone & warm hairline crack
      if (plat.trap) {
        ctx.fillStyle = "#48546b";
        ctx.fillRect(drawX + plat.w - 18, drawY + plat.h + 2, 10, 6);
        ctx.strokeStyle = "#ffb347";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(drawX + plat.w * 0.5, drawY + 2);
        ctx.lineTo(drawX + plat.w * 0.55, drawY + plat.h - 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Checkpoint flag (Stage 6)
    if (gameState.checkpoint) {
      const cp = gameState.checkpoint;
      if (cp.active) {
        const cpGlow = ctx.createRadialGradient(cp.x, cp.y - 34, 4, cp.x, cp.y - 34, 34);
        cpGlow.addColorStop(0, "rgba(121, 210, 255, 0.55)");
        cpGlow.addColorStop(1, "rgba(121, 210, 255, 0)");
        ctx.fillStyle = cpGlow;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 34, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#cbd7eb";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(cp.x, cp.y - 44);
      ctx.stroke();

      ctx.fillStyle = cp.active ? "#5be3ff" : "#6b7b99";
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y - 44);
      ctx.lineTo(cp.x + 24, cp.y - 36);
      ctx.lineTo(cp.x, cp.y - 28);
      ctx.closePath();
      ctx.fill();
    }

    // Twin Spark Targets (Stage 3)
    if (gameState.targets) {
      for (const target of gameState.targets) {
        const pulse = Math.sin(gameState.elapsed * 4.5) * 3;
        const glowRadius = target.radius + 14 + (target.active ? 2 : pulse);
        const tGlow = ctx.createRadialGradient(
          target.x,
          target.y,
          4,
          target.x,
          target.y,
          glowRadius
        );
        if (target.active) {
          tGlow.addColorStop(0, "rgba(126, 232, 162, 0.7)");
          tGlow.addColorStop(1, "rgba(126, 232, 162, 0)");
        } else {
          tGlow.addColorStop(0, "rgba(255, 193, 69, 0.65)");
          tGlow.addColorStop(1, "rgba(255, 106, 26, 0)");
        }
        ctx.fillStyle = tGlow;
        ctx.beginPath();
        ctx.arc(target.x, target.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = target.active ? "#5be38c" : "#ff9b3d";
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = target.active ? "#eafff1" : "#ffe8a3";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#101826";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(target.active ? "✓" : target.id, target.x, target.y + 5);
      }
    }

    // Lava vents (Stage 4)
    if (gameState.vents) {
      for (const vent of gameState.vents) {
        const vx = vent.x + vent.rumble;

        // Clear vertical danger zone indicator during warning & burst
        if (vent.state === "warning" || vent.state === "burst") {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle =
            vent.state === "burst" ? "rgba(255, 193, 69, 0.7)" : "rgba(255, 138, 61, 0.55)";
          ctx.lineWidth = 2;
          ctx.strokeRect(vent.x + 2, vent.y - vent.height, vent.w - 4, vent.height);
          ctx.restore();
        }

        // Active magma burst plume
        if (vent.state === "burst") {
          const plumeGrad = ctx.createLinearGradient(0, vent.y, 0, vent.y - vent.height);
          plumeGrad.addColorStop(0, "#ffd166");
          plumeGrad.addColorStop(0.55, "#ff6a1a");
          plumeGrad.addColorStop(1, "rgba(217, 56, 30, 0.85)");
          ctx.fillStyle = plumeGrad;
          ctx.beginPath();
          ctx.roundRect(vx + 3, vent.y - vent.height, vent.w - 6, vent.height, [10, 10, 0, 0]);
          ctx.fill();
        }

        // Vent nozzle on ledge
        ctx.fillStyle =
          vent.state === "burst" ? "#ff9b3d" : vent.state === "warning" ? "#e06c28" : "#3a4559";
        ctx.fillRect(vx, vent.y - 8, vent.w, 10);
        ctx.strokeStyle = "#141a26";
        ctx.lineWidth = 2;
        ctx.strokeRect(vx, vent.y - 8, vent.w, 10);
      }
    }

    // Swinging spiked rock hazard (Stage 2 & Stage 3)
    if (gameState.pendulum) {
      const pend = gameState.pendulum;

      // Predictable swing path arc (visual warning)
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = pend.warning ? "rgba(255, 138, 61, 0.52)" : "rgba(180, 198, 228, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        pend.pivotX,
        pend.pivotY,
        pend.length,
        Math.PI / 2 - pend.maxAngle,
        Math.PI / 2 + pend.maxAngle
      );
      ctx.stroke();
      ctx.restore();

      // Chain
      ctx.strokeStyle = "#5c6982";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pend.pivotX, pend.pivotY);
      ctx.lineTo(pend.x, pend.y);
      ctx.stroke();

      // Ceiling pivot anchor
      ctx.fillStyle = "#8a99b5";
      ctx.beginPath();
      ctx.arc(pend.pivotX, pend.pivotY, 6, 0, Math.PI * 2);
      ctx.fill();

      // Warning glow when swinging through center route
      if (pend.warning) {
        ctx.fillStyle = "rgba(255, 106, 26, 0.28)";
        ctx.beginPath();
        ctx.arc(pend.x, pend.y, pend.radius + 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spiked rock body
      ctx.fillStyle = pend.warning ? "#d95b38" : "#5a6780";
      ctx.beginPath();
      ctx.arc(pend.x, pend.y, pend.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#141a26";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Spikes around rock
      ctx.fillStyle = "#ffd166";
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + pend.angle;
        const sx = pend.x + Math.cos(a) * (pend.radius + 6);
        const sy = pend.y + Math.sin(a) * (pend.radius + 6);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player character
    const p = gameState.player;
    ctx.fillStyle = "#3a7ab8";
    ctx.fillRect(p.x + 4, p.y + 16, p.w - 8, p.h - 16);
    ctx.fillStyle = "#f3cfa7";
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 11, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b84435";
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 9, 11, Math.PI, 0);
    ctx.fill();

    // Rising glowing lava
    ctx.fillStyle = "#ff6a1a";
    ctx.fillRect(0, gameState.lavaY, canvas.width, canvas.height - gameState.lavaY);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(0, gameState.lavaY, canvas.width, 6);

    // Locked exit banner message on Stage 3
    if (gameState.lockMessageTimer > 0 && gameState.status === "playing") {
      ctx.fillStyle = "rgba(12, 16, 26, 0.85)";
      ctx.beginPath();
      ctx.roundRect(canvas.width / 2 - 190, 20, 380, 38, 10);
      ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(gameState.lockMessage, canvas.width / 2, 44);
    }

    // Quick restart flash message when falling into lava or hitting hazard
    if (gameState.status === "restarting") {
      ctx.fillStyle = "rgba(12, 16, 26, 0.58)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(gameState.failReason || "Restarting…", canvas.width / 2, canvas.height / 2);
    }
  }

  function gameLoop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    updateGame(dt);
    drawGame();
    animFrameId = requestAnimationFrame(gameLoop);
  }

  // Initialize
  applySettingsToUI();
})();
