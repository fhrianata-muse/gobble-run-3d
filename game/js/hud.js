// hud.js — everything drawn over the 3D scene: the in-run HUD (score,
// distance, hearts, corn, the FARMER proximity meter), stage banners,
// toasts and warnings, and the title / pause / end screens.

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.hud = $('hud');
    this.score = $('hud-score');
    this.distance = $('hud-distance');
    this.hearts = $('hud-hearts');
    this.cornCount = $('hud-corn-count');
    this.farmerFill = $('farmer-meter-fill');
    this.banner = $('stage-banner');
    this.spotted = $('spotted');
    this.toast = $('toast');
    this.flash = $('flash');
    this.titleScreen = $('title-screen');
    this.endScreen = $('end-screen');
    this.pauseScreen = $('pause-screen');
    this.endTitle = $('end-title');
    this.endStory = $('end-story');
    this.endStats = $('end-stats');
    this.titleBest = $('title-best');
    this.bannerTimer = 0;
    this.toastTimer = 0;
  }

  showTitle(best) {
    this.titleScreen.classList.remove('hidden');
    this.endScreen.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.titleBest.textContent = best > 0 ? `Best escape: ${Math.floor(best)} m` : '';
  }

  startRun() {
    this.titleScreen.classList.add('hidden');
    this.endScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
  }

  // gap: metres of breathing room; the meter fills as the farmer closes in.
  update(state) {
    this.score.textContent = Math.floor(state.score).toLocaleString('en-US');
    this.distance.textContent = `${Math.floor(state.distance)} m`;
    this.hearts.textContent = '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
    this.cornCount.textContent = state.corn;
    const danger = 1 - (state.gap - 1.15) / (9.5 - 1.15);
    this.farmerFill.style.width = `${Math.max(4, Math.min(100, danger * 100))}%`;
    this.spotted.classList.toggle('hidden', !(state.gap < 3.1 && state.mode === 'playing'));
  }

  showBanner(text, seconds = 2.2) {
    this.banner.textContent = text;
    this.banner.classList.remove('hidden');
    this.bannerTimer = seconds;
  }

  showToast(text, seconds = 1.4) {
    this.toast.textContent = text;
    this.toast.classList.remove('hidden');
    this.toastTimer = seconds;
  }

  // Red edge-flash when the turkey is hit.
  hurtFlash() {
    this.flash.style.transition = 'none';
    this.flash.style.opacity = '1';
    requestAnimationFrame(() => {
      this.flash.style.transition = 'opacity 0.45s ease-out';
      this.flash.style.opacity = '0';
    });
  }

  setPaused(paused) {
    this.pauseScreen.classList.toggle('hidden', !paused);
  }

  showEnd(escaped, state) {
    this.hud.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.endScreen.classList.remove('hidden');
    this.endTitle.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
    this.endTitle.style.color = escaped ? '#ffe9a8' : '#ffb3a0';
    this.endStory.textContent = escaped
      ? 'Tom bursts through the Freedom Gate and keeps running — free as a bird, and definitely not dinner.'
      : 'Farmer Bramble finally gets his hands on Tom… dinner is served. Gobble gobble.';
    this.endStats.innerHTML =
      `Distance <b>${Math.floor(state.distance)} m</b> &ensp;•&ensp; Score <b>${Math.floor(state.score)}</b><br>` +
      `Corn grabbed <b>${state.corn}</b> &ensp;•&ensp; Near misses <b>${state.nearMisses}</b>`;
  }

  tick(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner.classList.add('hidden');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.add('hidden');
    }
  }
}
