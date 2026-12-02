"use strict";
const test = require("node:test");
const assert = require("node:assert");
const F = require("../src/core.js");

test("rows reports the count and the final ripped strip", () => {
  // 3000 mm wide, 190 mm planks: 15 whole rows + a 150 mm last row = 16.
  const r = F.rows(3000, 190);
  assert.strictEqual(r.count, 16);
  assert.strictEqual(r.lastMm, 150);
});

test("rows never drops below one", () => {
  assert.strictEqual(F.rows(120, 190).count, 1);
});

test("balanceRows leaves a healthy last row alone", () => {
  // 150 mm last row is over half a 190 mm plank, so no balancing needed.
  const b = F.balanceRows(3000, 190);
  assert.strictEqual(b.sliver, false);
  assert.strictEqual(b.edgeRowMm, 150);
});

test("balanceRows splits a thin last row with the first row", () => {
  // 2900 mm wide: 16 rows, last row only 50 mm — a sliver.
  const b = F.balanceRows(2900, 190);
  assert.strictEqual(b.lastMm, 50);
  assert.strictEqual(b.sliver, true);
  // (50 + 190) / 2 = 120 mm each for the first and last row.
  assert.strictEqual(b.edgeRowMm, 120);
  assert.ok(b.edgeRowMm >= 190 / 2, "balanced edge row is at least half a plank");
});

test("plan: a 4 x 3 m room in 190 mm planks, 2.2 m2 packs", () => {
  const r = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2, lay: "straight" });
  assert.strictEqual(r.areaM2, 12);
  assert.strictEqual(r.wastePct, 5);
  // 12 * 1.05 = 12.6 over 2.2 = 5.7 -> 6 packs.
  assert.strictEqual(r.packs, 6);
  assert.strictEqual(r.coveredM2, 13.2);
  assert.strictEqual(r.rows, 16);
  assert.strictEqual(r.sliver, false);
});

test("plan: the pattern lifts the waste margin", () => {
  const base = { length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2 };
  const straight = F.plan(Object.assign({}, base, { lay: "straight" }));
  const diagonal = F.plan(Object.assign({}, base, { lay: "diagonal" }));
  const herring = F.plan(Object.assign({}, base, { lay: "herringbone" }));
  assert.strictEqual(straight.wastePct, 5);
  assert.strictEqual(diagonal.wastePct, 10);
  assert.strictEqual(herring.wastePct, 15);
  assert.ok(herring.packs >= diagonal.packs, "herringbone needs at least as many packs");
  assert.ok(diagonal.packs >= straight.packs, "diagonal needs at least as many packs");
});

test("plan: a custom spare margin overrides the pattern default", () => {
  const r = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2, lay: "straight", extra: 20 });
  assert.strictEqual(r.wastePct, 20);
});

test("plan: a thin last row is flagged and balanced", () => {
  const r = F.plan({ length: 4, width: 2.9, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2 });
  assert.strictEqual(r.sliver, true);
  assert.strictEqual(r.edgeRowMm, 120);
});

test("plan: underlay by the roll, skipped when no roll size is given", () => {
  const withRoll = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2, underlayM2: 10 });
  assert.strictEqual(withRoll.underlayRolls, 2); // 12 m2 over a 10 m2 roll
  const noRoll = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2 });
  assert.strictEqual(noRoll.underlayRolls, null);
});

test("plan: beading comes from the perimeter less the doorways", () => {
  const r = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2, beadLenM: 2.4, doorsM: 0.8 });
  // perimeter 2*(4+3)=14 m, less a 0.8 m doorway = 13.2 m, over 2.4 m lengths = 6.
  assert.strictEqual(r.perimeterM, 13.2);
  assert.strictEqual(r.beadLengths, 6);
});

test("plan: plank length gives the pieces per row for the stagger", () => {
  const r = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankLen: 1285, plankUnit: "mm", packM2: 2.2 });
  assert.strictEqual(r.piecesPerRow, 4); // 4000 over a 1285 mm plank
  const none = F.plan({ length: 4, width: 3, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2 });
  assert.strictEqual(none.piecesPerRow, null);
});

test("plan returns null on missing or bad inputs", () => {
  assert.strictEqual(F.plan({ length: 4, width: 3 }), null);         // no plank / pack
  assert.strictEqual(F.plan({ length: 4, width: 3, plankW: 190, packM2: 0 }), null);
  assert.strictEqual(F.plan({ length: -1, width: 3, plankW: 190, packM2: 2.2 }), null);
  assert.strictEqual(F.plan({}), null);
});

test("plan: feet convert the same as metres", () => {
  const m = F.plan({ length: 3.048, width: 3.048, unit: "m", plankW: 190, plankUnit: "mm", packM2: 2.2 });
  const ft = F.plan({ length: 10, width: 10, unit: "ft", plankW: 190, plankUnit: "mm", packM2: 2.2 });
  assert.strictEqual(m.rows, ft.rows);
  assert.strictEqual(m.packs, ft.packs);
});

