(() => {
  const canvas = document.getElementById("fireworks");
  const scene = document.getElementById("gift");
  if (!canvas || !scene) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const palette = ["#ffd36f", "#ffb84d", "#ffe9b3", "#f5a36e", "#f2a8bd", "#fff7dc"];
  let width = 0, height = 0, dpr = 1;
  let raf = 0, lastTime = 0, nextLaunch = 0;
  const rockets = [];
  const sparks = [];
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (values) => values[Math.floor(Math.random() * values.length)];

  function resize() {
    const rect = scene.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // A visible rocket rises from the bottom, leaving a bright moving tail.
  function launch(x = random(width * .09, width * .91)) {
    rockets.push({
      x, y: height + 12,
      targetY: random(height * .075, height * .23),
      speed: random(5.7, 7.8),
      color: pick(palette),
      trail: [],
      phase: random(0, Math.PI * 2)
    });
  }

  function burst(x, y, color) {
    const count = Math.floor(random(82, 118));
    const rotation = random(0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const angle = rotation + Math.PI * 2 * i / count + random(-.035, .035);
      const velocity = random(1.25, 4.35);
      sparks.push({
        x, y, previousX: x, previousY: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        drag: random(.982, .991),
        gravity: random(.018, .035),
        life: random(54, 94),
        maxLife: 94,
        size: random(.7, 1.65),
        color: Math.random() < .18 ? "#fff7dc" : color,
        twinkle: Math.random() < .42
      });
    }
    // A smaller inner ring gives each firework a bright, crisp centre.
    for (let i = 0; i < 30; i++) {
      const angle = rotation + Math.PI * 2 * i / 30;
      const velocity = random(1.0, 2.0);
      sparks.push({
        x, y, previousX: x, previousY: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        drag: .986, gravity: .022,
        life: random(30, 50), maxLife: 50,
        size: random(.45, .95), color: "#fff1c4", twinkle: true
      });
    }
  }

  function drawRocket(rocket, now) {
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 18) rocket.trail.shift();

    ctx.save();
    ctx.lineCap = "round";
    for (let i = 1; i < rocket.trail.length; i++) {
      const intensity = i / rocket.trail.length;
      ctx.globalAlpha = intensity * .6;
      ctx.strokeStyle = rocket.color;
      ctx.lineWidth = 1.9 * intensity;
      ctx.shadowColor = rocket.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(rocket.trail[i - 1].x, rocket.trail[i - 1].y);
      ctx.lineTo(rocket.trail[i].x, rocket.trail[i].y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(rocket.x, rocket.y, 2 + Math.sin(now * .035 + rocket.phase) * .45, 0, Math.PI * 2);
    ctx.fillStyle = "#fff9e8";
    ctx.shadowColor = rocket.color;
    ctx.shadowBlur = 17;
    ctx.fill();
    ctx.restore();
  }

  function drawSparks(now, delta) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const particle = sparks[i];
      particle.previousX = particle.x;
      particle.previousY = particle.y;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + particle.gravity * delta;
      particle.life -= delta;
      if (particle.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      const fade = Math.min(1, particle.life / 18);
      const flicker = particle.twinkle ? .68 + .32 * Math.sin(now * .04 + particle.x) : 1;
      ctx.globalAlpha = fade * flicker;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = particle.size;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = particle.twinkle ? 11 : 5;
      ctx.beginPath();
      ctx.moveTo(particle.previousX, particle.previousY);
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * .55, 0, Math.PI * 2);
      ctx.fillStyle = particle.color;
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    if (!lastTime) lastTime = now;
    const delta = Math.min(2.2, (now - lastTime) / 16.667 || 1);
    lastTime = now;
    ctx.clearRect(0, 0, width, height);

    if (now >= nextLaunch) {
      launch();
      if (Math.random() < .26) launch(random(width * .15, width * .85));
      nextLaunch = now + random(1100, 1750);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      rocket.y -= rocket.speed * delta;
      drawRocket(rocket, now);
      if (rocket.y <= rocket.targetY) {
        burst(rocket.x, rocket.y, rocket.color);
        rockets.splice(i, 1);
      }
    }

    drawSparks(now, delta);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (!raf && !document.hidden) {
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ctx.clearRect(0, 0, width, height);
  }

  resize();
  start();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  // Tap anywhere to add a one-off burst without interrupting the automatic launches.
  scene.addEventListener("pointerdown", (event) => {
    const rect = scene.getBoundingClientRect();
    burst(event.clientX - rect.left, event.clientY - rect.top, pick(palette));
    start();
  });
})();