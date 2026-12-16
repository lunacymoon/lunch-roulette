// 純邏輯模組：不碰 DOM、不碰 localStorage，方便在 tests.html 中測試。

export const MAX_OPTIONS = 40;
export const MAX_NAME_LEN = 20;
export const MIN_WEIGHT = 1;
export const MAX_WEIGHT = 5;
export const MAX_HISTORY = 20;
export const TAU = Math.PI * 2;
/** 指針在正上方（canvas 角度，順時針、0 = 右方） */
export const POINTER_ANGLE = -Math.PI / 2;

/** 清理選項名稱：移除分隔用字元與控制字元、合併空白、限制長度（以字元計，emoji 安全）。 */
export function cleanName(name) {
  const s = String(name ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[|*\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, MAX_NAME_LEN).join('').trim();
}

/** 權重限制在 MIN_WEIGHT..MAX_WEIGHT 的整數，無效值回傳 1。 */
export function clampWeight(w) {
  const n = Math.round(Number(w));
  if (!Number.isFinite(n)) return MIN_WEIGHT;
  return Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, n));
}

/** 正規化選項清單：接受字串或 {name, weight}，去重、去空、限制數量。 */
export function sanitizeOptions(list) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    const raw = typeof item === 'string' ? { name: item } : (item || {});
    const name = cleanName(raw.name);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, weight: raw.weight === undefined ? 1 : clampWeight(raw.weight) });
    if (out.length >= MAX_OPTIONS) break;
  }
  return out;
}

/** 把一段使用者輸入（可用逗號、頓號、換行分隔）拆成多個名稱。 */
export function splitInput(text) {
  return String(text ?? '')
    .split(/[,，、;；\n]+/)
    .map(cleanName)
    .filter(Boolean);
}

/** 選項清單 → URL hash，例如 `#l=%E7%89%9B%E8%82%89%E9%BA%B5*2|...`（經 encodeURIComponent）。 */
export function optionsToHash(options) {
  const s = sanitizeOptions(options)
    .map((o) => (o.weight > 1 ? `${o.name}*${o.weight}` : o.name))
    .join('|');
  return '#l=' + encodeURIComponent(s);
}

/** URL hash → 選項清單；格式不符或解碼失敗回傳 null。 */
export function hashToOptions(hash) {
  const m = /(?:^#?|&)l=([^&]*)/.exec(String(hash ?? ''));
  if (!m) return null;
  let s;
  try {
    s = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  const list = s.split('|').map((part) => {
    const mm = /^(.*)\*(\d{1,2})$/.exec(part);
    return mm ? { name: mm[1], weight: Number(mm[2]) } : { name: part };
  });
  const out = sanitizeOptions(list);
  return out.length ? out : null;
}

/** 新增一筆歷史（最新的在最前面），保留最多 max 筆。 */
export function addToHistory(history, name, max = MAX_HISTORY) {
  const list = Array.isArray(history) ? history : [];
  return [name, ...list].slice(0, Math.max(0, max));
}

/**
 * 回傳可抽的選項索引。排除最近 avoidN 次吃過的；
 * 若全部都被排除，則放寬條件（relaxed = true）回傳全部。
 */
export function eligibleIndices(options, history = [], avoidN = 0) {
  const all = options.map((_, i) => i);
  if (!avoidN || avoidN <= 0 || !history.length) return { indices: all, relaxed: false };
  const recent = new Set(history.slice(0, avoidN));
  const indices = all.filter((i) => !recent.has(options[i].name));
  if (!indices.length) return { indices: all, relaxed: true };
  return { indices, relaxed: false };
}

/** 依權重從指定索引中抽一個；rand 可注入以便測試。空清單回傳 -1。 */
export function weightedPick(options, indices = options.map((_, i) => i), rand = Math.random) {
  if (!indices.length) return -1;
  const total = indices.reduce((sum, i) => sum + clampWeight(options[i].weight), 0);
  let r = rand() * total;
  for (const i of indices) {
    r -= clampWeight(options[i].weight);
    if (r < 0) return i;
  }
  return indices[indices.length - 1];
}

/** 抽中機率（0..1），以索引為鍵。 */
export function probabilities(options, indices) {
  const total = indices.reduce((sum, i) => sum + clampWeight(options[i].weight), 0);
  const map = new Map();
  for (const i of indices) map.set(i, total ? clampWeight(options[i].weight) / total : 0);
  return map;
}

/** 依權重切分圓盤：回傳每個選項的 {start, end}（弧度，0..2π）。 */
export function segments(options) {
  const total = options.reduce((sum, o) => sum + clampWeight(o.weight), 0);
  let acc = 0;
  return options.map((o) => {
    const start = acc;
    acc += (clampWeight(o.weight) / total) * TAU;
    return { start, end: acc };
  });
}

export function normalizeAngle(a) {
  return ((a % TAU) + TAU) % TAU;
}

/**
 * 計算最終旋轉角度，讓指針落在 seg 內（避開邊界 15%），並至少多轉 spins 圈。
 * 結果必定 >= current。
 */
export function targetRotation(current, seg, spins = 5, rand = Math.random, pointer = POINTER_ANGLE) {
  const within = seg.start + (seg.end - seg.start) * (0.15 + 0.7 * rand());
  const delta = normalizeAngle(pointer - within - current);
  return current + spins * TAU + delta;
}

/** 目前旋轉角度下，指針指到哪個選項。 */
export function indexAtAngle(rotation, segs, pointer = POINTER_ANGLE) {
  const a = normalizeAngle(pointer - rotation);
  for (let i = 0; i < segs.length; i++) {
    if (a >= segs[i].start && a < segs[i].end) return i;
  }
  return segs.length - 1;
}

export function easeOutQuart(t) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 4);
}
