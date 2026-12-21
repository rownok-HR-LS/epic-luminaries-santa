// Santa on video. The home card plays Santa waving hello. The call portrait has two clips made
// from the same pose: one of Santa listening, one of him talking. While he speaks, the talking clip shows; whenever his voice pauses
// (between phrases, at commas and full stops, while he listens) it fades back to the listening clip.
// The pauses come from the lip-sync engine in santa.js, which sets data-viseme on the portrait.
// If the clips can't play, the drawn Santa stays.
(() => {
  const V = document.currentScript?.dataset.v || "1";
  const SRC = { idle: `media/santa-idle.mp4?v=${V}`, talk: `media/santa-talk.mp4?v=${V}`, wave: `media/santa-wave.mp4?v=${V}` };
  const POSTER = `media/santa-poster.jpg?v=${V}`;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const QUIET_MS = 260; // how long the voice must pause before the mouth stops
  const TALK_FROM = 1.4; // the talking clip opens with the wave; loop only the part after his hand comes down

  function clip(kind) {
    const v = document.createElement("video");
    v.className = `santa-clip clip-${kind}`;
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.poster = POSTER;
    v.src = SRC[kind];
    return v;
  }

  function play(v) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }

  document.querySelectorAll(".portrait").forEach((portrait) => {
    const live = portrait.id === "orb"; // the call portrait talks; the card one just waves
    const wrap = document.createElement("div");
    wrap.className = "santa-video";
    const idle = clip(live ? "idle" : "wave");
    wrap.appendChild(idle);
    let talk = null;
    if (live) { talk = clip("talk"); talk.loop = false; wrap.appendChild(talk); }
    portrait.appendChild(wrap);

    idle.addEventListener("loadeddata", () => {
      portrait.classList.add("has-video");
      if (!reduce) play(idle);
    }, { once: true });
    idle.addEventListener("error", () => { wrap.remove(); portrait.classList.remove("has-video"); }, { once: true });
    if (!live) return;

    let talking = false, lastSound = 0;
    function setTalking(on) {
      if (on === talking) return;
      talking = on;
      wrap.classList.toggle("talking", on);
      if (on) {
        // pick up somewhere new in the talking part each time, so phrases don't all look the same
        const d = talk.duration || 4;
        if (talk.paused) talk.currentTime = TALK_FROM + Math.random() * Math.max(0, d - TALK_FROM - 1);
        play(talk);
      }
    }
    // Watch the mouth shapes the lip-sync engine writes.
    new MutationObserver(() => {
      const speaking = portrait.dataset.state === "speaking";
      if (speaking && portrait.dataset.viseme && portrait.dataset.viseme !== "rest") {
        lastSound = performance.now();
        setTalking(true);
      }
      if (!speaking) setTalking(false);
    }).observe(portrait, { attributes: true, attributeFilter: ["data-viseme", "data-state"] });
    (function tick() {
      const now = performance.now();
      if (portrait.dataset.state === "speaking" && portrait.dataset.viseme && portrait.dataset.viseme !== "rest") { lastSound = now; setTalking(true); }
      if (talking && now - lastSound > QUIET_MS) setTalking(false);
      if (talk.duration && talk.currentTime >= talk.duration - 0.1) talk.currentTime = TALK_FROM;
      requestAnimationFrame(tick);
    })();
    // Pause the hidden talking clip after it fades out, so it picks up fresh next time.
    talk.addEventListener("transitionend", () => { if (!talking) talk.pause(); });
    talk.addEventListener("ended", () => { talk.currentTime = TALK_FROM; if (talking) play(talk); });
  });
})();
