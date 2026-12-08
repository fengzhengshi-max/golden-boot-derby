// Golden Boot Derby — the brains of every player the human does not control.
// Teammates hold a shape, push up when their side has the ball and drop back
// when it does not; opponents press the ball carrier, block the passing lane
// and shoot when the goal is open; keepers guard their line and dive at
// shots. Every decision is a steering target plus a speed, so the same code
// drives all ten outfield players.

import { FIELD } from './physics.js';
import { PLAYER, TEAMS } from './config.js';

// Where a player wants to stand when the ball is nowhere near them: their
// formation spot, shifted up the pitch when their team attacks.
export function formationPoint(player, formationSpot, ball) {
  const team = TEAMS[player.team];
  const hasBall = ball.owner && ball.owner.team === player.team;
  const shift = hasBall ? 0.07 : -0.03;
  const fx = Math.max(0.03, Math.min(0.97, formationSpot.x + team.attackDirection * shift));
  return {
    x: FIELD.left + fx * FIELD.width,
    y: FIELD.top + formationSpot.y * FIELD.height,
  };
}

// Steer a player towards a point at up to `speed`, storing velocity.
export function steerTowards(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facing = Math.atan2(dy, dx);
}

// The closest opponent to a point, used to pick a marker or a tackler.
export function nearestOpponent(players, team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team === team) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { player: best, distance: bestDist };
}

// One AI tick for an outfield player. `decide` is called with the player,
// the ball, all players and the match, and returns nothing: it moves the
// player and may set `player.wantKick` for the match to act on.
export function aiOutfield(player, ball, players, match, dt) {
  const team = TEAMS[player.team];
  const goalX = team.attackDirection > 0 ? FIELD.right : FIELD.left;
  const ownGoalX = team.attackDirection > 0 ? FIELD.left : FIELD.right;
  const speed = PLAYER.walkSpeed * 0.92;
  const ballLoose = !ball.owner;
  const myBall = ball.owner === player;
  const teamBall = ball.owner && ball.owner.team === player.team;

  if (myBall) {
    // Dribble up the pitch, veering away from the nearest opponent.
    const opp = nearestOpponent(players, player.team, player.x, player.y);
    let targetX = goalX;
    let targetY = FIELD.centerY + (player.y - FIELD.centerY) * 0.4;
    if (opp.player && opp.distance < 90) {
      const away = Math.atan2(player.y - opp.player.y, player.x - opp.player.x);
      targetX = player.x + Math.cos(away) * 120 + team.attackDirection * 80;
      targetY = player.y + Math.sin(away) * 120;
    }
    steerTowards(player, targetX, targetY, speed * 0.85, dt);
    // Shoot when close and the angle is decent; otherwise pass sideways.
    const distGoal = Math.hypot(goalX - player.x, FIELD.centerY - player.y);
    if (distGoal < 260 && Math.abs(player.y - FIELD.centerY) < 190) {
      player.wantKick = { kind: 'shoot', power: 0.85 };
    } else if (opp.player && opp.distance < 46 && Math.random() < dt * 2.2) {
      player.wantKick = { kind: 'pass' };
    }
    return;
  }

  if (ballLoose) {
    // The nearest player on each side chases; the rest hold shape.
    const chase = nearestOnTeam(players, player.team, ball.x, ball.y);
    if (chase === player) {
      steerTowards(player, ball.x, ball.y, speed, dt);
    } else {
      const spot = formationPoint(player, player.formation, ball);
      steerTowards(player, spot.x, spot.y, speed * 0.7, dt);
    }
    return;
  }

  if (teamBall) {
    // Support run: push into space ahead of the carrier, off the ball.
    const carrier = ball.owner;
    const spot = formationPoint(player, player.formation, ball);
    const aheadX = carrier.x + team.attackDirection * 110;
    const targetX = spot.x * 0.6 + aheadX * 0.4;
    const targetY = spot.y * 0.7 + carrier.y * 0.3;
    steerTowards(player, targetX, targetY, speed * 0.75, dt);
    return;
  }

  // Defending: the closest player presses the carrier, the rest goal-side.
  const presser = nearestOnTeam(players, player.team, ball.owner.x, ball.owner.y);
  if (presser === player) {
    steerTowards(player, ball.owner.x, ball.owner.y, speed, dt);
  } else {
    const spot = formationPoint(player, player.formation, ball);
    // Stay between the ball and our own goal.
    const gx = ownGoalX;
    const targetX = spot.x * 0.55 + (gx + (ball.x - gx) * 0.45) * 0.45;
    steerTowards(player, targetX, spot.y, speed * 0.7, dt);
  }
}

// The keeper shuffles along the goal line tracking the ball, and charges
// out when a loose ball rolls close to the box.
export function aiKeeper(player, ball, players, match, dt) {
  const team = TEAMS[player.team];
  const goalX = team.attackDirection > 0 ? FIELD.left : FIELD.right;
  const homeX = goalX + (team.attackDirection > 0 ? 26 : -26);
  const ballNear = Math.abs(ball.x - goalX) < 260 && Math.abs(ball.y - FIELD.centerY) < 200;
  if (!ball.owner && ballNear) {
    steerTowards(player, ball.x, ball.y, PLAYER.walkSpeed, dt);
    return;
  }
  const trackY = FIELD.centerY + (ball.y - FIELD.centerY) * 0.32;
  const clampedY = Math.max(FIELD.centerY - 58, Math.min(FIELD.centerY + 58, trackY));
  steerTowards(player, homeX, clampedY, PLAYER.walkSpeed * 0.9, dt);
}

export function nearestOnTeam(players, team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}
