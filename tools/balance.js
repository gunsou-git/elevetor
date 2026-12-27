// 遊び方ごとの成立日数をざっと見積もる: node tools/balance.js
const D = require('../js/data.js');
const L = require('../js/logic.js');
const N = 20000;
const all = h => h[0].flatMap(a => h[1].flatMap(b => h[2].map(c => [a, b, c])));
const styles = {
  'でたらめ': { mem: 1 / 3, left: 12, f: hs => L.pick(hs) },
  '好きな話題だけ拾う': { mem: .6, left: 10, f: (hs, b) => L.shuffle(hs).sort((x, y) => n(y, b) - n(x, b))[0] },
  '全部読み切る': { mem: .9, left: 8, f: (hs, b, sc) => hs.reduce((m, h) => sc(h) > sc(m) ? h : m) },
};
const n = (h, b) => h.filter(c => c.k === b.l).length;
for (const [name, s] of Object.entries(styles)) {
  const wins = [0, 0, 0, 0, 0]; let sum = 0;
  for (let i = 0; i < N; i++) {
    const log = [];
    L.shuffle(D.BOSSES).forEach((boss, day) => {
      const guest = day ? L.makeGuest(boss, day) : null, prev = day ? log[day - 1].cards.map(c => c.k) : [];
      const sc = h => L.total(L.judge({ ks: h.map(c => c.k), boss, guest, prev, left: s.left }));
      const cards = s.f(all(L.deal(boss)), boss, sc);
      const rows = L.judge({ ks: cards.map(c => c.k), boss, guest, prev, left: s.left }); let wrong = 0;
      for (const _ of L.makeAsks(log, L.RULE.asks[day])) { const ok = Math.random() < s.mem; wrong += !ok; rows.push(['', ok ? L.RULE.askOk : L.RULE.askNg]); }
      const pt = L.total(rows), pass = pt >= L.passLine(log);
      if (pass) { wins[day]++; sum++; }
      log.push({ cards, pt, pass, wrong });
    });
  }
  console.log(name, '週の成立', (sum / N).toFixed(1), '日 / 曜日別', wins.map(w => Math.round(w / N * 100) + '%').join(' '));
}
