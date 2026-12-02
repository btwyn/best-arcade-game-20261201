// VOIDLIGHT — config: field, timing, zones, enemies, quests, talents.
export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'voidlight-best-v1';
export const TALENT_KEY = 'voidlight-talent-v1';
export const RECORDS_KEY = 'voidlight-records-v1';

export const ZONES = [
  {
    name: 'NEON DOCK', short: 'DOCK', best: null,
    bg: ['#070b1a', '#0b1530'], accent: '#22e6ff', glow: '#22e6ff',
    timer: 75, storm: false,
    quests: [
      { id: 'salvage8', label: 'Salvage 8 orbs' },
      { id: 'unseen', label: 'Never be chased' },
      { id: 'stormlane', label: 'Ride the storm lane' },
    ],
  },
  {
    name: 'ASTEROID BELT', short: 'BELT', best: null,
    bg: ['#140f06', '#241a08'], accent: '#ffb02e', glow: '#ffb02e',
    timer: 80, storm: true,
    quests: [
      { id: 'hunters6', label: 'Destroy 6 hunters' },
      { id: 'dash3', label: 'Dash through 3 drones' },
      { id: 'salvage10', label: 'Salvage 10 orbs' },
    ],
  },
  {
    name: 'VOID STORM', short: 'STORM', best: null,
    bg: ['#170818', '#2a0e33'], accent: '#ff4fd8', glow: '#ff4fd8',
    timer: 85, storm: true,
    quests: [
      { id: 'stun4', label: 'Stun 4 drones with EMP' },
      { id: 'surge', label: 'Survive a storm surge' },
      { id: 'nohull', label: 'No hull lost in this zone' },
    ],
  },
  {
    name: 'THE CORE', short: 'CORE', best: null,
    bg: ['#1a0705', '#2e0d06'], accent: '#ff5a3c', glow: '#ff5a3c',
    timer: 90, storm: true,
    quests: [
      { id: 'wardens2', label: 'Destroy 2 wardens' },
      { id: 'clock60', label: 'Finish with 60s+ on the clock' },
      { id: 'score5000', label: 'Score 5,000+ this run' },
    ],
  },
];

export const ENEMY = {
  drifter: { hp: 1, speed: 70, radius: 16, score: 100, color: '#8ef6ff', label: 'DRIFTER' },
  hunter: { hp: 2, speed: 115, radius: 18, score: 150, color: '#ffb02e', label: 'HUNTER' },
  stalker: { hp: 2, speed: 135, radius: 15, score: 200, color: '#ff4fd8', label: 'STALKER' },
  warden: { hp: 3, speed: 60, radius: 22, score: 300, color: '#ff5a3c', label: 'WARDEN' },
};

// The 8 readable drone states — the enemy intent panel lists these in this order.
export const STATES = [
  'PATROL', 'HEARD', 'CHASING', 'LUNGE', 'SEARCHING', 'CORNERING', 'DISTRACTED', 'STUNNED',
];

export const TALENTS = [
  { id: 'hull', name: 'REINFORCED HULL', desc: '+1 hull next run' },
  { id: 'dash', name: 'LIGHT DASH', desc: 'Dash costs half stamina' },
  { id: 'salvage', name: 'MAGNET CORE', desc: 'Salvage worth +25%' },
];

export const PLAYER = {
  radius: 16, accel: 900, maxSpeed: 320, fireRate: 0.18, bulletSpeed: 560,
  dashCost: 35, dashSpeed: 720, dashTime: 0.16,
};
