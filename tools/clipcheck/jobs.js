// Every character with every motion it uses: the list that the clip check walks through.
import { ACTORS } from '../../src/actors/index.js';
import { GUARDS } from '../../src/rules.js';
import { TUNE } from '../../src/content/tuning.js';
const MOODS = ['curious', 'hunting', 'furious', 'shaken'];
const STATES = ['sleep', 'idle', 'walk', 'lock', 'commit', 'fire', 'rest', 'crash', 'broken'];

export function jobs(only) {
  const out = [];
  for (const def of Object.values(ACTORS)) {
    if (only && ![def.id, def.job, def.family].includes(only)) continue;
    if (def.takes) {
      for (const take in def.takes)
        for (const bag of [0, 900]) out.push({ id: def.id, name: `${take} bag ${bag}`, take, bag, r: TUNE.radius, strict: true });
      continue;
    }
    for (const st of STATES) {
      if (st === 'crash' && def.job !== 'ram') continue;
      const walking = st === 'walk';
      const v = walking ? 1.4 : st === 'fire' && def.job === 'ram' ? 8 : 0;
      out.push({
        id: def.id,
        name: st,
        state: { st: walking ? 'idle' : st, v },
        runs: !walking,
        time: 1.2,
        r: GUARDS[def.job].r,
        feet: def.job !== 'lodestar',
      });
    }
    for (const mood of MOODS)
      out.push({ id: def.id, name: mood, state: { st: 'idle', mood }, time: 2, r: GUARDS[def.job].r, feet: def.job !== 'lodestar' });
  }
  return out;
}
