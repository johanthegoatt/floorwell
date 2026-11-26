// Floorwell page glue: read the form, run the engine in core.js, draw the
// shopping list and a to-scale set-out of the floor, keep a share link in the
// URL, and tell Finn what's happening. The sums all live in core.js.
(function () {
  "use strict";
  var F = window.Floorwell;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ["length", "width", "unit", "plankW", "plankLen", "plankUnit", "packM2", "lay", "extra", "underlayM2", "beadLenM", "doorsM"];
  var el = {};
  ids.forEach(function (id) { el[id] = $(id); });
  var out = $("out");

  function readState() {
    var s = {};
    ids.forEach(function (id) { s[id] = el[id].value; });
    return s;
  }

  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]; }); }

  // A plain, honest set-out: the room outline, the plank rows running the long
  // way, and the balanced edge rows marked if the last row was a sliver.
  // Scaled to fit.
  function drawPlan(r, s) {
    var L = F.toMm(s.length, s.unit), W = F.toMm(s.width, s.unit);
    if (!(L > 0) || !(W > 0)) return "";
    var pad = 12, vw = 320, scale = (vw - pad * 2) / Math.max(L, W);
    var rw = W * scale, rl = L * scale, vh = rl + pad * 2;
    var g = ['<svg class="plan" viewBox="0 0 ' + vw + ' ' + Math.round(vh) + '" role="img" aria-label="Set-out of the floor, ' + r.rows + ' plank rows' + (r.sliver ? ", first and last rows ripped to " + r.edgeRowMm + " mm" : "") + '">'];
    // plank rows running the length (down the view), split across the width
    for (var i = 0; i < r.rows; i++) {
      var x = pad + (i / r.rows) * rw;
      var edge = (i === 0 || i === r.rows - 1) && r.sliver;
      g.push('<rect x="' + x.toFixed(1) + '" y="' + pad + '" width="' + Math.max(1, (rw / r.rows) - 1).toFixed(1) + '" height="' + rl.toFixed(1) + '" fill="var(--' + (edge ? "plank-edge" : "plank") + ')" opacity="0.92"/>');
    }
    g.push('<rect x="' + pad + '" y="' + pad + '" width="' + rw.toFixed(1) + '" height="' + rl.toFixed(1) + '" fill="none" stroke="var(--accent)" stroke-width="1.5"/>');
    g.push('</svg>');
    return g.join("");
  }

  function render(r, s) {
    if (!r) {
      out.innerHTML = "";
      window.Finn && window.Finn.context("start");
      return;
    }
    var cards = [
      ["packs", r.packs, "covers " + r.coveredM2 + " m², inc. " + r.wastePct + "% spare"],
      ["plank rows", r.rows, r.sliver ? "first & last ripped to " + r.edgeRowMm + " mm" : "last row " + r.lastRowMm + " mm"],
      ["floor area", r.areaM2 + " m²", "the room itself"]
    ];
    if (r.underlayRolls != null) cards.push(["underlay rolls", r.underlayRolls, "skip if your plank has it built in"]);
    if (r.piecesPerRow != null) cards.push(["planks per row", r.piecesPerRow, "end to end down the room"]);
    if (r.beadLengths != null) cards.push(["bead lengths", r.beadLengths, r.beadLenM + " m each, " + r.perimeterM + " m to cover"]);

    var cardHtml = cards.map(function (c) {
      return '<div class="card"><div class="n">' + esc(c[1]) + '</div><div class="k">' + esc(c[0]) + '</div><div class="x">' + esc(c[2]) + '</div></div>';
    }).join("");

    var notes = [];
    if (r.sliver) notes.push('<div class="note warn"><b>Thin last row:</b> set out as whole planks, the far wall would leave a ' + r.lastRowMm + ' mm sliver. Rip the first row down so the first and last rows are both ' + r.edgeRowMm + ' mm, and the floor looks even on both sides.</div>');
    notes.push('<div class="note good"><b>Expansion gap:</b> leave ' + r.gapMm + ' mm clear of every wall, pipe and threshold so the floating floor can swell and shrink. Hide it under the skirting or a scotia bead.</div>');
    notes.push('<div class="note"><b>Stagger the joints:</b> keep the plank end joints at least ' + r.staggerMm + ' mm apart row to row (never line them up), and start each row with the offcut from the last so little goes to waste.</div>');
    notes.push('<div class="note"><b>Settle first:</b> lay the sealed packs flat in the room for about 48 hours before fitting, so the boards reach the room\'s temperature and don\'t move after you lay them.</div>');

    out.innerHTML =
      '<div class="headline"><div class="big"><span>' + r.packs + '</span> packs</div>' +
      '<div class="sub">' + r.areaM2 + ' m² · ' + layLabel(r.lay) + '</div></div>' +
      '<div class="cards">' + cardHtml + '</div>' +
      drawPlan(r, s) +
      notes.join("");

    if (window.Finn) {
      window.Finn.context(r.sliver ? "sliver" : "result");
      window.Finn.react(r.sliver ? "care" : "happy");
    }
  }

  function layLabel(lay) {
    return lay === "diagonal" ? "diagonal 45° lay" : lay === "herringbone" ? "herringbone" : "straight lay";
  }

  function run() {
    var s = readState();
    var r = F.plan({
      length: s.length, width: s.width, unit: s.unit,
      plankW: s.plankW, plankLen: s.plankLen, plankUnit: s.plankUnit,
      packM2: s.packM2, lay: s.lay, extra: s.extra,
      underlayM2: s.underlayM2, beadLenM: s.beadLenM, doorsM: s.doorsM
    });
    render(r, s);
    syncUrl(s);
  }

  // Share link: pack the form into the hash so a plan can be sent or kept.
  function syncUrl(s) {
    try {
      var q = Object.keys(s).filter(function (k) { return s[k] !== ""; })
        .map(function (k) { return k + "=" + encodeURIComponent(s[k]); }).join("&");
      history.replaceState(null, "", q ? "#" + q : location.pathname);
    } catch (e) {}
  }
  function loadUrl() {
    if (!location.hash) return;
    location.hash.slice(1).split("&").forEach(function (pair) {
      var kv = pair.split("="); var k = kv[0];
      if (el[k]) el[k].value = decodeURIComponent(kv[1] || "");
    });
  }

  ids.forEach(function (id) { el[id].addEventListener("input", run); el[id].addEventListener("change", run); });
  loadUrl();
  run();
})();
