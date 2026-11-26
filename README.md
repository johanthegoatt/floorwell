# Floorwell

[![test](https://github.com/johanthegoatt/floorwell/actions/workflows/test.yml/badge.svg)](https://github.com/johanthegoatt/floorwell/actions/workflows/test.yml)

How much laminate or click-vinyl flooring to buy, and how it sets out. Put in the room, the plank you've chosen and the pack coverage, and Floorwell works out the packs, the rows, the underlay and the edging for a floating floor.

It runs entirely in your browser. Nothing is uploaded and there is nothing to sign up for.

## What it works out

- **Packs to buy** — the floor area with a spare margin on top, turned into whole packs. A straight lay wastes least (5%); a diagonal cuts more off at the walls (10%); a herringbone cuts the most (15%). You can set the margin yourself for a room full of alcoves.
- **The rows, and the thin last row** — planks run in rows across the room. The last row against the far wall is rarely a whole plank, and if it comes out a thin sliver it looks wrong and is hard to click in. Floorwell flags it and works out the fitter's fix: rip the first row down to match, so the first and last rows are equal.
- **Underlay** by the roll, unless your plank already has it built in.
- **Beading** to cover the expansion gap round the edge, from the perimeter less the doorways, in the stock length you buy.
- **A to-scale set-out** of the floor, with the balanced edge rows marked.

Plus the fitting points that keep a floating floor sound: the **10 mm expansion gap** off every wall so it can move, the **staggered end joints** (at least 300 mm, never lined up), and the **48-hour settle** in the room before you start.

## Why a floating floor needs this

Laminate and click vinyl aren't glued down. The planks lock into one sheet that sits loose on the underlay and swells and shrinks with the seasons. Get the gap, the stagger or the edge rows wrong and the floor lifts, gaps or peaks. Floorwell plans the quantities and the set-out around that one fact.

## The figures

Pack coverage and spare margins follow the common manufacturer and trade guidance (Quick-Step, Pergo, the NWFA and BS 8203 fitting guidance): 5% / 10% / 15% waste by pattern, a 10 mm expansion gap, a 300 mm minimum end-joint stagger, and a 48-hour acclimatisation. Always check your own pack and the gap your range calls for before you buy.

## Run the tests

```
npm test
```

The maths lives in `src/core.js` with no DOM, so the same file runs in the page and under `node --test`. The tests in `test/core.test.js` cover the rows and the sliver balance, the waste by pattern, the pack, underlay and bead counts, unit conversion and the empty states.

## Meet Finn

Finn the floorboard sits in the corner with a tip when you tap, a grin when the floor sets out clean, and a careful look when the last row would land thin.

## Licence

MIT. See [LICENSE](./LICENSE).
