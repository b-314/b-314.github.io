/**
 * BUTTERFLY LAYOUT CONFIGURATION
 * Easily adjust every butterfly's exact placement, size, angle, and color:
 * - x, y:  Percentage of screen width/height (0.0 to 1.0)
 * - scale: Size multiplier (Large: ~2.0–2.3, Medium: ~1.3–1.6)
 * - angle: Rotation in degrees (0 = facing up, 90 = right, 180 = down, -90 = left)
 *          All angles below face inward toward the center text within a 180° arc.
 * - color: CSS color variable from style.css
 */
const BUTTERFLY_LAYOUT = [
  // --- 3 LARGE ANCHOR BUTTERFLIES ---
  { x: 0.21, y: 0.30, scale: 3.25, angle: 132,  color: 'var(--color-purple)' },
  { x: 0.77, y: 0.34, scale: 2.15, angle: -128, color: 'var(--color-orange)' },
  { x: 0.27, y: 0.72, scale: 3.50, angle: 44,   color: 'var(--color-blue)'   },
  { x: 0.12, y: 0.57, scale: 3.00, angle: 100, color: 'var(--color-orange)' },

  // --- 9 MEDIUM COMPANION BUTTERFLIES CLUSTERED AROUND ---
  { x: 0.39, y: 0.20, scale: 1.50, angle: 162,  color: 'var(--color-yellow)' },
  { x: 0.52, y: 0.17, scale: 1.38, angle: 180,  color: 'var(--color-blue)'   },
  { x: 0.65, y: 0.21, scale: 1.55, angle: -158, color: 'var(--color-purple)' },
  { x: 0.33, y: 0.51, scale: 2.00, angle: 75,   color: 'var(--color-yellow)' },
  { x: 0.83, y: 0.55, scale: 1.52, angle: -84,  color: 'var(--color-purple)' },
  { x: 0.73, y: 0.73, scale: 1.60, angle: -42,  color: 'var(--color-yellow)' },
  { x: 0.59, y: 0.82, scale: 1.42, angle: -18,  color: 'var(--color-blue)'   },
  { x: 0.43, y: 0.83, scale: 1.46, angle: 16,   color: 'var(--color-orange)' },
  { x: 0.14, y: 0.19, scale: 1.32, angle: 138,  color: 'var(--color-orange)' }
];

// Gentle, varied resting flutter speeds (in seconds)
const FLAP_SPEEDS = [0.78, 0.94, 0.85, 1.05, 0.88, 0.98, 0.82, 1.08, 0.91, 1.02, 0.76, 0.95];

class Butterfly {
  constructor(containerBox, heroBox, config, index) {
    this.containerBox = containerBox;
    this.heroBox = heroBox;
    this.config = config;
    this.index = index;

    this.scale = config.scale;
    this.flapSpeed = `${FLAP_SPEEDS[index % FLAP_SPEEDS.length]}s`;

    // State: 'perched' | 'flying' | 'returning'
    this.state = 'perched';
    this.flightTimer = 0;
    this.vx = 0;
    this.vy = 0;
    this.wanderAngle = (index * 1.1) % (Math.PI * 2);

    this.domElement = this.createDOM();
    this.containerBox.appendChild(this.domElement);

    this.computeHomeTransform(true);
    this.bindEvents();
  }

  createDOM() {
    const container = document.createElement('div');
    container.className = 'butterfly-container';
    container.style.setProperty('--wing-color', this.config.color);
    container.style.setProperty('--flap-speed', this.flapSpeed);

    const butterfly = document.createElement('div');
    butterfly.className = 'butterfly';

    // Left Wing Group
    const wingLeft = document.createElement('div');
    wingLeft.className = 'wing-group wing-left';
    const fwLeft = document.createElement('div');
    fwLeft.className = 'wing-piece forewing';
    const hwLeft = document.createElement('div');
    hwLeft.className = 'wing-piece hindwing';
    wingLeft.appendChild(fwLeft);
    wingLeft.appendChild(hwLeft);

    // Right Wing Group
    const wingRight = document.createElement('div');
    wingRight.className = 'wing-group wing-right';
    const fwRight = document.createElement('div');
    fwRight.className = 'wing-piece forewing';
    const hwRight = document.createElement('div');
    hwRight.className = 'wing-piece hindwing';
    wingRight.appendChild(fwRight);
    wingRight.appendChild(hwRight);

    // Body added after wings
    const bodyCenter = document.createElement('div');
    bodyCenter.className = 'body-center';

    butterfly.appendChild(wingLeft);
    butterfly.appendChild(wingRight);
    butterfly.appendChild(bodyCenter);
    container.appendChild(butterfly);

    return container;
  }

