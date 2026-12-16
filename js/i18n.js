// 多語系字典與工具（zh-TW / English）。所有介面文字都從這裡來。
// 純函式為主；只有 applyTranslations() 會碰 DOM，方便在 tests.html 中測試。

export const LANGS = ['zh-TW', 'en'];
export const DEFAULT_LANG = 'en';
export const LANG_STORAGE_KEY = 'lunch-roulette:lang';

/** <html lang> 的值 */
export const HTML_LANG = { 'zh-TW': 'zh-Hant-TW', en: 'en' };

/** ?lang= 參數使用的短代碼 */
export const URL_CODE = { 'zh-TW': 'zh', en: 'en' };

/**
 * 字典。值可以是字串，或（需要單複數時）{ one, other } 物件，依 vars.n 選擇。
 * 佔位符寫成 {name}。
 */
export const DICT = {
  'zh-TW': {
    metaTitle: '今天吃什麼？午餐輪盤',
    metaDescription: '選擇困難救星！轉一下輪盤，午餐就決定了。可自訂選項、權重、排除最近吃過，還能分享給朋友。',
    ogDescription: '選擇困難救星！轉一下輪盤，午餐就決定了。',
    skipLink: '跳到選項設定',
    heading: '今天吃什麼？',
    tagline: '選擇困難救星・轉一下，午餐就決定了',
    langGroup: '語言',
    langNameZh: '中文',
    langNameEn: 'English',
    wheelTitle: '午餐輪盤',
    wheelAria: '午餐輪盤，共 {n} 個選項：{list}',
    wheelAriaEmpty: '午餐輪盤（目前沒有選項）',
    wheelEmpty: '先新增選項吧！',
    listSeparator: '、',
    spin: '轉！',
    resultIdle: '按下「轉！」讓命運決定 🎲',
    accept: '就吃這個！',
    respin: '再轉一次',
    cheer1: '🎉 就決定是「{name}」！',
    cheer2: '🎉 命運選中了「{name}」！',
    cheer3: '🎉 今天的午餐是「{name}」！',
    cheer4: '🎉 肚子說要吃「{name}」！',
    resultAccepted: '✅ 已記錄：今天吃「{name}」，好好享用！',
    hintNeedTwo: '至少需要 2 個選項才能轉喔！',
    hintRelaxed: '最近都吃過了，這次就不排除囉。',
    hintExcluded: '已排除最近吃過的 {n} 個選項。',
    optionsTitle: '選項',
    addLabel: '新增選項（可用逗號一次新增多個）',
    addPlaceholder: '例如：滷肉飯、水餃',
    add: '新增',
    presetsLabel: '懶人包',
    presetBento: '便當',
    presetNoodles: '麵',
    presetHotpot: '火鍋',
    presetFastfood: '速食',
    presetBrunch: '早午餐',
    optionListLabel: '目前選項',
    optionsEmpty: '還沒有選項，新增幾個或套用懶人包吧！',
    badgeRecent: '最近吃過',
    pctTitle: '抽中機率',
    weightGroup: '「{name}」權重',
    weightDec: '降低「{name}」權重（目前 {w}）',
    weightInc: '提高「{name}」權重（目前 {w}）',
    removeOption: '刪除「{name}」',
    share: '分享轉盤連結',
    shareFallbackLabel: '分享連結',
    shareText: '幫我決定午餐吃什麼！',
    clearOptions: '清空選項',
    historyTitle: '最近吃過',
    avoidRecent: '排除最近吃過的',
    avoidNBefore: '最近',
    avoidNAfter: '次',
    historyListLabel: '最近吃過紀錄（最新在前）',
    historyEmpty: '還沒有紀錄。轉到喜歡的就按「就吃這個！」',
    badgeExcluding: '排除中',
    clearHistory: '清除紀錄',
    footerMadeWith: 'Made with',
    footerLove: '愛',
    footerInTaiwan: 'in Taiwan',
    footerSource: '原始碼 on GitHub',
    toastNeedName: '請輸入選項名稱',
    toastDuplicate: '「{name}」已經在清單裡了',
    toastMax: '最多 {max} 個選項',
    toastAddedOne: '已新增「{name}」',
    toastAddedMany: '已新增 {n} 個選項',
    toastRemoved: '已刪除「{name}」',
    confirmPreset: '要用「{preset}」懶人包取代目前的 {n} 個選項嗎？',
    toastPreset: '已套用「{preset}」懶人包',
    toastNeedTwo: '至少需要 2 個選項才能轉喔！',
    toastShareEmpty: '先新增選項再分享吧！',
    toastCopied: '連結已複製，貼給朋友吧！',
    toastCopyFailed: '無法自動複製，請手動複製下方連結',
    confirmClear: '確定要清空全部 {n} 個選項嗎？',
    toastCleared: '已清空選項',
    confirmClearHistory: '確定要清除所有「最近吃過」紀錄嗎？',
    toastHistoryCleared: '已清除紀錄',
    toastImported: '已載入分享的轉盤（{n} 個選項）',
    toastLang: '已切換為中文',
  },
  en: {
    metaTitle: 'What’s for Lunch? Lunch Roulette',
    metaDescription: 'Can’t decide? Spin the wheel and lunch is settled. Custom options, weights, skip what you ate recently, and share your wheel with friends.',
    ogDescription: 'Can’t decide? Spin the wheel and lunch is settled.',
    skipLink: 'Skip to options',
    heading: 'What’s for lunch?',
    tagline: 'Can’t decide? Spin the wheel and lunch is settled.',
    langGroup: 'Language',
    langNameZh: '中文',
    langNameEn: 'English',
    wheelTitle: 'Lunch wheel',
    wheelAria: { one: 'Lunch wheel with {n} option: {list}', other: 'Lunch wheel with {n} options: {list}' },
    wheelAriaEmpty: 'Lunch wheel (no options yet)',
    wheelEmpty: 'Add some options first!',
    listSeparator: ', ',
    spin: 'Spin!',
    resultIdle: 'Press “Spin!” and let fate decide 🎲',
    accept: 'Let’s eat this!',
    respin: 'Spin again',
    cheer1: '🎉 It’s decided: {name}!',
    cheer2: '🎉 Fate has chosen {name}!',
    cheer3: '🎉 Today’s lunch is {name}!',
    cheer4: '🎉 Your stomach says {name}!',
    resultAccepted: '✅ Logged: {name} for lunch today. Enjoy!',
    hintNeedTwo: 'You need at least 2 options to spin!',
    hintRelaxed: 'You’ve had everything recently, so nothing is skipped this time.',
    hintExcluded: { one: 'Skipping {n} recently eaten option.', other: 'Skipping {n} recently eaten options.' },
    optionsTitle: 'Options',
    addLabel: 'Add options (separate several with commas)',
    addPlaceholder: 'e.g. Ramen, Tacos',
    add: 'Add',
    presetsLabel: 'Quick picks',
    presetBento: 'Bento',
    presetNoodles: 'Noodles',
    presetHotpot: 'Hot pot',
    presetFastfood: 'Fast food',
    presetBrunch: 'Brunch',
    optionListLabel: 'Current options',
    optionsEmpty: 'No options yet. Add a few or pick a quick-pick list!',
    badgeRecent: 'Eaten recently',
    pctTitle: 'Chance of being picked',
    weightGroup: 'Weight for “{name}”',
    weightDec: 'Decrease weight for “{name}” (currently {w})',
    weightInc: 'Increase weight for “{name}” (currently {w})',
    removeOption: 'Remove “{name}”',
    share: 'Share wheel link',
    shareFallbackLabel: 'Share link',
    shareText: 'Help me decide what to have for lunch!',
    clearOptions: 'Clear options',
    historyTitle: 'Recently eaten',
    avoidRecent: 'Skip recently eaten',
    avoidNBefore: 'Last',
    avoidNAfter: 'picks',
    historyListLabel: 'Recently eaten (newest first)',
    historyEmpty: 'No history yet. When the wheel lands on something good, press “Let’s eat this!”',
    badgeExcluding: 'Skipped',
    clearHistory: 'Clear history',
    footerMadeWith: 'Made with',
    footerLove: 'love',
    footerInTaiwan: 'in Taiwan',
    footerSource: 'Source on GitHub',
    toastNeedName: 'Please enter an option name',
    toastDuplicate: '“{name}” is already on the list',
    toastMax: 'Up to {max} options',
    toastAddedOne: 'Added “{name}”',
    toastAddedMany: 'Added {n} options',
    toastRemoved: 'Removed “{name}”',
    confirmPreset: {
      one: 'Replace your {n} current option with the “{preset}” quick pick?',
      other: 'Replace your {n} current options with the “{preset}” quick pick?',
    },
    toastPreset: 'Applied the “{preset}” quick pick',
    toastNeedTwo: 'You need at least 2 options to spin!',
    toastShareEmpty: 'Add some options before sharing!',
    toastCopied: 'Link copied. Send it to your friends!',
    toastCopyFailed: 'Couldn’t copy automatically. Please copy the link below.',
    confirmClear: { one: 'Clear your {n} option?', other: 'Clear all {n} options?' },
    toastCleared: 'Options cleared',
    confirmClearHistory: 'Clear all “recently eaten” history?',
    toastHistoryCleared: 'History cleared',
    toastImported: { one: 'Loaded a shared wheel ({n} option)', other: 'Loaded a shared wheel ({n} options)' },
    toastLang: 'Switched to English',
  },
};

