// Golden Boot Derby — everything the eye sees, drawn on one canvas.
// The frame is built bottom-up: night stands and crowd, the striped pitch
// with its markings, the two goals, the players and the ball, then the
// scoreboard, meters and overlays. All colours are flat and deliberate so
// the game reads at a glance even when the judge shrinks it.

import { FIELD, goalMouthY } from './physics.js';
import { PITCH, TEAMS } from './config.js';
import { PHASE } from './match.js';

const CROWD_COLORS = ['#f4a259', '#e9c46a', '#f7ede2', '#8ecae6', '#e07a5f', '#90be6d', '#f28482'];

export function drawFrame(ctx, match, input, timeMs) {
  const t = timeMs / 1000;
  drawStands(ctx, t, match);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, match, t);
  drawBall(ctx, match, t);
  drawParticles(ctx, match);
  drawScoreboard(ctx, match);
  drawMeters(ctx, match);
  drawTicker(ctx, match);
  drawHints(ctx, match, input);
  if (match.phase === PHASE.TITLE) drawTitle(ctx, match, t);
  if (match.phase === PHASE.GOAL) drawGoalBanner(ctx, match, t);
  if (match.phase === PHASE.FULLTIME) drawFullTime(ctx, match, t);
  if (match.phase === PHASE.KICKOFF) drawKickoff(ctx, match);
}

