export interface StreakTier {
  minDays: number;
  multiplier: number;
}

export interface RankTier {
  level: number;
  minLifetimeCoins: number;
  title: string;
  badge: string;
}

export interface CosmeticItem {
  id: string;
  name: string;
  category: 'theme' | 'outfit' | 'racket' | 'shuttle' | 'title';
  price: number;
  description: string;
  accentColor: string;
}

export const ECONOMY_CONFIG = {
  // Core quest rewards (base coins before streak multiplier)
  exerciseCoins: 10,
  sessionClearBonus: 40,
  stepsCoins: 30,
  foodCoins: 60,
  weighInCoins: 10,
  measureCoins: 20,
  checkInCoins: 15,
  perfectDayBonus: 50,
  prBonus: 20,

  // Chest reward range when no cosmetic is rolled or all cosmetics owned
  chestMinCoins: 5,
  chestMaxCoins: 25,
  chestCosmeticChance: 0.35,

  // Boss rewards
  weeklyBossBonus: 100,
  weeklyBossThreshold: 0.8, // 80% of the week's quests completed
  finalBossBonus: 500,

  // Streak multiplier tiers (sorted descending by minDays when evaluated)
  streakMultipliers: [
    { minDays: 14, multiplier: 1.5 },
    { minDays: 7, multiplier: 1.25 },
    { minDays: 3, multiplier: 1.1 },
    { minDays: 0, multiplier: 1.0 },
  ] as StreakTier[],

  // Shop items & caps
  cheatMealTokenPrice: 1000,
  cheatMealCooldownDays: 7, // max 1 purchase or redemption per rolling 7 days
  streakShieldPrice: 300,
  maxStreakShields: 1,
  freeShieldIntervalDays: 7,

  // Plan & safety floors (never encourage extreme restriction)
  planTotalDays: 63,
  defaultStartDate: '2026-12-14',
  minKcalFloor: 2300,
  defaultProteinG: 170,
  defaultWaterL: 3,

  // Bad Day Mode: first N lifts + food quest
  badDayLiftCount: 2,

  // Badminton progression ranks
  ranks: [
    { level: 1, minLifetimeCoins: 0, title: 'Club Rookie', badge: '🏸' },
    { level: 2, minLifetimeCoins: 400, title: 'Club Regular', badge: '🎯' },
    { level: 3, minLifetimeCoins: 1000, title: 'District Contender', badge: '⚡' },
    { level: 4, minLifetimeCoins: 2000, title: 'State Challenger', badge: '🔥' },
    { level: 5, minLifetimeCoins: 3500, title: 'National Seed', badge: '💎' },
    { level: 6, minLifetimeCoins: 5500, title: 'International Ace', badge: '🌟' },
    { level: 7, minLifetimeCoins: 8000, title: 'World Champion', badge: '👑' },
  ] as RankTier[],
} as const;

export const COSMETICS_CATALOG: CosmeticItem[] = [
  // Themes
  {
    id: 'theme-arcade-navy',
    name: 'Arcade Navy',
    category: 'theme',
    price: 0,
    description: 'Deep navy base with neon cyan & magenta.',
    accentColor: '#22D3EE',
  },
  {
    id: 'theme-cyber-lime',
    name: 'Court Lime',
    category: 'theme',
    price: 350,
    description: 'High-voltage lime court lines & emerald glow.',
    accentColor: '#A3E635',
  },
  {
    id: 'theme-plasma-magenta',
    name: 'Plasma Smash',
    category: 'theme',
    price: 450,
    description: 'Electric magenta & violet championship aura.',
    accentColor: '#E879F9',
  },
  // Outfits
  {
    id: 'outfit-starter-jersey',
    name: 'Club Jersey',
    category: 'outfit',
    price: 0,
    description: 'Breathable navy match jersey.',
    accentColor: '#38BDF8',
  },
  {
    id: 'outfit-neon-tracksuit',
    name: 'Neon Tracksuit',
    category: 'outfit',
    price: 250,
    description: 'Reflective cyan-piped warm-up kit.',
    accentColor: '#22D3EE',
  },
  {
    id: 'outfit-gold-pro',
    name: 'Pro Tour Kit',
    category: 'outfit',
    price: 500,
    description: 'Championship gold-trimmed sleeveless kit.',
    accentColor: '#FACC15',
  },
  // Rackets
  {
    id: 'racket-carbon-lite',
    name: 'Carbon Lite',
    category: 'racket',
    price: 0,
    description: 'Balanced all-rounder graphite frame.',
    accentColor: '#94A3B8',
  },
  {
    id: 'racket-hyper-cyan',
    name: 'Hyperion Cyan',
    category: 'racket',
    price: 300,
    description: 'Head-heavy smash frame with neon strings.',
    accentColor: '#22D3EE',
  },
  {
    id: 'racket-dragon-magenta',
    name: 'Dragonfang Pro',
    category: 'racket',
    price: 600,
    description: 'Ultra-stiff tournament racket.',
    accentColor: '#E879F9',
  },
  // Shuttles
  {
    id: 'shuttle-nylon',
    name: 'Club Nylon',
    category: 'shuttle',
    price: 0,
    description: 'Reliable practice shuttlecock.',
    accentColor: '#CBD5E1',
  },
  {
    id: 'shuttle-feather-pro',
    name: 'Tourney Feather',
    category: 'shuttle',
    price: 200,
    description: 'Crisp flight goose-feather shuttle.',
    accentColor: '#A3E635',
  },
  {
    id: 'shuttle-neon-tracer',
    name: 'Neon Tracer',
    category: 'shuttle',
    price: 400,
    description: 'Glowing cyan LED night-court shuttle.',
    accentColor: '#22D3EE',
  },
  // Titles
  {
    id: 'title-iron-shuttler',
    name: 'Iron Shuttler',
    category: 'title',
    price: 150,
    description: 'Never skips the fundamentals.',
    accentColor: '#22D3EE',
  },
  {
    id: 'title-macro-sniper',
    name: 'Macro Sniper',
    category: 'title',
    price: 300,
    description: '170g protein locked in daily.',
    accentColor: '#A3E635',
  },
  {
    id: 'title-streak-guardian',
    name: 'Streak Guardian',
    category: 'title',
    price: 450,
    description: 'Shows up even on the hard days.',
    accentColor: '#E879F9',
  },
];
