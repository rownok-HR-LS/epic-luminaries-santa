// Santa on video. The home card plays Santa waving hello. The call portrait has two clips made from
// the same pose: Santa listening and Santa talking. While he speaks the talking clip shows; when his
// voice really pauses (a sentence break, or while he listens) it fades to the listening clip.
// The pauses come from the lip-sync engine in santa.js, which sets data-viseme on the portrait.
//
// The clips are only a few seconds long, so each one plays from two copies that dissolve into each
// other at the loop point. A long sentence never shows a hard jump back to the start, and after a
// pause the talking clip carries on from where it stopped. If the clips can't play, the drawn Santa
// stays.
(() => {
  const V = document.currentScript?.dataset.v || "1";
  const SRC = { idle: `media/santa-idle.mp4?v=${V}`, talk: `media/santa-talk.mp4?v=${V}`, wave: `media/santa-wave.mp4?v=${V}` };
  const POSTER = `media/santa-poster.jpg?v=${V}`;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const QUIET_MS = 560; // a pause shorter than this (a comma, a breath, a sentence break) keeps Santa talking
  const XFADE = 0.45;   // seconds the two copies overlap at the loop point

  function video(src) {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.loop = false;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.poster = POSTER;
    v.src = src;
    return v;
  }
  const play = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };

  // One clip that loops seamlessly between `from` and the end, using two copies.
  function seamless(kind, from) {
    const box = document.createElement("div");
    box.className = `santa-clip-box clip-${kind}`;
    const a = video(SRC[kind]), b = video(SRC[kind]);
    for (const v of [a, b]) { v.className = "santa-clip"; v.style.transition = `opacity ${XFADE}s linear`; box.appendChild(v); }
    b.style.opacity = "0";
    let front = a, back = b, running = false, swapping = false;

    function step() {
      if (!running) return;
      const d = front.duration;
      if (d && !swapping && front.currentTime >= d - XFADE - 0.05) {
        swapping = true;
        back.currentTime = from;
        play(back);
        back.style.opacity = "1";
        front.style.opacity = "0";
        const old = front;
        front = back; back = old;
        setTimeout(() => { old.pause(); swapping = false; }, XFADE * 1000 + 60);
      }
      requestAnimationFrame(step);
    }
    return {
      box, first: a,
      start(at) {
        if (running) return;
        running = true;
        if (typeof at === "number") front.currentTime = at;
        play(front);
        requestAnimationFrame(step);
      },
      stop() { running = false; front.pause(); back.pause(); },
    };
  }

  document.querySelectorAll(".portrait").forEach((portrait) => {
    const live = portrait.id === "orb"; // the call portrait talks; the card one just waves
    const wrap = document.createElement("div");
    wrap.className = "santa-video";
    // the talking clip opens with the wave; loop only the part after his hand comes down
    const idle = seamless(live ? "idle" : "wave", 0);
    wrap.appendChild(idle.box);
    const talk = live ? seamless("talk", 1.4) : null;
    if (talk) wrap.appendChild(talk.box);
    portrait.appendChild(wrap);

    idle.first.addEventListener("loadeddata", () => {
      portrait.classList.add("has-video");
      if (!reduce) idle.start();
    }, { once: true });
    idle.first.addEventListener("error", () => { wrap.remove(); portrait.classList.remove("has-video"); }, { once: true });
    if (!talk) return;

    let talking = false, lastSound = 0, startedOnce = false, stopTimer = 0;
    function setTalking(on) {
      if (on === talking) return;
      talking = on;
      wrap.classList.toggle("talking", on);
      clearTimeout(stopTimer);
      if (on) {
        talk.start(startedOnce ? undefined : 1.4); // carry on from where he paused
        startedOnce = true;
      } else {
        // let the fade finish, then hold the talking clip where it is
        stopTimer = setTimeout(() => { if (!talking) talk.stop(); }, 300);
      }
    }
    (function tick() {
      const now = performance.now();
      const speaking = portrait.dataset.state === "speaking";
      if (speaking && portrait.dataset.viseme && portrait.dataset.viseme !== "rest") lastSound = now;
      // stay on the talking clip until the voice has been quiet a moment, even between sentences
      setTalking(now - lastSound < QUIET_MS);
      requestAnimationFrame(tick);
    })();
  });
})();
