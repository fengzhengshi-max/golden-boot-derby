// Golden Boot Derby — pitch, teams and tuning in one place.
// Every number here is a design choice, not a library default: the pitch is
// 1280x720 logical pixels, a match lasts two real minutes, and each side
// fields five players so the screen stays readable at a glance.

export const PITCH = {
  width: 1280,
  height: 720,
  // The green is drawn as alternating mowing stripes inside these margins.
  marginX: 56,
  marginY: 96,
  goalDepth: 34,
  goalHalfHeight: 62,
};

export const MATCH = {
  // Seconds of play in one match. The clock counts down from here.
  durationSeconds: 120,
  // Pause after a goal before the next kickoff, in seconds.
  goalPauseSeconds: 2.6,
  // Seconds the kickoff countdown shows before play resumes.
  kickoffSeconds: 1.2,
};

export const BALL = {
  radius: 9,
  friction: 0.985,
  maxSpeed: 980,
  // A shot leaves the foot faster than any dribble can carry it.
  shotSpeed: 760,
  passSpeed: 520,
  // The ball slows a little extra inside a goal mouth, like a net.
  netDamping: 0.86,
};

export const PLAYER = {
  radius: 17,
  walkSpeed: 235,
  sprintSpeed: 315,
  // Stamina is 0..100. Sprinting drains it, standing still refills it.
  staminaDrain: 26,
  staminaRefill: 15,
  // Below this stamina a player jogs instead of sprinting.
  tiredBelow: 22,
  tackleReach: 30,
  // How close the ball must be for a player to own it.
  controlRadius: 26,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    // Warm orange-red kit, dark shorts, white number.
    shirt: '#e8542f',
    shorts: '#3a2a22',
    socks: '#e8542f',
    trim: '#ffd166',
    attackDirection: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Harbor Gulls',
    short: 'GUL',
    // Deep teal kit, white shorts, yellow trim.
    shirt: '#1f7a8c',
    shorts: '#f2f5f7',
    socks: '#1f7a8c',
    trim: '#ffe066',
    attackDirection: -1, // attacks the left-hand goal
  },
};

// Five-a-side formations, given as fractions of the pitch the team attacks
// towards. x runs from the team's own goal (0) to the opponent goal (1).
export const FORMATIONS = {
  home: [
    { x: 0.08, y: 0.5, role: 'keeper' },
    { x: 0.3, y: 0.24, role: 'defender' },
    { x: 0.3, y: 0.76, role: 'defender' },
    { x: 0.58, y: 0.38, role: 'midfield' },
    { x: 0.62, y: 0.62, role: 'striker' },
  ],
  away: [
    { x: 0.92, y: 0.5, role: 'keeper' },
    { x: 0.7, y: 0.24, role: 'defender' },
    { x: 0.7, y: 0.76, role: 'defender' },
    { x: 0.42, y: 0.38, role: 'midfield' },
    { x: 0.38, y: 0.62, role: 'striker' },
  ],
};

// Crowd chants shown on the ticker after big moments.
export const CHANTS = {
  goalHome: ['FOXES! FOXES! FOXES!', 'What a strike from the Foxes!', 'The crowd is on its feet!'],
  goalAway: ['The Gulls silence the home crowd!', 'A cool finish from Harbor!', 'The away end erupts!'],
  save: ['What a save! The keeper read it all the way.'],
  post: ['Off the woodwork! Inches away!'],
  kickoff: ['Golden Boot Derby — two minutes, winner takes the night.'],
  fullTime: ['Full time at the Derby. What a match!'],
};
