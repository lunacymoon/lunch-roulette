// 介面與互動。純邏輯在 logic.js。
import {
  MAX_OPTIONS, MAX_HISTORY, MIN_WEIGHT, MAX_WEIGHT, TAU,
  sanitizeOptions, splitInput, clampWeight, optionsToHash, hashToOptions,
  addToHistory, eligibleIndices, weightedPick, probabilities,
  segments, targetRotation, indexAtAngle, easeOutQuart,
} from './logic.js';
import { drawWheel, colorFor } from './wheel.js';
import { createConfetti } from './confetti.js';

const STORAGE_KEY = 'lunch-roulette:v1';

const PRESETS = {
  便當: ['雞腿便當', '排骨便當', '控肉便當', '三寶飯', '燒臘便當', '魚排便當', '咖哩飯'],
  麵: ['牛肉麵', '乾麵', '陽春麵', '拉麵', '義大利麵', '鍋燒意麵', '涼麵', '炸醬麵'],
  火鍋: ['麻辣鍋', '小火鍋', '涮涮鍋', '薑母鴨', '羊肉爐', '壽喜燒', '石頭火鍋'],
  速食: ['漢堡', '炸雞', '披薩', '潛艇堡', '墨西哥捲餅', '熱狗堡'],
  早午餐: ['蛋餅', '鬆餅', '班尼迪克蛋', '總匯三明治', '法式吐司', '蘿蔔糕', '飯糰'],
};
const DEFAULT_OPTIONS = ['便當', '牛肉麵', '滷肉飯', '水餃', '拉麵', '小火鍋', '自助餐', '越南河粉'];

const $ = (id) => document.getElementById(id);
const els = {
  wrap: $('wheel-wrap'),
  wheel: $('wheel'),
  pointer: $('pointer'),
  spinBtn: $('spin-btn'),
  hint: $('spin-hint'),
  result: $('result'),
  resultActions: $('result-actions'),
  acceptBtn: $('accept-btn'),
  respinBtn: $('respin-btn'),
  addForm: $('add-form'),
  newOption: $('new-option'),
  list: $('option-list'),
  listEmpty: $('option-empty'),
  count: $('option-count'),
  shareBtn: $('share-btn'),
  shareFallback: $('share-fallback'),
  clearBtn: $('clear-btn'),
  optionsFieldset: $('options-fieldset'),
  historyFieldset: $('history-fieldset'),
  avoidRecent: $('avoid-recent'),
  avoidN: $('avoid-n'),
  historyList: $('history-list'),
  historyEmpty: $('history-empty'),
  clearHistory: $('clear-history'),
  toast: $('toast'),
  confetti: $('confetti'),
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
const confetti = createConfetti(els.confetti);

const state = {
  options: sanitizeOptions(DEFAULT_OPTIONS),
  history: [],
  avoidRecent: true,
  avoidN: 3,
  rotation: 0,
  spinning: false,
  pending: null,
};

let theme = readTheme();

/* ---------- 儲存 ---------- */

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (Array.isArray(d.options)) state.options = sanitizeOptions(d.options);
    if (Array.isArray(d.history)) state.history = d.history.filter((x) => typeof x === 'string').slice(0, MAX_HISTORY);
    if (typeof d.avoidRecent === 'boolean') state.avoidRecent = d.avoidRecent;
    if (Number.isFinite(d.avoidN)) state.avoidN = clampN(d.avoidN);
  } catch {
    /* 無痕模式或資料損毀：使用預設值 */
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      options: state.options,
      history: state.history,
      avoidRecent: state.avoidRecent,
      avoidN: state.avoidN,
    }));
  } catch {
    /* 忽略 */
  }
}

function clampN(n) {
  return Math.min(10, Math.max(1, Math.round(Number(n)) || 1));
}

/* ---------- 工具 ---------- */

function readTheme() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  return {
    ring: v('--wheel-ring', '#3b2a1e'),
    divider: v('--wheel-divider', '#ffffff'),
    muted: v('--wheel-muted', '#d6d3d1'),
    mutedText: v('--wheel-muted-text', '#78716c'),
    bulb: v('--wheel-bulb', '#ffe8a3'),
  };
}

