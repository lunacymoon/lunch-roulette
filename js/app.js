// 介面與互動。純邏輯在 logic.js。
import {
  MAX_OPTIONS, MAX_HISTORY, MIN_WEIGHT, MAX_WEIGHT, TAU,
  sanitizeOptions, splitInput, clampWeight, optionsToHash, hashToOptions,
  addToHistory, eligibleIndices, weightedPick, probabilities,
  segments, targetRotation, indexAtAngle, easeOutQuart,
} from './logic.js';
import { drawWheel, colorFor } from './wheel.js';
import { createConfetti } from './confetti.js';
import {
  LANGS, LANG_STORAGE_KEY, HTML_LANG, URL_CODE, BUILTIN_LISTS, CHEER_KEYS, PRESET_LABEL_KEY,
  detectLang, translate, translateBuiltinList, translateBuiltinName, applyTranslations,
} from './i18n.js';

const STORAGE_KEY = 'lunch-roulette:v1';

/* ---------- 語言 ---------- */

function readStoredLang() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null;
  }
}

let lang = detectLang({
  search: location.search,
  stored: readStoredLang(),
  navigatorLanguage: navigator.language,
});
const t = (key, vars) => translate(lang, key, vars);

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
  options: sanitizeOptions(BUILTIN_LISTS[lang].default),
  history: [],
  avoidRecent: true,
  avoidN: 3,
  rotation: 0,
  spinning: false,
  pending: null,
  /** 結果區目前顯示的訊息（字典鍵 + 參數），切換語言時重新翻譯 */
  message: { key: 'resultIdle', vars: {} },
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
  drawWheel(els.wheel, {
    options: state.options, rotation: state.rotation, excluded, theme, emptyLabel: t('wheelEmpty'),
  });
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
      badge.textContent = t('badgeRecent');
      name.append(' ', badge);
    }

    const pct = document.createElement('span');
    pct.className = 'pct';
    pct.textContent = off ? '—' : `${Math.round((probs.get(i) || 0) * 100)}%`;
    pct.title = t('pctTitle');

    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    stepper.setAttribute('role', 'group');
    stepper.setAttribute('aria-label', t('weightGroup', { name: o.name }));
    const minus = makeBtn('−', t('weightDec', { name: o.name, w: o.weight }), () => setWeight(i, o.weight - 1), `w-${o.name}-dec`);
    minus.disabled = o.weight <= MIN_WEIGHT;
    const val = document.createElement('span');
    val.className = 'weight';
    val.textContent = `×${o.weight}`;
    val.setAttribute('aria-hidden', 'true');
    const plus = makeBtn('+', t('weightInc', { name: o.name, w: o.weight }), () => setWeight(i, o.weight + 1), `w-${o.name}-inc`);
    plus.disabled = o.weight >= MAX_WEIGHT;
    stepper.append(minus, val, plus);

    const del = makeBtn('✕', t('removeOption', { name: o.name }), () => removeOption(i), `del-${i}`);
    del.classList.add('icon-btn', 'danger');

    li.append(swatch, name, pct, stepper, del);
    return li;
  }));

  els.listEmpty.hidden = n > 0;
  els.count.textContent = `${n} / ${MAX_OPTIONS}`;
  els.wheel.setAttribute('aria-label', n
    ? t('wheelAria', { n, list: state.options.map((o) => o.name).join(t('listSeparator')) })
    : t('wheelAriaEmpty'));

  let hint = '';
  if (n < 2) hint = t('hintNeedTwo');
  else if (relaxed) hint = t('hintRelaxed');
  else if (indices.length < n) hint = t('hintExcluded', { n: n - indices.length });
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
      tag.textContent = t('badgeExcluding');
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

function renderResult() {
  const { key, vars } = state.message;
  els.result.textContent = t(key, vars);
}

function renderAll() {
  renderResult();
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
    toast(t('toastNeedName'));
    return;
  }
  const existing = new Set(state.options.map((o) => o.name));
  const fresh = names.filter((x) => !existing.has(x));
  if (!fresh.length) {
    toast(t('toastDuplicate', { name: names[0] }));
    return;
  }
  const room = MAX_OPTIONS - state.options.length;
  if (room <= 0) {
    toast(t('toastMax', { max: MAX_OPTIONS }));
    return;
  }
  state.options = sanitizeOptions([...state.options, ...fresh.slice(0, room)]);
  commit();
  const added = Math.min(fresh.length, room);
  toast(added === 1 ? t('toastAddedOne', { name: fresh[0] }) : t('toastAddedMany', { n: added }));
}

function removeOption(i) {
  if (state.spinning) return;
  const [removed] = state.options.splice(i, 1);
  commit();
  toast(t('toastRemoved', { name: removed.name }));
  // 焦點移到下一個刪除鈕，沒有的話回到輸入框
  const btns = els.list.querySelectorAll('.icon-btn');
  (btns[Math.min(i, btns.length - 1)] || els.newOption).focus();
}

function setWeight(i, w) {
  if (state.spinning) return;
  state.options[i].weight = clampWeight(w);
  commit();
}

