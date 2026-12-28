// Every set of three tools against every other: npm run balance sets [jobs per set]. No set may win much more than the rest,
// no tool may stay in the pocket. The best of 56 are partly the lucky ones, so they play again, four times as long, in new buildings.
// The average player on the usual plan, always in the same buildings.
const share = (list, what) => (100 * list.filter(what).length) / (list.length || 1);
const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);

export async function setsTable(playAll, ids, per) {
  const sets = ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b, j) => ids.slice(i + j + 2).map((c) => `${a}+${b}+${c}`)));
  const all = await playAll(per, sets.map((s) => `average,usual,0,${s}`)); // prettier-ignore
  const rows = sets.map((name) => {
    const own = all.filter((o) => o.group.endsWith(`,${name}`));
    return { name, tools: name.split('+'), out: share(own, (o) => o.state === 'out'), own };
  });
  rows.sort((a, b) => b.out - a.out);
  const middle = mean(rows.map((r) => r.out));
  const lines = [
    `${per} jobs per set, all sets together get out ${middle.toFixed(0)} %. One set is sure to about ${Math.round(50 / Math.sqrt(per))} points.`,
  ];
  const row = (r) => lines.push(`  ${r.name.padEnd(26)} ${r.out.toFixed(0).padStart(3)} %  ${(r.out - middle).toFixed(1).padStart(6)}`);
  lines.push('best');
  rows.slice(0, 6).forEach(row);
  lines.push('worst');
  rows.slice(-6).forEach(row);
  lines.push('', 'tool       used where carried   gets out with it, against without');
  for (const id of ids) {
    const [with_, without] = [rows.filter((r) => r.tools.includes(id)), rows.filter((r) => !r.tools.includes(id))];
    const used = share(with_.flatMap((r) => r.own), (o) => o.tools[id]); // prettier-ignore
    const better = mean(with_.map((r) => r.out)) - mean(without.map((r) => r.out));
    lines.push(`${id.padEnd(9)}  ${used.toFixed(0).padStart(8)} %  ${better.toFixed(1).padStart(24)}`);
  }
  const top = rows.slice(0, 6).map((r) => r.own[0].group);
  const again = await playAll(per * 4, top, per + 1);
  lines.push('', `the best six again, ${per * 4} new jobs each`);
  for (const group of top) row({ name: group.split(',')[3], out: share(again.filter((o) => o.group === group), (o) => o.state === 'out') }); // prettier-ignore
  return lines.join('\n');
}
