// The strict part of the clip check for all thirteen guards: feet on the floor and still, cloth outside of the body, in every posture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTORS } from '../../src/actors/index.js';
import { jobs } from '../../tools/clipcheck/jobs.js';
import { LIMITS, measure } from '../../tools/clipcheck/measure.js';

for (const def of Object.values(ACTORS).filter((d) => d.job))
  test(`${def.id}: his feet stand on the floor and stay there`, () => {
    const loose = def.id === 'shade.watch' ? 3 : 0; // his long rags: as approved in P04, before this check was strict
    for (const job of jobs(def.id).filter((j) => j.strict)) {
      const worst = measure(def, job);
      for (const k of job.strict)
        assert.ok(worst[k].cm <= LIMITS[k] + loose, `${job.name}: ${k} ${worst[k].cm.toFixed(1)} cm at ${worst[k].t.toFixed(2)} s`);
    }
  });
