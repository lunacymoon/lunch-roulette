// 輕量彩帶特效（無外部依賴）
const COLORS = ['#FF8A65', '#FFD54F', '#81C784', '#4FC3F7', '#BA68C8', '#F06292', '#FFB74D'];

export function createConfetti(canvas) {
  const ctx = canvas.getContext('2d');
  let parts = [];
  let raf = 0;
  let w = 0;
  let h = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    parts = parts.filter((p) => p.y < h + 30 && p.life < 260);
    for (const p of parts) {
      p.life++;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.32;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.life * p.flip));
      ctx.globalAlpha = Math.min(1, (260 - p.life) / 40);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (parts.length) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function burst({ x = window.innerWidth / 2, y = window.innerHeight / 2, count = 150 } = {}) {
    resize();
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const speed = 6 + Math.random() * 11;
      parts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        flip: 0.05 + Math.random() * 0.15,
        size: 7 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        life: 0,
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }

  return { burst };
}
