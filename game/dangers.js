// dangers.js — obstacles, falling carving knives, corn, and the spawner.
//
// Everything lives in world coordinates (x grows to the right). The camera
// shows world [camX, camX + 960]. Spawning happens ahead of the camera based
// on distance and stage, so the run gets harder as it goes on.

import { drawHay, drawFence, drawOven, drawKnife, drawCorn, drawPumpkin } from './art.js';
import { GROUND_Y, TURKEY_X } from './turkey.js';
import { makeRng, range, pick, chance } from './rng.js';

const VIEW_W = 960;

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class World {
  constructor(seed) {
    this.rng = makeRng(seed || 12345);
    this.obstacles = []; // {kind, x, w, h, passed, hit}
    this.knives = []; // {x, y, vy, angle, spin, stuck}
    this.corns = []; // {x, y, taken}
    this.decor = []; // {kind, x} pumpkins / crates, visual only
    this.nextSpawnX = 700;
    this.knifeTimer = 2.2;
  }

  reset(seed) {
    this.rng = makeRng(seed || 12345);
    this.obstacles = [];
    this.knives = [];
    this.corns = [];
    this.decor = [];
    this.nextSpawnX = 700;
    this.knifeTimer = 2.2;
  }

  // distance in meters; stage 0 = farmyard, 1 = kitchen.
  spawnAhead(camX, distance, stage) {
    const ahead = camX + VIEW_W + 320;
    while (this.nextSpawnX < ahead) {
      const x = this.nextSpawnX;
      const r = this.rng();
      if (stage === 0) {
        if (r < 0.30) {
          this.obstacles.push({ kind: 'fence', x, w: 46, h: 52, passed: false, hit: false });
        } else if (r < 0.52) {
          this.obstacles.push({ kind: 'hay', x, w: 68, h: 38, passed: false, hit: false });
          if (chance(this.rng, 0.6)) this.corns.push({ x: x + 90, y: GROUND_Y - 120, taken: false });
        } else if (r < 0.72) {
          this.corns.push({ x, y: GROUND_Y - 90, taken: false });
          this.corns.push({ x: x + 40, y: GROUND_Y - 130, taken: false });
          this.corns.push({ x: x + 80, y: GROUND_Y - 90, taken: false });
        } else {
          this.decor.push({ kind: 'pumpkin', x });
        }
      } else {
        if (r < 0.32) {
          this.obstacles.push({ kind: 'oven', x, w: 74, h: 74, passed: false, hit: false });
        } else if (r < 0.52) {
          this.obstacles.push({ kind: 'fence', x, w: 46, h: 52, passed: false, hit: false });
        } else if (r < 0.72) {
          this.corns.push({ x, y: GROUND_Y - 90, taken: false });
          this.corns.push({ x: x + 40, y: GROUND_Y - 130, taken: false });
          this.corns.push({ x: x + 80, y: GROUND_Y - 90, taken: false });
        } else {
          this.decor.push({ kind: 'pumpkin', x });
        }
      }
      this.nextSpawnX += range(this.rng, 330, 520) - Math.min(120, distance * 0.06);
    }
  }

  update(dt, speed, camX, distance, stage) {
    this.spawnAhead(camX, distance, stage);

    // Carving knives rain from the ceiling / sky, more often later on.
    this.knifeTimer -= dt;
    const interval = stage === 0 ? 2.6 : 1.7;
    if (this.knifeTimer <= 0) {
      this.knifeTimer = interval * range(this.rng, 0.7, 1.3);
      const x = camX + range(this.rng, 420, VIEW_W + 100);
      this.knives.push({
        x, y: -30, vy: range(this.rng, 420, 560), angle: 0,
        spin: range(this.rng, -2.5, 2.5), stuck: false,
      });
    }
    for (const k of this.knives) {
      if (k.stuck) continue;
      k.y += k.vy * dt;
      k.angle += k.spin * dt;
      if (k.y >= GROUND_Y - 6) {
        k.y = GROUND_Y - 6;
        k.stuck = true;
        k.angle = pick(this.rng, [-0.5, -0.2, 0.2, 0.5]);
      }
    }

    // Cull what is far behind the camera.
    const cut = camX - 200;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > cut);
    this.knives = this.knives.filter((k) => k.x > cut);
    this.corns = this.corns.filter((c) => !c.taken && c.x > cut);
    this.decor = this.decor.filter((d) => d.x > cut);
  }

  // Haystack the turkey currently overlaps (for hiding), or null.
  hayUnder(turkeyBox, camX) {
    for (const o of this.obstacles) {
      if (o.kind !== 'hay') continue;
      const box = { x: o.x - camX, y: GROUND_Y - o.h, w: o.w, h: o.h };
      if (overlap(turkeyBox, box)) return o;
    }
    return null;
  }

  // Check collisions. Returns a list of events:
  // {type:'corn'|'fence'|'oven'|'knife'|'nearMiss', ...}
  collide(turkeyBox, camX, turkey) {
    const events = [];
    for (const o of this.obstacles) {
      if (o.hit) continue;
      const box = { x: o.x - camX, y: GROUND_Y - o.h, w: o.w, h: o.h };
      if (o.kind === 'hay') continue; // hay is shelter, not a hazard
      if (overlap(turkeyBox, box)) {
        o.hit = true;
        if (o.kind === 'fence') events.push({ type: 'fence', x: o.x - camX });
        if (o.kind === 'oven') events.push({ type: 'oven', x: o.x - camX });
      } else if (!o.passed && o.x + o.w < camX + TURKEY_X - 24) {
        o.passed = true;
        events.push({ type: 'nearMiss', x: o.x - camX });
      }
    }
    for (const k of this.knives) {
      if (k.stuck) continue;
      const box = { x: k.x - camX - 9, y: k.y - 26, w: 18, h: 40 };
      if (overlap(turkeyBox, box)) {
        k.stuck = true;
        k.y = GROUND_Y - 6;
        events.push({ type: 'knife', x: k.x - camX });
      }
    }
    for (const c of this.corns) {
      if (c.taken) continue;
      const box = { x: c.x - camX - 10, y: c.y - 14, w: 20, h: 28 };
      if (overlap(turkeyBox, box)) {
        c.taken = true;
        events.push({ type: 'corn', x: c.x - camX });
      }
    }
    return events;
  }

  draw(ctx, camX, t) {
    for (const d of this.decor) {
      if (d.kind === 'pumpkin') drawPumpkin(ctx, d.x - camX, GROUND_Y, 16);
    }
    for (const o of this.obstacles) {
      const sx = o.x - camX;
      if (sx < -100 || sx > VIEW_W + 100) continue;
      if (o.kind === 'fence') drawFence(ctx, sx, GROUND_Y);
      if (o.kind === 'hay') drawHay(ctx, sx + 34, GROUND_Y, 1);
      if (o.kind === 'oven') drawOven(ctx, sx, GROUND_Y, o.w, o.h, t);
    }
    for (const c of this.corns) {
      if (c.taken) continue;
      drawCorn(ctx, c.x - camX, c.y, t);
    }
    for (const k of this.knives) {
      drawKnife(ctx, k.x - camX, k.y, k.angle);
    }
  }
}
