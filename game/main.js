// main.js — Gobble Dash: boot, game loop, state machine, HUD, screens.
//
// States: 'title' -> 'play' -> 'end' (caught | escaped). The turkey runs
// left to right through a scrolling world; the world is the farmyard, then
// the kitchen. Keyboard + mouse: arrows/WASD/Space jump, Shift dash,
// Down hides in haystacks, Enter/R restart, M mute, P pause. Clicking also
// jumps during play, and menu buttons are clickable.

import { Turkey, TURKEY_X, GROUND_Y } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './dangers.js';
import { drawBackground, stageFor, STAGES, ESCAPE_DISTANCE } from './stages.js';
import { SoundBank } from './sound.js';
import { applyShot } from './shots.js';
import { drawTurkey, drawFarmer } from './art.js';

const W = 960;
const H = 540;
const LEAD_DECAY = 1.0; // farmer slowly gains, per second
const LEAD_HIDE_GAIN = 12; // per second while hidden
const LEAD_DASH_GAIN = 14; // per second while dashing

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const G = {
  state: 'title',
  result: null, // 'caught' | 'escaped'
  score: 0,
  best: 0,
  cornCount: 0,
  nearMissCount: 0,
  distance: 0, // meters
  camX: 0,
  lead: 55, // 0–100, how far ahead of the farmer
  time: 0,
  paused: false,
  hideTimer: 0,
  turkey: new Turkey(),
  farmer: new Farmer(),
  world: new World(12345),
  sound: new SoundBank(),
  input: { down: false, jumpPressed: false, dashPressed: false },
  buttons: [],
  frozen: false, // screenshot mode: render once, never advance
};

function speed() {
  let s = 260 + Math.min(120, G.distance * 0.1);
  if (G.turkey.stumble > 0) s *= 0.5;
  if (G.turkey.dashTime > 0) s *= 1.6;
  if (G.turkey.hidden) s = 0;
  return s;
}

G.startRun = function (seed) {
  G.state = 'play';
  G.result = null;
  G.score = 0;
  G.cornCount = 0;
  G.nearMissCount = 0;
  G.distance = 0;
  G.camX = 0;
  G.lead = 55;
  G.time = 0;
  G.paused = false;
  G.hideTimer = 0;
  G.turkey.reset();
  G.farmer.reset();
  G.world.reset(seed || ((Date.now() % 100000) + 1));
  G.input.down = false;
};

G.endRun = function (result) {
  G.state = 'end';
  G.result = result;
  if (G.score > G.best) G.best = G.score;
  if (result === 'caught') G.sound.caught();
  else G.sound.escaped();
};

function applyCollisionEvents(events) {
  for (const e of events) {
    if (e.type === 'corn') {
      G.cornCount++;
      G.lead = Math.min(100, G.lead + 2);
      G.sound.coin();
    } else if (e.type === 'nearMiss') {
      G.nearMissCount++;
      G.sound.nearMiss();
    } else if (e.type === 'fence') {
      if (G.turkey.trip()) {
        G.lead = Math.max(0, G.lead - 10);
        G.sound.hurt();
      }
    } else if (e.type === 'oven' || e.type === 'knife') {
      if (G.turkey.hurt()) {
        G.lead = Math.max(0, G.lead - 12);
        G.sound.hurt();
        if (G.turkey.hearts <= 0) {
          G.endRun('caught');
          return;
        }
      }
    }
  }
}

