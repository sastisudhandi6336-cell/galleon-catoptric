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
      sunbeamCore: "#fff4b8",
      sunbeamGlow: "rgba(255, 214, 102, 0.45)",
      mirrorDish: "#9be7ff",
      receiverIdle: "#234a5c",
      receiverActive: "#5ce1e6",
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

    getActiveReceiversCount() {
      return this.receivers.filter((r) => r.active).length;
    }

    areAllReceiversActive() {
      return this.receivers.length > 0 && this.receivers.every((r) => r.active);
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
   * Moving cannon ballast obstacle that shifts smoothly across the deck,
   * stays within the play area, bounces off other game objects, and blocks sunbeams.
   */
  class CannonBallast {
    constructor(col, row, axis = "x", speed = 1.4) {
      this.col = col;
      this.row = row;
      this.axis = axis;
      this.speed = speed;
      this.dir = 1;
    }

    update(dt, maxCols, maxRows, obstacles) {
      const step = this.speed * this.dir * dt;
      let nextCol = this.col + (this.axis === "x" ? step : 0);
      let nextRow = this.row + (this.axis === "y" ? step : 0);

      // Keep inside play area
      if (nextCol < 0) {
        nextCol = 0;
        this.dir = 1;
      } else if (nextCol > maxCols - 1) {
        nextCol = maxCols - 1;
        this.dir = -1;
      }

      if (nextRow < 0) {
        nextRow = 0;
        this.dir = 1;
      } else if (nextRow > maxRows - 1) {
        nextRow = maxRows - 1;
        this.dir = -1;
      }

      // Collision detection with other deck objects
      const hit = obstacles.some(
        (obj) => Math.hypot(obj.col - nextCol, obj.row - nextRow) < 0.85
      );
      if (hit) {
        this.dir *= -1;
      } else {
        this.col = nextCol;
        this.row = nextRow;
      }
    }

    occupiesCell(col, row) {
      return Math.round(this.col) === col && Math.round(this.row) === row;
    }

    render(ctx, cx, cy, cellSize) {
      const w = cellSize * 0.64;
      const h = cellSize * 0.42;

      ctx.save();
      ctx.translate(cx, cy);

      // Wooden carriage
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);

      // Iron cannon barrel
      ctx.fillStyle = GameConfig.palette.iron;
      ctx.fillRect(-w * 0.35, -h * 0.24, w * 0.78, h * 0.48);

      // Brass muzzle ring
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(w * 0.36, -h * 0.28, w * 0.1, h * 0.56);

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

    getActiveReceiversCount() {
      return this.receivers.filter((r) => r.active).length;
    }

    areAllReceiversActive() {
      return this.receivers.length > 0 && this.receivers.every((r) => r.active);
    }

    update(dt) {
      this.time += dt;
      let anyRotating = false;
      for (const ref of this.reflectors) {
        const prev = ref.currentAngle;
        ref.update(dt);
        if (ref.currentAngle !== prev) anyRotating = true;
      }

      const obstacles = [this.source, ...this.reflectors, ...this.receivers];
      let anyCannonMoved = false;
      for (const cannon of this.cannons) {
        const prevCol = Math.round(cannon.col);
        const prevRow = Math.round(cannon.row);
        cannon.update(dt, GameConfig.board.cols, GameConfig.board.rows, obstacles);
        if (Math.round(cannon.col) !== prevCol || Math.round(cannon.row) !== prevRow) {
          anyCannonMoved = true;
        }
      }

      if (anyRotating || anyCannonMoved) {
        this.traceBeam();
      }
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
   * Base class for grid-positioned interactive deck objects.
   */
  class DeckObject {
    constructor(col, row) {
      this.col = col;
      this.row = row;
    }
  }

  /**
   * Emits the primary sunbeam from a fixed deck position and direction.
   * Directions: 0 = Right, 1 = Down, 2 = Left, 3 = Up
   */
  class SunbeamSource extends DeckObject {
    constructor(col, row, dir = 0) {
      super(col, row);
      this.dir = dir;
    }

    render(ctx, cx, cy, cellSize, time) {
      const r = cellSize * 0.34;
      const angle = (this.dir * Math.PI) / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Outer brass housing
      ctx.fillStyle = GameConfig.palette.woodDark;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Directional aperture nozzle
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(r * 0.45, -r * 0.32, r * 0.55, r * 0.64);

      // Glowing solar core
      const pulse = 0.85 + 0.15 * Math.sin(time * 4);
      ctx.fillStyle = GameConfig.palette.sunbeamCore;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Moving cannon ballast obstacle that shifts smoothly across the deck,
   * stays within the play area, bounces off other game objects, and blocks sunbeams.
   */
  class CannonBallast {
    constructor(col, row, axis = "x", speed = 1.4) {
      this.col = col;
      this.row = row;
      this.axis = axis;
      this.speed = speed;
      this.dir = 1;
    }

    update(dt, maxCols, maxRows, obstacles) {
      const step = this.speed * this.dir * dt;
      let nextCol = this.col + (this.axis === "x" ? step : 0);
      let nextRow = this.row + (this.axis === "y" ? step : 0);

      // Keep inside play area
      if (nextCol < 0) {
        nextCol = 0;
        this.dir = 1;
      } else if (nextCol > maxCols - 1) {
        nextCol = maxCols - 1;
        this.dir = -1;
      }

      if (nextRow < 0) {
        nextRow = 0;
        this.dir = 1;
      } else if (nextRow > maxRows - 1) {
        nextRow = maxRows - 1;
        this.dir = -1;
      }

      // Collision detection with other deck objects
      const hit = obstacles.some(
        (obj) => Math.hypot(obj.col - nextCol, obj.row - nextRow) < 0.85
      );
      if (hit) {
        this.dir *= -1;
      } else {
        this.col = nextCol;
        this.row = nextRow;
      }
    }

    occupiesCell(col, row) {
      return Math.round(this.col) === col && Math.round(this.row) === row;
    }

    render(ctx, cx, cy, cellSize) {
      const w = cellSize * 0.64;
      const h = cellSize * 0.42;

      ctx.save();
      ctx.translate(cx, cy);

      // Wooden carriage
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);

      // Iron cannon barrel
      ctx.fillStyle = GameConfig.palette.iron;
      ctx.fillRect(-w * 0.35, -h * 0.24, w * 0.78, h * 0.48);

      // Brass muzzle ring
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(w * 0.36, -h * 0.28, w * 0.1, h * 0.56);

      ctx.restore();
    }
  }

  /**
   * Interactive parabolic reflector that redirects incoming sunbeams.
   * Supports smooth angle interpolation, rotation limits, and selection state.
   */
  class ParabolicReflector extends DeckObject {
    constructor(col, row, orientation = 0, minStep = -2, maxStep = 5) {
      super(col, row);
      this.minStep = minStep;
      this.maxStep = maxStep;
      this.step = Math.max(minStep, Math.min(maxStep, orientation));
      this.orientation = ((this.step % 4) + 4) % 4;
      this.targetAngle = this.stepToAngle(this.step);
      this.currentAngle = this.targetAngle;
      this.selected = false;
      this.submerged = false;
    }

    stepToAngle(step) {
      // -45deg for even steps ('/'), +45deg for odd steps ('\') with 90deg per step
      return -Math.PI / 4 + step * (Math.PI / 2);
    }

    rotate(delta = 1) {
      if (this.submerged) return false;
      const nextStep = Math.max(this.minStep, Math.min(this.maxStep, this.step + delta));
      if (nextStep === this.step) return false;

      this.step = nextStep;
      this.orientation = ((this.step % 4) + 4) % 4;
      this.targetAngle = this.stepToAngle(this.step);
      return true;
    }

    getActiveReceiversCount() {
      return this.receivers.filter((r) => r.active).length;
    }

    areAllReceiversActive() {
      return this.receivers.length > 0 && this.receivers.every((r) => r.active);
    }

    update(dt) {
      const diff = this.targetAngle - this.currentAngle;
      if (Math.abs(diff) < 0.002) {
        this.currentAngle = this.targetAngle;
        return;
      }
      const speed = 12; // Smooth controlled angular interpolation
      this.currentAngle += diff * Math.min(1, speed * dt);
    }

    /**
     * Reflects an incoming unit direction vector (vx, vy) using the reflector's
     * current angle: r = d - 2 * (d . n) * n
     */
    reflectVector(vx, vy) {
      // Mirror surface tangent is along currentAngle; normal is perpendicular
      const nx = -Math.sin(this.currentAngle);
      const ny = Math.cos(this.currentAngle);
      const dot = vx * nx + vy * ny;
      const rx = vx - 2 * dot * nx;
      const ry = vy - 2 * dot * ny;
      const len = Math.hypot(rx, ry) || 1;
      return { vx: rx / len, vy: ry / len };
    }

    /**
     * Reflects an incoming cardinal direction (0:R, 1:D, 2:L, 3:U)
     * based on the reflector's angle.
     */
    reflect(inDir) {
      const dirs = [
        { vx: 1, vy: 0 },
        { vx: 0, vy: 1 },
        { vx: -1, vy: 0 },
        { vx: 0, vy: -1 },
      ];
      const { vx, vy } = dirs[inDir];
      const reflected = this.reflectVector(vx, vy);
      if (Math.abs(reflected.vx) >= Math.abs(reflected.vy)) {
        return reflected.vx >= 0 ? 0 : 2;
      }
      return reflected.vy >= 0 ? 1 : 3;
    }

    render(ctx, cx, cy, cellSize) {
      const r = cellSize * 0.36;

      ctx.save();
      ctx.translate(cx, cy);
      if (this.submerged) {
        ctx.globalAlpha = 0.45;
      }

      // Selection ring for keyboard/mouse focus
      if (this.selected) {
        ctx.strokeStyle = GameConfig.palette.receiverActive;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Mounting pedestal
      ctx.fillStyle = GameConfig.palette.woodDark;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = GameConfig.palette.brassSoft;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.rotate(this.currentAngle);

      // Parabolic dish backing
      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.9, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      // Reflective silver-cyan inner curve
      ctx.strokeStyle = GameConfig.palette.mirrorDish;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.84, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Moving cannon ballast obstacle that shifts smoothly across the deck,
   * stays within the play area, bounces off other game objects, and blocks sunbeams.
   */
  class CannonBallast {
    constructor(col, row, axis = "x", speed = 1.4) {
      this.col = col;
      this.row = row;
      this.axis = axis;
      this.speed = speed;
      this.dir = 1;
    }

    update(dt, maxCols, maxRows, obstacles) {
      const step = this.speed * this.dir * dt;
      let nextCol = this.col + (this.axis === "x" ? step : 0);
      let nextRow = this.row + (this.axis === "y" ? step : 0);

      // Keep inside play area
      if (nextCol < 0) {
        nextCol = 0;
        this.dir = 1;
      } else if (nextCol > maxCols - 1) {
        nextCol = maxCols - 1;
        this.dir = -1;
      }

      if (nextRow < 0) {
        nextRow = 0;
        this.dir = 1;
      } else if (nextRow > maxRows - 1) {
        nextRow = maxRows - 1;
        this.dir = -1;
      }

      // Collision detection with other deck objects
      const hit = obstacles.some(
        (obj) => Math.hypot(obj.col - nextCol, obj.row - nextRow) < 0.85
      );
      if (hit) {
        this.dir *= -1;
      } else {
        this.col = nextCol;
        this.row = nextRow;
      }
    }

    occupiesCell(col, row) {
      return Math.round(this.col) === col && Math.round(this.row) === row;
    }

    render(ctx, cx, cy, cellSize) {
      const w = cellSize * 0.64;
      const h = cellSize * 0.42;

      ctx.save();
      ctx.translate(cx, cy);

      // Wooden carriage
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);

      // Iron cannon barrel
      ctx.fillStyle = GameConfig.palette.iron;
      ctx.fillRect(-w * 0.35, -h * 0.24, w * 0.78, h * 0.48);

      // Brass muzzle ring
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(w * 0.36, -h * 0.28, w * 0.1, h * 0.56);

      ctx.restore();
    }
  }

  /**
   * Solar receiver crystal that powers up when struck by the sunbeam.
   */
  class SolarReceiver extends DeckObject {
    constructor(col, row) {
      super(col, row);
      this.active = false;
    }

    render(ctx, cx, cy, cellSize, time) {
      const r = cellSize * 0.32;

      ctx.save();
      ctx.translate(cx, cy);

      if (this.active) {
        const glow = 0.85 + 0.15 * Math.sin(time * 5);
        ctx.shadowColor = "rgba(92, 225, 230, 0.85)";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(92, 225, 230, 0.3)";
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45 * glow, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer brass ring
      ctx.strokeStyle = GameConfig.palette.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Receiver crystal core
      ctx.fillStyle = this.active
        ? GameConfig.palette.receiverActive
        : GameConfig.palette.receiverIdle;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(r * 0.62, 0);
      ctx.lineTo(0, r * 0.72);
      ctx.lineTo(-r * 0.62, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Moving cannon ballast obstacle that shifts smoothly across the deck,
   * stays within the play area, bounces off other game objects, and blocks sunbeams.
   */
  class CannonBallast {
    constructor(col, row, axis = "x", speed = 1.4) {
      this.col = col;
      this.row = row;
      this.axis = axis;
      this.speed = speed;
      this.dir = 1;
    }

    update(dt, maxCols, maxRows, obstacles) {
      const step = this.speed * this.dir * dt;
      let nextCol = this.col + (this.axis === "x" ? step : 0);
      let nextRow = this.row + (this.axis === "y" ? step : 0);

      // Keep inside play area
      if (nextCol < 0) {
        nextCol = 0;
        this.dir = 1;
      } else if (nextCol > maxCols - 1) {
        nextCol = maxCols - 1;
        this.dir = -1;
      }

      if (nextRow < 0) {
        nextRow = 0;
        this.dir = 1;
      } else if (nextRow > maxRows - 1) {
        nextRow = maxRows - 1;
        this.dir = -1;
      }

      // Collision detection with other deck objects
      const hit = obstacles.some(
        (obj) => Math.hypot(obj.col - nextCol, obj.row - nextRow) < 0.85
      );
      if (hit) {
        this.dir *= -1;
      } else {
        this.col = nextCol;
        this.row = nextRow;
      }
    }

    occupiesCell(col, row) {
      return Math.round(this.col) === col && Math.round(this.row) === row;
    }

    render(ctx, cx, cy, cellSize) {
      const w = cellSize * 0.64;
      const h = cellSize * 0.42;

      ctx.save();
      ctx.translate(cx, cy);

      // Wooden carriage
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);

      // Iron cannon barrel
      ctx.fillStyle = GameConfig.palette.iron;
      ctx.fillRect(-w * 0.35, -h * 0.24, w * 0.78, h * 0.48);

      // Brass muzzle ring
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(w * 0.36, -h * 0.28, w * 0.1, h * 0.56);

      ctx.restore();
    }
  }

  const LEVELS = [
    {
      name: "Shallow Wake",
      hint: "Click a reflector (or press A / D) to aim the sunbeam into the crystal receiver.",
      source: { col: 0, row: 2, dir: 0 },
      reflectors: [
        { col: 3, row: 2, orientation: 1 },
        { col: 3, row: 4, orientation: 0 },
      ],
      receivers: [{ col: 7, row: 4 }],
    },
    {
      name: "Starboard Turn",
      source: { col: 0, row: 1, dir: 0 },
      reflectors: [
        { col: 2, row: 1, orientation: 0 },
        { col: 2, row: 4, orientation: 1 },
        { col: 6, row: 4, orientation: 1 },
      ],
      receivers: [{ col: 6, row: 0 }],
    },
    {
      name: "Crosswind Deck",
      source: { col: 0, row: 4, dir: 0 },
      reflectors: [
        { col: 2, row: 4, orientation: 1 },
        { col: 2, row: 1, orientation: 0 },
        { col: 5, row: 1, orientation: 0 },
        { col: 5, row: 3, orientation: 1 },
      ],
      receivers: [{ col: 7, row: 3 }],
      cannons: [{ col: 4, row: 2, axis: "y", speed: 1.2 }],
    },
    {
      name: "Rigging Maze",
      source: { col: 0, row: 0, dir: 0 },
      reflectors: [
        { col: 4, row: 0, orientation: 0 },
        { col: 4, row: 5, orientation: 1 },
        { col: 1, row: 5, orientation: 1 },
        { col: 1, row: 2, orientation: 0 },
      ],
      receivers: [{ col: 7, row: 2 }],
    },
    {
      name: "Serpent's Course",
      source: { col: 0, row: 5, dir: 0 },
      reflectors: [
        { col: 2, row: 5, orientation: 1 },
        { col: 2, row: 2, orientation: 0 },
        { col: 4, row: 2, orientation: 0 },
        { col: 4, row: 4, orientation: 1 },
        { col: 6, row: 4, orientation: 1 },
      ],
      receivers: [{ col: 6, row: 0 }],
    },
    {
      name: "Abyssal Catoptric",
      source: { col: 0, row: 3, dir: 0 },
      reflectors: [
        { col: 1, row: 3, orientation: 1 },
        { col: 1, row: 0, orientation: 0 },
        { col: 5, row: 0, orientation: 0 },
        { col: 5, row: 5, orientation: 1 },
        { col: 3, row: 5, orientation: 1 },
        { col: 3, row: 2, orientation: 0 },
      ],
      receivers: [{ col: 7, row: 2 }],
    },
  ];

  /**
   * Manages level progression, unlocking, and completion state.
   */
  class LevelManager {
    constructor(totalLevels) {
      this.totalLevels = totalLevels;
      this.currentLevel = 0;
      this.unlockedLevel = 0;
      this.completedLevels = new Set();
    }

    canPlay(index) {
      return index >= 0 && index <= this.unlockedLevel && index < this.totalLevels;
    }

    completeCurrent() {
      this.completedLevels.add(this.currentLevel);
      if (this.currentLevel + 1 < this.totalLevels && this.unlockedLevel < this.currentLevel + 1) {
        this.unlockedLevel = this.currentLevel + 1;
      }
    }

    hasNext() {
      return this.currentLevel + 1 < this.totalLevels;
    }
  }

  /**
   * Manages the 2D strategy puzzle grid, interactive objects, and sunbeam ray-tracing.
   */
  class PuzzleBoard {
    constructor(onStateChange = null) {
      this.bounds = { x: 0, y: 0, width: 0, height: 0, cellSize: 0 };
      this.time = 0;
      this.beamSegments = [];
      this.source = null;
      this.reflectors = [];
      this.receivers = [];
      this.cannons = [];
      this.selectedIndex = 0;
      this.levelIndex = 0;
      this.onStateChange = onStateChange;
      this.loadLevel(0);
    }

    loadLevel(index = 0) {
      this.levelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
      const lvl = LEVELS[this.levelIndex];

      this.source = new SunbeamSource(lvl.source.col, lvl.source.row, lvl.source.dir);
      this.reflectors = lvl.reflectors.map(
        (r) => new ParabolicReflector(r.col, r.row, r.orientation)
      );
      this.receivers = lvl.receivers.map((r) => new SolarReceiver(r.col, r.row));
      this.cannons = (lvl.cannons || []).map(
        (c) => new CannonBallast(c.col, c.row, c.axis, c.speed)
      );

      this.selectReflector(0);
      this.traceBeam();
    }

    initLevel() {
      this.loadLevel(this.levelIndex);
    }

    selectReflector(index) {
      if (this.reflectors.length === 0) return;
      this.selectedIndex = ((index % this.reflectors.length) + this.reflectors.length) % this.reflectors.length;
      this.reflectors.forEach((r, i) => {
        r.selected = i === this.selectedIndex;
      });
    }

    rotateSelected(delta = 1) {
      const reflector = this.reflectors[this.selectedIndex];
      if (!reflector) return false;
      if (reflector.rotate(delta)) {
        this.traceBeam();
        return true;
      }
      return false;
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

    cellCenter(col, row) {
      const { x, y, cellSize } = this.bounds;
      return {
        cx: x + (col + 0.5) * cellSize,
        cy: y + (row + 0.5) * cellSize,
      };
    }

    handleClick(px, py) {
      const { x, y, width, height, cellSize } = this.bounds;
      if (px < x || px >= x + width || py < y || py >= y + height) return false;

      const col = Math.floor((px - x) / cellSize);
      const row = Math.floor((py - y) / cellSize);

      const idx = this.reflectors.findIndex((r) => r.col === col && r.row === row);
      if (idx !== -1) {
        this.selectReflector(idx);
        if (this.reflectors[idx].rotate(1)) {
          this.traceBeam();
          return true;
        }
      }
      return false;
    }

    traceBeam() {
      this.beamSegments = [];
      for (const rec of this.receivers) rec.active = false;

      const dirs = [
        { dc: 1, dr: 0 },  // 0: Right
        { dc: 0, dr: 1 },  // 1: Down
        { dc: -1, dr: 0 }, // 2: Left
        { dc: 0, dr: -1 }, // 3: Up
      ];

      let col = this.source.col;
      let row = this.source.row;
      let dir = this.source.dir;
      const maxSteps = GameConfig.board.cols * GameConfig.board.rows;

      for (let step = 0; step < maxSteps; step++) {
        const nextCol = col + dirs[dir].dc;
        const nextRow = row + dirs[dir].dr;

        if (
          nextCol < 0 ||
          nextCol >= GameConfig.board.cols ||
          nextRow < 0 ||
          nextRow >= GameConfig.board.rows
        ) {
          this.beamSegments.push({ from: { col, row }, to: { col: nextCol, row: nextRow } });
          break;
        }

        this.beamSegments.push({ from: { col, row }, to: { col: nextCol, row: nextRow } });
        col = nextCol;
        row = nextRow;

        const receiver = this.receivers.find((r) => r.col === col && r.row === row);
        if (receiver) {
          receiver.active = true;
          break;
        }

        const cannonHit = this.cannons.some((c) => c.occupiesCell(col, row));
        if (cannonHit) {
          break;
        }

        const reflector = this.reflectors.find((r) => r.col === col && r.row === row);
        if (reflector) {
          dir = reflector.reflect(dir);
        }
      }

      if (this.onStateChange) {
        this.onStateChange({
          activated: this.getActiveReceiversCount(),
          total: this.receivers.length,
          allActive: this.areAllReceiversActive(),
        });
      }
    }

    getActiveReceiversCount() {
      return this.receivers.filter((r) => r.active).length;
    }

    areAllReceiversActive() {
      return this.receivers.length > 0 && this.receivers.every((r) => r.active);
    }

    update(dt) {
      this.time += dt;
      let anyRotating = false;
      for (const ref of this.reflectors) {
        const prev = ref.currentAngle;
        ref.update(dt);
        if (ref.currentAngle !== prev) anyRotating = true;
      }

      const obstacles = [this.source, ...this.reflectors, ...this.receivers];
      let anyCannonMoved = false;
      for (const cannon of this.cannons) {
        const prevCol = Math.round(cannon.col);
        const prevRow = Math.round(cannon.row);
        cannon.update(dt, GameConfig.board.cols, GameConfig.board.rows, obstacles);
        if (Math.round(cannon.col) !== prevCol || Math.round(cannon.row) !== prevRow) {
          anyCannonMoved = true;
        }
      }

      if (anyRotating || anyCannonMoved) {
        this.traceBeam();
      }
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

      // Visible sunbeam path
      this.renderBeam(ctx);

      // Render interactive objects
      const srcPos = this.cellCenter(this.source.col, this.source.row);
      this.source.render(ctx, srcPos.cx, srcPos.cy, cellSize, this.time);

      for (const ref of this.reflectors) {
        const pos = this.cellCenter(ref.col, ref.row);
        ref.render(ctx, pos.cx, pos.cy, cellSize);
      }

      for (const rec of this.receivers) {
        const pos = this.cellCenter(rec.col, rec.row);
        rec.render(ctx, pos.cx, pos.cy, cellSize, this.time);
      }

      for (const cannon of this.cannons) {
        const pos = this.cellCenter(cannon.col, cannon.row);
        cannon.render(ctx, pos.cx, pos.cy, cellSize);
      }

      ctx.restore();
    }

    renderBeam(ctx) {
      if (this.beamSegments.length === 0) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const tracePath = () => {
        ctx.beginPath();
        for (const seg of this.beamSegments) {
          const a = this.cellCenter(seg.from.col, seg.from.row);
          const b = this.cellCenter(seg.to.col, seg.to.row);
          ctx.moveTo(a.cx, a.cy);
          ctx.lineTo(b.cx, b.cy);
        }
      };

      // Wide outer bloom
      ctx.shadowColor = "rgba(255, 214, 102, 0.75)";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = "rgba(255, 214, 102, 0.22)";
      ctx.lineWidth = 12;
      tracePath();
      ctx.stroke();

      // Medium golden aura
      ctx.shadowBlur = 8;
      ctx.strokeStyle = GameConfig.palette.sunbeamGlow;
      ctx.lineWidth = 6;
      tracePath();
      ctx.stroke();

      // Crisp bright core
      ctx.shadowBlur = 0;
      ctx.strokeStyle = GameConfig.palette.sunbeamCore;
      ctx.lineWidth = 2.2;
      tracePath();
      ctx.stroke();

      // Glowing reflection nodes at each bounce point
      for (let i = 0; i < this.beamSegments.length - 1; i++) {
        const hit = this.beamSegments[i].to;
        const { cx, cy } = this.cellCenter(hit.col, hit.row);
        const pulse = 0.85 + 0.15 * Math.sin(this.time * 6 + i);
        ctx.fillStyle = "rgba(255, 244, 184, 0.75)";
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * Moving cannon ballast obstacle that shifts smoothly across the deck,
   * stays within the play area, bounces off other game objects, and blocks sunbeams.
   */
  class CannonBallast {
    constructor(col, row, axis = "x", speed = 1.4) {
      this.col = col;
      this.row = row;
      this.axis = axis;
      this.speed = speed;
      this.dir = 1;
    }

    update(dt, maxCols, maxRows, obstacles) {
      const step = this.speed * this.dir * dt;
      let nextCol = this.col + (this.axis === "x" ? step : 0);
      let nextRow = this.row + (this.axis === "y" ? step : 0);

      // Keep inside play area
      if (nextCol < 0) {
        nextCol = 0;
        this.dir = 1;
      } else if (nextCol > maxCols - 1) {
        nextCol = maxCols - 1;
        this.dir = -1;
      }

      if (nextRow < 0) {
        nextRow = 0;
        this.dir = 1;
      } else if (nextRow > maxRows - 1) {
        nextRow = maxRows - 1;
        this.dir = -1;
      }

      // Collision detection with other deck objects
      const hit = obstacles.some(
        (obj) => Math.hypot(obj.col - nextCol, obj.row - nextRow) < 0.85
      );
      if (hit) {
        this.dir *= -1;
      } else {
        this.col = nextCol;
        this.row = nextRow;
      }
    }

    occupiesCell(col, row) {
      return Math.round(this.col) === col && Math.round(this.row) === row;
    }

    render(ctx, cx, cy, cellSize) {
      const w = cellSize * 0.64;
      const h = cellSize * 0.42;

      ctx.save();
      ctx.translate(cx, cy);

      // Wooden carriage
      ctx.fillStyle = GameConfig.palette.woodLight;
      ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);
      ctx.strokeStyle = GameConfig.palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.9);

      // Iron cannon barrel
      ctx.fillStyle = GameConfig.palette.iron;
      ctx.fillRect(-w * 0.35, -h * 0.24, w * 0.78, h * 0.48);

      // Brass muzzle ring
      ctx.fillStyle = GameConfig.palette.brass;
      ctx.fillRect(w * 0.36, -h * 0.28, w * 0.1, h * 0.56);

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
      this.levelManager = new LevelManager(LEVELS.length);
      this.activatedReceivers = 0;
      this.totalReceivers = 0;
      this.levelComplete = false;
      this.waterRatio = 0;
      this.waterRiseRate = 0.012;
      this.board = new PuzzleBoard((state) => this.handleBoardState(state));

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

      const nextBtn = document.getElementById("btn-next-level");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (this.levelManager.hasNext()) {
            this.selectLevel(this.levelManager.currentLevel + 1);
          }
        });
      }

      const levelsBtn = document.getElementById("btn-levels");
      const closeLevelsBtn = document.getElementById("btn-close-levels");
      if (levelsBtn) {
        levelsBtn.addEventListener("click", () => this.toggleLevelSelect(true));
      }
      if (closeLevelsBtn) {
        closeLevelsBtn.addEventListener("click", () => this.toggleLevelSelect(false));
      }

      this.renderLevelPills();
      this.renderLevelSelectGrid();

      this.canvas.addEventListener("pointerdown", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        if (this.board.handleClick(px, py)) {
          this.incrementMoves();
        }
      });

      this.canvas.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const delta = e.deltaY > 0 ? 1 : -1;
          if (this.board.rotateSelected(delta)) {
            this.incrementMoves();
          }
        },
        { passive: false }
      );

      window.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "e" || e.key === "E") {
          if (this.board.rotateSelected(1)) this.incrementMoves();
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "q" || e.key === "Q") {
          if (this.board.rotateSelected(-1)) this.incrementMoves();
        } else if (e.key === "Tab") {
          e.preventDefault();
          this.board.selectReflector(this.board.selectedIndex + 1);
        }
      });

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

    handleBoardState(state) {
      this.activatedReceivers = state.activated;
      this.totalReceivers = state.total;
      this.levelComplete = state.allActive;

      const recEl = document.getElementById("stat-receivers");
      if (recEl) {
        recEl.textContent = `${state.activated} / ${state.total}`;
      }

      const banner = document.getElementById("level-banner");
      const bannerText = document.getElementById("banner-text");
      const nextBtn = document.getElementById("btn-next-level");

      if (state.allActive) {
        this.levelManager.completeCurrent();
        this.renderLevelPills();
        if (banner && bannerText && nextBtn) {
          const hasNext = this.levelManager.hasNext();
          bannerText.textContent = hasNext
            ? `Level ${this.levelManager.currentLevel + 1} Complete!`
            : "All Levels Complete!";
          nextBtn.style.display = hasNext ? "inline-block" : "none";
          banner.classList.remove("hidden");
        }
      } else if (banner) {
        banner.classList.add("hidden");
      }
    }

    selectLevel(index) {
      if (!this.levelManager.canPlay(index)) return;
      this.levelManager.currentLevel = index;
      this.moves = 0;
      this.waterRatio = 0;
      const movesEl = document.getElementById("stat-moves");
      if (movesEl) movesEl.textContent = "0";
      const levelEl = document.getElementById("stat-level");
      if (levelEl) levelEl.textContent = String(index + 1).padStart(2, "0");

      this.board.loadLevel(index);
      const hintEl = document.getElementById("hint-bar");
      if (hintEl) {
        hintEl.textContent =
          LEVELS[index].hint ||
          "Align the parabolic reflectors to power all solar receivers.";
      }
      this.renderLevelPills();
      this.renderLevelSelectGrid();
      this.toggleLevelSelect(false);
    }

    toggleLevelSelect(show) {
      const screen = document.getElementById("level-select-screen");
      if (!screen) return;
      if (show) {
        this.renderLevelSelectGrid();
        screen.classList.remove("hidden");
      } else {
        screen.classList.add("hidden");
      }
    }

    renderLevelSelectGrid() {
      const grid = document.getElementById("level-grid");
      if (!grid) return;

      grid.innerHTML = "";
      for (let i = 0; i < this.levelManager.totalLevels; i++) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";

        const unlocked = this.levelManager.canPlay(i);
        const completed = this.levelManager.completedLevels.has(i);
        const active = i === this.levelManager.currentLevel;

        if (unlocked) card.classList.add("unlocked");
        if (completed) card.classList.add("completed");
        if (active) card.classList.add("active");
        card.disabled = !unlocked;

        const num = String(i + 1).padStart(2, "0");
        const status = completed ? "Completed ✓" : unlocked ? "Unlocked" : "Locked 🔒";
        card.innerHTML = `
          <span class="level-card-num">${num}</span>
          <span class="level-card-name">${LEVELS[i].name}</span>
          <span class="level-card-status">${status}</span>
        `;

        card.addEventListener("click", () => this.selectLevel(i));
        grid.appendChild(card);
      }
    }

    renderLevelPills() {
      const container = document.getElementById("level-pills");
      if (!container) return;

      container.innerHTML = "";
      for (let i = 0; i < this.levelManager.totalLevels; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-pill";
        const unlocked = this.levelManager.canPlay(i);
        const completed = this.levelManager.completedLevels.has(i);
        const active = i === this.levelManager.currentLevel;

        if (unlocked) btn.classList.add("unlocked");
        if (completed) btn.classList.add("completed");
        if (active) btn.classList.add("active");
        btn.disabled = !unlocked;
        btn.textContent = completed ? `✓` : `${i + 1}`;
        btn.title = unlocked ? `Play Level ${i + 1}` : `Locked`;
        btn.addEventListener("click", () => this.selectLevel(i));
        container.appendChild(btn);
      }
    }

    incrementMoves() {
      this.moves += 1;
      const movesEl = document.getElementById("stat-moves");
      if (movesEl) movesEl.textContent = String(this.moves);
    }

    reset() {
      this.moves = 0;
      this.waterRatio = 0;
      const movesEl = document.getElementById("stat-moves");
      if (movesEl) movesEl.textContent = "0";
      this.board.initLevel();
    }

    update(dt) {
      this.background.update(dt);
      this.deck.update(dt);
      this.board.update(dt);

      if (!this.levelComplete && this.waterRatio < 1) {
        this.waterRatio = Math.min(1, this.waterRatio + this.waterRiseRate * dt);
      }

      const { y, height } = this.deck.deck;
      const waterTopY = y + height * (1 - this.waterRatio);
      for (const ref of this.board.reflectors) {
        const { cy } = this.board.cellCenter(ref.col, ref.row);
        ref.submerged = this.waterRatio > 0 && cy >= waterTopY;
      }
    }

    render() {
      this.background.render(this.ctx);
      this.deck.render(this.ctx);
      this.board.render(this.ctx);
      this.renderRisingWater(this.ctx);
    }

    renderRisingWater(ctx) {
      if (this.waterRatio <= 0) return;
      const { x, y, width, height } = this.deck.deck;
      if (width <= 0 || height <= 0) return;

      const waterTopY = y + height * (1 - this.waterRatio);

      ctx.save();
      this.deck.roundRect(ctx, x, y, width, height, 12);
      ctx.clip();

      ctx.fillStyle = "rgba(14, 74, 102, 0.42)";
      ctx.beginPath();
      ctx.moveTo(x, y + height);
      ctx.lineTo(x, waterTopY);
      for (let wx = x; wx <= x + width; wx += 18) {
        const wave = Math.sin(wx * 0.04 + this.deck.time * 2.5) * 3;
        ctx.lineTo(wx, waterTopY + wave);
      }
      ctx.lineTo(x + width, y + height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(92, 225, 230, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let wx = x; wx <= x + width; wx += 18) {
        const wave = Math.sin(wx * 0.04 + this.deck.time * 2.5) * 3;
        if (wx === x) ctx.moveTo(wx, waterTopY + wave);
        else ctx.lineTo(wx, waterTopY + wave);
      }
      ctx.stroke();

      ctx.restore();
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
