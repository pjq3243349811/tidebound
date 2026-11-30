// Tidebound: shared simulation constants and visual palette.

export const VIEW = {
  width: 1280,
  height: 720
};

export const STEP = 1 / 60;

export const WORLD = {
  width: 5200,
  height: 5200,
  islandCount: 18
};

export const SHIP = {
  turnRate: 1.95,
  acceleration: 54,
  drag: 0.986,
  maxSpeed: 178,
  reverse: 52,
  hull: 100,
  crew: 18,
  hold: 42
};

export const CANNON = {
  range: 470,
  cooldown: 1.15,
  damage: 23,
  speed: 430
};

export const PALETTE = {
  deep: '#082c38',
  sea: '#0d5360',
  sea2: '#126b70',
  foam: '#8bc8b7',
  gold: '#e9b85d',
  paper: '#eadbb8',
  ink: '#173b3d',
  red: '#b94e42',
  white: '#f8f0dc',
  muted: '#9ab5aa',
  panel: 'rgba(5,25,32,.88)'
};

export const BEST_KEY = 'tidebound-best-v1';
