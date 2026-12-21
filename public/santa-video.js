// Santa on video. The home card plays Santa waving hello. The call portrait has two clips: Santa
// listening and Santa talking. The talking clip is an 8-second Flow scene whose first and last frame
// are the same pose, so it loops with no visible jump. Santa switches to it when his voice starts and
// stays on it for the whole reply, however many sentences, and only goes back to listening when the
// reply is finished. santa.js sets data-state ("speaking" for a whole reply) and data-viseme (mouth
// shapes) on the portrait.
//
// Each clip plays from two copies that dissolve into each other at the loop point. After a reply the
// talking clip carries on from where it stopped next time. If the clips can't play, the drawn Santa
// stays.
(() => {
  const V = document.currentScript?.dataset.v || "1";
  const SRC = { idle: `media/santa-idle.mp4?v=${V}`, talk: `media/santa-talk.mp4?v=${V}`, wave: `media/santa-wave.mp4?v=${V}` };
  const POSTER = `media/santa-poster.jpg?v=${V}`;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    const idle = seamless(live ? "idle" : "wave", 0);
    wrap.appendChild(idle.box);
    const talk = live ? seamless("talk", 0) : null;
    if (talk) wrap.appendChild(talk.box);
    portrait.appendChild(wrap);

    idle.first.addEventListener("loadeddata", () => {
      portrait.classList.add("has-video");
      if (!reduce) idle.start();
    }, { once: true });
    idle.first.addEventListener("error", () => { wrap.remove(); portrait.classList.remove("has-video"); }, { once: true });
    if (!talk) return;

    let talking = false, voiceStarted = false, startedOnce = false, stopTimer = 0;
    function setTalking(on) {
      if (on === talking) return;
      talking = on;
      wrap.classList.toggle("talking", on);
      clearTimeout(stopTimer);
      if (on) {
        talk.start(startedOnce ? undefined : 0); // carry on from where the last reply stopped
        startedOnce = true;
      } else {
        // let the fade finish, then hold the talking clip where it is
        stopTimer = setTimeout(() => { if (!talking) talk.stop(); }, 300);
      }
    }
    (function tick() {
      // talk from the first sound of a reply until the whole reply is finished
      const speaking = portrait.dataset.state === "speaking";
      if (!speaking) voiceStarted = false;
      else if (portrait.dataset.viseme && portrait.dataset.viseme !== "rest") voiceStarted = true;
      setTalking(speaking && voiceStarted);
      requestAnimationFrame(tick);
    })();
  });
})();