let toastTimer = 0;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function currentEligibility() {
  const avoidN = state.avoidRecent ? state.avoidN : 0;
  return eligibleIndices(state.options, state.history, avoidN);
}

/* ---------- 繪製 ---------- */

function renderWheel() {
  const { indices, relaxed } = currentEligibility();
  const allowed = new Set(indices);
  const excluded = new Set();
  if (!relaxed) state.options.forEach((_, i) => { if (!allowed.has(i)) excluded.add(i); });
  drawWheel(els.wheel, { options: state.options, rotation: state.rotation, excluded, theme });
}

function renderList() {
  const focusKey = document.activeElement?.dataset?.focusKey;
  const { indices, relaxed } = currentEligibility();
  const probs = probabilities(state.options, indices);
  const n = state.options.length;

  els.list.replaceChildren(...state.options.map((o, i) => {
    const li = document.createElement('li');
    li.className = 'option-item';
    const off = !probs.has(i);
    if (off) li.classList.add('is-excluded');

    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = off ? 'var(--wheel-muted)' : colorFor(i, n);
    swatch.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = o.name;
    if (off) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = '最近吃過';
      name.append(' ', badge);
    }

    const pct = document.createElement('span');
    pct.className = 'pct';
    pct.textContent = off ? '—' : `${Math.round((probs.get(i) || 0) * 100)}%`;
    pct.title = '抽中機率';

    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    stepper.setAttribute('role', 'group');
    stepper.setAttribute('aria-label', `「${o.name}」權重`);
    const minus = makeBtn('−', `降低「${o.name}」權重（目前 ${o.weight}）`, () => setWeight(i, o.weight - 1), `w-${o.name}-dec`);
    minus.disabled = o.weight <= MIN_WEIGHT;
    const val = document.createElement('span');
    val.className = 'weight';
    val.textContent = `×${o.weight}`;
    val.setAttribute('aria-hidden', 'true');
    const plus = makeBtn('+', `提高「${o.name}」權重（目前 ${o.weight}）`, () => setWeight(i, o.weight + 1), `w-${o.name}-inc`);
    plus.disabled = o.weight >= MAX_WEIGHT;
    stepper.append(minus, val, plus);

    const del = makeBtn('✕', `刪除「${o.name}」`, () => removeOption(i), `del-${i}`);
    del.classList.add('icon-btn', 'danger');

    li.append(swatch, name, pct, stepper, del);
    return li;
  }));

  els.listEmpty.hidden = n > 0;
  els.count.textContent = `${n} / ${MAX_OPTIONS}`;
  els.wheel.setAttribute('aria-label', n
    ? `午餐輪盤，共 ${n} 個選項：${state.options.map((o) => o.name).join('、')}`
    : '午餐輪盤（目前沒有選項）');

  let hint = '';
  if (n < 2) hint = '至少需要 2 個選項才能轉喔！';
  else if (relaxed) hint = '最近都吃過了，這次就不排除囉。';
  else if (indices.length < n) hint = `已排除最近吃過的 ${n - indices.length} 個選項。`;
  els.hint.textContent = hint;
  els.spinBtn.setAttribute('aria-disabled', String(n < 2));

  if (focusKey) {
    const target = els.list.querySelector(`[data-focus-key="${CSS.escape(focusKey)}"]`);
    // 權重到上下限時按鈕會被停用，改把焦點交給同組的另一顆
    const next = target?.disabled ? target.parentElement.querySelector('button:not(:disabled)') : target;
    next?.focus();
  }
}

function makeBtn(text, label, onClick, focusKey) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mini-btn';
  b.textContent = text;
  b.setAttribute('aria-label', label);
  if (focusKey) b.dataset.focusKey = focusKey;
  b.addEventListener('click', onClick);
  return b;
}

