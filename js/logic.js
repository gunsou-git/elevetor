// 画面に依存しないルール。test/ からも読み込む。
const Logic = (D => {
  const RULE = {
    limit: 30, pass: 70, passStep: 5, passMax: 90,
    base: 20, like: 20, hate: -15, guest: 15, witness: -20, repeat: -5,
    pair: 10, trio: 25, wild: 25, askOk: 10, askNg: -20, askSec: 8,
    asks: [0, 0, 1, 2, 3], // 曜日ごとの追及の回数
  };
  const KEYS = Object.keys(D.TOPIC);

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
  function shuffle(a, r = Math.random) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  const dateKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

  // 3段のうち2段には、上司の好きな話題が必ず入る。used はその週に使った言葉。
  function deal(boss, r = Math.random, used = []) {
    const sure = shuffle([0, 1, 2], r).slice(0, 2);
    return [0, 1, 2].map(i => {
      const others = shuffle(KEYS.filter(k => k !== boss.l), r);
      const ks = sure.includes(i) ? [boss.l, others[0], others[1]] : shuffle(KEYS, r).slice(0, 3);
      return shuffle(ks, r).map(k => {
        const fresh = D.CARDS[i][k].filter(x => !used.includes(x));
        return { k, x: pick(fresh.length ? fresh : D.CARDS[i][k], r) };
      });
    });
  }

  function makeGuest(boss, day, r = Math.random) {
    return { k: pick(KEYS.filter(k => k !== boss.l && k !== boss.h), r), good: day % 2 === 1 };
  }

  // rows: [説明, 点]
  function judge({ ks, boss, guest, witness, prev = [], left = 0 }) {
    const rows = [['口を開いた勇気', RULE.base]];
    const n = f => ks.filter(f).length;
    const add = (t, v) => { if (v) rows.push([t, v]); };
    add(`大好きな${D.TOPIC[boss.l]}の話`, RULE.like * n(k => k === boss.l));
    add(`苦手な${D.TOPIC[boss.h]}の話`, RULE.hate * n(k => k === boss.h));
    if (guest) add(guest.good ? '同僚の援護' : '総務の冷たい視線', (guest.good ? 1 : -1) * RULE.guest * n(k => k === guest.k));
    if (witness) add('本人が目の前にいる', RULE.witness * n(k => k === witness));
    add('昨日と同じ話題', RULE.repeat * n(k => prev.includes(k)));
    const kinds = new Set(ks).size;
    if (kinds === 1) add('話が完璧につながった', RULE.trio);
    if (kinds === 2) add('話が少しつながった', RULE.pair);
    if (kinds === 3) add('変なのに言い切った', RULE.wild);
    add('即答ボーナス', Math.floor(Math.max(0, left) / 3));
    return rows;
  }
  const total = rows => Math.max(0, Math.min(100, rows.reduce((s, x) => s + x[1], 0)));

  // 失敗した日と、つじつまが合わなかった答えの数
  const suspicion = log => log.reduce((s, x) => s + (x.pass ? 0 : 1) + (x.wrong || 0), 0);
  const passLine = log => Math.min(RULE.passMax, RULE.pass + RULE.passStep * suspicion(log));

  // 過去の嘘についての質問を、重複なしで count 問つくる
  function makeAsks(log, count, r = Math.random) {
    const pool = [];
    log.forEach((e, day) => { if (e.cards) e.cards.forEach((c, slot) => pool.push({ day, slot, c })); });
    return shuffle(pool, r).slice(0, count).map(({ day, slot, c }) => {
      const mine = shuffle(log.filter((e, d) => d !== day && e.cards).map(e => e.cards[slot].x).filter(x => x !== c.x), r).slice(0, 1);
      const same = shuffle(D.CARDS[slot][c.k].filter(x => x !== c.x && !mine.includes(x)), r).slice(0, 2 - mine.length);
      return { day, slot, answer: c.x, options: shuffle([c.x, ...mine, ...same], r) };
    });
  }

  return { RULE, KEYS, rng, pick, shuffle, dateKey, deal, makeGuest, judge, total, suspicion, passLine, makeAsks };
})(typeof module !== 'undefined' ? require('./data.js') : { TOPIC, CARDS });

if (typeof module !== 'undefined') module.exports = Logic;
