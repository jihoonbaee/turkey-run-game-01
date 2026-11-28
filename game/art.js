// art.js — every picture in Gobble Dash is drawn in code on the canvas.
// No image files are loaded. Autumn palette, comic style, original art.

export const PALETTE = {
  skyTop: '#f9c86b',
  skyBottom: '#ef8f3c',
  sun: '#fff3b0',
  cloud: '#fff7e0',
  hillFar: '#c98a4b',
  hillNear: '#a86f35',
  grass: '#7d9c3f',
  ground: '#8a5a2b',
  dirt: '#6e4520',
  turkeyBody: '#8b5a2b',
  turkeyBelly: '#c98a4b',
  turkeyTail: ['#a0522d', '#d2691e', '#cd853f', '#8b4513'],
  turkeyWing: '#6e4520',
  beak: '#e8912d',
  wattle: '#c0392b',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2f5d8a',
  farmerSkin: '#f0c08a',
  farmerHat: '#e0b64f',
  knifeBlade: '#d7dee8',
  knifeHandle: '#5d3a1a',
  corn: '#f4c20d',
  oven: '#3a3a3a',
  fire: ['#ff9d00', '#ff6a00', '#ffd23f'],
  kitchenWall: '#f2e3c6',
  kitchenTile: '#c96f4a',
  hay: '#e8c15a',
  fence: '#7a4a21',
};

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// The hero turkey. runPhase drives the legs and tail bob; pose is one of
// 'run' | 'jump' | 'duck' | 'hurt' | 'caught'.
export function drawTurkey(ctx, x, y, runPhase, pose, opts) {
  const o = opts || {};
  const facing = o.facing === -1 ? -1 : 1;
  const scale = o.scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  if (pose === 'hurt') ctx.globalAlpha = 0.55 + 0.35 * Math.sin(runPhase * 20);

  const legSwing = pose === 'jump' ? 0.5 : Math.sin(runPhase) * 0.7;
  // Legs (behind body).
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(-6 + legSwing * 10, 20);
  ctx.moveTo(6, 8);
  ctx.lineTo(6 - legSwing * 10, 20);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = '#e8912d';
  ctx.fillRect(-11 + legSwing * 10, 19, 10, 3);
  ctx.fillRect(1 - legSwing * 10, 19, 10, 3);

  // Tail fan: five feathers behind the body.
  const tailColors = PALETTE.turkeyTail;
  for (let i = -2; i <= 2; i++) {
    const ang = -Math.PI / 2 + i * 0.42 + (pose === 'run' ? Math.sin(runPhase) * 0.04 : 0);
    const len = 34 - Math.abs(i) * 4;
    ctx.save();
    ctx.translate(-16, -6);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = tailColors[(i + 2) % tailColors.length];
    ctx.beginPath();
    ctx.ellipse(0, -len / 2, 7, len / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e3c2';
    ctx.beginPath();
    ctx.ellipse(0, -len + 6, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  const bodySquash = pose === 'duck' ? 0.82 : 1;
  ctx.save();
  ctx.scale(1, bodySquash);
  ellipse(ctx, 0, 0, 26, 20, PALETTE.turkeyBody);
  ellipse(ctx, 4, 6, 17, 12, PALETTE.turkeyBelly);
  // Wing.
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(pose === 'jump' ? -0.9 : Math.sin(runPhase) * 0.15);
  ellipse(ctx, 0, 0, 15, 9, PALETTE.turkeyWing);
  ctx.restore();
  ctx.restore();

  // Head.
  const headY = pose === 'duck' ? -14 : -22;
  circle(ctx, 16, headY, 10, PALETTE.turkeyBody);
  // Beak.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(24, headY - 2);
  ctx.lineTo(34, headY + 2);
  ctx.lineTo(24, headY + 5);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ellipse(ctx, 25, headY + 7, 3.5, 6, PALETTE.wattle);
  // Eye.
  circle(ctx, 19, headY - 3, 3.2, '#ffffff');
  circle(ctx, 20, headY - 3, 1.6, '#1a1a1a');
  // Snood.
  ctx.strokeStyle = PALETTE.wattle;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, headY - 6);
  ctx.quadraticCurveTo(30, headY - 2, 27, headY + 1);
  ctx.stroke();

  ctx.restore();
}

// Farmer Bram — the chaser. pose: 'run' | 'search' | 'corner' | 'win'.
export function drawFarmer(ctx, x, y, runPhase, pose) {
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(runPhase) * 0.8;
  // Legs.
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.lineTo(-4 + swing * 12, 24);
  ctx.moveTo(4, 6);
  ctx.lineTo(4 - swing * 12, 24);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-9 + swing * 12, 23, 11, 5);
  ctx.fillRect(-1 - swing * 12, 23, 11, 5);

  // Body: plaid shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-14, -22, 28, 30);
  ctx.strokeStyle = '#7e241b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -12); ctx.lineTo(14, -12);
  ctx.moveTo(-14, -2); ctx.lineTo(14, -2);
  ctx.moveTo(-4, -22); ctx.lineTo(-4, 8);
  ctx.moveTo(6, -22); ctx.lineTo(6, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-12, -6, 24, 16);
  ctx.fillStyle = '#f4c20d';
  ctx.fillRect(-8, -4, 4, 4);
  ctx.fillRect(4, -4, 4, 4);

  // Arms: one holds the net, the other pumps (or shades eyes when searching).
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 6;
  if (pose === 'search') {
    ctx.beginPath();
    ctx.moveTo(10, -16);
    ctx.lineTo(20, -30);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(10, -16);
    ctx.lineTo(20, -16 + swing * 8);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-12, -16);
  ctx.lineTo(-22, -10 - swing * 8);
  ctx.stroke();
  // Net in the left hand.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, -10 - swing * 8);
  ctx.lineTo(-34, -26);
  ctx.stroke();
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-38, -30, 10, 8, -0.4, 0, Math.PI * 2);
  ctx.stroke();

  // Head.
  circle(ctx, 0, -32, 11, PALETTE.farmerSkin);
  // Angry eyebrows.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-7, -36); ctx.lineTo(-2, -33);
  ctx.moveTo(7, -36); ctx.lineTo(2, -33);
  ctx.stroke();
  // Eyes.
  circle(ctx, -4, -32, 1.8, '#1a1a1a');
  circle(ctx, 5, -32, 1.8, '#1a1a1a');
  // Mustache.
  ctx.strokeStyle = '#6e4520';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, -26);
  ctx.quadraticCurveTo(0, -23, 5, -26);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -40, 17, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -43, 10, 6, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-10, -43, 20, 2.5);

  ctx.restore();
}