function renderHistory() {
  const avoidN = state.avoidRecent ? state.avoidN : 0;
  els.historyList.replaceChildren(...state.history.map((name, i) => {
    const li = document.createElement('li');
    li.textContent = name;
    if (i < avoidN) {
      li.classList.add('is-active');
      const tag = document.createElement('span');
      tag.className = 'badge';
      tag.textContent = '排除中';
      li.append(' ', tag);
    }
    return li;
  }));
  els.historyEmpty.hidden = state.history.length > 0;
  els.clearHistory.disabled = state.history.length === 0;
  els.avoidRecent.checked = state.avoidRecent;
  els.avoidN.value = String(state.avoidN);
  els.avoidN.disabled = !state.avoidRecent;
}

function renderAll() {
  renderList();
  renderHistory();
  renderWheel();
}

/* ---------- 選項操作 ---------- */

function commit() {
  save();
  hideResult();
  renderAll();
}

function addOptions(text) {
  const names = splitInput(text);
  if (!names.length) {
    toast('請輸入選項名稱');
    return;
  }
  const existing = new Set(state.options.map((o) => o.name));
  const fresh = names.filter((x) => !existing.has(x));
  if (!fresh.length) {
    toast(`「${names[0]}」已經在清單裡了`);
    return;
  }
  const room = MAX_OPTIONS - state.options.length;
  if (room <= 0) {
    toast(`最多 ${MAX_OPTIONS} 個選項`);
    return;
  }
  state.options = sanitizeOptions([...state.options, ...fresh.slice(0, room)]);
  commit();
  const added = Math.min(fresh.length, room);
  toast(added === 1 ? `已新增「${fresh[0]}」` : `已新增 ${added} 個選項`);
}

function removeOption(i) {
  if (state.spinning) return;
  const [removed] = state.options.splice(i, 1);
  commit();
  toast(`已刪除「${removed.name}」`);
  // 焦點移到下一個刪除鈕，沒有的話回到輸入框
  const btns = els.list.querySelectorAll('.icon-btn');
  (btns[Math.min(i, btns.length - 1)] || els.newOption).focus();
}

function setWeight(i, w) {
  if (state.spinning) return;
  state.options[i].weight = clampWeight(w);
  commit();
}

function applyPreset(key) {
  const list = PRESETS[key];
  if (!list) return;
  const isUntouched = state.options.length === 0
    || [DEFAULT_OPTIONS, ...Object.values(PRESETS)].some((p) =>
      p.length === state.options.length && p.every((name, i) => state.options[i].name === name && state.options[i].weight === 1));
  if (!isUntouched && !window.confirm(`要用「${key}」懶人包取代目前的 ${state.options.length} 個選項嗎？`)) return;
  state.options = sanitizeOptions(list);
  commit();
  toast(`已套用「${key}」懶人包`);
}

/* ---------- 轉盤 ---------- */

function hideResult() {
  state.pending = null;
  els.resultActions.hidden = true;
}

function tick() {
  els.pointer.classList.remove('tick');
  // 強制 reflow 以重新播放動畫
  void els.pointer.offsetWidth;
  els.pointer.classList.add('tick');
}

function setSpinning(on) {
  state.spinning = on;
  els.wrap.classList.toggle('is-spinning', on);
  els.spinBtn.setAttribute('aria-disabled', String(on || state.options.length < 2));
  els.optionsFieldset.disabled = on;
  els.historyFieldset.disabled = on;
  els.respinBtn.disabled = on;
}

function spin() {
  if (state.spinning) return;
  if (state.options.length < 2) {
    toast('至少需要 2 個選項才能轉喔！');
    els.newOption.focus();
    return;
  }
  const { indices } = currentEligibility();
  const idx = weightedPick(state.options, indices);
  const segs = segments(state.options);
  const from = state.rotation;
  const still = reduceMotion.matches;
  const to = targetRotation(from, segs[idx], still ? 0 : 5 + Math.floor(Math.random() * 3));

  hideResult();
  els.result.classList.remove('pop');

  if (still) {
    state.rotation = to % TAU;
    renderWheel();
    finish(idx);
    return;
  }

  setSpinning(true);
  const duration = 4200 + Math.random() * 1200;
  const start = performance.now();
  let lastIdx = indexAtAngle(from, segs);

  const frame = (now) => {
    const t = Math.min(1, (now - start) / duration);
    state.rotation = from + (to - from) * easeOutQuart(t);
    const cur = indexAtAngle(state.rotation, segs);
    if (cur !== lastIdx) {
      lastIdx = cur;
      tick();
    }
    renderWheel();
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      state.rotation = to % TAU;
      setSpinning(false);
      finish(idx);
    }
  };
  requestAnimationFrame(frame);
}