G.step = function (dt) {
  if (G.state === 'title') {
    // Slow drift behind the title so it feels alive.
    G.camX += 24 * dt;
    G.time += dt;
    return;
  }
  if (G.state !== 'play' || G.paused) return;
  G.time += dt;
  const turkey = G.turkey;

  turkey.update(dt, G.input, G.sound);
  G.input.jumpPressed = false;
  G.input.dashPressed = false;

  // Hiding: hold Down on the ground while overlapping a haystack.
  const hay = G.world.hayUnder(turkey.box(), G.camX);
  if (G.input.down && turkey.onGround && hay && !turkey.hidden) {
    turkey.hidden = true;
    turkey.hideSpot = hay;
    G.hideTimer = 0;
  }
  if (turkey.hidden) {
    G.hideTimer += dt;
    if (!G.input.down || !hay || G.hideTimer > 3.5) {
      turkey.hidden = false;
      turkey.hideSpot = null;
    }
  }

  const stage = stageFor(G.distance);
  G.world.update(dt, speed(), G.camX, G.distance, stage);
  G.camX += speed() * dt;
  G.distance = G.camX / 40;

  // Lead: the farmer gains slowly; dashing and hiding win it back.
  if (turkey.hidden) G.lead = Math.min(100, G.lead + LEAD_HIDE_GAIN * dt);
  else G.lead = Math.max(0, G.lead - LEAD_DECAY * dt);
  if (turkey.dashTime > 0) G.lead = Math.min(100, G.lead + LEAD_DASH_GAIN * dt);

  const farmerEvent = G.farmer.update(dt, G.lead, turkey.hidden,
    turkey.hideSpot ? turkey.hideSpot.x - G.camX + 34 : 0, G.sound);
  if (farmerEvent === 'gaveUp') G.lead = Math.min(100, G.lead + 15);
  if (farmerEvent === 'spotted') G.lead = Math.max(0, G.lead - 8);

  applyCollisionEvents(G.world.collide(turkey.box(), G.camX, turkey));
  if (G.state !== 'play') return;

  G.score = Math.floor(G.distance) * 10 + G.cornCount * 50 + G.nearMissCount * 25;
  G.sound.tick(dt, true);

  if (G.distance >= ESCAPE_DISTANCE) {
    G.endRun('escaped');
    return;
  }
  if (G.lead <= 0) {
    G.endRun('caught');
  }
};

// ---------- drawing ----------

function heart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.9, 0.9);
  ctx.fillStyle = filled ? '#e63946' : '#5a3a3a';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 11, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}

function drawHUD() {
  const stage = STAGES[stageFor(G.distance)];
  // Top bar.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SKOR ' + G.score, 14, 30);
  // Distance progress.
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.floor(G.distance) + ' m / ' + ESCAPE_DISTANCE + ' m', W / 2, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(W / 2 - 130, 28, 260, 8);
  ctx.fillStyle = '#7d9c3f';
  ctx.fillRect(W / 2 - 130, 28, 260 * Math.min(1, G.distance / ESCAPE_DISTANCE), 8);
  ctx.fillStyle = '#fff3b0';
  ctx.font = '13px sans-serif';
  ctx.fillText('STAGE ' + (stageFor(G.distance) + 1) + ' — ' + stage.name.toUpperCase(), W / 2, 44 - 6 + 6);
  // Hearts.
  for (let i = 0; i < 3; i++) {
    heart(ctx, W - 30 - i * 30, 24, i < G.turkey.hearts);
  }
  // Farmer lead bar, bottom left.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.fillRect(12, H - 44, 250, 32);
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETANI', 20, H - 23);
  const bw = 170;
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(78, H - 34, bw, 12);
  ctx.fillStyle = G.lead < 25 ? '#e63946' : (G.lead < 50 ? '#f4a300' : '#7d9c3f');
  ctx.fillRect(78, H - 34, bw * (G.lead / 100), 12);
  // Dash status, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 13px sans-serif';
  const dashLabel = G.turkey.dashCooldown > 0
    ? 'DASH ' + G.turkey.dashCooldown.toFixed(1) + ' dtk'
    : 'DASH SIAP [SHIFT]';
  ctx.fillText(dashLabel, W - 14, H - 22);
  // Hide hint when a haystack is near.
  const hay = G.world.hayUnder(G.turkey.box(), G.camX);
  if (hay && G.state === 'play' && !G.turkey.hidden) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#7e241b';
    ctx.lineWidth = 4;
    ctx.strokeText('Tahan ↓ untuk sembunyi!', W / 2, 120);
    ctx.fillText('Tahan ↓ untuk sembunyi!', W / 2, 120);
  }
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#f4c20d';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function button(label, x, y, w, h, action) {
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2200';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  G.buttons.push({ x, y, w, h, action });
}

