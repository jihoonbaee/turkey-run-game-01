// turkey.js — the hero turkey: physics, dash, hide, hearts, drawing.

import { drawTurkey } from './art.js';

export const TURKEY_X = 210; // fixed screen position; the world scrolls past
export const GROUND_Y = 470;

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.y = GROUND_Y; // feet position
    this.vy = 0;
    this.onGround = true;
    this.hearts = 3;
    this.invincible = 0; // seconds of flashing after a hit
    this.dashTime = 0; // seconds of dash left
    this.dashCooldown = 0;
    this.hidden = false; // inside a haystack
    this.hideSpot = null; // haystack being used
    this.runPhase = 0;
    this.stumble = 0; // seconds of halved speed after tripping
    this.ducking = false;
  }

  get width() { return 52; }
  get height() { return this.ducking ? 30 : 46; }

  // Collision box in screen coordinates (feet at this.y).
  box() {
    return {
      x: TURKEY_X - 24,
      y: this.y - this.height,
      w: 48,
      h: this.height,
    };
  }

  jump(sound) {
    if (this.hidden) return false;
    if (!this.onGround) return false;
    this.vy = -830;
    this.onGround = false;
    this.ducking = false;
    if (sound) sound.jump();
    return true;
  }

  dash(sound) {
    if (this.hidden || this.dashCooldown > 0) return false;
    this.dashTime = 0.55;
    this.dashCooldown = 2.0;
    if (sound) sound.dash();
    return true;
  }

  update(dt, input, sound) {
    this.invincible = Math.max(0, this.invincible - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashTime = Math.max(0, this.dashTime - dt);
    this.stumble = Math.max(0, this.stumble - dt);

    if (input.jumpPressed) this.jump(sound);
    if (input.dashPressed) this.dash(sound);

    // Duck / hide: only on the ground. Hiding needs a haystack (set by the
    // world when the turkey overlaps one); ducking alone just lowers the box.
    this.ducking = !!input.down && this.onGround && !this.hidden;

    if (!this.onGround) {
      this.vy += 2400 * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
      }
    }
    if (this.hidden) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    }
    this.runPhase += dt * (this.dashTime > 0 ? 22 : 13);
  }

  hurt() {
    if (this.invincible > 0 || this.hidden) return false;
    this.hearts -= 1;
    this.invincible = 1.4;
    return true;
  }

  trip() {
    if (this.invincible > 0) return false;
    this.stumble = 0.9;
    this.invincible = 0.9;
    return true;
  }

  draw(ctx) {
    if (this.hidden) return; // haystack art covers the turkey
    const pose = this.invincible > 0 && Math.floor(this.invincible * 12) % 2 === 0
      ? 'hurt'
      : (!this.onGround ? 'jump' : (this.ducking ? 'duck' : 'run'));
    drawTurkey(ctx, TURKEY_X, this.y, this.runPhase, pose, {});
  }
}
