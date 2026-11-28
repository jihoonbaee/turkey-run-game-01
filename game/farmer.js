// farmer.js — Farmer Bram's AI: chase, search, corner.
//
// The farmer never has a fixed position; he is drawn behind the turkey at a
// distance set by the turkey's lead (0–100). When the turkey hides in a
// haystack the farmer switches to SEARCH: he walks to the last seen spot,
// looks around, and if he finds nothing he gives up and the lead grows.

import { drawFarmer } from './art.js';
import { TURKEY_X } from './turkey.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.mode = 'chase'; // 'chase' | 'search' | 'corner'
    this.searchTimer = 0;
    this.searchX = 0; // screen x being searched
    this.runPhase = 0;
    this.tauntTimer = 0;
  }

  // lead: 0–100. hidden: turkey is in a haystack. hideX: screen x of the
  // haystack. Returns events for the main loop ('gaveUp' when a search ends).
  update(dt, lead, hidden, hideX, sound) {
    this.runPhase += dt * (this.mode === 'corner' ? 18 : 12);
    this.tauntTimer = Math.max(0, this.tauntTimer - dt);

    if (hidden && this.mode !== 'search') {
      this.mode = 'search';
      this.searchTimer = 2.6;
      this.searchX = hideX;
      if (sound) sound.hide();
      return null;
    }
    if (!hidden && this.mode === 'search') {
      // Turkey left the haystack while being searched: spotted!
      this.mode = lead < 25 ? 'corner' : 'chase';
      if (sound) sound.spotted();
      return 'spotted';
    }
    if (this.mode === 'search') {
      this.searchTimer -= dt;
      if (this.searchTimer <= 0) {
        this.mode = 'chase';
        return 'gaveUp';
      }
      return null;
    }
    if (lead < 25 && this.mode !== 'corner') {
      this.mode = 'corner';
      this.tauntTimer = 1.2;
    } else if (lead >= 30 && this.mode === 'corner') {
      this.mode = 'chase';
    }
    return null;
  }

  // Screen x where the farmer is drawn.
  screenX(lead) {
    if (this.mode === 'search') {
      // Walk toward the searched spot, stop just left of it.
      const target = this.searchX - 70;
      const from = TURKEY_X - 320;
      const k = Math.max(0, Math.min(1, 1 - this.searchTimer / 2.6));
      return from + (target - from) * k;
    }
    return TURKEY_X - 60 - lead * 3.1;
  }

  draw(ctx, lead) {
    const x = this.screenX(lead);
    if (x < -90) return; // too far behind to see
    const pose = this.mode === 'search' ? 'search' : (this.mode === 'corner' ? 'corner' : 'run');
    drawFarmer(ctx, x, 470, this.runPhase, pose);
    if (this.mode === 'corner' && this.tauntTimer > 0) {
      ctx.save();
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#7e241b';
      ctx.lineWidth = 4;
      ctx.strokeText('SINI KAU!', x, 400);
      ctx.fillText('SINI KAU!', x, 400);
      ctx.restore();
    }
    if (this.mode === 'search') {
      ctx.save();
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#7e241b';
      ctx.lineWidth = 4;
      ctx.strokeText('?', x + 10, 392);
      ctx.fillText('?', x + 10, 392);
      ctx.restore();
    }
  }
}
