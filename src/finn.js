// Finn, the floorboard who helps you plan the floor. Finn offers a tip when
// tapped, grins when the floor sets out clean, and looks careful when the last
// row would come out a thin sliver. Everything Finn says goes through the
// bubble's live region so a screen reader hears it too. Moods come from the
// app, never a timer.
(function () {
  "use strict";
  var btn = document.getElementById("finn");
  var bubble = document.getElementById("finn-bubble");
  var dock = document.getElementById("finn-dock");
  var hide = document.getElementById("finn-hide");
  if (!btn) { window.Finn = { react: function () {}, context: function () {}, say: function () {} }; return; }

  var baseMood = "calm", tipKey = "start", bubbleTimer = null, flashTimer = null, taps = [], tipAt = {};

  var TIPS = {
    start: [
      "Hi, I'm Finn! Give me the room size, your plank and the pack coverage, and I'll work out how much to buy.",
      "Length is the way the planks run, width is across the rows. Planks usually run the long way or towards the window.",
      "The pack coverage is on the label, often around 2 square metres. Pop it in and I'll turn your room into packs."
    ],
    result: [
      "Buy the packs in one batch and keep the spares. Colours can drift from batch to batch.",
      "Leave a 10 mm gap round every wall so the floor can move, then hide it under the skirting or a bead.",
      "Let the boards sit flat in the room for two days before you start, so they settle to the warmth."
    ],
    sliver: [
      "That last row lands thin. Rip the first row down to match it and both edges look even.",
      "A sliver against the far wall is fiddly to click in. Splitting it across the first and last row fixes that.",
      "I've balanced the edge rows for you. Set out from the middle line so both sides come out the same."
    ]
  };

  function setMood(m) { btn.setAttribute("data-mood", m); }
  function say(text, ms) {
    if (dock.classList.contains("tucked")) return;
    bubble.textContent = text;
    bubble.classList.remove("pop"); void bubble.offsetWidth; bubble.classList.add("pop");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.textContent = ""; }, ms || 7000);
  }
  function flash(m, ms) {
    setMood(m);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { setMood(baseMood); }, ms || 1600);
  }
  function tip() {
    var list = TIPS[tipKey] || TIPS.start;
    var i = (tipAt[tipKey] || 0) % list.length;
    tipAt[tipKey] = i + 1;
    say(list[i]);
  }

  btn.addEventListener("click", function () {
    tip();
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 1200; });
    taps.push(now);
    if (taps.length >= 5) { taps = []; flash("happy", 1200); say("Easy there! One room at a time.", 2500); }
  });
  hide.addEventListener("click", function () { dock.classList.add("tucked"); bubble.textContent = ""; });

  window.Finn = {
    react: function (m) { flash(m); },
    context: function (k) { tipKey = k; },
    say: say
  };
})();
