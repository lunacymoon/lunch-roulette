// 瀏覽器內的迷你測試（不需 Node）。開啟 tests.html 即可執行。
import * as L from './logic.js';
import * as I from './i18n.js';

const results = [];
const queue = [];

/** 登記測試；fn 可以是 async。全部登記完後依序執行。 */
function test(name, fn) {
  queue.push({ name, fn });
}

async function runAll() {
  for (const { name, fn } of queue) {
    try {
      await fn();
      results.push({ name, ok: true });
    } catch (e) {
      results.push({ name, ok: false, err: e && e.message ? e.message : String(e) });
    }
  }
}
function eq(actual, expected, msg = '') {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${msg} 期望 ${b}，實際 ${a}`);
}
function ok(cond, msg = 'assertion failed') {
  if (!cond) throw new Error(msg);
}
function near(a, b, eps, msg = '') {
  if (Math.abs(a - b) > eps) throw new Error(`${msg} 期望約 ${b}（±${eps}），實際 ${a}`);
}
/** 可重現的亂數產生器 */
function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const opts = (...pairs) => pairs.map(([name, weight]) => ({ name, weight }));

/* ---------- cleanName / sanitize ---------- */

test('cleanName：移除分隔字元並修剪空白', () => {
  eq(L.cleanName('  牛肉|麵*  '), '牛肉麵');
  eq(L.cleanName('a   b'), 'a b');
  eq(L.cleanName(null), '');
});

test('cleanName：長度限制以字元計（emoji 不被切壞）', () => {
  const s = '🍜'.repeat(30);
  const out = L.cleanName(s);
  eq(Array.from(out).length, L.MAX_NAME_LEN);
  ok(!out.includes('�'));
});

test('clampWeight：限制範圍、處理無效值', () => {
  eq(L.clampWeight(0), 1);
  eq(L.clampWeight(99), L.MAX_WEIGHT);
  eq(L.clampWeight('3'), 3);
  eq(L.clampWeight('abc'), 1);
  eq(L.clampWeight(2.6), 3);
});

test('sanitizeOptions：去重、去空、字串轉物件', () => {
  eq(L.sanitizeOptions(['拉麵', ' 拉麵 ', '', { name: '水餃', weight: 9 }, null]),
    [{ name: '拉麵', weight: 1 }, { name: '水餃', weight: L.MAX_WEIGHT }]);
  eq(L.sanitizeOptions('not an array'), []);
});

test('sanitizeOptions：最多 MAX_OPTIONS 個', () => {
  const many = Array.from({ length: 100 }, (_, i) => `選項${i}`);
  eq(L.sanitizeOptions(many).length, L.MAX_OPTIONS);
});

test('splitInput：支援逗號、頓號、換行', () => {
  eq(L.splitInput('滷肉飯、水餃,拉麵，\n 河粉 ;;'), ['滷肉飯', '水餃', '拉麵', '河粉']);
});

/* ---------- URL 編碼 ---------- */

test('URL hash 往返：中文、權重、空白、emoji', () => {
  const list = opts(['牛肉麵', 2], ['鹹 酥 雞', 1], ['🍣 壽司', 5], ['50% off & more?#', 1]);
  const hash = L.optionsToHash(list);
  ok(hash.startsWith('#l='), 'hash 應以 #l= 開頭');
  ok(!/[\s|]/.test(hash), 'hash 不應包含原始空白或 |');
  eq(L.hashToOptions(hash), list);
});

test('URL hash：沒有 # 也能解析，也能與其他參數並存', () => {
  const h = L.optionsToHash(opts(['A', 1], ['B', 3])).slice(1);
  eq(L.hashToOptions(h), opts(['A', 1], ['B', 3]));
  eq(L.hashToOptions('#x=1&' + h), opts(['A', 1], ['B', 3]));
});

test('URL hash：無效輸入回傳 null', () => {
  eq(L.hashToOptions(''), null);
  eq(L.hashToOptions('#foo=bar'), null);
  eq(L.hashToOptions('#l='), null);
  eq(L.hashToOptions('#l=%E0%A4%A'), null); // 壞掉的百分比編碼
});

test('URL hash：解析時權重被限制', () => {
  eq(L.hashToOptions('#l=' + encodeURIComponent('A*99|B*0')), opts(['A', L.MAX_WEIGHT], ['B', 1]));
});

/* ---------- 歷史 / 排除 ---------- */

test('addToHistory：最新在前、限制長度、不修改原陣列', () => {
  const h = ['a', 'b'];
  eq(L.addToHistory(h, 'c', 3), ['c', 'a', 'b']);
  eq(L.addToHistory(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  eq(h, ['a', 'b']);
});

test('eligibleIndices：排除最近 N 次', () => {
  const o = opts(['A', 1], ['B', 1], ['C', 1], ['D', 1]);
  eq(L.eligibleIndices(o, ['B', 'C', 'A'], 2), { indices: [0, 3], relaxed: false });
  eq(L.eligibleIndices(o, ['B', 'C', 'A'], 0), { indices: [0, 1, 2, 3], relaxed: false });
  eq(L.eligibleIndices(o, [], 3), { indices: [0, 1, 2, 3], relaxed: false });
});

test('eligibleIndices：全部被排除時放寬', () => {
  const o = opts(['A', 1], ['B', 1]);
  eq(L.eligibleIndices(o, ['A', 'B'], 5), { indices: [0, 1], relaxed: true });
});

/* ---------- 加權抽選 ---------- */

test('weightedPick：邊界值（注入 rand）', () => {
  const o = opts(['A', 1], ['B', 3]);
  eq(L.weightedPick(o, [0, 1], () => 0), 0);
  eq(L.weightedPick(o, [0, 1], () => 0.24), 0);
  eq(L.weightedPick(o, [0, 1], () => 0.26), 1);
  eq(L.weightedPick(o, [0, 1], () => 0.9999), 1);
  eq(L.weightedPick(o, [1], () => 0), 1);
  eq(L.weightedPick(o, [], () => 0), -1);
});

test('weightedPick：分佈接近權重比例', () => {
  const o = opts(['A', 1], ['B', 2], ['C', 5]);
  const rand = mulberry32(42);
  const counts = [0, 0, 0];
  const N = 20000;
  for (let i = 0; i < N; i++) counts[L.weightedPick(o, [0, 1, 2], rand)]++;
  near(counts[0] / N, 1 / 8, 0.015, 'A');
  near(counts[1] / N, 2 / 8, 0.015, 'B');
  near(counts[2] / N, 5 / 8, 0.015, 'C');
});

test('weightedPick：不會抽到被排除的選項', () => {
  const o = opts(['A', 5], ['B', 1], ['C', 5]);
  const rand = mulberry32(7);
  for (let i = 0; i < 2000; i++) ok(L.weightedPick(o, [1], rand) === 1);
});

test('probabilities：總和為 1', () => {
  const o = opts(['A', 1], ['B', 3]);
  const p = L.probabilities(o, [0, 1]);
  near(p.get(0), 0.25, 1e-9);
  near(p.get(1), 0.75, 1e-9);
});

/* ---------- 轉盤幾何 ---------- */

test('segments：依權重切分、總和 2π', () => {
  const s = L.segments(opts(['A', 1], ['B', 3]));
  near(s[0].start, 0, 1e-9);
  near(s[0].end, Math.PI / 2, 1e-9);
  near(s[1].end, L.TAU, 1e-9);
});

test('targetRotation：指針一定落在目標扇形、且至少多轉 N 圈', () => {
  const o = opts(['A', 1], ['B', 2], ['C', 1], ['D', 4], ['E', 1]);
  const segs = L.segments(o);
  const rand = mulberry32(123);
  for (let k = 0; k < 500; k++) {
    const idx = k % o.length;
    const current = rand() * 50 - 10;
    const to = L.targetRotation(current, segs[idx], 6, rand);
    ok(to >= current + 6 * L.TAU, '轉的圈數不足');
    ok(to < current + 7 * L.TAU, '轉太多圈');
    eq(L.indexAtAngle(to, segs), idx, `第 ${k} 次`);
  }
});

test('indexAtAngle：指針在正上方，順時針轉動時讀到前一段', () => {
  // 4 等分：rotation = 0 時指針在 -π/2 ≡ 3π/2，正好是第 3、4 段交界
  const segs = L.segments(opts(['A', 1], ['B', 1], ['C', 1], ['D', 1]));
  eq(L.indexAtAngle(-0.01, segs), 3);
  eq(L.indexAtAngle(0.01, segs), 2);
  eq(L.indexAtAngle(Math.PI / 2 + 0.01, segs), 1);
  eq(L.indexAtAngle(Math.PI + 0.01, segs), 0);
  eq(L.indexAtAngle(Math.PI + 0.01 + 10 * L.TAU, segs), 0);
});

test('easeOutQuart：端點與單調遞增', () => {
  eq(L.easeOutQuart(0), 0);
  eq(L.easeOutQuart(1), 1);
  eq(L.easeOutQuart(-1), 0);
  eq(L.easeOutQuart(2), 1);
  let prev = -1;
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const v = L.easeOutQuart(t);
    ok(v >= prev, '應單調遞增');
    prev = v;
  }
});

/* ---------- i18n：字典 ---------- */

test('i18n：每個字典鍵在兩種語言都存在', () => {
  eq(I.LANGS.slice().sort(), Object.keys(I.DICT).sort(), 'LANGS 與 DICT 語言');
  const all = new Set(I.LANGS.flatMap((lang) => Object.keys(I.DICT[lang])));
  for (const lang of I.LANGS) {
    const missing = [...all].filter((k) => !(k in I.DICT[lang]));
    eq(missing, [], `${lang} 缺少的鍵：`);
  }
});

test('i18n：字典值非空，單複數物件都有 other', () => {
  for (const lang of I.LANGS) {
    for (const [k, v] of Object.entries(I.DICT[lang])) {
      if (typeof v === 'object') {
        ok(typeof v.other === 'string' && v.other.trim(), `${lang}.${k} 缺少 other`);
        for (const x of Object.values(v)) ok(typeof x === 'string' && x.trim(), `${lang}.${k} 有空值`);
      } else {
        ok(typeof v === 'string' && v.trim(), `${lang}.${k} 是空字串`);
      }
    }
  }
});

test('i18n：兩種語言的佔位符一致', () => {
  for (const k of Object.keys(I.DICT['zh-TW'])) {
    eq(I.placeholders(I.DICT.en[k]), I.placeholders(I.DICT['zh-TW'][k]), `${k}：`);
  }
});

test('i18n：程式用到的鍵都在字典裡', () => {
  const keys = [...I.CHEER_KEYS, ...Object.values(I.PRESET_LABEL_KEY)];
  for (const k of keys) for (const lang of I.LANGS) ok(k in I.DICT[lang], `${lang} 缺少 ${k}`);
  eq(Object.keys(I.PRESET_LABEL_KEY).sort(), I.PRESET_IDS.slice().sort());
});

test('translate：代入參數、單複數、找不到時的後備', () => {
  eq(I.translate('zh-TW', 'toastRemoved', { name: '拉麵' }), '已刪除「拉麵」');
  eq(I.translate('en', 'toastRemoved', { name: 'Ramen' }), 'Removed “Ramen”');
  eq(I.translate('en', 'hintExcluded', { n: 1 }), 'Skipping 1 recently eaten option.');
  eq(I.translate('en', 'hintExcluded', { n: 3 }), 'Skipping 3 recently eaten options.');
  eq(I.translate('zh-TW', 'hintExcluded', { n: 1 }), '已排除最近吃過的 1 個選項。');
  eq(I.translate('en', 'toastDuplicate', { name: '$& {n}' }), '“$& {n}” is already on the list', '特殊字元不應被解讀：');
  eq(I.translate('fr', 'spin'), 'Spin!', '不支援的語言退回英文：');
  eq(I.translate('en', 'no-such-key'), 'no-such-key');
  eq(I.translate('en', 'toastRemoved'), 'Removed “{name}”', '缺參數時保留佔位符：');
});

/* ---------- i18n：語言偵測 ---------- */

test('normalizeLang：各種寫法', () => {
  eq(I.normalizeLang('zh'), 'zh-TW');
  eq(I.normalizeLang('ZH-tw'), 'zh-TW');
  eq(I.normalizeLang('zh-Hant-TW'), 'zh-TW');
  eq(I.normalizeLang('zh_CN'), 'zh-TW');
  eq(I.normalizeLang('en'), 'en');
  eq(I.normalizeLang('en-GB'), 'en');
  eq(I.normalizeLang('fr'), null);
  eq(I.normalizeLang(''), null);
  eq(I.normalizeLang(null), null);
  eq(I.normalizeLang('zhx'), null);
});

test('detectLang：?lang= > localStorage > navigator.language', () => {
  eq(I.detectLang({ search: '?lang=en', stored: 'zh-TW', navigatorLanguage: 'zh-TW' }), 'en');
  eq(I.detectLang({ search: '?x=1&lang=zh', stored: 'en', navigatorLanguage: 'en-US' }), 'zh-TW');
  eq(I.detectLang({ search: '', stored: 'zh-TW', navigatorLanguage: 'en-US' }), 'zh-TW');
  eq(I.detectLang({ search: '', stored: 'en', navigatorLanguage: 'zh-TW' }), 'en');
  eq(I.detectLang({ search: '?lang=xx', stored: 'en', navigatorLanguage: 'zh-TW' }), 'en', '無效參數被忽略：');
  eq(I.detectLang({ search: '', stored: 'klingon', navigatorLanguage: 'zh-HK' }), 'zh-TW', '無效儲存值被忽略：');
  eq(I.detectLang({ navigatorLanguage: 'zh' }), 'zh-TW');
  eq(I.detectLang({ navigatorLanguage: 'zh-CN' }), 'zh-TW');
  eq(I.detectLang({ navigatorLanguage: 'en-US' }), 'en');
  eq(I.detectLang({ navigatorLanguage: 'ja-JP' }), 'en');
  eq(I.detectLang({ navigatorLanguage: '' }), 'en');
  eq(I.detectLang(), 'en');
});

/* ---------- i18n：內建清單 ---------- */

test('內建清單：兩種語言的清單 id 與長度一致', () => {
  const ids = Object.keys(I.BUILTIN_LISTS['zh-TW']).sort();
  eq(Object.keys(I.BUILTIN_LISTS.en).sort(), ids);
  eq(ids, ['default', ...I.PRESET_IDS].sort());
  for (const id of ids) eq(I.BUILTIN_LISTS.en[id].length, I.BUILTIN_LISTS['zh-TW'][id].length, `${id} 長度：`);
});

test('內建清單：名稱經 sanitize 後不變（長度、字元合法、無重複）', () => {
  for (const lang of I.LANGS) {
    for (const [id, list] of Object.entries(I.BUILTIN_LISTS[lang])) {
      eq(L.sanitizeOptions(list).map((o) => o.name), list, `${lang}.${id}：`);
    }
  }
});

test('內建清單：同一個名稱在各清單翻譯一致（雙向）', () => {
  const [a, b] = I.LANGS;
  for (const [from, to] of [[a, b], [b, a]]) {
    const map = new Map();
    for (const id of Object.keys(I.BUILTIN_LISTS[from])) {
      I.BUILTIN_LISTS[from][id].forEach((name, i) => {
        const tr = I.BUILTIN_LISTS[to][id][i];
        ok(!map.has(name) || map.get(name) === tr, `${from}「${name}」有兩種翻譯：${map.get(name)} / ${tr}`);
        map.set(name, tr);
        eq(I.translateBuiltinName(name, to), tr);
        eq(I.translateBuiltinName(tr, from), name, '來回翻譯：');
      });
    }
  }
});

test('translateBuiltinList：只翻譯沒被改過的內建清單', () => {
  const zh = I.BUILTIN_LISTS['zh-TW'];
  const en = I.BUILTIN_LISTS.en;
  eq(I.translateBuiltinList(zh.default, 'en'), en.default);
  eq(I.translateBuiltinList(en.default, 'zh-TW'), zh.default);
  eq(I.translateBuiltinList(en.brunch, 'zh-TW'), zh.brunch);
  eq(I.translateBuiltinList(zh.noodles, 'zh-TW'), zh.noodles, '同語言：');
  eq(I.translateBuiltinList([...zh.default, '我家巷口麵店'], 'en'), null, '使用者加過選項：');
  eq(I.translateBuiltinList(zh.default.slice(1), 'en'), null, '使用者刪過選項：');
  eq(I.translateBuiltinList(['Tacos', '拉麵'], 'en'), null, '使用者自己輸入的：');
  eq(I.translateBuiltinList([], 'en'), null);
  eq(I.translateBuiltinName('我家巷口麵店', 'en'), '我家巷口麵店', '非內建名稱原樣保留：');
  // 不修改原陣列
  const before = JSON.stringify(I.BUILTIN_LISTS);
  I.translateBuiltinList(zh.default, 'en').push('x');
  eq(JSON.stringify(I.BUILTIN_LISTS), before);
});

test('分享連結跨語言：中英文名稱都能原樣往返', () => {
  for (const lang of I.LANGS) {
    const list = L.sanitizeOptions(I.BUILTIN_LISTS[lang].default).map((o, i) => ({ ...o, weight: (i % 5) + 1 }));
    eq(L.hashToOptions(L.optionsToHash(list)), list, `${lang}：`);
  }
  const mixed = opts(['牛肉麵', 2], ['Tacos & “salsa”', 1], ['Café ☕', 3]);
  eq(L.hashToOptions(L.optionsToHash(mixed)), mixed);
});

/* ---------- index.html：沒有寫死的文字 ---------- */

async function fetchIndex() {
  const res = await fetch('index.html', { cache: 'no-store' });
  ok(res.ok, `無法載入 index.html（${res.status}）`);
  return new DOMParser().parseFromString(await res.text(), 'text/html');
}

test('index.html：data-i18n 用到的鍵都在字典裡', async () => {
  const doc = await fetchIndex();
  const used = [];
  doc.querySelectorAll('[data-i18n]').forEach((el) => used.push(el.dataset.i18n));
  doc.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) used.push(pair.split(':')[1].trim());
  });
  ok(used.length > 30, `data-i18n 太少（${used.length}）`);
  for (const k of used) for (const lang of I.LANGS) ok(k in I.DICT[lang], `${lang} 缺少 ${k}`);
});

test('index.html：<body> 裡沒有寫死的文字或 aria-label', async () => {
  const doc = await fetchIndex();
  const offenders = [];
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement.closest('noscript, script, [data-i18n]')) continue;
    // 只有空白、emoji、標點（例如「・」）可以寫死；任何字母都要走字典
    if (/\p{L}/u.test(n.textContent)) offenders.push(n.textContent.trim());
  }
  doc.body.querySelectorAll('[aria-label], [placeholder], [title], [alt]').forEach((el) => {
    offenders.push(`<${el.tagName.toLowerCase()} id="${el.id}"> 有寫死的屬性`);
  });
  eq(offenders, []);
});

test('index.html：<head> 的後備文字與 zh-TW 字典一致', async () => {
  const doc = await fetchIndex();
  const zh = I.DICT['zh-TW'];
  eq(doc.querySelector('title').textContent, zh.metaTitle);
  doc.head.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    const key = el.dataset.i18nAttr.split(':')[1];
    eq(el.getAttribute('content'), zh[key], `${key}：`);
  });
});

/* ---------- 整合測試：在 iframe 中切換語言 ---------- */

function loadFrame(frame, src) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`載入 ${src} 逾時`)), 8000);
    frame.onload = () => {
      // 等 app.js（module）套用翻譯
      const doc = frame.contentDocument;
      const started = Date.now();
      const poll = () => {
        const h = doc.querySelector('[data-i18n="heading"]');
        if (h && h.textContent && doc.querySelector('#option-list').children.length) {
          clearTimeout(timer);
          resolve(doc);
        } else if (Date.now() - started > 6000) {
          clearTimeout(timer);
          reject(new Error('app 沒有初始化'));
        } else {
          setTimeout(poll, 30);
        }
      };
      poll();
    };
    frame.src = src;
  });
}

test('整合：?lang= 覆蓋、切換按鈕、重新整理後保留語言、內建清單跟著翻譯', async () => {
  const KEYS = [I.LANG_STORAGE_KEY, 'lunch-roulette:v1'];
  const saved = KEYS.map((k) => localStorage.getItem(k));
  const frame = document.createElement('iframe');
  frame.title = 'integration test';
  frame.style.cssText = 'width:400px;height:300px;position:absolute;left:-9999px;';
  document.body.append(frame);
  try {
    localStorage.setItem(I.LANG_STORAGE_KEY, 'zh-TW');
    localStorage.removeItem('lunch-roulette:v1');

    // 1. ?lang=en 蓋過記住的 zh-TW
    let doc = await loadFrame(frame, 'index.html?lang=en');
    const names = (d) => [...d.querySelectorAll('#option-list .name')].map((el) => el.firstChild.textContent);
    eq(doc.documentElement.lang, 'en');
    eq(doc.title, I.DICT.en.metaTitle);
    eq(doc.querySelector('[data-i18n="heading"]').textContent, I.DICT.en.heading);
    eq(doc.querySelector('meta[name="description"]').content, I.DICT.en.metaDescription);
    eq(doc.querySelector('#new-option').placeholder, I.DICT.en.addPlaceholder);
    eq(doc.querySelector('#result').textContent, I.DICT.en.resultIdle);
    eq(doc.querySelector('[data-lang="en"]').getAttribute('aria-pressed'), 'true');
    eq(doc.querySelector('[data-lang="zh-TW"]').getAttribute('aria-pressed'), 'false');
    eq(names(doc), I.BUILTIN_LISTS.en.default, '預設清單是英文：');
    ok(doc.querySelector('#wheel').getAttribute('aria-label').startsWith('Lunch wheel with 8 options'), '輪盤 aria-label');
    ok(doc.querySelector('#option-list button').getAttribute('aria-label').includes('weight'), '權重按鈕 aria-label');
    // 所有 data-i18n 元素都有內容
    doc.querySelectorAll('[data-i18n]').forEach((el) => ok(el.textContent.trim(), `${el.dataset.i18n} 是空的`));

    // 2. 點「中文」
    doc.querySelector('[data-lang="zh-TW"]').click();
    eq(doc.documentElement.lang, 'zh-Hant-TW');
    eq(doc.title, I.DICT['zh-TW'].metaTitle);
    eq(doc.querySelector('[data-i18n="heading"]').textContent, I.DICT['zh-TW'].heading);
    eq(doc.querySelector('#spin-btn').textContent, I.DICT['zh-TW'].spin);
    eq(doc.querySelector('[data-lang="zh-TW"]').getAttribute('aria-pressed'), 'true');
    eq(names(doc), I.BUILTIN_LISTS['zh-TW'].default, '預設清單跟著翻譯：');
    eq(localStorage.getItem(I.LANG_STORAGE_KEY), 'zh-TW');
    eq(new URL(frame.contentWindow.location.href).searchParams.get('lang'), 'zh', '網址上的 ?lang= 同步更新：');

    // 3. 使用者自己加的選項不翻譯
    doc.querySelector('#new-option').value = '巷口麵店';
    doc.querySelector('#add-form').requestSubmit();
    doc.querySelector('[data-lang="en"]').click();
    eq(names(doc), [...I.BUILTIN_LISTS['zh-TW'].default, '巷口麵店'], '改過的清單維持原樣：');
    eq(doc.querySelector('#spin-btn').textContent, I.DICT.en.spin);

    // 4. 不帶參數重新載入：記住 English
    doc = await loadFrame(frame, 'index.html');
    eq(doc.documentElement.lang, 'en');
    eq(doc.querySelector('[data-i18n="tagline"]').textContent, I.DICT.en.tagline);

    // 5. 切回中文再重新載入：記住中文
    doc.querySelector('[data-lang="zh-TW"]').click();
    doc = await loadFrame(frame, 'index.html');
    eq(doc.documentElement.lang, 'zh-Hant-TW');
    eq(doc.querySelector('[data-i18n="tagline"]').textContent, I.DICT['zh-TW'].tagline);

    // 5b. 記住的是中文預設清單，用 ?lang=en 開啟時內建清單也換成英文
    localStorage.removeItem('lunch-roulette:v1');
    doc = await loadFrame(frame, 'index.html');
    eq(names(doc), I.BUILTIN_LISTS['zh-TW'].default);
    doc = await loadFrame(frame, 'index.html?lang=en');
    eq(names(doc), I.BUILTIN_LISTS.en.default, '啟動時翻譯沒改過的內建清單：');

    // 6. 分享連結（hash）在另一種語言開啟也能匯入
    const shared = opts(['巷口麵店', 2], ['Tacos', 1]);
    // （多加一個參數，避免和上一步只差 hash 而變成同頁導覽、不觸發 load）
    doc = await loadFrame(frame, `index.html?lang=en&via=share${L.optionsToHash(shared)}`);
    eq(doc.documentElement.lang, 'en');
    eq(names(doc), ['巷口麵店', 'Tacos']);
  } finally {
    frame.remove();
    KEYS.forEach((k, i) => (saved[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, saved[i])));
  }
});

/* ---------- 輸出 ---------- */

await runAll();

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
const list = document.getElementById('results');
for (const r of results) {
  const li = document.createElement('li');
  li.className = r.ok ? 'pass' : 'fail';
  li.textContent = `${r.ok ? '✔' : '✘'} ${r.name}${r.ok ? '' : ` — ${r.err}`}`;
  list.append(li);
}
const summary = document.getElementById('summary');
summary.textContent = `${passed} / ${results.length} 通過${failed ? `，${failed} 個失敗` : ' 🎉'}`;
summary.className = failed ? 'fail' : 'pass';
document.title = `${failed ? '✘' : '✔'} ${passed}/${results.length} — 午餐輪盤測試`;
document.body.dataset.result = failed ? 'fail' : 'pass';
console.log(`[tests] ${passed}/${results.length} passed`);
results.filter((r) => !r.ok).forEach((r) => console.error(`[tests] FAIL: ${r.name} — ${r.err}`));
