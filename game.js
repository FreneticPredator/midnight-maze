(function () {
  "use strict";

  const TILE_SIZE = 24;
  const MAP_LAYOUT = [
    "########################",
    "#....##...##...##......#",
    "#....##...#....##....o.#",
    "#....##........##......#",
    "#.o.........##....###..#",
    "#..##...###...##..###..#",
    "#..#....###...##..###..#",
    "#.......###.......###..#",
    "#.##........C....##....#",
    "#.........###..........#",
    "#.P..##...###..##.###..#",
    "#....#....###..##.###T.#",
    "#..............##.###..#",
    "#......##...###........#",
    "#..###..##...###....##.#",
    "#..###..##...###..###..#",
    "#.......##.R......###..#",
    "#.................###..#",
    "#.##..##..#.o.#.....o..#",
    "#......................#",
    "########################"
  ];

  const GAME_STATE = Object.freeze({
    START: "start",
    PLAYING: "playing",
    PAUSED: "paused",
    WIN: "win",
    LOSE: "lose"
  });

  const COLORS = Object.freeze({
    void: "#05070d",
    asphalt: "#121722",
    asphaltAlt: "#171d2a",
    curb: "#2b3446",
    building: "#0d1017",
    buildingEdge: "#202636",
    buildingWindow: "#444953",
    buildingAccent: "#1a1f2c",
    shadow: "rgba(0, 0, 0, 0.42)",
    rain: "rgba(218, 233, 255, 0.16)",
    fog: "rgba(160, 178, 210, 0.05)",
    lamp: "#d0a96d",
    lampCold: "#d8e6ff",
    neonRed: "#8a4a58",
    neonBlue: "#7590b7",
    evidence: "#d7b06d",
    evidenceGlow: "rgba(218, 173, 94, 0.22)",
    power: "#dfe9ff",
    powerGlow: "rgba(167, 199, 255, 0.34)",
    vulnerable: "#cfdaf5",
    vulnerableAccent: "#8ba4db",
    warning: "#c46b6b",
    safe: "#7ab0a1",
    text: "#f3ede0"
  });

  const CONFIG = Object.freeze({
    playerSpeed: 110,
    chaserSpeed: 84,
    randomSpeed: 78,
    patrolSpeed: 72,
    vulnerableSpeed: 62,
    powerDurationMs: 7000,
    enemyRespawnMs: 2400,
    roundFreezeMs: 850,
    collisionRadius: TILE_SIZE * 0.44,
    startLives: 3,
    evidenceScore: 20,
    powerScore: 60,
    neutralizeScore: 150,
    maxStepDelta: 0.034,
    rainCount: 96
  });

  const DIRECTIONS = Object.freeze({
    left: { name: "left", dx: -1, dy: 0, angle: Math.PI },
    right: { name: "right", dx: 1, dy: 0, angle: 0 },
    up: { name: "up", dx: 0, dy: -1, angle: -Math.PI / 2 },
    down: { name: "down", dx: 0, dy: 1, angle: Math.PI / 2 }
  });

  const DIRECTION_KEYS = Object.freeze({
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    a: "left",
    d: "right",
    w: "up",
    s: "down"
  });

  const OPPOSITE_DIRECTION = Object.freeze({
    left: "right",
    right: "left",
    up: "down",
    down: "up"
  });

  const PLAYER_SPRITES = [
    [
      "..111111..",
      ".122222261",
      "1222222226",
      "...2332...",
      "..249942..",
      "..245542..",
      ".244444426",
      ".244774426",
      ".28.77.886",
      ".7......7."
    ],
    [
      "..111111..",
      ".122222261",
      "1222222226",
      "...2332...",
      "..249942..",
      ".244554426",
      ".24444442.",
      "..44774426",
      ".288..886.",
      ".7......7."
    ]
  ];

  const PLAYER_PALETTE = Object.freeze({
    "1": "#0e121a",
    "2": "#263244",
    "3": "#ddd3c4",
    "4": "#42566f",
    "5": "#c28a4a",
    "6": "#8bc5d4",
    "7": "#07090e",
    "8": "#121722",
    "9": "#a6b6c8"
  });

  const ENEMY_SPRITES = Object.freeze({
    chaser: [
      [
        "..1111..",
        ".122221.",
        ".123321.",
        "..2442..",
        ".255552.",
        ".266662.",
        ".26..68.",
        ".7....7."
      ],
      [
        "..1111..",
        ".122221.",
        ".123321.",
        "..2442..",
        "..5552..",
        ".266662.",
        ".2.66.8.",
        ".7....7."
      ]
    ],
    random: [
      [
        "..1111..",
        ".122221.",
        ".123321.",
        "..2442..",
        ".255552.",
        ".266662.",
        ".26..62.",
        ".7.88.7."
      ],
      [
        "..1111..",
        ".122221.",
        ".123321.",
        ".244442.",
        "..5552..",
        ".266662.",
        "..6..6..",
        ".7....7."
      ]
    ],
    patrol: [
      [
        "..1111..",
        ".122221.",
        ".123321.",
        "..2442..",
        ".255552.",
        ".266662.",
        ".28..62.",
        ".7....7."
      ],
      [
        "..1111..",
        ".122221.",
        ".123321.",
        "..2442..",
        "..5552..",
        ".266662.",
        ".26.86..",
        ".7....7."
      ]
    ]
  });

  const ENEMY_PALETTES = Object.freeze({
    chaser: {
      "1": "#241b1d",
      "2": "#473138",
      "3": "#cab8a4",
      "4": "#7c5157",
      "5": "#5c3c45",
      "6": "#241e26",
      "7": "#111118",
      "8": "#aa6a71"
    },
    random: {
      "1": "#15202a",
      "2": "#2e4854",
      "3": "#bfc8c0",
      "4": "#4d6670",
      "5": "#30505e",
      "6": "#1d2630",
      "7": "#10141a",
      "8": "#78a8a8"
    },
    patrol: {
      "1": "#1d2129",
      "2": "#505a67",
      "3": "#d0c7b1",
      "4": "#87909f",
      "5": "#5a616d",
      "6": "#222833",
      "7": "#11141a",
      "8": "#d2b37a"
    }
  });

  function tileKey(x, y) {
    return `${x},${y}`;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function distanceBetween(a, b) {
    const dx = a.pixelX - b.pixelX;
    const dy = a.pixelY - b.pixelY;
    return Math.hypot(dx, dy);
  }

  function hash2D(x, y) {
    const raw = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return raw - Math.floor(raw);
  }

  function pulse(timeMs, speed, minimum, maximum, offset) {
    const wave = (Math.sin(timeMs * speed + offset) + 1) * 0.5;
    return minimum + (maximum - minimum) * wave;
  }

  function choiceFromWeightedDirections(options, scoreFn) {
    let bestDirection = options[0];
    let bestScore = scoreFn(bestDirection);

    for (let index = 1; index < options.length; index += 1) {
      const option = options[index];
      const score = scoreFn(option);

      if (score > bestScore) {
        bestScore = score;
        bestDirection = option;
      }
    }

    return bestDirection;
  }

  function drawPixelSprite(ctx, frame, palette, centerX, centerY, pixelSize, flipX) {
    const height = frame.length;
    const width = frame[0].length;
    const startX = Math.round(centerX - (width * pixelSize) / 2);
    const startY = Math.round(centerY - (height * pixelSize) / 2);

    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const lookupColumn = flipX ? width - 1 - column : column;
        const cell = frame[row][lookupColumn];

        if (cell === "." || !palette[cell]) {
          continue;
        }

        ctx.fillStyle = palette[cell];
        ctx.fillRect(
          startX + column * pixelSize,
          startY + row * pixelSize,
          pixelSize,
          pixelSize
        );
      }
    }
  }

  function drawEvidenceIcon(ctx, centerX, centerY, timeMs) {
    const bob = Math.sin(timeMs * 0.006 + centerX * 0.04) * 1.2;
    const glow = pulse(timeMs, 0.005, 0.12, 0.22, centerX * 0.08);
    const x = Math.round(centerX - 4);
    const y = Math.round(centerY - 3 + bob);

    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = COLORS.evidenceGlow;
    ctx.fillRect(x - 4, y - 4, 16, 12);
    ctx.restore();

    ctx.fillStyle = COLORS.evidence;
    ctx.fillRect(x, y, 8, 6);
    ctx.fillStyle = "#f0ddbc";
    ctx.fillRect(x + 1, y + 1, 6, 4);
    ctx.fillStyle = "#9a6a38";
    ctx.fillRect(x, y + 2, 8, 1);
    ctx.fillRect(x + 3, y, 1, 6);
  }

  function drawPowerIcon(ctx, centerX, centerY, timeMs) {
    const halo = pulse(timeMs, 0.008, 0.25, 0.48, centerX * 0.02);
    const bob = Math.sin(timeMs * 0.01 + centerY * 0.03) * 1.5;
    const x = Math.round(centerX);
    const y = Math.round(centerY + bob);

    ctx.save();
    ctx.globalAlpha = halo;
    ctx.fillStyle = COLORS.powerGlow;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = COLORS.power;
    ctx.fillRect(x - 1, y - 6, 2, 12);
    ctx.fillRect(x - 6, y - 1, 12, 2);
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.fillStyle = COLORS.vulnerableAccent;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }

  class AudioEngine {
    constructor() {
      this.context = null;
      this.masterGain = null;
    }

    unlock() {
      if (this.context) {
        if (this.context.state === "suspended") {
          this.context.resume();
        }
        return;
      }

      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) {
        return;
      }

      this.context = new Context();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = 0.05;
      this.masterGain.connect(this.context.destination);
    }

    playTone(frequency, duration, type, volume, slideTo) {
      if (!this.context || !this.masterGain) {
        return;
      }

      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo) {
        oscillator.frequency.linearRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscillator.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(now);
      oscillator.stop(now + duration);
    }

    playCollect() {
      this.playTone(590, 0.08, "triangle", 0.028, 760);
    }

    playPowerup() {
      this.playTone(260, 0.15, "square", 0.03, 390);
      this.playTone(520, 0.22, "triangle", 0.016, 660);
    }

    playHit() {
      this.playTone(160, 0.14, "sawtooth", 0.04, 88);
    }

    playWin() {
      this.playTone(420, 0.12, "triangle", 0.022, 630);
      this.playTone(630, 0.22, "triangle", 0.018, 860);
    }

    playLose() {
      this.playTone(240, 0.16, "sawtooth", 0.026, 120);
      this.playTone(120, 0.28, "triangle", 0.018, 80);
    }

    playNeutralize() {
      this.playTone(380, 0.08, "square", 0.03, 300);
    }
  }

  let activeAudio = null;

  function playCollectSound() {
    if (activeAudio) {
      activeAudio.playCollect();
    }
  }

  function playPowerupSound() {
    if (activeAudio) {
      activeAudio.playPowerup();
    }
  }

  function playHitSound() {
    if (activeAudio) {
      activeAudio.playHit();
    }
  }

  function playWinSound() {
    if (activeAudio) {
      activeAudio.playWin();
    }
  }

  function playLoseSound() {
    if (activeAudio) {
      activeAudio.playLose();
    }
  }

  window.playCollectSound = playCollectSound;
  window.playPowerupSound = playPowerupSound;
  window.playHitSound = playHitSound;
  window.playWinSound = playWinSound;
  window.playLoseSound = playLoseSound;

  class InputController {
    constructor() {
      this.heldDirections = new Map();
      this.order = 0;
    }

    press(directionName) {
      this.order += 1;
      this.heldDirections.set(directionName, this.order);
    }

    release(directionName) {
      this.heldDirections.delete(directionName);
    }

    clear() {
      this.heldDirections.clear();
    }

    getPrimaryDirection() {
      let winner = null;
      let highestOrder = -Infinity;

      this.heldDirections.forEach((order, directionName) => {
        if (order > highestOrder) {
          highestOrder = order;
          winner = directionName;
        }
      });

      return winner;
    }
  }

  class UI {
    constructor() {
      this.scoreValue = document.getElementById("scoreValue");
      this.livesValue = document.getElementById("livesValue");
      this.cluesValue = document.getElementById("cluesValue");
      this.statusValue = document.getElementById("statusValue");
      this.overlay = document.getElementById("overlay");
      this.overlayTitle = document.getElementById("overlayTitle");
      this.overlayText = document.getElementById("overlayText");
      this.overlayHint = document.getElementById("overlayHint");
      this.primaryButton = document.getElementById("primaryButton");
      this.secondaryButton = document.getElementById("secondaryButton");

      this.primaryAction = null;
      this.secondaryAction = null;
    }

    bind(game) {
      this.primaryButton.addEventListener("click", () => {
        game.audio.unlock();
        if (this.primaryAction) {
          this.primaryAction();
        }
      });

      this.secondaryButton.addEventListener("click", () => {
        game.audio.unlock();
        if (this.secondaryAction) {
          this.secondaryAction();
        }
      });
    }

    update(game) {
      const collected = game.map.totalCollectibles - game.map.remainingCollectibles;
      this.scoreValue.textContent = String(game.score).padStart(4, "0");
      this.livesValue.textContent = String(game.lives);
      this.cluesValue.textContent = `${collected} / ${game.map.totalCollectibles}`;

      let status = "Reading the alleys";
      if (game.state === GAME_STATE.START) {
        status = "Waiting in the rain";
      } else if (game.state === GAME_STATE.PAUSED) {
        status = "Case paused";
      } else if (game.state === GAME_STATE.WIN) {
        status = "Case closed";
      } else if (game.state === GAME_STATE.LOSE) {
        status = "Caught in the crossfire";
      } else if (game.roundFreezeTimer > 0) {
        status = "Shaking the tail";
      } else if (game.powerTimerMs > 0) {
        status = `Instinct awake: ${(game.powerTimerMs / 1000).toFixed(1)}s`;
      }

      this.statusValue.textContent = status;
    }

    showOverlay(config) {
      this.overlay.classList.add("overlay--visible");
      this.overlayTitle.textContent = config.title;
      this.overlayText.textContent = config.text;
      this.overlayHint.textContent = config.hint || "";
      this.primaryButton.textContent = config.primaryLabel || "Start";
      this.primaryAction = config.primaryAction || null;

      if (config.secondaryLabel) {
        this.secondaryButton.textContent = config.secondaryLabel;
        this.secondaryButton.classList.remove("is-hidden");
        this.secondaryAction = config.secondaryAction || null;
      } else {
        this.secondaryButton.classList.add("is-hidden");
        this.secondaryAction = null;
      }
    }

    hideOverlay() {
      this.overlay.classList.remove("overlay--visible");
    }
  }

  class CityMap {
    constructor(layout) {
      this.rawLayout = layout;
      this.height = layout.length;
      this.width = layout[0].length;
      this.playerSpawn = { x: 1, y: 1 };
      this.enemySpawns = {
        chaser: { x: 1, y: 1 },
        random: { x: 1, y: 1 },
        patrol: { x: 1, y: 1 }
      };
      this.baseGrid = [];
      this.initialEvidence = new Set();
      this.initialPowerups = new Set();
      this.decorations = {
        lamps: [],
        neonSigns: [],
        puddles: new Set()
      };
      this.patrolRoute = [
        { x: 21, y: 11 },
        { x: 22, y: 11 },
        { x: 22, y: 19 },
        { x: 17, y: 19 },
        { x: 17, y: 9 },
        { x: 22, y: 9 },
        { x: 21, y: 11 }
      ];

      this.parseLayout();
      this.resetCollectibles();
      this.generateDecorations();
    }

    parseLayout() {
      for (let y = 0; y < this.height; y += 1) {
        const row = [];

        for (let x = 0; x < this.width; x += 1) {
          const symbol = this.rawLayout[y][x];

          if (symbol === "#") {
            row.push("#");
            continue;
          }

          row.push(" ");

          if (symbol === ".") {
            this.initialEvidence.add(tileKey(x, y));
          } else if (symbol === "o") {
            this.initialPowerups.add(tileKey(x, y));
          } else if (symbol === "P") {
            this.playerSpawn = { x, y };
          } else if (symbol === "C") {
            this.enemySpawns.chaser = { x, y };
          } else if (symbol === "R") {
            this.enemySpawns.random = { x, y };
          } else if (symbol === "T") {
            this.enemySpawns.patrol = { x, y };
          }
        }

        this.baseGrid.push(row);
      }
    }

    resetCollectibles() {
      this.evidence = new Set(this.initialEvidence);
      this.powerups = new Set(this.initialPowerups);
    }

    get totalCollectibles() {
      return this.initialEvidence.size + this.initialPowerups.size;
    }

    get remainingCollectibles() {
      return this.evidence.size + this.powerups.size;
    }

    isInside(x, y) {
      return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }

    isWalkable(x, y) {
      return this.isInside(x, y) && this.baseGrid[y][x] !== "#";
    }

    collectAt(x, y) {
      const key = tileKey(x, y);

      if (this.evidence.delete(key)) {
        return { type: "evidence" };
      }

      if (this.powerups.delete(key)) {
        return { type: "powerup" };
      }

      return null;
    }

    getRoadNeighborCount(x, y) {
      let count = 0;
      const names = Object.keys(DIRECTIONS);

      for (let index = 0; index < names.length; index += 1) {
        const direction = DIRECTIONS[names[index]];
        if (this.isWalkable(x + direction.dx, y + direction.dy)) {
          count += 1;
        }
      }

      return count;
    }

    generateDecorations() {
      for (let y = 0; y < this.height; y += 1) {
        for (let x = 0; x < this.width; x += 1) {
          const key = tileKey(x, y);
          const noise = hash2D(x, y);

          if (this.isWalkable(x, y)) {
            const isSpawn =
              (x === this.playerSpawn.x && y === this.playerSpawn.y) ||
              (x === this.enemySpawns.chaser.x && y === this.enemySpawns.chaser.y) ||
              (x === this.enemySpawns.random.x && y === this.enemySpawns.random.y) ||
              (x === this.enemySpawns.patrol.x && y === this.enemySpawns.patrol.y);

            if (!isSpawn && noise > 0.77 && noise < 0.84) {
              this.decorations.puddles.add(key);
            }

            if (!isSpawn && this.getRoadNeighborCount(x, y) >= 3 && noise > 0.92) {
              this.decorations.lamps.push({
                x,
                y,
                warm: noise > 0.96
              });
            }

            continue;
          }

          const directions = Object.keys(DIRECTIONS);
          for (let index = 0; index < directions.length; index += 1) {
            const directionName = directions[index];
            const direction = DIRECTIONS[directionName];
            const nx = x + direction.dx;
            const ny = y + direction.dy;

            if (!this.isWalkable(nx, ny)) {
              continue;
            }

            if (noise > 0.94) {
              this.decorations.neonSigns.push({
                x,
                y,
                facing: directionName,
                color: noise > 0.97 ? COLORS.neonRed : COLORS.neonBlue
              });
            }
            break;
          }
        }
      }
    }

    drawRoadTile(ctx, tileX, tileY, timeMs) {
      const x = tileX * TILE_SIZE;
      const y = tileY * TILE_SIZE;
      const noise = hash2D(tileX, tileY);

      ctx.fillStyle = noise > 0.5 ? COLORS.asphaltAlt : COLORS.asphalt;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

      ctx.fillStyle = COLORS.curb;
      if (!this.isWalkable(tileX, tileY - 1)) {
        ctx.fillRect(x, y, TILE_SIZE, 2);
      }
      if (!this.isWalkable(tileX - 1, tileY)) {
        ctx.fillRect(x, y, 2, TILE_SIZE);
      }

      if (this.decorations.puddles.has(tileKey(tileX, tileY))) {
        ctx.fillStyle = "rgba(140, 164, 208, 0.18)";
        ctx.fillRect(x + 4, y + 12, 14, 4);
        ctx.fillStyle = "rgba(226, 235, 255, 0.12)";
        ctx.fillRect(x + 6, y + 13, 10, 1);
      }

      const shimmer = pulse(timeMs, 0.003 + noise * 0.001, 0.02, 0.08, tileX + tileY);
      ctx.fillStyle = `rgba(230, 240, 255, ${shimmer})`;
      ctx.fillRect(x + 3, y + 18, 18, 1);
    }

    drawBuildingTile(ctx, tileX, tileY) {
      const x = tileX * TILE_SIZE;
      const y = tileY * TILE_SIZE;
      const noise = hash2D(tileX, tileY);

      ctx.fillStyle = COLORS.building;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

      ctx.fillStyle = COLORS.buildingAccent;
      ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

      ctx.fillStyle = COLORS.buildingEdge;
      ctx.fillRect(x, y, TILE_SIZE, 2);
      ctx.fillRect(x, y, 2, TILE_SIZE);

      if (noise > 0.74) {
        ctx.fillStyle = COLORS.buildingWindow;
        ctx.fillRect(x + 6, y + 6, 3, 2);
        ctx.fillRect(x + 14, y + 11, 3, 2);
      }
    }

    drawLampsAndSigns(ctx, timeMs, powerMode) {
      const pulseStrength = pulse(timeMs, 0.008, 0.6, 1, 0);

      for (let index = 0; index < this.decorations.lamps.length; index += 1) {
        const lamp = this.decorations.lamps[index];
        const x = lamp.x * TILE_SIZE + TILE_SIZE / 2;
        const y = lamp.y * TILE_SIZE + TILE_SIZE / 2;
        const color = lamp.warm ? COLORS.lamp : COLORS.lampCold;
        const radius = lamp.warm ? 14 : 11;

        ctx.save();
        ctx.globalAlpha = lamp.warm ? 0.11 * pulseStrength : 0.08 * pulseStrength;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 5, 2, 2);
      }

      for (let index = 0; index < this.decorations.neonSigns.length; index += 1) {
        const sign = this.decorations.neonSigns[index];
        const x = sign.x * TILE_SIZE;
        const y = sign.y * TILE_SIZE;
        const flicker = pulse(timeMs, 0.014, 0.3, 1, index * 12);

        let drawX = x + 4;
        let drawY = y + 4;
        let width = 12;
        let height = 3;

        if (sign.facing === "left") {
          drawX = x + TILE_SIZE - 3;
          drawY = y + 6;
          width = 3;
          height = 10;
        } else if (sign.facing === "right") {
          drawX = x;
          drawY = y + 6;
          width = 3;
          height = 10;
        } else if (sign.facing === "down") {
          drawX = x + 5;
          drawY = y;
          width = 10;
          height = 3;
        }

        ctx.save();
        ctx.globalAlpha = 0.15 * flicker;
        ctx.fillStyle = sign.color;
        ctx.fillRect(drawX - 3, drawY - 3, width + 6, height + 6);
        ctx.restore();

        ctx.fillStyle = sign.color;
        ctx.fillRect(drawX, drawY, width, height);
      }

      if (powerMode) {
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = COLORS.powerGlow;
        ctx.fillRect(0, 0, this.width * TILE_SIZE, this.height * TILE_SIZE);
        ctx.restore();
      }
    }

    drawCollectibles(ctx, timeMs) {
      this.evidence.forEach((key) => {
        const [x, y] = key.split(",").map(Number);
        drawEvidenceIcon(
          ctx,
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          timeMs
        );
      });

      this.powerups.forEach((key) => {
        const [x, y] = key.split(",").map(Number);
        drawPowerIcon(
          ctx,
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          timeMs
        );
      });
    }

    render(ctx, timeMs, powerMode) {
      ctx.fillStyle = COLORS.void;
      ctx.fillRect(0, 0, this.width * TILE_SIZE, this.height * TILE_SIZE);

      for (let y = 0; y < this.height; y += 1) {
        for (let x = 0; x < this.width; x += 1) {
          if (this.isWalkable(x, y)) {
            this.drawRoadTile(ctx, x, y, timeMs);
          } else {
            this.drawBuildingTile(ctx, x, y);
          }
        }
      }

      this.drawLampsAndSigns(ctx, timeMs, powerMode);
      this.drawCollectibles(ctx, timeMs);
    }
  }

  class GridActor {
    constructor(tileX, tileY, speed) {
      this.spawnX = tileX;
      this.spawnY = tileY;
      this.baseSpeed = speed;
      this.speed = speed;
      this.direction = null;
      this.facing = "right";
      this.moving = false;
      this.targetTileX = tileX;
      this.targetTileY = tileY;
      this.targetPixelX = 0;
      this.targetPixelY = 0;
      this.animationClock = 0;
      this.placeAt(tileX, tileY);
    }

    placeAt(tileX, tileY) {
      this.tileX = tileX;
      this.tileY = tileY;
      this.pixelX = tileX * TILE_SIZE + TILE_SIZE / 2;
      this.pixelY = tileY * TILE_SIZE + TILE_SIZE / 2;
      this.targetTileX = tileX;
      this.targetTileY = tileY;
      this.targetPixelX = this.pixelX;
      this.targetPixelY = this.pixelY;
      this.direction = null;
      this.moving = false;
    }

    resetToSpawn() {
      this.placeAt(this.spawnX, this.spawnY);
      this.facing = "right";
    }

    canMove(directionName, cityMap) {
      if (!directionName) {
        return false;
      }

      const direction = DIRECTIONS[directionName];
      return cityMap.isWalkable(this.tileX + direction.dx, this.tileY + direction.dy);
    }

    getAvailableDirections(cityMap) {
      return Object.keys(DIRECTIONS).filter((directionName) => this.canMove(directionName, cityMap));
    }

    startMove(directionName, cityMap) {
      if (!this.canMove(directionName, cityMap)) {
        return false;
      }

      const direction = DIRECTIONS[directionName];
      this.direction = directionName;
      this.facing = directionName;
      this.targetTileX = this.tileX + direction.dx;
      this.targetTileY = this.tileY + direction.dy;
      this.targetPixelX = this.targetTileX * TILE_SIZE + TILE_SIZE / 2;
      this.targetPixelY = this.targetTileY * TILE_SIZE + TILE_SIZE / 2;
      this.moving = true;
      return true;
    }

    advance(deltaSeconds) {
      this.animationClock += deltaSeconds;

      if (!this.moving) {
        return false;
      }

      const dx = this.targetPixelX - this.pixelX;
      const dy = this.targetPixelY - this.pixelY;
      const remaining = Math.hypot(dx, dy);
      const step = this.speed * deltaSeconds;

      if (step >= remaining) {
        this.pixelX = this.targetPixelX;
        this.pixelY = this.targetPixelY;
        this.tileX = this.targetTileX;
        this.tileY = this.targetTileY;
        this.moving = false;
        return true;
      }

      const ratio = step / remaining;
      this.pixelX += dx * ratio;
      this.pixelY += dy * ratio;
      return false;
    }
  }

  class Player extends GridActor {
    constructor(tileX, tileY) {
      super(tileX, tileY, CONFIG.playerSpeed);
    }

    update(deltaSeconds, game) {
      if (game.roundFreezeTimer > 0) {
        this.animationClock += deltaSeconds;
        return;
      }

      const preferredDirection = game.input.getPrimaryDirection();

      if (!this.moving) {
        if (preferredDirection && this.startMove(preferredDirection, game.map)) {
          // A queued turn wins when the player reaches a cell center.
        } else if (this.direction) {
          this.startMove(this.direction, game.map);
        }
      }

      const arrived = this.advance(deltaSeconds);

      if (arrived) {
        const pickup = game.map.collectAt(this.tileX, this.tileY);
        if (pickup) {
          game.handlePickup(pickup);
          if (game.state !== GAME_STATE.PLAYING) {
            return;
          }
        }

        const nextPreferredDirection = game.input.getPrimaryDirection();
        if (nextPreferredDirection && this.canMove(nextPreferredDirection, game.map)) {
          this.startMove(nextPreferredDirection, game.map);
        } else if (this.direction) {
          this.startMove(this.direction, game.map);
        }
      }
    }

    render(ctx, timeMs) {
      const frame = PLAYER_SPRITES[Math.floor(timeMs / 160) % PLAYER_SPRITES.length];
      const flipX = this.facing === "left";

      ctx.save();
      ctx.globalAlpha = pulse(timeMs, 0.008, 0.08, 0.18, this.pixelX * 0.03);
      ctx.fillStyle = "rgba(128, 202, 224, 0.26)";
      ctx.beginPath();
      ctx.arc(this.pixelX + 1, this.pixelY - 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = COLORS.shadow;
      ctx.fillRect(this.pixelX - 11, this.pixelY + 8, 22, 5);
      drawPixelSprite(ctx, frame, PLAYER_PALETTE, this.pixelX, this.pixelY - 2, 3, flipX);
    }
  }

  class Enemy extends GridActor {
    constructor(type, tileX, tileY, speed) {
      super(tileX, tileY, speed);
      this.type = type;
      this.isVulnerable = false;
      this.disabled = false;
      this.respawnTimer = 0;
      this.decisionSeed = Math.random() * 100;
    }

    resetState(powerMode) {
      this.resetToSpawn();
      this.speed = this.baseSpeed;
      this.isVulnerable = powerMode;
      this.disabled = false;
      this.respawnTimer = 0;
    }

    disable() {
      this.disabled = true;
      this.moving = false;
      this.direction = null;
      this.isVulnerable = false;
      this.respawnTimer = CONFIG.enemyRespawnMs;
    }

    update(deltaSeconds, game) {
      this.animationClock += deltaSeconds;

      if (this.disabled) {
        this.respawnTimer -= deltaSeconds * 1000;
        if (this.respawnTimer <= 0) {
          this.disabled = false;
          this.resetToSpawn();
          this.isVulnerable = game.powerTimerMs > 0;
        }
        return;
      }

      this.isVulnerable = game.powerTimerMs > 0;
      this.speed = this.isVulnerable ? CONFIG.vulnerableSpeed : this.baseSpeed;

      if (game.roundFreezeTimer > 0) {
        return;
      }

      if (!this.moving) {
        const directionName = this.chooseDirection(game);
        if (directionName) {
          this.startMove(directionName, game.map);
        }
      }

      const arrived = this.advance(deltaSeconds);

      if (arrived) {
        this.onTileArrive(game);
        const directionName = this.chooseDirection(game);
        if (directionName) {
          this.startMove(directionName, game.map);
        }
      }
    }

    onTileArrive() {}

    chooseDirection(game) {
      let options = this.getAvailableDirections(game.map);

      if (!options.length) {
        return null;
      }

      const reverse = this.direction ? OPPOSITE_DIRECTION[this.direction] : null;
      if (options.length > 1 && reverse) {
        const filtered = options.filter((option) => option !== reverse);
        if (filtered.length) {
          options = filtered;
        }
      }

      if (options.length === 1) {
        return options[0];
      }

      return this.pickDirection(options, game);
    }

    scoreDirectionToward(directionName, targetX, targetY) {
      const direction = DIRECTIONS[directionName];
      const nextX = this.tileX + direction.dx;
      const nextY = this.tileY + direction.dy;
      const distance = Math.abs(nextX - targetX) + Math.abs(nextY - targetY);
      return -distance;
    }

    scoreDirectionAway(directionName, targetX, targetY) {
      const direction = DIRECTIONS[directionName];
      const nextX = this.tileX + direction.dx;
      const nextY = this.tileY + direction.dy;
      return Math.abs(nextX - targetX) + Math.abs(nextY - targetY);
    }

    render(ctx, timeMs) {
      if (this.disabled) {
        return;
      }

      const frames = ENEMY_SPRITES[this.type];
      const frame = frames[Math.floor((timeMs + this.decisionSeed * 120) / 180) % frames.length];
      const flipX = this.facing === "left";
      const palette = this.isVulnerable
        ? {
            "1": COLORS.vulnerableAccent,
            "2": COLORS.vulnerable,
            "3": "#eef4ff",
            "4": COLORS.vulnerableAccent,
            "5": "#a6b9dc",
            "6": "#6c7d9f",
            "7": "#10141a",
            "8": "#ffffff"
          }
        : ENEMY_PALETTES[this.type];

      ctx.fillStyle = COLORS.shadow;
      ctx.fillRect(this.pixelX - 8, this.pixelY + 7, 16, 4);
      drawPixelSprite(ctx, frame, palette, this.pixelX, this.pixelY - 1, 3, flipX);

      if (this.isVulnerable) {
        ctx.save();
        ctx.globalAlpha = pulse(timeMs, 0.01, 0.08, 0.18, this.pixelX * 0.02);
        ctx.fillStyle = COLORS.powerGlow;
        ctx.beginPath();
        ctx.arc(this.pixelX, this.pixelY, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  class ChaserEnemy extends Enemy {
    constructor(tileX, tileY) {
      super("chaser", tileX, tileY, CONFIG.chaserSpeed);
    }

    pickDirection(options, game) {
      const score = this.isVulnerable
        ? (directionName) => this.scoreDirectionAway(directionName, game.player.tileX, game.player.tileY)
        : (directionName) => this.scoreDirectionToward(directionName, game.player.tileX, game.player.tileY);

      return choiceFromWeightedDirections(options, score);
    }
  }

  class RandomEnemy extends Enemy {
    constructor(tileX, tileY) {
      super("random", tileX, tileY, CONFIG.randomSpeed);
    }

    pickDirection(options, game) {
      if (this.isVulnerable) {
        return choiceFromWeightedDirections(options, (directionName) =>
          this.scoreDirectionAway(directionName, game.player.tileX, game.player.tileY)
        );
      }

      if (this.direction && options.includes(this.direction) && Math.random() < 0.42) {
        return this.direction;
      }

      const index = Math.floor(Math.random() * options.length);
      return options[index];
    }
  }

  class PatrolEnemy extends Enemy {
    constructor(tileX, tileY, route) {
      super("patrol", tileX, tileY, CONFIG.patrolSpeed);
      this.route = route;
      this.routeIndex = 1;
    }

    resetState(powerMode) {
      super.resetState(powerMode);
      this.routeIndex = 1;
    }

    onTileArrive() {
      const target = this.route[this.routeIndex];
      if (this.tileX === target.x && this.tileY === target.y) {
        this.routeIndex = (this.routeIndex + 1) % this.route.length;
      }
    }

    pickDirection(options, game) {
      if (this.isVulnerable && distanceBetween(this, game.player) < TILE_SIZE * 4) {
        return choiceFromWeightedDirections(options, (directionName) =>
          this.scoreDirectionAway(directionName, game.player.tileX, game.player.tileY)
        );
      }

      const target = this.route[this.routeIndex];
      return choiceFromWeightedDirections(options, (directionName) =>
        this.scoreDirectionToward(directionName, target.x, target.y)
      );
    }
  }

  class RainSystem {
    constructor(width, height, count) {
      this.width = width;
      this.height = height;
      this.drops = [];

      for (let index = 0; index < count; index += 1) {
        this.drops.push(this.createDrop(true));
      }
    }

    createDrop(randomY) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -10 - Math.random() * this.height * 0.3,
        length: 5 + Math.random() * 9,
        speed: 180 + Math.random() * 120,
        drift: -14 - Math.random() * 18,
        alpha: 0.08 + Math.random() * 0.12
      };
    }

    update(deltaSeconds) {
      for (let index = 0; index < this.drops.length; index += 1) {
        const drop = this.drops[index];
        drop.x += drop.drift * deltaSeconds;
        drop.y += drop.speed * deltaSeconds;

        if (drop.y > this.height + 15 || drop.x < -20) {
          this.drops[index] = this.createDrop(false);
          this.drops[index].x = Math.random() * (this.width + 40) + 10;
        }
      }
    }

    render(ctx) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.lineCap = "square";

      for (let index = 0; index < this.drops.length; index += 1) {
        const drop = this.drops[index];
        ctx.strokeStyle = `rgba(230, 240, 255, ${drop.alpha})`;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 3, drop.y + drop.length);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  class Game {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.map = new CityMap(MAP_LAYOUT);
      this.canvas.width = this.map.width * TILE_SIZE;
      this.canvas.height = this.map.height * TILE_SIZE;

      this.ui = new UI();
      this.input = new InputController();
      this.audio = new AudioEngine();
      activeAudio = this.audio;

      this.player = new Player(this.map.playerSpawn.x, this.map.playerSpawn.y);
      this.enemies = [
        new ChaserEnemy(this.map.enemySpawns.chaser.x, this.map.enemySpawns.chaser.y),
        new RandomEnemy(this.map.enemySpawns.random.x, this.map.enemySpawns.random.y),
        new PatrolEnemy(
          this.map.enemySpawns.patrol.x,
          this.map.enemySpawns.patrol.y,
          this.map.patrolRoute
        )
      ];

      this.rain = new RainSystem(
        this.canvas.width,
        this.canvas.height,
        CONFIG.rainCount
      );

      this.state = GAME_STATE.START;
      this.score = 0;
      this.lives = CONFIG.startLives;
      this.powerTimerMs = 0;
      this.roundFreezeTimer = 0;
      this.lastFrameTime = 0;
      this.elapsedMs = 0;

      this.ui.bind(this);
      this.bindEvents();
      this.showStartScreen();
      this.ui.update(this);
      requestAnimationFrame((timestamp) => this.loop(timestamp));
    }

    bindEvents() {
      window.addEventListener("keydown", (event) => this.handleKeyDown(event));
      window.addEventListener("keyup", (event) => this.handleKeyUp(event));
      window.addEventListener("blur", () => {
        if (this.state === GAME_STATE.PLAYING) {
          this.pauseGame();
        }
      });
    }

    handleKeyDown(event) {
      const directionName = DIRECTION_KEYS[event.key];
      if (directionName) {
        event.preventDefault();
        this.audio.unlock();
        this.input.press(directionName);
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "p" && !event.repeat) {
        event.preventDefault();
        this.audio.unlock();
        if (this.state === GAME_STATE.PLAYING) {
          this.pauseGame();
        } else if (this.state === GAME_STATE.PAUSED) {
          this.resumeGame();
        }
      } else if ((key === "enter" || key === " ") && !event.repeat) {
        event.preventDefault();
        this.audio.unlock();
        if (this.state === GAME_STATE.START) {
          this.startNewGame();
        } else if (this.state === GAME_STATE.PAUSED) {
          this.resumeGame();
        }
      } else if (key === "r" && !event.repeat) {
        if (this.state === GAME_STATE.WIN || this.state === GAME_STATE.LOSE) {
          this.startNewGame();
        }
      }
    }

    handleKeyUp(event) {
      const directionName = DIRECTION_KEYS[event.key];
      if (directionName) {
        event.preventDefault();
        this.input.release(directionName);
      }
    }

    showStartScreen() {
      this.ui.showOverlay({
        title: "Midnight Maze",
        text:
          "Collect every clue, use instinct boosts to flip the hunt, and survive the alleys until the whole case is in your pocket.",
        primaryLabel: "Start Case",
        primaryAction: () => this.startNewGame(),
        hint:
          "Move with WASD or Arrow Keys. Press P to pause. When the case ends, press R or use Restart."
      });
    }

    showPauseScreen() {
      this.ui.showOverlay({
        title: "Case Paused",
        text: "The city is holding its breath. Resume when you're ready to step back into the rain.",
        primaryLabel: "Resume",
        primaryAction: () => this.resumeGame(),
        secondaryLabel: "Restart",
        secondaryAction: () => this.startNewGame(),
        hint: "Press P to resume instantly."
      });
    }

    showOutcomeScreen(win) {
      this.ui.showOverlay({
        title: win ? "Case Closed" : "Caught",
        text: win
          ? "Every scrap of proof is secured. The night's corruption has a name now."
          : "The pursuit closed in before the truth made it out of the district.",
        primaryLabel: "Restart",
        primaryAction: () => this.startNewGame(),
        hint: "Press R to restart the case."
      });
    }

    resetRound(powerMode) {
      this.player.resetToSpawn();
      for (let index = 0; index < this.enemies.length; index += 1) {
        this.enemies[index].resetState(powerMode);
      }
      this.roundFreezeTimer = CONFIG.roundFreezeMs;
    }

    startNewGame() {
      this.score = 0;
      this.lives = CONFIG.startLives;
      this.powerTimerMs = 0;
      this.elapsedMs = 0;
      this.input.clear();
      this.map.resetCollectibles();
      this.state = GAME_STATE.PLAYING;
      this.resetRound(false);
      this.ui.hideOverlay();
      this.ui.update(this);
    }

    pauseGame() {
      if (this.state !== GAME_STATE.PLAYING) {
        return;
      }

      this.state = GAME_STATE.PAUSED;
      this.showPauseScreen();
      this.ui.update(this);
    }

    resumeGame() {
      if (this.state !== GAME_STATE.PAUSED) {
        return;
      }

      this.state = GAME_STATE.PLAYING;
      this.ui.hideOverlay();
      this.ui.update(this);
    }

    activatePowerMode() {
      this.powerTimerMs = CONFIG.powerDurationMs;
      for (let index = 0; index < this.enemies.length; index += 1) {
        if (!this.enemies[index].disabled) {
          this.enemies[index].isVulnerable = true;
        }
      }
    }

    clearPowerMode() {
      this.powerTimerMs = 0;
      for (let index = 0; index < this.enemies.length; index += 1) {
        if (!this.enemies[index].disabled) {
          this.enemies[index].isVulnerable = false;
        }
      }
    }

    handlePickup(pickup) {
      if (pickup.type === "evidence") {
        this.score += CONFIG.evidenceScore;
        playCollectSound();
      } else if (pickup.type === "powerup") {
        this.score += CONFIG.powerScore;
        this.activatePowerMode();
        playPowerupSound();
      }

      if (this.map.remainingCollectibles === 0) {
        this.state = GAME_STATE.WIN;
        this.clearPowerMode();
        playWinSound();
        this.showOutcomeScreen(true);
      }

      this.ui.update(this);
    }

    handleEnemyCollision(enemy) {
      if (enemy.disabled || this.state !== GAME_STATE.PLAYING || this.roundFreezeTimer > 0) {
        return;
      }

      if (enemy.isVulnerable) {
        enemy.disable();
        this.score += CONFIG.neutralizeScore;
        if (activeAudio) {
          activeAudio.playNeutralize();
        }
        this.ui.update(this);
        return;
      }

      this.lives -= 1;
      playHitSound();
      this.clearPowerMode();

      if (this.lives <= 0) {
        this.lives = 0;
        this.state = GAME_STATE.LOSE;
        playLoseSound();
        this.showOutcomeScreen(false);
      } else {
        this.resetRound(false);
      }

      this.ui.update(this);
    }

    update(deltaSeconds) {
      this.elapsedMs += deltaSeconds * 1000;
      this.rain.update(deltaSeconds);

      if (this.state !== GAME_STATE.PLAYING) {
        return;
      }

      if (this.roundFreezeTimer > 0) {
        this.roundFreezeTimer = Math.max(0, this.roundFreezeTimer - deltaSeconds * 1000);
      }

      if (this.powerTimerMs > 0) {
        this.powerTimerMs = Math.max(0, this.powerTimerMs - deltaSeconds * 1000);
        if (this.powerTimerMs === 0) {
          this.clearPowerMode();
        }
      }

      this.player.update(deltaSeconds, this);
      for (let index = 0; index < this.enemies.length; index += 1) {
        this.enemies[index].update(deltaSeconds, this);
      }

      for (let index = 0; index < this.enemies.length; index += 1) {
        const enemy = this.enemies[index];
        if (!enemy.disabled && distanceBetween(this.player, enemy) < CONFIG.collisionRadius) {
          this.handleEnemyCollision(enemy);
          break;
        }
      }

      this.ui.update(this);
    }

    renderFogAndVignette() {
      const width = this.canvas.width;
      const height = this.canvas.height;

      this.ctx.save();
      this.ctx.fillStyle = COLORS.fog;
      this.ctx.fillRect(0, 0, width, height);
      this.ctx.restore();

      const vignette = this.ctx.createRadialGradient(
        width / 2,
        height / 2,
        width * 0.2,
        width / 2,
        height / 2,
        width * 0.78
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(0, 0, 0, 0.52)");
      this.ctx.fillStyle = vignette;
      this.ctx.fillRect(0, 0, width, height);
    }

    renderRoundPrompt() {
      if (this.state !== GAME_STATE.PLAYING || this.roundFreezeTimer <= 0) {
        return;
      }

      const alpha = clamp(this.roundFreezeTimer / CONFIG.roundFreezeMs, 0, 1) * 0.65;
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = "rgba(6, 8, 12, 0.78)";
      this.ctx.fillRect(0, this.canvas.height / 2 - 18, this.canvas.width, 36);
      this.ctx.fillStyle = COLORS.text;
      this.ctx.font = '14px "SFMono-Regular", Consolas, monospace';
      this.ctx.textAlign = "center";
      this.ctx.fillText("Regroup. The streets are moving again.", this.canvas.width / 2, this.canvas.height / 2 + 5);
      this.ctx.restore();
    }

    render() {
      this.map.render(this.ctx, this.elapsedMs, this.powerTimerMs > 0);

      for (let index = 0; index < this.enemies.length; index += 1) {
        this.enemies[index].render(this.ctx, this.elapsedMs);
      }

      this.player.render(this.ctx, this.elapsedMs);
      this.rain.render(this.ctx);
      this.renderFogAndVignette();
      this.renderRoundPrompt();
    }

    loop(timestamp) {
      if (!this.lastFrameTime) {
        this.lastFrameTime = timestamp;
      }

      const rawDelta = (timestamp - this.lastFrameTime) / 1000;
      const deltaSeconds = Math.min(CONFIG.maxStepDelta, rawDelta);
      this.lastFrameTime = timestamp;

      this.update(deltaSeconds);
      this.render();

      requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    new Game();
  });
})();