/** 結果訊息輪流使用的字典鍵 */
export const CHEER_KEYS = ['cheer1', 'cheer2', 'cheer3', 'cheer4'];

/** 懶人包 id → 顯示名稱的字典鍵 */
export const PRESET_IDS = ['bento', 'noodles', 'hotpot', 'fastfood', 'brunch'];
export const PRESET_LABEL_KEY = {
  bento: 'presetBento',
  noodles: 'presetNoodles',
  hotpot: 'presetHotpot',
  fastfood: 'presetFastfood',
  brunch: 'presetBrunch',
};

/**
 * 內建的餐點建議（預設清單與懶人包）。各語言的陣列逐項對應，
 * 切換語言時「沒被使用者改過」的清單會換成另一個語言的版本。
 */
export const BUILTIN_LISTS = {
  'zh-TW': {
    default: ['便當', '牛肉麵', '滷肉飯', '水餃', '拉麵', '小火鍋', '自助餐', '越南河粉'],
    bento: ['雞腿便當', '排骨便當', '控肉便當', '三寶飯', '燒臘便當', '魚排便當', '咖哩飯'],
    noodles: ['牛肉麵', '乾麵', '陽春麵', '拉麵', '義大利麵', '鍋燒意麵', '涼麵', '炸醬麵'],
    hotpot: ['麻辣鍋', '小火鍋', '涮涮鍋', '薑母鴨', '羊肉爐', '壽喜燒', '石頭火鍋'],
    fastfood: ['漢堡', '炸雞', '披薩', '潛艇堡', '墨西哥捲餅', '熱狗堡'],
    brunch: ['蛋餅', '鬆餅', '班尼迪克蛋', '總匯三明治', '法式吐司', '蘿蔔糕', '飯糰'],
  },
  en: {
    default: ['Bento box', 'Beef noodles', 'Pork rice bowl', 'Dumplings', 'Ramen', 'Hot pot', 'Buffet', 'Pho'],
    bento: ['Chicken leg bento', 'Pork chop bento', 'Pork belly bento', 'Three-treasure rice', 'Roast meat bento', 'Fish fillet bento', 'Curry rice'],
    noodles: ['Beef noodles', 'Dry noodles', 'Plain noodle soup', 'Ramen', 'Spaghetti', 'Pot-stewed noodles', 'Cold noodles', 'Zhajiang noodles'],
    hotpot: ['Spicy hot pot', 'Hot pot', 'Shabu-shabu', 'Ginger duck soup', 'Mutton hot pot', 'Sukiyaki', 'Stone pot'],
    fastfood: ['Burger', 'Fried chicken', 'Pizza', 'Sub sandwich', 'Burrito', 'Hot dog'],
    brunch: ['Egg crepe', 'Pancakes', 'Eggs Benedict', 'Club sandwich', 'French toast', 'Turnip cake', 'Rice ball'],
  },
};

