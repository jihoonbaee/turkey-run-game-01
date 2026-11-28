// stages.js — the two stages of the escape and their scenery.
//
// Stage 0 "Farmyard" (0–600 m): fences, haystacks, corn, pumpkins, the barn.
// Stage 1 "Kitchen" (600–1200 m): ovens, tiles, hanging pots, more knives.
// At 1200 m the turkey reaches the forest gate and escapes.

import { PALETTE, drawGate } from './art.js';

export const ESCAPE_DISTANCE = 1200;
export const KITCHEN_AT = 600;

export const STAGES = [
  { name: 'Farmyard', sub: 'Ladang — lari dari kandang!' },
  { name: 'Kitchen', sub: 'Dapur — awas oven & pisau!' },
];

export function stageFor(distance) {
  return distance >= KITCHEN_AT ? 1 : 0;
}

function cloud(ctx, x, y, s) {
  ctx.fillStyle = PALETTE.cloud;
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * s, y + 4 * s, 26 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 26 * s, y + 5 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFarmyardBack(ctx, camX, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 960, 470);
  // Sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(820, 80, 36, 0, Math.PI * 2);
  ctx.fill();
  // Clouds (parallax 0.2).
  const cx = camX * 0.2;
  cloud(ctx, 200 - (cx % 1100), 70, 1);
  cloud(ctx, 700 - (cx % 1100), 110, 0.8);
  cloud(ctx, 1100 - (cx % 1100), 60, 1.1);
  // Far hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= 960; x += 60) {
    ctx.lineTo(x, 400 + Math.sin((x + camX * 0.3) * 0.006) * 22);
  }
  ctx.lineTo(960, 470);
  ctx.closePath();
  ctx.fill();
  // Barn silhouette on the far hill.
  const bx = 640 - ((camX * 0.3) % 1400);
  ctx.fillStyle = '#8a3b2e';
  ctx.fillRect(bx, 330, 90, 70);
  ctx.fillStyle = '#6e2c22';
  ctx.beginPath();
  ctx.moveTo(bx - 8, 330);
  ctx.lineTo(bx + 45, 296);
  ctx.lineTo(bx + 98, 330);
  ctx.closePath();
  ctx.fill();
  // Near hill.
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= 960; x += 60) {
    ctx.lineTo(x, 440 + Math.sin((x + camX * 0.5) * 0.008) * 12);
  }
  ctx.lineTo(960, 470);
  ctx.closePath();
  ctx.fill();
}

function drawKitchenBack(ctx, camX, t) {
  ctx.fillStyle = PALETTE.kitchenWall;
  ctx.fillRect(0, 0, 960, 470);
  // Tiles.
  ctx.fillStyle = PALETTE.kitchenTile;
  for (let y = 300; y < 470; y += 42) {
    for (let x = -((camX * 0.5) % 84); x < 960; x += 84) {
      ctx.fillRect(x, y, 80, 38);
    }
  }
  ctx.fillStyle = '#e8d5ae';
  ctx.fillRect(0, 292, 960, 6);
  // Window with the farm outside.
  ctx.fillStyle = '#f9c86b';
  ctx.fillRect(80, 60, 170, 130);
  ctx.fillStyle = '#7d9c3f';
  ctx.fillRect(80, 150, 170, 40);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 6;
  ctx.strokeRect(80, 60, 170, 130);
  ctx.beginPath();
  ctx.moveTo(165, 60); ctx.lineTo(165, 190);
  ctx.moveTo(80, 125); ctx.lineTo(250, 125);
  ctx.stroke();
  // Hanging pots and pans.
  const px = 480 - ((camX * 0.5) % 300);
  for (let i = 0; i < 4; i++) {
    const x = px + i * 150;
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 46);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#3a3a3a' : '#8a8a8a';
    ctx.beginPath();
    ctx.arc(x, 66, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(x, 66, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shelf with jars.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(620, 210, 260, 10);
  const jarColors = ['#e8912d', '#c0392b', '#7d9c3f'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = jarColors[i];
    ctx.fillRect(640 + i * 70, 172, 44, 38);
    ctx.fillStyle = '#f2e3c6';
    ctx.fillRect(640 + i * 70, 186, 44, 8);
  }
}

export function drawBackground(ctx, stage, camX, t) {
  if (stage === 0) drawFarmyardBack(ctx, camX, t);
  else drawKitchenBack(ctx, camX, t);
  // Ground strip.
  ctx.fillStyle = stage === 0 ? PALETTE.grass : '#a86f35';
  ctx.fillRect(0, 470, 960, 14);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 484, 960, 56);
  ctx.fillStyle = PALETTE.dirt;
  for (let x = -((camX) % 90); x < 960; x += 90) {
    ctx.fillRect(x, 500, 40, 6);
    ctx.fillRect(x + 50, 522, 26, 5);
  }
  // Forest gate at the escape point.
  const gateWorldX = ESCAPE_DISTANCE * 40;
  const gateScreenX = gateWorldX - camX;
  if (gateScreenX > -120 && gateScreenX < 1080) {
    drawGate(ctx, gateScreenX, 470);
  }
}