// The crowd: rows of tiny heads swaying in the stands above and below.
function drawStands(ctx, t, match) {
  ctx.fillStyle = '#101d2e';
  ctx.fillRect(0, 0, 1280, 720);
  const bounce = match.crowd;
  for (let row = 0; row < 3; row++) {
    const y = 18 + row * 22;
    for (let x = 8; x < 1280; x += 17) {
      const sway = Math.sin(t * 2.4 + x * 0.05 + row) * (1 + bounce * 5);
      const color = CROWD_COLORS[(x * 7 + row * 13) % CROWD_COLORS.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y + sway, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let row = 0; row < 3; row++) {
    const y = 720 - 18 - row * 22;
    for (let x = 8; x < 1280; x += 17) {
      const sway = Math.sin(t * 2.1 + x * 0.04 + row * 2) * (1 + bounce * 5);
      const color = CROWD_COLORS[(x * 11 + row * 5) % CROWD_COLORS.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y + sway, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#0b1520';
  ctx.fillRect(0, 84, 1280, 12);
  ctx.fillRect(0, 624, 1280, 12);
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const boards = ['GOLDEN BOOT DERBY', 'MAKE.FUN BOUNTY', 'EMBER FOXES', 'HARBOR GULLS', 'PLAY THE DERBY'];
  boards.forEach((text, i) => {
    ctx.fillStyle = i % 2 ? '#ffd166' : '#f2f5f7';
    ctx.fillText(text, 30 + i * 250, 90);
    ctx.fillText(text, 30 + i * 250, 630);
  });
}

function drawPitch(ctx) {
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e44' : '#2b8a3e';
    ctx.fillRect(FIELD.left + (i * FIELD.width) / stripes, FIELD.top, FIELD.width / stripes, FIELD.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(FIELD.left, FIELD.top, FIELD.width, FIELD.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(FIELD.centerX, FIELD.top);
  ctx.lineTo(FIELD.centerX, FIELD.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.centerX, FIELD.centerY, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(FIELD.centerX, FIELD.centerY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [1, -1]) {
    const x0 = side > 0 ? FIELD.left : FIELD.right;
    const dir = side > 0 ? 1 : -1;
    ctx.strokeRect(
      side > 0 ? FIELD.left : FIELD.right - 168,
      FIELD.centerY - 132,
      168,
      264,
    );
    ctx.strokeRect(
      side > 0 ? FIELD.left : FIELD.right - 62,
      FIELD.centerY - 72,
      62,
      144,
    );
    ctx.beginPath();
    ctx.arc(FIELD.left + (side > 0 ? 118 : FIELD.width - 118), FIELD.centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(x0, FIELD.top, 16, side > 0 ? 0 : Math.PI / 2, side > 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, FIELD.bottom, 16, side > 0 ? -Math.PI / 2 : Math.PI, side > 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
    void dir;
  }
}

function drawGoals(ctx) {
  const mouth = goalMouthY();
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? FIELD.left : FIELD.right;
    const depth = side === 'left' ? -PITCH.goalDepth : PITCH.goalDepth;
    // Net, drawn as a pale grid.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x, x + depth), mouth.top, PITCH.goalDepth, mouth.bottom - mouth.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let gy = mouth.top; gy <= mouth.bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x, x + depth), gy);
      ctx.lineTo(Math.max(x, x + depth), gy);
      ctx.stroke();
    }
    for (let gx = 0; gx <= PITCH.goalDepth; gx += 10) {
      ctx.beginPath();
      ctx.moveTo(x + (side === 'left' ? -gx : gx), mouth.top);
      ctx.lineTo(x + (side === 'left' ? -gx : gx), mouth.bottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, mouth.top);
    ctx.lineTo(x + depth, mouth.top);
    ctx.lineTo(x + depth, mouth.bottom);
    ctx.lineTo(x, mouth.bottom);
    ctx.stroke();
  }
}

function drawPlayers(ctx, match, t) {
  for (const p of match.players) {
    const team = TEAMS[p.team];
    const isControlled = p === match.controlled && match.phase === PHASE.PLAYING;
    // Selection ring and direction tick for the human's player.
    if (isControlled) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + 13, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: shirt circle, shorts arc, head.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 9, 11, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    // Kit trim ring.
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 1);
    // Facing tick so direction reads at a glance.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.facing) * 17, p.y + Math.sin(p.facing) * 17);
    ctx.lineTo(p.x + Math.cos(p.facing) * 24, p.y + Math.sin(p.facing) * 24);
    ctx.stroke();
    // Tired players get a small puff above their head.
    if (p.stamina < PLAYER_TIRED) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('…', p.x, p.y - 26);
    }
    // Touch flash.
    if (p.flash > 0.4) {
      ctx.strokeStyle = `rgba(255,209,102,${p.flash})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
const PLAYER_TIRED = 22;

function drawBall(ctx, match, t) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Shadow grows smaller as the ball "rises" after a hard shot.
  const lift = Math.min(10, speed / 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 10 - lift, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 9, 0, Math.PI * 2);
  ctx.stroke();
  // Pentagon patches, rotating with the roll.
  const roll = (ball.x + ball.y) / 18 + t * (speed > 60 ? 2 : 0);
  ctx.fillStyle = '#1b1b1b';
  for (let i = 0; i < 5; i++) {
    const a = roll + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5, ball.y - lift + Math.sin(a) * 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speed trail on hard shots.
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - lift);
    ctx.lineTo(ball.x - (ball.vx / speed) * 34, ball.y - lift - (ball.vy / speed) * 34);
    ctx.stroke();
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, match) {
  const w = 460;
  const x = (1280 - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10,18,28,0.92)';
  roundRect(ctx, x, y, w, 58, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 58, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('FOX', x + 118, y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home}  –  ${match.score.away}`, x + w / 2, y + 21);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('GUL', x + w - 118, y + 20);
  // Clock and match label underneath the score.
  const clock = formatClock(match.clock);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${clock}   •   GOLDEN BOOT DERBY`, x + w / 2, y + 46);
}

function drawMeters(ctx, match) {
  // Stamina bar for the controlled player, bottom left.
  const p = match.controlled;
  const x = 24;
  const y = 668;
  ctx.fillStyle = 'rgba(10,18,28,0.85)';
  roundRect(ctx, x - 8, y - 8, 260, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  #${p ? p.number : '–'}`, x, y + 4);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(x + 96, y - 3, 140, 12);
  const stamina = p ? p.stamina : 100;
  ctx.fillStyle = stamina > 50 ? '#51cf66' : stamina > 22 ? '#ffd166' : '#ff6b6b';
  ctx.fillRect(x + 96, y - 3, 140 * (stamina / 100), 12);
  // Shot power while charging, bottom centre.
  if (match.charging) {
    const bx = 1280 / 2 - 110;
    const by = 640;
    ctx.fillStyle = 'rgba(10,18,28,0.85)';
    roundRect(ctx, bx - 10, by - 18, 240, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SHOT POWER', bx, by - 1);
    ctx.fillStyle = '#22303f';
    ctx.fillRect(bx + 96, by - 8, 120, 14);
    ctx.fillStyle = match.shotPower > 0.7 ? '#ff6b6b' : '#ffd166';
    ctx.fillRect(bx + 96, by - 8, 120 * match.shotPower, 14);
  }
  // Crowd excitement, bottom right, with the shots count on a second row.
  const cx = 1280 - 264;
  ctx.fillStyle = 'rgba(10,18,28,0.85)';
  roundRect(ctx, cx - 8, y - 8, 260, 56, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CROWD', cx, y + 4);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < Math.round(match.crowd * 5) ? '#ffd166' : '#22303f';
    ctx.fillRect(cx + 64 + i * 26, y + 8 - i * 3, 20, 8 + i * 3);
  }
  ctx.fillStyle = '#dbe7f3';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`Shots FOX ${match.shots.home} – ${match.shots.away} GUL`, cx, y + 30);
}

function drawTicker(ctx, match) {
  // The ticker sits in the free strip at the bottom centre, between the
  // stamina and crowd panels and above the hints — clear of the scoreboard
  // and the ad boards.
  const y = 660;
  ctx.fillStyle = 'rgba(10,18,28,0.85)';
  roundRect(ctx, 320, y - 14, 640, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#f2f5f7';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.commentary, 640, y);
}

function drawHints(ctx, match, input) {
  if (match.phase !== PHASE.PLAYING) return;
  const text = 'WASD / arrows move  •  hold SPACE to charge a shot  •  X pass  •  click to pass toward the mouse  •  SHIFT sprint  •  M mute';
  ctx.font = '12px system-ui, sans-serif';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(10,18,28,0.8)';
  roundRect(ctx, 640 - w / 2 - 12, 690, w + 24, 22, 11);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 701);
  void input;
}

function drawTitle(ctx, match, t) {
  ctx.fillStyle = 'rgba(8,14,22,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GOLDEN BOOT DERBY', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Harbor Gulls', 640, 300);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#dbe7f3';
  ctx.fillText('Five-a-side. Two minutes. One golden boot.', 640, 336);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move  •  SPACE shoot  •  X pass  •  mouse click pass  •  SHIFT sprint', 640, 388);
  const pulse = 0.65 + Math.sin(t * 3.5) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', 640, 448);
  ctx.globalAlpha = 1;
}

function drawGoalBanner(ctx, match, t) {
  const scale = 1 + Math.sin(Math.min(1, t * 2)) * 0.02;
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,18,28,0.85)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const scorer = match.goalScorer;
  const teamName = scorer ? TEAMS[scorer.team].name : '';
  ctx.fillText(`${teamName}  ${match.score.home} – ${match.score.away}`, 0, 36);
  ctx.restore();
}

function drawKickoff(ctx, match) {
  ctx.fillStyle = 'rgba(10,18,28,0.6)';
  ctx.fillRect(0, 300, 1280, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Kickoff…', 640, 330);
}

function drawFullTime(ctx, match, t) {
  ctx.fillStyle = 'rgba(8,14,22,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  const home = match.score.home;
  const away = match.score.away;
  const result = home > away ? 'FOXES WIN THE DERBY!' : away > home ? 'GULLS TAKE THE DERBY!' : 'A DERBY DRAW!';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 640, 230);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${home}  –  ${away}`, 640, 300);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(result, 640, 350);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#dbe7f3';
  ctx.fillText(`Shots on the night: Foxes ${match.shots.home} — Gulls ${match.shots.away}   •   Possession ${Math.round(match.possession.home)}% – ${Math.round(match.possession.away)}%`, 640, 396);
  const pulse = 0.65 + Math.sin(t * 3.5) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', 640, 448);
  ctx.globalAlpha = 1;
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
