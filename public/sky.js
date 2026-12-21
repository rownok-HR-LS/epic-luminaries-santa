// Quiet snowfall behind the page: the December night the page is set in.
(() => {
  const canvas = document.getElementById("sky");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w, h, dpr, flakes = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  const newFlake = (anywhere) => ({
    x: rand(0, w), y: anywhere ? rand(0, h) : -4,
    r: rand(1, 2.6), vy: rand(0.25, 0.7), drift: rand(0, Math.PI * 2), a: rand(0.25, 0.6),
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: Math.round((w * h) / 16000) }, () => newFlake(true));
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#9fb4c8";
    for (const f of flakes) {
      if (!reduce) {
        f.y += f.vy;
        f.x += Math.sin(t / 2000 + f.drift) * 0.2;
        if (f.y > h + 4) Object.assign(f, newFlake(false));
      }
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);
})();