function drawTitle() {
  G.buttons = [];
  panel(180, 60, 600, 380);
  ctx.fillStyle = '#f4c20d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', W / 2, 140);
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Kabur dari Thanksgiving!', W / 2, 178);
  // Hero art on the panel.
  drawTurkey(ctx, 330, 260, G.time * 8, 'run', {});
  drawFarmer(ctx, 620, 260, G.time * 10, 'run');
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Petani Bram mau menjadikanmu makan malam.', W / 2, 310);
  ctx.fillText('Lompat pagar & oven, hindari pisau ukir, sembunyi di jerami,', W / 2, 336);
  ctx.fillText('kumpulkan jagung, dan capai gerbang hutan di 1200 m!', W / 2, 362);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#f4c20d';
  ctx.fillText('↑ / Spasi lompat   •   Shift dash   •   ↓ sembunyi di jerami   •   M suara   •   P jeda', W / 2, 392);
  button('MULAI LARI', W / 2 - 110, 405 - 8, 220, 48, () => G.startRun());
  if (G.best > 0) {
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Skor terbaik sesi ini: ' + G.best, W / 2, 470 - 8);
  }
}

function drawEnd() {
  G.buttons = [];
  const escaped = G.result === 'escaped';
  panel(210, 70, 540, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7ddc7d' : '#ff8a7a';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(escaped ? 'LOLOS!' : 'KETANGKAP!', W / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  if (escaped) {
    ctx.fillText('Kau mencapai gerbang hutan!', W / 2, 182);
    ctx.fillText('Thanksgiving tahun ini aman!', W / 2, 210);
  } else {
    ctx.fillText('Petani Bram menangkapmu…', W / 2, 182);
    ctx.fillText('tapi kalkun tidak pernah menyerah.', W / 2, 210);
  }
  if (!escaped) {
    drawFarmer(ctx, W / 2 - 130, 280, 0, 'win');
    drawTurkey(ctx, W / 2 + 90, 280, 0, 'caught', {});
  } else {
    drawTurkey(ctx, W / 2, 280, G.time * 8, 'run', {});
  }
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SKOR  ' + G.score + '     JARAK  ' + Math.floor(G.distance) + ' m', W / 2, 330);
  ctx.font = '17px sans-serif';
  ctx.fillText('Jagung ' + G.cornCount + '   •   Nyaris kena ' + G.nearMissCount + '   •   Terbaik ' + G.best, W / 2, 360);
  button('MAIN LAGI  (R)', W / 2 - 120, 388, 240, 48, () => G.startRun());
}

G.render = function () {
  ctx.clearRect(0, 0, W, H);
  const stage = stageFor(G.distance);
  drawBackground(ctx, stage, G.camX, G.time);
  G.world.draw(ctx, G.camX, G.time);
  if (G.state !== 'title') {
    G.farmer.draw(ctx, G.lead);
    // Tail feathers poking out of the haystack while hidden.
    if (G.turkey.hidden && G.turkey.hideSpot) {
      const hx = G.turkey.hideSpot.x - G.camX + 34;
      ctx.fillStyle = '#a0522d';
      ctx.beginPath();
      ctx.ellipse(hx - 8, GROUND_Y - 40, 5, 12, -0.4, 0, Math.PI * 2);
      ctx.ellipse(hx + 6, GROUND_Y - 42, 5, 12, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    G.turkey.draw(ctx);
    drawHUD();
  } else {
    // Title keeps a live farmyard behind the panel.
    drawFarmer(ctx, 120, GROUND_Y, G.time * 10, 'run');
    drawTurkey(ctx, 830, GROUND_Y, G.time * 8, 'run', { facing: -1 });
  }
  if (G.state === 'title') drawTitle();
  if (G.state === 'end') drawEnd();
  if (G.paused && G.state === 'play') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan P', W / 2, H / 2);
  }
};

// ---------- input ----------

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

function clickButton(p) {
  for (const b of G.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      G.sound.unlock();
      G.sound.click();
      b.action();
      return true;
    }
  }
  return false;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  G.sound.unlock();
  const k = e.key;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') G.input.jumpPressed = true;
  if (k === 'Shift' || k === 'x' || k === 'X') G.input.dashPressed = true;
  if (k === 'ArrowDown' || k === 's' || k === 'S') G.input.down = true;
  if (k === 'Enter') {
    if (G.state === 'title' || G.state === 'end') G.startRun();
  }
  if (k === 'r' || k === 'R') {
    if (G.state === 'end') G.startRun();
  }
  if (k === 'm' || k === 'M') G.sound.toggleMute();
  if (k === 'p' || k === 'P') {
    if (G.state === 'play') G.paused = !G.paused;
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key;
  if (k === 'ArrowDown' || k === 's' || k === 'S') G.input.down = false;
});

