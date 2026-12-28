// Every event the rules can send. View, ui and audio listen to these and to nothing else.
// Whatever carries the id of a guard also carries his family (families.js).
// Contract: frozen during a wave. All events carry k, x, y; the other fields are listed here.
export const EVENTS = {
  step: 'the hero puts a foot down; a = loudness',
  hurt: 'the hero loses armour; ang = direction of the blow',
  dead: 'the last armour is gone',
  graze: 'a blow missed the hero by a hand; ang = where he faces',
  focus: 'slow time begins',
  unfocus: 'slow time ends',
  swap: 'the hero and a thing trade places; x2, y2 = where he lands',
  barrier: 'a barrier rises; ang = its facing',
  plant: 'the anchor goes into the floor',
  recall: 'the hero jumps back to his anchor; x2, y2 = where he lands',
  wake: 'a guard sees him for the first time; type, id. stir = an empty plinth is about to move, and stone grinds first',
  windup: 'a guard starts an attack and still follows the hero; type, id',
  commit: 'the aim is fixed; type, id',
  strike: 'the blow falls; type, id, ang, and what its floor shape needs (len, w, v or r)',
  hoof: 'a heavy foot during a charge; ang',
  crash: 'a charging guard hits something solid; ang',
  column: 'a column falls under a charge and is no longer in the way; ang',
  break: 'a guard is staggered by a borrowed blow; type, id, ang, wounds = 1, or 2 when his armour breaks',
  chip: 'a stone seal cracks: one more blow and it breaks; ang',
  seal: 'a stone seal breaks; ang',
  door: 'a door starts to open',
  loot: 'a chest goes into the bag; v = value, kind',
  prize: 'the place wakes: the big chest is taken; v = value, kind',
  room: 'the hero enters a room; room = its index, first = never seen before',
  shut: 'a strongroom closes behind the hero; room',
  notice: 'a guard senses something and is not sure; type, id, by = sight or sound',
  spot: 'a guard is sure where the hero is; type, id',
  lose: 'a guard has lost the hero; type, id',
  mood: 'a guard changes mood; type, id, mood = calm, curious, hunting, furious or shaken, why = one word',
  signal: 'a guard calls another; type, id, to = the id he calls',
  felled: 'a guard is out for the rest of the job; type, id',
  threat: 'the bag wakes the place a step further; level = 1 to 5',
  warden: 'the Warden steps into the door and his entrance begins; type, id, times = how often he has come',
  copy: 'the Warden answers with a tool he has seen; tool, ang, x2, y2 = where it takes effect',
  return: 'the blow of the Warden is thrown back by stone; ang = where it flies now',
  spill: 'a chest falls to the floor from a back; x2, y2 = where it lands, v, kind',
  claim: 'the Warden picks up a fallen chest; v, id',
  lift: 'the hero begins to lift a heavy chest',
  barred: 'a corridor shuts for good, at this door',
  tool: 'one of the newer tools does something; type = decoy, pop, tie, snap, push, thud, ping, still or thaw, ang, x2, y2 where it has them',
  land: 'a guard comes down with his weight; type, id, r',
  wave: 'the floor jumps up between two circles; type, id, r, inner',
  refuse: 'a tool finds nothing to work on; tool',
  out: 'the hero leaves with the bag',
};

export function emit(g, k, x, y, more) {
  if (!EVENTS[k]) throw new Error(`unknown event ${k}: add it to core/events.js`);
  const family = more?.id === undefined ? undefined : g.guards.find((q) => q.id === more.id)?.family;
  g.ev.push(family ? { k, x, y, family, ...more } : { k, x, y, ...more });
}
