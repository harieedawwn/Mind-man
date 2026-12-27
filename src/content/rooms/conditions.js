// Conditions a job may carry. Each changes the light and one rule. core/level.js picks them, core/rooms.js and the view obey them.
export const CONDITIONS = {
  /** Every torch is out: he sees by a small light of his own. Rule: what lies in the dark is worth more. */
  blackout: { id: 'blackout', name: 'Blackout', torches: false, worth: 1.5 },
  /** Corridors are dark. Rule: from time to time the guards of two rooms he cannot see trade places. */
  patrol: { id: 'patrol', name: 'Patrol change', corridorTorches: false, every: 35, away: 20 },
};
/** Out of 100 jobs: how many carry each, or both. The rest carry none. */
export const CHANCES = { blackout: 15, patrol: 20, both: 5 };