export function drawHay(ctx, x, groundY, s) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s || 1, s || 1);
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-30, -34, 0, -36);
  ctx.quadraticCurveTo(30, -34, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a13a';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 10, -4);
    ctx.quadraticCurveTo(i * 12, -20, i * 8, -32);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFence(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(-4, -52, 8, 52);
  ctx.fillRect(34, -52, 8, 52);
  ctx.fillRect(-10, -46, 56, 7);
  ctx.fillRect(-10, -28, 56, 7);
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-10, -46, 56, 2);
  ctx.restore();
}

// A kitchen oven with fire in its window. w/h are the box size.
export function drawOven(ctx, x, groundY, w, h, t) {
  ctx.save();
  ctx.translate(x, groundY - h);
  ctx.fillStyle = PALETTE.oven;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#222222';
  ctx.fillRect(8, 14, w - 16, h - 26);
  // Fire glow.
  const flick = Math.sin(t * 9 + x) * 3;
  ctx.fillStyle = PALETTE.fire[0];
  ctx.beginPath();
  ctx.moveTo(16, h - 16);
  ctx.quadraticCurveTo(22 + flick, h - 46, 30, h - 30);
  ctx.quadraticCurveTo(36, h - 48, 42, h - 26);
  ctx.quadraticCurveTo(48 + flick, h - 40, 54, h - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fire[2];
  ctx.beginPath();
  ctx.ellipse(w / 2, h - 18, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Door handle + knobs.
  ctx.fillStyle = '#9aa5b1';
  ctx.fillRect(10, 4, w - 20, 5);
  ctx.fillStyle = '#d7dee8';
  circle(ctx, 16, h - 8, 3, '#d7dee8');
  circle(ctx, w - 16, h - 8, 3, '#d7dee8');
  ctx.restore();
}

export function drawKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -6);
  ctx.lineTo(7, 6);
  ctx.lineTo(0, 12);
  ctx.lineTo(-7, 6);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 12, 10, 14);
  ctx.fillStyle = '#d7dee8';
  ctx.fillRect(-7, 9, 14, 3);
  ctx.restore();
}

export function drawCorn(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4 + x) * 3);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4 - 2, -10);
    ctx.lineTo(i * 4 - 2, 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#7d9c3f';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.quadraticCurveTo(-12, 18, -4, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPumpkin(ctx, x, groundY, r) {
  ctx.save();
  ctx.translate(x, groundY - r);
  ctx.fillStyle = '#e67e22';
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c85a10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.5, r * 0.85, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7d9c3f';
  ctx.fillRect(-2, -r * 0.85 - 6, 5, 8);
  ctx.restore();
}

// Forest gate the turkey escapes through at the end of stage 2.
export function drawGate(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-8, -150, 14, 150);
  ctx.fillRect(58, -150, 14, 150);
  ctx.fillStyle = '#7a4a21';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-6, -146 + i * 28, 74, 10);
  }
  ctx.fillStyle = '#2f7d32';
  ctx.beginPath();
  ctx.moveTo(30, -168);
  ctx.lineTo(52, -150);
  ctx.lineTo(8, -150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HUTAN', 30, -172);
  ctx.restore();
}
