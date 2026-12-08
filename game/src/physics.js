// Golden Boot Derby — ball and player movement, collisions and goals.
// Pure geometry and numbers: no rendering, no sound, no match state. The
// pitch is a rectangle with two goal mouths cut into its short sides; the
// ball bounces off every wall except through a mouth, where it is a goal.

import { PITCH, BALL, PLAYER } from './config.js';

export function pitchBounds() {
  return {
    left: FIELD.left,
    right: FIELD.right,
    top: FIELD.top,
    bottom: FIELD.bottom,
  };
}

// The playable rectangle, derived once so every module agrees on it.
export const FIELD = {
  left: PITCH.marginX,
  top: PITCH.marginY,
  right: PITCH.marginX + (PITCH.width - PITCH.marginX * 2),
  bottom: PITCH.marginY + (PITCH.height - PITCH.marginY * 2),
};
FIELD.centerX = (FIELD.left + FIELD.right) / 2;
FIELD.centerY = (FIELD.top + FIELD.bottom) / 2;
FIELD.width = FIELD.right - FIELD.left;
FIELD.height = FIELD.bottom - FIELD.top;

export function goalMouthY() {
  return {
    top: FIELD.centerY - PITCH.goalHalfHeight,
    bottom: FIELD.centerY + PITCH.goalHalfHeight,
  };
}

// Move the ball one step, bounce it off the walls, and report a goal when
// it crosses a line inside the mouth. Returns 'home', 'away' or null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  const mouth = goalMouthY();
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;

  // Left line: the away team's goal, so a ball crossing it scores for home.
  if (ball.x - BALL.radius < FIELD.left - PITCH.goalDepth) {
    if (inMouth) return 'home';
    ball.x = FIELD.left - PITCH.goalDepth + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL.radius > FIELD.right + PITCH.goalDepth) {
    if (inMouth) return 'away';
    ball.x = FIELD.right + PITCH.goalDepth - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  // Inside a goal mouth the ball is caught by the net and slowed.
  if (inMouth && (ball.x < FIELD.left || ball.x > FIELD.right)) {
    ball.vx *= BALL.netDamping;
    ball.vy *= BALL.netDamping;
  }
  if (ball.y - BALL.radius < FIELD.top) {
    ball.y = FIELD.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y + BALL.radius > FIELD.bottom) {
    ball.y = FIELD.bottom + BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  return null;
}

// Push a player back inside the pitch and the goal areas.
export function clampPlayer(player) {
  const r = PLAYER.radius;
  player.x = Math.max(FIELD.left - PITCH.goalDepth + r, Math.min(FIELD.right + PITCH.goalDepth - r, player.x));
  player.y = Math.max(FIELD.top + r, Math.min(FIELD.bottom - r, player.y));
}

// Keep two players from overlapping: push each half the overlap apart.
export function separatePlayers(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius * 2 - 2;
  if (dist === 0 || dist >= min) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
}

// Nudge the ball out of a player it overlaps, and report the touch.
export function collidePlayerBall(player, ball) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius + BALL.radius;
  if (dist >= min || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = player.x + nx * min;
  ball.y = player.y + ny * min;
  // The ball inherits a little of the player's motion on contact.
  ball.vx += player.vx * 0.35;
  ball.vy += player.vy * 0.35;
  return true;
}

// Kick the ball from a point in a direction, with a little spread so two
// identical kicks never look identical.
export function kickBall(ball, fromX, fromY, angle, speed) {
  const spread = (Math.random() - 0.5) * 0.06;
  ball.vx = Math.cos(angle + spread) * speed;
  ball.vy = Math.sin(angle + spread) * speed;
  ball.x = fromX + Math.cos(angle) * (PLAYER.radius + BALL.radius + 2);
  ball.y = fromY + Math.sin(angle) * (PLAYER.radius + BALL.radius + 2);
  ball.lastTouch = null;
}