  computeHomeTransform(snapToHome = false) {
    const boxRect = this.containerBox.getBoundingClientRect();
    const heroRect = this.heroBox.getBoundingClientRect();

    const width = boxRect.width || window.innerWidth;
    const height = boxRect.height || window.innerHeight;

    // Scale down slightly on narrow screens so large butterflies don't crowd
    const responsiveFactor = width < 700 ? 0.65 : width < 1050 ? 0.85 : 1;
    this.effectiveScale = this.scale * responsiveFactor;

    // Hero exclusion zone relative to containerBox
    const pad = 34 * this.effectiveScale;
    const hLeft = (heroRect.left - boxRect.left) - pad;
    const hRight = (heroRect.right - boxRect.left) + pad;
    const hTop = (heroRect.top - boxRect.top) - pad;
    const hBottom = (heroRect.bottom - boxRect.top) + pad;
    const heroCenterX = (hLeft + hRight) / 2;
    const heroCenterY = (hTop + hBottom) / 2;

    let hx = this.config.x * width;
    let hy = this.config.y * height;

    // Automatically push outside hero box if screen shrinks into a butterfly's slot
    if (hx > hLeft && hx < hRight && hy > hTop && hy < hBottom) {
      const dx = hx - heroCenterX;
      const dy = hy - heroCenterY;
      const angle = Math.atan2(dy || 1, dx || 1);
      const radiusX = (hRight - hLeft) / 2 + 18;
      const radiusY = (hBottom - hTop) / 2 + 18;
      hx = heroCenterX + Math.cos(angle) * radiusX;
      hy = heroCenterY + Math.sin(angle) * radiusY;
    }

    // Clamp cleanly inside viewport edges
    const edgeMargin = 36 * this.effectiveScale;
    this.homeX = Math.max(edgeMargin, Math.min(width - edgeMargin, hx));
    this.homeY = Math.max(edgeMargin, Math.min(height - edgeMargin, hy));
    this.homeRotation = this.config.angle;

    if (snapToHome) {
      this.x = this.homeX;
      this.y = this.homeY;
      this.rotation = this.homeRotation;
      this.render();
    }
  }

  bindEvents() {
    this.domElement.addEventListener('mouseenter', () => {
      this.triggerFlight();
    });
  }

  triggerFlight() {
    if (this.state === 'perched') {
      const launchAngle = (this.homeRotation - 90) * (Math.PI / 180) + (Math.random() - 0.5);
      this.vx = Math.cos(launchAngle) * 2.4;
      this.vy = Math.sin(launchAngle) * 2.4;
    }
    this.state = 'flying';
    this.flightTimer = 135; // ~2.25 seconds of local fluttering at 60fps
    this.domElement.classList.add('is-active');
    this.domElement.style.setProperty('--flap-speed', '0.22s');
  }

  update() {
    if (this.state === 'perched') return;

    if (this.state === 'flying') {
      this.flightTimer--;

      // Playful local flutter around its home spot
      this.wanderAngle += (Math.random() - 0.5) * 0.7;
      const wanderX = Math.cos(this.wanderAngle) * 0.45;
      const wanderY = Math.sin(this.wanderAngle) * 0.45;

      // Gentle tether to keep it in its local area
      const toHomeX = this.homeX - this.x;
      const toHomeY = this.homeY - this.y;
      const tetherX = toHomeX * 0.016;
      const tetherY = toHomeY * 0.016;

      this.vx = (this.vx + wanderX + tetherX) * 0.94;
      this.vy = (this.vy + wanderY + tetherY) * 0.94;

      this.x += this.vx;
      this.y += this.vy;

      const targetRot = (Math.atan2(this.vy, this.vx) * 180 / Math.PI) + 90;
      this.rotation = this.lerpAngle(this.rotation, targetRot, 0.15);

      if (this.flightTimer <= 0) {
        this.state = 'returning';
      }
    } else if (this.state === 'returning') {
      const dx = this.homeX - this.x;
      const dy = this.homeY - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 1.2) {
        // Settle back onto exact original perch and restore slow resting flap
        this.x = this.homeX;
        this.y = this.homeY;
        this.rotation = this.homeRotation;
        this.vx = 0;
        this.vy = 0;
        this.state = 'perched';

        this.domElement.classList.remove('is-active');
        this.domElement.style.setProperty('--flap-speed', this.flapSpeed);
      } else {
        this.x += dx * 0.07;
        this.y += dy * 0.07;
        const travelRot = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;
        const desiredRot = dist > 18 ? travelRot : this.homeRotation;
        this.rotation = this.lerpAngle(this.rotation, desiredRot, 0.12);
      }
    }

    this.render();
  }

  lerpAngle(current, target, factor) {
    let diff = ((target - current + 540) % 360) - 180;
    return current + diff * factor;
  }

  render() {
    this.domElement.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) scale(${this.effectiveScale})`;
    this.domElement.firstElementChild.style.transform = `rotateZ(${this.rotation}deg)`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const containerBox = document.getElementById('butterfly-box');
  const heroBox = document.getElementById('hero-center');
  if (!containerBox || !heroBox) return;

  const butterflies = BUTTERFLY_LAYOUT.map(
    (config, index) => new Butterfly(containerBox, heroBox, config, index)
  );

  window.addEventListener('resize', () => {
    butterflies.forEach((b) => b.computeHomeTransform(b.state === 'perched'));
  });

  function animationLoop() {
    butterflies.forEach((b) => b.update());
    requestAnimationFrame(animationLoop);
  }

  requestAnimationFrame(animationLoop);
});