const test = require('node:test');
const assert = require('node:assert');
const D = require('../js/data.js');
const L = require('../js/logic.js');
const oni = D.BOSSES[0];

test('カードは各段40枚で、重複がない', () => {
  for (const s of D.CARDS) {
    const all = Object.values(s).flat();
    assert.equal(all.length, 40);
    assert.equal(new Set(all).size, 40);
  }
});
test('手札は3段×3枚で、好きな話題が2段以上にある', () => {
  const r = L.rng(1);
  for (let i = 0; i < 500; i++) for (const b of D.BOSSES) {
    const h = L.deal(b, r);
    assert.ok(h.every(row => new Set(row.map(c => c.k)).size === 3));
    assert.ok(h.filter(row => row.some(c => c.k === b.l)).length >= 2);
  }
});
test('同じ日付なら同じ手札', () => {
  assert.deepEqual(L.deal(oni, L.rng(20261227)), L.deal(oni, L.rng(20261227)));
  assert.notDeepEqual(L.deal(oni, L.rng(20261227)), L.deal(oni, L.rng(20261228)));
});
test('採点', () => {
  const p = o => L.total(L.judge({ boss: oni, ...o }));
  assert.equal(p({ ks: ['a', 'a', 'a'] }), 100);
  assert.equal(p({ ks: ['a', 'f', 's'] }), 65);
  assert.equal(p({ ks: ['a', 'a', 't'] }), 55);
  assert.equal(p({ ks: ['t', 't', 't'] }), 0);
  assert.equal(p({ ks: ['a', 'f', 's'], guest: { k: 'f', good: true }, left: 15 }), 85);
  assert.equal(p({ ks: ['a', 'f', 's'], witness: 'f' }), 45);
});
test('疑惑が増えると合格ラインが上がり、上限で止まる', () => {
  assert.equal(L.passLine([]), 70);
  assert.equal(L.passLine([{ pass: false }, { pass: true, wrong: 1 }]), 80);
  assert.equal(L.passLine(Array(9).fill({ pass: false })), 90);
});
test('追及は重複せず、選択肢3つに正解が1つ', () => {
  const r = L.rng(7);
  const log = [0, 1, 2, 3].map(() => ({ cards: L.deal(oni, r).map(x => x[0]) }));
  for (let i = 0; i < 300; i++) {
    const q = L.makeAsks(log, 3, r);
    assert.equal(new Set(q.map(x => x.day + '-' + x.slot)).size, 3);
    for (const x of q) {
      assert.equal(new Set(x.options).size, 3);
      assert.equal(x.options.filter(o => o === x.answer).length, 1);
      assert.equal(log[x.day].cards[x.slot].x, x.answer);
    }
  }
  assert.equal(L.makeAsks([{ cards: null }], 2).length, 0);
});
