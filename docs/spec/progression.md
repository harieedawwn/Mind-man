# Chests and growth
Principle: an upgrade changes what you can do, not a percentage. If a line reads "+5%", replace it. Each job should end with something to open, something to decide, and one visible next goal.

## Chests
Small boxes, the size of his torso. The type is readable from its shape before you risk anything; the contents are not [M: joins the three options the user liked].
| Chest | Shape | Holds | Threat |
|---|---|---|---|
| Crate | wood, rope | goods to sell, common gear pieces | low |
| Strongbox | iron, round lock | gear pieces, tool changes | medium |
| Reliquary | gilded, never sits still | relics, new tools, rare gear | high |

**Unboxing**: put it on the bench, he works the lock, lid opens, three things rise. Keep one; the other two are bought at the price shown. So nothing is wasted, luck exists, and there is always a choice. Rarity is told by light, sound length and lid behaviour before the items show. Hold to open several quickly.
What lies on the bench is saved at once and stays the same until he chooses. What he owns shapes it: only things he can still use, half of the time what goes with what he has.
**Bad luck ends** (`LUCK` in `src/growth/chests.js`): a tool may come from the second job he brings chests home from, surely in a strongbox or reliquary of the third, in anything from the fourth; a better piece of gear in every eighth chest at the latest; at the first job of all and at every second lost bag in a row somebody leaves a strongbox.

## What you keep
- **Coin**: the only currency.
- **Gear**: Cloak, Pack, Boots, Charm. A piece has one rule-changing effect (Pack "Loose Strap": drop the bag in one tap, guards go for it first). Three equal pieces merge into the next grade; four grades; grade 3 adds a second effect, grade 4 changes the look on the character.
- **Tool changes**: each tool has three, one fitted at a time, each altering its rule (Swap: "twice within a second", "drags the nearest chest", "leaves a shockwave").
- **Goods**: five sets of four. Sell them, or keep them until a set is full: it pays a reliquary.
- **Relics**: one use, only for the Big Job. They stand on a shelf at home and invite you to spend them.
- **Hideout**: stations bought with coin and visible in the room: bench, merge table, tool wall, map table (ask for conditions or more guards, paid with an extra chest), shelf, insurance ledger, wardrobe. He starts with a cloak; boots, pack and charm are opened by steps. A step that would do nothing is not for sale. Dealers sell one ware after every job.

## Pace [M]
First upgrade after the first job. A new tool about every third job early on. Target content for the first full version: 8 tools × 3 changes, 32 gear pieces, 12 relics, 20 goods, 30 hideout steps. All of it is data in `src/content/`: one entry is one object in one file.
A bot must be able to simulate 50 jobs and print the curve (`npm run sim:economy`); no dead hours, no item that is always right.