function applyPreset(id) {
  const list = BUILTIN_LISTS[lang][id];
  if (!list || id === 'default') return;
  const preset = t(PRESET_LABEL_KEY[id]);
  // 任一語言的內建清單（且沒調過權重）都算「沒動過」，直接取代不用確認
  const isUntouched = state.options.length === 0
    || (state.options.every((o) => o.weight === 1)
      && translateBuiltinList(state.options.map((o) => o.name), lang) !== null);
  if (!isUntouched && !window.confirm(t('confirmPreset', { preset, n: state.options.length }))) return;
  state.options = sanitizeOptions(list);
  commit();
  toast(t('toastPreset', { preset }));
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
    toast(t('toastNeedTwo'));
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

function finish(idx) {
  const name = state.options[idx].name;
  state.pending = name;
  const cheer = CHEER_KEYS[Math.floor(Math.random() * CHEER_KEYS.length)];
  state.message = { key: cheer, vars: { name } };
  renderResult();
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
  state.message = { key: 'resultAccepted', vars: { name } };
  renderAll();
  els.spinBtn.focus();
}

/* ---------- 分享 ---------- */

function shareUrl() {
  // 不帶 ?lang=：收到連結的人用自己的語言開啟。選項名稱原樣放在 hash，任何語言都能匯入
  return `${location.origin}${location.pathname}${optionsToHash(state.options)}`;
}

async function share() {
  if (!state.options.length) {
    toast(t('toastShareEmpty'));
    return;
  }
  const url = shareUrl();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (navigator.share && coarse) {
    try {
      await navigator.share({ title: t('metaTitle'), text: t('shareText'), url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    els.shareFallback.hidden = true;
    toast(t('toastCopied'));
  } catch {
    els.shareFallback.value = url;
    els.shareFallback.hidden = false;
    els.shareFallback.focus();
    els.shareFallback.select();
    toast(t('toastCopyFailed'));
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

document.querySelectorAll('[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.lang === lang) return;
    setLang(btn.dataset.lang);
    toast(t('toastLang'));
  });
});

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

els.shareBtn.addEventListener('click', share);

els.clearBtn.addEventListener('click', () => {
  if (!state.options.length) return;
  if (!window.confirm(t('confirmClear', { n: state.options.length }))) return;
  state.options = [];
  commit();
  toast(t('toastCleared'));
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
  if (!window.confirm(t('confirmClearHistory'))) return;
  state.history = [];
  commit();
  toast(t('toastHistoryCleared'));
});

window.addEventListener('hashchange', () => {
  if (importFromHash()) {
    hideResult();
    renderAll();
    toast(t('toastImported', { n: state.options.length }));
  }
});

darkScheme.addEventListener('change', () => {
  theme = readTheme();
  renderWheel();
});

new ResizeObserver(() => renderWheel()).observe(els.wrap);

/* ---------- 語言切換 ---------- */

/** 把靜態文字、<html lang>、title / meta 與語言按鈕狀態套用為目前語言。 */
function applyLangToDocument() {
  document.documentElement.lang = HTML_LANG[lang];
  applyTranslations(document, lang);
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });
}

function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* 忽略 */
  }
  // 網址上有 ?lang= 時同步更新，否則重新整理會被舊參數蓋掉
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', URL_CODE[lang]);
    window.history.replaceState(null, '', url);
  }
  localizeBuiltinOptions();
  applyLangToDocument();
  renderAll();
}

/**
 * 內建建議清單（預設清單 / 懶人包，沒被改過）換成目前語言；
 * 使用者自己輸入或改過的清單維持原樣。
 */
function localizeBuiltinOptions() {
  const translated = translateBuiltinList(state.options.map((o) => o.name), lang);
  if (!translated || translated.every((name, i) => name === state.options[i].name)) return;
  state.options = sanitizeOptions(translated.map((name, i) => ({ name, weight: state.options[i].weight })));
  state.history = state.history.map((name) => translateBuiltinName(name, lang));
  if (state.pending) state.pending = translateBuiltinName(state.pending, lang);
  if (state.message.vars.name) {
    state.message = { ...state.message, vars: { name: translateBuiltinName(state.message.vars.name, lang) } };
  }
  save();
}

/* ---------- 離線（PWA） ---------- */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  // 相對路徑：在 GitHub Pages 的 /lunch-roulette/ 底下 scope 也會是 /lunch-roulette/
  navigator.serviceWorker.register('sw.js').catch(() => {
    /* 不支援或被封鎖時照常使用，只是不能離線 */
  });
}

/* ---------- 啟動 ---------- */

load();
const imported = importFromHash();
// 例如上次用中文、這次用 ?lang=en 開啟：沒改過的內建清單跟著換語言（分享連結匯入的清單照原樣）
if (!imported) localizeBuiltinOptions();
applyLangToDocument();
renderAll();
if (imported) toast(t('toastImported', { n: state.options.length }));
if (document.readyState === 'complete') registerServiceWorker();
else window.addEventListener('load', registerServiceWorker, { once: true });
