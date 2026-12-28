# What the areas hand each other
Frozen during a wave. Plain data only, so that everything here can be written into a save or a replay.

```
loadout  { tools: [id, id, id], changes: { toolId: changeId }, gear: [{ id, grade }], relics: [id, id] }
job      { place, seed, heat, conditions: [id], loadout }          what the hideout starts a job with
chest    { kind: 'crate' | 'strongbox' | 'reliquary', v, seed }    on the floor it also has x, y
result   { out: true | false, chests: [chest], seconds, felled, place, heat, seed }   what a job gives back
item     { type: 'gear' | 'change' | 'tool' | 'relic' | 'goods', id, grade, price }
```
- `newRun(job)` starts a job. The old way of calling keeps working and means: three first tools, nothing worn. A replay code holds the whole job.
- `g.carried` is the list of chests on his back; `g.value` is their worth; `g.threat` is 0 to 5.
- A chest's content is decided by its `seed` and what he owns when it is opened, never by the job: opening it later or twice gives the same.
- Registries, one file per entry: `src/tools/`, `src/content/gear/`, `src/content/relics/`, `src/content/goods/`, `src/content/hideout/`. A tool file holds its three `changes`. Every entry has `id`, `name` (one or two words), `line` (its effect in under 60 characters) and `icon` (the family of shell.md).
- Rules of a job ask `perk(g, id)` (grade 0 to 4) from `src/core/perks.js`; they never look into the loadout themselves.
- What he owns: `src/growth/` and nowhere else. It knows nothing of a running job.