/** 把各種寫法（zh, zh-tw, zh-Hant, en-US…）正規化成支援的語言；不認得回傳 null。 */
export function normalizeLang(code) {
  const s = String(code ?? '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh-TW';
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en';
  return null;
}

/**
 * 決定要使用的語言。優先順序：?lang= 參數 > localStorage 記住的 > 瀏覽器語言。
 * 瀏覽器語言是 zh* 用 zh-TW，其他一律 English。
 */
export function detectLang({ search = '', stored = null, navigatorLanguage = '' } = {}) {
  const param = new URLSearchParams(search).get('lang');
  const fromParam = normalizeLang(param);
  if (fromParam) return fromParam;
  if (LANGS.includes(stored)) return stored;
  return /^zh\b/i.test(String(navigatorLanguage ?? '')) ? 'zh-TW' : DEFAULT_LANG;
}

/** 取字典值並代入佔位符。找不到時退回英文，再退回鍵名本身。 */
export function translate(lang, key, vars = {}) {
  const table = DICT[lang] || DICT[DEFAULT_LANG];
  let v = table[key] ?? DICT[DEFAULT_LANG][key];
  if (v === undefined) return key;
  if (typeof v === 'object') {
    const n = Number(vars.n);
    const cat = Number.isFinite(n) ? new Intl.PluralRules(lang).select(n) : 'other';
    v = v[cat] ?? v.other;
  }
  return v.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

/** 字典值裡出現的佔位符名稱（排序後），用於檢查兩種語言是否一致。 */
export function placeholders(value) {
  const parts = typeof value === 'object' && value ? Object.values(value) : [value];
  const set = new Set();
  for (const p of parts) for (const m of String(p).matchAll(/\{(\w+)\}/g)) set.add(m[1]);
  return [...set].sort();
}

/**
 * 如果 names 剛好等於某個語言的某份內建清單（順序相同），回傳 toLang 的對應清單；
 * 否則（使用者改過或自己輸入的）回傳 null，保持原樣。
 */
export function translateBuiltinList(names, toLang) {
  const target = BUILTIN_LISTS[toLang];
  if (!target || !names.length) return null;
  for (const lang of LANGS) {
    for (const [id, list] of Object.entries(BUILTIN_LISTS[lang])) {
      if (list.length === names.length && list.every((x, i) => x === names[i])) {
        return target[id].slice();
      }
    }
  }
  return null;
}

/** 單一內建名稱 → 另一個語言（用於歷史紀錄）。不是內建名稱就原樣回傳。 */
export function translateBuiltinName(name, toLang) {
  const target = BUILTIN_LISTS[toLang];
  if (!target) return name;
  for (const lang of LANGS) {
    for (const [id, list] of Object.entries(BUILTIN_LISTS[lang])) {
      const i = list.indexOf(name);
      if (i !== -1) return target[id][i];
    }
  }
  return name;
}

/**
 * 套用翻譯到 DOM：
 * - data-i18n="key"             → textContent
 * - data-i18n-attr="attr:key;…" → 屬性（aria-label、placeholder、content…）
 */
export function applyTranslations(root, lang) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = translate(lang, el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, translate(lang, key));
    }
  });
}