const CHEERS = ['就決定是', '命運選中了', '今天的午餐是', '肚子說要吃'];

function finish(idx) {
  const name = state.options[idx].name;
  state.pending = name;
  const cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
  els.result.textContent = `🎉 ${cheer}「${name}」！`;
  els.resultActions.hidden = false;
  if (!reduceMotion.matches) {
    void els.result.offsetWidth;
    els.result.classList.add('pop');
    const rect = els.wrap.getBoundingClientRect();
    confetti.burst({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }
}

function accept() {
  if (!state.pending) return;
  const name = state.pending;
  state.history = addToHistory(state.history, name, MAX_HISTORY);
  save();
  hideResult();
  els.result.textContent = `✅ 已記錄：今天吃「${name}」，好好享用！`;
  renderAll();
  els.spinBtn.focus();
}

/* ---------- 分享 ---------- */

function shareUrl() {
  return `${location.origin}${location.pathname}${optionsToHash(state.options)}`;
}

async function share() {
  if (!state.options.length) {
    toast('先新增選項再分享吧！');
    return;
  }
  const url = shareUrl();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (navigator.share && coarse) {
    try {
      await navigator.share({ title: '今天吃什麼？午餐輪盤', text: '幫我決定午餐吃什麼！', url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    els.shareFallback.hidden = true;
    toast('連結已複製，貼給朋友吧！');
  } catch {
    els.shareFallback.value = url;
    els.shareFallback.hidden = false;
    els.shareFallback.focus();
    els.shareFallback.select();
    toast('無法自動複製，請手動複製下方連結');
  }
}

function importFromHash() {
  const fromHash = hashToOptions(location.hash);
  if (!fromHash) return false;
  state.options = fromHash;
  save();
  // 匯入後清掉 hash，之後重新整理會使用 localStorage 中的清單
  window.history.replaceState(null, '', location.pathname + location.search);
  return true;
}

/* ---------- 事件 ---------- */

els.spinBtn.addEventListener('click', spin);
els.wheel.addEventListener('click', spin);
els.respinBtn.addEventListener('click', spin);
els.acceptBtn.addEventListener('click', accept);

els.addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addOptions(els.newOption.value);
  els.newOption.value = '';
  els.newOption.focus();
});

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

els.shareBtn.addEventListener('click', share);

els.clearBtn.addEventListener('click', () => {
  if (!state.options.length) return;
  if (!window.confirm(`確定要清空全部 ${state.options.length} 個選項嗎？`)) return;
  state.options = [];
  commit();
  toast('已清空選項');
  els.newOption.focus();
});

els.avoidRecent.addEventListener('change', () => {
  state.avoidRecent = els.avoidRecent.checked;
  commit();
});

els.avoidN.addEventListener('change', () => {
  state.avoidN = clampN(els.avoidN.value);
  commit();
});

els.clearHistory.addEventListener('click', () => {
  if (!state.history.length) return;
  if (!window.confirm('確定要清除所有「最近吃過」紀錄嗎？')) return;
  state.history = [];
  commit();
  toast('已清除紀錄');
});

window.addEventListener('hashchange', () => {
  if (importFromHash()) {
    hideResult();
    renderAll();
    toast(`已載入分享的轉盤（${state.options.length} 個選項）`);
  }
});

darkScheme.addEventListener('change', () => {
  theme = readTheme();
  renderWheel();
});

new ResizeObserver(() => renderWheel()).observe(els.wrap);

/* ---------- 啟動 ---------- */

load();
const imported = importFromHash();
renderAll();
if (imported) toast(`已載入分享的轉盤（${state.options.length} 個選項）`);