test("exposed constants match the fitting guidance", () => {
  assert.strictEqual(F.GAP_MM, 10);
  assert.strictEqual(F.STAGGER_MM, 300);
});

test("expansionBreaks adds a joint once a run outruns the max", () => {
  // A 10 m run under a 12 m max needs no intermediate joint.
  const a = F.expansionBreaks(10000, 4000, 12000);
  assert.strictEqual(a.lengthJoints, 0);
  assert.strictEqual(a.widthJoints, 0);
  assert.strictEqual(a.needed, false);
  // 20 m long needs one joint (two pieces under 12 m); 4 m wide needs none.
  const b = F.expansionBreaks(20000, 4000, 12000);
  assert.strictEqual(b.lengthJoints, 1);
  assert.strictEqual(b.widthJoints, 0);
  assert.strictEqual(b.joints, 1);
  assert.strictEqual(b.needed, true);
  // A long, wide open space needs joints both ways.
  const c = F.expansionBreaks(26000, 13000, 12000);
  assert.strictEqual(c.lengthJoints, 2); // 26 m in three pieces
  assert.strictEqual(c.widthJoints, 1);  // 13 m in two
  assert.strictEqual(c.joints, 3);
});

test("a tighter max run brings the joint on sooner", () => {
  const relaxed = F.expansionBreaks(10000, 4000, 12000);
  const strict = F.expansionBreaks(10000, 4000, 8000); // conservatory figure
  assert.strictEqual(relaxed.needed, false);
  assert.strictEqual(strict.lengthJoints, 1);
  assert.strictEqual(strict.needed, true);
});

test("plan carries the expansion result and the through-door flag", () => {
  const r = F.plan({ length: "20", width: "4", unit: "m", plankW: "190", plankUnit: "mm", packM2: "2.2", throughDoor: "1" });
  assert.ok(r.expansion);
  assert.strictEqual(r.expansion.lengthJoints, 1);
  assert.strictEqual(r.expansion.maxRunM, 12);
  assert.strictEqual(r.throughDoor, true);
  // A custom max run flows through.
  const r2 = F.plan({ length: "10", width: "4", unit: "m", plankW: "190", plankUnit: "mm", packM2: "2.2", maxRunM: "8" });
  assert.strictEqual(r2.expansion.lengthJoints, 1);
  assert.strictEqual(r2.expansion.maxRunM, 8);
});

test("dampProofing is needed over concrete, not over timber", () => {
  const concrete = F.dampProofing(20, "concrete");
  assert.strictEqual(concrete.needed, true);
  assert.strictEqual(concrete.gaugeMicron, 300);
  assert.strictEqual(concrete.areaM2, 23);   // 20 m2 + 15%
  const timber = F.dampProofing(20, "timber");
  assert.strictEqual(timber.needed, false);
  assert.strictEqual(timber.areaM2, 0);
});

test("plan carries the DPM for a concrete subfloor", () => {
  const r = F.plan({ length: "5", width: "4", unit: "m", plankW: "190", plankUnit: "mm", packM2: "2.2", subfloor: "concrete" });
  assert.ok(r.dpm);
  assert.strictEqual(r.dpm.needed, true);
  assert.strictEqual(r.dpm.areaM2, 23);       // 20 m2 + 15%
});

test("UFH tog check adds the covering and underlay and grades them", () => {
  const good = F.ufhCheck(0.6, 0.5);
  assert.strictEqual(good.combinedTog, 1.1);
  assert.strictEqual(good.verdict, "good");    // under 1.5
  const ok = F.ufhCheck(0.6, 1.0);
  assert.strictEqual(ok.combinedTog, 1.6);
  assert.strictEqual(ok.verdict, "ok");        // 1.5 to 2.5
  const bad = F.ufhCheck(0.6, 2.0);
  assert.strictEqual(bad.combinedTog, 2.6);
  assert.strictEqual(bad.verdict, "too-high"); // over 2.5
  assert.strictEqual(bad.capC, 27);
});

test("UFH check defaults to a thin laminate on a low-tog underlay", () => {
  const d = F.ufhCheck();
  assert.strictEqual(d.combinedTog, 1.6);
  assert.strictEqual(d.verdict, "ok");
});

test("plan carries the UFH check only when the floor goes over heating", () => {
  const base = { length: "4", width: "3", plankW: "190", unit: "m", plankUnit: "mm", packM2: "2.2", lay: "straight" };
  assert.strictEqual(F.plan(base).ufh, undefined);
  const r = F.plan(Object.assign({}, base, { ufh: "1", coveringTog: "0.6", underlayTog: "2.0" }));
  assert.ok(r.ufh);
  assert.strictEqual(r.ufh.verdict, "too-high");
});
