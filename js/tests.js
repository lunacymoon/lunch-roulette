// 瀏覽器內的迷你測試（不需 Node）。開啟 tests.html 即可執行。
import * as L from './logic.js';

const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (e) {
    results.push({ name, ok: false, err: e && e.message ? e.message : String(e) });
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

/* ---------- 輸出 ---------- */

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