canvas.addEventListener('mousedown', (e) => {
  G.sound.unlock();
  const p = canvasPos(e);
  if (clickButton(p)) return;
  if (G.state === 'play' && !G.paused) G.input.jumpPressed = true;
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play') G.paused = true;
});

// ---------- loop ----------

let last = 0;
function loop(now) {
  if (G.frozen) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  G.step(dt);
  G.render();
  requestAnimationFrame(loop);
}

// ---------- self-test (?selftest=1) ----------

function runSelfTest() {
  const logs = [];
  const ok = (name, cond) => logs.push((cond ? 'PASS ' : 'FAIL ') + name);
  ok('title-state', G.state === 'title');
  G.startRun(99);
  ok('play-state', G.state === 'play');
  for (let i = 0; i < 600; i++) G.step(1 / 60);
  ok('distance-grows', G.distance > 50);
  ok('score-grows', G.score > 0);
  G.input.jumpPressed = true;
  G.step(1 / 60);
  ok('jump-leaves-ground', !G.turkey.onGround || G.turkey.y < GROUND_Y);
  for (let i = 0; i < 120; i++) G.step(1 / 60);
  ok('lands-again', G.turkey.onGround);
  const heartsBefore = G.turkey.hearts;
  G.world.knives.push({
    x: G.camX + TURKEY_X, y: G.turkey.y - 40, vy: 500, angle: 0, spin: 0, stuck: false,
  });
  G.turkey.invincible = 0;
  G.step(1 / 60);
  ok('knife-costs-heart', G.turkey.hearts === heartsBefore - 1);
  G.world.obstacles.push({
    kind: 'hay', x: G.camX + TURKEY_X - 30, w: 68, h: 38, passed: false, hit: false,
  });
  G.turkey.invincible = 0;
  G.input.down = true;
  for (let i = 0; i < 5; i++) G.step(1 / 60);
  ok('hide-in-hay', G.turkey.hidden === true);
  ok('farmer-searches', G.farmer.mode === 'search');
  G.input.down = false;
  for (let i = 0; i < 200; i++) G.step(1 / 60);
  ok('unhides', G.turkey.hidden === false);
  // Fresh run: the idle play above may already have been caught, which is
  // fair (an idle turkey should be), so the escape rule gets its own run.
  G.startRun(99);
  G.camX = (ESCAPE_DISTANCE - 2) * 40;
  // Teleporting piles fresh hazards onto the turkey; clear them so the
  // test measures the escape rule, not the landing spot.
  G.world.obstacles = [];
  G.world.knives = [];
  G.world.corns = [];
  G.world.nextSpawnX = G.camX + 1400;
  G.turkey.hearts = 3;
  G.turkey.invincible = 999;
  G.lead = 90;
  for (let i = 0; i < 400 && G.state === 'play'; i++) G.step(1 / 60);
  ok('escape-ends-run', G.state === 'end' && G.result === 'escaped');
  G.startRun(7);
  G.lead = 0.01;
  G.step(1 / 60);
  ok('caught-when-lead-zero', G.state === 'end' && G.result === 'caught');
  G.startRun(7);
  ok('restart', G.state === 'play' && G.turkey.hearts === 3);
  const fails = logs.filter((l) => l.startsWith('FAIL'));
  logs.forEach((l) => console.log(l));
  console.log('SELFTEST ' + (fails.length ? 'FAIL' : 'PASS'));
  document.title = 'SELFTEST ' + (fails.length ? 'FAIL: ' + fails.join(' | ') : 'PASS');
}

// ---------- boot ----------

const params = new URLSearchParams(location.search);
if (params.has('selftest')) {
  runSelfTest();
  G.render();
} else if (params.has('shot')) {
  applyShot(G, params.get('shot'), Number(params.get('seed') || 7));
  G.frozen = true;
  G.render();
} else {
  requestAnimationFrame(loop);
}
