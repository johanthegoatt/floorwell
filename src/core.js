// Floorwell core: what a floating floor (laminate or click vinyl) needs to buy
// and how to set it out, from the room size and the plank you've chosen. No
// DOM in here, so the same file runs in the page and under `node --test`.
//
// A floating floor isn't glued down. The planks click together into one sheet
// that sits on an underlay and is free to swell and shrink with the seasons.
// That one fact drives the whole job:
//
//   1) Packs. Flooring is sold by the pack, each covering a stated area. You
//      buy whole packs, with a wastage margin on top for the cuts, the odd
//      damaged board and a few spares from the same batch (colours drift
//      between batches). A straight lay wastes least; a diagonal or a
//      herringbone cuts far more off at the walls, so it carries a bigger
//      margin.
//   2) The rows and the sliver. Planks run in rows across the room. The last
//      row against the far wall is almost never a whole plank, and if it comes
//      out as a thin sliver it looks wrong and is hard to click in. The fix
//      fitters use is to rip the first row down too so the first and last rows
//      match, which this works out for you.
//   3) The expansion gap. The floor must not touch the walls or it buckles
//      when it grows, so a gap is left all the way round and hidden under the
//      skirting or a bead. 10 mm is the usual figure.
//   4) The trimmings. Underlay by the roll (unless the plank has it built in),
//      and beading to cover the gap round the edge, worked out from the
//      perimeter less the doorways.
//
// Figures: waste 5% straight / 10% diagonal / 15% herringbone; expansion gap
// 10 mm; stagger end joints by at least 300 mm; acclimatise the boards 48 h in
// the room first. These are the common manufacturer figures (Quick-Step,
// Pergo, the NWFA / BS 8203 fitting guidance); always check the pack.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Floorwell = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var IN = 25.4; // mm per inch
  var TO_MM = { mm: 1, cm: 10, m: 1000, in: IN, ft: 304.8 };

  function toMm(value, unit) {
    var n = typeof value === "number" ? value : parseFloat(String(value == null ? "" : value).replace(",", "."));
    var k = TO_MM[unit];
    if (!isFinite(n) || !k) return NaN;
    return n * k;
  }

  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }

  // Spare margin, as a percentage, by the laying pattern. Straight is the
  // tightest; a 45-degree diagonal turns every wall into an angled cut; a
  // herringbone cuts the most of all.
  var LAY_WASTE = { straight: 5, diagonal: 10, herringbone: 15 };

  // Default bead/scotia stock length and underlay roll are set in the page;
  // the engine takes whatever it's given.
  var GAP_MM = 10;         // expansion gap round the perimeter
  var STAGGER_MM = 300;    // minimum end-joint stagger between rows
  // A floating floor is one big sheet, and past a certain run it moves enough
  // that the perimeter gap alone can't take it, so an expansion (T-profile)
  // joint is needed partway across. 12 m is the usual laminate figure; drop it
  // nearer 8 m for a conservatory or anywhere the temperature swings. A joint
  // is also needed under every doorway between rooms, whatever the size.
  var MAX_RUN_MM = 12000;
  // A concrete or screed subfloor holds moisture that rises into a floating
  // floor and makes it swell and lift, so a damp-proof membrane (a polythene
  // sheet, or an underlay with one built in) goes down first, lapped and taped
  // and turned up at the walls. A timber subfloor that's ventilated below
  // doesn't need one. 300 micron (1200 gauge) is the usual sheet; allow about
  // 15% over the floor area for the laps and the upstand. (NWFA / BS 8203.)
  var DPM_OVERLAP = 1.15;
  var DPM_MICRON = 300;

  // ------------------------------------------------------------- rows

  // Rows of planks across the room width. The last row is whatever width is
  // left after the whole rows, so this reports both the count and that final
  // strip. Rounded up because a part row still needs a (ripped) plank.
  function rows(widthMm, plankWmm) {
    var n = Math.ceil(widthMm / plankWmm - 1e-9);
    var last = widthMm - (n - 1) * plankWmm;   // width of the final ripped row
    return { count: Math.max(1, n), lastMm: round1(last) };
  }

  // A last row thinner than half a plank is the sliver fitters avoid. The cure
  // is to share the shortfall with the first row: add a whole plank's width to
  // the thin last row and split the total in two, so the first and last rows
  // come out equal and both at least half a plank wide.
  function balanceRows(widthMm, plankWmm) {
    var r = rows(widthMm, plankWmm);
    var sliver = r.count > 1 && r.lastMm < plankWmm / 2;
    var edge = sliver ? round1((r.lastMm + plankWmm) / 2) : round1(r.lastMm);
    return { count: r.count, lastMm: r.lastMm, sliver: sliver, edgeRowMm: edge };
  }

  // The damp-proof membrane for the subfloor. A concrete or screed base needs
  // one; a ventilated timber base doesn't. Area is the floor plus an allowance
  // for the laps and the turn-up at the walls.
  function dampProofing(areaM2, subfloor) {
    var needed = subfloor === "concrete";
    return {
      subfloor: needed ? "concrete" : "timber",
      needed: needed,
      areaM2: needed ? round2(areaM2 * DPM_OVERLAP) : 0,
      gaugeMicron: DPM_MICRON
    };
  }

  // Intermediate expansion (T-profile) joints a run needs when it outruns the
  // maximum a floating floor can take in one piece. A run of length `runMm`
  // split into pieces no longer than `maxRunMm` needs ceil(run/max) - 1 joints
  // across it. Worked out for the length and the width separately.
  function expansionBreaks(lengthMm, widthMm, maxRunMm) {
    var max = maxRunMm > 0 ? maxRunMm : MAX_RUN_MM;
    var lengthJoints = Math.max(0, Math.ceil(lengthMm / max - 1e-9) - 1);
    var widthJoints = Math.max(0, Math.ceil(widthMm / max - 1e-9) - 1);
    return {
      maxRunMm: Math.round(max),
      maxRunM: round1(max / 1000),
      lengthJoints: lengthJoints,
      widthJoints: widthJoints,
      joints: lengthJoints + widthJoints,
      needed: lengthJoints + widthJoints > 0
    };
  }

  // ------------------------------------------------------------- main

  // Everything comes in as strings from the form. Returns null when the room
  // or plank size or the pack coverage is missing or not positive, so the page
  // can show its own prompt instead of a wall of NaNs.
  // Laying a floating floor over underfloor heating. The catch is that the floor
  // and its underlay sit between the heat and the room like a blanket, so if
  // they insulate too well the heat can't get through and the system is throttled
  // and slow. The measure is the tog (thermal resistance): the covering and the
  // underlay added together want to stay low. The underfloor-heating trade caps
  // the combined floor-plus-underlay tog at about 2.5 for the system to work,
  // and wants it under 1.5 for the best output and the quickest warm-up, so the
  // underlay should be a thin low-tog one made for underfloor heating, not a
  // thick soft one. The floor surface is also held to about 27 degrees, which
  // the heating controls look after. (EN 1264 / underfloor-heating guidance.)
  var UFH_MAX_TOG = 2.5;
  var UFH_GOOD_TOG = 1.5;
  var UFH_CAP_C = 27;
  function ufhCheck(coveringTog, underlayTog) {
    var c = Number(coveringTog); if (!(c >= 0)) c = 0.6; // a thin laminate, typical
    var u = Number(underlayTog); if (!(u >= 0)) u = 1.0; // a low-tog UFH underlay
    var combined = c + u;
    var verdict = combined <= UFH_GOOD_TOG ? "good"
      : (combined <= UFH_MAX_TOG ? "ok" : "too-high");
    return {
      coveringTog: round2(c),
      underlayTog: round2(u),
      combinedTog: round2(combined),
      maxTog: UFH_MAX_TOG,
      goodTog: UFH_GOOD_TOG,
      capC: UFH_CAP_C,
      verdict: verdict
    };
  }

  function plan(input) {
    input = input || {};
    var unit = TO_MM[input.unit] ? input.unit : "m";
    var punit = TO_MM[input.plankUnit] ? input.plankUnit : "mm";

    var L = toMm(input.length, unit);    // room length (the way planks run)
    var W = toMm(input.width, unit);     // room width  (across the rows)
    var pw = toMm(input.plankW, punit);  // plank face width
    var pl = toMm(input.plankLen, punit);// plank length (optional, for stagger)
    var packM2 = parseFloat(input.packM2); // m2 one pack covers
    if (!(L > 0) || !(W > 0) || !(pw > 0) || !(packM2 > 0)) return null;

    var lay = LAY_WASTE[input.lay] ? input.lay : "straight";
    var waste = LAY_WASTE[lay];
    // Let the user push the spare margin up for a room full of alcoves.
    var extra = parseFloat(input.extra);
    if (isFinite(extra) && extra >= 0 && extra <= 50) waste = extra;

    var areaM2 = (L * W) / 1e6;
    var areaWithWaste = areaM2 * (1 + waste / 100);
    var packs = Math.ceil(areaWithWaste / packM2 - 1e-9);
    var coveredM2 = round2(packs * packM2);

    var rb = balanceRows(W, pw);

    // Pieces along the length of a row, if a plank length was given. The
    // offcut from the end of one row starts the next, so long as the stagger
    // holds, which is why a merchant's estimate uses the area and the pack, not
    // this count. Shown as a fitting guide only.
    var piecesPerRow = pl > 0 ? Math.ceil(L / pl) : null;

    // Underlay by the roll, unless the plank has it built in (rollM2 omitted).
    var rollM2 = parseFloat(input.underlayM2);
    var underlayRolls = isFinite(rollM2) && rollM2 > 0 ? Math.ceil(areaM2 / rollM2 - 1e-9) : null;

    // Beading round the edge to cover the expansion gap, less the doorways,
    // bought in stock lengths. Perimeter is the bare room; a doorway allowance
    // (metres, summed) comes off it.
    var out = {
      unit: unit,
      areaM2: round2(areaM2),
      lay: lay,
      wastePct: waste,
      packs: packs,
      coveredM2: coveredM2,
      rows: rb.count,
      lastRowMm: rb.lastMm,
      sliver: rb.sliver,
      edgeRowMm: rb.edgeRowMm,
      plankWmm: Math.round(pw),
      piecesPerRow: piecesPerRow,
      underlayRolls: underlayRolls,
      gapMm: GAP_MM,
      staggerMm: STAGGER_MM
    };

    // Expansion joints across a long run, and the under-door joint rule.
    var maxRunM = parseFloat(input.maxRunM);
    var maxRunMm = isFinite(maxRunM) && maxRunM > 0 ? maxRunM * 1000 : MAX_RUN_MM;
    out.expansion = expansionBreaks(L, W, maxRunMm);
    out.throughDoor = input.throughDoor === true || input.throughDoor === "1" || input.throughDoor === "on";
    out.dpm = dampProofing(areaM2, input.subfloor);

    // Underfloor-heating tog check, when the floor is going over UFH.
    if (input.ufh === true || input.ufh === "1" || input.ufh === "on") {
      out.ufh = ufhCheck(input.coveringTog, input.underlayTog);
    }

    var beadLen = parseFloat(input.beadLenM);
    if (isFinite(beadLen) && beadLen > 0) {
      var perimeterM = 2 * (L + W) / 1000;
      var doorsM = parseFloat(input.doorsM);
      if (isFinite(doorsM) && doorsM > 0) perimeterM = Math.max(0, perimeterM - doorsM);
      out.perimeterM = round1(perimeterM);
      out.beadLengths = Math.ceil(perimeterM / beadLen - 1e-9);
      out.beadLenM = beadLen;
    }

    return out;
  }

  return {
    toMm: toMm,
    rows: rows,
    balanceRows: balanceRows,
    expansionBreaks: expansionBreaks,
    dampProofing: dampProofing,
    ufhCheck: ufhCheck,
    plan: plan,
    LAY_WASTE: LAY_WASTE,
    GAP_MM: GAP_MM,
    STAGGER_MM: STAGGER_MM,
    MAX_RUN_MM: MAX_RUN_MM
  };
});
