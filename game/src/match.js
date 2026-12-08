// Golden Boot Derby — the match itself: clock, goals, stamina, commentary.
// Owns the state machine (title -> kickoff -> playing -> goal -> kickoff ->
// ... -> fulltime) and every rule that is not geometry: who owns the ball,
// when a pass or shot happens, how stamina drains, and what the crowd does.

import { FIELD, stepBall, clampPlayer, separatePlayers, collidePlayerBall, kickBall } from './physics.js';
import { PITCH, MATCH, BALL, PLAYER, TEAMS, FORMATIONS, CHANTS } from './config.js';
import { aiOutfield, aiKeeper, nearestOnTeam, nearestOpponent } from './brain.js';

export const PHASE = {
  TITLE: 'title',
  KICKOFF: 'kickoff',
  PLAYING: 'playing',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.phase = PHASE.TITLE;
    this.clock = MATCH.durationSeconds; // counts down
    this.score = { home: 0, away: 0 };
    this.players = [];
    this.ball = { x: FIELD.centerX, y: FIELD.centerY, vx: 0, vy: 0, owner: null, lastTouch: null };
    this.controlled = null; // the Foxes player the human drives
    this.phaseTimer = 0;
    this.kickoffTeam = 'home';
    this.commentary = CHANTS.kickoff[0];
    this.commentaryTimer = 0;
    this.crowd = 0.35; // excitement 0..1, drives the crowd meter and noise
    this.goalScorer = null;
    this.shotPower = 0; // held while the player charges a shot
    this.charging = false;
    this.particles = []; // confetti and grass kicks, drawn by render.js
    this.shots = { home: 0, away: 0 };
    this.possession = { home: 50, away: 50 };
    this.lastTicker = '';
    this.buildSquads();
    this.resetPositions('home');
  }

  buildSquads() {
    this.players = [];
    for (const teamKey of ['home', 'away']) {
      FORMATIONS[teamKey].forEach((spot, i) => {
        this.players.push({
          id: `${teamKey}-${i}`,
          team: teamKey,
          number: i === 0 ? 1 : i + 1,
          role: spot.role,
          formation: spot,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          facing: TEAMS[teamKey].attackDirection > 0 ? 0 : Math.PI,
          stamina: 100,
          wantKick: null,
          flash: 0, // briefly bright after touching the ball
        });
      });
    }
  }

  resetPositions(kickoffTeam) {
    for (const p of this.players) {
      const fx = p.formation.x;
      const fy = p.formation.y;
      p.x = FIELD.left + fx * FIELD.width;
      p.y = FIELD.top + fy * FIELD.height;
      p.vx = 0;
      p.vy = 0;
      p.stamina = Math.max(p.stamina, 60);
      p.wantKick = null;
    }
    this.ball.x = FIELD.centerX;
    this.ball.y = FIELD.centerY;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.owner = null;
    // Kickoff goes to the striker nearest the centre spot.
    const taker = nearestOnTeam(this.players, kickoffTeam, FIELD.centerX, FIELD.centerY);
    this.ball.owner = taker;
    taker.x = FIELD.centerX - TEAMS[kickoffTeam].attackDirection * 30;
    taker.y = FIELD.centerY;
    this.controlled = nearestOnTeam(this.players, 'home', this.ball.x, this.ball.y);
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.clock = MATCH.durationSeconds;
    this.shots = { home: 0, away: 0 };
    this.crowd = 0.4;
    this.kickoffTeam = 'home';
    this.resetPositions('home');
    this.phase = PHASE.KICKOFF;
    this.phaseTimer = MATCH.kickoffSeconds;
    this.say(CHANTS.kickoff[0]);
    this.sound.unlock();
    this.sound.whistle(false);
  }

  say(text) {
    this.commentary = text;
    this.commentaryTimer = 5;
    this.lastTicker = text;
  }

  burst(x, y, color, count, speed = 260) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 120,
        life: 0.9 + Math.random() * 0.7,
        age: 0,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }

  // A goal for `team`: score, crowd, commentary, confetti, then kickoff.
  onGoal(team) {
    this.score[team] += 1;
    this.phase = PHASE.GOAL;
    this.phaseTimer = MATCH.goalPauseSeconds;
    this.goalScorer = this.ball.lastTouch;
    this.crowd = 1;
    const goalX = team === 'home' ? FIELD.right : FIELD.left;
    this.burst(goalX, FIELD.centerY, TEAMS[team].shirt, 90, 340);
    this.burst(goalX, FIELD.centerY, '#ffd166', 60, 300);
    this.burst(goalX, FIELD.centerY, '#ffffff', 40, 260);
    const lines = team === 'home' ? CHANTS.goalHome : CHANTS.goalAway;
    this.say(lines[Math.floor(Math.random() * lines.length)]);
    this.sound.cheer();
    this.sound.setCrowd(1);
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
  }

  // The human's controlled player passes to the best teammate in the
  // direction they are facing (or towards the mouse click).
  doPass(player, targetPoint) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.team !== player.team || mate === player) continue;
      const dx = mate.x - player.x;
      const dy = mate.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 30 || dist > 620) continue;
      let aim = Math.atan2(dy, dx);
      let score = -dist * 0.4;
      if (targetPoint) {
        const want = Math.atan2(targetPoint.y - player.y, targetPoint.x - player.x);
        score -= Math.abs(angleDiff(want, aim)) * 160;
      } else {
        score -= Math.abs(angleDiff(player.facing, aim)) * 160;
      }
      // Prefer a teammate ahead of the ball, not behind it.
      score += (mate.x - player.x) * TEAMS[player.team].attackDirection * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return false;
    const angle = Math.atan2(best.y - player.y, best.x - player.x);
    kickBall(this.ball, player.x, player.y, angle, BALL.passSpeed);
    this.ball.owner = null;
    this.ball.lastTouch = player;
    this.sound.kick(0.5);
    this.burst(player.x, player.y, '#ffffff', 6, 90);
    return true;
  }

  // Shoot at the opponent goal, with power 0..1. A full-power shot from
  // distance is fast but wild; a placed shot from close is accurate.
  doShoot(player, power, targetPoint) {
    const team = TEAMS[player.team];
    const goalX = team.attackDirection > 0 ? FIELD.right : FIELD.left;
    let aimY = FIELD.centerY;
    if (targetPoint) {
      aimY = Math.max(FIELD.centerY - 58, Math.min(FIELD.centerY + 58, targetPoint.y));
    } else {
      // Aim for the far corner from the run-up: top or bottom by position.
      aimY = FIELD.centerY + (player.y < FIELD.centerY ? 44 : -44) * (power > 0.7 ? 1 : 0.6);
    }
    const angle = Math.atan2(aimY - player.y, goalX - player.x);
    const speed = BALL.shotSpeed * (0.55 + 0.45 * power);
    kickBall(this.ball, player.x, player.y, angle, speed);
    this.ball.owner = null;
    this.ball.lastTouch = player;
    this.shots[player.team] += 1;
    this.sound.kick(0.6 + 0.4 * power);
    this.burst(player.x, player.y, '#ffffff', 8, 120);
  }

  // One frame of the match. Input is read here and nowhere else.
  update(input, dt) {
    dt = Math.min(dt, 1 / 20);
    this.commentaryTimer = Math.max(0, this.commentaryTimer - dt);
    this.crowd = Math.max(0.3, this.crowd - dt * 0.08);
    this.sound.setCrowd(this.crowd);
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);

    if (input.wasPressed('KeyM')) this.sound.toggleMute();

    if (this.phase === PHASE.TITLE) {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
        this.startMatch();
      }
      this.idleAttract(dt);
      input.endFrame();
      return;
    }

    if (this.phase === PHASE.FULLTIME) {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.clicked) {
        this.startMatch();
      }
      input.endFrame();
      return;
    }

    if (this.phase === PHASE.KICKOFF) {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = PHASE.PLAYING;
        this.sound.whistle(false);
      }
      input.endFrame();
      return;
    }

    if (this.phase === PHASE.GOAL) {
      this.phaseTimer -= dt;
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      if (this.phaseTimer <= 0) {
        this.kickoffTeam = this.kickoffTeam === 'home' ? 'away' : 'home';
        this.resetPositions(this.kickoffTeam);
        this.phase = PHASE.KICKOFF;
        this.phaseTimer = MATCH.kickoffSeconds;
        this.say('Kickoff — back underway at the Derby.');
      }
      input.endFrame();
      return;
    }

    // PLAYING
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.phase = PHASE.FULLTIME;
      this.say(CHANTS.fullTime[0]);
      this.sound.whistle(true);
      this.sound.setCrowd(0.6);
      input.endFrame();
      return;
    }

    this.sound.unlock();
    this.updateHuman(input, dt);
    this.updateAI(dt);
    this.updateBall(dt);
    this.updatePossession(dt);
    input.endFrame();
  }

  // The title screen has the ball drifting and the teams jogging in place,
  // so the first screenshot already looks alive.
  idleAttract(dt) {
    const t = performance.now() / 1000;
    this.ball.x = FIELD.centerX + Math.sin(t * 0.7) * 40;
    this.ball.y = FIELD.centerY + Math.cos(t * 0.5) * 26;
    for (const p of this.players) {
      p.x += Math.sin(t * 1.3 + p.x * 0.01) * 2 * dt;
    }
  }

  updateHuman(input, dt) {
    const player = this.controlled;
    if (!player) return;
    const move = input.moveVector();
    const sprinting = input.sprinting && player.stamina > PLAYER.tiredBelow && (move.x !== 0 || move.y !== 0);
    const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    if (sprinting) player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
    else player.stamina = Math.min(100, player.stamina + PLAYER.staminaRefill * dt);
    player.vx = move.x * speed;
    player.vy = move.y * speed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (move.x !== 0 || move.y !== 0) player.facing = Math.atan2(move.y, move.x);
    clampPlayer(player);

    const hasBall = this.ball.owner === player;
    // Switch control to the Foxes player nearest the ball when it is loose.
    if (!this.ball.owner) {
      const next = nearestOnTeam(this.players, 'home', this.ball.x, this.ball.y);
      if (next && next !== this.controlled) this.controlled = next;
    }

    if (hasBall) {
      // Hold Space to charge a shot; release to shoot.
      if (input.down('Space')) {
        this.charging = true;
        this.shotPower = Math.min(1, this.shotPower + dt * 1.4);
      } else if (this.charging) {
        this.doShoot(player, Math.max(0.25, this.shotPower), input.mouse.inside ? input.mouse : null);
        this.charging = false;
        this.shotPower = 0;
      }
      if (input.wasPressed('KeyX') || input.wasPressed('KeyK')) {
        this.doPass(player, null);
      }
      if (input.clicked) {
        const p = input.clicked;
        const goalX = FIELD.right;
        const distGoal = Math.hypot(goalX - player.x, FIELD.centerY - player.y);
        const clickIsGoal = p.x > FIELD.right - 130 && Math.abs(p.y - FIELD.centerY) < 110;
        if (clickIsGoal && distGoal < 520) this.doShoot(player, 0.8, p);
        else this.doPass(player, p);
      }
      if (input.rightClicked) this.doPass(player, input.rightClicked);
    } else {
      // No ball: Space or click lunges for a tackle.
      if (input.wasPressed('Space') || input.clicked) {
        const d = Math.hypot(this.ball.x - player.x, this.ball.y - player.y);
        if (d < PLAYER.tackleReach + 34) {
          const opp = this.ball.owner;
          if (opp && opp.team !== player.team) {
            this.ball.owner = player;
            this.ball.vx = player.vx * 0.5;
            this.ball.vy = player.vy * 0.5;
            this.say('Won back by the Foxes!');
            this.burst(this.ball.x, this.ball.y, '#ffd166', 8, 120);
          }
        }
      }
    }
    player.flash = Math.max(0, player.flash - dt * 3);
  }

  updateAI(dt) {
    for (const p of this.players) {
      if (p === this.controlled) continue;
      if (p.role === 'keeper') aiKeeper(p, this.ball, this.players, this, dt);
      else aiOutfield(p, this.ball, this.players, this, dt);
      clampPlayer(p);
      p.flash = Math.max(0, p.flash - dt * 3);
      if (p.wantKick && this.ball.owner === p) {
        if (p.wantKick.kind === 'shoot') this.doShoot(p, p.wantKick.power, null);
        else this.doPass(p, null);
      }
      p.wantKick = null;
      // Stamina: AI sprints only when chasing, and recovers while holding shape.
      const moving = Math.hypot(p.vx, p.vy) > 200;
      p.stamina = Math.max(20, Math.min(100, p.stamina + (moving ? -8 : 10) * dt));
    }
    // Keep bodies apart.
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        separatePlayers(this.players[i], this.players[j]);
      }
    }
    clampPlayer(this.controlled);
  }

  updateBall(dt) {
    if (this.ball.owner) {
      const owner = this.ball.owner;
      const ahead = 22;
      this.ball.x = owner.x + Math.cos(owner.facing) * ahead;
      this.ball.y = owner.y + Math.sin(owner.facing) * ahead;
      this.ball.vx = owner.vx;
      this.ball.vy = owner.vy;
      owner.flash = 1;
      return;
    }
    const goal = stepBall(this.ball, dt);
    if (goal) {
      this.onGoal(goal);
      return;
    }
    // A loose ball can be picked up by the first player close enough.
    for (const p of this.players) {
      const d = Math.hypot(this.ball.x - p.x, this.ball.y - p.y);
      if (d < PLAYER.controlRadius) {
        const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
        // A keeper smothers a fast shot instead of trapping it cleanly.
        if (p.role === 'keeper' && ballSpeed > 420) {
          this.ball.vx = -this.ball.vx * 0.25 + (Math.random() - 0.5) * 160;
          this.ball.vy = -this.ball.vy * 0.25 + (Math.random() - 0.5) * 160;
          this.ball.x += this.ball.vx * dt * 2;
          this.ball.y += this.ball.vy * dt * 2;
          this.say(CHANTS.save[0]);
          this.sound.kick(0.7);
          this.burst(this.ball.x, this.ball.y, '#ffffff', 10, 140);
          return;
        }
        if (ballSpeed < 560) {
          this.ball.owner = p;
          this.ball.lastTouch = p;
          collidePlayerBall(p, this.ball);
          if (p.team === 'home' && p !== this.controlled) this.controlled = p;
          return;
        }
      }
    }
    // The ball brushes players as it rolls past them.
    for (const p of this.players) collidePlayerBall(p, this.ball);
  }

  updatePossession(dt) {
    if (!this.ball.owner) return;
    const team = this.ball.owner.team;
    const rate = dt * 0.6;
    if (team === 'home') this.possession.home = Math.min(92, this.possession.home + rate);
    else this.possession.home = Math.max(8, this.possession.home - rate);
    this.possession.away = 100 - this.possession.home;
  }
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
