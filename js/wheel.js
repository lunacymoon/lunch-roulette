// Canvas 轉盤繪製
import { segments, TAU } from './logic.js';

const PALETTE = [
  '#FF8A65', '#FFD54F', '#81C784', '#4FC3F7', '#BA68C8', '#F06292',
  '#AED581', '#FFB74D', '#4DB6AC', '#9575CD', '#E57373', '#64B5F6',
];
const FONT = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif';

/** 第 i 個（共 n 個）選項的顏色；避免首尾相鄰同色。 */
export function colorFor(i, n) {
  let c = i % PALETTE.length;
  if (n > 1 && i === n - 1 && c === 0) c = 1;
  return PALETTE[c];
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length > 1) {
    chars.pop();
    const t = chars.join('') + '…';
    if (ctx.measureText(t).width <= maxWidth) return t;
  }
  return chars.join('');
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{options: {name:string, weight:number}[], rotation:number, excluded:Set<number>, theme:Record<string,string>, emptyLabel?:string}} p
 */
export function drawWheel(canvas, { options, rotation, excluded, theme, emptyLabel = '' }) {
  const size = canvas.clientWidth;
  if (!size) return;
  const dpr = window.devicePixelRatio || 1;
  const px = Math.round(size * dpr);
  if (canvas.width !== px || canvas.height !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const c = size / 2;
  const R = c - 2; // 外框
  const r = R - 12; // 扇形

  // 外框
  ctx.beginPath();
  ctx.arc(c, c, R, 0, TAU);
  ctx.fillStyle = theme.ring;
  ctx.fill();

  if (!options.length) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, TAU);
    ctx.fillStyle = theme.muted;
    ctx.fill();
    ctx.fillStyle = theme.mutedText;
    ctx.font = `700 ${Math.max(14, size * 0.05)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (emptyLabel) ctx.fillText(fitText(ctx, emptyLabel, r * 1.6), c, c + r * 0.45);
    return;
  }

  const segs = segments(options);
  const n = options.length;
  segs.forEach((s, i) => {
    const a0 = s.start + rotation;
    const a1 = s.end + rotation;
    const off = excluded.has(i);
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = off ? theme.muted : colorFor(i, n);
    ctx.fill();
    if (n > 1) {
      ctx.strokeStyle = theme.divider;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 文字（徑向）
    const span = a1 - a0;
    const fontSize = Math.max(9, Math.min(r * 0.1, span * r * 0.5, 22));
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(a0 + span / 2);
    ctx.font = `700 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = off ? theme.mutedText : '#2b1d12';
    const label = fitText(ctx, options[i].name, r * 0.62);
    const x = r - 14;
    ctx.fillText(label, x, 0);
    if (off) {
      const w = ctx.measureText(label).width;
      ctx.beginPath();
      ctx.moveTo(x - w, 0);
      ctx.lineTo(x, 0);
      ctx.strokeStyle = theme.mutedText;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  });

  // 外框小燈泡（固定不轉，比較像真的轉盤）
  const bulbs = 18;
  for (let k = 0; k < bulbs; k++) {
    const a = (k / bulbs) * TAU;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * (R - 6), c + Math.sin(a) * (R - 6), Math.max(2, size * 0.008), 0, TAU);
    ctx.fillStyle = theme.bulb;
    ctx.fill();
  }

  // 中心陰影圈（按鈕底座）
  ctx.beginPath();
  ctx.arc(c, c, r * 0.27, 0, TAU);
  ctx.fillStyle = theme.ring;
  ctx.fill();
}
