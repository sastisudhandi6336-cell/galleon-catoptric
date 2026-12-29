/**
 * Galleon Catoptric — Core Game Bootstrap & Modular Architecture
 *
 * Modules:
 *  - GameConfig: Constants, palette, and layout settings
 *  - BackgroundScene: Dark underwater galleon-themed procedural backdrop
 *  - BoardPlaceholder: Responsive puzzle grid frame ready for game mechanics
 *  - GameEngine: Canvas lifecycle, high-DPI scaling, and delta-time game loop
 */

(() => {
  "use strict";

  const GameConfig = Object.freeze({
    palette: {
      abyssTop: "#061526",
      abyssMid: "#040d18",
      abyssBottom: "#02060c",
      caustic: "rgba(92, 225, 230, 0.045)",
      galleonHull: "#09111a",
      galleonRib: "#0f1c2b",
      galleonAccent: "rgba(212, 175, 55, 0.16)",
      woodDark: "#1c110b",
      woodMid: "#2b1b12",
      woodLight: "#3b2519",
      woodPlankLine: "rgba(10, 6, 4, 0.55)",
      brass: "#c49a48",
      brassSoft: "rgba(212, 175, 55, 0.35)",
      iron: "#2d3748",
      rope: "#8c6d46",
      lanternGlow: "rgba(255, 196, 92, 0.18)",
      bubble: "rgba(140, 235, 245, 0.28)",
      spore: "rgba(92, 225, 230, 0.45)",
      gridLine: "rgba(92, 225, 230, 0.14)",
      gridBorder: "rgba(212, 175, 55, 0.4)",
    },
    particles: {
      bubbleCount: 28,
      sporeCount: 36,
    },
    board: {
      cols: 8,
      rows: 6,
      maxWidthRatio: 0.78,
      maxHeightRatio: 0.76,
    },
  });

  /**
   * Renders the dark underwater galleon environment:
   * abyssal gradient, caustic light shafts, sunken hull silhouettes, and drifting particles.
   */
  class BackgroundScene {
    constructor() {
      this.width = 0;
      this.height = 0;
      this.time = 0;
      this.bubbles = [];
      this.spores = [];
      this.lightShafts = [
        { xRatio: 0.18, width: 110, speed: 0.25, phase: 0.0 },
        { xRatio: 0.48, width: 160, speed: 0.18, phase: 1.7 },
        { xRatio: 0.79, width: 130, speed: 0.22, phase: 3.1 },
      ];
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
      this.initParticles();
    }

    initParticles() {
      this.bubbles = Array.from({ length: GameConfig.particles.bubbleCount }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.2 + Math.random() * 3.2,
        speedY: 14 + Math.random() * 26,
        swayAmp: 6 + Math.random() * 14,
        swayFreq: 0.8 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      }));

      this.spores = Array.from({ length: GameConfig.particles.sporeCount }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.8 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 8,
        pulsePhase: Math.random() * Math.PI * 2,
      }));
    }

    update(dt) {
      this.time += dt;

      for (const b of this.bubbles) {
        b.y -= b.speedY * dt;
        if (b.y < -12) {
          b.y = this.height + 12;
          b.x = Math.random() * this.width;
        }
      }

      for (const s of this.spores) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        if (s.x < -10) s.x = this.width + 10;
        if (s.x > this.width + 10) s.x = -10;
        if (s.y < -10) s.y = this.height + 10;
        if (s.y > this.height + 10) s.y = -10;
      }
    }

    render(ctx) {
      const { width: w, height: h } = this;

      // 1. Abyssal water gradient
      const waterGrad = ctx.createLinearGradient(0, 0, 0, h);
      waterGrad.addColorStop(0, GameConfig.palette.abyssTop);
      waterGrad.addColorStop(0.55, GameConfig.palette.abyssMid);
      waterGrad.addColorStop(1, GameConfig.palette.abyssBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Subtle underwater caustic light shafts
      ctx.save();
      for (const shaft of this.lightShafts) {
        const sway = Math.sin(this.time * shaft.speed + shaft.phase) * 35;
        const topX = w * shaft.xRatio + sway;
        const bottomX = topX + 90;

        const shaftGrad = ctx.createLinearGradient(topX, 0, bottomX, h * 0.85);
        shaftGrad.addColorStop(0, GameConfig.palette.caustic);
        shaftGrad.addColorStop(1, "rgba(92, 225, 230, 0)");

        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(topX - shaft.width * 0.35, 0);
        ctx.lineTo(topX + shaft.width * 0.35, 0);
        ctx.lineTo(bottomX + shaft.width * 0.85, h * 0.88);
        ctx.lineTo(bottomX - shaft.width * 0.85, h * 0.88);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Sunken galleon hull & timber rib silhouettes
      this.renderGalleonSilhouette(ctx, w, h);

      // 4. Bioluminescent spores
      ctx.save();
      for (const s of this.spores) {
        const alpha = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(this.time * 1.8 + s.pulsePhase));
        ctx.fillStyle = `rgba(92, 225, 230, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Rising bubbles
      ctx.save();
      ctx.strokeStyle = GameConfig.palette.bubble;
      ctx.lineWidth = 1;
      for (const b of this.bubbles) {
        const drawX = b.x + Math.sin(this.time * b.swayFreq + b.phase) * b.swayAmp;
        ctx.beginPath();
        ctx.arc(drawX, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderGalleonSilhouette(ctx, w, h) {
      ctx.save();

      // Distant broken mast & yardarm
      ctx.strokeStyle = GameConfig.palette.galleonRib;
      ctx.lineWidth = Math.max(4, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h);
      ctx.lineTo(w * 0.2, h * 0.18);
      ctx.moveTo(w * 0.11, h * 0.34);
      ctx.lineTo(w * 0.29, h * 0.29);
      ctx.stroke();

      // Sunken hull curve along the bottom
      ctx.fillStyle = GameConfig.palette.galleonHull;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.84);
      ctx.quadraticCurveTo(w * 0.5, h * 0.94, w, h * 0.8);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Subtle brass trim along the hull rim
      ctx.strokeStyle = GameConfig.palette.galleonAccent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.quadraticCurveTo(w * 0.5, h * 0.94, w, h * 0.8);
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Renders the main galleon deck environment around the playable grid:
   * wooden plank floor, hull walls, portholes, mast base, barrels, ropes, and lanterns.
   */
  class GalleonDeck {
    constructor() {
      this.deck = { x: 0, y: 0, width: 0, height: 0, pad: 0 };
      this.time = 0;
    }

    resize(width, height, boardBounds) {
      const padX = Math.max(28, Math.min(72, width * 0.06));
      const padY = Math.max(24, Math.min(56, height * 0.06));

      this.deck = {
        x: Math.max(12, boardBounds.x - padX),
        y: Math.max(12, boardBounds.y - padY),
        width: Math.min(width - 24, boardBounds.width + padX * 2),
        height: Math.min(height - 24, boardBounds.height + padY * 2),
        padX,
        padY,
      };
    }

    update(dt) {
      this.time += dt;
    }

    render(ctx) {
      const { x, y, width, height } = this.deck;
      if (width <= 0 || height <= 0) return;

      ctx.save();

      // 1. Outer hull shadow & wooden deck base
      ctx.fillStyle = GameConfig.palette.woodDark;
      this.roundRect(ctx, x - 10, y - 10, width + 20, height + 20, 18);
      ctx.fill();

      ctx.fillStyle = GameConfig.palette.woodMid;
      this.roundRect(ctx, x, y, width, height, 12);
      ctx.fill();

      // 2. Wooden floor planks (clipped to deck)
      ctx.save();
      this.roundRect(ctx, x, y, width, height, 12);
      ctx.clip();

      const plankH = 26;
      ctx.strokeStyle = GameConfig.palette.woodPlankLine;
      ctx.lineWidth = 1.5;
      for (let py = y + plankH; py < y + height; py += plankH) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + width, py);
        ctx.stroke();

        // Staggered vertical plank joints
        const rowIdx = Math.floor((py - y) / plankH);
        const offset = (rowIdx % 2) * 55;
        for (let px = x + 65 + offset; px < x + width; px += 110) {
          ctx.beginPath();
          ctx.moveTo(px, py - plankH);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Interior bulwark walls & brass trim
      ctx.strokeStyle = GameConfig.palette.woodLight;
      ctx.lineWidth = 8;
      this.roundRect(ctx, x, y, width, height, 12);
      ctx.stroke();

      ctx.strokeStyle = GameConfig.palette.brassSoft;
      ctx.lineWidth = 2;
      this.roundRect(ctx, x - 4, y - 4, width + 8, height + 8, 14);
      ctx.stroke();

      // 4. Portholes along top & bottom walls
      const portholeCount = 4;
      for (let i = 1; i <= portholeCount; i++) {
        const px = x + (width * i) / (portholeCount + 1);
        this.drawPorthole(ctx, px, y - 4, 7);
        this.drawPorthole(ctx, px, y + height + 4, 7);
      }

      // 5. Ship structures: mast base (left) & helm/cabin trim (right)
      this.drawMastBase(ctx, x + 22, y + height * 0.5);
      this.drawHelmWheel(ctx, x + width - 22, y + height * 0.5);

      // 6. Decorative barrels, crates & coiled ropes in corners
      this.drawBarrel(ctx, x + 22, y + 22, 12);
      this.drawBarrel(ctx, x + 46, y + 19, 10);
      this.drawCrate(ctx, x + width - 36, y + 14, 22);
      this.drawCoiledRope(ctx, x + 24, y + height - 22, 11);
      this.drawBarrel(ctx, x + width - 24, y + height - 24, 12);

      // 7. Warm brass corner lanterns
      this.drawLantern(ctx, x + 10, y + 10);
      this.drawLantern(ctx, x + width - 10, y + 10);
      this.drawLantern(ctx, x + 10, y + height - 10);
      this.drawLantern(ctx, x + width - 10, y + height - 10);

      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    drawPorthole(ctx, cx, cy, r) {
      ctx.fillStyle = GameConfig.palette.abyssTop;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    drawBarrel(ctx, cx, cy, r) {
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = GameConfig.palette.iron;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawCrate(ctx, x, y, size) {
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, size, size);

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y + size);
      ctx.stroke();
    }

    drawCoiledRope(ctx, cx, cy, r) {
      ctx.strokeStyle = GameConfig.palette.rope;
      ctx.lineWidth = 2.5;
      for (let rad = r; rad >= 3; rad -= 3.5) {
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawMastBase(ctx, cx, cy) {
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    drawHelmWheel(ctx, cx, cy) {
      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
        ctx.stroke();
      }
    }

    drawLantern(ctx, cx, cy) {
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 2.5);
      ctx.fillStyle = GameConfig.palette.lanternGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = GameConfig.palette.brass;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Placeholder for the 2D strategy puzzle board.
   * Keeps the grid centered and responsive; ready to be replaced or extended with tile/mirror entities.
   */
  class BoardPlaceholder {
    constructor() {
      this.bounds = { x: 0, y: 0, width: 0, height: 0, cellSize: 0 };
    }

    resize(width, height) {
      const maxW = width * GameConfig.board.maxWidthRatio;
      const maxH = height * GameConfig.board.maxHeightRatio;
      const cellSize = Math.floor(
        Math.min(maxW / GameConfig.board.cols, maxH / GameConfig.board.rows)
      );

      const boardW = cellSize * GameConfig.board.cols;
      const boardH = cellSize * GameConfig.board.rows;

      this.bounds = {
        x: Math.floor((width - boardW) * 0.5),
        y: Math.floor((height - boardH) * 0.5),
        width: boardW,
        height: boardH,
        cellSize,
      };
    }

    render(ctx) {
      const { x, y, width, height, cellSize } = this.bounds;
      if (cellSize <= 0) return;

      ctx.save();

      // Translucent deck-plate backing
      ctx.fillStyle = "rgba(4, 14, 26, 0.58)";
      ctx.fillRect(x, y, width, height);

      // Grid lines
      ctx.strokeStyle = GameConfig.palette.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < GameConfig.board.cols; c++) {
        const gx = x + c * cellSize + 0.5;
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + height);
      }
      for (let r = 1; r < GameConfig.board.rows; r++) {
        const gy = y + r * cellSize + 0.5;
        ctx.moveTo(x, gy);
        ctx.lineTo(x + width, gy);
      }
      ctx.stroke();

      // Outer brass frame
      ctx.strokeStyle = GameConfig.palette.gridBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);

      ctx.restore();
    }
  }

  /**
   * Main game engine managing canvas sizing, the requestAnimationFrame loop, and scene modules.
   */
  class GameEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.background = new BackgroundScene();
      this.deck = new GalleonDeck();
      this.board = new BoardPlaceholder();

      this.lastTime = 0;
      this.rafId = null;
      this.moves = 0;

      this.handleResize = this.handleResize.bind(this);
      this.loop = this.loop.bind(this);
    }

    init() {
      this.handleResize();
      window.addEventListener("resize", this.handleResize);

      const resetBtn = document.getElementById("btn-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => this.reset());
      }

      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    handleResize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(rect.width * dpr);
      this.canvas.height = Math.floor(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.background.resize(rect.width, rect.height);
      this.board.resize(rect.width, rect.height);
      this.deck.resize(rect.width, rect.height, this.board.bounds);
    }

    reset() {
      this.moves = 0;
      const movesEl = document.getElementById("stat-moves");
      if (movesEl) movesEl.textContent = "0";
    }

    update(dt) {
      this.background.update(dt);
      this.deck.update(dt);
    }

    render() {
      this.background.render(this.ctx);
      this.deck.render(this.ctx);
      this.board.render(this.ctx);
    }

    loop(timestamp) {
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
      this.lastTime = timestamp;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;

    const engine = new GameEngine(canvas);
    engine.init();
  });
})();
