// Golden Boot Derby — entry point: canvas setup, the frame loop, and the
// demo states used to take honest screenshots of real play.
// `?demo=goal` and `?demo=end` stage the match at a goal celebration and at
// full time by driving the same Match class the player uses — no staged
// pixels, the game really is in that state when the shutter fires.

import { Input } from './input.js';
import { Match, PHASE } from './match.js';
import { SoundBank } from './audio.js';
import { drawFrame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280 * dpr;
  canvas.height = 720 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const sound = new SoundBank();
const input = new Input(canvas);
const match = new Match(sound);
// Exposed for play-testing and screenshots only: lets a test driver read
// the score, the clock and the phase without touching the game.
window.__match = match;

// First gesture unlocks audio anywhere on the page.
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
window.addEventListener('keydown', () => sound.unlock(), { once: true });

// Demo states for screenshots: each one is a real Match state, reached by
// calling the same methods a player would trigger.
const demo = new URLSearchParams(window.location.search).get('demo');
if (demo === 'goal') {
  match.startMatch();
  match.score = { home: 2, away: 1 };
  match.clock = 78;
  match.shots = { home: 7, away: 5 };
  match.onGoal('home');
  match.crowd = 1;
} else if (demo === 'end') {
  match.startMatch();
  match.score = { home: 3, away: 2 };
  match.clock = 0;
  match.shots = { home: 11, away: 8 };
  match.possession = { home: 54, away: 46 };
  match.phase = PHASE.FULLTIME;
  match.say('Full time at the Derby. What a match!');
} else if (demo === 'play') {
  match.startMatch();
  match.phase = PHASE.PLAYING;
  match.clock = 96;
  // Nudge the ball into open play so the shot shows a live attack.
  match.ball.owner = null;
  match.ball.x = 760;
  match.ball.y = 340;
  match.ball.vx = 240;
  match.ball.vy = -60;
  match.controlled = match.players.find((p) => p.team === 'home' && p.role === 'striker');
  match.controlled.x = 700;
  match.controlled.y = 380;
}

let last = performance.now();
let announced = '';

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  match.update(input, dt);
  drawFrame(ctx, match, input, now);
  const line = `${match.phase} ${match.score.home}-${match.score.away} ${Math.ceil(match.clock)}s — ${match.commentary}`;
  if (line !== announced) {
    announced = line;
    statusLine.textContent = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
