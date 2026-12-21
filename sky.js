// Falling snow and rising gold dust behind the page.
(() => {
  const canvas = document.getElementById("sky");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w, h, dpr, flakes = [], dust = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const area = (w * h) / 10000;
    flakes = Array.from({ length: Math.round(area * 0.9) }, () => newFlake(true));
    dust = Array.from({ length: Math.round(area * 0.35) }, () => newDust(true));
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  function newFlake(anywhere) {
    return { x: rand(0, w), y: anywhere ? rand(0, h) : -6, r: rand(0.6, 2.2), vy: rand(0.25, 0.9), drift: rand(0, Math.PI * 2), a: rand(0.25, 0.8) };
  }
  function newDust(anywhere) {
    return { x: rand(0, w), y: anywhere ? rand(0, h) : h + 6, r: rand(0.4, 1.4), vy: rand(0.08, 0.3), tw: rand(0, Math.PI * 2), a: rand(0.2, 0.7) };
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      if (!reduce) {
        f.y += f.vy;
        f.x += Math.sin(t / 1600 + f.drift) * 0.3;
        if (f.y > h + 6) Object.assign(f, newFlake(false));
      }
      ctx.globalAlpha = f.a;
      ctx.fillStyle = "#f5f0e6";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const d of dust) {
      if (!reduce) {
        d.y -= d.vy;
        if (d.y < -6) Object.assign(d, newDust(false));
      }
      ctx.globalAlpha = d.a * (0.55 + 0.45 * Math.sin(t / 700 + d.tw));
      ctx.fillStyle = "#e0b65c";
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);
})();
