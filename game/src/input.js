// Fuwa Mofu Pinball — keyboard and mouse input. Flippers: Z / Left arrow
// and / / Right arrow (either hand works). Plunger: hold Down arrow or
// Space, or press and hold on the plunger lane. Enter starts; G toggles
// the numbered guide; M mutes.

export class Input {
  constructor(canvas, onFirstTouch) {
    this.left = false;
    this.right = false;
    this.plunger = false;
    this.startPressed = false;
    this.guideToggled = false;
    this.muteToggled = false;

    const down = (e) => {
      onFirstTouch();
      if (e.repeat) return;
      switch (e.code) {
        case 'ArrowLeft': case 'KeyZ': this.left = true; e.preventDefault(); break;
        case 'ArrowRight': case 'Slash': this.right = true; e.preventDefault(); break;
        case 'ArrowDown': case 'Space': this.plunger = true; e.preventDefault(); break;
        case 'Enter': this.startPressed = true; break;
        case 'KeyG': this.guideToggled = true; break;
        case 'KeyM': this.muteToggled = true; break;
        default: break;
      }
    };
    const up = (e) => {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyZ': this.left = false; break;
        case 'ArrowRight': case 'Slash': this.right = false; break;
        case 'ArrowDown': case 'Space': this.plunger = false; break;
        default: break;
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    // Mouse / touch: left half of the table flips left, right half flips
    // right, and the plunger lane (rightmost strip) charges the plunger.
    const pos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 600,
        y: ((e.clientY - rect.top) / rect.height) * 900,
      };
    };
    this.pointers = new Map();
    canvas.addEventListener('pointerdown', (e) => {
      onFirstTouch();
      this.startPressed = true;
      const p = pos(e);
      this.pointers.set(e.pointerId, p);
      this.applyPointers();
    });
    const release = (e) => {
      this.pointers.delete(e.pointerId);
      this.applyPointers();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  applyPointers() {
    let left = false;
    let right = false;
    let plunger = false;
    for (const p of this.pointers.values()) {
      if (p.x > 540) plunger = true;
      else if (p.x < 300) left = true;
      else right = true;
    }
    this.pointerLeft = left;
    this.pointerRight = right;
    this.pointerPlunger = plunger;
  }

  get leftHeld() { return this.left || !!this.pointerLeft; }
  get rightHeld() { return this.right || !!this.pointerRight; }
  get plungerHeld() { return this.plunger || !!this.pointerPlunger; }

  /** One-shot flags are consumed by the game loop. */
  takeStart() { const v = this.startPressed; this.startPressed = false; return v; }
  takeGuide() { const v = this.guideToggled; this.guideToggled = false; return v; }
  takeMute() { const v = this.muteToggled; this.muteToggled = false; return v; }
}
