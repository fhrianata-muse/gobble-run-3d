// input.js — keyboard and mouse/touch intents for the runner. Intents are
// queued as plain strings ('left', 'right', 'jump', 'duck', 'pause',
// 'restart', 'start') and the game loop drains the queue each frame, so
// controls answer the moment a key lands.

export class Input {
  constructor(onIntent) {
    this.onIntent = onIntent;
    this.queue = [];
    window.addEventListener('keydown', (e) => this.key(e));
    const stage = document.getElementById('stage');
    stage.addEventListener('pointerdown', (e) => this.tapStart(e));
    stage.addEventListener('touchstart', (e) => this.touchStart(e), { passive: true });
    stage.addEventListener('touchend', (e) => this.touchEnd(e), { passive: true });
  }

  push(intent) {
    this.queue.push(intent);
    if (this.onIntent) this.onIntent(intent);
  }

  drain() {
    const out = this.queue;
    this.queue = [];
    return out;
  }

  key(e) {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { this.push('left'); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { this.push('right'); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { this.push('jump'); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { this.push('duck'); e.preventDefault(); }
    else if (k === 'p' || k === 'P' || k === 'Escape') this.push('pause');
    else if (k === 'r' || k === 'R') this.push('restart');
    else if (k === 'Enter') this.push('start');
    else if (k === 'm' || k === 'M') this.push('mute');
  }

  // Buttons handle their own clicks; a tap elsewhere also offers 'start'
  // (the game only honours it on the title and end screens), and steers by
  // thirds while running: left third, right third, middle jumps.
  tapStart(e) {
    if (e.target.closest('button')) return;
    this.push('start');
    const third = e.clientX / window.innerWidth;
    if (third < 0.36) this.push('left');
    else if (third > 0.64) this.push('right');
    else this.push('jump');
  }

  touchStart(e) {
    const t = e.changedTouches[0];
    this.swipeX = t.clientX;
    this.swipeY = t.clientY;
  }

  touchEnd(e) {
    if (this.swipeX === undefined) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - this.swipeX;
    const dy = t.clientY - this.swipeY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 28) this.push(dx > 0 ? 'right' : 'left');
    else if (dy < -28) this.push('jump');
    else if (dy > 28) this.push('duck');
    this.swipeX = undefined;
  }
}
